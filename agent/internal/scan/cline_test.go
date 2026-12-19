package scan

import (
	"encoding/json"
	"math"
	"os"
	"path/filepath"
	"sort"
	"testing"
	"time"

	"github.com/usejunction/agent/internal/platformdirs"
	"github.com/usejunction/agent/internal/types"
)

// Fixtures follow the task tree Cline writes under
// <globalStorage>/saoudrizwan.claude-dev/tasks/<task id>/: ui_messages.json is
// an array of {ts, type, say, text}, and an api_req_started row keeps the
// request's usage as a JSON string in text.

const clineTestModel = "claude-sonnet-4-5"

// clineTestHome points HOME (and the platform equivalents) at a temp dir and
// returns the editor's globalStorage folder under it.
func clineTestHome(t *testing.T) (home, storage string) {
	t.Helper()
	home = t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	t.Setenv("APPDATA", filepath.Join(home, "AppData", "Roaming"))
	t.Setenv("XDG_CONFIG_HOME", "")
	t.Setenv("USEJUNCTION_HOME", filepath.Join(home, ".usejunction"))
	return home, platformdirs.GlobalStorageRoots()[0]
}

type clineFixtureRequest struct {
	ts    time.Time
	usage map[string]any
}

func apiReqStarted(ts time.Time, usage map[string]any) clineFixtureRequest {
	return clineFixtureRequest{ts: ts, usage: usage}
}

// writeClineTask writes a task the way Cline does and stamps the file with
// modTime, so a reader that dates rows by the file gets a different day.
func writeClineTask(t *testing.T, root, taskID, model string, modTime time.Time, reqs ...clineFixtureRequest) {
	t.Helper()
	dir := filepath.Join(root, "tasks", taskID)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	first := modTime
	if len(reqs) > 0 {
		first = reqs[0].ts
	}
	messages := []map[string]any{
		{"ts": first.Add(-time.Second).UnixMilli(), "type": "say", "say": "text", "text": "fix the failing test"},
	}
	for _, r := range reqs {
		usage := map[string]any{"request": "<task>\nfix the failing test\n</task>"}
		for k, v := range r.usage {
			usage[k] = v
		}
		text, _ := json.Marshal(usage)
		messages = append(messages,
			map[string]any{"ts": r.ts.UnixMilli(), "type": "say", "say": "api_req_started", "text": string(text)},
			map[string]any{"ts": r.ts.Add(time.Second).UnixMilli(), "type": "say", "say": "text", "text": "Done.", "partial": false},
		)
	}
	writeJSON(t, filepath.Join(dir, "ui_messages.json"), messages)
	history := []map[string]any{
		{"role": "user", "content": []map[string]any{
			{"type": "text", "text": "<task>\nfix the failing test\n</task>"},
			{"type": "text", "text": "<environment_details>\n# Current Mode\nACT MODE\n<model>anthropic/" + model + "</model>\n</environment_details>"},
		}},
		{"role": "assistant", "content": []map[string]any{{"type": "text", "text": "Done."}}},
	}
	writeJSON(t, filepath.Join(dir, "api_conversation_history.json"), history)
	for _, name := range []string{"ui_messages.json", "api_conversation_history.json"} {
		if err := os.Chtimes(filepath.Join(dir, name), modTime, modTime); err != nil {
			t.Fatal(err)
		}
	}
}

func writeJSON(t *testing.T, path string, v any) {
	t.Helper()
	data, err := json.Marshal(v)
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, data, 0o644); err != nil {
		t.Fatal(err)
	}
}

func scanClineForTest(t *testing.T, tool string) []types.DailyUsage {
	t.Helper()
	rows, err := ScanClineFamily(tool, true)
	if err != nil {
		t.Fatal(err)
	}
	sort.Slice(rows, func(i, j int) bool {
		if rows[i].Date != rows[j].Date {
			return rows[i].Date < rows[j].Date
		}
		return rows[i].Model < rows[j].Model
	})
	return rows
}

func utc(s string) time.Time {
	ts, err := time.Parse(time.RFC3339, s)
	if err != nil {
		panic(err)
	}
	return ts
}

func TestClineReadsTokensFromAPIReqStartedText(t *testing.T) {
	_, storage := clineTestHome(t)
	root := filepath.Join(storage, "saoudrizwan.claude-dev")
	day := utc("2026-12-03T10:00:00Z")
	writeClineTask(t, root, "1764756000000", clineTestModel, day,
		apiReqStarted(day, map[string]any{"tokensIn": 1200, "tokensOut": 300, "cacheWrites": 500, "cacheReads": 8000, "cost": 0.0123}),
		apiReqStarted(day.Add(time.Minute), map[string]any{"tokensIn": 40, "tokensOut": 60, "cacheWrites": 0, "cacheReads": 9000, "cost": 0.004}),
	)

	rows := scanClineForTest(t, "cline")
	if len(rows) != 1 {
		t.Fatalf("rows=%d want 1: %+v", len(rows), rows)
	}
	got := rows[0]
	if got.ToolName != "cline" || got.Model != clineTestModel || got.Date != "2026-12-03" {
		t.Fatalf("row identity=%+v", got)
	}
	if got.InputTokens != 1240 || got.OutputTokens != 360 || got.CacheReadTokens != 17000 || got.CacheWriteTokens != 500 {
		t.Fatalf("tokens in=%d out=%d cacheRead=%d cacheWrite=%d", got.InputTokens, got.OutputTokens, got.CacheReadTokens, got.CacheWriteTokens)
	}
	if got.Requests != 2 {
		t.Fatalf("requests=%d want 2", got.Requests)
	}
	if math.Abs(got.EstimatedCost-0.0163) > 1e-9 {
		t.Fatalf("cost=%v want recorded 0.0163", got.EstimatedCost)
	}
	if got.CostKind != types.CostKindActualSpend {
		t.Fatalf("costKind=%q want %q", got.CostKind, types.CostKindActualSpend)
	}
}

func TestClineDatesEachRequestByItsOwnTimestamp(t *testing.T) {
	_, storage := clineTestHome(t)
	root := filepath.Join(storage, "saoudrizwan.claude-dev")
	// One task spanning midnight UTC, with a file last written a week later.
	writeClineTask(t, root, "1764633500000", clineTestModel, utc("2026-12-09T12:00:00Z"),
		apiReqStarted(utc("2026-12-01T23:58:00Z"), map[string]any{"tokensIn": 100, "tokensOut": 10, "cost": 0.01}),
		apiReqStarted(utc("2026-12-02T00:03:00Z"), map[string]any{"tokensIn": 200, "tokensOut": 20, "cost": 0.02}),
	)

	rows := scanClineForTest(t, "cline")
	if len(rows) != 2 {
		t.Fatalf("rows=%d want 2: %+v", len(rows), rows)
	}
	if rows[0].Date != "2026-12-01" || rows[0].InputTokens != 100 {
		t.Fatalf("first row=%+v", rows[0])
	}
	if rows[1].Date != "2026-12-02" || rows[1].InputTokens != 200 {
		t.Fatalf("second row=%+v", rows[1])
	}
}

func TestClineKeepsRecordedZeroCost(t *testing.T) {
	_, storage := clineTestHome(t)
	root := filepath.Join(storage, "saoudrizwan.claude-dev")
	day := utc("2026-12-04T09:00:00Z")
	// A free model: Cline records cost 0 for a request with real tokens.
	writeClineTask(t, root, "1764838800000", clineTestModel, day,
		apiReqStarted(day, map[string]any{"tokensIn": 50000, "tokensOut": 4000, "cacheReads": 0, "cacheWrites": 0, "cost": 0}),
	)

	rows := scanClineForTest(t, "cline")
	if len(rows) != 1 {
		t.Fatalf("rows=%d want 1: %+v", len(rows), rows)
	}
	if rows[0].InputTokens != 50000 {
		t.Fatalf("input=%d want 50000", rows[0].InputTokens)
	}
	if rows[0].EstimatedCost != 0 {
		t.Fatalf("cost=%v want the recorded 0", rows[0].EstimatedCost)
	}
}

func TestClineEstimatesOnlyAMissingCost(t *testing.T) {
	_, storage := clineTestHome(t)
	root := filepath.Join(storage, "saoudrizwan.claude-dev")
	day := utc("2026-12-05T09:00:00Z")
	writeClineTask(t, root, "1764925200000", clineTestModel, day,
		apiReqStarted(day, map[string]any{"tokensIn": 3000, "tokensOut": 700, "cacheReads": 20000, "cacheWrites": 1000}),
	)

	rows := scanClineForTest(t, "cline")
	if len(rows) != 1 {
		t.Fatalf("rows=%d want 1: %+v", len(rows), rows)
	}
	want := EstimateCostForTool("cline", clineTestModel, 3000, 700, 20000, 1000)
	if want <= 0 {
		t.Fatalf("fixture model has no price: %v", want)
	}
	if math.Abs(rows[0].EstimatedCost-want) > 1e-12 {
		t.Fatalf("cost=%v want estimate %v", rows[0].EstimatedCost, want)
	}
	if rows[0].CostKind != types.CostKindEstimatedAPI {
		t.Fatalf("costKind=%q want %q", rows[0].CostKind, types.CostKindEstimatedAPI)
	}
}

func TestClineAndRooReadOnlyTheirOwnExtensionFolder(t *testing.T) {
	_, storage := clineTestHome(t)
	day := utc("2026-12-06T09:00:00Z")
	writeClineTask(t, filepath.Join(storage, "saoudrizwan.claude-dev"), "cline-task", clineTestModel, day,
		apiReqStarted(day, map[string]any{"tokensIn": 111, "tokensOut": 1, "cost": 0.1}),
	)
	writeClineTask(t, filepath.Join(storage, "rooveterinaryinc.roo-cline"), "roo-task", clineTestModel, day,
		apiReqStarted(day, map[string]any{"tokensIn": 222, "tokensOut": 2, "cost": 0.2}),
	)

	cline := scanClineForTest(t, "cline")
	if len(cline) != 1 || cline[0].InputTokens != 111 {
		t.Fatalf("cline rows=%+v want only the Cline task", cline)
	}
	roo := scanClineForTest(t, "roo")
	if len(roo) != 1 || roo[0].InputTokens != 222 || roo[0].ToolName != "roo" {
		t.Fatalf("roo rows=%+v want only the Roo task", roo)
	}
}

func TestClineReadsATaskSeenInTwoRootsOnce(t *testing.T) {
	home, storage := clineTestHome(t)
	day := utc("2026-12-07T09:00:00Z")
	usage := map[string]any{"tokensIn": 500, "tokensOut": 50, "cost": 0.05}
	writeClineTask(t, filepath.Join(storage, "saoudrizwan.claude-dev"), "same-task", clineTestModel, day, apiReqStarted(day, usage))
	writeClineTask(t, filepath.Join(home, ".cline", "data"), "same-task", clineTestModel, day.Add(time.Hour), apiReqStarted(day, usage))

	rows := scanClineForTest(t, "cline")
	if len(rows) != 1 || rows[0].InputTokens != 500 || rows[0].Requests != 1 {
		t.Fatalf("rows=%+v want the task counted once", rows)
	}
}

func TestClineBadTimestampFallsBackToFileDay(t *testing.T) {
	_, storage := clineTestHome(t)
	root := filepath.Join(storage, "saoudrizwan.claude-dev")
	dir := filepath.Join(root, "tasks", "bad-ts")
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatal(err)
	}
	text, _ := json.Marshal(map[string]any{"tokensIn": 100, "tokensOut": 50})
	writeJSON(t, filepath.Join(dir, "ui_messages.json"), []map[string]any{
		{"ts": "not-a-real-timestamp", "type": "say", "say": "api_req_started", "text": string(text)},
	})
	mod := utc("2026-12-08T12:00:00Z")
	if err := os.Chtimes(filepath.Join(dir, "ui_messages.json"), mod, mod); err != nil {
		t.Fatal(err)
	}

	rows := scanClineForTest(t, "cline")
	if len(rows) != 1 || rows[0].Date != "2026-12-08" || rows[0].InputTokens != 100 {
		t.Fatalf("rows=%+v", rows)
	}
	// No model in the task: the row keeps the tool name as its model.
	if rows[0].Model != "cline" {
		t.Fatalf("model=%q want cline", rows[0].Model)
	}
}
