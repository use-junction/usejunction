package platformdirs

import (
	"os"
	"path/filepath"
	"runtime"
	"slices"
	"testing"
)

func TestAntigravityConversationRootsIncludeACPAndOrca(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("GEMINI_HOME", "")
	t.Setenv("ANTIGRAVITY_CLI_ROOT", "")
	orca := filepath.Join(home, "Library", "Application Support", "orca")
	if err := os.MkdirAll(filepath.Join(orca, "agy-sessions", "abc123"), 0o755); err != nil {
		t.Fatal(err)
	}

	roots := AntigravityConversationRoots()
	if !slices.Contains(roots, filepath.Join(home, ".gemini", "antigravity-acp")) {
		t.Fatalf("roots = %v, want ~/.gemini/antigravity-acp", roots)
	}
	if runtime.GOOS == "darwin" {
		for _, want := range []string{
			filepath.Join(orca, "antigravity-chat", "antigravity-acp"),
			filepath.Join(orca, "agy-sessions", "abc123"),
		} {
			if !slices.Contains(roots, want) {
				t.Fatalf("roots = %v, want %s", roots, want)
			}
		}
	}

	t.Setenv("ANTIGRAVITY_CLI_ROOT", "/pinned")
	if got := AntigravityConversationRoots(); len(got) != 1 || got[0] != "/pinned" {
		t.Fatalf("pinned roots = %v", got)
	}
}
