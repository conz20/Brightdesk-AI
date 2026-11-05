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

test("only repositories without an application package are deferred", () => {
  assert.match(readinessStep, /if \[\[ "\$package_status" == "404" \]\]; then/);
  assert.match(readinessStep, /if \[\[ "\$package_status" != "200" \]\]; then/);
  assert.match(readinessStep, /if \[\[ "\$rust_status" != "200" \]\]; then/);
  assert.doesNotMatch(
    readinessStep,
    /"\$package_status" == "404" \|\| "\$rust_status" == "404"/
  );
});

test("products with Rust already on main are validated against their current main revision", () => {
  const workspaceEntry = workflow
    .split("- project: Brightdesk-Workspace")[1]
    ?.split("- project: Brightdesk-suite")[0] ?? "";
  assert.match(
    workspaceEntry,
    /^\s*ref: main\s*$/m,
    "Workspace already owns Rust on main; do not pin a stale pre-workflow commit"
  );
});

test("portfolio verification uses a unique concurrency group for each workflow run", () => {
  assert.match(
    workflow,
    /group:\s*brightdesk-portfolio-rust-validation-\$\{\{\s*github\.run_id\s*\}\}/,
    "a later run must not cancel an earlier pending portfolio validation"
  );
  assert.match(workflow, /cancel-in-progress:\s*false/);
});

const auditWorkflow = readFileSync(
  new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url),
  "utf8"
);

test("ecosystem audit uses a unique run key so pending PR audits are not replaced", () => {
  assert.match(
    auditWorkflow,
    /group:\s*brightdesk-ecosystem-audit-\$\{\{\s*github\.run_id\s*\}\}/,
    "every audit workflow run must have its own concurrency group"
  );
  assert.match(auditWorkflow, /cancel-in-progress:\s*false/);
});
