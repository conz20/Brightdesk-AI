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
  const lines = workflow.split(/\r?\n/);
  const workspaceIndex = lines.findIndex(line => line.trim() === "- project: Brightdesk-Workspace");
  assert.ok(workspaceIndex >= 0, "Workspace has a portfolio matrix entry");
  assert.equal(
    lines[workspaceIndex + 1]?.trim(),
    "ref: 4a5ddde326210235bd39f4e84deb32e01e8433bd"
  );
  assert.equal(workflow.includes("14358f343758defea5629d6691ef58c2f79aa169"), false);
});

test("the portfolio validates the full test suite for every repository with its native engine required", () => {
  const lines = workflow.split(/\r?\n/);
  const stepIndex = lines.findIndex(line => line.trim() === "- name: Run the complete application test suite with native engine required");
  assert.ok(stepIndex >= 0, "a full application test step exists");
  const tail = lines.slice(stepIndex + 1);
  const nextStep = tail.findIndex(line => line.startsWith("      - name:"));
  const step = tail.slice(0, nextStep < 0 ? tail.length : nextStep).join("\n");
  assert.match(step, /if: steps\.portfolio_access\.outputs\.ready == 'true'/);
  assert.match(step, /working-directory: source/);
  assert.match(step, /BRIGHTDESK_REQUIRE_NATIVE_ENGINE: "1"/);
  assert.match(step, /run: npm test/);
  assert.doesNotMatch(step, /matrix\.project == 'Brightdesk-suite'/);
});

test("the Pages portfolio matrix validates its current Pages product revision, not stale Suite scaffolding", () => {
  const lines = workflow.split(/\r?\n/);
  const pagesIndex = lines.findIndex(line => line.trim() === "- project: Brightdesk-Pages");
  assert.ok(pagesIndex >= 0, "Pages has a portfolio matrix entry");
  assert.equal(
    lines[pagesIndex + 1]?.trim(),
    "ref: faef4314ffcbc271ae8d6528238047c2a1596360"
  );
  assert.equal(workflow.includes("75278f573c14baa78e1d38c9071eea7ca88705ec"), false);
});

test("the Sheets portfolio matrix validates the tested source-inspection race fix", () => {
  const lines = workflow.split(/\r?\n/);
  const sheetsIndex = lines.findIndex(line => line.trim() === "- project: Brightdesk-Sheets");
  assert.ok(sheetsIndex >= 0, "Sheets has a portfolio matrix entry");
  assert.equal(
    lines[sheetsIndex + 1]?.trim(),
    "ref: 926b9cc02b1deb8085e0a9f998cbe6a56c6b8375"
  );
  assert.equal(workflow.includes("cb9dee135934c41df879f772154733a4f2974405"), false);
});
