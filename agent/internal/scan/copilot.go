package scan

import (
	"encoding/json"
	"net/url"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/usejunction/agent/internal/config"
	"github.com/usejunction/agent/internal/platformdirs"
	"github.com/usejunction/agent/internal/sqlitedb"
	"github.com/usejunction/agent/internal/types"
)

// Copilot Chat usage lives in two places, both read here the way codeburn
// (src/providers/copilot.ts) reads them:
//
//   - VS Code chat session journals: <Code*>/User/workspaceStorage/<hash>/chatSessions/*.jsonl
//     (and the older *.json snapshots), plus empty-window sessions under
//     <Code*>/User/globalStorage/emptyWindowChatSessions/. A journal is a list of
//     edits that are replayed to the session's final state, so a request whose
//     token counts were written twice is counted once.
//   - The opt-in OTel store <Code*>/User/globalStorage/github.copilot-chat/agent-traces.db
//     (github.copilot.chat.otel.enabled). Token counts are gen_ai.usage.* rows
//     in span_attributes.
//
// Only token counts, model ids, timestamps and ids are read. Prompt and
// response text is never read into a report or the cache.

const (
	copilotJournalSource = "copilot_chat_sessions"
	copilotTracesSource  = "copilot_traces"
	// One Copilot credit (AIU) is billed at $0.01.
	copilotCreditUSD = 0.01
)

// copilotRequest is one priced Copilot Chat request or OTel chat span.
type copilotRequest struct {
	sessionID  string
	requestID  string
	storage    string
	ms         int64
	model      string
	input      int // uncached input
	output     int
	cacheRead  int
	cacheWrite int
	billedUSD  float64
	billed     bool
	repository *types.RepositoryIdentity
	source     string
}

// copilotStorageRoots returns the workspaceStorage and globalStorage roots of
// the VS Code profiles that ship Copilot Chat. Cursor and other forks are left
// out: their chat sessions are not Copilot's.
func copilotStorageRoots() (workspaceRoots, globalRoots []string) {
	for _, userDir := range platformdirs.VSCodeUserDirs() {
		workspaceRoots = append(workspaceRoots, filepath.Join(userDir, "workspaceStorage"))
		globalRoots = append(globalRoots, filepath.Join(userDir, "globalStorage"))
	}
	return workspaceRoots, globalRoots
}

// ScanCopilot reads Copilot Chat token usage from VS Code chat session
// journals and, when OTel export is on, agent-traces.db.
func ScanCopilot(refresh bool) ([]types.DailyUsage, error) {
	cacheFile := filepath.Join(config.CacheDir(), "copilot.json")
	if !refresh {
		if cached, err := loadCache(cacheFile); err == nil && len(cached) > 0 {
			return cached, nil
		}
	}

	result := collectCopilotUsage(copilotStorageRoots())
	result = PruneAggregatesLookback(result, time.Now().UTC())
	prev, _ := loadCache(cacheFile)
	result = StampObservedActivity(prev, result, SignedInAccount("copilot"))
	_ = saveCache(cacheFile, result)
	return result, nil
}

// collectCopilotUsage reads every Copilot Chat source under the given editor
// storage roots and returns daily rows, without the lookback filter.
func collectCopilotUsage(workspaceRoots, globalRoots []string) []types.DailyUsage {
	repos := newCopilotWorkspaceRepos()

	// Journals first, so OTel conversations can borrow the workspace of the
	// chat session they belong to.
	var journal []copilotRequest
	sessionStorages := map[string]map[string]bool{}
	seen := map[string]bool{}
	for _, file := range copilotChatSessionFiles(workspaceRoots, globalRoots) {
		reqs := readCopilotChatSession(file.path)
		for i := range reqs {
			r := reqs[i]
			if sessionStorages[r.sessionID] == nil {
				sessionStorages[r.sessionID] = map[string]bool{}
			}
			sessionStorages[r.sessionID][file.storage] = true
			key := r.sessionID + "\x00" + r.requestID
			if seen[key] {
				continue
			}
			seen[key] = true
			r.storage = file.storage
			if file.workspaceDir != "" {
				r.repository = repos.forWorkspace(file.workspaceDir)
			}
			journal = append(journal, r)
		}
	}

	repoBySession := map[string]*types.RepositoryIdentity{}
	for _, r := range journal {
		if r.repository != nil && repoBySession[r.sessionID] == nil {
			repoBySession[r.sessionID] = r.repository
		}
	}

	var spans []copilotRequest
	for _, dbPath := range copilotTracesDBPaths(globalRoots) {
		got, err := readCopilotTracesDB(dbPath)
		if err != nil {
			continue
		}
		for i := range got {
			if got[i].repository == nil {
				got[i].repository = repoBySession[got[i].sessionID]
			}
		}
		spans = append(spans, got...)
	}

	journal = dropCopilotOtelTwins(journal, spans, sessionStorages)

	buckets := map[string]*types.DailyUsage{}
	for _, r := range append(journal, spans...) {
		addCopilotRequest(buckets, r)
	}
	result := make([]types.DailyUsage, 0, len(buckets))
	for _, b := range buckets {
		result = append(result, *b)
	}
	sort.Slice(result, func(i, j int) bool {
		if result[i].Date != result[j].Date {
			return result[i].Date < result[j].Date
		}
		return result[i].Model < result[j].Model
	})
	return result
}

func addCopilotRequest(buckets map[string]*types.DailyUsage, r copilotRequest) {
	if r.ms <= 0 {
		return
	}
	date := time.UnixMilli(r.ms).UTC().Format("2006-01-02")
	model := r.model
	if model == "" {
		model = "unknown"
	}
	repoKey := ""
	if r.repository != nil {
		repoKey = r.repository.Host + "/" + r.repository.Owner + "/" + r.repository.Name
	}
	key := date + "|" + model + "|" + repoKey + "|" + r.source
	b := buckets[key]
	if b == nil {
		b = &types.DailyUsage{
			Date: date, ToolName: "copilot", Model: model, Repository: r.repository,
			Source: r.source, MetricKind: types.MetricKindUsage,
			// Input is stored with cached tokens already taken out.
			TokenSemantics:     types.TokenSemanticsAnthropic,
			CostKind:           types.CostKindActualSpend,
			CalculationVersion: calculationVersion,
		}
		buckets[key] = b
	}
	b.InputTokens += r.input
	b.OutputTokens += r.output
	b.CacheReadTokens += r.cacheRead
	b.CacheWriteTokens += r.cacheWrite
	b.Requests++
	if r.billed {
		b.EstimatedCost += r.billedUSD
		return
	}
	b.EstimatedCost += copilotEstimateCost(model, r.input, r.output, r.cacheRead, r.cacheWrite)
	// One estimated request makes the whole row an estimate.
	b.CostKind = types.CostKindEstimatedAPI
}

// copilotEstimateCost prices uncached input; the cache buckets are separate.
func copilotEstimateCost(model string, input, output, cacheRead, cacheWrite int) float64 {
	r := rateForModel(model)
	cost := float64(input)/1e6*r.InputPer1M +
		float64(output)/1e6*r.OutputPer1M +
		float64(cacheRead)/1e6*r.CacheReadPer1M
	if r.CacheWritePer1M > 0 {
		cost += float64(cacheWrite) / 1e6 * r.CacheWritePer1M
	}
	return cost
}

// ---------------------------------------------------------------------------
// Chat session journals
// ---------------------------------------------------------------------------

type copilotSessionFile struct {
	path string
	// storage is the VS Code storage the file lives in: the workspaceStorage
	// hash dir, or the emptyWindowChatSessions dir.
	storage string
	// workspaceDir is the workspaceStorage hash dir, empty for empty windows.
	workspaceDir string
}

// copilotChatSessionFiles lists chat session files sorted by path, so the
// first copy of a session that VS Code duplicated wins every run.
func copilotChatSessionFiles(workspaceRoots, globalRoots []string) []copilotSessionFile {
	var out []copilotSessionFile
	add := func(dir, storage, workspaceDir string) {
		entries, err := os.ReadDir(dir)
		if err != nil {
			return
		}
		for _, e := range entries {
			name := e.Name()
			if !e.Type().IsRegular() || (!strings.HasSuffix(name, ".jsonl") && !strings.HasSuffix(name, ".json")) {
				continue
			}
			out = append(out, copilotSessionFile{path: filepath.Join(dir, name), storage: storage, workspaceDir: workspaceDir})
		}
	}
	for _, root := range workspaceRoots {
		hashes, err := os.ReadDir(root)
		if err != nil {
			continue
		}
		for _, h := range hashes {
			if !h.IsDir() {
				continue
			}
			ws := filepath.Join(root, h.Name())
			add(filepath.Join(ws, "chatSessions"), ws, ws)
		}
	}
	for _, root := range globalRoots {
		dir := filepath.Join(root, "emptyWindowChatSessions")
		add(dir, dir, "")
	}
	sort.Slice(out, func(i, j int) bool { return out[i].path < out[j].path })
	return out
}

// readCopilotChatSession returns the usage-bearing requests of one session
// file (a .jsonl journal or a legacy .json snapshot).
func readCopilotChatSession(path string) []copilotRequest {
	var root any
	if strings.HasSuffix(path, ".json") {
		data, err := os.ReadFile(path)
		if err != nil || json.Unmarshal(data, &root) != nil {
			return nil
		}
	} else {
		f, err := os.Open(path)
		if err != nil {
			return nil
		}
		root = replayCopilotJournal(f)
		f.Close()
	}
	session, _ := root.(map[string]any)
	if session == nil {
		return nil
	}
	sessionID, _ := session["sessionId"].(string)
	if sessionID == "" {
		base := filepath.Base(path)
		sessionID = strings.TrimSuffix(strings.TrimSuffix(base, ".jsonl"), ".json")
	}
	createdMs := copilotEpochMs(session["creationDate"])
	requests, _ := session["requests"].([]any)

	var out []copilotRequest
	for i, raw := range requests {
		req, _ := raw.(map[string]any)
		if req == nil {
			continue
		}
		r, ok := copilotRequestUsage(req)
		if !ok {
			continue
		}
		r.sessionID = sessionID
		r.requestID, _ = req["requestId"].(string)
		if r.requestID == "" {
			r.requestID = "request-" + strconv.Itoa(i)
		}
		r.ms = copilotEpochMs(req["timestamp"])
		if r.ms <= 0 {
			r.ms = createdMs
		}
		r.model = copilotRequestModel(req, session, r.billed)
		r.source = copilotJournalSource
		out = append(out, r)
	}
	return out
}

// copilotRequestUsage reads one request's tokens. modelTotals (every tool
// round, per model) and copilotCredits (GitHub's billed total) win over
// result.metadata.promptTokens, which covers only the last round.
func copilotRequestUsage(req map[string]any) (copilotRequest, bool) {
	var r copilotRequest
	result, _ := req["result"].(map[string]any)
	meta, _ := result["metadata"].(map[string]any)

	if totals, ok := req["modelTotals"].([]any); ok && hasCopilotRecord(totals) {
		in, cached, out := 0, 0, 0
		for _, raw := range totals {
			entry, _ := raw.(map[string]any)
			if entry == nil {
				continue
			}
			in += positiveInt(entry["inputTokens"])
			cached += positiveInt(entry["cachedTokens"])
			out += positiveInt(entry["outputTokens"])
		}
		// Copilot-engine totals include the cached part; Claude SDK totals do
		// not, and only those can fall below the cached count.
		if in >= cached {
			in -= cached
		}
		r.input, r.cacheRead, r.output = in, cached, out
	} else {
		r.input = positiveInt(meta["promptTokens"])
		if r.input == 0 {
			r.input = positiveInt(req["promptTokens"])
		}
		// The root count sums every round; metadata holds only the last.
		r.output = positiveInt(req["completionTokens"])
		if r.output == 0 {
			r.output = positiveInt(meta["outputTokens"])
		}
	}
	if credits, ok := req["copilotCredits"].(float64); ok && credits >= 0 {
		r.billed = true
		r.billedUSD = credits * copilotCreditUSD
	}
	if r.input == 0 && r.output == 0 && r.cacheRead == 0 && r.billedUSD == 0 {
		return r, false
	}
	return r, true
}

func hasCopilotRecord(list []any) bool {
	for _, v := range list {
		if _, ok := v.(map[string]any); ok {
			return true
		}
	}
	return false
}

// copilotRequestModel names the model that served a request: the resolved
// model when Copilot recorded one, else the picked model. An Auto pick with no
// resolution borrows a concrete model from elsewhere in the session.
func copilotRequestModel(req, session map[string]any, billed bool) string {
	result, _ := req["result"].(map[string]any)
	meta, _ := result["metadata"].(map[string]any)
	for _, v := range []any{meta["resolvedModel"], meta["model"], result["resolvedModel"], result["model"]} {
		if m := concreteCopilotModel(v); m != "" {
			return m
		}
	}
	if parts, ok := req["response"].([]any); ok {
		for _, raw := range parts {
			part, _ := raw.(map[string]any)
			if part == nil || part["kind"] != "autoModeResolution" {
				continue
			}
			for _, v := range []any{part["resolvedModel"], part["model"], part["modelId"]} {
				if m := concreteCopilotModel(v); m != "" {
					return m
				}
			}
		}
	}
	if m := concreteCopilotModel(req["modelId"]); m != "" {
		return m
	}
	if billed {
		if m := stripCopilotModelPrefix(req["modelId"]); m != "" {
			return m
		}
	}
	if requests, ok := session["requests"].([]any); ok {
		for _, raw := range requests {
			other, _ := raw.(map[string]any)
			if other == nil {
				continue
			}
			if m := concreteCopilotModel(other["modelId"]); m != "" {
				return m
			}
		}
	}
	if input, ok := session["inputState"].(map[string]any); ok {
		if selected, ok := input["selectedModel"].(map[string]any); ok {
			md, _ := selected["metadata"].(map[string]any)
			for _, v := range []any{md["version"], md["family"], selected["identifier"]} {
				if m := concreteCopilotModel(v); m != "" {
					return m
				}
			}
		}
	}
	return "unknown"
}

func stripCopilotModelPrefix(v any) string {
	s, _ := v.(string)
	s = strings.TrimSpace(s)
	for _, prefix := range []string{"copilot/", "github.copilot-chat/"} {
		s = strings.TrimPrefix(s, prefix)
	}
	return strings.TrimSpace(s)
}

func concreteCopilotModel(v any) string {
	m := stripCopilotModelPrefix(v)
	switch m {
	case "", "auto", "copilot-auto", "unknown":
		return ""
	}
	return m
}

// replayCopilotJournal rebuilds a chat session from its journal. Each line is
// {"kind":0,"v":state} (replace), {"kind":1,"k":path,"v":value} (set) or
// {"kind":2,"k":path,"v":[items]} (append; the path defaults to requests).
func replayCopilotJournal(f *os.File) any {
	var root any = map[string]any{}
	_ = forEachJSONLLine(f, defaultJSONLMaxKeep, func(line []byte) error {
		var entry struct {
			Kind *int            `json:"kind"`
			K    json.RawMessage `json:"k"`
			V    any             `json:"v"`
		}
		if json.Unmarshal(line, &entry) != nil || entry.Kind == nil {
			return nil
		}
		switch *entry.Kind {
		case 0:
			root = entry.V
		case 1:
			path, ok := copilotJournalPath(entry.K, nil)
			if !ok {
				return nil
			}
			root = copilotJournalSet(root, path, entry.V)
		case 2:
			path, ok := copilotJournalPath(entry.K, []any{"requests"})
			if !ok {
				return nil
			}
			items, _ := entry.V.([]any)
			root = copilotJournalAppend(root, path, items)
		}
		return nil
	})
	return root
}

// copilotJournalPath decodes a path of string keys and array indexes.
func copilotJournalPath(raw json.RawMessage, fallback []any) ([]any, bool) {
	if len(raw) == 0 {
		return fallback, fallback != nil
	}
	var segs []any
	if json.Unmarshal(raw, &segs) != nil {
		return nil, false
	}
	for i, s := range segs {
		switch v := s.(type) {
		case string:
		case float64:
			if v < 0 || v != float64(int(v)) {
				return nil, false
			}
			segs[i] = int(v)
		default:
			return nil, false
		}
	}
	return segs, true
}

func isCopilotContainer(v any) bool {
	switch v.(type) {
	case map[string]any, []any:
		return true
	}
	return false
}

func copilotJournalGet(c any, seg any) any {
	switch t := c.(type) {
	case map[string]any:
		return t[copilotSegKey(seg)]
	case []any:
		if i, ok := seg.(int); ok && i < len(t) {
			return t[i]
		}
	}
	return nil
}

// copilotJournalPut stores v at seg and returns the container, which is a new
// slice when an array had to grow.
func copilotJournalPut(c any, seg any, v any) any {
	switch t := c.(type) {
	case map[string]any:
		t[copilotSegKey(seg)] = v
		return t
	case []any:
		i, ok := seg.(int)
		if !ok {
			return t
		}
		for len(t) <= i {
			t = append(t, nil)
		}
		t[i] = v
		return t
	}
	return c
}

func copilotSegKey(seg any) string {
	if i, ok := seg.(int); ok {
		return strconv.Itoa(i)
	}
	s, _ := seg.(string)
	return s
}

// copilotJournalUpdate applies fn to the value at path, creating containers on
// the way, and returns the new root.
func copilotJournalUpdate(root any, path []any, fn func(old any) any) any {
	if len(path) == 0 {
		return fn(root)
	}
	if !isCopilotContainer(root) {
		root = map[string]any{}
	}
	child := copilotJournalGet(root, path[0])
	if len(path) > 1 && !isCopilotContainer(child) {
		if _, idx := path[1].(int); idx {
			child = []any{}
		} else {
			child = map[string]any{}
		}
	}
	return copilotJournalPut(root, path[0], copilotJournalUpdate(child, path[1:], fn))
}

func copilotJournalSet(root any, path []any, v any) any {
	return copilotJournalUpdate(root, path, func(any) any { return v })
}

func copilotJournalAppend(root any, path []any, items []any) any {
	if len(path) == 0 {
		if list, ok := root.([]any); ok {
			return append(list, items...)
		}
		if !isCopilotContainer(root) {
			return map[string]any{}
		}
		return root
	}
	return copilotJournalUpdate(root, path, func(old any) any {
		list, _ := old.([]any)
		return append(list, items...)
	})
}

// copilotEpochMs reads an epoch in seconds, ms or ns (or an ISO string) as ms.
func copilotEpochMs(v any) int64 {
	var n float64
	switch t := v.(type) {
	case float64:
		n = t
	case string:
		s := strings.TrimSpace(t)
		if f, err := strconv.ParseFloat(s, 64); err == nil {
			n = f
		} else if ts, err := time.Parse(time.RFC3339Nano, s); err == nil {
			return ts.UnixMilli()
		} else {
			return 0
		}
	default:
		return 0
	}
	switch {
	case n <= 0:
		return 0
	case n > 1e15:
		return int64(n / 1e6)
	case n > 1e12:
		return int64(n)
	default:
		return int64(n * 1000)
	}
}

func positiveInt(v any) int {
	if f, ok := v.(float64); ok && f > 0 {
		return int(f)
	}
	return 0
}

// ---------------------------------------------------------------------------
// Workspace → repository
// ---------------------------------------------------------------------------

type copilotWorkspaceRepos struct {
	byDir map[string]*types.RepositoryIdentity
}

func newCopilotWorkspaceRepos() *copilotWorkspaceRepos {
	return &copilotWorkspaceRepos{byDir: map[string]*types.RepositoryIdentity{}}
}

// forWorkspace resolves workspaceStorage/<hash>/workspace.json to the git
// remote of its folder. Remote (vscode-remote://) and multi-root workspaces
// have no local folder to ask, and privacy-protected folders are never touched.
func (c *copilotWorkspaceRepos) forWorkspace(dir string) *types.RepositoryIdentity {
	if repo, ok := c.byDir[dir]; ok {
		return repo
	}
	var repo *types.RepositoryIdentity
	if folder := copilotWorkspaceFolder(dir); folder != "" {
		repo = repositoryForDir(folder)
	}
	c.byDir[dir] = repo
	return repo
}

func copilotWorkspaceFolder(dir string) string {
	data, err := os.ReadFile(filepath.Join(dir, "workspace.json"))
	if err != nil {
		return ""
	}
	var ws struct {
		Folder string `json:"folder"`
	}
	if json.Unmarshal(data, &ws) != nil || ws.Folder == "" {
		return ""
	}
	u, err := url.Parse(ws.Folder)
	if err != nil || u.Scheme != "file" {
		return ""
	}
	path := u.Path
	if runtime.GOOS == "windows" {
		// file:///c%3A/src/repo → c:/src/repo
		path = strings.TrimPrefix(path, "/")
	}
	return filepath.FromSlash(path)
}

// ---------------------------------------------------------------------------
// OTel agent-traces.db
// ---------------------------------------------------------------------------

func copilotTracesDBPaths(globalRoots []string) []string {
	var out []string
	for _, root := range globalRoots {
		path := filepath.Join(root, "github.copilot-chat", "agent-traces.db")
		if st, err := os.Stat(path); err == nil && st.Mode().IsRegular() {
			out = append(out, path)
		}
	}
	return out
}

// readCopilotTracesDB returns one request per OTel `chat` span in a trace that
// names a conversation, with tokens from span_attributes gen_ai.usage.*.
func readCopilotTracesDB(dbPath string) ([]copilotRequest, error) {
	db, err := sqlitedb.OpenReadonly(dbPath)
	if err != nil {
		return nil, err
	}
	defer db.Close()

	// trace → conversation (chat session id) and repository.
	convByTrace := map[string]string{}
	repoByConv := map[string]*types.RepositoryIdentity{}
	rows, err := db.Query(`
		SELECT s.trace_id, sa.key, sa.value
		FROM spans s
		JOIN span_attributes sa ON sa.span_id = s.span_id
		WHERE sa.key IN ('gen_ai.conversation.id', 'github.copilot.git.repository')
		  AND sa.value IS NOT NULL
		ORDER BY s.start_time_ms ASC`)
	if err != nil {
		return nil, err
	}
	repoByTrace := map[string]string{}
	for rows.Next() {
		var traceID, key, value string
		if rows.Scan(&traceID, &key, &value) != nil || value == "" {
			continue
		}
		if key == "gen_ai.conversation.id" {
			if convByTrace[traceID] == "" {
				convByTrace[traceID] = value
			}
		} else if repoByTrace[traceID] == "" {
			repoByTrace[traceID] = value
		}
	}
	rows.Close()
	for traceID, raw := range repoByTrace {
		conv := convByTrace[traceID]
		if conv == "" || repoByConv[conv] != nil {
			continue
		}
		repoByConv[conv] = normalizeRemote(strings.TrimSpace(raw))
	}

	type span struct {
		traceID, model string
		startMs        int64
		attrs          map[string]string
	}
	chat := map[string]*span{}
	var order []string
	rows, err = db.Query(`
		SELECT span_id, trace_id, start_time_ms, COALESCE(response_model, '')
		FROM spans
		WHERE operation_name = 'chat'
		ORDER BY start_time_ms ASC, span_id ASC`)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var spanID, traceID, model string
		var start float64
		if rows.Scan(&spanID, &traceID, &start, &model) != nil {
			continue
		}
		if chat[spanID] == nil {
			order = append(order, spanID)
		}
		chat[spanID] = &span{traceID: traceID, model: model, startMs: copilotEpochMs(start), attrs: map[string]string{}}
	}
	rows.Close()

	rows, err = db.Query(`
		SELECT sa.span_id, sa.key, sa.value
		FROM span_attributes sa
		JOIN spans s ON s.span_id = sa.span_id
		WHERE s.operation_name = 'chat'
		  AND sa.value IS NOT NULL
		  AND sa.key IN ('gen_ai.response.model', 'gen_ai.request.model',
		                 'gen_ai.usage.input_tokens', 'gen_ai.usage.output_tokens',
		                 'gen_ai.usage.cache_read.input_tokens', 'gen_ai.usage.cache_creation.input_tokens')`)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var spanID, key, value string
		if rows.Scan(&spanID, &key, &value) != nil {
			continue
		}
		if s := chat[spanID]; s != nil {
			s.attrs[key] = value
		}
	}
	rows.Close()

	var out []copilotRequest
	for _, spanID := range order {
		s := chat[spanID]
		conv := convByTrace[s.traceID]
		if conv == "" {
			continue
		}
		in := attrInt(s.attrs["gen_ai.usage.input_tokens"])
		outTok := attrInt(s.attrs["gen_ai.usage.output_tokens"])
		if in == 0 && outTok == 0 {
			continue
		}
		cacheRead := attrInt(s.attrs["gen_ai.usage.cache_read.input_tokens"])
		cacheWrite := attrInt(s.attrs["gen_ai.usage.cache_creation.input_tokens"])
		// input_tokens includes the cache; an input below it comes from an
		// emitter that already left it out.
		if cached := cacheRead + cacheWrite; in >= cached {
			in -= cached
		}
		model := s.attrs["gen_ai.response.model"]
		if model == "" {
			model = s.attrs["gen_ai.request.model"]
		}
		if model == "" {
			model = s.model
		}
		out = append(out, copilotRequest{
			sessionID: conv, requestID: spanID, ms: s.startMs,
			model: stripCopilotModelPrefix(model), input: in, output: outTok,
			cacheRead: cacheRead, cacheWrite: cacheWrite,
			repository: repoByConv[conv], source: copilotTracesSource,
		})
	}
	return out, nil
}

func attrInt(s string) int {
	f, err := strconv.ParseFloat(strings.TrimSpace(s), 64)
	if err != nil || f <= 0 {
		return 0
	}
	return int(f)
}

// dropCopilotOtelTwins removes journal requests that agent-traces.db also
// recorded. Spans carry no VS Code request id, so, as codeburn does, a journal
// request owns the spans from its timestamp up to the session's next request,
// and is dropped when one falls in that window. Requests with no span (from
// before OTel was enabled) still count. A session copied into more than one
// storage is left alone: a possible double count beats dropping the wrong one.
func dropCopilotOtelTwins(journal, spans []copilotRequest, sessionStorages map[string]map[string]bool) []copilotRequest {
	if len(spans) == 0 {
		return journal
	}
	spanTimes := map[string][]int64{}
	for _, s := range spans {
		spanTimes[s.sessionID] = append(spanTimes[s.sessionID], s.ms)
	}
	stamps := map[string][]int64{}
	for _, r := range journal {
		if r.ms > 0 && spanTimes[r.sessionID] != nil {
			stamps[r.sessionID] = append(stamps[r.sessionID], r.ms)
		}
	}
	for id, list := range stamps {
		sort.Slice(list, func(i, j int) bool { return list[i] < list[j] })
		stamps[id] = list
	}
	out := journal[:0:0]
	for _, r := range journal {
		times := spanTimes[r.sessionID]
		if times == nil || r.ms <= 0 || len(sessionStorages[r.sessionID]) != 1 {
			out = append(out, r)
			continue
		}
		var end int64 = 1<<63 - 1
		for _, t := range stamps[r.sessionID] {
			if t > r.ms {
				end = t
				break
			}
		}
		twin := false
		for _, t := range times {
			if t >= r.ms && t < end {
				twin = true
				break
			}
		}
		if !twin {
			out = append(out, r)
		}
	}
	return out
}
