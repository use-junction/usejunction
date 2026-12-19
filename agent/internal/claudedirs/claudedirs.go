// Package claudedirs lists every Claude Code config folder on this machine.
//
// Claude Code keeps one login and its session logs per config folder. Most
// people have only ~/.claude, but a second account is usually run with
// `CLAUDE_CONFIG_DIR=~/.claude_personal claude`. The agent runs as a background
// service and never sees a shell's environment, so it also reads a
// claudeConfigDirs list from its own config and looks for ~/.claude* folders
// that hold session logs.
package claudedirs

import (
	"os"
	"path/filepath"
	"sort"
	"strings"

	"github.com/usejunction/agent/internal/config"
)

// Folder is one Claude Code config folder.
type Folder struct {
	// Dir is the config folder with symlinks resolved.
	Dir string
	// Projects is Dir's projects folder with symlinks resolved. It is empty
	// when an earlier folder already reaches the same projects folder, so
	// its sessions are read once.
	Projects string
	// Default is true for ~/.claude and ~/.config/claude, whose login is
	// named in ~/.claude.json rather than inside the folder.
	Default bool
}

// Folders returns every Claude Code config folder that exists, in this
// order: CLAUDE_CONFIG_DIRS, CLAUDE_CONFIG_DIR, the claudeConfigDirs agent
// setting, ~/.claude, ~/.config/claude, then other ~/.claude* folders that
// hold a projects folder. A folder reached twice (a symlink, or the same path
// named twice) is listed once.
func Folders() []Folder {
	home, _ := os.UserHomeDir()
	var candidates []string
	if list := os.Getenv("CLAUDE_CONFIG_DIRS"); strings.TrimSpace(list) != "" {
		candidates = append(candidates, filepath.SplitList(list)...)
	}
	candidates = append(candidates, os.Getenv("CLAUDE_CONFIG_DIR"))
	candidates = append(candidates, configuredDirs()...)
	defaults := []string{filepath.Join(home, ".claude"), filepath.Join(home, ".config", "claude")}
	candidates = append(candidates, defaults...)
	candidates = append(candidates, discovered(home)...)

	defaultDirs := map[string]bool{}
	for _, d := range defaults {
		defaultDirs[resolve(d, home)] = true
	}

	var out []Folder
	seenDir := map[string]bool{}
	seenProjects := map[string]bool{}
	for _, candidate := range candidates {
		if strings.TrimSpace(candidate) == "" {
			continue
		}
		dir := resolve(candidate, home)
		if seenDir[dir] || !isDir(dir) {
			continue
		}
		seenDir[dir] = true
		folder := Folder{Dir: dir, Default: defaultDirs[dir]}
		projects := resolve(filepath.Join(dir, "projects"), home)
		if !seenProjects[projects] {
			seenProjects[projects] = true
			folder.Projects = projects
		}
		out = append(out, folder)
	}
	return out
}

// ProjectRoots lists the projects folders of every config folder, each once.
func ProjectRoots() []string {
	var out []string
	for _, folder := range Folders() {
		if folder.Projects != "" {
			out = append(out, folder.Projects)
		}
	}
	return out
}

// configuredDirs reads the claudeConfigDirs agent setting. A device that has
// not enrolled has no config and so no setting.
func configuredDirs() []string {
	cfg, err := config.Load()
	if err != nil || cfg == nil {
		return nil
	}
	return cfg.ClaudeConfigDirs
}

// discovered lists ~/.claude* folders other than ~/.claude that hold a
// projects folder, such as ~/.claude_personal or ~/.claude-work. Files such as
// ~/.claude.json are skipped.
func discovered(home string) []string {
	if home == "" {
		return nil
	}
	entries, err := os.ReadDir(home)
	if err != nil {
		return nil
	}
	var out []string
	for _, entry := range entries {
		name := entry.Name()
		if name == ".claude" || !strings.HasPrefix(name, ".claude") {
			continue
		}
		dir := filepath.Join(home, name)
		if isDir(dir) && isDir(filepath.Join(dir, "projects")) {
			out = append(out, dir)
		}
	}
	sort.Strings(out)
	return out
}

// resolve expands a leading ~, makes the path absolute and follows symlinks
// when the path exists.
func resolve(path, home string) string {
	path = strings.TrimSpace(path)
	if home != "" && (path == "~" || strings.HasPrefix(path, "~/") || strings.HasPrefix(path, `~\`)) {
		path = filepath.Join(home, path[1:])
	}
	if abs, err := filepath.Abs(path); err == nil {
		path = abs
	}
	if real, err := filepath.EvalSymlinks(path); err == nil {
		path = real
	}
	return filepath.Clean(path)
}

func isDir(path string) bool {
	info, err := os.Stat(path)
	return err == nil && info.IsDir()
}
