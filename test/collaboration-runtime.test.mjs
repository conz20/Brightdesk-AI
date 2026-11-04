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

function proposal() {
  return JSON.stringify({
    summary: "Improve the validation guard.",
    files: [{
      path: "scripts/local-qwen-provider.mjs",
      unifiedDiff: [
        "--- a/scripts/local-qwen-provider.mjs",
        "+++ b/scripts/local-qwen-provider.mjs",
        "@@ -1 +1 @@",
        "-const value = true;",
        "+const value = false;"
      ].join("\\n")
    }],
    tests: ["Cover the validation edge case"],
    risks: []
  });
}

test("runtime exposes a development team with local Qwen as private-code builder", async () => {
  let localRequests = 0;
  let geminiRequests = 0;
  const runtime = createBrightdeskCollaborator({
    env: {
      BRIGHTDESK_ENABLE_LOCAL_QWEN: "1",
      BRIGHTDESK_ENABLE_GEMINI: "1",
      BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED: "1",
      GEMINI_API_KEY: "test-key"
    },
    fetchImpl: async (url, options) => {
      if (String(url).startsWith("http://127.0.0.1:8080")) {
        localRequests += 1;
        return qwenResponse(proposal());
      }
      geminiRequests += 1;
      return geminiResponse(JSON.stringify({ verdict: "approve", findings: [], requiredChanges: [] }));
    }
  });

  const result = await runtime.develop({
    id: "private-code-job",
    title: "Harden the local provider",
    objective: "Improve local provider validation.",
    context: "Private repository code sample.",
    acceptanceCriteria: ["Reject the invalid input"],
    allowedPaths: ["scripts/local-qwen-provider.mjs"],
    dataClass: "private"
  });

  assert.equal(result.status, "review-unavailable");
  assert.equal(result.reasonCode, "REMOTE_REVIEW_BLOCKED_FOR_NON_PUBLIC_DATA");
  assert.equal(result.proposal.files[0].path, "scripts/local-qwen-provider.mjs");
  assert.equal(result.applied, false);
  assert.equal(localRequests, 1);
  assert.equal(geminiRequests, 0);
});

test("runtime can use Gemini as implementer and local Qwen as public-task reviewer", async () => {
  const runtime = createBrightdeskCollaborator({
    env: {
      BRIGHTDESK_ENABLE_LOCAL_QWEN: "1",
      BRIGHTDESK_ENABLE_GEMINI: "1",
      BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED: "1",
      BRIGHTDESK_DEVELOPMENT_BUILDER: "gemini",
      BRIGHTDESK_DEVELOPMENT_REVIEWER: "brightdesk-local-qwen",
      GEMINI_API_KEY: "test-key"
    },
    fetchImpl: async (url, options) => {
      if (String(url).startsWith("https://generativelanguage.googleapis.com")) {
        return geminiResponse(proposal());
      }
      return qwenResponse(JSON.stringify({ verdict: "approve", findings: [], requiredChanges: [] }));
    }
  });

  const result = await runtime.develop({
    id: "public-code-job",
    title: "Improve the sample",
    objective: "Tighten one public helper.",
    context: "This is a synthetic public example.",
    acceptanceCriteria: ["The helper rejects invalid input"],
    allowedPaths: ["scripts/local-qwen-provider.mjs"],
    dataClass: "public"
  });

  assert.equal(result.status, "awaiting-owner-approval");
  assert.equal(result.review.verdict, "approve");
  assert.equal(result.applied, false);
});

function embeddingResponse(vector) {
  return {
    ok: true,
    status: 200,
    async json() { return { data: [{ embedding: vector }] }; }
  };
}

test("local Qwen embeddings remain disabled unless explicitly enabled", async () => {
  let requests = 0;
  const runtime = createBrightdeskCollaborator({
    env: {},
    fetchImpl: async () => { requests += 1; return embeddingResponse([1, 0]); }
  });
  assert.equal(runtime.embeddings.enabled, false);
  assert.equal(runtime.embeddings.provider, "brightdesk-local-qwen-embedding");
  await assert.rejects(
    runtime.embeddings.embed("public code"),
    error => error.code === "PROVIDER_DISABLED"
  );
  assert.equal(requests, 0);
});

test("runtime exposes separate local query and document embeddings through Rust", async () => {
  const calls = [];
  const runtime = createBrightdeskCollaborator({
    env: { BRIGHTDESK_ENABLE_LOCAL_QWEN_EMBEDDINGS: "1" },
    fetchImpl: async (url, options) => {
      calls.push({ url, body: JSON.parse(options.body) });
      return embeddingResponse(calls.length === 1 ? [3, 4] : [4, 3]);
    }
  });

  assert.equal(runtime.embeddings.enabled, true);
  assert.equal(runtime.embeddings.model, "brightdesk-qwen3-embedding-0.6b");
  const vector = await runtime.embeddings.embed("export function add(a, b) {}");
  assert.equal(vector.length, 2);
  assert.ok(Math.abs(Math.hypot(...vector) - 1) < 1e-9);
  assert.equal(calls[0].url, "http://127.0.0.1:8081/v1/embeddings");
  assert.equal(calls[0].body.model, "brightdesk-qwen3-embedding-0.6b");

  const ranking = await runtime.embeddings.rank(
    "find the add helper",
    ["export function add(a, b) {}", "export function remove(a) {}"],
    2
  );
  assert.equal(ranking.length, 2);
  assert.equal(calls[1].body.input.startsWith("Instruct: Given a code search query"), true);
  assert.equal(calls.length, 5);
});
