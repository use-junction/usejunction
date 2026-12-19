package providers

import (
	"context"
	"os"
	"path/filepath"

	"github.com/usejunction/agent/internal/platformdirs"
	"github.com/usejunction/agent/internal/scan"
	"github.com/usejunction/agent/internal/types"
)

// ClineProvider handles Cline and Roo — VS Code extension-based tools
// detected by their globalStorage directory name. OpenCode has its own provider.
type ClineProvider struct {
	// Tool is one of "cline" or "roo".
	Tool string
}

func (p *ClineProvider) ID() string {
	if p.Tool != "" {
		return p.Tool
	}
	return "cline"
}

func (p *ClineProvider) Detect(ctx context.Context) (*types.ToolStatus, error) {
	globalStorageDirs := platformdirs.GlobalStorageRoots()

	detected := false
	for _, base := range globalStorageDirs {
		if !dirExists(base) {
			continue
		}
		entries, err := os.ReadDir(base)
		if err != nil {
			continue
		}
		for _, e := range entries {
			if e.IsDir() && p.matchesExtension(e.Name()) {
				detected = true
				break
			}
		}
		if detected {
			break
		}
	}

	// Cline's standalone and JetBrains builds keep the same task tree here.
	if !detected && p.ID() == "cline" {
		detected = dirExists(filepath.Join(platformdirs.Home(), ".cline", "data", "tasks"))
	}

	return &types.ToolStatus{
		ToolName:   p.ID(),
		Detected:   detected,
		Configured: false,
	}, nil
}

// matchesExtension compares against the exact extension ids. A substring
// match on "cline" detected Roo ("rooveterinaryinc.roo-cline") as Cline and
// missed Cline itself ("saoudrizwan.claude-dev").
func (p *ClineProvider) matchesExtension(dirName string) bool {
	return scan.IsClineExtensionDir(p.ID(), dirName)
}

func (p *ClineProvider) AccountIdentity(ctx context.Context) (*types.ToolAccount, error) {
	return &types.ToolAccount{ToolName: p.ID(), LoginMethod: "unknown"}, nil
}

func (p *ClineProvider) ProbeQuota(ctx context.Context) ([]types.QuotaSnapshot, error) {
	return nil, nil
}

func (p *ClineProvider) ScanLocalUsage(ctx context.Context, refresh bool) ([]types.DailyUsage, error) {
	return scan.ScanClineFamily(p.ID(), refresh)
}
