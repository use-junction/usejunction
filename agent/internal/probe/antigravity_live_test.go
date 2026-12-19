package probe

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync"
	"testing"
	"time"

	"github.com/usejunction/agent/internal/scan"
	"github.com/usejunction/agent/internal/types"
)

// liveFixture is an Antigravity root plus a fake language server answering
// per conversation id.
type liveFixture struct {
	root    string
	mu      sync.Mutex
	asked   map[string]int
	answers map[string]string // cascade id → generatorMetadata JSON array
}

func newLiveFixture(t *testing.T) *liveFixture {
	t.Helper()
	f := &liveFixture{root: t.TempDir(), asked: map[string]int{}, answers: map[string]string{}}
	t.Setenv("USEJUNCTION_HOME", t.TempDir())
	t.Setenv("ANTIGRAVITY_CLI_ROOT", f.root)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			CascadeID string `json:"cascadeId"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		f.mu.Lock()
		f.asked[body.CascadeID]++
		ans := f.answers[body.CascadeID]
		f.mu.Unlock()
		if ans == "" {
			ans = "[]"
		}
		_, _ = w.Write([]byte(`{"generatorMetadata":` + ans + `}`))
	}))
	t.Cleanup(srv.Close)
	restore := SetAntigravityLSEndpointForTest(srv.URL, "csrf")
	t.Cleanup(restore)
	return f
}

func (f *liveFixture) touch(t *testing.T, rel string, mod time.Time) {
	t.Helper()
	path := filepath.Join(f.root, rel)
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte{0x0a}, 0o644); err != nil {
		t.Fatal(err)
	}
	if !mod.IsZero() {
		if err := os.Chtimes(path, mod, mod); err != nil {
			t.Fatal(err)
		}
	}
}

func liveGen(responseID string, input int, createdAt string) string {
	start := ""
	if createdAt != "" {
		start = fmt.Sprintf(`,"chatStartMetadata":{"createdAt":%q}`, createdAt)
	}
	return fmt.Sprintf(`{"chatModel":{"responseModel":"gemini-3.6-flash","usage":{"inputTokens":"%d","outputTokens":"1","responseId":%q}%s}}`, input, responseID, start)
}

func writeLocalGenDB(t *testing.T, root, id, responseID string, input uint64, created time.Time) {
	t.Helper()
	conv := filepath.Join(root, "conversations")
	if err := os.MkdirAll(conv, 0o755); err != nil {
		t.Fatal(err)
	}
	db, err := sql.Open("sqlite", filepath.Join(conv, id+".db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if _, err := db.Exec(`CREATE TABLE gen_metadata (idx integer, data blob, size integer)`); err != nil {
		t.Fatal(err)
	}
	blob := scan.BuildAntigravityGenMetadataBlob("gemini-3.6-flash", scan.AntigravityUsageFixture{Input: input, Output: 1, ResponseID: responseID}, created.Unix())
	if _, err := db.Exec(`INSERT INTO gen_metadata (idx, data, size) VALUES (0, ?, 0)`, blob); err != nil {
		t.Fatal(err)
	}
}

func totalInput(rows []types.DailyUsage) int {
	n := 0
	for _, r := range rows {
		n += r.InputTokens
	}
	return n
}

// With the app open, a conversation that has a .db must not be counted again
// from the live server, and a .pb conversation that holds a generation the .db
// already counted (a fork) must not add it twice.
func TestAntigravityLiveDoesNotRecountDB(t *testing.T) {
	f := newLiveFixture(t)
	created := time.Now().UTC().Add(-48 * time.Hour)
	ts := created.Format(time.RFC3339)
	writeLocalGenDB(t, f.root, "with-db", "r1", 100, created)
	f.touch(t, "brain/with-db/x", time.Time{})
	f.touch(t, "conversations/forked.pb", time.Time{})
	f.answers["with-db"] = "[" + liveGen("r1", 100, ts) + "]"
	f.answers["forked"] = "[" + liveGen("r1", 100, ts) + "," + liveGen("r2", 7, ts) + "]"

	local, err := scan.ScanAntigravityLocal(true)
	if err != nil {
		t.Fatal(err)
	}
	live, err := ScanAntigravityUsageFromLS(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	merged := scan.MergeAntigravityUsage(local, live)
	if got := totalInput(merged); got != 107 {
		t.Fatalf("input = %d, want 107 (r1 once from the .db, r2 from live)", got)
	}
	if f.asked["with-db"] != 0 {
		t.Fatalf("live server was asked about a conversation that has a .db")
	}
}

// A live generation without createdAt is dated from the conversation file,
// never today.
func TestAntigravityLiveDatesFromFileNotToday(t *testing.T) {
	f := newLiveFixture(t)
	mod := time.Now().UTC().Add(-5 * 24 * time.Hour)
	f.touch(t, "conversations/pbonly.pb", mod)
	f.answers["pbonly"] = "[" + liveGen("r1", 10, "") + "]"

	rows, err := ScanAntigravityUsageFromLS(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	want := mod.Format("2006-01-02")
	if len(rows) != 1 || rows[0].Date != want {
		t.Fatalf("rows = %+v, want one row on %s", rows, want)
	}
}

// Live (.pb) usage stays in the scan after the app closes.
func TestAntigravityLiveSurvivesAppClosing(t *testing.T) {
	f := newLiveFixture(t)
	f.touch(t, "conversations/pbonly.pb", time.Time{})
	f.answers["pbonly"] = "[" + liveGen("r1", 10, time.Now().UTC().Add(-time.Hour).Format(time.RFC3339)) + "]"
	open, err := ScanAntigravityUsageFromLS(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if totalInput(open) != 10 {
		t.Fatalf("app open: rows = %+v", open)
	}

	// Close the app: no endpoint override and no language-server logs to find.
	restore := SetAntigravityLSEndpointForTest("", "")
	defer restore()
	t.Setenv("HOME", t.TempDir())
	closed, _ := ScanAntigravityUsageFromLS(context.Background())
	if totalInput(closed) != 10 {
		t.Fatalf("app closed: rows = %+v, want the kept .pb usage", closed)
	}
}

// Conversations in implicit/ are asked about too.
func TestAntigravityLiveReadsImplicitFolder(t *testing.T) {
	f := newLiveFixture(t)
	f.touch(t, "implicit/side.pb", time.Time{})
	f.answers["side"] = "[" + liveGen("r1", 3, time.Now().UTC().Add(-time.Hour).Format(time.RFC3339)) + "]"
	rows, err := ScanAntigravityUsageFromLS(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if totalInput(rows) != 3 || f.asked["side"] != 1 {
		t.Fatalf("rows = %+v asked = %v", rows, f.asked)
	}
}
