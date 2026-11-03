import test from "node:test";
import assert from "node:assert/strict";
import { buildManualHandoff, MANUAL_HANDOFF_PROVIDER_IDS } from "../src/collaboration/manual-handoff.mjs";

test("manual handoff is available for free web-session collaborators", () => {
  assert.deepEqual(MANUAL_HANDOFF_PROVIDER_IDS, ["chatgpt", "claude", "deepseek", "microsoft-copilot"]);
});

test("handoff excludes source context unless sharing is explicitly approved", () => {
  const packet = buildManualHandoff({ providerId: "claude", task: "Review the proposed architecture", context: "Private source code" });
  assert.match(packet, /Architecture reasoning/);
  assert.doesNotMatch(packet, /Private source code/);
  assert.match(packet, /No source files/);
});

test("handoff includes context only after explicit opt-in", () => {
  const packet = buildManualHandoff({
    providerId: "deepseek",
    task: "Review this isolated function",
    context: "export function add(a, b) { return a + b; }",
    includeContext: true
  });
  assert.match(packet, /Explicitly approved context/);
  assert.match(packet, /export function add/);
});

test("handoff rejects obvious API keys and private keys in approved context", () => {
  assert.throws(() => buildManualHandoff({
    providerId: "claude", task: "Review", context: "ghp_123456789012345678901234567890", includeContext: true
  }), /credential/);
  assert.throws(() => buildManualHandoff({
    providerId: "claude", task: "Review", context: "-----BEGIN PRIVATE KEY-----", includeContext: true
  }), /credential/);
});

test("handoff rejects unknown providers and invalid task input", () => {
  assert.throws(() => buildManualHandoff({ providerId: "gemini", task: "Review" }), /does not support manual/);
  assert.throws(() => buildManualHandoff({ providerId: "claude", task: " " }), /non-empty string/);
});
