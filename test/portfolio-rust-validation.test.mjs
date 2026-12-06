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
  assert.doesNotMatch(nativeWorkflow, /24\.22\.2|1\.99\.1/);
  assert.doesNotMatch(auditWorkflow, /24\.22\.3/);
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

test("portfolio Rust matrix pins all eleven immutable source revisions and verifies their declared toolchains", () => {
  const expected = {
    "Brightdesk-Pages": { ref: "239c74bc38f06437c35fe005a67aa013fa634450", node: "24.22.2", rust: "1.99.1" },
    "Brightdesk-Sheets": { ref: "b86d7d12773898211b32fc2a65f140d10e1ef1d5", node: "24.22.2", rust: "1.99.1" },
    "Brightdesk-Decks": { ref: "b7657e46474a53953455621fac3c55a65e27bb00", node: "24.22.2", rust: "1.99.1" },
    "Brightdesk-Notes": { ref: "1888fca122e79375f78a152eff2eb7e9241d5bd6", node: "24.22.2", rust: "1.99.1" },
    "Brightdesk-Database": { ref: "f2fecaee0961ce768f14dd7736a7414631787881", node: "24.22.2", rust: "1.99.1" },
    "Brightdesk-Forms": { ref: "f03eae07fa1b2d52efa3b9e2c30bb815d062212a", node: "24.22.2", rust: "1.99.1" },
    "Brightdesk-Lists": { ref: "55c98baab3369b2bf8e926c15f391015750063b3", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Planner": { ref: "e3c4b0cfc70c7e28c8fceb915204e1d5e012bfcc", node: "24.22.2", rust: "1.99.1" },
    "Brightdesk-To-Do": { ref: "eee7e7dbd27a02cf39a2f625ba1cf96d37d9c643", node: "24.22.2", rust: "1.99.1" },
    "Brightdesk-Workspace": { ref: "20bd7f0b5cab5b7d8dd638e9dfa46d9d61bb6dd4", node: "24.22.2", rust: "1.99.1" },
    "Brightdesk-suite": { ref: "42c3b2438131fcb2248bcc04f051977809dee557", node: "26.14.0", rust: "1.100.1" }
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

test("portfolio matrix runs on a relevant PR opening, not on every subsequent PR update", () => {
  assert.match(workflow, /pull_request:\s+types: \[opened\]\s+branches: \[main\]\s+paths:\s+- "\.github\/workflows\/portfolio-rust-validation\.yml"\s+- "test\/portfolio-rust-validation\.test\.mjs"/);
  assert.match(workflow, /workflow_dispatch:/);
});
