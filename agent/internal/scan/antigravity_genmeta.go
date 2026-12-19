package scan

import (
	"database/sql"
	"encoding/binary"
	"fmt"
	"os"
	"sort"
	"time"

	"github.com/usejunction/agent/internal/sqlitedb"
	"github.com/usejunction/agent/internal/types"
)

// antigravityGenMetaHit is one generation decoded from gen_metadata protobuf.
// Field map (GeneratorMetadata → ChatModelMetadata → ModelUsageStats, as in
// codeburn's antigravity provider):
//
//	gen_metadata.#1              → chatModel
//	chatModel.#19 (string)       → responseModel
//	chatModel.#9.#4              → {#1 seconds, #2 nanos} per-turn timestamp
//	chatModel.#4                 → usage (exa.codeium_common_pb.ModelUsageStats)
//	usage.#1 (varint)            → model enum (NOT tokens)
//	usage.#2 (varint)            → input, already excluding cache
//	usage.#3 (varint)            → output total (thinking + response)
//	usage.#4 (varint)            → cacheWrite
//	usage.#5 (varint)            → cacheRead
//	usage.#9 (varint)            → thinking output (stored as reasoning)
//	usage.#10 (varint)           → response output
//	usage.#11 (string)           → responseId (dedupe key)
//
// OutputTokens holds the whole output (thinking included) and ReasoningTokens
// the thinking part of it, the same way Codex rows do.
type antigravityGenMetaHit struct {
	Model      string
	Date       string
	Input      int
	Output     int
	CacheRead  int
	CacheWrite int
	Reasoning  int
	ResponseID string
}

// antigravityCheckpointStepType is a context-compaction step. Its summarization
// call is recorded only in the step's own metadata (#9 usage); every other
// step's #9 repeats its generation's usage, so only these count.
const antigravityCheckpointStepType = 23

// antigravitySeen counts each generation once across conversations: by
// response id, and a compaction step by its step index and usage (a fork
// starts as a copy of its parent's database, so it holds the parent's
// generations and earlier compactions with the same ids and numbers).
type antigravitySeen struct {
	responseIDs map[string]bool
	steps       map[string]bool
}

func newAntigravitySeen() *antigravitySeen {
	return &antigravitySeen{responseIDs: map[string]bool{}, steps: map[string]bool{}}
}

// firstResponse reports whether id is new, and records it. An empty id (no
// key to match on) always counts.
func (s *antigravitySeen) firstResponse(id string) bool {
	if id == "" {
		return true
	}
	if s.responseIDs[id] {
		return false
	}
	s.responseIDs[id] = true
	return true
}

func (s *antigravitySeen) firstStep(key string) bool {
	if s.steps[key] {
		return false
	}
	s.steps[key] = true
	return true
}

func (s *antigravitySeen) responseIDList() []string {
	out := make([]string, 0, len(s.responseIDs))
	for id := range s.responseIDs {
		out = append(out, id)
	}
	sort.Strings(out)
	return out
}

type antigravityStep struct {
	Type     int
	Metadata []byte
}

func scanAntigravityGenMetadata(dbPath string, buckets map[string]*types.DailyUsage, seen *antigravitySeen) error {
	if _, err := os.Stat(dbPath); err != nil {
		return err
	}
	db, err := sqlitedb.OpenReadonly(dbPath)
	if err != nil {
		return err
	}
	defer db.Close()

	sessionDate := loadAntigravitySessionDate(db, dbPath)
	steps := loadAntigravitySteps(db)
	rows, err := db.Query(`SELECT data FROM gen_metadata ORDER BY idx`)
	if err != nil {
		return nil // table missing → not a gen_metadata DB
	}
	defer rows.Close()

	add := func(hit antigravityGenMetaHit) {
		b := antigravityBucket(buckets, hit.Date, hit.Model, antigravityUsageSource)
		b.InputTokens += hit.Input
		b.OutputTokens += hit.Output
		b.CacheReadTokens += hit.CacheRead
		b.CacheWriteTokens += hit.CacheWrite
		b.ReasoningTokens += hit.Reasoning
		b.Requests++
	}

	var calls []antigravityModelCall
	for rows.Next() {
		var blob []byte
		if err := rows.Scan(&blob); err != nil || len(blob) == 0 {
			continue
		}
		stepIdx := antigravityGenStepIndices(blob)
		fallback := sessionDate
		if len(stepIdx) > 0 {
			if d := antigravityStepDate(steps[stepIdx[0]]); d != "" {
				fallback = d
			}
		}
		hit, ok := parseAntigravityGenMetadata(blob, fallback)
		if !ok {
			continue
		}
		call := antigravityModelCall{At: -1, Model: hit.Model}
		if len(stepIdx) > 0 {
			call.At = stepIdx[0]
		}
		calls = append(calls, call)
		if !seen.firstResponse(hit.ResponseID) {
			continue
		}
		add(hit)
	}
	if err := rows.Err(); err != nil {
		return err
	}

	idxs := make([]int, 0, len(steps))
	for idx := range steps {
		idxs = append(idxs, idx)
	}
	sort.Ints(idxs)
	for _, idx := range idxs {
		hit, ok := parseAntigravityCompactionStep(idx, steps[idx], calls, sessionDate)
		if !ok {
			continue
		}
		key := fmt.Sprintf("checkpoint:%d:%d:%d:%d:%d:%d", idx, hit.Input, hit.Output, hit.CacheRead, hit.CacheWrite, hit.Reasoning)
		if !seen.firstStep(key) {
			continue
		}
		add(hit)
	}
	return nil
}

// loadAntigravitySessionDate is the conversation's start day
// (trajectory_metadata_blob #2), else the file's modified day.
func loadAntigravitySessionDate(db *sql.DB, dbPath string) string {
	var blob []byte
	err := db.QueryRow(`SELECT data FROM trajectory_metadata_blob LIMIT 1`).Scan(&blob)
	if err == nil {
		if ms, ok := protoTimestampMillis(protoMessageField(blob, 2)); ok && ms > 0 {
			return time.UnixMilli(ms).UTC().Format("2006-01-02")
		}
	}
	if info, err := os.Stat(dbPath); err == nil {
		return info.ModTime().UTC().Format("2006-01-02")
	}
	return ""
}

// loadAntigravitySteps reads steps.step_type and steps.metadata by idx. Missing
// table or columns → empty.
func loadAntigravitySteps(db *sql.DB) map[int]antigravityStep {
	out := map[int]antigravityStep{}
	rows, err := db.Query(`SELECT idx, step_type, metadata FROM steps`)
	if err != nil {
		return out
	}
	defer rows.Close()
	for rows.Next() {
		var idx, stepType int
		var meta []byte
		if rows.Scan(&idx, &stepType, &meta) == nil {
			out[idx] = antigravityStep{Type: stepType, Metadata: meta}
		}
	}
	return out
}

// antigravityGenStepIndices returns gen_metadata #2, the generation's step
// indices (packed, or repeated varints).
func antigravityGenStepIndices(blob []byte) []int {
	var out []int
	for _, item := range protoIterate(blob) {
		if item.field != 2 {
			continue
		}
		switch item.kind {
		case protoWireVarint:
			out = append(out, int(item.varint))
		case protoWireBytes:
			buf := item.bytes
			for len(buf) > 0 {
				v, n := binary.Uvarint(buf)
				if n <= 0 {
					break
				}
				out = append(out, int(v))
				buf = buf[n:]
			}
		}
	}
	return out
}

// antigravityStepDate is a step's time (steps.metadata #1, a Timestamp) as a
// UTC day, or "".
func antigravityStepDate(step antigravityStep) string {
	if ms, ok := protoTimestampMillis(protoMessageField(step.Metadata, 1)); ok && ms > 0 {
		return time.UnixMilli(ms).UTC().Format("2006-01-02")
	}
	return ""
}

type antigravityModelCall struct {
	At    int // first step index, -1 when unknown
	Model string
}

// parseAntigravityCompactionStep reads a compaction step's own summarization
// call: usage at metadata #9, model at #24 (#8 name / #20 display name), time
// at #1. Without a model name it takes the model call before the step, else the
// first after it, else the last one.
func parseAntigravityCompactionStep(idx int, step antigravityStep, calls []antigravityModelCall, fallbackDate string) (antigravityGenMetaHit, bool) {
	if step.Type != antigravityCheckpointStepType || len(step.Metadata) == 0 {
		return antigravityGenMetaHit{}, false
	}
	usage := protoMessageField(step.Metadata, 9)
	if usage == nil {
		return antigravityGenMetaHit{}, false
	}
	tokens := antigravityUsageTokens(usage)
	if tokens.Input+tokens.Output == 0 {
		return antigravityGenMetaHit{}, false
	}
	model := ""
	if info := protoMessageField(step.Metadata, 24); info != nil {
		for _, raw := range []string{protoStringField(info, 8), protoStringField(info, 20)} {
			if m := normalizeAntigravityModelName(raw); m != "" {
				model = m
				break
			}
		}
	}
	if model == "" {
		model = antigravityCompactionModel(calls, idx)
	}
	date := antigravityStepDate(step)
	if date == "" {
		date = fallbackDate
	}
	return antigravityGenMetaHit{
		Model:      model,
		Date:       date,
		Input:      tokens.Input,
		Output:     tokens.Output,
		CacheRead:  tokens.CacheRead,
		CacheWrite: tokens.CacheWrite,
		Reasoning:  tokens.Reasoning,
	}, true
}

func antigravityCompactionModel(calls []antigravityModelCall, idx int) string {
	before, after := "", ""
	for _, c := range calls {
		if c.At < 0 {
			continue
		}
		if c.At <= idx {
			before = c.Model
		} else if after == "" {
			after = c.Model
		}
	}
	switch {
	case before != "":
		return before
	case after != "":
		return after
	case len(calls) > 0:
		return calls[len(calls)-1].Model
	}
	return "unknown"
}

// parseAntigravityGenMetadata decodes one gen_metadata row. sessionDate dates a
// generation without ChatStartMetadata.created_at (the caller passes the first
// step's day, else the conversation's).
func parseAntigravityGenMetadata(blob []byte, sessionDate string) (antigravityGenMetaHit, bool) {
	chatModel := protoMessageField(blob, 1)
	if chatModel == nil {
		return antigravityGenMetaHit{}, false
	}
	usage := protoMessageField(chatModel, 4)

	tokens := antigravityUsageTokens(usage).add(antigravityFailedAttemptTokens(chatModel))
	if tokens.Input+tokens.Output+tokens.CacheRead+tokens.CacheWrite == 0 {
		return antigravityGenMetaHit{}, false
	}

	date := sessionDate
	if gen := protoMessageField(chatModel, 9); gen != nil {
		if ms, ok := protoTimestampMillis(protoMessageField(gen, 4)); ok && ms > 0 {
			date = time.UnixMilli(ms).UTC().Format("2006-01-02")
		}
	}

	model := "unknown"
	if raw := protoStringField(chatModel, 19); raw != "" {
		if normalized := normalizeAntigravityModelName(raw); normalized != "" {
			model = normalized
		} else {
			model = raw
		}
	}

	return antigravityGenMetaHit{
		Model:      model,
		Date:       date,
		Input:      tokens.Input,
		Output:     tokens.Output,
		CacheRead:  tokens.CacheRead,
		CacheWrite: tokens.CacheWrite,
		Reasoning:  tokens.Reasoning,
		ResponseID: protoStringField(usage, 11),
	}, true
}

// AntigravityUsageTokens is one ModelUsageStats message in UseJunction terms.
type AntigravityUsageTokens struct {
	Input      int
	Output     int // thinking + response
	CacheRead  int
	CacheWrite int
	Reasoning  int // thinking, part of Output
}

func (t AntigravityUsageTokens) add(o AntigravityUsageTokens) AntigravityUsageTokens {
	return AntigravityUsageTokens{
		Input:      t.Input + o.Input,
		Output:     t.Output + o.Output,
		CacheRead:  t.CacheRead + o.CacheRead,
		CacheWrite: t.CacheWrite + o.CacheWrite,
		Reasoning:  t.Reasoning + o.Reasoning,
	}
}

// antigravityFailedAttemptTokens sums the attempts that failed and were
// retried: ChatModelMetadata #17 lists every attempt (RetryInfo: #2 usage, #5
// retry reason). The successful attempt has no reason and repeats the main
// usage, so only attempts with a reason count.
func antigravityFailedAttemptTokens(chatModel []byte) AntigravityUsageTokens {
	var total AntigravityUsageTokens
	for _, item := range protoIterate(chatModel) {
		if item.field != 17 || item.kind != protoWireBytes {
			continue
		}
		if protoVarintField(item.bytes, 5) == 0 {
			continue
		}
		total = total.add(antigravityUsageTokens(protoMessageField(item.bytes, 2)))
	}
	return total
}

func antigravityUsageTokens(usage []byte) AntigravityUsageTokens {
	total, hasTotal := protoVarintFieldOK(usage, 3)
	output, reasoning := ReconcileAntigravityOutput(int(total), hasTotal, int(protoVarintField(usage, 9)), int(protoVarintField(usage, 10)))
	return AntigravityUsageTokens{
		Input:      int(protoVarintField(usage, 2)),
		Output:     output,
		CacheRead:  int(protoVarintField(usage, 5)),
		CacheWrite: int(protoVarintField(usage, 4)),
		Reasoning:  reasoning,
	}
}

// ReconcileAntigravityOutput returns (output, reasoning) from ModelUsageStats'
// output total (#3) and its thinking (#9) / response (#10) split. The total
// wins when present; thinking is capped at it. Without a total the split is
// summed. Mirrors codeburn's reconcileOutputSplit.
func ReconcileAntigravityOutput(total int, hasTotal bool, thinking, response int) (output, reasoning int) {
	if thinking < 0 {
		thinking = 0
	}
	if response < 0 {
		response = 0
	}
	if !hasTotal {
		return thinking + response, thinking
	}
	if total < 0 {
		total = 0
	}
	if thinking > total {
		thinking = total
	}
	return total, thinking
}

func protoTimestampMillis(ts []byte) (int64, bool) {
	if ts == nil {
		return 0, false
	}
	sec := int64(protoVarintField(ts, 1))
	nanos := int64(protoVarintField(ts, 2))
	if sec <= 0 {
		return 0, false
	}
	ms := sec*1000 + nanos/1_000_000
	return ms, true
}

type protoWireKind int

const (
	protoWireVarint  protoWireKind = 0
	protoWireFixed64 protoWireKind = 1
	protoWireBytes   protoWireKind = 2
	protoWireFixed32 protoWireKind = 5
)

func protoMessageField(buf []byte, field uint64) []byte {
	for _, item := range protoIterate(buf) {
		if item.field == field && item.kind == protoWireBytes {
			return item.bytes
		}
	}
	return nil
}

func protoStringField(buf []byte, field uint64) string {
	b := protoMessageField(buf, field)
	if b == nil {
		return ""
	}
	return string(b)
}

func protoVarintField(buf []byte, field uint64) uint64 {
	v, _ := protoVarintFieldOK(buf, field)
	return v
}

// protoVarintFieldOK also reports whether the field is present at all.
func protoVarintFieldOK(buf []byte, field uint64) (uint64, bool) {
	for _, item := range protoIterate(buf) {
		if item.field == field && item.kind == protoWireVarint {
			return item.varint, true
		}
	}
	return 0, false
}

type protoField struct {
	field  uint64
	kind   protoWireKind
	varint uint64
	bytes  []byte
}

func protoIterate(buf []byte) []protoField {
	var out []protoField
	i := 0
	for i < len(buf) {
		tag, n := binary.Uvarint(buf[i:])
		if n <= 0 {
			break
		}
		i += n
		field := tag >> 3
		kind := protoWireKind(tag & 7)
		switch kind {
		case protoWireVarint:
			v, n := binary.Uvarint(buf[i:])
			if n <= 0 {
				return out
			}
			i += n
			out = append(out, protoField{field: field, kind: kind, varint: v})
		case protoWireFixed64:
			if i+8 > len(buf) {
				return out
			}
			i += 8
		case protoWireBytes:
			l, n := binary.Uvarint(buf[i:])
			if n <= 0 {
				return out
			}
			i += n
			end := i + int(l)
			if end > len(buf) || end < i {
				return out
			}
			out = append(out, protoField{field: field, kind: kind, bytes: buf[i:end]})
			i = end
		case protoWireFixed32:
			if i+4 > len(buf) {
				return out
			}
			i += 4
		default:
			return out
		}
	}
	return out
}

// Encode helpers used by tests to build synthetic gen_metadata blobs.

func encodeProtoVarint(v uint64) []byte {
	var buf [10]byte
	n := binary.PutUvarint(buf[:], v)
	return append([]byte(nil), buf[:n]...)
}

func encodeProtoTag(field uint64, kind protoWireKind) []byte {
	return encodeProtoVarint(field<<3 | uint64(kind))
}

func EncodeProtoVarintField(field uint64, value uint64) []byte {
	out := encodeProtoTag(field, protoWireVarint)
	return append(out, encodeProtoVarint(value)...)
}

func EncodeProtoBytesField(field uint64, payload []byte) []byte {
	out := encodeProtoTag(field, protoWireBytes)
	out = append(out, encodeProtoVarint(uint64(len(payload)))...)
	return append(out, payload...)
}

func EncodeProtoStringField(field uint64, s string) []byte {
	return EncodeProtoBytesField(field, []byte(s))
}

// AntigravityUsageFixture is the ModelUsageStats content of a test blob.
// Zero fields are left out, as proto3 does; set HasOutput to write #3 = 0.
type AntigravityUsageFixture struct {
	ModelEnum  uint64 // #1
	Input      uint64 // #2
	Output     uint64 // #3 (thinking + response)
	HasOutput  bool
	CacheWrite uint64 // #4
	CacheRead  uint64 // #5
	Thinking   uint64 // #9
	Response   uint64 // #10
	ResponseID string // #11
}

// EncodeAntigravityUsage builds a ModelUsageStats protobuf for tests.
func EncodeAntigravityUsage(u AntigravityUsageFixture) []byte {
	var out []byte
	put := func(field, v uint64, force bool) {
		if v > 0 || force {
			out = append(out, EncodeProtoVarintField(field, v)...)
		}
	}
	put(1, u.ModelEnum, false)
	put(2, u.Input, false)
	put(3, u.Output, u.HasOutput)
	put(4, u.CacheWrite, false)
	put(5, u.CacheRead, false)
	put(9, u.Thinking, false)
	put(10, u.Response, false)
	if u.ResponseID != "" {
		out = append(out, EncodeProtoStringField(11, u.ResponseID)...)
	}
	return out
}

// BuildAntigravityGenMetadataBlob builds a minimal gen_metadata protobuf for
// tests. unixSec <= 0 leaves out ChatStartMetadata.created_at.
func BuildAntigravityGenMetadataBlob(model string, usage AntigravityUsageFixture, unixSec int64) []byte {
	chat := append([]byte(nil), EncodeProtoBytesField(4, EncodeAntigravityUsage(usage))...)
	if unixSec > 0 {
		ts := append([]byte(nil), EncodeProtoVarintField(1, uint64(unixSec))...)
		chat = append(chat, EncodeProtoBytesField(9, EncodeProtoBytesField(4, ts))...)
	}
	if model != "" {
		chat = append(chat, EncodeProtoStringField(19, model)...)
	}
	return EncodeProtoBytesField(1, chat)
}

// BuildAntigravityTrajectoryMetaBlob builds trajectory_metadata_blob for tests.
func BuildAntigravityTrajectoryMetaBlob(unixSec int64, workspaceURI string) []byte {
	var out []byte
	if workspaceURI != "" {
		folder := EncodeProtoStringField(1, workspaceURI)
		out = append(out, EncodeProtoBytesField(1, folder)...)
	}
	ts := EncodeProtoVarintField(1, uint64(unixSec))
	out = append(out, EncodeProtoBytesField(2, ts)...)
	return out
}
