import test from "node:test";
import assert from "node:assert/strict";
import { createLocalQwenProvider } from "../scripts/local-qwen-provider.mjs";
import { createGeminiProvider } from "../scripts/providers/gemini-interactions.mjs";
import { createModelCoordinator } from "../scripts/model-coordinator.mjs";

test("local Qwen and Gemini collaborate through one provider-neutral coordinator", async () => {
  const requests = [];
  const localQwen = createLocalQwenProvider({
    enabled: true,
    fetchImpl: async (url, options) => {
      requests.push({ provider: "qwen", url });
      return {
        ok: true,
        status: 200,
        async json() {
          return { choices: [{ message: { content: "Qwen found one possible issue." } }] };
        }
      };
    }
  });

  const gemini = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "test-only-key",
    fetchImpl: async (url, options) => {
      requests.push({ provider: "gemini", url, body: JSON.parse(options.body) });
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            status: "completed",
            steps: [{
              type: "model_output",
              content: [{ type: "text", text: "Gemini independently agrees and suggests a test." }]
            }]
          };
        }
      };
    }
  });

  const coordinator = createModelCoordinator({
    providers: [localQwen, gemini],
    policy: {
      enabledProviders: [localQwen.id, gemini.id],
      allowedDataClasses: ["public"],
      zeroSpend: true,
      maxProviders: 2
    },
    idFactory: () => "shared-review-001"
  });

  const result = await coordinator.collaborate({
    task: "Independently review this public code excerpt and identify risks.",
    input: "export function add(a, b) { return a + b; }",
    dataClass: "public",
    promptTemplateVersion: "multi-review-v1"
  });

  assert.equal(result.status, "completed");
  assert.equal(result.taskId, "shared-review-001");
  assert.equal(result.results.length, 2);
  assert.equal(result.results[0].provider, "brightdesk-local-qwen");
  assert.equal(result.results[0].output, "Qwen found one possible issue.");
  assert.equal(result.results[1].provider, "gemini");
  assert.equal(result.results[1].output, "Gemini independently agrees and suggests a test.");
  assert.equal(requests.length, 2);
  assert.equal(requests[0].url, "http://127.0.0.1:8080/v1/chat/completions");
  assert.equal(requests[1].url, "https://generativelanguage.googleapis.com/v1beta/interactions");
  assert.equal(requests[1].body.store, false);
});

test("shared coordinator blocks non-public collaboration context before dispatch", async () => {
  let requests = 0;
  const localQwen = createLocalQwenProvider({
    enabled: true,
    fetchImpl: async () => { requests += 1; return {}; }
  });
  const gemini = createGeminiProvider({
    enabled: true,
    freeTierConfirmed: true,
    apiKey: "test-only-key",
    fetchImpl: async () => { requests += 1; return {}; }
  });
  const coordinator = createModelCoordinator({
    providers: [localQwen, gemini],
    policy: {
      enabledProviders: [localQwen.id, gemini.id],
      allowedDataClasses: ["public"],
      zeroSpend: true
    }
  });

  const result = await coordinator.collaborate({
    task: "Review private repository source",
    input: "not sent",
    dataClass: "private"
  });
  assert.equal(result.status, "blocked-by-policy");
  assert.equal(requests, 0);
});
