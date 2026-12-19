package scan

import (
	"os"
	"path/filepath"
	"sort"
	"time"

	"github.com/usejunction/agent/internal/types"
)

// AntigravityGeneration is one generation the live Antigravity language server
// reported for a conversation.
type AntigravityGeneration struct {
	// Key is the response id, else the generation's position ("idx:N").
	Key        string `json:"key"`
	ResponseID string `json:"responseId,omitempty"`
	Date       string `json:"date"`
	// DateEstimated: no createdAt, so Date came from the conversation file's
	// modified time. The first date recorded for the key is kept, so a growing
	// file does not move old generations forward.
	DateEstimated bool   `json:"dateEstimated,omitempty"`
	Model         string `json:"model"`
	Input         int    `json:"input,omitempty"`
	Output        int    `json:"output,omitempty"`
	CacheRead     int    `json:"cacheRead,omitempty"`
	CacheWrite    int    `json:"cacheWrite,omitempty"`
	Reasoning     int    `json:"reasoning,omitempty"`
}

// AntigravityLiveConversation is what the live server last returned for one
// conversation, merged with what it returned before.
type AntigravityLiveConversation struct {
	UpdatedAt   string                  `json:"updatedAt"`
	Generations []AntigravityGeneration `json:"generations"`
}

// AntigravityLiveTarget is a conversation the live server is asked about.
type AntigravityLiveTarget struct {
	CascadeID string
	// ModTime is the newest .pb for the id, else its brain/<id> folder; it
	// dates generations that carry no createdAt.
	ModTime time.Time
}

// AntigravityLiveTargets lists every conversation id that has a .pb file or a
// brain/<id> folder and no .db anywhere. A .db is read locally, so asking the
// server about it would count it twice.
func AntigravityLiveTargets() []AntigravityLiveTarget {
	hasDB := map[string]bool{}
	mod := map[string]time.Time{}
	for _, f := range antigravityConversationFiles() {
		if f.DB {
			hasDB[f.ID] = true
			continue
		}
		if f.ModTime.After(mod[f.ID]) {
			mod[f.ID] = f.ModTime
		}
	}
	for _, root := range antigravityRoots() {
		entries, err := os.ReadDir(filepath.Join(root, "brain"))
		if err != nil {
			continue
		}
		for _, ent := range entries {
			if !ent.IsDir() {
				continue
			}
			id := ent.Name()
			if _, ok := mod[id]; ok {
				continue
			}
			if info, err := ent.Info(); err == nil {
				mod[id] = info.ModTime()
			}
		}
	}
	out := make([]AntigravityLiveTarget, 0, len(mod))
	for id, t := range mod {
		if hasDB[id] {
			continue
		}
		out = append(out, AntigravityLiveTarget{CascadeID: id, ModTime: t})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].CascadeID < out[j].CascadeID })
	return out
}

// AntigravityLiveUsage keeps fetched (conversation id → generations from the
// live server) in the scan snapshot, merged with what was kept before, and
// returns usage rows for every kept conversation. A conversation that now has a
// .db is dropped (the .db is read instead), and a generation whose response id
// a .db already counted is skipped. With nothing fetched (app closed) it
// returns the kept rows.
func AntigravityLiveUsage(fetched map[string][]AntigravityGeneration) []types.DailyUsage {
	now := time.Now().UTC()
	hasDB := map[string]bool{}
	for _, f := range antigravityConversationFiles() {
		if f.DB {
			hasDB[f.ID] = true
		}
	}
	var kept map[string]AntigravityLiveConversation
	var localIDs []string
	_ = CommitScanSnapshotUpdate(func(snap *ScanSnapshot) {
		snap.AntigravityLive = mergeAntigravityLive(snap.AntigravityLive, fetched, hasDB, now)
		kept = snap.AntigravityLive
		localIDs = snap.AntigravityLocalResponseIDs
	})
	return antigravityLiveRows(kept, localIDs)
}

func mergeAntigravityLive(prev map[string]AntigravityLiveConversation, fetched map[string][]AntigravityGeneration, hasDB map[string]bool, now time.Time) map[string]AntigravityLiveConversation {
	cutoff := UsageLookbackStart(now).Format("2006-01-02")
	out := map[string]AntigravityLiveConversation{}
	ids := map[string]bool{}
	for id := range prev {
		ids[id] = true
	}
	for id := range fetched {
		ids[id] = true
	}
	for id := range ids {
		if hasDB[id] {
			continue
		}
		conv := prev[id]
		if gens, ok := fetched[id]; ok {
			conv = AntigravityLiveConversation{
				UpdatedAt:   now.Format(time.RFC3339),
				Generations: unionAntigravityGenerations(conv.Generations, gens),
			}
		}
		live := conv.Generations[:0:0]
		for _, g := range conv.Generations {
			if g.Date != "" && g.Date >= cutoff {
				live = append(live, g)
			}
		}
		if len(live) == 0 {
			continue
		}
		conv.Generations = live
		out[id] = conv
	}
	if len(out) == 0 {
		return nil
	}
	return out
}

// unionAntigravityGenerations keeps every generation seen before (the server
// may stop returning old ones) and takes the newest numbers for each key. A
// generation dated from the file's modified time keeps its first date.
func unionAntigravityGenerations(prev, next []AntigravityGeneration) []AntigravityGeneration {
	pos := map[string]int{}
	out := append([]AntigravityGeneration(nil), prev...)
	for i, g := range out {
		pos[g.Key] = i
	}
	for _, g := range next {
		i, ok := pos[g.Key]
		if !ok {
			pos[g.Key] = len(out)
			out = append(out, g)
			continue
		}
		if g.DateEstimated && out[i].Date != "" {
			g.Date = out[i].Date
			g.DateEstimated = out[i].DateEstimated
		}
		out[i] = g
	}
	return out
}

func antigravityLiveRows(kept map[string]AntigravityLiveConversation, localIDs []string) []types.DailyUsage {
	seen := newAntigravitySeen()
	for _, id := range localIDs {
		seen.responseIDs[id] = true
	}
	ids := make([]string, 0, len(kept))
	for id := range kept {
		ids = append(ids, id)
	}
	sort.Strings(ids)
	buckets := map[string]*types.DailyUsage{}
	for _, id := range ids {
		for _, g := range kept[id].Generations {
			if !seen.firstResponse(g.ResponseID) {
				continue
			}
			b := antigravityBucket(buckets, g.Date, g.Model, antigravityUsageSource)
			b.InputTokens += g.Input
			b.OutputTokens += g.Output
			b.CacheReadTokens += g.CacheRead
			b.CacheWriteTokens += g.CacheWrite
			b.ReasoningTokens += g.Reasoning
			b.Requests++
		}
	}
	out := make([]types.DailyUsage, 0, len(buckets))
	for _, b := range buckets {
		finalizeAntigravityUsage(b)
		out = append(out, *b)
	}
	return out
}
