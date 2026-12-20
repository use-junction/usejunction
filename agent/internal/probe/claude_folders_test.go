package probe

import (
	"path/filepath"
	"reflect"
	"testing"

	"github.com/usejunction/agent/internal/config/configtest"
)

// claudeHome builds a fake home with a default Claude folder signed in as
// work@acme.dev and a second folder (~/.claude_personal) signed in as
// me@home.dev. Returns the home with symlinks resolved.
func claudeHome(t *testing.T) string {
	t.Helper()
	configtest.WithIsolatedHome(t)
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	t.Setenv("CLAUDE_CONFIG_DIR", "")
	t.Setenv("CLAUDE_CONFIG_DIRS", "")
	real, err := filepath.EvalSymlinks(home)
	if err != nil {
		t.Fatal(err)
	}
	writeFile(t, filepath.Join(real, ".claude", "projects", "-repo", "s1.jsonl"), "")
	writeFile(t, filepath.Join(real, ".claude.json"),
		`{"oauthAccount":{"accountUuid":"uuid-work","emailAddress":"Work@Acme.dev","organizationUuid":"org-work","organizationType":"claude_team"}}`)
	writeFile(t, filepath.Join(real, ".claude_personal", "projects", "-repo", "s2.jsonl"), "")
	writeFile(t, filepath.Join(real, ".claude_personal", ".claude.json"),
		`{"oauthAccount":{"accountUuid":"uuid-home","emailAddress":"me@home.dev","organizationUuid":"org-home","organizationType":"claude_max"}}`)
	return real
}

func TestClaudeProjectRootAccountsUsesEachFoldersLogin(t *testing.T) {
	home := claudeHome(t)
	// A folder nobody is signed into.
	writeFile(t, filepath.Join(home, ".claude-old", "projects", "-repo", "s3.jsonl"), "")

	got := ClaudeProjectRootAccounts()
	want := map[string]string{
		filepath.Join(home, ".claude", "projects"):          "work@acme.dev",
		filepath.Join(home, ".claude_personal", "projects"): "me@home.dev",
		filepath.Join(home, ".claude-old", "projects"):      "",
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("ClaudeProjectRootAccounts() = %v, want %v", got, want)
	}
}

func TestClaudeProjectRootAccountsLeavesUnknownDefaultFolderOut(t *testing.T) {
	configtest.WithIsolatedHome(t)
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("CLAUDE_CONFIG_DIR", "")
	t.Setenv("CLAUDE_CONFIG_DIRS", "")
	writeFile(t, filepath.Join(home, ".claude", "projects", "-repo", "s1.jsonl"), "")

	// No ~/.claude.json: the default folder keeps falling back to the
	// signed-in login, which is read from that same folder.
	if got := ClaudeProjectRootAccounts(); len(got) != 0 {
		t.Fatalf("ClaudeProjectRootAccounts() = %v, want none", got)
	}
}

func TestClaudeOtherAccountsListsConfigFolderLogins(t *testing.T) {
	claudeHome(t)

	got := ClaudeOtherAccounts()
	if len(got) != 1 {
		t.Fatalf("ClaudeOtherAccounts() = %+v, want only the personal folder's login", got)
	}
	account := got[0]
	if account.AccountKey != "me@home.dev" || account.Email != "me@home.dev" || account.OrgKey != "org-home" ||
		account.Plan != "max" || account.LoginMethod != "config_dir" || !account.AuthPresent {
		t.Fatalf("personal login = %+v", account)
	}
}

func TestClaudeOtherAccountsNamesDesktopLoginFromItsFolder(t *testing.T) {
	home := claudeHome(t)
	// The personal login also ran a desktop session: it is listed once, under
	// the same key its folder's rows carry.
	writeFile(t, filepath.Join(home, "Library", "Application Support", "Claude", "claude-code-sessions", "uuid-home", "org-home", "local_1.json"),
		`{"cliSessionId":"s9"}`)
	writeFile(t, filepath.Join(home, "AppData", "Roaming", "Claude", "claude-code-sessions", "uuid-home", "org-home", "local_1.json"),
		`{"cliSessionId":"s9"}`)
	writeFile(t, filepath.Join(home, ".config", "Claude", "claude-code-sessions", "uuid-home", "org-home", "local_1.json"),
		`{"cliSessionId":"s9"}`)
	t.Setenv("APPDATA", filepath.Join(home, "AppData", "Roaming"))

	got := ClaudeOtherAccounts()
	if len(got) != 1 || got[0].AccountKey != "me@home.dev" {
		t.Fatalf("ClaudeOtherAccounts() = %+v, want one login keyed me@home.dev", got)
	}
	if keys := ClaudeSessionAccountKeys(); keys["s9"] != "me@home.dev" {
		t.Fatalf("desktop session key = %q, want me@home.dev", keys["s9"])
	}
}
