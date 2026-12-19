package scan

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/usejunction/agent/internal/config"
	"github.com/usejunction/agent/internal/platformdirs"
	"github.com/usejunction/agent/internal/types"
)

func globalStorageRoots() []string {
	return platformdirs.GlobalStorageRoots()
}

// ScanContinue reads ~/.continue session history for token usage when present.
func ScanContinue(refresh bool) ([]types.DailyUsage, error) {
	cacheFile := filepath.Join(config.CacheDir(), "continue.json")
	if !refresh {
		if cached, err := loadCache(cacheFile); err == nil && len(cached) > 0 {
			return cached, nil
		}
	}
	home, _ := os.UserHomeDir()
	roots := []string{
		filepath.Join(home, ".continue", "sessions"),
		filepath.Join(home, ".continue", "index"),
		filepath.Join(home, ".continue"),
	}
	buckets := map[string]*types.DailyUsage{}
	for _, root := range roots {
		_ = filepath.Walk(root, func(path string, info os.FileInfo, err error) error {
			if err != nil || info.IsDir() {
				return nil
			}
			name := strings.ToLower(info.Name())
			if !strings.HasSuffix(name, ".json") && !strings.HasSuffix(name, ".jsonl") {
				return nil
			}
			if strings.Contains(name, "config") {
				return nil
			}
			_ = scanContinueFile(path, buckets)
			return nil
		})
	}
	result := make([]types.DailyUsage, 0, len(buckets))
	for _, b := range buckets {
		if b.EstimatedCost == 0 {
			b.EstimatedCost = EstimateCost(b.Model, b.InputTokens, b.OutputTokens, b.CacheReadTokens, b.CacheWriteTokens)
		}
		result = append(result, *b)
	}
	_ = saveCache(cacheFile, result)
	return result, nil
}

func scanContinueFile(path string, buckets map[string]*types.DailyUsage) error {
	data, err := os.ReadFile(path)
	if err != nil || len(data) == 0 {
		return err
	}
	day := time.Now().Format("2006-01-02")
	if info, err := os.Stat(path); err == nil {
		day = info.ModTime().Format("2006-01-02")
	}
	// JSONL
	if strings.HasSuffix(strings.ToLower(path), ".jsonl") {
		for _, line := range strings.Split(string(data), "\n") {
			line = strings.TrimSpace(line)
			if line == "" {
				continue
			}
			var row map[string]any
			if json.Unmarshal([]byte(line), &row) != nil {
				continue
			}
			extractContinueUsage(row, day, buckets)
		}
		return nil
	}
	var obj map[string]any
	if json.Unmarshal(data, &obj) == nil {
		extractContinueUsage(obj, day, buckets)
		if hist, ok := obj["history"].([]any); ok {
			for _, item := range hist {
				if m, ok := item.(map[string]any); ok {
					extractContinueUsage(m, day, buckets)
				}
			}
		}
	}
	return nil
}

func extractContinueUsage(row map[string]any, day string, buckets map[string]*types.DailyUsage) {
	in := intVal(row["promptTokens"])
	out := intVal(row["completionTokens"])
	if in == 0 {
		in = intVal(row["inputTokens"])
		out = intVal(row["outputTokens"])
	}
	model, _ := row["model"].(string)
	if model == "" {
		model, _ = row["modelTitle"].(string)
	}
	if in+out == 0 {
		return
	}
	if model == "" {
		model = "continue"
	}
	key := day + "|" + model
	if buckets[key] == nil {
		buckets[key] = &types.DailyUsage{Date: day, ToolName: "continue", Model: model, Source: "local_scan"}
	}
	b := buckets[key]
	b.InputTokens += in
	b.OutputTokens += out
	b.Requests++
}
