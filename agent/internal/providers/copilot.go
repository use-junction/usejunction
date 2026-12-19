package providers

import (
	"context"
	"os"
	"path/filepath"
	"strings"

	"github.com/usejunction/agent/internal/platformdirs"
	"github.com/usejunction/agent/internal/probe"
	"github.com/usejunction/agent/internal/scan"
	"github.com/usejunction/agent/internal/types"
)

type CopilotProvider struct{}

func (p *CopilotProvider) ID() string { return "copilot" }

func (p *CopilotProvider) Detect(ctx context.Context) (*types.ToolStatus, error) {
	configPath := copilotExtensionDir()
	if configPath == "" {
		configPath = copilotChatStorageDir()
	}
	detected := configPath != ""
	return &types.ToolStatus{ToolName: p.ID(), Detected: detected, Configured: detected, ConfigPath: configPath}, nil
}

// copilotExtensionDir finds an installed github.copilot* extension folder.
func copilotExtensionDir() string {
	for _, root := range platformdirs.ExtensionRoots() {
		entries, err := os.ReadDir(root)
		if err != nil {
			continue
		}
		for _, entry := range entries {
			if strings.HasPrefix(strings.ToLower(entry.Name()), "github.copilot-") {
				return filepath.Join(root, entry.Name())
			}
		}
	}
	return ""
}

// copilotChatStorageDir finds Copilot Chat data in a VS Code profile. Copilot
// Chat now ships inside VS Code, so there may be no extension folder at all.
func copilotChatStorageDir() string {
	for _, userDir := range platformdirs.VSCodeUserDirs() {
		dir := filepath.Join(userDir, "globalStorage", "github.copilot-chat")
		if st, err := os.Stat(dir); err == nil && st.IsDir() {
			return dir
		}
	}
	for _, userDir := range platformdirs.VSCodeUserDirs() {
		matches, _ := filepath.Glob(filepath.Join(userDir, "workspaceStorage", "*", "chatSessions"))
		for _, dir := range matches {
			if st, err := os.Stat(dir); err == nil && st.IsDir() {
				return filepath.Join(userDir, "workspaceStorage")
			}
		}
	}
	return ""
}

func (p *CopilotProvider) AccountIdentity(ctx context.Context) (*types.ToolAccount, error) {
	account, err := probe.CopilotAccountIdentity(ctx)
	if err != nil || account == nil {
		return &types.ToolAccount{ToolName: p.ID(), LoginMethod: "github", AuthPresent: false}, nil
	}
	return account, nil
}

func (p *CopilotProvider) ProbeQuota(ctx context.Context) ([]types.QuotaSnapshot, error) {
	quotas, _, err := probe.ProbeCopilotQuota(ctx)
	return quotas, err
}

func (p *CopilotProvider) ScanLocalUsage(ctx context.Context, refresh bool) ([]types.DailyUsage, error) {
	return scan.ScanCopilot(refresh)
}
