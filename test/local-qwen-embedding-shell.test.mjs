import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const scriptPath = path.join(process.cwd(), "scripts", "start-local-qwen-embedding.sh");

test("local Qwen embedding bootstrap script has valid Bash syntax", () => {
  execFileSync("bash", ["-n", scriptPath], { stdio: "pipe" });
});

test("embedding bootstrap pins the model and forces safe CPU-only loopback serving", () => {
  const source = readFileSync(scriptPath, "utf8");
  assert.match(source, /MODEL_SHA256="06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439"/);
  assert.match(source, /MODEL_NAME="Qwen3-Embedding-0\.6B-Q8_0\.gguf"/);
  assert.match(source, /--embedding/);
  assert.match(source, /--pooling last/);
  assert.match(source, /--n-gpu-layers 0/);
  assert.match(source, /--host 127\.0\.0\.1/);
  assert.match(source, /PORT="8081"/);
  assert.match(source, /--port "\$PORT"/);
  assert.match(source, /kill "\$old_pid"/);
  assert.match(source, /kill -0 "\$SERVER_PID"/);
});

test("live embedding smoke workflow ranks real provider vectors through Rust", () => {
  const workflow = readFileSync(
    path.join(process.cwd(), ".github", "workflows", "qwen-embedding-smoke.yml"),
    "utf8"
  );
  assert.match(workflow, /const ranking = await bridge\.rank\(/);
  assert.match(workflow, /assert\.equal\(ranking\.length, 2\)/);
  assert.match(workflow, /ranking\.every\(item => Number\.isInteger\(item\.index\) && Number\.isFinite\(item\.score\)\)/);
  assert.match(workflow, /ranking\[0\]\.score >= ranking\[1\]\.score/);
});
