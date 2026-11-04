import test from "node:test";
import assert from "node:assert/strict";
import { createModelCoordinator } from "../scripts/model-coordinator.mjs";

function mockProvider(id, overrides = {}) {
  return {
    id,
    model: "mock-model",
    adapterVersion: "test-1",
    pricingMode: "free",
    enabled: true,
    async generate() {
      return { answer: "response-from-" + id };
    },
    ...overrides
  };
}

test("external providers remain disabled unless explicitly allowlisted", async () => {
  let calls = 0;
  const coordinator = createModelCoordinator({
    providers: [mockProvider("gemini", { async generate() { calls += 1; return {}; } })]
  });
  const result = await coordinator.collaborate({ task: "review", input: "public input" });
  assert.equal(result.status, "no-enabled-provider");
  assert.equal(calls, 0);
});

test("private repository input is blocked before any provider request", async () => {
  let calls = 0;
  const coordinator = createModelCoordinator({
    providers: [mockProvider("gemini", { async generate() { calls += 1; return {}; } })],
    policy: { enabledProviders: ["gemini"] }
  });
  const result = await coordinator.collaborate({
    task: "review",
    input: "private source",
    dataClass: "private"
  });
  assert.equal(result.status, "blocked-by-policy");
  assert.equal(result.reasonCode, "DATA_CLASS_BLOCKED");
  assert.equal(calls, 0);
});

test("metered providers are blocked by the default zero-spend policy", async () => {
  let calls = 0;
  const coordinator = createModelCoordinator({
    providers: [mockProvider("deepseek", {
      pricingMode: "metered",
      async generate() { calls += 1; return {}; }
    })],
    policy: { enabledProviders: ["deepseek"] }
  });
  const result = await coordinator.collaborate({ task: "review", input: "public input" });
  assert.equal(result.status, "blocked-by-policy");
  assert.equal(result.reasonCode, "METERED_PROVIDER_BLOCKED");
  assert.equal(calls, 0);
});

test("records provider provenance and deterministic input/output hashes", async () => {
  const coordinator = createModelCoordinator({
    providers: [mockProvider("gemini")],
    policy: { enabledProviders: ["gemini"] },
    now: () => new Date("2026-11-04T00:00:00.000Z"),
    idFactory: () => "task-123"
  });
  const result = await coordinator.collaborate({
    task: "independent-review",
    input: { source: "public excerpt" },
    dataClass: "public",
    promptTemplateVersion: "review-v1"
  });
  assert.equal(result.status, "completed");
  assert.equal(result.taskId, "task-123");
  assert.match(result.inputHash, /^[a-f0-9]{64}$/);
  assert.equal(result.results[0].provider, "gemini");
  assert.equal(result.results[0].model, "mock-model");
  assert.equal(result.results[0].adapterVersion, "test-1");
  assert.match(result.results[0].outputHash, /^[a-f0-9]{64}$/);
  assert.equal(result.results[0].timestamp, "2026-11-04T00:00:00.000Z");
  assert.equal(result.results[0].validationResult, "pending");
});

test("quota exhaustion falls back to another opted-in provider", async () => {
  const exhausted = mockProvider("free-a", {
    async generate() {
      const error = new Error("quota reached");
      error.code = "QUOTA_EXCEEDED";
      throw error;
    }
  });
  const backup = mockProvider("free-b");
  const coordinator = createModelCoordinator({
    providers: [exhausted, backup],
    policy: { enabledProviders: ["free-a", "free-b"] }
  });
  const result = await coordinator.collaborate({ task: "compare", input: "public input" });
  assert.equal(result.status, "completed-with-fallback");
  assert.equal(result.results[0].status, "quota-exhausted");
  assert.equal(result.results[1].status, "completed");
});

test("provider timeouts are bounded and reported without exposing error text", async () => {
  const slow = mockProvider("slow", { async generate() { return new Promise(() => {}); } });
  const coordinator = createModelCoordinator({
    providers: [slow],
    policy: { enabledProviders: ["slow"], timeoutMs: 10 }
  });
  const result = await coordinator.collaborate({ task: "review", input: "public input" });
  assert.equal(result.status, "providers-unavailable");
  assert.equal(result.results[0].status, "timed-out");
  assert.equal(result.results[0].reasonCode, "PROVIDER_TIMEOUT");
});

test("passes the task data classification to each provider", async () => {
  let received;
  const provider = mockProvider("classification-check", {
    async generate(request) {
      received = request.dataClass;
      return { answer: "classified" };
    }
  });
  const coordinator = createModelCoordinator({
    providers: [provider],
    policy: { enabledProviders: ["classification-check"], allowedDataClasses: ["public", "sanitized"] }
  });
  const result = await coordinator.collaborate({
    task: "review",
    input: "sanitized excerpt",
    dataClass: "sanitized"
  });
  assert.equal(result.status, "completed");
  assert.equal(received, "sanitized");
});

test("forwards an explicitly requested JSON response format to providers", async () => {
  let received;
  const provider = mockProvider("json-provider", {
    async generate(request) {
      received = request.responseFormat;
      return '{"ok":true}';
    }
  });
  const coordinator = createModelCoordinator({
    providers: [provider],
    policy: { enabledProviders: ["json-provider"] }
  });
  const result = await coordinator.collaborate({
    task: "Return JSON",
    input: "public input",
    responseFormat: "json"
  });
  assert.equal(result.status, "completed");
  assert.equal(received, "json");
});


test("includes response format in the coordinator input provenance hash", async () => {
  const provider = mockProvider("hash-format-provider", {
    async generate() { return "same model response"; }
  });
  const coordinator = createModelCoordinator({
    providers: [provider],
    policy: { enabledProviders: [provider.id] },
    idFactory: () => "format-hash-test"
  });

  const plain = await coordinator.collaborate({
    task: "Review public code.",
    input: "export const value = 1;",
    dataClass: "public"
  });
  const structured = await coordinator.collaborate({
    task: "Review public code.",
    input: "export const value = 1;",
    dataClass: "public",
    responseFormat: "json"
  });

  assert.equal(plain.status, "completed");
  assert.equal(structured.status, "completed");
  assert.notEqual(plain.inputHash, structured.inputHash);
});


test("forwards a bounded response schema and includes it in the provenance hash", async () => {
  let receivedSchema;
  const schema = {
    type: "object",
    properties: { answer: { type: "string" } },
    required: ["answer"]
  };
  const provider = mockProvider("schema-provider", {
    async generate(request) {
      receivedSchema = request.responseSchema;
      return '{"answer":"ok"}';
    }
  });
  const coordinator = createModelCoordinator({
    providers: [provider],
    policy: { enabledProviders: [provider.id] }
  });
  const plain = await coordinator.collaborate({
    task: "Return JSON",
    input: "public input",
    responseFormat: "json"
  });
  const structured = await coordinator.collaborate({
    task: "Return JSON",
    input: "public input",
    responseFormat: "json",
    responseSchema: schema
  });

  assert.deepEqual(receivedSchema, schema);
  assert.notEqual(plain.inputHash, structured.inputHash);
});

test("rejects invalid or oversized response schemas before provider dispatch", async () => {
  let requests = 0;
  const provider = mockProvider("schema-limit-provider", {
    async generate() { requests += 1; return "{}"; }
  });
  const coordinator = createModelCoordinator({
    providers: [provider],
    policy: { enabledProviders: [provider.id] }
  });
  await assert.rejects(coordinator.collaborate({
    task: "Return JSON", input: "public", responseFormat: "json", responseSchema: []
  }), /responseSchema/);
  await assert.rejects(coordinator.collaborate({
    task: "Return JSON", input: "public", responseFormat: "json",
    responseSchema: { type: "object", description: "x".repeat(20_000) }
  }), /responseSchema/);
  assert.equal(requests, 0);
});
