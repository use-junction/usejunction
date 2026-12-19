package scan

import (
	"os"
	"path/filepath"
	"testing"
)

func TestRateForModelCurrentClaudeModels(t *testing.T) {
	generic := rateForModel("claude")

	opus55 := rateForModel("claude-opus-5-5")
	if opus55 != (ModelRate{4, 20, 0.2, 5}) {
		t.Fatalf("claude-opus-5-5 should use Opus 5.5 rates, got %+v", opus55)
	}
	if opus55 == generic {
		t.Fatalf("claude-opus-5-5 fell through to the generic claude row")
	}
	if got := rateForModel("claude-opus-5"); got != (ModelRate{5, 25, 0.5, 6.25}) {
		t.Fatalf("claude-opus-5 should use Opus 5 rates, got %+v", got)
	}

	sonnet55 := rateForModel("claude-sonnet-5-5")
	if sonnet55 != (ModelRate{2, 10, 0.2, 2.5}) {
		t.Fatalf("claude-sonnet-5-5 should use Sonnet 5.5 rates, got %+v", sonnet55)
	}
	if sonnet55 == generic {
		t.Fatalf("claude-sonnet-5-5 fell through to the generic claude row")
	}
	if got := rateForModel("claude-sonnet-5"); got != (ModelRate{2, 10, 0.2, 2.5}) {
		t.Fatalf("claude-sonnet-5 should use Sonnet 5 rates, got %+v", got)
	}

	if got := rateForModel("claude-fable-5-1"); got.CacheReadPer1M != 0.25 {
		t.Fatalf("claude-fable-5-1 cache read should be $0.25/M, got %+v", got)
	}
	if got := rateForModel("claude-haiku-5-5"); got != (ModelRate{0.1, 0.5, 0.01, 0.125}) {
		t.Fatalf("claude-haiku-5-5 should use Haiku 5.5 rates, got %+v", got)
	}
	// Previous-generation ids must keep their own rows.
	if got := rateForModel("claude-opus-4-8"); got != (ModelRate{5, 25, 0.5, 6.25}) {
		t.Fatalf("claude-opus-4-8 should use Opus 4 rates, got %+v", got)
	}
	if got := rateForModel("claude-sonnet-4-5-20250929"); got != (ModelRate{3, 15, 0.3, 3.75}) {
		t.Fatalf("claude-sonnet-4-5 should use Sonnet 4 rates, got %+v", got)
	}
}

func TestRateForModelGPT6Family(t *testing.T) {
	if got := rateForModel("gpt-6-astra"); got != (ModelRate{10, 50, 1, 0}) {
		t.Fatalf("gpt-6-astra: %+v", got)
	}
	if got := rateForModel("gpt-6-sol"); got != (ModelRate{2, 10, 0.2, 0}) {
		t.Fatalf("gpt-6-sol: %+v", got)
	}
	if got := rateForModel("gpt-6.1-sol"); got != (ModelRate{2, 10, 0.1, 0}) {
		t.Fatalf("gpt-6.1-sol: %+v", got)
	}
	if got := rateForModel("gpt-6-luna"); got != (ModelRate{0.1, 0.5, 0.01, 0}) {
		t.Fatalf("gpt-6-luna: %+v", got)
	}
	if got := rateForModel("gpt-6-unknown"); got != defaultRates {
		t.Fatalf("unlisted gpt-6 variant should use default rates: %+v", got)
	}
}

func TestHasListPriceTellsTableEntriesFromTheDefaultRate(t *testing.T) {
	for _, model := range []string{"claude-opus-4-5-20251101", "gpt-5", "gemini-3.1-pro", "auto"} {
		if !HasListPrice(model) {
			t.Errorf("%s is in the price table", model)
		}
	}
	for _, model := range []string{"", "default", "plan", "big-pickle", "north-mini-code-free"} {
		if HasListPrice(model) {
			t.Errorf("%q has no list price and falls back to the default rate", model)
		}
	}
}

func TestBillableInputTokensPerToolRule(t *testing.T) {
	// input 1000, cache read 400.
	subtract := []string{"codex", "codex-work", "cursor", "some-new-tool", ""}
	for _, tool := range subtract {
		if got := BillableInputTokens(tool, 1000, 400); got != 600 {
			t.Errorf("%q counts cache inside input; billable = %d, want 600", tool, got)
		}
	}
	keep := []string{"claude", "claude-code", "Claude", "opencode", "antigravity", "cline", "roo", "copilot", " OpenCode "}
	for _, tool := range keep {
		if got := BillableInputTokens(tool, 1000, 400); got != 1000 {
			t.Errorf("%q reports input without cache; billable = %d, want 1000", tool, got)
		}
	}
}

func TestEstimateCostForToolOpenCodeInputBelowCacheRead(t *testing.T) {
	// Typical OpenCode message: small uncached input, large cache read.
	r := rateForModel("gpt-5")
	got := EstimateCostForTool("opencode", "gpt-5", 2_000_000, 0, 10_000_000, 0)
	want := 2*r.InputPer1M + 10*r.CacheReadPer1M
	if diff := got - want; diff > 1e-9 || diff < -1e-9 {
		t.Fatalf("opencode cost = %f, want %f (input priced in full)", got, want)
	}
	cacheOnly := 10 * r.CacheReadPer1M
	if got <= cacheOnly {
		t.Fatalf("opencode input cost dropped to zero: got %f, cache-only %f", got, cacheOnly)
	}
}

func TestEstimateCostForToolCodexStillSubtractsCache(t *testing.T) {
	r := rateForModel("gpt-5")
	for _, tool := range []string{"codex", "codex-work"} {
		got := EstimateCostForTool(tool, "gpt-5", 10_000_000, 0, 8_000_000, 0)
		want := 2*r.InputPer1M + 8*r.CacheReadPer1M
		if diff := got - want; diff > 1e-9 || diff < -1e-9 {
			t.Fatalf("%s cost = %f, want %f (input minus cache read)", tool, got, want)
		}
	}
}

func TestEstimateCostForToolAntigravityAndClineDoNotSubtract(t *testing.T) {
	r := rateForModel("gemini-3-pro")
	want := 1*r.InputPer1M + 7*r.CacheReadPer1M
	for _, tool := range []string{"antigravity", "cline", "roo"} {
		got := EstimateCostForTool(tool, "gemini-3-pro", 1_000_000, 0, 7_000_000, 0)
		if diff := got - want; diff > 1e-9 || diff < -1e-9 {
			t.Fatalf("%s cost = %f, want %f (input already excludes cache)", tool, got, want)
		}
	}
}

func TestClaudeStatsCacheUsesClaudeTokenSemantics(t *testing.T) {
	path := filepath.Join(t.TempDir(), "stats-cache.json")
	body := `{"lastComputedDate":"2026-12-01","modelUsage":{"claude-sonnet-4-5":{"inputTokens":1000000,"outputTokens":0,"cacheReadInputTokens":5000000,"cacheCreationInputTokens":0}}}`
	if err := os.WriteFile(path, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
	rows, err := scanClaudeStatsCache(path)
	if err != nil || len(rows) != 1 {
		t.Fatalf("rows = %+v, err = %v", rows, err)
	}
	r := rateForModel("claude-sonnet-4-5")
	want := 1*r.InputPer1M + 5*r.CacheReadPer1M
	if diff := rows[0].EstimatedCost - want; diff > 1e-9 || diff < -1e-9 {
		t.Fatalf("stats-cache cost = %f, want %f (Claude input excludes cache)", rows[0].EstimatedCost, want)
	}
}
