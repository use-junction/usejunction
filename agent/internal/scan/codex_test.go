package scan

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/klauspost/compress/zstd"
	"github.com/usejunction/agent/internal/config/configtest"
	"github.com/usejunction/agent/internal/types"
)

func TestParseCodexCumulativeDeltaIgnoresRepeatedSnapshots(t *testing.T) {
	state := &codexSessionState{}
	row1 := map[string]any{
		"type":      "event_msg",
		"timestamp": "2026-07-03T12:00:00Z",
		"payload": map[string]any{
			"type":  "token_count",
			"model": "gpt-5.2",
			"info": map[string]any{
				"total_token_usage": map[string]any{
					"input_tokens": float64(100), "output_tokens": float64(10),
				},
			},
		},
	}
	row2 := map[string]any{
		"type":      "event_msg",
		"timestamp": "2026-07-03T12:00:01Z",
		"payload": map[string]any{
			"type":  "token_count",
			"model": "gpt-5.2",
			"info": map[string]any{
				"total_token_usage": map[string]any{
					"input_tokens": float64(100), "output_tokens": float64(10),
				},
			},
		},
	}
	row3 := map[string]any{
		"type":      "event_msg",
		"timestamp": "2026-07-03T12:00:02Z",
		"payload": map[string]any{
			"type":  "token_count",
			"model": "gpt-5.2",
			"info": map[string]any{
				"total_token_usage": map[string]any{
					"input_tokens": float64(150), "output_tokens": float64(20),
				},
			},
		},
	}

	h1 := parseCodexCumulativeDelta(row1, state)
	h2 := parseCodexCumulativeDelta(row2, state)
	h3 := parseCodexCumulativeDelta(row3, state)
	if !h1.ok || h1.input != 100 || h1.output != 10 {
		t.Fatalf("first delta: %#v", h1)
	}
	if h2.ok {
		t.Fatalf("repeated snapshot should not count again: %#v", h2)
	}
	if !h3.ok || h3.input != 50 || h3.output != 10 {
		t.Fatalf("second delta: %#v", h3)
	}
}

func TestBillableInputTokensOpenAI(t *testing.T) {
	if got := BillableInputTokens("codex", 1000, 400); got != 600 {
		t.Fatalf("expected 600 uncached input, got %d", got)
	}
}

func TestEstimateCostForToolUsesUncachedInput(t *testing.T) {
	cached := EstimateCostForTool("codex", "gpt-5", 1_000_000, 0, 400_000, 0)
	doubleCharged := (float64(1_000_000)/1e6)*1.25 + (float64(400_000)/1e6)*0.125
	if cached >= doubleCharged-0.001 {
		t.Fatalf("should not bill full input plus cache read: cached=%f double=%f", cached, doubleCharged)
	}
}

func TestCodexToolNameFromOriginator(t *testing.T) {
	cases := map[string]string{
		"codex_work_desktop": codexWorkToolName,
		"Codex Desktop":      codexToolName,
		"codex_exec":         codexToolName,
		"":                   codexToolName,
	}
	for originator, want := range cases {
		if got := codexToolNameFromOriginator(originator); got != want {
			t.Fatalf("originator %q: got %q want %q", originator, got, want)
		}
	}
}

func TestSanitizeCodexToolName(t *testing.T) {
	if got := sanitizeCodexToolName("_import_document"); got != "_import_document" {
		t.Fatalf("got %q", got)
	}
	if sanitizeCodexToolName("bad name") != "" {
		t.Fatal("expected reject spaces")
	}
	if sanitizeCodexToolName(strings.Repeat("a", maxToolNameLen+1)) != "" {
		t.Fatal("expected reject oversize")
	}
}

func TestProcessCodexWorkFileAttributesSurfaceAndTools(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "work-session.jsonl")

	var buf bytes.Buffer
	appendRow := func(row map[string]any) {
		raw, err := json.Marshal(row)
		if err != nil {
			t.Fatal(err)
		}
		buf.Write(raw)
		buf.WriteByte('\n')
	}
	appendRow(map[string]any{
		"type": "session_meta", "timestamp": "2026-07-17T10:00:00Z",
		"payload": map[string]any{
			"originator": "codex_work_desktop",
			"git":        map[string]any{"repository_url": "https://github.com/acme/demo.git"},
		},
	})
	appendRow(map[string]any{
		"type": "event_msg", "timestamp": "2026-07-17T10:00:01Z",
		"payload": map[string]any{
			"type": "token_count", "model": "gpt-5.2",
			"info": map[string]any{"total_token_usage": map[string]any{"input_tokens": float64(100), "output_tokens": float64(10)}},
		},
	})
	buf.WriteString(strings.Repeat("z", (1<<20)+64))
	buf.WriteByte('\n')
	appendRow(map[string]any{
		"type": "response_item", "timestamp": "2026-07-17T10:00:02Z",
		"payload": map[string]any{"type": "custom_tool_call", "name": "imagegen"},
	})
	appendRow(map[string]any{
		"type": "response_item", "timestamp": "2026-07-17T10:00:03Z",
		"payload": map[string]any{"type": "function_call", "name": "_import_document"},
	})
	appendRow(map[string]any{
		"type": "event_msg", "timestamp": "2026-07-17T10:00:04Z",
		"payload": map[string]any{
			"type": "token_count", "model": "gpt-5.2",
			"info": map[string]any{"total_token_usage": map[string]any{"input_tokens": float64(150), "output_tokens": float64(20)}},
		},
	})
	if err := os.WriteFile(path, buf.Bytes(), 0o600); err != nil {
		t.Fatal(err)
	}

	buckets := map[string]*types.DailyUsage{}
	processCodexFile(path, buckets, map[string]string{}, "acct-test")

	var usage *types.DailyUsage
	toolCounts := map[string]int{}
	var flowRow *types.DailyUsage
	for _, b := range buckets {
		if b.ToolName != codexWorkToolName {
			t.Fatalf("expected toolName %q, got %#v", codexWorkToolName, b)
		}
		switch {
		case b.MetricKind == types.MetricKindUsage:
			usage = b
		case strings.HasPrefix(b.Model, "tool:"):
			toolCounts[strings.TrimPrefix(b.Model, "tool:")] = b.Requests
		case strings.HasPrefix(b.Model, "flow:"):
			flowRow = b
		}
	}
	if usage == nil || usage.Requests != 2 || usage.InputTokens != 150 || usage.OutputTokens != 20 {
		t.Fatalf("usage row: %#v", usage)
	}
	if usage.Repository == nil || usage.Repository.Owner != "acme" || usage.Repository.Name != "demo" {
		t.Fatalf("repository from session_meta: %#v", usage.Repository)
	}
	if toolCounts["imagegen"] != 1 || toolCounts["_import_document"] != 1 {
		t.Fatalf("tool counts: %#v", toolCounts)
	}
	if flowRow == nil || flowRow.Requests != 1 || !strings.Contains(flowRow.Model, "imagegen") {
		t.Fatalf("flow row: %#v", flowRow)
	}
}

func TestScanCodexForcesRequestOnTokenOnlyUsageRow(t *testing.T) {
	// ScanCodex saves its cache and scan snapshot; keep them out of the real
	// ~/.usejunction.
	configtest.WithIsolatedHome(t)
	dir := t.TempDir()
	sessions := filepath.Join(dir, "sessions")
	if err := os.MkdirAll(sessions, 0o755); err != nil {
		t.Fatal(err)
	}
	// Hand-build a bucket-like finalize case: tokens present, Requests left at 0
	// before ScanCodex's finalize pass (simulates summary/rollup shape).
	path := filepath.Join(sessions, "rollout.jsonl")
	var buf bytes.Buffer
	write := func(v any) {
		b, err := json.Marshal(v)
		if err != nil {
			t.Fatal(err)
		}
		buf.Write(b)
		buf.WriteByte('\n')
	}
	// A fixed date drifts out of the 60 days the scanner reads and the test
	// starts failing; yesterday never does.
	day := time.Now().UTC().AddDate(0, 0, -1).Format("2006-01-02")
	write(map[string]any{
		"type": "session_meta", "timestamp": day + "T10:00:00Z",
		"payload": map[string]any{"originator": "codex_cli"},
	})
	// Single cumulative total — one request after parse; then we zero Requests
	write(map[string]any{
		"type": "event_msg", "timestamp": day + "T10:00:01Z",
		"payload": map[string]any{
			"type": "token_count", "model": "gpt-5.2-codex",
			"info": map[string]any{"total_token_usage": map[string]any{
				"input_tokens": float64(5000), "output_tokens": float64(50),
			}},
		},
	})
	if err := os.WriteFile(path, buf.Bytes(), 0o644); err != nil {
		t.Fatal(err)
	}

	rows, err := ScanCodex(dir, true)
	if err != nil {
		t.Fatal(err)
	}
	var usage *types.DailyUsage
	for i := range rows {
		if rows[i].MetricKind == types.MetricKindUsage {
			usage = &rows[i]
			break
		}
	}
	if usage == nil {
		t.Fatal("expected usage row")
	}
	if usage.Requests < 1 {
		t.Fatalf("expected requests >= 1 for token-bearing usage row, got %#v", usage)
	}
	if usage.InputTokens < 1 || usage.EstimatedCost <= 0 {
		t.Fatalf("expected tokens+cost, got %#v", usage)
	}
}

// codexRolloutBytes renders rows as rollout JSONL.
func codexRolloutBytes(t *testing.T, rows ...map[string]any) []byte {
	t.Helper()
	var buf bytes.Buffer
	for _, row := range rows {
		raw, err := json.Marshal(row)
		if err != nil {
			t.Fatal(err)
		}
		buf.Write(raw)
		buf.WriteByte('\n')
	}
	return buf.Bytes()
}

func zstdBytes(t *testing.T, plain []byte) []byte {
	t.Helper()
	enc, err := zstd.NewWriter(nil)
	if err != nil {
		t.Fatal(err)
	}
	defer enc.Close()
	return enc.EncodeAll(plain, nil)
}

func codexTokenCountRow(ts string, input, output int) map[string]any {
	return map[string]any{
		"type": "event_msg", "timestamp": ts,
		"payload": map[string]any{
			"type": "token_count", "model": "gpt-5.2-codex",
			"info": map[string]any{"total_token_usage": map[string]any{
				"input_tokens": float64(input), "output_tokens": float64(output),
			}},
		},
	}
}

// codexUsageTotals sums input and output over usage rows.
func codexUsageTotals(rows []types.DailyUsage) (input, output int) {
	for _, row := range rows {
		if row.MetricKind == types.MetricKindUsage {
			input += row.InputTokens
			output += row.OutputTokens
		}
	}
	return input, output
}

// A simple rollout dated yesterday, so it stays inside the lookback window.
func simpleCodexRollout(t *testing.T, input, output int) []byte {
	day := time.Now().UTC().AddDate(0, 0, -1).Format("2006-01-02")
	return codexRolloutBytes(t,
		map[string]any{
			"type": "session_meta", "timestamp": day + "T10:00:00Z",
			"payload": map[string]any{"originator": "codex_cli"},
		},
		codexTokenCountRow(day+"T10:00:05Z", input, output),
	)
}

func writeFile(t *testing.T, path string, data []byte) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, data, 0o600); err != nil {
		t.Fatal(err)
	}
}

func TestScanCodexReadsCompressedRollout(t *testing.T) {
	configtest.WithIsolatedHome(t)
	home := t.TempDir()
	path := filepath.Join(home, "sessions", "2026", "12", "18", "rollout-2026-12-18T10-00-00-a.jsonl.zst")
	writeFile(t, path, zstdBytes(t, simpleCodexRollout(t, 5000, 50)))

	rows, err := ScanCodex(home, true)
	if err != nil {
		t.Fatal(err)
	}
	if in, out := codexUsageTotals(rows); in != 5000 || out != 50 {
		t.Fatalf("compressed rollout: input=%d output=%d, want 5000/50", in, out)
	}
}

func TestScanCodexCountsRolloutStemOnce(t *testing.T) {
	configtest.WithIsolatedHome(t)
	home := t.TempDir()
	stem := "rollout-2026-12-18T10-00-00-a"
	dated := filepath.Join(home, "sessions", "2026", "12", "18")
	// Codex is compressing it: both forms exist. The plain one wins.
	writeFile(t, filepath.Join(dated, stem+".jsonl"), simpleCodexRollout(t, 5000, 50))
	writeFile(t, filepath.Join(dated, stem+".jsonl.zst"), zstdBytes(t, simpleCodexRollout(t, 4000, 40)))
	// The same rollout also archived, in both forms.
	archived := filepath.Join(home, "archived_sessions")
	writeFile(t, filepath.Join(archived, stem+".jsonl"), simpleCodexRollout(t, 5000, 50))
	writeFile(t, filepath.Join(archived, stem+".jsonl.zst"), zstdBytes(t, simpleCodexRollout(t, 4000, 40)))

	rows, err := ScanCodex(home, true)
	if err != nil {
		t.Fatal(err)
	}
	if in, out := codexUsageTotals(rows); in != 5000 || out != 50 {
		t.Fatalf("one stem in four files: input=%d output=%d, want 5000/50 from the plain file", in, out)
	}
}

func TestProcessCodexFileSkipsForkReplay(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "rollout-fork.jsonl")
	toolCall := func(ts string) map[string]any {
		return map[string]any{
			"type": "response_item", "timestamp": ts,
			"payload": map[string]any{"type": "function_call", "name": "shell"},
		}
	}
	plain := codexRolloutBytes(t,
		map[string]any{
			"type": "session_meta", "timestamp": "2026-12-10T11:19:24.290Z",
			"payload": map[string]any{"originator": "codex_cli", "forked_from_id": "parent-thread"},
		},
		// The parent's own session_meta and history, copied in a burst.
		map[string]any{
			"type": "session_meta", "timestamp": "2026-12-10T11:19:24.290Z",
			"payload": map[string]any{"originator": "codex_work_desktop"},
		},
		codexTokenCountRow("2026-12-10T11:19:24.293Z", 23_000, 400),
		toolCall("2026-12-10T11:19:24.293Z"),
		codexTokenCountRow("2026-12-10T11:19:24.293Z", 180_000, 2_200),
		// Within the burst (gap under 1 s): the parent's total repeated.
		codexTokenCountRow("2026-12-10T11:19:25.147Z", 180_000, 2_200),
		// Over 1 s later: the fork's own turns.
		toolCall("2026-12-10T11:19:31.000Z"),
		codexTokenCountRow("2026-12-10T11:19:31.296Z", 210_000, 2_650),
		codexTokenCountRow("2026-12-10T11:19:43.025Z", 300_000, 3_400),
	)
	writeFile(t, path, plain)

	buckets := map[string]*types.DailyUsage{}
	processCodexFile(path, buckets, map[string]string{}, "acct-test")

	var input, output, requests, tools int
	for _, b := range buckets {
		if b.ToolName != codexToolName {
			t.Fatalf("replayed parent session_meta changed the tool: %#v", b)
		}
		switch {
		case b.MetricKind == types.MetricKindUsage:
			input += b.InputTokens
			output += b.OutputTokens
			requests += b.Requests
		case strings.HasPrefix(b.Model, "tool:"):
			tools += b.Requests
		}
	}
	if input != 120_000 || output != 1_200 || requests != 2 {
		t.Fatalf("fork usage: input=%d output=%d requests=%d, want 120000/1200/2 (own turns only)", input, output, requests)
	}
	if tools != 1 {
		t.Fatalf("fork tool calls: %d, want 1 (replayed call skipped)", tools)
	}
}

func TestProcessCodexFileForkReplayWithParentTimestamps(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "rollout-spawn.jsonl")
	plain := codexRolloutBytes(t,
		map[string]any{
			"type": "session_meta", "timestamp": "2026-12-10T12:00:00Z",
			"payload": map[string]any{
				"originator": "codex_cli",
				"source": map[string]any{"subagent": map[string]any{
					"thread_spawn": map[string]any{"parent_thread_id": "parent-thread"},
				}},
			},
		},
		// Copied records keep the parent's earlier timestamps.
		codexTokenCountRow("2026-12-10T11:00:00Z", 50_000, 500),
		codexTokenCountRow("2026-12-10T11:30:00Z", 90_000, 900),
		codexTokenCountRow("2026-12-10T12:00:20Z", 100_000, 1_000),
	)
	writeFile(t, path, plain)

	buckets := map[string]*types.DailyUsage{}
	processCodexFile(path, buckets, map[string]string{}, "acct-test")
	var input, output int
	for _, b := range buckets {
		if b.MetricKind == types.MetricKindUsage {
			input += b.InputTokens
			output += b.OutputTokens
		}
	}
	if input != 10_000 || output != 100 {
		t.Fatalf("spawned rollout usage: input=%d output=%d, want 10000/100", input, output)
	}
}

func TestJSONLSourcesUnchangedSeesCompressedRolloutChange(t *testing.T) {
	home := t.TempDir()
	dirs := []string{filepath.Join(home, "sessions"), filepath.Join(home, "archived_sessions")}
	plain := filepath.Join(dirs[0], "2026", "12", "18", "rollout-a.jsonl")
	writeFile(t, plain, simpleCodexRollout(t, 100, 10))

	current, keys, _ := CollectCodexRolloutWatermarks(dirs)
	snap := ScanSnapshot{Sources: current}
	if !JSONLSourcesUnchanged(snap, dirs, current, keys) {
		t.Fatal("unchanged sources must reuse the snapshot")
	}

	// Codex compresses a rollout: a new .zst appears.
	zst := filepath.Join(dirs[0], "2026", "12", "18", "rollout-b.jsonl.zst")
	writeFile(t, zst, zstdBytes(t, simpleCodexRollout(t, 100, 10)))
	current, keys, _ = CollectCodexRolloutWatermarks(dirs)
	if JSONLSourcesUnchanged(snap, dirs, current, keys) {
		t.Fatal("a new .jsonl.zst must invalidate the snapshot")
	}

	// A changed .zst also invalidates it.
	snap = ScanSnapshot{Sources: current}
	writeFile(t, zst, zstdBytes(t, simpleCodexRollout(t, 200, 20)))
	future := time.Now().Add(time.Hour)
	if err := os.Chtimes(zst, future, future); err != nil {
		t.Fatal(err)
	}
	current, keys, _ = CollectCodexRolloutWatermarks(dirs)
	if JSONLSourcesUnchanged(snap, dirs, current, keys) {
		t.Fatal("a changed .jsonl.zst must invalidate the snapshot")
	}

	// And so does a deleted one.
	snap = ScanSnapshot{Sources: current}
	if err := os.Remove(zst); err != nil {
		t.Fatal(err)
	}
	current, keys, _ = CollectCodexRolloutWatermarks(dirs)
	if JSONLSourcesUnchanged(snap, dirs, current, keys) {
		t.Fatal("a deleted .jsonl.zst must invalidate the snapshot")
	}
}

func TestCollectJSONLWatermarksIgnoresCompressedFiles(t *testing.T) {
	// The Claude walk reads only .jsonl, so its watermarks stay .jsonl only.
	dir := t.TempDir()
	writeFile(t, filepath.Join(dir, "a.jsonl"), []byte("{}\n"))
	writeFile(t, filepath.Join(dir, "b.jsonl.zst"), []byte("x"))
	_, keys, _ := CollectJSONLWatermarks([]string{dir})
	if len(keys) != 1 || !strings.HasSuffix(keys[0], "a.jsonl") {
		t.Fatalf("keys=%v", keys)
	}
}
