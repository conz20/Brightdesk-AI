import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createProviderStateStore } from "../src/collaboration/provider-state-store.mjs";

test("state store loads an empty versioned state when no file exists", async () => {
  const directory = await mkdtemp(join(tmpdir(), "brightdesk-state-"));
  try {
    const store = createProviderStateStore({ filePath: join(directory, "state.json") });
    assert.deepEqual(await store.load(), { version: 1, providers: {} });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("state store persists provider cooldowns without credentials", async () => {
  const directory = await mkdtemp(join(tmpdir(), "brightdesk-state-"));
  try {
    const filePath = join(directory, "state.json");
    const store = createProviderStateStore({ filePath });
    const providers = { gemini: { status: "rate-limited", failures: 2, retryAt: 123456, lastError: "429" } };
    await store.save(providers);
    assert.deepEqual(await store.load(), { version: 1, providers });
    const raw = await readFile(filePath, "utf8");
    assert.doesNotMatch(raw, /apiKey|token|secret|credential/i);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("state store rejects unknown fields that could contain credentials", async () => {
  const directory = await mkdtemp(join(tmpdir(), "brightdesk-state-"));
  try {
    const store = createProviderStateStore({ filePath: join(directory, "state.json") });
    await assert.rejects(store.save({ gemini: { status: "available", failures: 0, retryAt: null, lastError: null, apiKey: "secret" } }), /unsupported fields/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("state store rejects malformed or unknown provider state", async () => {
  const directory = await mkdtemp(join(tmpdir(), "brightdesk-state-"));
  try {
    const store = createProviderStateStore({ filePath: join(directory, "state.json") });
    await assert.rejects(store.save({ imaginary: { status: "available", failures: 0, retryAt: null, lastError: null } }), /Unknown provider/);
    await assert.rejects(store.save({ gemini: { status: "mystery", failures: 0, retryAt: null, lastError: null } }), /Invalid provider status/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("state store reports corrupt JSON rather than silently resetting provider state", async () => {
  const directory = await mkdtemp(join(tmpdir(), "brightdesk-state-"));
  try {
    const filePath = join(directory, "state.json");
    const store = createProviderStateStore({ filePath });
    await writeFile(filePath, "{broken", "utf8");
    await assert.rejects(store.load(), /invalid JSON/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
