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
const auditWorkflow = readFileSync(
  new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url),
  "utf8"
);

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
    "ref: 5c985f38d08ebe033b4a84fb1f3ef392602f8bf6"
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

test("the Pages portfolio matrix targets the open Node-API integration revision containing its Rust workspace", () => {
  const lines = workflow.split(/\r?\n/);
  const pagesIndex = lines.findIndex(line => line.trim() === "- project: Brightdesk-Pages");
  assert.ok(pagesIndex >= 0, "Pages has a portfolio matrix entry");
  assert.equal(
    lines[pagesIndex + 1]?.trim(),
    "ref: 35c404f7c821920c3af2bbbbf5430e07290f3440"
  );
  assert.equal(workflow.includes("75278f573c14baa78e1d38c9071eea7ca88705ec"), false);
});

test("the Sheets portfolio matrix targets the open Node-API integration revision containing its Rust workspace", () => {
  const lines = workflow.split(/\r?\n/);
  const sheetsIndex = lines.findIndex(line => line.trim() === "- project: Brightdesk-Sheets");
  assert.ok(sheetsIndex >= 0, "Sheets has a portfolio matrix entry");
  assert.equal(
    lines[sheetsIndex + 1]?.trim(),
    "ref: 05a2ba57ec3270cc28c2d80793311bd6a0427cf2"
  );
  assert.equal(workflow.includes("cb9dee135934c41df879f772154733a4f2974405"), false);
});

test("the Lists, Planner and To Do matrix entries validate their current private-runner CI branches", () => {
  const pins = new Map();
  const lines = workflow.split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^\s*- project: (Brightdesk-(?:Lists|Planner|To-Do))$/.exec(lines[index]);
    if (match) pins.set(match[1], lines[index + 1]?.trim());
  }
  assert.deepEqual([...pins.entries()], [
    ["Brightdesk-Lists", "ref: f0bc480613782f7c120f39d3d32f934b56e1f64a"],
    ["Brightdesk-Planner", "ref: 2db5d6ae4e9bda51bf9c330ed4519429d671b767"],
    ["Brightdesk-To-Do", "ref: 846880a5eed5378328328c4225c712ec1b8df5e7"]
  ]);
});

test("the Suite portfolio matrix validates the complete 0.1.0 installer-verification branch", () => {
  const lines = workflow.split(/\r?\n/);
  const index = lines.findIndex(line => line.trim() === "- project: Brightdesk-suite");
  assert.ok(index >= 0, "Suite has a portfolio matrix entry");
  assert.equal(lines[index + 1]?.trim(), "ref: fc682328f0b6911c18f4439169f9830de8974aa2");
});

test("the private portfolio matrix builds and verifies a native macOS installer for each product repository", () => {
  const expected = new Map([
    ["Brightdesk-Pages", ["dist:desktop:mac", "verify:desktop:mac"]],
    ["Brightdesk-Sheets", ["dist:product:mac", "verify:product:mac"]],
    ["Brightdesk-Decks", ["dist:product:mac", "verify:product:mac"]],
    ["Brightdesk-Notes", ["dist:product:mac", "verify:product:mac"]],
    ["Brightdesk-Database", ["dist:product:mac", "verify:product:mac"]],
    ["Brightdesk-Forms", ["dist:product:mac", "verify:product:mac"]],
    ["Brightdesk-Lists", ["dist:app:mac", "verify:app:mac"]],
    ["Brightdesk-Planner", ["dist:app:mac", "verify:app:mac"]],
    ["Brightdesk-To-Do", ["dist:app:mac", "verify:app:mac"]],
    ["Brightdesk-Workspace", ["dist:app:mac", "verify:app:mac"]]
  ]);
  const lines = workflow.split(/\r?\n/);
  for (const [project, [build, verify]] of expected) {
    const index = lines.findIndex(line => line.trim() === "- project: " + project);
    assert.ok(index >= 0, project + " has a portfolio matrix entry");
    const block = lines.slice(index, index + 5).join("\n");
    assert.match(block, new RegExp("installer_build: " + build.replace(/:/g, "\\:")));
    assert.match(block, new RegExp("installer_verify: " + verify.replace(/:/g, "\\:")));
  }
  const suiteIndex = lines.findIndex(line => line.trim() === "- project: Brightdesk-suite");
  assert.ok(suiteIndex >= 0, "Suite has its own portfolio matrix entry");
  assert.doesNotMatch(lines.slice(suiteIndex, suiteIndex + 5).join("\n"), /installer_build:/);
});

test("portfolio matrix runs cannot replace one another in the single pending concurrency slot", () => {
  assert.match(workflow, /group: brightdesk-portfolio-rust-validation-\$\{\{ github\.run_id \}\}/);
  assert.match(workflow, /cancel-in-progress: false/);
});

test("ecosystem audit runs cannot replace one another in the single pending concurrency slot", () => {
  assert.match(auditWorkflow, /group: brightdesk-ecosystem-audit-\$\{\{ github\.run_id \}\}/);
  assert.match(auditWorkflow, /cancel-in-progress: false/);
});

test("product macOS packaging stays unsigned and uses a dedicated build timeout", () => {
  const start = workflow.indexOf("- name: Build the individual product's universal macOS installer");
  assert.ok(start >= 0, "product installer build step exists");
  const rest = workflow.slice(start);
  const next = rest.indexOf("\n      - name:", 1);
  const step = rest.slice(0, next < 0 ? rest.length : next);
  assert.match(workflow, /timeout-minutes: 90/);
  assert.match(step, /CSC_IDENTITY_AUTO_DISCOVERY: "false"/);
  assert.doesNotMatch(step, /upload-artifact|gh release|publish always/i);
});

test("product lock, licence and release preflight checks run before macOS installer packaging", () => {
  const marker = "- name: Verify product lockfile, licence notices and release configuration";
  const index = workflow.indexOf(marker);
  const build = workflow.indexOf("- name: Build the individual product's universal macOS installer");
  assert.ok(index >= 0, "product release preflight exists");
  assert.ok(build > index, "release preflight happens before installer packaging");
  const block = workflow.slice(index, build);
  assert.match(block, /npm run lock:verify/);
  assert.match(block, /npm run verify:licenses/);
  assert.match(block, /npm run release:preflight/);
});
