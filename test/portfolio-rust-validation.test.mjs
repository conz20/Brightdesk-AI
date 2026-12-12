import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(
  new URL("../.github/workflows/portfolio-rust-validation.yml", import.meta.url),
  "utf8"
);
const readinessStep = workflow
  .split("id: portfolio_access")[1]
  ?.split("\n      - name: Report repository awaiting its application scaffold")[0] ?? "";

test("repositories with no application package are deferred", () => {
  assert.match(readinessStep, /if \[\[ "\$package_status" == "404" \]\]; then/);
  assert.match(readinessStep, /ready=false/);
  assert.match(readinessStep, /if \[\[ "\$package_status" != "200" \]\]; then/);
});

test("existing applications without a Rust workspace are reported as deferred", () => {
  assert.match(readinessStep, /if \[\[ "\$rust_status" == "404" \]\]; then/);
  assert.match(readinessStep, /no rust\/Cargo\.toml exists yet/);
  assert.match(readinessStep, /if \[\[ "\$rust_status" != "200" \]\]; then/);
});

test("unexpected repository access and manifest errors still fail closed", () => {
  assert.match(readinessStep, /repo_status.*200/s);
  assert.match(readinessStep, /package_status.*200/s);
  assert.match(readinessStep, /rust_status.*200/s);
  assert.match(readinessStep, /exit 1/);
});
