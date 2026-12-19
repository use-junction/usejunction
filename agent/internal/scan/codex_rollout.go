package scan

import (
	"io"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/klauspost/compress/zstd"
)

// Codex writes a live rollout as rollout-*.jsonl and later compresses
// finished ones to rollout-*.jsonl.zst.
const (
	codexRolloutSuffix     = ".jsonl"
	codexRolloutZstdSuffix = ".jsonl.zst"
)

func isCodexRolloutFile(path string) bool {
	return strings.HasSuffix(path, codexRolloutSuffix) || strings.HasSuffix(path, codexRolloutZstdSuffix)
}

// codexRolloutStem is the file name without .jsonl or .jsonl.zst.
func codexRolloutStem(path string) string {
	name := filepath.Base(path)
	if strings.HasSuffix(name, codexRolloutZstdSuffix) {
		return strings.TrimSuffix(name, codexRolloutZstdSuffix)
	}
	return strings.TrimSuffix(name, codexRolloutSuffix)
}

// openCodexRollout opens a rollout for line reading, decompressing .jsonl.zst.
func openCodexRollout(path string) (io.ReadCloser, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	if !strings.HasSuffix(path, codexRolloutZstdSuffix) {
		return f, nil
	}
	dec, err := zstd.NewReader(f, zstd.WithDecoderConcurrency(1), zstd.WithDecoderLowmem(true))
	if err != nil {
		_ = f.Close()
		return nil, err
	}
	return &zstdRollout{dec: dec, file: f}, nil
}

type zstdRollout struct {
	dec  *zstd.Decoder
	file *os.File
}

func (z *zstdRollout) Read(p []byte) (int, error) { return z.dec.Read(p) }

func (z *zstdRollout) Close() error {
	z.dec.Close()
	return z.file.Close()
}

// codexRolloutFiles lists the rollouts to read under roots, one per stem.
// The first root wins for a stem found in several (sessions/ before
// archived_sessions/). When both x.jsonl and x.jsonl.zst exist, only the plain
// file is read: Codex is compressing it, and the plain one may still be growing.
func codexRolloutFiles(roots []string) []string {
	var all []string
	plain := map[string]bool{}
	for _, root := range roots {
		_ = filepath.Walk(root, func(path string, info os.FileInfo, err error) error {
			if err != nil || info.IsDir() || !isCodexRolloutFile(path) {
				return nil
			}
			all = append(all, path)
			if strings.HasSuffix(path, codexRolloutSuffix) {
				plain[codexRolloutStem(path)] = true
			}
			return nil
		})
	}
	seen := map[string]bool{}
	out := make([]string, 0, len(all))
	for _, path := range all {
		stem := codexRolloutStem(path)
		if strings.HasSuffix(path, codexRolloutZstdSuffix) && plain[stem] {
			continue
		}
		if seen[stem] {
			continue
		}
		seen[stem] = true
		out = append(out, path)
	}
	return out
}

// codexForkReplayMaxGap ends a fork's replay burst; codexForkReplayMaxSpan caps it.
const (
	codexForkReplayMaxGap  = time.Second
	codexForkReplayMaxSpan = 5 * time.Second
)

// codexForkReplay tracks the records a forked rollout copies from its parent.
// Codex writes that copy as a burst of records stamped at (or just after) the
// fork's session_meta, or with the parent's own, earlier timestamps. Same rule
// as codeburn's src/codex-fork-replay.ts.
type codexForkReplay struct {
	startedAt  time.Time
	lastReplay time.Time
	active     bool
}

func startCodexForkReplay(row map[string]any) *codexForkReplay {
	at, ok := codexRowTime(row)
	if !ok {
		return nil
	}
	return &codexForkReplay{startedAt: at, lastReplay: at, active: true}
}

// isReplay reports whether row is part of the parent replay. It must be called
// once per record, in file order.
func (r *codexForkReplay) isReplay(row map[string]any) bool {
	if r == nil || !r.active {
		return false
	}
	at, ok := codexRowTime(row)
	if !ok {
		return false
	}
	if at.Before(r.startedAt) {
		return true
	}
	if at.Sub(r.startedAt) > codexForkReplayMaxSpan {
		r.active = false
		return false
	}
	if at.Before(r.lastReplay) {
		return true
	}
	if at.Sub(r.lastReplay) > codexForkReplayMaxGap {
		r.active = false
		return false
	}
	r.lastReplay = at
	return true
}

func codexRowTime(row map[string]any) (time.Time, bool) {
	ts, _ := row["timestamp"].(string)
	if ts == "" {
		return time.Time{}, false
	}
	at, err := time.Parse(time.RFC3339Nano, ts)
	if err != nil {
		return time.Time{}, false
	}
	return at, true
}

// codexForkParent returns the parent thread a forked or spawned rollout copies
// history from, read from its session_meta row.
func codexForkParent(row map[string]any) string {
	if typ, _ := row["type"].(string); typ != "session_meta" {
		return ""
	}
	payload, _ := row["payload"].(map[string]any)
	if payload == nil {
		return ""
	}
	if id, _ := payload["forked_from_id"].(string); id != "" {
		return id
	}
	if id, _ := payload["parent_thread_id"].(string); id != "" {
		return id
	}
	source, _ := payload["source"].(map[string]any)
	subagent, _ := source["subagent"].(map[string]any)
	spawn, _ := subagent["thread_spawn"].(map[string]any)
	id, _ := spawn["parent_thread_id"].(string)
	return id
}

// seedCodexReplayTotal records a replayed token_count's cumulative total as the
// starting point, so the fork's first own turn counts only its new usage.
func seedCodexReplayTotal(row map[string]any, state *codexSessionState) {
	payload, _ := row["payload"].(map[string]any)
	if payload == nil {
		return
	}
	if typ, _ := payload["type"].(string); typ != "token_count" {
		return
	}
	info, _ := payload["info"].(map[string]any)
	if info == nil {
		return
	}
	if total := tokenTupleFromMap(info["total_token_usage"]); total.input+total.output > 0 {
		state.prevTotal = total
	}
}
