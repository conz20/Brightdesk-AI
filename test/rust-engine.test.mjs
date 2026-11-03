import test from "node:test";
import assert from "node:assert/strict";
import { isRustEngineBuilt, runRustEngine } from "../scripts/rust-engine.mjs";

test("Rust bridge reports a missing native build explicitly", async () => {
  if (!(await isRustEngineBuilt())) {
    await assert.rejects(runRustEngine({ op: "health" }), error => error.code === "RUST_ENGINE_NOT_BUILT");
  }
});

test("Rust bridge calls the compiled engine when available", async () => {
  if (await isRustEngineBuilt()) {
    const response = await runRustEngine({ op: "health" });
    assert.equal(response.ok, true);
    assert.equal(response.result.status, "ready");
  }
});

test("Rust bridge rejects invalid requests before spawning a process", async () => {
  await assert.rejects(runRustEngine(null), TypeError);
  await assert.rejects(runRustEngine({}), TypeError);
});
