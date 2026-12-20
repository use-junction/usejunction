package claudedirs

import (
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"testing"

	"github.com/usejunction/agent/internal/config"
	"github.com/usejunction/agent/internal/config/configtest"
)

// isolate gives the test an empty home and no Claude env vars.
func isolate(t *testing.T) string {
	t.Helper()
	configtest.WithIsolatedHome(t)
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	t.Setenv("CLAUDE_CONFIG_DIR", "")
	t.Setenv("CLAUDE_CONFIG_DIRS", "")
	// Temp dirs sit behind a symlink on macOS; Folders returns real paths.
	real, err := filepath.EvalSymlinks(home)
	if err != nil {
		t.Fatal(err)
	}
	return real
}

func mkdirs(t *testing.T, paths ...string) {
	t.Helper()
	for _, p := range paths {
		if err := os.MkdirAll(p, 0o700); err != nil {
			t.Fatal(err)
		}
	}
}

func TestProjectRootsDefaultsOnly(t *testing.T) {
	home := isolate(t)
	mkdirs(t, filepath.Join(home, ".claude", "projects"))

	got := ProjectRoots()
	want := []string{filepath.Join(home, ".claude", "projects")}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("ProjectRoots() = %v, want %v", got, want)
	}
	if folders := Folders(); len(folders) != 1 || !folders[0].Default {
		t.Fatalf("Folders() = %+v, want one default folder", folders)
	}
}

func TestDiscoversClaudeStarFoldersWithProjects(t *testing.T) {
	home := isolate(t)
	mkdirs(t,
		filepath.Join(home, ".claude", "projects"),
		filepath.Join(home, ".claude_personal", "projects"),
		filepath.Join(home, ".claude-work", "projects"),
		// No projects folder: not a Claude Code config folder.
		filepath.Join(home, ".claude-pool", "accounts"),
	)
	if err := os.WriteFile(filepath.Join(home, ".claude.json"), []byte("{}"), 0o600); err != nil {
		t.Fatal(err)
	}

	got := ProjectRoots()
	want := []string{
		filepath.Join(home, ".claude", "projects"),
		filepath.Join(home, ".claude-work", "projects"),
		filepath.Join(home, ".claude_personal", "projects"),
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("ProjectRoots() = %v, want %v", got, want)
	}
	for _, folder := range Folders() {
		if folder.Default != (folder.Dir == filepath.Join(home, ".claude")) {
			t.Fatalf("folder %s Default = %v", folder.Dir, folder.Default)
		}
	}
}

func TestHonoursClaudeConfigDirsAndDir(t *testing.T) {
	home := isolate(t)
	other := t.TempDir()
	otherReal, _ := filepath.EvalSymlinks(other)
	a := filepath.Join(otherReal, "a")
	b := filepath.Join(otherReal, "b")
	c := filepath.Join(otherReal, "c")
	mkdirs(t, filepath.Join(a, "projects"), filepath.Join(b, "projects"), filepath.Join(c, "projects"),
		filepath.Join(home, ".claude", "projects"))
	t.Setenv("CLAUDE_CONFIG_DIRS", a+string(os.PathListSeparator)+" "+string(os.PathListSeparator)+b)
	t.Setenv("CLAUDE_CONFIG_DIR", c)

	got := ProjectRoots()
	want := []string{
		filepath.Join(a, "projects"),
		filepath.Join(b, "projects"),
		filepath.Join(c, "projects"),
		filepath.Join(home, ".claude", "projects"),
	}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("ProjectRoots() = %v, want %v", got, want)
	}
}

func TestReadsClaudeConfigDirsSetting(t *testing.T) {
	home := isolate(t)
	elsewhere, _ := filepath.EvalSymlinks(t.TempDir())
	work := filepath.Join(elsewhere, "work-claude")
	mkdirs(t, filepath.Join(work, "projects"), filepath.Join(home, "alt", "projects"))
	cfg := map[string]any{"claudeConfigDirs": []string{work, "~/alt", "", filepath.Join(elsewhere, "missing")}}
	data, _ := json.Marshal(cfg)
	if err := os.MkdirAll(config.ConfigDir(), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(config.ConfigPath(), data, 0o600); err != nil {
		t.Fatal(err)
	}

	got := ProjectRoots()
	want := []string{filepath.Join(work, "projects"), filepath.Join(home, "alt", "projects")}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("ProjectRoots() = %v, want %v", got, want)
	}
}

func TestSamePathReachedTwiceIsListedOnce(t *testing.T) {
	home := isolate(t)
	real := filepath.Join(home, ".claude_personal")
	mkdirs(t, filepath.Join(real, "projects"), filepath.Join(home, ".claude", "projects"))
	// A symlinked config folder, the same folder named twice in env vars, and
	// a second folder whose projects folder links into another one.
	link := filepath.Join(home, "personal-link")
	if err := os.Symlink(real, link); err != nil {
		t.Fatal(err)
	}
	shared := filepath.Join(home, ".claude-shared")
	mkdirs(t, shared)
	if err := os.Symlink(filepath.Join(home, ".claude", "projects"), filepath.Join(shared, "projects")); err != nil {
		t.Fatal(err)
	}
	t.Setenv("CLAUDE_CONFIG_DIRS", link+string(os.PathListSeparator)+real)
	t.Setenv("CLAUDE_CONFIG_DIR", real+string(os.PathSeparator))

	got := ProjectRoots()
	want := []string{filepath.Join(real, "projects"), filepath.Join(home, ".claude", "projects")}
	if !reflect.DeepEqual(got, want) {
		t.Fatalf("ProjectRoots() = %v, want %v", got, want)
	}
	folders := Folders()
	if len(folders) != 3 {
		t.Fatalf("Folders() = %+v, want 3 folders", folders)
	}
	if folders[2].Dir != shared || folders[2].Projects != "" {
		t.Fatalf("shared folder = %+v, want its projects folder read once, under ~/.claude", folders[2])
	}
}
