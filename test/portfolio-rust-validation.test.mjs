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

test("portfolio validation isolates concurrent PR runs without cancelling matrix jobs", () => {
  assert.match(
    workflow,
    /group:\s*brightdesk-portfolio-rust-validation-\$\{\{\s*github\.event\.pull_request\.number\s*\|\|\s*github\.ref\s*\}\}/,
    "a newer PR must not replace a different PR's portfolio run"
  );
  assert.match(workflow, /cancel-in-progress:\s*false/);
});
