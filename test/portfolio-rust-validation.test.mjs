import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(
  new URL("../.github/workflows/portfolio-rust-validation.yml", import.meta.url),
  "utf8"
);
const nativeWorkflow = readFileSync(
  new URL("../.github/workflows/rust-engine.yml", import.meta.url),
  "utf8"
);
const readinessStep = workflow
  .split("id: portfolio_access")[1]
  ?.split("\n      - name: Report repository awaiting its application scaffold")[0] ?? "";

test("only repositories without an application package are deferred", () => {
  assert.match(readinessStep, /if \[\[ "\$package_status" == "404" \]\]; then/);
  assert.match(readinessStep, /if \[\[ "\$package_status" != "200" \]\]; then/);
  assert.match(readinessStep, /if \[\[ "\$rust_status" != "200" \]\]; then/);
  assert.doesNotMatch(
    readinessStep,
    /"\$package_status" == "404" \|\| "\$rust_status" == "404"/
  );
});

test("AI native Rust Node-API workflow uses GitHub-hosted macOS and pinned toolchains", () => {
  assert.match(nativeWorkflow, /runs-on: macos-latest/);
  assert.doesNotMatch(nativeWorkflow, /self-hosted/);
  assert.match(nativeWorkflow, /node-version: "24\\.22\\.2"/);
  assert.match(nativeWorkflow, /toolchain: 1\\.99\\.1/);
});

test("portfolio Rust workflow uses GitHub-hosted macOS and current repository-owner identity", () => {
  assert.match(workflow, /runs-on: macos-latest/);
  assert.doesNotMatch(workflow, /self-hosted/);
  assert.match(workflow, /github\\.actor == github\\.repository_owner/);
  assert.match(workflow, /SOURCE_REPOSITORY: conz20\\/\\$\\{\\{ matrix\\.project \\}\\}/);
  assert.match(workflow, /repository: conz20\\/\\$\\{\\{ matrix\\.project \\}\\}/);
});
