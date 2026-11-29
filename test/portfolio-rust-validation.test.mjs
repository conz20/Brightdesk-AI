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

test("AI native Rust Node-API workflow uses GitHub-hosted Ubuntu and pinned toolchains", () => {
  assert.match(nativeWorkflow, /runs-on: ubuntu-latest/);
  assert.doesNotMatch(nativeWorkflow, /macos-latest|self-hosted/);
  assert.doesNotMatch(nativeWorkflow, /self-hosted/);
  assert.match(nativeWorkflow, /node-version: "24\\.22\\.2"/);
  assert.match(nativeWorkflow, /toolchain: 1\\.99\\.1/);
});

test("portfolio Rust workflow uses GitHub-hosted Ubuntu and current repository-owner identity", () => {
  assert.match(workflow, /runs-on: ubuntu-latest/);
  assert.doesNotMatch(workflow, /macos-latest|self-hosted/);
  assert.doesNotMatch(workflow, /self-hosted/);
  assert.match(workflow, /github\\.actor == github\\.repository_owner/);
  assert.match(workflow, /SOURCE_REPOSITORY: conz20\\/\\$\\{\\{ matrix\\.project \\}\\}/);
  assert.match(workflow, /repository: conz20\\/\\$\\{\\{ matrix\\.project \\}\\}/);
});

test("portfolio Rust matrix pins the current six integration PR heads and five current main revisions", () => {
  const expected = {
    "Brightdesk-Pages": "35c404f7c821920c3af2bbbbf5430e07290f3440",
    "Brightdesk-Sheets": "05a2ba57ec3270cc28c2d80793311bd6a0427cf2",
    "Brightdesk-Decks": "5f4e4299f0cbf88c675afffbead61ff5683ce462",
    "Brightdesk-Notes": "ed7f09674a7ec3a61382be740b11ac46e050fe9e",
    "Brightdesk-Database": "0b107f0e890d3f80f20bc6ac118a77351082e295",
    "Brightdesk-Forms": "9b4ad89f3fdeac272d2b99b2972779be8fb8e937",
    "Brightdesk-Lists": "e51ee9135c870ab0b4707fe8aa0fbe353517fff4",
    "Brightdesk-Planner": "4abd039b0a3535e09f7a9a3d1538537b459b46b3",
    "Brightdesk-To-Do": "8da2f34b0d4636e65a473dd61e4942a55929ac78",
    "Brightdesk-Workspace": "1960f9cf21fc7cdee7fa8dd3f3f973ced420cee3",
    "Brightdesk-suite": "dc37537be6b70981d53bbafee6fc38b93503d61f"
  };
  assert.equal(Object.keys(expected).length, 11);
  for (const [project, ref] of Object.entries(expected)) {
    assert.match(workflow, new RegExp(`- project: ${project}\\s+ref: ${ref}`));
  }
});

test("portfolio Rust workflow selects test paths present in each product generation", () => {
  assert.ok(workflow.includes("name: Run Rust engine tests for the original six products"));
  assert.ok(workflow.includes("run: node --test tests/rust-engine.test.js"));
  assert.ok(workflow.includes("name: Run Rust engine and embedding bridge tests for the newer four products"));
  assert.ok(workflow.includes("run: node --test tests/rust-engine.test.mjs tests/embedding-bridge.test.js"));
  assert.ok(workflow.includes("name: Run the complete Brightdesk Suite tests with native engine required"));
});
