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
  assert.match(nativeWorkflow, /node-version: "24\.22\.2"/);
  assert.match(nativeWorkflow, /toolchain: 1\.99\.1/);
  assert.match(auditWorkflow, /node-version: "24\.22\.2"/);
  assert.doesNotMatch(nativeWorkflow, /24\\.22\\.[23]|1\\.99\\.1/);
  assert.doesNotMatch(auditWorkflow, /24\\.22\\.[23]/);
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
  assert.match(rustToolchain, /channel\s*=\s*"?1\.99\.1"?/);
});

test("portfolio Rust matrix pins all eleven immutable revisions to the approved toolchains", () => {
  const expected = {
    "Brightdesk-Pages": { ref: "35c404f7c821920c3af2bbbbf5430e07290f3440", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Sheets": { ref: "05a2ba57ec3270cc28c2d80793311bd6a0427cf2", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Decks": { ref: "5f4e4299f0cbf88c675afffbead61ff5683ce462", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Notes": { ref: "ed7f09674a7ec3a61382be740b11ac46e050fe9e", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Database": { ref: "0b107f0e890d3f80f20bc6ac118a77351082e295", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Forms": { ref: "9b4ad89f3fdeac272d2b99b2972779be8fb8e937", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Lists": { ref: "e51ee9135c870ab0b4707fe8aa0fbe353517fff4", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Planner": { ref: "df18c9b264506883239db37f659e00346eb49013", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-To-Do": { ref: "d1b12b532b40d4ebc758ba1d65da02e358941ca4", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-Workspace": { ref: "269e5e1b7acd20f35b1d78982f4efaa4275f369b", node: "26.14.0", rust: "1.100.1" },
    "Brightdesk-suite": { ref: "fb442ffafb66cb49ac97d09e73f4c07a4b9cb280", node: "26.14.0", rust: "1.100.1" }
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
