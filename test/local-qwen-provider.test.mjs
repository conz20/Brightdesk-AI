import test from "node:test";
import assert from "node:assert/strict";
import { createLocalQwenProvider } from "../scripts/local-qwen-provider.mjs";
import { createModelCoordinator } from "../scripts/model-coordinator.mjs";

function response(content, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return { choices: [{ message: { content } }] };
    },
    async text() {
      return "private response detail";
    }
  };
}

test("local Qwen is a disabled-by-default, zero-cost chat provider", async () => {
  let requests = 0;
  const provider = createLocalQwenProvider({
    fetchImpl: async () => { requests += 1; return response("unexpected"); }
  });

  assert.equal(provider.id, "brightdesk-local-qwen");
  assert.equal(provider.model, "brightdesk-qwen3-local");
  assert.equal(provider.adapterVersion, "1.0.0");
  assert.equal(provider.pricingMode, "free");
  assert.equal(provider.enabled, false);
  await assert.rejects(
    provider.generate({ task: "Explain", input: "A public test" }),
    { code: "PROVIDER_DISABLED" }
  );
  assert.equal(requests, 0);
});

test("enabled Qwen calls only the fixed loopback endpoint and returns plain text", async () => {
  let url;
  let options;
  const provider = createLocalQwenProvider({
    enabled: true,
    fetchImpl: async (target, init) => {
      url = target;
      options = init;
      return response("  The test failed because a fixture was missing.  ");
    }
  });

  const output = await provider.generate({
    taskId: "task-1",
    task: "Explain this failure in plain language.",
    input: { failure: "fixture missing" },
    model: provider.model,
    promptTemplateVersion: "maintenance-v1"
  });

  assert.equal(output, "The test failed because a fixture was missing.");
  assert.equal(url, "http://127.0.0.1:8080/v1/chat/completions");
  assert.equal(options.method, "POST");
  assert.equal(options.headers["Content-Type"], "application/json");
  assert.equal(options.signal.aborted, false);
  const body = JSON.parse(options.body);
  assert.equal(body.model, "brightdesk-qwen3-local");
  assert.deepEqual(body.messages, [
    { role: "system", content: "Explain this failure in plain language." },
    { role: "user", content: '{"failure":"fixture missing"}' }
  ]);
  assert.equal(body.stream, false);
  assert.equal(body.max_tokens, 500);
});

test("Qwen provider plugs into the coordinator with explicit opt-in and zero-spend policy", async () => {
  let requests = 0;
  const provider = createLocalQwenProvider({
    enabled: true,
    fetchImpl: async () => { requests += 1; return response("A useful local answer."); }
  });
  const coordinator = createModelCoordinator({
    providers: [provider],
    policy: { enabledProviders: [provider.id], zeroSpend: true },
    idFactory: () => "local-qwen-task",
    now: () => new Date("2026-11-04T00:00:00.000Z")
  });

  const publicResult = await coordinator.collaborate({
    task: "Explain a failed check",
    input: "Public, sanitized test output",
    dataClass: "public"
  });
  assert.equal(publicResult.status, "completed");
  assert.equal(publicResult.results[0].provider, "brightdesk-local-qwen");
  assert.equal(publicResult.results[0].output, "A useful local answer.");
  assert.equal(requests, 1);

  const privateResult = await coordinator.collaborate({
    task: "Review private source",
    input: "private repository material",
    dataClass: "private"
  });
  assert.equal(privateResult.status, "blocked-by-policy");
  assert.equal(requests, 1);
});

test("provider rejects invalid and oversized prompts before making a request", async () => {
  let requests = 0;
  const provider = createLocalQwenProvider({
    enabled: true,
    fetchImpl: async () => { requests += 1; return response("unused"); }
  });

  await assert.rejects(
    provider.generate({ task: " ", input: "context" }),
    { code: "INVALID_PROVIDER_INPUT" }
  );
  await assert.rejects(
    provider.generate({ task: "Explain", input: "x".repeat(24001) }),
    { code: "PROMPT_TOO_LARGE" }
  );
  await assert.rejects(
    provider.generate({ task: "Explain", input: undefined }),
    { code: "INVALID_PROVIDER_INPUT" }
  );
  assert.equal(requests, 0);
});

test("provider maps network failures to a stable error without exposing details", async () => {
  const provider = createLocalQwenProvider({
    enabled: true,
    fetchImpl: async () => { throw new Error("private host detail"); }
  });
  await assert.rejects(
    provider.generate({ task: "Explain", input: "context" }),
    error => error.code === "PROVIDER_UNAVAILABLE" && !error.message.includes("private host detail")
  );
});

test("provider reports HTTP failures without copying response bodies", async () => {
  const provider = createLocalQwenProvider({
    enabled: true,
    fetchImpl: async () => response("private response detail", 503)
  });
  await assert.rejects(
    provider.generate({ task: "Explain", input: "context" }),
    error => error.code === "PROVIDER_HTTP_ERROR" &&
      error.status === 503 &&
      !error.message.includes("private response detail")
  );
});

test("provider rejects an empty or malformed model answer", async () => {
  const provider = createLocalQwenProvider({
    enabled: true,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      async json() { return { choices: [{ message: { content: "   " } }] }; }
    })
  });
  await assert.rejects(
    provider.generate({ task: "Explain", input: "context" }),
    { code: "EMPTY_MODEL_RESPONSE" }
  );
});

test("provider enforces bounded timeout configuration", () => {
  assert.throws(
    () => createLocalQwenProvider({ timeoutMs: 120001 }),
    /timeoutMs/
  );
  assert.throws(
    () => createLocalQwenProvider({ fetchImpl: null }),
    /fetch implementation/
  );
});

test("provider rejects an unapproved model override before making a request", async () => {
  let requests = 0;
  const provider = createLocalQwenProvider({
    enabled: true,
    fetchImpl: async () => { requests += 1; return response("unexpected"); }
  });
  await assert.rejects(
    provider.generate({
      task: "Explain",
      input: "context",
      model: "unapproved-model"
    }),
    { code: "MODEL_NOT_ALLOWED" }
  );
  assert.equal(requests, 0);
});
