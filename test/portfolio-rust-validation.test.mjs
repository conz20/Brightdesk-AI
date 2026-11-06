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

test("the Workspace portfolio matrix uses the revision with the repaired quality-workflow test", () => {
  assert.ok(workflow.includes(
    "          - project: Brightdesk-Workspace\\n            ref: 4a5ddde326210235bd39f4e84deb32e01e8433bd"
  ));
  assert.equal(workflow.includes("14358f343758defea5629d6691ef58c2f79aa169"), false);
});

test("the portfolio validates the full test suite for every repository with its native engine required", () => {
  const section = workflow.split("name: Run the complete application test suite with native engine required")[1] ?? "";
  const step = section.split("\\n      - name:")[0];
  assert.ok(step, "a full application test step exists");
  assert.match(step, /if: steps\\.portfolio_access\\.outputs\\.ready == 'true'/);
  assert.match(step, /working-directory: source/);
  assert.match(step, /BRIGHTDESK_REQUIRE_NATIVE_ENGINE: "1"/);
  assert.match(step, /run: npm test/);
  assert.doesNotMatch(step, /matrix\\.project == 'Brightdesk-suite'/);
});
