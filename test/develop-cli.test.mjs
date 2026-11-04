import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { runDevelopmentCli } from "../scripts/develop.mjs";

function localAnswer(text) {
  return {
    ok: true,
    status: 200,
    async json() { return { choices: [{ message: { content: text } }] }; }
  };
}

const proposal = JSON.stringify({
  summary: "A safe one-file correction.",
  files: [{
    path: "scripts/local-qwen-provider.mjs",
    unifiedDiff: "--- a/scripts/local-qwen-provider.mjs\n+++ b/scripts/local-qwen-provider.mjs\n@@ -1 +1 @@\n-old\n+new"
  }],
  tests: ["Add a regression test"],
  risks: []
});

test("development CLI returns a reviewable local Qwen patch proposal", async () => {
  const input = {
    id: "cli-private-task",
    title: "Harden the local provider",
    objective: "Reject unsupported model overrides.",
    context: "Private repository code; use local model only.",
    acceptanceCriteria: ["Unsupported model overrides are rejected"],
    allowedPaths: ["scripts/local-qwen-provider.mjs"],
    dataClass: "private"
  };
  const stdin = Readable.from([JSON.stringify(input)]);
  stdin.isTTY = false;
  let output = "";
  const result = await runDevelopmentCli({
    env: { BRIGHTDESK_ENABLE_LOCAL_QWEN: "1" },
    stdin,
    stdout: { write(value) { output += value; return true; } },
    fetchImpl: async () => localAnswer(proposal)
  });

  assert.equal(result.status, "review-unavailable");
  assert.equal(result.proposal.files[0].path, "scripts/local-qwen-provider.mjs");
  const parsed = JSON.parse(output);
  assert.equal(parsed.applied, false);
  assert.match(parsed.notice, /No files were changed/);
  assert.doesNotMatch(output, /GEMINI_API_KEY/);
});

test("development CLI never invokes a provider for private work when only Gemini is enabled", async () => {
  const input = {
    id: "private-no-builder",
    title: "Review private source",
    objective: "Check a private source file.",
    context: "Private code",
    acceptanceCriteria: ["No private content is sent externally"],
    allowedPaths: ["scripts/local-qwen-provider.mjs"],
    dataClass: "private"
  };
  const stdin = Readable.from([JSON.stringify(input)]);
  stdin.isTTY = false;
  let output = "";
  let requests = 0;
  const result = await runDevelopmentCli({
    env: {
      BRIGHTDESK_ENABLE_GEMINI: "1",
      BRIGHTDESK_GEMINI_FREE_TIER_CONFIRMED: "1",
      GEMINI_API_KEY: "test-key"
    },
    stdin,
    stdout: { write(value) { output += value; return true; } },
    fetchImpl: async () => { requests += 1; return localAnswer(proposal); }
  });

  assert.equal(result.status, "builder-unavailable");
  assert.equal(requests, 0);
  assert.equal(output.includes("test-key"), false);
});
