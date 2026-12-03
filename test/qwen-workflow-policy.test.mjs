import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const livePath = new URL("../.github/workflows/qwen-live-smoke.yml", import.meta.url);
const embeddingPath = new URL("../.github/workflows/qwen-embedding-smoke.yml", import.meta.url);
const embeddingBootstrapPath = new URL("../scripts/start-local-qwen-embedding.sh", import.meta.url);

async function readWorkflow(path) {
  return readFile(path, "utf8");
}

function assertManualOnly(source) {
  const triggers = source.match(/^on:\n([\s\S]*?)\n\npermissions:/m)?.[1];
  assert.equal(triggers?.trim(), "workflow_dispatch:", "Qwen smoke tests must be manually dispatched only.");
  assert.doesNotMatch(source, /^\s+push:/m);
}

function assertOwnerManagedAppleSilicon(source) {
  assert.match(source, /runs-on: \[self-hosted, macOS, ARM64\]/);
  assert.doesNotMatch(source, /runs-on: macos-latest/);
}

function assertCurrentNodePins(source) {
  assert.match(source, /actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7\.0\.1/);
  assert.match(source, /actions\/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1 # v7\.1\.0/);
  assert.match(source, /node-version: 26\.14\.0/);
  assert.match(source, /v26\.14\.0/);
}

test("local Qwen chat smoke is manual-only and uses the approved Apple Silicon runner", async () => {
  const source = await readWorkflow(livePath);
  assertManualOnly(source);
  assertOwnerManagedAppleSilicon(source);
  assertCurrentNodePins(source);
  assert.match(source, /LLAMA_SHA256="[a-f0-9]{64}"/);
  assert.match(source, /MODEL_SHA256="[a-f0-9]{64}"/);
});

test("local Qwen embedding smoke is manual-only with the current Node and Rust toolchains", async () => {
  const source = await readWorkflow(embeddingPath);
  const bootstrap = await readWorkflow(embeddingBootstrapPath);
  assertManualOnly(source);
  assertOwnerManagedAppleSilicon(source);
  assertCurrentNodePins(source);
  assert.match(source, /toolchain: 1\.100\.1/);
  assert.match(source, /run: bash scripts\/start-local-qwen-embedding[.]sh/);
  assert.match(bootstrap, /MODEL_SHA256="[a-f0-9]{64}"/);
});
