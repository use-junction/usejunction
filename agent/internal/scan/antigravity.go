package scan

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/usejunction/agent/internal/config"
	"github.com/usejunction/agent/internal/platformdirs"
	"github.com/usejunction/agent/internal/types"
)

const (
	antigravityLocalSource = "antigravity_local"
	antigravityUsageSource = "antigravity_usage"
)

// Antigravity DailyUsage field ← source mapping (UseJunction contract):
//
//	Identity: Date, ToolName="antigravity", Model (stable slug)
//	Activity: Requests
//	Tokens:   InputTokens (uncached), OutputTokens (thinking + response),
//	          CacheReadTokens, CacheWriteTokens, ReasoningTokens (thinking, inside output)
//	Cost:     EstimatedCost via EstimateCostForTool → CostKindEstimatedAPI
//	Provenance: Source, MetricKind=usage, TokenSemantics=vendor_reported,
//	            Verified=false, CalculationVersion=usage-v2
//
// Source precedence (do not double-count date|model):
//  1. conversations/*.db gen_metadata protobuf (+ failed attempts and
//     compaction steps) → antigravity_usage (tokens+requests)
//  2. Live LS GetCascadeTrajectoryGeneratorMetadata for conversations with no
//     .db → antigravity_usage, kept per conversation in the scan snapshot so it
//     survives the app closing (see antigravity_live.go)
//  3. brain transcript.jsonl MODEL turns → antigravity_local (requests only)
//
// Generations are counted once by response id across .db files and live rows.
//
// Note: newer Antigravity IDE builds store conversations as *.pb (not *.db). Those
// blobs are not gen_metadata and do not yield tokens offline — the live LS path
// supplies them while the IDE is open, and the snapshot keeps them afterwards.
//
// Never as usage rows: modelCredits, oauth, prompt bodies.

// antigravityRootsOverride is set by tests.
var antigravityRootsOverride []string

// MergeAntigravityUsage prefers token-bearing antigravity_usage rows over
// request-only antigravity_local rows for the same date|model key.
func MergeAntigravityUsage(parts ...[]types.DailyUsage) []types.DailyUsage {
	usageByKey := map[string]*types.DailyUsage{}
	localByKey := map[string]*types.DailyUsage{}
	for _, rows := range parts {
		for _, row := range rows {
			key := row.Date + "|" + row.Model
			if row.Source == antigravityUsageSource || antigravityRowHasTokens(row) {
				dst := usageByKey[key]
				if dst == nil {
					cp := row
					if cp.Source == "" || cp.Source == antigravityLocalSource {
						cp.Source = antigravityUsageSource
					}
					usageByKey[key] = &cp
					continue
				}
				dst.InputTokens += row.InputTokens
				dst.OutputTokens += row.OutputTokens
				dst.CacheReadTokens += row.CacheReadTokens
				dst.CacheWriteTokens += row.CacheWriteTokens
				dst.ReasoningTokens += row.ReasoningTokens
				dst.Requests += row.Requests
			} else {
				dst := localByKey[key]
				if dst == nil {
					cp := row
					if cp.Source == "" {
						cp.Source = antigravityLocalSource
					}
					localByKey[key] = &cp
					continue
				}
				dst.Requests += row.Requests
			}
		}
	}
	out := make([]types.DailyUsage, 0, len(usageByKey)+len(localByKey))
	for key, row := range usageByKey {
		finalizeAntigravityUsage(row)
		out = append(out, *row)
		delete(localByKey, key)
	}
	for _, row := range localByKey {
		finalizeAntigravityUsage(row)
		out = append(out, *row)
	}
	return out
}

func antigravityRowHasTokens(row types.DailyUsage) bool {
	return row.InputTokens+row.OutputTokens+row.CacheReadTokens+row.CacheWriteTokens+row.ReasoningTokens > 0
}

func finalizeAntigravityUsage(b *types.DailyUsage) {
	if b.ToolName == "" {
		b.ToolName = "antigravity"
	}
	if b.Source == "" {
		b.Source = antigravityLocalSource
	}
	if b.MetricKind == "" {
		b.MetricKind = types.MetricKindUsage
	}
	if b.CalculationVersion == "" {
		b.CalculationVersion = calculationVersion
	}
	if b.TokenSemantics == "" {
		b.TokenSemantics = types.TokenSemanticsVendor
	}
	b.Verified = false
	if (b.InputTokens + b.OutputTokens + b.CacheReadTokens + b.CacheWriteTokens + b.ReasoningTokens) > 0 {
		b.EstimatedCost = EstimateCostForTool("antigravity", b.Model, b.InputTokens, b.OutputTokens, b.CacheReadTokens, b.CacheWriteTokens)
		if b.EstimatedCost > 0 {
			b.CostKind = types.CostKindEstimatedAPI
		}
	}
}

// ScanAntigravityLocal harvests usage from Antigravity local stores:
//   - conversations/*.db gen_metadata, failed attempts and compaction steps (tokens)
//   - brain/**/transcript.jsonl model turns (requests only)
//
// Live LS token extraction is merged by the provider (see MergeAntigravityUsage).
func ScanAntigravityLocal(forceFull bool) ([]types.DailyUsage, error) {
	cacheFile := filepath.Join(config.CacheDir(), "antigravity-local.json")
	current, keys := antigravityLocalSourceKeys()
	snap, _ := LoadScanSnapshot()
	// Live rows need the response ids the .db files hold; rescan once when a
	// snapshot from before they were recorded has none.
	idsKnown := snap.AntigravityLocalResponseIDs != nil || len(antigravityConversationDBs()) == 0
	if !forceFull && idsKnown && SQLiteSourcesUnchanged(snap, current, keys) {
		usageRows := AggregatesForSource(snap, "antigravity", antigravityUsageSource)
		localRows := AggregatesForSource(snap, "antigravity", antigravityLocalSource)
		if len(usageRows) > 0 || len(localRows) > 0 || len(keys) == 0 {
			return MergeAntigravityUsage(usageRows, localRows), nil
		}
	}

	usageBuckets := map[string]*types.DailyUsage{}
	localBuckets := map[string]*types.DailyUsage{}
	seen := newAntigravitySeen()
	for _, dbPath := range antigravityConversationDBs() {
		_ = scanAntigravityGenMetadata(dbPath, usageBuckets, seen)
	}
	for _, path := range antigravityBrainTranscripts() {
		_ = scanAntigravityBrainTranscript(path, localBuckets)
	}

	usageRows := make([]types.DailyUsage, 0, len(usageBuckets))
	for _, b := range usageBuckets {
		finalizeAntigravityUsage(b)
		usageRows = append(usageRows, *b)
	}
	localRows := make([]types.DailyUsage, 0, len(localBuckets))
	for _, b := range localBuckets {
		finalizeAntigravityUsage(b)
		localRows = append(localRows, *b)
	}
	result := MergeAntigravityUsage(usageRows, localRows)
	result = PruneAggregatesLookback(result, time.Now().UTC())

	usageOnly := make([]types.DailyUsage, 0)
	localOnly := make([]types.DailyUsage, 0)
	for _, row := range result {
		if row.Source == antigravityUsageSource {
			usageOnly = append(usageOnly, row)
		} else {
			localOnly = append(localOnly, row)
		}
	}
	usageOnly = stampSourceActivity("antigravity", antigravityUsageSource, usageOnly)
	localOnly = stampSourceActivity("antigravity", antigravityLocalSource, localOnly)
	result = MergeAntigravityUsage(usageOnly, localOnly)
	_ = saveCache(cacheFile, result)
	_ = CommitScanSnapshotUpdate(func(snap *ScanSnapshot) {
		snap.Aggregates = ReplaceSourceAggregates(snap.Aggregates, "antigravity", antigravityUsageSource, usageOnly)
		snap.Aggregates = ReplaceSourceAggregates(snap.Aggregates, "antigravity", antigravityLocalSource, localOnly)
		snap.AntigravityLocalResponseIDs = seen.responseIDList() // never nil
		if snap.Sources == nil {
			snap.Sources = map[string]SourceWatermark{}
		}
		for key := range snap.Sources {
			if strings.HasPrefix(key, "antigravity-db:") || strings.HasPrefix(key, "antigravity-transcript:") {
				if _, ok := current[key]; !ok {
					delete(snap.Sources, key)
				}
			}
		}
		for key, wm := range current {
			snap.Sources[key] = wm
		}
	})
	return result, nil
}

func antigravityRoots() []string {
	if antigravityRootsOverride != nil {
		return antigravityRootsOverride
	}
	return platformdirs.AntigravityConversationRoots()
}

// antigravityConversationFile is one conversation on disk: conversations/*.db
// or *.pb, or implicit/*.pb.
type antigravityConversationFile struct {
	ID      string
	Path    string
	DB      bool
	ModTime time.Time
}

func antigravityConversationFiles() []antigravityConversationFile {
	var out []antigravityConversationFile
	for _, root := range antigravityRoots() {
		for _, sub := range []string{"conversations", "implicit"} {
			dir := filepath.Join(root, sub)
			entries, err := os.ReadDir(dir)
			if err != nil {
				continue
			}
			for _, ent := range entries {
				name := ent.Name()
				if ent.IsDir() {
					continue
				}
				ext := filepath.Ext(name)
				if ext != ".db" && ext != ".pb" {
					continue
				}
				info, err := ent.Info()
				if err != nil {
					continue
				}
				out = append(out, antigravityConversationFile{
					ID:      strings.TrimSuffix(name, ext),
					Path:    filepath.Join(dir, name),
					DB:      ext == ".db",
					ModTime: info.ModTime(),
				})
			}
		}
	}
	return out
}

// antigravityConversationDBs returns one .db per conversation id; a copy of the
// same id under another root is skipped.
func antigravityConversationDBs() []string {
	seen := map[string]bool{}
	var out []string
	for _, f := range antigravityConversationFiles() {
		if !f.DB || seen[f.ID] {
			continue
		}
		seen[f.ID] = true
		out = append(out, f.Path)
	}
	return out
}

func antigravityBrainTranscripts() []string {
	var out []string
	for _, root := range antigravityRoots() {
		brain := filepath.Join(root, "brain")
		_ = filepath.Walk(brain, func(path string, info os.FileInfo, err error) error {
			if err != nil || info == nil || info.IsDir() {
				return nil
			}
			if strings.EqualFold(info.Name(), "transcript.jsonl") {
				out = append(out, path)
			}
			return nil
		})
	}
	return out
}

func antigravityLocalSourceKeys() (map[string]SourceWatermark, []string) {
	current := map[string]SourceWatermark{}
	keys := make([]string, 0)
	for _, path := range antigravityConversationDBs() {
		wm, err := FileWatermark(path)
		if err != nil {
			continue
		}
		key := "antigravity-db:" + path
		current[key] = wm
		keys = append(keys, key)
	}
	for _, path := range antigravityBrainTranscripts() {
		wm, err := FileWatermark(path)
		if err != nil {
			continue
		}
		key := "antigravity-transcript:" + path
		current[key] = wm
		keys = append(keys, key)
	}
	return current, keys
}

func antigravityBucket(buckets map[string]*types.DailyUsage, date, model, source string) *types.DailyUsage {
	if model == "" {
		model = "unknown"
	}
	if date == "" {
		date = time.Now().UTC().Format("2006-01-02")
	}
	if source == "" {
		source = antigravityLocalSource
	}
	key := date + "|" + model
	if buckets[key] == nil {
		buckets[key] = &types.DailyUsage{
			Date:               date,
			ToolName:           "antigravity",
			Model:              model,
			Source:             source,
			MetricKind:         types.MetricKindUsage,
			TokenSemantics:     types.TokenSemanticsVendor,
			CalculationVersion: calculationVersion,
		}
	}
	return buckets[key]
}

func scanAntigravityBrainTranscript(path string, buckets map[string]*types.DailyUsage) error {
	f, err := os.Open(path)
	if err != nil {
		return err
	}
	defer f.Close()

	model := "unknown"
	return ForEachJSONLLine(f, func(line []byte) error {
		var row map[string]any
		if json.Unmarshal(line, &row) != nil {
			return nil
		}
		if content, _ := row["content"].(string); content != "" {
			if parsed := extractAntigravitySelectedModel(content); parsed != "" {
				model = parsed
			}
		}
		source, _ := row["source"].(string)
		stepType, _ := row["type"].(string)
		isModelTurn := strings.EqualFold(source, "MODEL") ||
			strings.EqualFold(stepType, "PLANNER_RESPONSE") ||
			strings.EqualFold(stepType, "GENERATE_RESPONSE")
		if !isModelTurn {
			return nil
		}
		date := ""
		if created, _ := row["created_at"].(string); created != "" {
			if t, err := time.Parse(time.RFC3339, created); err == nil {
				date = t.UTC().Format("2006-01-02")
			} else if t, err := time.Parse(time.RFC3339Nano, created); err == nil {
				date = t.UTC().Format("2006-01-02")
			}
		}
		b := antigravityBucket(buckets, date, model, antigravityLocalSource)
		b.Requests++
		return nil
	})
}

func extractAntigravitySelectedModel(content string) string {
	lower := strings.ToLower(content)
	idx := strings.Index(lower, "model selection")
	if idx < 0 {
		return ""
	}
	rest := content[idx:]
	toIdx := strings.Index(strings.ToLower(rest), " to ")
	if toIdx < 0 {
		return ""
	}
	name := rest[toIdx+4:]
	// Sentence end is ". " / ".\n" / ".</" — not the dot inside "3.6".
	cut := len(name)
	for i := 0; i < len(name); i++ {
		if name[i] != '.' {
			continue
		}
		if i+1 >= len(name) {
			cut = i
			break
		}
		next := name[i+1]
		if next == ' ' || next == '\n' || next == '\r' || next == '<' || next == '"' || next == '\'' {
			cut = i
			break
		}
	}
	return normalizeAntigravityModelName(name[:cut])
}

func normalizeAntigravityModelName(raw string) string {
	s := strings.TrimSpace(raw)
	s = strings.Trim(s, "`\"' ")
	s = strings.ReplaceAll(s, " (High)", "")
	s = strings.ReplaceAll(s, " (Medium)", "")
	s = strings.ReplaceAll(s, " (Low)", "")
	s = strings.ReplaceAll(s, " (Thinking)", "")
	s = strings.TrimSpace(s)
	lower := strings.ToLower(s)
	switch {
	case strings.Contains(lower, "gemini") && strings.Contains(lower, "3.6") && strings.Contains(lower, "flash"):
		return "gemini-3.6-flash"
	case strings.Contains(lower, "gemini") && strings.Contains(lower, "3.5") && strings.Contains(lower, "flash"):
		return "gemini-3.5-flash"
	case strings.Contains(lower, "gemini") && strings.Contains(lower, "3.1") && strings.Contains(lower, "pro"):
		return "gemini-3.1-pro"
	case strings.Contains(lower, "claude") && strings.Contains(lower, "sonnet"):
		return "claude-sonnet-4.6"
	case strings.Contains(lower, "claude") && strings.Contains(lower, "opus"):
		return "claude-opus-4.6"
	case s == "":
		return ""
	default:
		return strings.ToLower(strings.ReplaceAll(s, " ", "-"))
	}
}
