package scan

import (
	"database/sql"
	"os"
	"path/filepath"
	"testing"
	"time"
)

type agStep struct {
	idx      int
	stepType int
	meta     []byte
}

type agGen struct {
	blob []byte
}

// writeAntigravityDB writes conversations/<id>.db under root with gen_metadata,
// steps and (when sessionSec > 0) trajectory_metadata_blob, in the real
// Antigravity schema.
func writeAntigravityDB(t *testing.T, root, id string, sessionSec int64, gens []agGen, steps []agStep) {
	t.Helper()
	conv := filepath.Join(root, "conversations")
	if err := os.MkdirAll(conv, 0o755); err != nil {
		t.Fatal(err)
	}
	db, err := sql.Open("sqlite", filepath.Join(conv, id+".db"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if _, err := db.Exec(`
		CREATE TABLE gen_metadata (idx integer, data blob, size integer NOT NULL DEFAULT 0, PRIMARY KEY (idx));
		CREATE TABLE steps (idx integer, step_type integer NOT NULL DEFAULT 0, status integer NOT NULL DEFAULT 0, metadata blob, step_payload blob, PRIMARY KEY (idx));
		CREATE TABLE trajectory_metadata_blob (id text DEFAULT "main", data blob, PRIMARY KEY (id));
	`); err != nil {
		t.Fatal(err)
	}
	for i, g := range gens {
		if _, err := db.Exec(`INSERT INTO gen_metadata (idx, data) VALUES (?, ?)`, i, g.blob); err != nil {
			t.Fatal(err)
		}
	}
	for _, s := range steps {
		if _, err := db.Exec(`INSERT INTO steps (idx, step_type, metadata) VALUES (?, ?, ?)`, s.idx, s.stepType, s.meta); err != nil {
			t.Fatal(err)
		}
	}
	if sessionSec > 0 {
		if _, err := db.Exec(`INSERT INTO trajectory_metadata_blob (id, data) VALUES ('main', ?)`, BuildAntigravityTrajectoryMetaBlob(sessionSec, "")); err != nil {
			t.Fatal(err)
		}
	}
}

// agGenBlob builds gen_metadata with optional created_at, step indices (#2)
// and retry attempts (chatModel #17: #2 usage, #5 reason).
func agGenBlob(model string, usage AntigravityUsageFixture, createdSec int64, stepIdx []int, retries []agRetry) []byte {
	chat := append([]byte(nil), EncodeProtoBytesField(4, EncodeAntigravityUsage(usage))...)
	if createdSec > 0 {
		chat = append(chat, EncodeProtoBytesField(9, EncodeProtoBytesField(4, EncodeProtoVarintField(1, uint64(createdSec))))...)
	}
	for _, r := range retries {
		info := EncodeProtoBytesField(2, EncodeAntigravityUsage(r.usage))
		if r.reason != 0 {
			info = append(info, EncodeProtoVarintField(5, r.reason)...)
		}
		chat = append(chat, EncodeProtoBytesField(17, info)...)
	}
	chat = append(chat, EncodeProtoStringField(19, model)...)
	out := EncodeProtoBytesField(1, chat)
	if len(stepIdx) > 0 {
		var packed []byte
		for _, i := range stepIdx {
			packed = append(packed, encodeProtoVarint(uint64(i))...)
		}
		out = append(out, EncodeProtoBytesField(2, packed)...)
	}
	return out
}

type agRetry struct {
	usage  AntigravityUsageFixture
	reason uint64
}

func agStepMeta(sec int64, usage *AntigravityUsageFixture) []byte {
	meta := EncodeProtoBytesField(1, EncodeProtoVarintField(1, uint64(sec)))
	if usage != nil {
		meta = append(meta, EncodeProtoBytesField(9, EncodeAntigravityUsage(*usage))...)
	}
	return meta
}

func useAntigravityRoots(t *testing.T, roots ...string) {
	t.Helper()
	t.Setenv("USEJUNCTION_HOME", t.TempDir())
	prev := antigravityRootsOverride
	antigravityRootsOverride = roots
	t.Cleanup(func() { antigravityRootsOverride = prev })
}

func dayOf(sec int64) string { return time.Unix(sec, 0).UTC().Format("2006-01-02") }

// A generation without ChatStartMetadata.created_at is dated by its first
// step, not by the conversation's start.
func TestAntigravityGenerationDatedFromFirstStep(t *testing.T) {
	root := t.TempDir()
	now := time.Now().UTC().Unix()
	sessionStart := now - 10*86400
	stepTime := now - 4*86400
	writeAntigravityDB(t, root, "conv", sessionStart,
		[]agGen{{agGenBlob("gemini-3.6-flash", AntigravityUsageFixture{Input: 100, Output: 10, ResponseID: "r1"}, 0, []int{3, 4}, nil)}},
		[]agStep{{idx: 3, stepType: 15, meta: agStepMeta(stepTime, nil)}, {idx: 4, stepType: 8, meta: agStepMeta(stepTime+60, nil)}},
	)
	useAntigravityRoots(t, root)

	rows, err := ScanAntigravityLocal(true)
	if err != nil {
		t.Fatal(err)
	}
	if len(rows) != 1 || rows[0].Date != dayOf(stepTime) {
		t.Fatalf("rows = %+v, want one row on %s (first step), not %s (session start)", rows, dayOf(stepTime), dayOf(sessionStart))
	}
}

// Failed attempts that were retried (#17 with a reason) and compaction steps
// (type 23) cost tokens too. A fork holds a copy of its parent's generations
// and earlier compactions; those count once.
func TestAntigravityRetriesAndCompactionsCounted(t *testing.T) {
	root := t.TempDir()
	day := time.Now().UTC().Unix() - 2*86400
	gen := agGenBlob("gemini-3.6-flash", AntigravityUsageFixture{Input: 100, Output: 10, ResponseID: "r1"}, day, []int{0}, []agRetry{
		{usage: AntigravityUsageFixture{Input: 40, Output: 4}, reason: 3},                     // failed, retried
		{usage: AntigravityUsageFixture{Input: 100, Output: 10, ResponseID: "r1"}, reason: 0}, // the successful attempt again
	})
	compaction := AntigravityUsageFixture{Input: 300, Output: 30, CacheRead: 1000}
	forkOnly := AntigravityUsageFixture{Input: 50, Output: 5}
	parentSteps := []agStep{
		{idx: 0, stepType: 15, meta: agStepMeta(day, &AntigravityUsageFixture{Input: 100, Output: 10})}, // repeats the generation: not counted
		{idx: 5, stepType: antigravityCheckpointStepType, meta: agStepMeta(day+60, &compaction)},
	}
	writeAntigravityDB(t, root, "parent", day, []agGen{{gen}}, parentSteps)
	writeAntigravityDB(t, root, "fork", day, []agGen{{gen}}, append(parentSteps,
		agStep{idx: 9, stepType: antigravityCheckpointStepType, meta: agStepMeta(day+120, &forkOnly)}))
	useAntigravityRoots(t, root)

	rows, err := ScanAntigravityLocal(true)
	if err != nil {
		t.Fatal(err)
	}
	if len(rows) != 1 {
		t.Fatalf("rows = %+v", rows)
	}
	r := rows[0]
	// r1 100+40 in, 10+4 out; compaction 300/30/1000 once; fork's own 50/5.
	if r.InputTokens != 490 || r.OutputTokens != 49 || r.CacheReadTokens != 1000 || r.Requests != 3 {
		t.Fatalf("got in=%d out=%d cacheRead=%d requests=%d, want 490/49/1000/3", r.InputTokens, r.OutputTokens, r.CacheReadTokens, r.Requests)
	}
	if r.Model != "gemini-3.6-flash" {
		t.Fatalf("compaction model = %q, want the generation's", r.Model)
	}
}

// The same conversation id under two roots, or in conversations/ and
// implicit/, is one conversation.
func TestAntigravityConversationFilesCountIDOnce(t *testing.T) {
	a, b := t.TempDir(), t.TempDir()
	day := time.Now().UTC().Unix() - 86400
	steps := []agStep{{idx: 2, stepType: antigravityCheckpointStepType, meta: agStepMeta(day, &AntigravityUsageFixture{Input: 7, Output: 1})}}
	writeAntigravityDB(t, a, "same", day, nil, steps)
	writeAntigravityDB(t, b, "same", day, nil, steps)
	if err := os.MkdirAll(filepath.Join(b, "implicit"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(b, "implicit", "side.pb"), []byte{1}, 0o644); err != nil {
		t.Fatal(err)
	}
	useAntigravityRoots(t, a, b)

	if dbs := antigravityConversationDBs(); len(dbs) != 1 {
		t.Fatalf("dbs = %v, want one per id", dbs)
	}
	targets := AntigravityLiveTargets()
	if len(targets) != 1 || targets[0].CascadeID != "side" {
		t.Fatalf("live targets = %+v, want only implicit/side (same has a .db)", targets)
	}
}

func TestMergeAntigravityLiveKeepsFirstEstimatedDate(t *testing.T) {
	now := time.Now().UTC()
	d1 := now.AddDate(0, 0, -3).Format("2006-01-02")
	d2 := now.Format("2006-01-02")
	old := now.AddDate(0, 0, -UsageLookbackDays-5).Format("2006-01-02")
	prev := map[string]AntigravityLiveConversation{
		"c": {Generations: []AntigravityGeneration{
			{Key: "a", ResponseID: "a", Date: d1, DateEstimated: true, Model: "m", Input: 1},
			{Key: "gone", ResponseID: "gone", Date: d1, Model: "m", Input: 5}, // no longer returned
			{Key: "stale", ResponseID: "stale", Date: old, Model: "m", Input: 9},
		}},
		"has-db": {Generations: []AntigravityGeneration{{Key: "x", Date: d1, Model: "m", Input: 1}}},
	}
	fetched := map[string][]AntigravityGeneration{
		"c": {{Key: "a", ResponseID: "a", Date: d2, DateEstimated: true, Model: "m", Input: 2}},
	}
	got := mergeAntigravityLive(prev, fetched, map[string]bool{"has-db": true}, now)
	if _, ok := got["has-db"]; ok {
		t.Fatal("a conversation with a .db must not stay live")
	}
	gens := got["c"].Generations
	if len(gens) != 2 {
		t.Fatalf("gens = %+v", gens)
	}
	if gens[0].Date != d1 || gens[0].Input != 2 {
		t.Fatalf("a = %+v, want first date %s with new numbers", gens[0], d1)
	}
	if gens[1].Key != "gone" {
		t.Fatalf("kept = %+v, want the generation the server stopped returning", gens[1])
	}
}
