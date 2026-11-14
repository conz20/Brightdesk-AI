import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(
  new URL("../.github/workflows/portfolio-rust-validation.yml", import.meta.url),
  "utf8"
);
const preflightStep = workflow
  .split("name: Confirm the read-only portfolio credential is configured")[1]
  ?.split("\n  validate:")[0] ?? "";
const checkoutStep = workflow
  .split("id: portfolio_checkout")[1]
  ?.split("\n      - id: portfolio_access")[0] ?? "";
const readinessStep = workflow
  .split("id: portfolio_access")[1]
  ?.split("\n      - name: Report repository awaiting its application scaffold")[0] ?? "";

test("preflight verifies the read-only credential is configured without fanning out REST API requests", () => {
  assert.match(preflightStep, /PORTFOLIO_TOKEN/);
  assert.match(preflightStep, /BRIGHTDESK_ECOSYSTEM_READ/);
  assert.doesNotMatch(preflightStep, /api\.github\.com|curl|for target in/);
});

test("each matrix job checks out its exact repository and pinned ref with the read-only token before inspection", () => {
  assert.ok(
    workflow.indexOf("id: portfolio_checkout") < workflow.indexOf("id: portfolio_access"),
    "source checkout must happen before the local readiness check"
  );
  assert.match(checkoutStep, /repository: conz20\/\$\{\{ matrix\.project \}\}/);
  assert.equal(
    (workflow.match(/name: Check out \\$\\{\\{ matrix\\.project \\}\\} at its Rust integration revision/g) ?? []).length,
    1,
    "each matrix job must check out its source exactly once"
  );
  assert.match(checkoutStep, /ref: \$\{\{ matrix\.ref \}\}/);
  assert.match(checkoutStep, /token: \$\{\{ secrets\.BRIGHTDESK_ECOSYSTEM_READ \}\}/);
  assert.match(checkoutStep, /path: source/);
  assert.match(checkoutStep, /persist-credentials: false/);
});

test("repository readiness is determined from checked-out manifests without GitHub REST calls", () => {
  assert.match(readinessStep, /if \[\[ ! -f source\/package\.json \]\]; then/);
  assert.match(readinessStep, /echo "ready=false"/);
  assert.match(readinessStep, /if \[\[ ! -f source\/rust\/Cargo\.toml \]\]; then/);
  assert.match(readinessStep, /echo "ready=true"/);
  assert.doesNotMatch(readinessStep, /curl|api\.github\.com|Authorization: Bearer/);
});

test("only repositories with a checked-out application and Rust manifest proceed to native verification", () => {
  assert.match(readinessStep, /source\/package\.json/);
  assert.match(readinessStep, /source\/rust\/Cargo\.toml/);
  assert.match(workflow, /if: steps\.portfolio_access\.outputs\.ready == 'true'/);
  assert.doesNotMatch(workflow, /package_status|rust_status|repo_status/);
});
