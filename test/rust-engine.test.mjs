import test from "node:test";
import assert from "node:assert/strict";
import { isRustEngineBuilt, runRustEngine } from "../scripts/rust-engine.mjs";

test("Rust bridge reports a missing native build explicitly", async () => {
  if (!(await isRustEngineBuilt())) {
    await assert.rejects(runRustEngine({ op: "health" }), error => error.code === "RUST_ENGINE_NOT_BUILT");
  }
});

test("Rust bridge rejects invalid requests before spawning a process", async () => {
  await assert.rejects(runRustEngine(null), TypeError);
  await assert.rejects(runRustEngine({}), TypeError);
});
