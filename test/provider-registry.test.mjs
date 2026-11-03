import test from "node:test";
import assert from "node:assert/strict";
import { createCollaborationPlan, createProviderRegistry, PROVIDER_IDS } from "../src/collaboration/provider-registry.mjs";

test("registry contains Brightdesk and the requested free-tier collaborators", () => {
  assert.deepEqual(PROVIDER_IDS, [
    "brightdesk-native", "gemini", "github-copilot", "chatgpt", "claude", "deepseek", "microsoft-copilot"
  ]);
});

test("native coordinator remains available when no external credentials or tools exist", () => {
  const registry = createProviderRegistry();
  const plan = createCollaborationPlan(registry, { capability: "planning" });
  assert.equal(plan.policy, "free-only");
  assert.equal(plan.primary.id, "brightdesk-native");
  assert.deepEqual(plan.external, []);
});

test("Gemini is eligible only when its API key is explicitly configured", () => {
  const withoutKey = createProviderRegistry();
  assert.equal(withoutKey.get("gemini").status, "not-configured");
  const keyOnly = createProviderRegistry({ credentialNames: ["GEMINI_API_KEY"] });
  assert.equal(keyOnly.get("gemini").status, "not-configured");
  const freeTierConfirmed = createProviderRegistry({
    credentialNames: ["GEMINI_API_KEY"],
    freeTierConfirmedProviders: ["gemini"]
  });
  assert.ok(freeTierConfirmed.eligible({ capability: "coding" }).some((provider) => provider.id === "gemini"));
});

test("Copilot CLI is eligible only when locally installed and available", () => {
  const cliOnly = createProviderRegistry({ installedLocalTools: ["github-copilot"] });
  assert.equal(cliOnly.get("github-copilot").status, "not-configured");
  const freePlanConfirmed = createProviderRegistry({
    installedLocalTools: ["github-copilot"],
    freeTierConfirmedProviders: ["github-copilot"]
  });
  assert.ok(freePlanConfirmed.eligible({ capability: "coding" }).some((provider) => provider.id === "github-copilot"));
});

test("browser-only free plans are opt-in and never represented as API connectors", () => {
  const registry = createProviderRegistry();
  assert.equal(registry.get("claude").transport, "browser-session");
  assert.equal(registry.get("deepseek").transport, "browser-session");
  assert.equal(registry.get("microsoft-copilot").transport, "browser-session");
  assert.equal(registry.eligible({ capability: "reasoning" }).some((provider) => provider.manualOnly), false);
  assert.ok(registry.eligible({ capability: "reasoning", includeManual: true }).some((provider) => provider.id === "claude"));
});

test("rate-limited provider becomes eligible again when its free quota retry time arrives", () => {
  let now = 1_000;
  const registry = createProviderRegistry({
    clock: () => now,
    credentialNames: ["GEMINI_API_KEY"],
    freeTierConfirmedProviders: ["gemini"]
  });
  registry.markRateLimited("gemini", { retryAfterMs: 500, reason: "HTTP 429" });
  assert.equal(registry.get("gemini").status, "rate-limited");
  assert.equal(registry.eligible({ capability: "coding" }).some((provider) => provider.id === "gemini"), false);
  now += 501;
  assert.equal(registry.get("gemini").status, "available");
  assert.equal(registry.eligible({ capability: "coding" }).some((provider) => provider.id === "gemini"), true);
});

test("provider failure does not remove Brightdesk fallback", () => {
  const registry = createProviderRegistry({
    credentialNames: ["GEMINI_API_KEY"],
    freeTierConfirmedProviders: ["gemini"]
  });
  registry.markUnavailable("gemini", "Temporary network failure");
  const plan = createCollaborationPlan(registry, { capability: "coding" });
  assert.equal(plan.primary.id, "brightdesk-native");
  assert.deepEqual(plan.external, []);
  assert.match(plan.fallback, /Continue with Brightdesk/);
});

test("registry rejects unknown provider identifiers", () => {
  const registry = createProviderRegistry();
  assert.throws(() => registry.markAvailable("unknown"), /Unknown provider/);
});


test("registry exports and restores quota state across restarts", () => {
  const clock = () => 1_000;
  const first = createProviderRegistry({ credentialNames: ["GEMINI_API_KEY"], freeTierConfirmedProviders: ["gemini"], clock });
  first.markRateLimited("gemini", { retryAt: 987654, reason: "quota reached" });
  const saved = first.exportState();
  const second = createProviderRegistry({ credentialNames: ["GEMINI_API_KEY"], freeTierConfirmedProviders: ["gemini"], clock });
  second.restoreState(saved);
  assert.equal(second.get("gemini").status, "rate-limited");
  assert.equal(second.get("gemini").retryAt, 987654);
});

test("registry rejects invalid restored provider state", () => {
  const registry = createProviderRegistry();
  assert.throws(() => registry.restoreState({ gemini: { status: "unknown", failures: 0, retryAt: null, lastError: null } }), /Invalid saved state/);
});
