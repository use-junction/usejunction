package probe

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"

	"github.com/usejunction/agent/internal/claudedirs"
)

// ClaudeFolderAccount is the login that owns one Claude Code config folder,
// read from the oauthAccount Claude Code writes into the folder's .claude.json
// when someone signs in. Tokens are never read here.
type ClaudeFolderAccount struct {
	Folder      claudedirs.Folder
	AccountUUID string
	Email       string
	Plan        string
	OrgUUID     string
}

// Key is the account key usage rows from this folder are filed under.
func (a ClaudeFolderAccount) Key() string {
	return ClaudeAccountKey(a.AccountUUID, a.Email)
}

// claudeJSONCandidates lists where a folder's login is named. Claude Code
// keeps the default folder's settings beside it in ~/.claude.json and a
// CLAUDE_CONFIG_DIR folder's inside that folder.
func claudeJSONCandidates(folder claudedirs.Folder, home string) []string {
	own := filepath.Join(folder.Dir, ".claude.json")
	if folder.Default && home != "" {
		return []string{filepath.Join(home, ".claude.json"), own}
	}
	return []string{own}
}

// claudeFolderAccount reads the login that owns folder. ok is false when no
// settings file names one.
func claudeFolderAccount(folder claudedirs.Folder, home string) (account ClaudeFolderAccount, ok bool) {
	for _, path := range claudeJSONCandidates(folder, home) {
		data, err := os.ReadFile(path)
		if err != nil {
			continue
		}
		var doc struct {
			OAuthAccount *claudeJSONOAuthAccount `json:"oauthAccount"`
		}
		if json.Unmarshal(data, &doc) != nil || doc.OAuthAccount == nil {
			continue
		}
		oa := *doc.OAuthAccount
		uuid := strings.TrimSpace(oa.AccountUUID)
		email := strings.ToLower(strings.TrimSpace(oa.EmailAddress))
		if uuid == "" && email == "" {
			continue
		}
		return ClaudeFolderAccount{
			Folder:      folder,
			AccountUUID: uuid,
			Email:       email,
			Plan:        claudePlanFromOAuthAccount(oa),
			OrgUUID:     strings.TrimSpace(oa.OrganizationUUID),
		}, true
	}
	return ClaudeFolderAccount{}, false
}

// ClaudeFolderAccounts lists the login of every Claude Code config folder
// that names one.
func ClaudeFolderAccounts() []ClaudeFolderAccount {
	home, _ := os.UserHomeDir()
	var out []ClaudeFolderAccount
	for _, folder := range claudedirs.Folders() {
		if account, ok := claudeFolderAccount(folder, home); ok {
			// Names the login for desktop-launched sessions run under it too.
			rememberClaudeAccount(account.AccountUUID, account.Email, account.Plan)
			out = append(out, account)
		}
	}
	return out
}

// ClaudeProjectRootAccounts maps each projects folder to the account key its
// sessions are filed under. A folder whose login is unknown maps to "", which
// leaves its rows unattributed rather than crediting them to the signed-in
// login. The default folders are left out when unknown: the signed-in login
// is read from them, so they keep falling back to it.
func ClaudeProjectRootAccounts() map[string]string {
	home, _ := os.UserHomeDir()
	return claudeProjectRootAccounts(claudedirs.Folders(), home)
}

func claudeProjectRootAccounts(folders []claudedirs.Folder, home string) map[string]string {
	out := map[string]string{}
	for _, folder := range folders {
		if folder.Projects == "" {
			continue
		}
		account, ok := claudeFolderAccount(folder, home)
		switch {
		case ok:
			out[folder.Projects] = account.Key()
		case !folder.Default:
			out[folder.Projects] = ""
		}
	}
	return out
}
