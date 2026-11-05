import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readmeWorkflow = readFileSync(
  new URL("../.github/workflows/readme-freshness.yml", import.meta.url),
  "utf8"
);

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


test("Workspace Rust validation is pinned to an immutable revision", () => {
  const workspaceEntry = workflow
    .split("- project: Brightdesk-Workspace")[1]
    ?.split("- project: Brightdesk-suite")[0] ?? "";
  assert.match(
    workspaceEntry,
    /^\s*ref:\s*[0-9a-f]{40}\s*$/m,
    "Workspace validation must use an exact immutable source revision"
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

const rustEngineWorkflow = readFileSync(
  new URL("../.github/workflows/rust-engine.yml", import.meta.url),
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



test("Rust Node-API validation preserves queued runs rather than cancelling same-branch work", () => {
  assert.match(
    rustEngineWorkflow,
    /group:\s*brightdesk-ai-rust-native-\$\{\{\s*github\.run_id\s*\}\}/,
    "each native validation run must have its own concurrency group"
  );
  assert.match(rustEngineWorkflow, /cancel-in-progress:\s*false/);
});
test("Database source-alignment changes get a separate full product test run", () => {
  assert.match(
    workflow,
    /project: Brightdesk-Database[\s\S]*?source_alignment_ref: 46d0feeb9e7110c2025857b6a2d145eeed06d40a/,
    "the focused Database source PR must be pinned separately from its design PR"
  );
  assert.match(workflow, /Check out the Database source-parity revision/);
  assert.match(workflow, /Install Database source-parity dependencies/);
  assert.match(workflow, /Run the Database source-parity test suite/);
});


test("Forms source-alignment changes get a separate full product test run", () => {
  assert.match(
    workflow,
    /project: Brightdesk-Forms[\s\S]*?source_alignment_ref: 0960d0ceee9e00bc7f0f78a053289c3d4d3699ce/,
    "the focused Forms source PR must be pinned separately from its design PR"
  );
  assert.match(workflow, /Check out the Forms source-parity revision/);
  assert.match(workflow, /Install Forms source-parity dependencies/);
  assert.match(workflow, /Run the Forms source-parity test suite/);
});

test("Forms source-parity checkout uses live GitHub expressions for the immutable ref and read-only token", () => {
  const formsCheckout = workflow
    .split("- name: Check out the Forms source-parity revision")[1]
    ?.split("\n      - name: Install Forms source-parity dependencies")[0] ?? "";
  assert.match(
    formsCheckout,
    /ref: \$\{\{\s*matrix\.source_alignment_ref\s*\}\}/,
    "Forms must check out the exact immutable source-alignment revision"
  );
  assert.match(
    formsCheckout,
    /token: \$\{\{\s*secrets\.BRIGHTDESK_ECOSYSTEM_READ\s*\}\}/,
    "Forms checkout must use the scoped read-only portfolio token"
  );
  assert.doesNotMatch(formsCheckout, /\\\$\{\{/,
    "GitHub expression prefixes must not be escaped"
  );
});


test("Decks source-alignment changes get a separate full product test run", () => {
  const decksEntry = workflow
    .split("- project: Brightdesk-Decks")[1]
    ?.split("\n          - project:")[0] ?? "";
  assert.match(
    decksEntry,
    /source_alignment_ref: 69ce10e2d9ebf10d0968c0808b9f2928660af653/,
    "the pinned Decks source module must be tested at its immutable source revision"
  );
  assert.match(workflow, /Check out the Decks source-parity revision/);
  assert.match(workflow, /Install Decks source-parity dependencies/);
  assert.match(workflow, /Run the Decks source-parity test suite/);
});

test("Notes source-alignment changes get a separate full product test run", () => {
  const notesEntry = workflow
    .split("- project: Brightdesk-Notes")[1]
    ?.split("\n          - project:")[0] ?? "";
  assert.match(
    notesEntry,
    /source_alignment_ref: c6e279974d3bde5df7ab024fc7805b984a2cb919/,
    "the pinned Notes source module must be tested at its immutable source revision"
  );
  assert.match(workflow, /Check out the Notes source-parity revision/);
  assert.match(workflow, /Install Notes source-parity dependencies/);
  assert.match(workflow, /Run the Notes source-parity test suite/);
});


test("all source-alignment checkouts use live GitHub expressions", () => {
  for (const project of ["Database", "Forms", "Decks", "Notes"]) {
    const marker = `      - name: Check out the ${project} source-parity revision`;
    const start = workflow.indexOf(marker);
    assert.notEqual(start, -1, `${project} source-parity checkout must exist`);

    const nextStep = workflow.indexOf("\n      - name:", start + marker.length);
    const checkout = workflow.slice(
      start,
      nextStep === -1 ? workflow.length : nextStep
    );

    assert.match(
      checkout,
      /ref:\s*\$\{\{\s*matrix\.source_alignment_ref\s*\}\}/,
      `${project} checkout must resolve the pinned source-alignment ref`
    );
    assert.match(
      checkout,
      /token:\s*\$\{\{\s*secrets\.BRIGHTDESK_ECOSYSTEM_READ\s*\}\}/,
      `${project} checkout must use the read-only portfolio token`
    );
  }
});

test("README freshness uses the registered self-hosted macOS runner without hosted Bash-only features", () => {
  assert.match(
    readmeWorkflow,
    /runs-on:\s*\[\s*self-hosted,\s*macOS,\s*ARM64\s*\]/,
    "README freshness must use the existing owner-managed Mac runner"
  );
  assert.doesNotMatch(
    readmeWorkflow,
    /\b(?:mapfile|readarray)\b/,
    "the README workflow must remain compatible with macOS system Bash"
  );
  assert.match(readmeWorkflow, /permissions:\s*\n\s+contents:\s*read/);
  assert.match(readmeWorkflow, /fetch-depth:\s*0/);

  assert.match(
    readmeWorkflow,
    /uses:\s*actions\/checkout@[0-9a-f]{40}\b/,
    "checkout must be pinned to an immutable full-length commit SHA"
  );
  assert.doesNotMatch(readmeWorkflow, /uses:\s*actions\/checkout@v[0-9]/);
  assert.match(
    readmeWorkflow,
    /uses:\s*actions\/checkout@11bd71901bbe5b1630ceea73d27597364c9af683\b/
  );

});


test("portfolio validation runs on both active validator branches", () => {
  const pushSection = workflow
    .split("\n  push:\n")[1]
    ?.split("\npermissions:")[0] ?? "";
  assert.match(
    pushSection,
    /maintenance\/validate-current-rust-portfolio-2026-11-05/,
    "PR #24's validator branch must trigger the portfolio matrix on push"
  );
  assert.match(
    pushSection,
    /feature\/approved-design-contract/,
    "PR #25's validator branch must trigger the portfolio matrix on push"
  );
});

test("Rust Node-API validation runs on the active maintenance branch", () => {
  const pushSection = rustEngineWorkflow
    .split("\n  push:\n")[1]
    ?.split("\n  pull_request:")[0] ?? "";
  assert.match(
    pushSection,
    /maintenance\/validate-current-rust-portfolio-2026-11-05/,
    "Rust tests must run when the active PR24 maintenance branch receives test changes"
  );
});

test("Rust Node-API validation runs when the approved design contract changes", () => {
  const pushSection = rustEngineWorkflow
    .split("\n  push:\n")[1]
    ?.split("\n  pull_request:")[0] ?? "";
  const pullRequestSection = rustEngineWorkflow
    .split("\n  pull_request:\n")[1]
    ?.split("\n  workflow_dispatch:")[0] ?? "";
  assert.match(pushSection, /config\/\*\*/,
    "design-contract updates on push must rerun native validation");
  assert.match(pullRequestSection, /config\/\*\*/,
    "design-contract updates in pull requests must rerun native validation");
});