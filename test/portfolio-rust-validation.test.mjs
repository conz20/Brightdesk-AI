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
test("portfolio Rust validation runs on GitHub-hosted Linux", () => {
  assert.match(workflow, /runs-on: ubuntu-latest/);
  assert.doesNotMatch(workflow, /self-hosted/);
  assert.match(workflow, /node-version: "26\.14\.0"/);
  assert.match(workflow, /toolchain: 1\.100\.1/);
});


test("portfolio Rust validation tracks the current Brightdesk Notes toolchain proposal head", () => {
  assert.match(
    workflow,
    /project: Brightdesk-Notes\\n\\s+ref: 5714853bda4de1d7dda3c2956c71a171659116c7/
  );
});

test("portfolio Rust validation pins every product and Suite source revision", () => {
  const matrix = workflow
    .split("matrix:")[1]
    ?.split("\n    steps:")[0] ?? "";
  const projects = [...matrix.matchAll(/- project: (Brightdesk-[^\n]+)\n\s+ref: ([a-f0-9]{40})/g)]
    .map(match => ({ project: match[1].trim(), ref: match[2] }));

  assert.equal(projects.length, 11);
  assert.deepEqual(
    projects.map(item => item.project).sort(),
    [
      "Brightdesk-Database",
      "Brightdesk-Decks",
      "Brightdesk-Forms",
      "Brightdesk-Lists",
      "Brightdesk-Notes",
      "Brightdesk-Pages",
      "Brightdesk-Planner",
      "Brightdesk-Sheets",
      "Brightdesk-To-Do",
      "Brightdesk-Workspace",
      "Brightdesk-suite"
    ].sort()
  );
  assert.ok(projects.every(item => /^[a-f0-9]{40}$/.test(item.ref)));
  assert.doesNotMatch(matrix, /ref:\s*main\b/);
});
