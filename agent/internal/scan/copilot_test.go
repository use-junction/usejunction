package scan

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"math"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/usejunction/agent/internal/config"
	"github.com/usejunction/agent/internal/platformdirs"
	"github.com/usejunction/agent/internal/types"
)

// Fixtures under testdata/copilot are trimmed copies of real VS Code chat
// session journals with every piece of text replaced by "<placeholder>".
func copilotFixtureRoots() (workspaceRoots, globalRoots []string) {
	base := filepath.Join("testdata", "copilot")
	return []string{
			filepath.Join(base, "insiders", "workspaceStorage"),
			filepath.Join(base, "stable", "workspaceStorage"),
		}, []string{
			filepath.Join(base, "insiders", "globalStorage"),
			filepath.Join(base, "stable", "globalStorage"),
		}
}

func copilotRowsByKey(rows []types.DailyUsage) map[string]types.DailyUsage {
	out := map[string]types.DailyUsage{}
	for _, r := range rows {
		out[r.Date+"|"+r.Model+"|"+r.Source] = r
	}
	return out
}

type copilotWant struct {
	in, out, cacheRead, requests int
}

func checkCopilotRow(t *testing.T, rows map[string]types.DailyUsage, key string, want copilotWant) types.DailyUsage {
	t.Helper()
	got, ok := rows[key]
	if !ok {
		t.Fatalf("no row %s; rows: %v", key, rows)
	}
	if got.InputTokens != want.in || got.OutputTokens != want.out || got.CacheReadTokens != want.cacheRead || got.Requests != want.requests {
		t.Fatalf("%s = in %d out %d cache %d requests %d, want in %d out %d cache %d requests %d",
			key, got.InputTokens, got.OutputTokens, got.CacheReadTokens, got.Requests,
			want.in, want.out, want.cacheRead, want.requests)
	}
	if got.ToolName != "copilot" || got.MetricKind != types.MetricKindUsage || got.TokenSemantics != types.TokenSemanticsAnthropic {
		t.Fatalf("%s labels = %q %q %q", key, got.ToolName, got.MetricKind, got.TokenSemantics)
	}
	return got
}

func TestCopilotChatSessionJournals(t *testing.T) {
	rows := collectCopilotUsage(copilotFixtureRoots())
	byKey := copilotRowsByKey(rows)

	// request_a1 wrote completionTokens twice (1173, then 7018); the replay
	// keeps the final value, and the root count wins over metadata.outputTokens.
	checkCopilotRow(t, byKey, "2026-05-19|gpt-5.2-codex|copilot_chat_sessions", copilotWant{in: 54765, out: 7018, requests: 1})
	// No resolvedModel: the picked model names it. The copy of session-a in
	// ws-c is not counted again.
	checkCopilotRow(t, byKey, "2026-05-20|claude-sonnet-4.6|copilot_chat_sessions", copilotWant{in: 57383, out: 1259, requests: 1})

	// modelTotals win over the last-round metadata: (20000+1000) - 15000
	// cached, and copilotCredits price it at $0.01 a credit.
	billed := checkCopilotRow(t, byKey, "2026-05-21|claude-sonnet-4.6|copilot_chat_sessions", copilotWant{in: 6000, out: 850, cacheRead: 15000, requests: 1})
	if math.Abs(billed.EstimatedCost-0.025) > 1e-9 || billed.CostKind != types.CostKindActualSpend {
		t.Fatalf("billed request cost = %v %q, want 0.025 actual_spend", billed.EstimatedCost, billed.CostKind)
	}
	// Claude SDK totals leave the cache out of input already (400 < 5000), and
	// an Auto pick takes its model from the autoModeResolution part.
	haiku := checkCopilotRow(t, byKey, "2026-05-21|claude-haiku-4.5|copilot_chat_sessions", copilotWant{in: 400, out: 120, cacheRead: 5000, requests: 1})
	if haiku.CostKind != types.CostKindEstimatedAPI || haiku.EstimatedCost <= 0 {
		t.Fatalf("estimated request cost = %v %q", haiku.EstimatedCost, haiku.CostKind)
	}

	// Legacy .json snapshot in VS Code stable.
	checkCopilotRow(t, byKey, "2026-02-09|gpt-4.1|copilot_chat_sessions", copilotWant{in: 1200, out: 80, requests: 1})
	// Empty-window session; no request timestamp, so the session's creation date.
	checkCopilotRow(t, byKey, "2026-06-04|gpt-5-mini|copilot_chat_sessions", copilotWant{in: 500, out: 40, requests: 1})

	if len(rows) != 6 {
		t.Fatalf("got %d rows, want 6: %+v", len(rows), rows)
	}
	for _, r := range rows {
		if r.Repository != nil {
			t.Fatalf("remote workspace got a repository: %+v", r)
		}
	}

	raw, err := json.Marshal(rows)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(raw), "placeholder") {
		t.Fatalf("journal text leaked into usage rows: %s", raw)
	}
}

func TestCopilotJournalReplay(t *testing.T) {
	path := filepath.Join(t.TempDir(), "s.jsonl")
	lines := []string{
		`{"kind":0,"v":{"sessionId":"s","requests":[{"requestId":"r0"}]}}`,
		`{"kind":1,"k":["requests",0,"result"],"v":{"metadata":{"promptTokens":10}}}`,
		`{"kind":1,"k":["requests",0,"result","metadata","promptTokens"],"v":25}`,
		`{"kind":2,"v":[{"requestId":"r1"}]}`,
		`{"kind":1,"k":["requests",3,"completionTokens"],"v":7}`,
		`{"kind":1,"k":["__proto__",-1],"v":1}`,
		`{"kind":2,"k":[],"v":[{"requestId":"ignored"}]}`,
	}
	if err := os.WriteFile(path, []byte(strings.Join(lines, "\n")), 0o600); err != nil {
		t.Fatal(err)
	}
	f, err := os.Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer f.Close()
	root, _ := replayCopilotJournal(f).(map[string]any)
	reqs, _ := root["requests"].([]any)
	if len(reqs) != 4 {
		t.Fatalf("requests = %d, want 4 (r0, r1, a gap, and index 3)", len(reqs))
	}
	r0 := reqs[0].(map[string]any)
	meta := r0["result"].(map[string]any)["metadata"].(map[string]any)
	if meta["promptTokens"] != float64(25) {
		t.Fatalf("promptTokens = %v, want the later 25", meta["promptTokens"])
	}
	if reqs[2] != nil || reqs[3].(map[string]any)["completionTokens"] != float64(7) {
		t.Fatalf("sparse set = %v", reqs)
	}
}

func writeCopilotTracesDB(t *testing.T, path string, spans [][]any, attrs [][]any) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	db, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	// Schema from codeburn's tests (tests/providers/copilot.test.ts).
	if _, err := db.Exec(`
		CREATE TABLE spans (
			span_id TEXT PRIMARY KEY NOT NULL,
			trace_id TEXT NOT NULL,
			operation_name TEXT,
			start_time_ms INTEGER NOT NULL DEFAULT 0,
			response_model TEXT
		);
		CREATE TABLE span_attributes (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			span_id TEXT NOT NULL,
			key TEXT NOT NULL,
			value TEXT
		);`); err != nil {
		t.Fatal(err)
	}
	for _, s := range spans {
		if _, err := db.Exec(`INSERT INTO spans VALUES (?, ?, ?, ?, ?)`, s...); err != nil {
			t.Fatal(err)
		}
	}
	for _, a := range attrs {
		if _, err := db.Exec(`INSERT INTO span_attributes (span_id, key, value) VALUES (?, ?, ?)`, a...); err != nil {
			t.Fatal(err)
		}
	}
}

func writeCopilotJournal(t *testing.T, path string, lines ...string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(strings.Join(lines, "\n")+"\n"), 0o600); err != nil {
		t.Fatal(err)
	}
}

func TestCopilotOtelTracesDB(t *testing.T) {
	dir := t.TempDir()
	wsRoot := filepath.Join(dir, "workspaceStorage")
	globalRoot := filepath.Join(dir, "globalStorage")

	t0 := time.Date(2026, 5, 22, 10, 0, 0, 0, time.UTC).UnixMilli()
	writeCopilotTracesDB(t, filepath.Join(globalRoot, "github.copilot-chat", "agent-traces.db"),
		[][]any{
			{"sp-agent", "tr-1", "invoke_agent", t0 + 100, nil},
			{"sp-chat1", "tr-1", "chat", t0 + 1000, "claude-sonnet-4.6"},
			{"sp-tool", "tr-1", "execute_tool", t0 + 2000, nil},
			{"sp-chat2", "tr-1", "chat", t0 + 5000, nil},
			{"sp-orphan", "tr-2", "chat", t0 + 6000, "gpt-5-mini"},
		},
		[][]any{
			{"sp-agent", "gen_ai.conversation.id", "session-x"},
			{"sp-agent", "github.copilot.git.repository", "https://github.com/example-org/example-repo.git"},
			{"sp-chat1", "gen_ai.response.model", "claude-sonnet-4.6"},
			{"sp-chat1", "gen_ai.usage.input_tokens", "12000"},
			{"sp-chat1", "gen_ai.usage.output_tokens", "300"},
			{"sp-chat1", "gen_ai.usage.cache_read.input_tokens", "10000"},
			{"sp-chat2", "gen_ai.request.model", "gpt-5-mini"},
			{"sp-chat2", "gen_ai.usage.input_tokens", "2000"},
			{"sp-chat2", "gen_ai.usage.output_tokens", "100"},
			{"sp-chat2", "gen_ai.usage.cache_read.input_tokens", "2500"},
			{"sp-tool", "gen_ai.tool.name", "read_file"},
			// A chat span in a trace with no conversation is not counted.
			{"sp-orphan", "gen_ai.usage.input_tokens", "999"},
			{"sp-orphan", "gen_ai.usage.output_tokens", "1"},
		})

	// The journal of the same session: its first request is the one OTel
	// recorded (spans fall in its window) and is dropped; the later one is kept.
	writeCopilotJournal(t, filepath.Join(wsRoot, "ws-x", "chatSessions", "session-x.jsonl"),
		fmt.Sprintf(`{"kind":0,"v":{"sessionId":"session-x","requests":[{"requestId":"x1","timestamp":%d,"modelId":"copilot/claude-sonnet-4.6","result":{"metadata":{"promptTokens":7000,"resolvedModel":"claude-sonnet-4.6"}},"completionTokens":400}]}}`, t0),
		fmt.Sprintf(`{"kind":2,"v":[{"requestId":"x2","timestamp":%d,"modelId":"copilot/gpt-5-mini","result":{"metadata":{"promptTokens":300}},"completionTokens":20}]}`, t0+60_000),
	)

	rows := collectCopilotUsage([]string{wsRoot}, []string{globalRoot})
	byKey := copilotRowsByKey(rows)

	sonnet := checkCopilotRow(t, byKey, "2026-05-22|claude-sonnet-4.6|copilot_traces", copilotWant{in: 2000, out: 300, cacheRead: 10000, requests: 1})
	if sonnet.Repository == nil || sonnet.Repository.Owner != "example-org" || sonnet.Repository.Name != "example-repo" {
		t.Fatalf("repository = %+v", sonnet.Repository)
	}
	// input_tokens below the cached count is already uncached.
	checkCopilotRow(t, byKey, "2026-05-22|gpt-5-mini|copilot_traces", copilotWant{in: 2000, out: 100, cacheRead: 2500, requests: 1})
	checkCopilotRow(t, byKey, "2026-05-22|gpt-5-mini|copilot_chat_sessions", copilotWant{in: 300, out: 20, requests: 1})
	if _, ok := byKey["2026-05-22|claude-sonnet-4.6|copilot_chat_sessions"]; ok {
		t.Fatalf("journal request recorded by OTel was counted twice: %+v", rows)
	}
	if len(rows) != 3 {
		t.Fatalf("got %d rows, want 3: %+v", len(rows), rows)
	}
}

func TestCopilotWorkspaceRepository(t *testing.T) {
	if _, err := exec.LookPath("git"); err != nil {
		t.Skip("git not installed")
	}
	dir := t.TempDir()
	repo := filepath.Join(dir, "checkout")
	if err := os.MkdirAll(repo, 0o755); err != nil {
		t.Fatal(err)
	}
	for _, args := range [][]string{{"init", "-q"}, {"remote", "add", "origin", "git@github.com:example-org/example-repo.git"}} {
		if out, err := exec.Command("git", append([]string{"-C", repo}, args...)...).CombinedOutput(); err != nil {
			t.Fatalf("git %v: %v %s", args, err, out)
		}
	}
	ws := filepath.Join(dir, "workspaceStorage", "ws-r")
	folder := (&url.URL{Scheme: "file", Path: filepath.ToSlash(repo)}).String()
	if !strings.HasPrefix(filepath.ToSlash(repo), "/") {
		folder = (&url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(repo)}).String()
	}
	if err := os.MkdirAll(ws, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(ws, "workspace.json"), []byte(`{"folder":"`+folder+`"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	writeCopilotJournal(t, filepath.Join(ws, "chatSessions", "session-r.jsonl"),
		`{"kind":0,"v":{"sessionId":"session-r","requests":[{"requestId":"r1","timestamp":1779354000000,"modelId":"copilot/gpt-5-mini","result":{"metadata":{"promptTokens":100}},"completionTokens":10}]}}`)

	rows := collectCopilotUsage([]string{filepath.Join(dir, "workspaceStorage")}, nil)
	if len(rows) != 1 {
		t.Fatalf("rows = %+v", rows)
	}
	got := rows[0].Repository
	if got == nil || got.Host != "github.com" || got.Owner != "example-org" || got.Name != "example-repo" {
		t.Fatalf("repository = %+v", got)
	}
}

// ScanCopilot finds VS Code's built-in Copilot Chat journals under the
// platform's editor folders.
func TestScanCopilotReadsBuiltInChatSessions(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	t.Setenv("APPDATA", filepath.Join(home, "AppData", "Roaming"))
	t.Setenv("XDG_CONFIG_HOME", filepath.Join(home, ".config"))
	t.Setenv("USEJUNCTION_HOME", filepath.Join(home, ".usejunction"))
	if err := config.ApplyRuntimeProfile("", ""); err != nil {
		t.Fatal(err)
	}

	ts := time.Now().UTC().Add(-48 * time.Hour)
	writeCopilotJournal(t, filepath.Join(platformdirs.EditorUserDir("Code"), "workspaceStorage", "h1", "chatSessions", "s1.jsonl"),
		`{"kind":0,"v":{"sessionId":"s1","requests":[]}}`,
		fmt.Sprintf(`{"kind":2,"k":["requests"],"v":[{"requestId":"q1","timestamp":%d,"modelId":"copilot/gpt-5.2-codex","message":{"text":"<placeholder>"},"response":[]}]}`, ts.UnixMilli()),
		`{"kind":1,"k":["requests",0,"completionTokens"],"v":90}`,
		`{"kind":1,"k":["requests",0,"result"],"v":{"metadata":{"promptTokens":4000,"outputTokens":80,"resolvedModel":"gpt-5.2-codex"}}}`,
		`{"kind":1,"k":["requests",0,"completionTokens"],"v":120}`,
	)

	rows, err := ScanCopilot(true)
	if err != nil {
		t.Fatal(err)
	}
	if len(rows) != 1 {
		t.Fatalf("rows = %+v", rows)
	}
	r := rows[0]
	if r.Date != ts.Format("2006-01-02") || r.Model != "gpt-5.2-codex" || r.InputTokens != 4000 || r.OutputTokens != 120 || r.Requests != 1 {
		t.Fatalf("row = %+v", r)
	}
}
