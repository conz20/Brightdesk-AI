const NODE_VERSION = "24.22.2";

const definitions = [
  {
    "repository": "Brightdesk-suite",
    "profileId": "suite-node-vitest",
    "testScript": "node --test tests/*.test.js test/*.test.mjs && vitest run",
    "manifestBlobSha": "e76054ff4b6d2b1bdee58673746f645399382ea1"
  },
  {
    "repository": "Brightdesk-Pages",
    "profileId": "node-test-discovery",
    "testScript": "node --test",
    "manifestBlobSha": "9a95acb957de08070aa9cb17fc6300bf74cb3110"
  },
  {
    "repository": "Brightdesk-Sheets",
    "profileId": "legacy-explicit-node-test",
    "testScript": "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js",
    "manifestBlobSha": "1c21cca70a39021b4c67c5221027d86499ca8b0e"
  },
  {
    "repository": "Brightdesk-Decks",
    "profileId": "legacy-explicit-node-test",
    "testScript": "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js",
    "manifestBlobSha": "55576970fa339835008d2bc5eb46c9030ce69e4f"
  },
  {
    "repository": "Brightdesk-Notes",
    "profileId": "legacy-explicit-node-test",
    "testScript": "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js",
    "manifestBlobSha": "4d90884e1dca5454be886d12f28b06eedc45eb3a"
  },
  {
    "repository": "Brightdesk-Database",
    "profileId": "legacy-explicit-node-test",
    "testScript": "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js",
    "manifestBlobSha": "cdb5dd4529592ca7accdbb3fa0199228834be90e"
  },
  {
    "repository": "Brightdesk-Forms",
    "profileId": "legacy-explicit-node-test",
    "testScript": "node --test tests/app-repository-seeds.test.js tests/database-service.test.js tests/database-ui-integration.test.js tests/dictionary-service.test.js tests/file-service.test.js tests/forms-service.test.js tests/forms-ui-integration.test.js tests/formula.test.js tests/installer-agreement.test.js tests/integrated-app-shell.test.js tests/language-service.test.js tests/license-verification.test.js tests/lists-service.test.js tests/lists-ui-integration.test.js tests/node-runtime-setup.test.js tests/page-layout.test.js tests/planner-service.test.js tests/planner-ui-integration.test.js tests/rea-bench.test.js tests/release-readiness.test.js tests/resource-protection.test.js tests/standalone-downloads.test.js tests/standalone-pages.test.js tests/todo-service.test.js tests/todo-ui-integration.test.js tests/workspace-service.test.js tests/workspace-ui-integration.test.js",
    "manifestBlobSha": "ead57c2e150da4a2976f7d6e1e53f7637242c571"
  },
  {
    "repository": "Brightdesk-Lists",
    "profileId": "node-test-discovery",
    "testScript": "node --test",
    "manifestBlobSha": "949f921b4582f12e4baef2fab994e93b8b20f20e"
  },
  {
    "repository": "Brightdesk-Planner",
    "profileId": "node-test-discovery",
    "testScript": "node --test",
    "manifestBlobSha": "8c6d0b4c002634b4e1f2369b83bd1aeb72b6e9ec"
  },
  {
    "repository": "Brightdesk-To-Do",
    "profileId": "node-test-discovery",
    "testScript": "node --test",
    "manifestBlobSha": "43294fb4f6d79705d65a851d3f0d01236dc7a4f5"
  },
  {
    "repository": "Brightdesk-Workspace",
    "profileId": "node-test-discovery",
    "testScript": "node --test",
    "manifestBlobSha": "306b80d94df9bee99170085d848b601bcb9c9d93"
  }
];

function fail(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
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
    requiresIsolatedSandbox: true
  });
}

/**
 * Selects a pre-reviewed test entry point only when the pinned repository
 * manifest still declares the exact reviewed Node version and test script.
 * This returns a plan only; it never spawns a process or executes a command.
 */
export function resolveTestProfile(repository, packageManifest) {
  const definition = definitions.find(entry => entry.repository === repository);
  if (!definition) {
    throw fail("No fixed test profile exists for this repository.", "TEST_PROFILE_NOT_FOUND");
  }
  if (!packageManifest || typeof packageManifest !== "object" || Array.isArray(packageManifest)) {
    throw fail("A parsed package.json object is required.", "INVALID_PACKAGE_MANIFEST");
  }
  if (packageManifest.engines?.node !== NODE_VERSION) {
    throw fail("The repository Node.js engine does not match the reviewed 24.22.2 runtime.", "TEST_PROFILE_RUNTIME_MISMATCH");
  }
  if (!packageManifest.scripts || typeof packageManifest.scripts !== "object" ||
      Array.isArray(packageManifest.scripts) ||
      packageManifest.scripts.test !== definition.testScript) {
    throw fail("The repository test script differs from the reviewed profile. Human review is required before updating it.", "TEST_PROFILE_STALE");
  }
  return publicProfile(definition);
}

export function listTestProfiles() {
  return Object.freeze(definitions.map(publicProfile));
}
