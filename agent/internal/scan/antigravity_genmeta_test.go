package scan

import (
	"database/sql"
	"path/filepath"
	"testing"

	"github.com/usejunction/agent/internal/types"
)

// TestAntigravityModelUsageStatsFieldMap builds a ModelUsageStats blob by hand
// (only raw proto helpers) so it reads the same on any version of the parser:
// #1 is the model enum, #2 uncached input, #3 output total, #4 cache write,
// #5 cache read, #9 thinking, #10 response.
func TestAntigravityModelUsageStatsFieldMap(t *testing.T) {
	var usage []byte
	usage = append(usage, EncodeProtoVarintField(1, 1525)...) // model enum
	usage = append(usage, EncodeProtoVarintField(2, 1000)...)
	usage = append(usage, EncodeProtoVarintField(3, 300)...)
	usage = append(usage, EncodeProtoVarintField(4, 64)...)
	usage = append(usage, EncodeProtoVarintField(5, 5000)...)
	usage = append(usage, EncodeProtoVarintField(9, 120)...)
	usage = append(usage, EncodeProtoVarintField(10, 180)...)
	usage = append(usage, EncodeProtoStringField(11, "resp-map")...)
	chat := append([]byte(nil), EncodeProtoBytesField(4, usage)...)
	chat = append(chat, EncodeProtoBytesField(9, EncodeProtoBytesField(4, EncodeProtoVarintField(1, 1780000000)))...)
	chat = append(chat, EncodeProtoStringField(19, "gemini-3.6-flash")...)
	blob := EncodeProtoBytesField(1, chat)

	dbPath := filepath.Join(t.TempDir(), "map.db")
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`CREATE TABLE gen_metadata (idx integer, data blob, size integer)`); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`INSERT INTO gen_metadata (idx, data, size) VALUES (0, ?, 0)`, blob); err != nil {
		t.Fatal(err)
	}
	db.Close()

	buckets := map[string]*types.DailyUsage{}
	if err := scanAntigravityGenMetadata(dbPath, buckets, newAntigravitySeen()); err != nil {
		t.Fatal(err)
	}
	if len(buckets) != 1 {
		t.Fatalf("buckets = %#v", buckets)
	}
	for _, b := range buckets {
		if b.InputTokens != 1000 {
			t.Errorf("input = %d, want 1000 (model enum #1 must not count)", b.InputTokens)
		}
		if b.OutputTokens != 300 {
			t.Errorf("output = %d, want 300 (#3, thinking + response)", b.OutputTokens)
		}
		if b.ReasoningTokens != 120 {
			t.Errorf("reasoning = %d, want 120 (#9 thinking)", b.ReasoningTokens)
		}
		if b.CacheWriteTokens != 64 {
			t.Errorf("cache write = %d, want 64 (#4)", b.CacheWriteTokens)
		}
		if b.CacheReadTokens != 5000 {
			t.Errorf("cache read = %d, want 5000 (#5)", b.CacheReadTokens)
		}
	}
}

func TestReconcileAntigravityOutput(t *testing.T) {
	cases := []struct {
		name                      string
		total                     int
		hasTotal                  bool
		thinking, response        int
		wantOutput, wantReasoning int
	}{
		{"total matches split", 300, true, 120, 180, 300, 120},
		{"no total sums split", 0, false, 120, 180, 300, 120},
		{"total wins over split", 250, true, 120, 180, 250, 120},
		{"thinking capped at total", 100, true, 120, 0, 100, 100},
		{"explicit zero total", 0, true, 5, 5, 0, 0},
		{"total without split", 40, true, 0, 0, 40, 0},
	}
	for _, tc := range cases {
		out, reason := ReconcileAntigravityOutput(tc.total, tc.hasTotal, tc.thinking, tc.response)
		if out != tc.wantOutput || reason != tc.wantReasoning {
			t.Errorf("%s: got (%d, %d), want (%d, %d)", tc.name, out, reason, tc.wantOutput, tc.wantReasoning)
		}
	}
}
