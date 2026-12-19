package providers

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/usejunction/agent/internal/platformdirs"
)

func isolateCopilotHome(t *testing.T) {
	t.Helper()
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	t.Setenv("APPDATA", filepath.Join(home, "AppData", "Roaming"))
	t.Setenv("XDG_CONFIG_HOME", filepath.Join(home, ".config"))
}

// Copilot Chat ships inside VS Code, so there is often no github.copilot-*
// extension folder; its storage alone must be enough to detect it.
func TestCopilotDetectsBuiltInChat(t *testing.T) {
	// Paths depend on HOME, so each case builds its path after isolating it.
	cases := map[string]func() string{
		"globalStorage": func() string {
			return filepath.Join(platformdirs.EditorUserDir("Code"), "globalStorage", "github.copilot-chat")
		},
		"insiders chatSessions": func() string {
			return filepath.Join(platformdirs.EditorUserDir("Code - Insiders"), "workspaceStorage", "abc123", "chatSessions")
		},
		"vscodium chatSessions": func() string {
			return filepath.Join(platformdirs.EditorUserDir("VSCodium"), "workspaceStorage", "abc123", "chatSessions")
		},
		"extension folder": func() string {
			return filepath.Join(platformdirs.Home(), ".vscode", "extensions", "github.copilot-chat-0.30.0")
		},
	}
	for name, path := range cases {
		t.Run(name, func(t *testing.T) {
			isolateCopilotHome(t)
			dir := path()
			if err := os.MkdirAll(dir, 0o755); err != nil {
				t.Fatal(err)
			}
			status, err := (&CopilotProvider{}).Detect(context.Background())
			if err != nil {
				t.Fatal(err)
			}
			if !status.Detected || status.ConfigPath == "" {
				t.Fatalf("not detected from %s: %+v", dir, status)
			}
		})
	}
}

func TestCopilotNotDetectedWithoutData(t *testing.T) {
	isolateCopilotHome(t)
	// Cursor's own storage is not Copilot.
	if err := os.MkdirAll(filepath.Join(platformdirs.CursorUserDir(), "workspaceStorage", "abc123", "chatSessions"), 0o755); err != nil {
		t.Fatal(err)
	}
	status, err := (&CopilotProvider{}).Detect(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if status.Detected {
		t.Fatalf("detected with no Copilot data: %+v", status)
	}
}
