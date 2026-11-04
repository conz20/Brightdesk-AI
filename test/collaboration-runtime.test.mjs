import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { runCollaborationCli } from "../scripts/collaborate.mjs";
import { createBrightdeskCollaborator } from "../scripts/collaboration-runtime.mjs";

function qwenResponse(text) {
  return {
    ok: true,
    status: 200,
    async json() { return { choices: [{ message: { content: text } }] }; }
  };
}

function geminiResponse(text) {
  return {
    ok: true,
    status: 200,
    async json() {
      return {
        status: "completed",
        steps: [{ type: "model_output", content: [{ type: "text", text }] }]
      };
    }
  };
}

test("runtime keeps all providers disabled unless environment flags explicitly opt in", async () => {
  let requests = 0;
  const runtime = createBrightdeskCollaborator({
    env: {},
    fetchImpl: async () => { requests += 1; return qwenResponse("unused"); }
  });
  assert.deepEqual(runtime.providers.map(provider => provider.enabled), [false, false]);
  const result = await runtime.collaborate({
    task: "Review",
    input: "public sample",
    dataClass: "public"
  });
  assert.equal(result.status, "no-enabled-provider");
  assert.equal(requests, 0);
});

test("runtime can call local Qwen without configuring any external account", async () => {
  let url;
  const runtime = createBrightdeskCollaborator({
    env: { BRIGHTDESK_ENABLE_LOCAL_QWEN: "1" },
    fetchImpl: async target => { url = target; return qwenResponse("Local Qwen answer."); }
  });
  const result = await runtime.collaborate({
    task: "Review public sample",
    input: "export const value = 1;",
    dataClass: "public"
  });
  assert.equal(result.status, "completed");
  assert.equal(result.results.length, 1);
  assert.equal(result.results[0].provider, "brightdesk-local-qwen");
  assert.equal(url, "http://127.0.0.1:8080/v1/chat/completions");
});

test("runtime enables Gemini only when key, explicit enable flag, and free-tier confirmation exist", async () => {
  let requestCount = 0;
  const runtime = createBrightdeskCollaborator({
    env: {
      BRIGHTDESK_ENABLE_GEMINI: "1",
      BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED: "1",
      GEMINI_API_KEY: "test-key"
    },
    fetchImpl: async () => { requestCount += 1; return geminiResponse("Gemini answer."); }
  });
  const result = await runtime.collaborate({
    task: "Review public sample",
    input: "export const value = 1;",
    dataClass: "public"
  });
  assert.equal(result.status, "completed");
  assert.equal(result.results[0].provider, "gemini");
  assert.equal(result.results[0].output, "Gemini answer.");
  assert.equal(requestCount, 1);
});

test("runtime blocks Gemini as metered until free-tier confirmation is explicit", async () => {
  let requests = 0;
  const runtime = createBrightdeskCollaborator({
    env: {
      BRIGHTDESK_ENABLE_GEMINI: "1",
      GEMINI_API_KEY: "test-key"
    },
    fetchImpl: async () => { requests += 1; return geminiResponse("must not be sent"); }
  });
  const result = await runtime.collaborate({
    task: "Review public sample",
    input: "public excerpt",
    dataClass: "public"
  });
  assert.equal(result.status, "blocked-by-policy");
  assert.equal(result.reasonCode, "METERED_PROVIDER_BLOCKED");
  assert.equal(requests, 0);
});

test("runtime rejects private and sanitised content before either provider is called", async () => {
  let requests = 0;
  const runtime = createBrightdeskCollaborator({
    env: {
      BRIGHTDESK_ENABLE_LOCAL_QWEN: "1",
      BRIGHTDESK_ENABLE_GEMINI: "1",
      BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED: "1",
      GEMINI_API_KEY: "test-key"
    },
    fetchImpl: async () => { requests += 1; return qwenResponse("unexpected"); }
  });
  for (const dataClass of ["private", "sanitized"]) {
    const result = await runtime.collaborate({
      task: "Review",
      input: "must not be sent",
      dataClass
    });
    assert.equal(result.status, "blocked-by-policy");
  }
  assert.equal(requests, 0);
});

test("missing Gemini credentials disable only Gemini and do not block local Qwen", async () => {
  let requests = 0;
  const runtime = createBrightdeskCollaborator({
    env: {
      BRIGHTDESK_ENABLE_LOCAL_QWEN: "1",
      BRIGHTDESK_ENABLE_GEMINI: "1"
    },
    fetchImpl: async () => { requests += 1; return qwenResponse("Local Qwen remains available."); }
  });
  assert.equal(runtime.providers[1].status, "missing-api-key");
  const result = await runtime.collaborate({
    task: "Review public sample",
    input: "public excerpt",
    dataClass: "public"
  });
  assert.equal(result.status, "completed");
  assert.equal(result.results.length, 1);
  assert.equal(result.results[0].provider, "brightdesk-local-qwen");
  assert.equal(requests, 1);
});

test("collaboration CLI reads JSON from stdin and prints provider provenance", async () => {
  let output = "";
  const stdin = Readable.from([JSON.stringify({
    task: "Review a public sample",
    input: "export const value = 1;",
    dataClass: "public"
  })]);
  stdin.isTTY = false;

  const result = await runCollaborationCli({
    env: { BRIGHTDESK_ENABLE_LOCAL_QWEN: "1" },
    stdin,
    stdout: { write(value) { output += value; return true; } },
    fetchImpl: async () => qwenResponse("CLI result.")
  });

  assert.equal(result.status, "completed");
  const parsed = JSON.parse(output);
  assert.equal(parsed.providers[0].id, "brightdesk-local-qwen");
  assert.equal(parsed.results[0].output, "CLI result.");
});

test("collaboration CLI never includes the Gemini API key in output", async () => {
  let output = "";
  const stdin = Readable.from([JSON.stringify({
    task: "Review a public sample",
    input: "public excerpt",
    dataClass: "public"
  })]);
  stdin.isTTY = false;

  await runCollaborationCli({
    env: {
      BRIGHTDESK_ENABLE_GEMINI: "1",
      BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED: "1",
      GEMINI_API_KEY: "do-not-print-this-key"
    },
    stdin,
    stdout: { write(value) { output += value; return true; } },
    fetchImpl: async () => geminiResponse("Safe output.")
  });

  assert.equal(output.includes("do-not-print-this-key"), false);
  assert.match(output, /Safe output\./);
});
