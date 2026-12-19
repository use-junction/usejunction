package scan

import (
	"database/sql"
	"encoding/binary"
	"os"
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

func scanAntigravityGenMetadata(dbPath string, buckets map[string]*types.DailyUsage, seen map[string]bool) error {
	if _, err := os.Stat(dbPath); err != nil {
		return err
	}
	db, err := sqlitedb.OpenReadonly(dbPath)
	if err != nil {
		return err
	}
	defer db.Close()

	sessionDate := loadAntigravitySessionDate(db, dbPath)
	rows, err := db.Query(`SELECT data FROM gen_metadata ORDER BY idx`)
	if err != nil {
		return nil // table missing → not a gen_metadata DB
	}
	defer rows.Close()

	for rows.Next() {
		var blob []byte
		if err := rows.Scan(&blob); err != nil || len(blob) == 0 {
			continue
		}
		hit, ok := parseAntigravityGenMetadata(blob, sessionDate)
		if !ok {
			continue
		}
		if hit.ResponseID != "" {
			if seen[hit.ResponseID] {
				continue
			}
			seen[hit.ResponseID] = true
		}
		b := antigravityBucket(buckets, hit.Date, hit.Model, antigravityUsageSource)
		b.InputTokens += hit.Input
		b.OutputTokens += hit.Output
		b.CacheReadTokens += hit.CacheRead
		b.CacheWriteTokens += hit.CacheWrite
		b.ReasoningTokens += hit.Reasoning
		b.Requests++
	}
	return rows.Err()
}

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
	return time.Now().UTC().Format("2006-01-02")
}

func parseAntigravityGenMetadata(blob []byte, sessionDate string) (antigravityGenMetaHit, bool) {
	chatModel := protoMessageField(blob, 1)
	if chatModel == nil {
		return antigravityGenMetaHit{}, false
	}
	usage := protoMessageField(chatModel, 4)
	if usage == nil {
		return antigravityGenMetaHit{}, false
	}

	tokens := antigravityUsageTokens(usage)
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
