const NODE_VERSION = "24.22.2";

const definitions = [
  {
    repository: "Brightdesk-suite",
    profileId: "suite-node-vitest",
    testScript: "node --test tests/*.test.js test/*.test.mjs && vitest run",
    manifestBlobSha: "972306b4848c77a54b257b35c0bd44dd4aff156d"
  },
  {
    repository: "Brightdesk-Pages",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "9a95acb957de08070aa9cb17fc6300bf74cb3110"
  },
  {
    repository: "Brightdesk-Sheets",
    profileId: "legacy-explicit-node-test",
    testScript: "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js tests/common-libs-storage.test.js",
    manifestBlobSha: "d211f9138d5eefc20c4c5a6246bceae5a42d7493"
  },
  {
    repository: "Brightdesk-Decks",
    profileId: "legacy-explicit-node-test",
    testScript: "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js tests/common-libs-storage.test.js",
    manifestBlobSha: "e64eae2fdb34147509551bb17ae132558d498829"
  },
  {
    repository: "Brightdesk-Notes",
    profileId: "legacy-explicit-node-test",
    testScript: "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js tests/common-libs-storage.test.js",
    manifestBlobSha: "6541f904e2567c759368c5f978577129e2f4fa24"
  },
  {
    repository: "Brightdesk-Database",
    profileId: "legacy-explicit-node-test",
    testScript: "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js tests/common-libs-storage.test.js",
    manifestBlobSha: "b7b18001eca0aa12134c36c1bf9919a603ce34cf"
  },
  {
    repository: "Brightdesk-Forms",
    profileId: "legacy-explicit-node-test",
    testScript: "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js tests/common-libs-storage.test.js",
    manifestBlobSha: "c52fcf5263cec6a96d067639a219a5317f1582ae"
  },
  {
    repository: "Brightdesk-Lists",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "949f921b4582f12e4baef2fab994e93b8b20f20e"
  },
  {
    repository: "Brightdesk-Planner",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "8c6d0b4c002634b4e1f2369b83bd1aeb72b6e9ec"
  },
  {
    repository: "Brightdesk-To-Do",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "43294fb4f6d79705d65a851d3f0d01236dc7a4f5"
  },
  {
    repository: "Brightdesk-Workspace",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "306b80d94df9bee99170085d848b601bcb9c9d93"
  },
  {
    repository: "Brightdesk-Fonts",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "6bd6229fc9674cd9275c95c25d229cb6dba5fb71"
  },
  {
    repository: "Brightdesk-Localization",
    profileId: "node-test-glob",
    testScript: "node --test test/*.test.js",
    manifestBlobSha: "7dfe0d12f6cf9ff1341655fa48d54b8e40644f45"
  },
  {
    repository: "Brightdesk-Design-System",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "5b58d8042ce38de3fbbd1e93e6fdd966715f10e5"
  },
  {
    repository: "Brightdesk-Common-Libs",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "ee2da548dead4a67c89447852f36b1b16cadf9ea"
  },
  {
    repository: "Brightdesk-Common-Actions",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "fac1f43daa5378ed56cd4bec09840231c1ec174e"
  },
  {
    repository: "Brightdesk-Assets",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "ec5e56d992ed5e01444bcbb4549537b6286379b6"
  },
  {
    repository: "Brightdesk-Printing",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "944fad464c992293fe22f1e96f569d8ddab9833b"
  },
  {
    repository: "Brightdesk-AI",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "7678ba9972f5801eeebabb90a1c90545941d229b"
  },
  {
    repository: "Brightdesk-Extensions",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "031f578bee3730d3f5240ec38c63a8332e60152e"
  },
  {
    repository: "Brightdesk-Wiki",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "01ca5e3d6df028df4fbe95a1525c7f1c9930d09e"
  },
  {
    repository: "Brightdesk-Release-Tools",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "a87ec5724492739b86e7d83347752d1270550bd5"
  },
  {
    repository: "Brightdesk-Services",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "8f6034654529bc3e97decf6116e8fd4c5d7c7a03"
  },
  {
    repository: "Brightdesk-Developer-Tools",
    profileId: "node-test-discovery",
    testScript: "node --test",
    manifestBlobSha: "13eb184720040d3e44455381fe8286db13402a2e"
  },
  {
    repository: "Brightdesk-Type-Preview",
    profileId: "node-test-explicit",
    testScript: "node --test test/preview-model.test.mjs test/system-fonts.test.mjs test/native-system-fonts.test.mjs test/workflow-policy.test.mjs",
    manifestBlobSha: "fa10642fc05fa8bb7eea573a001b6c223eb87d13"
  }
];

function fail(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function manualReviewProfile(repository, reason) {
  return Object.freeze({
    repository,
    profileId: "manual-review-required",
    nodeVersion: null,
    command: Object.freeze([]),
    expectedPackageTestScript: null,
    baselinePackageManifestBlobSha: null,
    executionEnabled: false,
    requiresIsolatedSandbox: true,
    verificationStatus: "manual-review-required",
    reason
  });
}

function publicProfile(definition) {
  return Object.freeze({
    repository: definition.repository,
    profileId: definition.profileId,
    nodeVersion: NODE_VERSION,
    command: Object.freeze(["npm", "test"]),
    expectedPackageTestScript: definition.testScript,
    baselinePackageManifestBlobSha: definition.manifestBlobSha,
    executionEnabled: false,
    requiresIsolatedSandbox: true,
    verificationStatus: "profile-matched",
    reason: "The pinned manifest matches a reviewed test profile; execution remains disabled."
  });
}

/**
 * Selects a pre-reviewed test entry point only when the pinned repository
 * manifest still declares the exact reviewed Node version and test script.
 * Unprofiled or changed repositories remain available for review and proposals,
 * but receive no executable test command.
 */
export function resolveTestProfile(repository, packageManifest, packageManifestBlobSha) {
  if (typeof repository !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(repository)) {
    throw fail("A single valid repository name under conz20 is required.", "TEST_PROFILE_NOT_FOUND");
  }
  if (!packageManifest || typeof packageManifest !== "object" || Array.isArray(packageManifest)) {
    throw fail("A parsed package.json object is required.", "INVALID_PACKAGE_MANIFEST");
  }

  const definition = definitions.find(entry => entry.repository === repository);
  if (!definition) {
    return manualReviewProfile(repository, "No reviewed test profile exists for this repository.");
  }
  if (packageManifest.engines?.node !== NODE_VERSION) {
    return manualReviewProfile(repository, "The Node.js engine differs from the reviewed runtime.");
  }
  if (packageManifestBlobSha !== definition.manifestBlobSha) {
    return manualReviewProfile(repository, "The package.json blob differs from the reviewed manifest baseline.");
  }
  if (!packageManifest.scripts || typeof packageManifest.scripts !== "object" ||
      Array.isArray(packageManifest.scripts) ||
      packageManifest.scripts.test !== definition.testScript) {
    return manualReviewProfile(repository, "The test script differs from the reviewed profile.");
  }
  return publicProfile(definition);
}

export function listTestProfiles() {
  return Object.freeze(definitions.map(publicProfile));
}

export function createManualReviewProfile(repository, reason) {
  if (typeof repository !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(repository)) {
    throw fail("A valid repository name beneath the fixed conz20 owner is required.", "TEST_PROFILE_NOT_FOUND");
  }
  if (typeof reason !== "string" || !reason.trim()) {
    throw new TypeError("A manual review reason is required.");
  }
  return manualReviewProfile(repository, reason);
}
