package providers

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/usejunction/agent/internal/config/configtest"
	"github.com/usejunction/agent/internal/scan"
)

func writeTestFile(t *testing.T, path, body string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
}

func writeTestSession(t *testing.T, projects, sessionID string, output int) {
	t.Helper()
	line := fmt.Sprintf(`{"type":"assistant","sessionId":"%s","requestId":"req-%s","timestamp":"%s","message":{"id":"msg-%s","model":"claude-opus-5","usage":{"input_tokens":10,"output_tokens":%d}}}`,
		sessionID, sessionID, time.Now().UTC().Format(time.RFC3339), sessionID, output)
	writeTestFile(t, filepath.Join(projects, "-repo", sessionID+".jsonl"), line+"\n")
}

// isolatedClaudeHome gives the test an empty home, agent data dir and no
// Claude env vars.
func isolatedClaudeHome(t *testing.T) string {
	t.Helper()
	configtest.WithIsolatedHome(t)
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	t.Setenv("APPDATA", filepath.Join(home, "AppData", "Roaming"))
	t.Setenv("CLAUDE_CONFIG_DIR", "")
	t.Setenv("CLAUDE_CONFIG_DIRS", "")
	scan.SetSignedInAccount("claude", "work@acme.dev")
	t.Cleanup(func() {
		scan.SetSignedInAccount("claude", "")
		scan.SetSessionAccounts("claude", nil)
		scan.SetRootAccounts("claude", nil)
	})
	return home
}

func outputByClaudeAccount(t *testing.T) map[string]int {
	t.Helper()
	rows, err := (&ClaudeProvider{}).ScanLocalUsage(context.Background(), true)
	if err != nil {
		t.Fatal(err)
	}
	out := map[string]int{}
	for _, row := range rows {
		key := row.AccountKey
		if scan.Unattributed(row) {
			key = "(unattributed)"
		}
		out[key] += row.OutputTokens
	}
	return out
}

func TestClaudeScanFilesEachConfigFolderUnderItsOwnLogin(t *testing.T) {
	home := isolatedClaudeHome(t)
	writeTestFile(t, filepath.Join(home, ".claude.json"),
		`{"oauthAccount":{"accountUuid":"uuid-work","emailAddress":"work@acme.dev"}}`)
	writeTestSession(t, filepath.Join(home, ".claude", "projects"), "s-work", 7)
	// Found without any env var: a ~/.claude* folder holding projects/.
	writeTestFile(t, filepath.Join(home, ".claude_personal", ".claude.json"),
		`{"oauthAccount":{"accountUuid":"uuid-home","emailAddress":"me@home.dev"}}`)
	writeTestSession(t, filepath.Join(home, ".claude_personal", "projects"), "s-home", 5)
	// A folder nobody is signed into is never credited to the signed-in login.
	writeTestSession(t, filepath.Join(home, ".claude-old", "projects"), "s-old", 3)

	got := outputByClaudeAccount(t)
	want := map[string]int{"work@acme.dev": 7, "me@home.dev": 5, "(unattributed)": 3}
	if fmt.Sprint(got) != fmt.Sprint(want) {
		t.Fatalf("output by account = %v, want %v", got, want)
	}
}

func TestClaudeScanReadsClaudeConfigDirs(t *testing.T) {
	home := isolatedClaudeHome(t)
	elsewhere := t.TempDir()
	a := filepath.Join(elsewhere, "a")
	b := filepath.Join(elsewhere, "b")
	writeTestFile(t, filepath.Join(a, ".claude.json"), `{"oauthAccount":{"accountUuid":"uuid-a","emailAddress":"a@acme.dev"}}`)
	writeTestFile(t, filepath.Join(b, ".claude.json"), `{"oauthAccount":{"accountUuid":"uuid-b"}}`)
	writeTestSession(t, filepath.Join(a, "projects"), "s-a", 4)
	writeTestSession(t, filepath.Join(b, "projects"), "s-b", 6)
	writeTestSession(t, filepath.Join(home, ".claude", "projects"), "s-default", 1)
	// The same folder named twice, once through a symlink, counts once.
	link := filepath.Join(elsewhere, "a-link")
	if err := os.Symlink(a, link); err != nil {
		t.Fatal(err)
	}
	sep := string(os.PathListSeparator)
	t.Setenv("CLAUDE_CONFIG_DIRS", a+sep+b+sep+link)
	t.Setenv("CLAUDE_CONFIG_DIR", a)

	got := outputByClaudeAccount(t)
	// ~/.claude has no ~/.claude.json, so it keeps the signed-in login.
	want := map[string]int{"a@acme.dev": 4, "claude:uuid-b": 6, "work@acme.dev": 1}
	if fmt.Sprint(got) != fmt.Sprint(want) {
		t.Fatalf("output by account = %v, want %v", got, want)
	}
}
