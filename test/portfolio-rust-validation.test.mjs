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

test("private portfolio checks use the canonical authenticated GitHub owner", () => {
  assert.ok(workflow.includes("github.actor == 'conz20'"));
  assert.ok(workflow.includes("SOURCE_REPOSITORY: conz20/"));
  assert.ok(!workflow.includes("connormolloy12"));
});

test("only repositories without an application package are deferred", () => {
  assert.match(readinessStep, /if \[\[ "\$package_status" == "404" \]\]; then/);
  assert.match(readinessStep, /if \[\[ "\$package_status" != "200" \]\]; then/);
  assert.match(readinessStep, /if \[\[ "\$rust_status" != "200" \]\]; then/);
  assert.doesNotMatch(
    readinessStep,
    /"\$package_status" == "404" \|\| "\$rust_status" == "404"/
  );
});


test("portfolio matrix pins the exact reviewed PR #35 product and Suite revisions", () => {
  const expected = {
    "Brightdesk-Pages": "35c404f7c821920c3af2bbbbf5430e07290f3440",
    "Brightdesk-Sheets": "05a2ba57ec3270cc28c2d80793311bd6a0427cf2",
    "Brightdesk-Decks": "5f4e4299f0cbf88c675afffbead61ff5683ce462",
    "Brightdesk-Notes": "ed7f09674a7ec3a61382be740b11ac46e050fe9e",
    "Brightdesk-Database": "0b107f0e890d3f80f20bc6ac118a77351082e295",
    "Brightdesk-Forms": "9b4ad89f3fdeac272d2b99b2972779be8fb8e937",
    "Brightdesk-Lists": "a8d79ebf8597e739681b5c399104496971ac0931",
    "Brightdesk-Planner": "9ef61a545beebed1843ebdef7447d9f9694039a6",
    "Brightdesk-To-Do": "c1e7f516db6e55aebadebd4a45ef6bb0eb763dd9",
    "Brightdesk-Workspace": "4a5ddde326210235bd39f4e84deb32e01e8433bd",
    "Brightdesk-suite": "720a6df12ac5ab626ae34fe122f4c7ab1304aa9a"
  };

  assert.equal(Object.keys(expected).length, 11);
  for (const [project, ref] of Object.entries(expected)) {
    assert.match(workflow, new RegExp(`- project: ${project}\\s+ref: ${ref}`));
  }
});

test("portfolio Rust verification runs when the live Qwen ranking branch updates its workflow", () => {
  const lines = workflow.split(/\r?\n/);
  const pushIndex = lines.indexOf("  push:");
  const pushSection = lines.slice(pushIndex, pushIndex + 4).join("\n");
  assert.ok(pushIndex >= 0);
  assert.ok(pushSection.includes("feature/qwen-live-rust-ranking"));
});

test("portfolio Rust verification concurrency is isolated by branch", () => {
  assert.ok(workflow.includes("group: brightdesk-portfolio-rust-validation-${{ github.ref }}"));
});

test("portfolio verification runs the Rust test files present in each product generation", () => {
  assert.ok(workflow.includes("name: Run Rust engine tests for the original six products"));
  assert.ok(workflow.includes("contains(fromJSON('[\"Brightdesk-Pages\",\"Brightdesk-Sheets\",\"Brightdesk-Decks\",\"Brightdesk-Notes\",\"Brightdesk-Database\",\"Brightdesk-Forms\"]'), matrix.project)"));
  assert.ok(workflow.includes("run: node --test tests/rust-engine.test.js"));
  assert.ok(workflow.includes("name: Run Rust engine and embedding bridge tests for the newer four products"));
  assert.ok(workflow.includes("contains(fromJSON('[\"Brightdesk-Lists\",\"Brightdesk-Planner\",\"Brightdesk-To-Do\",\"Brightdesk-Workspace\"]'), matrix.project)"));
  assert.ok(workflow.includes("run: node --test tests/rust-engine.test.mjs tests/embedding-bridge.test.js"));
});

test("the Voice Rust workspace is validated on the existing private portfolio runner", () => {
  const sharedRustJob = workflow.split("\n  validate-shared-rust:\n")[1] ?? "";
  assert.ok(sharedRustJob.length > 0, "missing shared Rust validation job");
  assert.ok(sharedRustJob.includes("Brightdesk-Voice"));
  assert.ok(sharedRustJob.includes("0cd04f1c8a0b56943c58803754215e907cd479e8"));
  assert.ok(sharedRustJob.includes("runs-on: [self-hosted, macOS, ARM64]"));
  assert.ok(sharedRustJob.includes("working-directory: source\n        run: bash scripts/check-workflow-policy.sh"));
  assert.ok(sharedRustJob.includes("toolchain: 1.99.1"));
  assert.ok(sharedRustJob.includes("cargo fmt --manifest-path source/Cargo.toml --all -- --check"));
  assert.ok(sharedRustJob.includes("cargo test --manifest-path source/Cargo.toml --workspace --all-features --locked"));
  assert.ok(sharedRustJob.includes("cargo clippy --manifest-path source/Cargo.toml --workspace --all-targets --all-features --locked -- -D warnings"));
});

test("the Voice Rust workspace is validated from the exact private PR #11 snapshot", () => {
  const sharedRustJob = workflow.split("\n  validate-shared-rust:\n")[1] ?? "";
  assert.ok(sharedRustJob.length > 0, "missing shared Rust validation job");
  assert.ok(sharedRustJob.includes("Brightdesk-Voice"));
  assert.ok(sharedRustJob.includes("0cd04f1c8a0b56943c58803754215e907cd479e8"));
  assert.ok(sharedRustJob.includes("runs-on: [self-hosted, macOS, ARM64]"));
  assert.ok(sharedRustJob.includes("VOICE_SOURCE: vendor/brightdesk-voice-validation"));
  assert.ok(sharedRustJob.includes("SOURCE-REVISION.txt"));
  assert.ok(sharedRustJob.includes("SOURCE_REF: ${{ matrix.ref }}"));
  assert.ok(sharedRustJob.includes('grep -Fxq "commit=$SOURCE_REF" "$VOICE_SOURCE/SOURCE-REVISION.txt"'));
  assert.ok(sharedRustJob.includes("toolchain: 1.99.1"));
  assert.ok(sharedRustJob.includes("working-directory: source\n        run: bash scripts/check-workflow-policy.sh"));
  assert.ok(sharedRustJob.includes("cargo fmt --manifest-path source/Cargo.toml --all -- --check"));
  assert.ok(sharedRustJob.includes("cargo test --manifest-path source/Cargo.toml --workspace --all-features --locked"));
  assert.ok(sharedRustJob.includes("cargo clippy --manifest-path source/Cargo.toml --workspace --all-targets --all-features --locked -- -D warnings"));
});

test("the Voice snapshot includes the latest audio capture, dictation and input configuration contracts", () => {
  const sharedRustJob = workflow.split("\n  validate-shared-rust:\n")[1] ?? "";
  for (const path of [
    "crates/brightdesk-voice-audio/src/worker.rs",
    "crates/brightdesk-voice-audio/src/dictation.rs",
    "crates/brightdesk-voice-audio/src/device.rs",
    "crates/brightdesk-voice-audio/tests/recognition_worker.rs",
    "crates/brightdesk-voice-audio/tests/dictation_session.rs",
    "crates/brightdesk-voice-audio/tests/input_config.rs"
  ]) {
    assert.ok(sharedRustJob.includes('test -s "$VOICE_SOURCE/' + path + '"' ), "missing Voice snapshot file check: " + path);
  }
});

test("Voice source staging is local and does not depend on cross-repository credentials", () => {
  const sharedRustJob = workflow.split("\n  validate-shared-rust:\n")[1] ?? "";
  assert.ok(sharedRustJob.includes("mkdir -p source"));
  assert.ok(sharedRustJob.includes('cp -R "$VOICE_SOURCE/." source/'));
  assert.ok(sharedRustJob.includes("SOURCE-REVISION.txt"));
  assert.ok(!sharedRustJob.includes("PORTFOLIO_TOKEN"));
  assert.ok(!sharedRustJob.includes("BRIGHTDESK_ECOSYSTEM_READ"));
  assert.ok(!sharedRustJob.includes("api.github.com"));
  assert.ok(!sharedRustJob.includes("codeload.github.com"));
  assert.ok(!sharedRustJob.includes("curl "));
  assert.ok(!sharedRustJob.includes("uses: actions/checkout"));
});
