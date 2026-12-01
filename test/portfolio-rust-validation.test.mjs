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
const auditWorkflow = readFileSync(
  new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url),
  "utf8"
);
const packageManifest = JSON.parse(readFileSync(
  new URL("../package.json", import.meta.url),
  "utf8"
));
const rustToolchain = readFileSync(
  new URL("../rust-toolchain.toml", import.meta.url),
  "utf8"
);
const readinessStep = workflow
  .split("id: portfolio_access")[1]
  ?.split("\n      - name: Report repository awaiting its application scaffold")[0] ?? "";
const toolchainPreflight = workflow
  .split("name: Verify source toolchain declarations match approved pins")[1]
  ?.split("\n      - name: Install pinned Rust toolchain")[0] ?? "";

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
  assert.match(nativeWorkflow, /node-version: "26\.14\.0"/);
  assert.match(nativeWorkflow, /toolchain: 1\.100\.1/);
  assert.match(auditWorkflow, /node-version: "26\.14\.0"/);
  assert.doesNotMatch(nativeWorkflow, /24\.22\.[23]|1\.99\.1/);
  assert.doesNotMatch(auditWorkflow, /24\.22\.[23]/);
});

test("portfolio matrix rejects source-declared toolchain mismatches before compilation", () => {
  assert.ok(workflow.includes("RUSTUP_TOOLCHAIN: ${{ matrix.rust_version }}"));
  assert.match(toolchainPreflight, /declared_node/);
  assert.match(toolchainPreflight, /APPROVED_NODE_VERSION/);
  assert.match(toolchainPreflight, /declared_rust/);
  assert.match(toolchainPreflight, /APPROVED_RUST_VERSION/);
  assert.match(toolchainPreflight, /rust-toolchain\.toml/);
  assert.match(toolchainPreflight, /Update the source revision or request owner review/);
  assert.doesNotMatch(workflow, /BRIGHTDESK_ECOSYSTEM_READ is not configured in Brightdesk-AI secrets/);
});

test("portfolio Rust workflow uses GitHub-hosted Ubuntu and current repository-owner identity", () => {
  assert.match(workflow, /runs-on: ubuntu-latest/);
  assert.doesNotMatch(workflow, /macos-latest|self-hosted/);
  assert.doesNotMatch(workflow, /self-hosted/);
  assert.match(workflow, /github\.actor == github\.repository_owner/);
  assert.ok(workflow.includes("SOURCE_REPOSITORY: conz20/${{ matrix.project }}"));
  assert.ok(workflow.includes("repository: conz20/${{ matrix.project }}"));
});

test("Brightdesk-AI uses the current approved Node.js and Rust toolchains", () => {
  assert.equal(packageManifest.engines.node, "26.14.0");
  assert.match(rustToolchain, /channel\s*=\s*"?1\.100\.1"?/);
});

test("portfolio Rust matrix pins all eleven immutable revisions to the approved toolchains", () => {
  const expected = {
    "Brightdesk-Pages": { ref: "fb9a824fe8d096f9cc3f6ff854ce7cf1a135bf48", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Sheets": { ref: "72f308bdedfc1132b5859bd8bcdca33648f6db5f", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Decks": { ref: "a387d8156d8c4b116564cc44f79cc11e0c3b3f28", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Notes": { ref: "b6cba59ff3a2a64147de6f1e4e685a33c2dd2586", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Database": { ref: "1c7abfbc389dffb29903482132a9db7a1bfa906d", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Forms": { ref: "7893d25602c1f15dd3ed262a885f34d34c97661f", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Lists": { ref: "1b2462178396ca75edd94075ddeb683d2f016642", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Planner": { ref: "21940f7ecfc6af3a2d38d95011f716708de96883", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-To-Do": { ref: "0db6d397269566e8d625322ac369315133f1db1a", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Workspace": { ref: "9c4961f11cb1dd99b8c7ad15e4f12d64f4ac18a4", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-suite": { ref: "2d8a369ba02b636bd33ed63bb5e214a3f8fb99e8", node: "26.14.0", rust: "1.100.1" }
  };
  assert.equal(Object.keys(expected).length, 11);
  assert.ok(workflow.includes('node-version: "${{ matrix.node_version }}"'));
  assert.ok(workflow.includes("toolchain: ${{ matrix.rust_version }}"));
  for (const [project, versions] of Object.entries(expected)) {
    const pattern = new RegExp(
      "- project: " + project + "\\s+ref: " + versions.ref +
      "\\s+node_version: \"" + versions.node + "\"\\s+rust_version: \"" + versions.rust + "\""
    );
    assert.match(workflow, pattern);
  }
});

test("portfolio Rust workflow selects test paths present in each product generation", () => {
  assert.ok(workflow.includes("name: Run Rust engine tests for the original six products"));
  assert.ok(workflow.includes("run: node --test tests/rust-engine.test.js"));
  assert.ok(workflow.includes("name: Run Rust engine and embedding bridge tests for the newer four products"));
  assert.ok(workflow.includes("run: node --test tests/rust-engine.test.mjs tests/embedding-bridge.test.js"));
  assert.ok(workflow.includes("name: Run the complete Brightdesk Suite tests with native engine required"));
});

test("required validation workflows keep each run queued independently", () => {
  const workflows = [
    {
      name: "ecosystem audit",
      source: auditWorkflow,
      group: /group:\s*brightdesk-ecosystem-audit-\$\{\{\s*github\.run_id\s*\}\}/
    },
    {
      name: "portfolio Rust matrix",
      source: workflow,
      group: /group:\s*brightdesk-portfolio-rust-validation-\$\{\{\s*github\.run_id\s*\}\}/
    },
    {
      name: "native Rust Node-API",
      source: nativeWorkflow,
      group: /group:\s*brightdesk-ai-rust-native-\$\{\{\s*github\.run_id\s*\}\}/
    }
  ];

  for (const item of workflows) {
    assert.match(item.source, item.group, item.name + " must use a unique workflow-run concurrency key");
    assert.match(item.source, /cancel-in-progress:\s*false/, item.name + " must not cancel prior queued or running evidence");
  }
});
