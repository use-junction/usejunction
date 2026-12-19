package scan

import (
	"encoding/json"
	"math"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"github.com/usejunction/agent/internal/config"
	"github.com/usejunction/agent/internal/platformdirs"
	"github.com/usejunction/agent/internal/types"
)

// clineExtensionIDs lists the VS Code globalStorage folders each Cline-family
// tool writes its task tree to. Matching is exact (case-insensitive): Roo's id
// "rooveterinaryinc.roo-cline" contains "cline", so a substring match would
// count Roo tasks as Cline too.
var clineExtensionIDs = map[string][]string{
	"cline": {"saoudrizwan.claude-dev"},
	"roo":   {"rooveterinaryinc.roo-cline", "roo.roo-cline"},
}

// ClineExtensionIDs returns the globalStorage folder names for a Cline-family
// tool, or nil when the tool is not one.
func ClineExtensionIDs(tool string) []string {
	return clineExtensionIDs[tool]
}

// IsClineExtensionDir reports whether a globalStorage folder belongs to tool.
func IsClineExtensionDir(tool, dirName string) bool {
	for _, id := range clineExtensionIDs[tool] {
		if strings.EqualFold(dirName, id) {
			return true
		}
	}
	return false
}

// ScanClineFamily reads Cline and Roo Code usage. Both keep one folder per task
// under <globalStorage>/<extension id>/tasks/<task id>/, and each request's
// usage is the JSON string in the text of a ui_messages.json row with
// say == "api_req_started". OpenCode uses ScanOpenCode.
func ScanClineFamily(tool string, refresh bool) ([]types.DailyUsage, error) {
	cacheFile := filepath.Join(config.CacheDir(), tool+".json")
	if !refresh {
		if cached, err := loadCache(cacheFile); err == nil && len(cached) > 0 {
			return cached, nil
		}
	}
	result := scanClineTaskRoots(tool, clineTaskRoots(tool, globalStorageRoots(), platformdirs.Home()))
	_ = saveCache(cacheFile, result)
	return result, nil
}

// clineTaskRoots returns the folders that hold a tasks/ directory for tool:
// its extension folder in every editor's globalStorage, plus ~/.cline/data for
// Cline, where the standalone and JetBrains builds keep the same task tree.
func clineTaskRoots(tool string, storageRoots []string, home string) []string {
	var roots []string
	for _, storage := range storageRoots {
		entries, err := os.ReadDir(storage)
		if err != nil {
			continue
		}
		for _, e := range entries {
			if e.IsDir() && IsClineExtensionDir(tool, e.Name()) {
				roots = append(roots, filepath.Join(storage, e.Name()))
			}
		}
	}
	if tool == "cline" && home != "" {
		roots = append(roots, filepath.Join(home, ".cline", "data"))
	}
	return roots
}

// clineTaskFiles finds tasks/<id>/ui_messages.json under each root. A task id
// seen under more than one root (settings sync, a second editor) is read once,
// from the most recently written copy.
func clineTaskFiles(roots []string) []string {
	type candidate struct {
		path  string
		mtime time.Time
	}
	byTask := map[string]candidate{}
	var order []string
	for _, root := range roots {
		entries, err := os.ReadDir(filepath.Join(root, "tasks"))
		if err != nil {
			continue
		}
		for _, e := range entries {
			if !e.IsDir() {
				continue
			}
			path := filepath.Join(root, "tasks", e.Name(), "ui_messages.json")
			info, err := os.Stat(path)
			if err != nil || !info.Mode().IsRegular() {
				continue
			}
			prev, seen := byTask[e.Name()]
			if !seen {
				order = append(order, e.Name())
			}
			if !seen || info.ModTime().After(prev.mtime) {
				byTask[e.Name()] = candidate{path: path, mtime: info.ModTime()}
			}
		}
	}
	files := make([]string, 0, len(order))
	for _, id := range order {
		files = append(files, byTask[id].path)
	}
	return files
}

type clineBucket struct {
	usage     types.DailyUsage
	reported  int
	estimated int
}

func scanClineTaskRoots(tool string, roots []string) []types.DailyUsage {
	buckets := map[string]*clineBucket{}
	var keys []string
	for _, path := range clineTaskFiles(roots) {
		for _, req := range readClineTask(path, tool) {
			key := req.day + "|" + req.model
			b := buckets[key]
			if b == nil {
				b = &clineBucket{usage: types.DailyUsage{
					Date:               req.day,
					ToolName:           tool,
					Model:              req.model,
					Source:             "local_scan",
					MetricKind:         types.MetricKindUsage,
					TokenSemantics:     types.TokenSemanticsAnthropic,
					CalculationVersion: calculationVersion,
				}}
				buckets[key] = b
				keys = append(keys, key)
			}
			u := &b.usage
			u.InputTokens += req.in
			u.OutputTokens += req.out
			u.CacheReadTokens += req.cacheRead
			u.CacheWriteTokens += req.cacheWrite
			u.Requests++
			if req.costReported {
				u.EstimatedCost += req.cost
				b.reported++
			} else {
				u.EstimatedCost += EstimateCostForTool(tool, req.model, req.in, req.out, req.cacheRead, req.cacheWrite)
				b.estimated++
			}
		}
	}
	result := make([]types.DailyUsage, 0, len(keys))
	for _, key := range keys {
		b := buckets[key]
		switch {
		case b.estimated > 0 && b.usage.EstimatedCost > 0:
			b.usage.CostKind = types.CostKindEstimatedAPI
		case b.estimated == 0:
			// Every row carried the cost Cline recorded for it, including 0
			// for a free model.
			b.usage.CostKind = types.CostKindActualSpend
		}
		result = append(result, b.usage)
	}
	return result
}

type clineRequest struct {
	day          string
	model        string
	in, out      int
	cacheRead    int
	cacheWrite   int
	cost         float64
	costReported bool
}

type clineUIMessage struct {
	Type string `json:"type"`
	Say  string `json:"say"`
	Text string `json:"text"`
	Ts   any    `json:"ts"`
}

// readClineTask returns one entry per api_req_started row that has tokens.
func readClineTask(path, tool string) []clineRequest {
	data, err := os.ReadFile(path)
	if err != nil || len(data) == 0 {
		return nil
	}
	var messages []clineUIMessage
	if json.Unmarshal(data, &messages) != nil {
		return nil
	}
	fallbackDay := time.Now().UTC().Format("2006-01-02")
	if info, err := os.Stat(path); err == nil {
		fallbackDay = info.ModTime().UTC().Format("2006-01-02")
	}
	var taskModel string
	taskModelRead := false

	var out []clineRequest
	for _, msg := range messages {
		if msg.Type != "say" || msg.Say != "api_req_started" || msg.Text == "" {
			continue
		}
		var info map[string]any
		if json.Unmarshal([]byte(msg.Text), &info) != nil {
			continue
		}
		req := clineRequest{
			in:         intVal(info["tokensIn"]),
			out:        intVal(info["tokensOut"]),
			cacheRead:  intVal(info["cacheReads"]),
			cacheWrite: intVal(info["cacheWrites"]),
		}
		if req.in == 0 && req.out == 0 {
			continue
		}
		// Cline records what the request cost on its route, 0 for a free
		// model. Only a missing cost is priced from tokens.
		if c, ok := info["cost"].(float64); ok && c >= 0 && !math.IsInf(c, 0) && !math.IsNaN(c) {
			req.cost = c
			req.costReported = true
		}
		req.day = fallbackDay
		if ms, ok := clineTimestampMillis(msg.Ts); ok {
			req.day = time.UnixMilli(ms).UTC().Format("2006-01-02")
		}
		req.model = clineStringField(info, "model", "modelId")
		if req.model == "" {
			if !taskModelRead {
				taskModel = clineHistoryModel(filepath.Join(filepath.Dir(path), "api_conversation_history.json"))
				taskModelRead = true
			}
			req.model = taskModel
		}
		if req.model == "" {
			req.model = tool
		}
		out = append(out, req)
	}
	return out
}

func clineTimestampMillis(v any) (int64, bool) {
	ms, ok := v.(float64)
	// Anything before 2001-09-09 in epoch ms is not a real Cline timestamp.
	if !ok || math.IsNaN(ms) || ms < 1e12 || ms > 1e14 {
		return 0, false
	}
	return int64(ms), true
}

func clineStringField(m map[string]any, keys ...string) string {
	for _, k := range keys {
		if s, ok := m[k].(string); ok && strings.TrimSpace(s) != "" {
			return strings.TrimSpace(s)
		}
	}
	return ""
}

var clineModelTag = regexp.MustCompile(`<model>([^<]+)</model>`)

// clineHistoryModel finds the model Cline names in the <model> tag of the
// environment details it adds to user turns. Only the tag is kept; no prompt
// text leaves this function.
func clineHistoryModel(path string) string {
	data, err := os.ReadFile(path)
	if err != nil {
		return ""
	}
	var history []struct {
		Role    string `json:"role"`
		Content any    `json:"content"`
	}
	if json.Unmarshal(data, &history) != nil {
		return ""
	}
	for _, msg := range history {
		if msg.Role != "user" {
			continue
		}
		blocks, ok := msg.Content.([]any)
		if !ok {
			continue
		}
		for _, block := range blocks {
			b, ok := block.(map[string]any)
			if !ok {
				continue
			}
			text, _ := b["text"].(string)
			if m := clineModelTag.FindStringSubmatch(text); m != nil {
				model := strings.TrimSpace(m[1])
				if i := strings.LastIndex(model, "/"); i >= 0 {
					model = model[i+1:]
				}
				if model != "" {
					return model
				}
			}
		}
	}
	return ""
}
