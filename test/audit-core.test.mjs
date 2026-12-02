import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  APPLICATIONS,
  REPOSITORIES,
  PLANNED_REPOSITORIES,
  classifyHttpResult,
  classifyGitHubResponse,
  buildAuditReport,
  normalizeInventory,
  summarizeManifest,
  summarizeNonNodeRepository,
  summarizeTestCoverage,
  discoverTestFiles,
  summarizeGitTreeTestFiles,
  summarizeCompositeTestCoverage,
  resolveAuditSnapshot,
  hasAuditFailures,
  selectTestDirectories,
  selectAuditCredential
} from "../scripts/audit-core.mjs";

test("the approved portfolio contains exactly the ten fixed applications", () => {
  assert.deepEqual(APPLICATIONS.map((item) => item.name), [
    "Pages", "Sheets", "Decks", "Notes", "Database", "Forms",
    "Lists", "Planner", "To Do", "Workspace"
  ]);
  assert.equal(APPLICATIONS.length, 10);
});

test("all ten approved products map to their existing repositories", () => {
  const inventory = normalizeInventory([]);
  assert.deepEqual(APPLICATIONS.map((item) => item.repository), [
    "Brightdesk-Pages", "Brightdesk-Sheets", "Brightdesk-Decks", "Brightdesk-Notes",
    "Brightdesk-Database", "Brightdesk-Forms", "Brightdesk-Lists", "Brightdesk-Planner",
    "Brightdesk-To-Do", "Brightdesk-Workspace"
  ]);
  assert.deepEqual(inventory.applications.filter((item) => item.status === "repository-not-created"), []);
});

test("portfolio inventory includes the Suite, AI, ten products, fourteen shared, two supporting and Archives repositories", () => {
  const names = REPOSITORIES.map((item) => item.name);
  assert.equal(REPOSITORIES.length, 29);
  assert.ok(names.includes("Brightdesk-suite"));
  assert.ok(names.includes("Brightdesk-AI"));
  assert.ok(names.includes("Brightdesk-Engine"));
  assert.ok(names.includes("Brightdesk-Design-System"));
  assert.ok(names.includes("Brightdesk-Common-Libs"));
  assert.ok(names.includes("Brightdesk-Wiki"));
  assert.ok(names.includes("Brightdesk-Release-Tools"));
  assert.ok(names.includes("Brightdesk-Resource-Delivery"));
  assert.ok(names.includes("Brightdesk-Services"));
  assert.ok(names.includes("Brightdesk-Type-Preview"));
  assert.ok(names.includes("Brightdesk-Assets"));
  assert.ok(names.includes("Brightdesk-Printing"));
  assert.ok(names.includes("Brightdesk-Voice"));
  assert.ok(names.includes("Brightdesk-Archives"));
  assert.equal(REPOSITORIES.filter((item) => item.purpose === "shared-infrastructure").length, 14);
  assert.equal(REPOSITORIES.filter((item) => item.purpose === "supporting").length, 2);
  assert.equal(REPOSITORIES.filter((item) => item.purpose === "archive").length, 1);
  assert.deepEqual(PLANNED_REPOSITORIES, []);
});

test("the audit report includes Release Tools among existing repositories, not planned repositories", () => {
  const report = buildAuditReport({
    checkedAt: "2026-11-07T00:00:00.000Z",
    tokenConfigured: true,
    results: []
  });
  assert.match(report, /Brightdesk-AI/);
  assert.match(report, /Brightdesk-Engine/);
  assert.match(report, /Brightdesk-Design-System/);
  assert.match(report, /Existing repositories/);
  assert.match(report, /Brightdesk-Release-Tools/);
  assert.match(report, /Brightdesk-Services/);
  assert.doesNotMatch(report, /Brightdesk-Release-Tools.*planned-not-created/);
  assert.doesNotMatch(report, /Brightdesk-Services.*planned-not-created/);
});

test("audit checks Brightdesk-AI first and stops after a GitHub API rate limit", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.match(source, /let githubRateLimitDetected = false/);
  assert.match(source, /Number\(right\.name === "Brightdesk-AI"\) - Number\(left\.name === "Brightdesk-AI"\)/);
  assert.match(source, /if \(githubRateLimitDetected\) \{[\s\S]*?status: "not-checked"/);
  assert.match(source, /Skipped after GitHub API rate-limit or abuse protection was detected/);
});

test("the auditor defaults to the current canonical GitHub owner", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.ok(source.includes('const owner = process.env.GITHUB_OWNER ?? "conz20";'));
});

test("the auditor uses separate current-repository and cross-repository credentials", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.ok(source.includes('const token = process.env.BRIGHTDESK_ECOSYSTEM_READ || "";'));
  assert.ok(source.includes('process.env.GITHUB_TOKEN'));
});

test("the auditor uses the workflow token only for its own repository", () => {
  const credentials = {
    currentRepositoryToken: "current-repository-token",
    ecosystemToken: "cross-repository-token"
  };
  assert.equal(selectAuditCredential("Brightdesk-AI", credentials), "current-repository-token");
  assert.equal(selectAuditCredential("Brightdesk-Pages", credentials), "cross-repository-token");
  assert.equal(selectAuditCredential("Brightdesk-Design-System", credentials), "cross-repository-token");
  assert.equal(
    selectAuditCredential("Brightdesk-AI", { currentRepositoryToken: "", ecosystemToken: "fallback-token" }),
    "fallback-token"
  );
});

test("unknown or duplicate repository results are rejected", () => {
  assert.throws(() => normalizeInventory([{ name: "Brightdesk-Mail", status: "ok" }]), /unknown repository/);
  assert.throws(() => normalizeInventory([
    { name: "Brightdesk-Pages", status: "ok" },
    { name: "Brightdesk-Pages", status: "ok" }
  ]), /duplicate repository/);
});

test("distinguishes GitHub rate limits from ordinary permission denials", async () => {
  const makeResponse = (headers = {}, message = "Forbidden") => ({
    status: 403,
    headers: { get: name => headers[name.toLowerCase()] ?? null },
    clone: () => ({ json: async () => ({ message }) })
  });

  assert.equal(
    await classifyGitHubResponse(makeResponse({ "x-ratelimit-remaining": "0" })),
    "rate-limited"
  );
  assert.equal(await classifyGitHubResponse({ status: 429 }), "rate-limited");
  assert.equal(
    await classifyGitHubResponse(makeResponse({ "retry-after": "60" })),
    "rate-limited"
  );
  assert.equal(
    await classifyGitHubResponse(makeResponse({}, "You have exceeded a secondary rate limit. Please wait.")),
    "rate-limited"
  );
  assert.equal(
    await classifyGitHubResponse(makeResponse({ "x-ratelimit-remaining": "4999" }, "Resource not accessible by integration")),
    "inaccessible"
  );
});

test("authorization and not-found responses are inaccessible, not missing", () => {
  assert.equal(classifyHttpResult(200), "ok");
  assert.equal(classifyHttpResult(401), "inaccessible");
  assert.equal(classifyHttpResult(403), "inaccessible");
  assert.equal(classifyHttpResult(404), "inaccessible");
  assert.equal(classifyHttpResult(429), "error");
  assert.equal(classifyHttpResult(500), "error");
});

test("the report never marks unread private repositories as passed", () => {
  const report = buildAuditReport({
    checkedAt: "2026-11-03T00:00:00.000Z",
    tokenConfigured: false,
    results: [
      { name: "Brightdesk-suite", status: "inaccessible", reason: "Repository metadata API returned HTTP 404" },
      {
        name: "Brightdesk-Pages", status: "ok", visibility: "public",
        visibilityPrivate: false, defaultBranch: "main", rootEntries: ["package.json", "src"]
      }
    ]
  });

  assert.match(report, /exactly ten/);
  assert.match(report, /Brightdesk-suite.*inaccessible/);
  assert.match(report, /Brightdesk-Pages.*visibility=public/);
  assert.match(report, /cross-repository GitHub App read token has not been supplied/i);
  assert.match(report, /does not prove application features/);
});

test("metadata access with a failed root listing is reported as partial, not empty", () => {
  const report = buildAuditReport({
    checkedAt: "2026-11-03T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Sheets",
      status: "partial",
      visibility: "private",
      defaultBranch: "main",
      reason: "Repository metadata was readable, but root contents returned HTTP 403"
    }]
  });

  assert.match(report, /Brightdesk-Sheets.*partial/);
  assert.match(report, /root contents returned HTTP 403/);
  assert.doesNotMatch(report, /root entries=\(empty directory\)/);
});


test("manifest summary reports declared versions, package lock, build and verification targets", () => {
  const summary = summarizeManifest({
    version: "0.1.0",
    engines: { node: "24.22.2" },
    scripts: {
      test: "node --test",
      "dist:win": "electron-builder --win nsis --publish never",
      "dist:mac": "electron-builder --mac dmg --publish never",
      "release:verify:win": "node scripts/verify-release-artifacts.js win",
      "release:verify:mac": "node scripts/verify-release-artifacts.js mac",
      release: "electron-builder --publish always"
    }
  }, ["package.json", "package-lock.json", "src"]);

  assert.deepEqual(summary, {
    version: "0.1.0",
    nodeEngine: "24.22.2",
    packageLockPresent: true,
    hasTestScript: true,
    hasPreflightScript: false,
    hasLicenseVerification: false,
    hasLockVerification: false,
    buildTargets: ["win", "mac"],
    verificationTargets: ["win", "mac"],
    releaseMayPublish: true
  });
});

test("manifest summary reports missing capabilities without inventing build targets", () => {
  const summary = summarizeManifest({
    version: "0.2.0",
    scripts: { test: "node --test" }
  }, ["package.json"]);

  assert.deepEqual(summary, {
    version: "0.2.0",
    nodeEngine: "not-declared",
    packageLockPresent: false,
    hasTestScript: true,
    hasPreflightScript: false,
    hasLicenseVerification: false,
    hasLockVerification: false,
    buildTargets: [],
    verificationTargets: [],
    releaseMayPublish: false
  });
});

test("manifest summary rejects invalid manifest values", () => {
  assert.throws(() => summarizeManifest(null, []), /manifest must be an object/);
  assert.throws(() => summarizeManifest([], []), /manifest must be an object/);
});

test("audit report includes manifest capabilities and identifies publishing release scripts", () => {
  const report = buildAuditReport({
    checkedAt: "2026-11-03T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Pages",
      status: "ok",
      visibility: "public",
      visibilityPrivate: false,
      defaultBranch: "main",
      rootEntries: ["package.json", "package-lock.json", "src"],
      manifestStatus: "ok",
      manifestSummary: {
        version: "0.1.0",
        nodeEngine: "24.22.2",
        packageLockPresent: true,
        hasTestScript: true,
        hasPreflightScript: true,
        hasLicenseVerification: true,
        hasLockVerification: true,
        buildTargets: ["win", "mac", "linux"],
        verificationTargets: ["win", "mac", "linux"],
        releaseMayPublish: true
      }
    }]
  });

  assert.match(report, /manifest version=0.1.0/);
  assert.match(report, /Node.js=24.22.2/);
  assert.match(report, /build targets=win, mac, linux/);
  assert.match(report, /verification targets=win, mac, linux/);
  assert.match(report, /release script may publish=yes/);
});


test("audit report identifies a readable repository with an inaccessible package manifest as partial", () => {
  const report = buildAuditReport({
    checkedAt: "2026-11-03T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Sheets",
      status: "partial",
      manifestStatus: "inaccessible",
      rootEntries: ["package.json", "package-lock.json", "src"],
      reason: "Repository metadata and root listing were readable, but package.json returned HTTP 403"
    }]
  });

  assert.match(report, /Brightdesk-Sheets.*partial/);
  assert.match(report, /package manifest status=inaccessible/);
  assert.doesNotMatch(report, /Brightdesk-Sheets.*manifest version=/);
});


test("test coverage summary recognises Node automatic test discovery", () => {
  const summary = summarizeTestCoverage("node --test", [
    "a.test.js", "b.test.mjs", "README.md"
  ]);

  assert.deepEqual(summary, {
    discovery: "automatic",
    discoveredTestFiles: ["a.test.js", "b.test.mjs"],
    selectedTestFiles: ["a.test.js", "b.test.mjs"],
    unselectedTestFiles: []
  });
});

test("test coverage summary identifies test files omitted by an explicit npm test command", () => {
  const summary = summarizeTestCoverage(
    "node --test tests/a.test.js tests/b.test.js",
    ["tests/a.test.js", "tests/b.test.js", "tests/c.test.js", "tests/dictionary-service-live.test.js"]
  );

  assert.deepEqual(summary, {
    discovery: "explicit",
    discoveredTestFiles: ["tests/a.test.js", "tests/b.test.js", "tests/c.test.js", "tests/dictionary-service-live.test.js"],
    selectedTestFiles: ["tests/a.test.js", "tests/b.test.js"],
    unselectedTestFiles: ["tests/c.test.js", "tests/dictionary-service-live.test.js"]
  });
});

test("test coverage summary does not guess coverage for an unrecognised command", () => {
  const summary = summarizeTestCoverage("jest --runInBand", ["a.test.js", "b.test.js"]);

  assert.deepEqual(summary, {
    discovery: "unknown",
    discoveredTestFiles: ["a.test.js", "b.test.js"],
    selectedTestFiles: [],
    unselectedTestFiles: []
  });
});


test("test coverage remains unknown for explicit files outside indexed roots", () => {
  const summary = summarizeTestCoverage("node --test src/example.test.mjs", [
    "nested/a.test.mjs"
  ]);

  assert.deepEqual(summary, {
    discovery: "unknown",
    discoveredTestFiles: ["nested/a.test.mjs"],
    selectedTestFiles: [],
    unselectedTestFiles: []
  });
});


test("test coverage summary does not treat shell globs as exact file selections", () => {
  const summary = summarizeTestCoverage("node --test test/**/*.test.mjs", [
    "nested/a.test.mjs",
    "nested/b.test.mjs"
  ]);

  assert.deepEqual(summary, {
    discovery: "unknown",
    discoveredTestFiles: ["nested/a.test.mjs", "nested/b.test.mjs"],
    selectedTestFiles: [],
    unselectedTestFiles: []
  });
});

test("test coverage summary reports missing test scripts without inventing coverage", () => {
  const summary = summarizeTestCoverage("", ["a.test.js"]);

  assert.deepEqual(summary, {
    discovery: "not-declared",
    discoveredTestFiles: ["a.test.js"],
    selectedTestFiles: [],
    unselectedTestFiles: []
  });
});


test("audit report shows omitted tests for a readable explicit test command", () => {
  const report = buildAuditReport({
    checkedAt: "2026-11-03T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Sheets",
      status: "ok",
      visibility: "private",
      visibilityPrivate: true,
      defaultBranch: "main",
      rootEntries: ["package.json", "package-lock.json", "tests", "src"],
      manifestStatus: "ok",
      manifestSummary: {
        version: "0.1.0",
        nodeEngine: "24.22.2",
        packageLockPresent: true,
        hasTestScript: true,
        hasPreflightScript: true,
        hasLicenseVerification: true,
        hasLockVerification: true,
        buildTargets: ["win", "mac", "linux"],
        verificationTargets: ["win", "mac", "linux"],
        releaseMayPublish: true
      },
      testInventoryStatus: "ok",
      testSummary: {
        discovery: "explicit",
        discoveredTestFiles: ["a.test.js", "b.test.js", "c.test.js"],
        selectedTestFiles: ["a.test.js", "b.test.js"],
        unselectedTestFiles: ["c.test.js"]
      }
    }]
  });

  assert.match(report, /test inventory=explicit/);
  assert.match(report, /files discovered=3/);
  assert.match(report, /files selected by the test script=2/);
  assert.match(report, /files not selected=c.test.js/);
});

test("audit report exposes incomplete test inventory instead of assuming full coverage", () => {
  const report = buildAuditReport({
    checkedAt: "2026-11-03T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Decks",
      status: "partial",
      manifestStatus: "ok",
      manifestSummary: {
        version: "0.1.0",
        nodeEngine: "24.22.2",
        packageLockPresent: true,
        hasTestScript: true,
        hasPreflightScript: true,
        hasLicenseVerification: true,
        hasLockVerification: true,
        buildTargets: ["win", "mac", "linux"],
        verificationTargets: ["win", "mac", "linux"],
        releaseMayPublish: true
      },
      testInventoryStatus: "inaccessible",
      reason: "Tests directory returned HTTP 403"
    }]
  });

  assert.match(report, /Brightdesk-Decks.*partial/);
  assert.match(report, /test inventory status=inaccessible/);
  assert.doesNotMatch(report, /files not selected=none/);
});


test("recursive test discovery finds nested files and returns stable relative paths", async () => {
  const directories = new Map([
    ["test", [
      { type: "file", path: "test/root.test.mjs" },
      { type: "dir", path: "test/nested" }
    ]],
    ["test/nested", [
      { type: "file", path: "test/nested/child.test.mjs" }
    ]]
  ]);
  const discovered = await discoverTestFiles(
    "test",
    async (directory) => directories.get(directory) ?? []
  );

  assert.deepEqual(discovered, ["nested/child.test.mjs", "root.test.mjs"]);
});

test("recursive test discovery rejects paths outside the selected test directory", async () => {
  await assert.rejects(
    discoverTestFiles("test", async () => [
      { type: "dir", path: "docs" }
    ]),
    /outside the selected test directory/
  );
});


test("recursive test discovery stops when a directory reaches the API entry limit", async () => {
  await assert.rejects(
    discoverTestFiles("test", async () => [
      { type: "file", path: "test/a.test.mjs" },
      { type: "file", path: "test/b.test.mjs" }
    ], { maxEntriesPerDirectory: 2 }),
    /API entry limit/
  );
});

test("recursive test discovery enforces directory-count and depth limits", async () => {
  const readNested = async (directory) => directory === "test"
    ? [{ type: "dir", path: "test/one" }]
    : [{ type: "dir", path: "test/one/two" }];

  await assert.rejects(
    discoverTestFiles("test", readNested, { maxDepth: 1 }),
    /depth limit/
  );
  await assert.rejects(
    discoverTestFiles("test", readNested, { maxDirectories: 1 }),
    /directory limit/
  );
});

test("explicit nested test paths select exact paths when basenames collide", () => {
  const summary = summarizeTestCoverage("node --test test/nested/a.test.mjs", [
    "test/a.test.mjs",
    "test/nested/a.test.mjs"
  ]);

  assert.deepEqual(summary, {
    discovery: "explicit",
    discoveredTestFiles: ["test/a.test.mjs", "test/nested/a.test.mjs"],
    selectedTestFiles: ["test/nested/a.test.mjs"],
    unselectedTestFiles: ["test/a.test.mjs"]
  });
});


test("test coverage distinguishes matching paths in both root test directories", () => {
  const summary = summarizeTestCoverage(
    "node --test test/common.test.mjs tests/common.test.mjs",
    ["test/common.test.mjs", "tests/common.test.mjs"]
  );

  assert.deepEqual(summary, {
    discovery: "explicit",
    discoveredTestFiles: ["test/common.test.mjs", "tests/common.test.mjs"],
    selectedTestFiles: ["test/common.test.mjs", "tests/common.test.mjs"],
    unselectedTestFiles: []
  });
});


test("test coverage summary preserves nested folders named test", () => {
  const summary = summarizeTestCoverage("node --test test/test/a.test.mjs", [
    "test/test/a.test.mjs"
  ]);

  assert.deepEqual(summary, {
    discovery: "explicit",
    discoveredTestFiles: ["test/test/a.test.mjs"],
    selectedTestFiles: ["test/test/a.test.mjs"],
    unselectedTestFiles: []
  });
});


test("test-directory selection includes both test and tests roots", () => {
  assert.deepEqual(selectTestDirectories(["src", "test", "tests"]), ["tests", "test"]);
  assert.deepEqual(selectTestDirectories(["src"]), []);
  assert.throws(() => selectTestDirectories(null), /rootEntries must be an array/);
});


test("test coverage does not infer selection from a bare test directory argument", () => {
  const summary = summarizeTestCoverage("node --test test", [
    "test/selected.test.mjs",
    "tests/not-selected.test.mjs"
  ]);

  assert.deepEqual(summary, {
    discovery: "unknown",
    discoveredTestFiles: ["test/selected.test.mjs", "tests/not-selected.test.mjs"],
    selectedTestFiles: [],
    unselectedTestFiles: []
  });
});


test("test coverage deduplicates the same explicitly selected file", () => {
  const summary = summarizeTestCoverage(
    "node --test test/selected.test.mjs test/selected.test.mjs",
    ["test/selected.test.mjs", "tests/other.test.mjs"]
  );

  assert.deepEqual(summary, {
    discovery: "explicit",
    discoveredTestFiles: ["test/selected.test.mjs", "tests/other.test.mjs"],
    selectedTestFiles: ["test/selected.test.mjs"],
    unselectedTestFiles: ["tests/other.test.mjs"]
  });
});


test("test coverage does not infer selection from a nested directory argument", () => {
  const summary = summarizeTestCoverage("node --test test/unit", [
    "test/unit/one.test.mjs",
    "test/integration/two.test.mjs"
  ]);

  assert.deepEqual(summary, {
    discovery: "unknown",
    discoveredTestFiles: ["test/unit/one.test.mjs", "test/integration/two.test.mjs"],
    selectedTestFiles: [],
    unselectedTestFiles: []
  });
});


test("test coverage keeps trailing-slash directory arguments unknown", () => {
  const summary = summarizeTestCoverage("node --test test/unit/", [
    "test/unit/one.test.mjs",
    "test/integration/two.test.mjs"
  ]);

  assert.deepEqual(summary, {
    discovery: "unknown",
    discoveredTestFiles: ["test/unit/one.test.mjs", "test/integration/two.test.mjs"],
    selectedTestFiles: [],
    unselectedTestFiles: []
  });
});


test("test coverage remains unknown for paths that traverse outside a test root", () => {
  const summary = summarizeTestCoverage("node --test test/../src/example.test.mjs", [
    "test/valid.test.mjs"
  ]);

  assert.deepEqual(summary, {
    discovery: "unknown",
    discoveredTestFiles: ["test/valid.test.mjs"],
    selectedTestFiles: [],
    unselectedTestFiles: []
  });
});


test("repository-wide discovery finds nested test folders and Node test naming patterns", async () => {
  const rootEntries = [
    { type: "dir", path: "node_modules" },
    { type: "dir", path: "src" },
    { type: "dir", path: "test" },
    { type: "dir", path: "tests" },
    { type: "file", path: "root.test.cjs" },
    { type: "file", path: "test-runner.mjs" }
  ];
  const directories = new Map([
    ["src", [
      { type: "dir", path: "src/test" },
      { type: "dir", path: "src/unit" }
    ]],
    ["src/unit", [
      { type: "file", path: "src/unit/check_test.mjs" }
    ]],
    ["src/test", [
      { type: "file", path: "src/test/ordinary.cjs" },
      { type: "file", path: "src/test/notes.txt" }
    ]],
    ["test", [
      { type: "file", path: "test/helper.js" },
      { type: "file", path: "test/README.md" }
    ]],
    ["tests", [
      { type: "file", path: "tests/feature.test.mjs" },
      { type: "file", path: "tests/feature.spec.js" }
    ]]
  ]);
  const readCalls = [];
  const discovered = await discoverTestFiles(
    ".",
    async (directory) => {
      readCalls.push(directory);
      return directories.get(directory) ?? [];
    },
    { initialEntries: rootEntries }
  );

  assert.deepEqual(discovered, [
    "root.test.cjs",
    "src/test/ordinary.cjs",
    "src/unit/check_test.mjs",
    "test-runner.mjs",
    "test/helper.js",
    "tests/feature.spec.js",
    "tests/feature.test.mjs"
  ]);
  assert.equal(readCalls.includes("node_modules"), false);
});

test("Node 24 automatic discovery applies native filename patterns and test folders", () => {
  const summary = summarizeTestCoverage("node --test", [
    "src/a.test.cjs",
    "src/check_test.mjs",
    "src/test/helper.js",
    "tests/feature.spec.js",
    "src/test/index.ts",
    "test-foo.mjs",
    "other.spec.js"
  ]);

  assert.deepEqual(summary.selectedTestFiles, [
    "src/a.test.cjs",
    "src/check_test.mjs",
    "src/test/helper.js",
    "src/test/index.ts",
    "test-foo.mjs"
  ]);
  assert.deepEqual(summary.unselectedTestFiles, ["tests/feature.spec.js", "other.spec.js"]);
});

test("Node 24 automatic discovery excludes TypeScript when strip-types is disabled", () => {
  const summary = summarizeTestCoverage("node --test --no-strip-types", [
    "src/a.test.js",
    "src/b.test.ts",
    "src/test/helper.mts"
  ]);

  assert.deepEqual(summary.selectedTestFiles, ["src/a.test.js"]);
});

test("explicit Node test files outside test directories are selected by exact repository path", () => {
  const summary = summarizeTestCoverage("node --test src/unit/example.test.cjs", [
    "src/unit/example.test.cjs",
    "test/other.test.js"
  ]);

  assert.deepEqual(summary, {
    discovery: "explicit",
    discoveredTestFiles: ["src/unit/example.test.cjs", "test/other.test.js"],
    selectedTestFiles: ["src/unit/example.test.cjs"],
    unselectedTestFiles: ["test/other.test.js"]
  });
});

test("test coverage is unknown when an explicit test file is absent from the inventory", () => {
  const summary = summarizeTestCoverage(
    "node --test test/known.test.js test/missing.test.js",
    ["test/known.test.js"]
  );

  assert.deepEqual(summary, {
    discovery: "unknown",
    discoveredTestFiles: ["test/known.test.js"],
    selectedTestFiles: [],
    unselectedTestFiles: []
  });
});

test("test coverage is unknown when an explicit directory has no indexed test files", () => {
  const summary = summarizeTestCoverage("node --test test/unit", [
    "test/integration/example.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
});

test("test coverage is unknown for quoted paths containing whitespace", () => {
  const summary = summarizeTestCoverage('node --test "test folder/example.test.js"', [
    "test/example.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
});

test("test coverage is unknown for unparsed positional Node test arguments", () => {
  const summary = summarizeTestCoverage("node --test $TEST_FILE", [
    "test/example.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
});


test("Node test sharding is reported as unknown file coverage", () => {
  const summary = summarizeTestCoverage("node --test --test-shard=1/3", [
    "test/a.test.js",
    "test/b.test.js",
    "test/c.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
});

test("Node failed-test reruns are reported as unknown file coverage", () => {
  const summary = summarizeTestCoverage("node --test --test-rerun-failures=failures.json", [
    "test/a.test.js",
    "test/b.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
});


test("test coverage does not interpret the npm test command as a directory path", () => {
  const summary = summarizeTestCoverage("npm test", [
    "test/example.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
});


test("bounded test inventory failures carry an explicit partial-evidence code", async () => {
  let caught;
  try {
    await discoverTestFiles(
      "test",
      async () => [{ type: "dir", path: "test/nested" }],
      { maxDirectories: 1 }
    );
  } catch (error) {
    caught = error;
  }

  assert.equal(caught?.code, "TEST_INVENTORY_LIMIT");
});


test("test coverage is unknown when a Node option consumes a JavaScript module path", () => {
  const summary = summarizeTestCoverage(
    "node --test --import test/setup.mjs",
    ["test/setup.mjs", "test/example.test.js"]
  );

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});


test("Node test sharding with underscore option aliases is unknown file coverage", () => {
  const summary = summarizeTestCoverage("node --test --test_shard=1/2", [
    "test/a.test.js",
    "test/b.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
});

test("obsolete experimental TypeScript-strip option does not imply valid automatic coverage", () => {
  const summary = summarizeTestCoverage("node --test --no-experimental-strip-types", [
    "test/a.test.js",
    "test/b.test.ts"
  ]);

  assert.equal(summary.discovery, "unknown");
});

test("the Node 24 no-strip-types flag excludes TypeScript from automatic discovery", () => {
  const summary = summarizeTestCoverage("node --test --no-strip-types", [
    "test/a.test.js",
    "test/b.test.ts"
  ]);

  assert.deepEqual(summary.selectedTestFiles, ["test/a.test.js"]);
});


test("automatic Node discovery reports spec candidates that Node will not execute by default", () => {
  const summary = summarizeTestCoverage("node --test", [
    "test/standard.test.js",
    "tests/legacy.spec.js"
  ]);

  assert.deepEqual(summary, {
    discovery: "automatic",
    discoveredTestFiles: ["test/standard.test.js", "tests/legacy.spec.js"],
    selectedTestFiles: ["test/standard.test.js"],
    unselectedTestFiles: ["tests/legacy.spec.js"]
  });
});


test("audit report lists spec candidates omitted by automatic Node discovery", () => {
  const report = buildAuditReport({
    checkedAt: "2026-11-04T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Pages",
      status: "ok",
      visibility: "public",
      visibilityPrivate: false,
      defaultBranch: "main",
      rootEntries: ["package.json", "test", "src"],
      manifestStatus: "ok",
      manifestSummary: {
        version: "0.1.0",
        nodeEngine: "24.22.2",
        packageLockPresent: true,
        hasTestScript: true,
        hasPreflightScript: false,
        hasLicenseVerification: false,
        hasLockVerification: false,
        buildTargets: [],
        verificationTargets: [],
        releaseMayPublish: false
      },
      testInventoryStatus: "ok",
      testSummary: {
        discovery: "automatic",
        discoveredTestFiles: ["test/standard.test.js", "tests/legacy.spec.js"],
        selectedTestFiles: ["test/standard.test.js"],
        unselectedTestFiles: ["tests/legacy.spec.js"]
      }
    }]
  });

  assert.match(report, /files not selected=tests\/legacy\.spec\.js/);
});


test("recursive test discovery rejects absolute and drive-qualified roots", async () => {
  await assert.rejects(
    discoverTestFiles("/test", async () => []),
    /repository-relative path/
  );
  await assert.rejects(
    discoverTestFiles("C:/test", async () => []),
    /repository-relative path/
  );
});


test("test coverage is unknown when an extensionless module follows a Node option", () => {
  const summary = summarizeTestCoverage(
    "node --test --require test/setup",
    ["test/setup/helper.test.js", "test/real.test.js"]
  );

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});


test("test coverage is unknown when NODE_OPTIONS is assigned inside the package script", () => {
  const summary = summarizeTestCoverage(
    'NODE_OPTIONS="--test-shard=1/2" node --test',
    ["test/a.test.js", "test/b.test.js"]
  );

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});


test("test coverage is unknown for case-insensitive NODE_OPTIONS assignments", () => {
  const summary = summarizeTestCoverage(
    'node_options="--test-shard=1/2" node --test',
    ["test/a.test.js", "test/b.test.js"]
  );

  assert.equal(summary.discovery, "unknown");
});


test("test coverage is unknown when a Node loader path appears before --test", () => {
  const summary = summarizeTestCoverage(
    "node --import ./test/setup.mjs --test",
    ["test/setup.mjs", "test/real.test.js"]
  );

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});

test("test coverage is unknown when an extensionless Node loader path appears before --test", () => {
  const summary = summarizeTestCoverage(
    "node --require test/setup --test",
    ["test/setup/helper.test.js", "test/real.test.js"]
  );

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});




test("test coverage does not mistake an npm argument for the Node executable", () => {
  const summary = summarizeTestCoverage("npm test -- --test", [
    "test/a.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});

test("test coverage does not mistake a wrapped tool argument for Node test discovery", () => {
  const summary = summarizeTestCoverage("npx custom-runner --test", [
    "test/a.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});

test("Node explicit TypeScript test files are unknown when type stripping is disabled", () => {
  const summary = summarizeTestCoverage(
    "node --test --no-strip-types test/example.test.ts",
    ["test/example.test.ts"]
  );

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});


test("test coverage does not classify a non-Node executable with --test as Node discovery", () => {
  const summary = summarizeTestCoverage("custom-runner --test", [
    "test/a.test.js"
  ]);

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});


test("test coverage is unknown when a pre-test Node option is supplied with an equals value", () => {
  const summary = summarizeTestCoverage(
    "node --import=./test/setup.mjs --test",
    ["test/setup.mjs", "test/actual.test.js"]
  );

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});


test("Node explicit TypeScript test is unknown when no-strip-types follows the file", () => {
  const summary = summarizeTestCoverage(
    "node --test test/example.test.ts --no-strip-types",
    ["test/example.test.ts"]
  );

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});


test("Node automatic discovery excludes hidden files and hidden directories", () => {
  const summary = summarizeTestCoverage("node --test", [
    "test/.hidden.test.js",
    "test/.hidden/inner.js",
    "test/visible.test.js"
  ]);

  assert.deepEqual(summary, {
    discovery: "automatic",
    discoveredTestFiles: [
      "test/.hidden.test.js",
      "test/.hidden/inner.js",
      "test/visible.test.js"
    ],
    selectedTestFiles: ["test/visible.test.js"],
    unselectedTestFiles: ["test/.hidden.test.js", "test/.hidden/inner.js"]
  });
});


test("self-hosted workflows only execute pull requests from the owner and audit trusted main-branch events", async () => {
  const workflow = await readFile(
    new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url),
    "utf8"
  );
  const auditJobStart = workflow.indexOf("\n  audit:\n");
  assert.notEqual(auditJobStart, -1);
  const testJob = workflow.slice(workflow.indexOf("  test:\n"), auditJobStart);
  const auditJob = workflow.slice(auditJobStart);

  assert.match(testJob, /github\.event_name == 'pull_request'/);
  assert.match(testJob, /github\.event\.pull_request\.user\.login == 'conz20'/);
  assert.match(testJob, /github\.event_name == 'workflow_dispatch'/);
  assert.match(testJob, /github\.actor == 'conz20'/);
  assert.match(testJob, /github\.ref == 'refs\/heads\/main'/);

  assert.match(auditJob, /github\.event_name == 'schedule'/);
  assert.match(auditJob, /github\.event_name == 'workflow_dispatch'/);
  assert.match(auditJob, /github\.actor == 'conz20'/);
  assert.match(auditJob, /github\.ref == 'refs\/heads\/main'/);
  assert.match(auditJob, /BRIGHTDESK_ECOSYSTEM_READ:/);
  assert.match(auditJob, /persist-credentials: false/);
  assert.match(auditJob, /GITHUB_STEP_SUMMARY/);
  assert.match(auditJob, /cat brightdesk-audit-report\.md/);
  assert.doesNotMatch(auditJob, /actions\/upload-artifact@/);
});


test("GitHub primary rate limits are reported as errors, not access restrictions", async () => {
  const response = new Response(
    JSON.stringify({ message: "API rate limit exceeded for this token" }),
    { status: 403, headers: { "x-ratelimit-remaining": "0" } }
  );

  assert.equal(await classifyGitHubResponse(response), "rate-limited");
});

test("GitHub secondary rate limits are reported distinctly from access restrictions", async () => {
  const response = new Response(
    JSON.stringify({ message: "You have exceeded a secondary rate limit" }),
    { status: 403, headers: { "retry-after": "60" } }
  );

  assert.equal(await classifyGitHubResponse(response), "rate-limited");
});

test("ordinary GitHub permission failures remain inaccessible", async () => {
  const response = new Response(
    JSON.stringify({ message: "Resource not accessible by integration" }),
    { status: 403 }
  );

  assert.equal(await classifyGitHubResponse(response), "inaccessible");
});

test("portfolio inventory records the current 13-public and 16-private visibility split", () => {
  assert.deepEqual(
    REPOSITORIES.map((repository) => [repository.name, repository.private]),
    [
      ["Brightdesk-suite", false],
      ["Brightdesk-AI", true],
      ["Brightdesk-Pages", false],
      ["Brightdesk-Sheets", false],
      ["Brightdesk-Decks", false],
      ["Brightdesk-Notes", true],
      ["Brightdesk-Database", false],
      ["Brightdesk-Forms", false],
      ["Brightdesk-Lists", true],
      ["Brightdesk-Planner", false],
      ["Brightdesk-To-Do", false],
      ["Brightdesk-Workspace", false],
      ["Brightdesk-Design-System", false],
      ["Brightdesk-Fonts", true],
      ["Brightdesk-Localization", true],
      ["Brightdesk-Engine", true],
      ["Brightdesk-Common-Libs", true],
      ["Brightdesk-Common-Actions", true],
      ["Brightdesk-Developer-Tools", true],
      ["Brightdesk-Extensions", false],
      ["Brightdesk-Wiki", false],
      ["Brightdesk-Release-Tools", true],
      ["Brightdesk-Resource-Delivery", true],
      ["Brightdesk-Services", true],
      ["Brightdesk-Type-Preview", true],
      ["Brightdesk-Assets", false],
      ["Brightdesk-Printing", true],
      ["Brightdesk-Voice", true],
      ["Brightdesk-Archives", true]
    ]
  );
  assert.equal(REPOSITORIES.filter(repository => !repository.private).length, 13);
  assert.equal(REPOSITORIES.filter(repository => repository.private).length, 16);
});

test("portfolio Rust matrix gates on a configured read-only credential and checks out pinned target refs", async () => {
  const workflow = await readFile(
    new URL("../.github/workflows/portfolio-rust-validation.yml", import.meta.url),
    "utf8"
  );
  const preflight = workflow.split("\n  preflight:\n")[1]?.split("\n  validate:\n")[0];
  assert.ok(preflight, "the repository-access preflight job must exist");
  assert.match(preflight, /BRIGHTDESK_ECOSYSTEM_READ/);
  assert.match(preflight, /Dedicated read-only portfolio credential is configured/);
  assert.doesNotMatch(preflight, /\/commits\/\$ref/);
  assert.doesNotMatch(preflight, /\b(?:curl|gh api)\b/i);

  const checkout = workflow.split("      - id: portfolio_checkout\n")[1]?.split("\n      - id: portfolio_access\n")[0];
  assert.ok(checkout, "each matrix job must check out its pinned repository ref");
  assert.match(checkout, /repository: conz20\/\$\{\{\s*matrix\.project\s*\}\}/);
  assert.match(checkout, /ref: \$\{\{\s*matrix\.ref\s*\}\}/);
  assert.match(checkout, /token: \$\{\{\s*secrets\.BRIGHTDESK_ECOSYSTEM_READ\s*\}\}/);
  assert.match(checkout, /persist-credentials: false/);
  const matrix = workflow.split("        include:\\n")[1]?.split("\\n    steps:")[0];
  assert.ok(matrix, "the portfolio validation matrix must exist");
  for (const target of [
    "Brightdesk-Pages|35c404f7c821920c3af2bbbbf5430e07290f3440",
    "Brightdesk-Sheets|05a2ba57ec3270cc28c2d80793311bd6a0427cf2",
    "Brightdesk-Decks|5f4e4299f0cbf88c675afffbead61ff5683ce462",
    "Brightdesk-Notes|ed7f09674a7ec3a61382be740b11ac46e050fe9e",
    "Brightdesk-Database|0b107f0e890d3f80f20bc6ac118a77351082e295",
    "Brightdesk-Forms|9b4ad89f3fdeac272d2b65560176563cfbc3968",
    "Brightdesk-Lists|main",
    "Brightdesk-Planner|main",
    "Brightdesk-To-Do|main",
    "Brightdesk-Workspace|main",
    "Brightdesk-suite|main"
  ]) {
    assert.ok(matrix.includes(target), "portfolio matrix must include " + target);
  }
  assert.match(workflow, /validate:\n\s+needs: preflight/);
  assert.match(workflow, /cancel-in-progress:\s*true/);
});

test("portfolio Rust verification uses current Rust rollout PR heads and live main refs", async () => {
  const workflow = await readFile(
    new URL("../.github/workflows/portfolio-rust-validation.yml", import.meta.url),
    "utf8"
  );
  const matrix = workflow.split("        include:\n")[1]?.split("\n    steps:")[0];
  assert.ok(matrix, "the portfolio matrix must exist");

  const expectedTargets = {
    "Brightdesk-Pages": "35c404f7c821920c3af2bbbbf5430e07290f3440",
    "Brightdesk-Sheets": "05a2ba57ec3270cc28c2d80793311bd6a0427cf2",
    "Brightdesk-Decks": "5f4e4299f0cbf88c675afffbead61ff5683ce462",
    "Brightdesk-Notes": "ed7f09674a7ec3a61382be740b11ac46e050fe9e",
    "Brightdesk-Database": "0b107f0e890d3f80f20bc6ac118a77351082e295",
    "Brightdesk-Forms": "9b4ad89f3fdeac272d2b99b2972779be8fb8e937",
    "Brightdesk-Lists": "main",
    "Brightdesk-Planner": "main",
    "Brightdesk-To-Do": "main",
    "Brightdesk-Workspace": "main",
    "Brightdesk-suite": "main"
  };

  const expectedNativeTestFiles = {
    "Brightdesk-Pages": "tests/rust-engine.test.js",
    "Brightdesk-Sheets": "tests/rust-engine.test.js",
    "Brightdesk-Decks": "tests/rust-engine.test.js",
    "Brightdesk-Notes": "tests/rust-engine.test.js",
    "Brightdesk-Database": "tests/rust-engine.test.js",
    "Brightdesk-Forms": "tests/rust-engine.test.js",
    "Brightdesk-Lists": "tests/rust-engine.test.mjs tests/embedding-bridge.test.js",
    "Brightdesk-Planner": "tests/rust-engine.test.mjs tests/embedding-bridge.test.js",
    "Brightdesk-To-Do": "tests/rust-engine.test.mjs tests/embedding-bridge.test.js",
    "Brightdesk-Workspace": "tests/rust-engine.test.mjs tests/embedding-bridge.test.js"
  };

  const lines = matrix.split("\n");
  for (const [project, ref] of Object.entries(expectedTargets)) {
    const projectLine = lines.findIndex(line => line.trim() === "- project: " + project);
    assert.notEqual(projectLine, -1, project + " must be in the portfolio matrix");
    const refLine = lines.slice(projectLine + 1, projectLine + 4)
      .find(line => line.trim().startsWith("ref:"));
    assert.equal(refLine?.trim(), "ref: " + ref, project + " must use its reviewed immutable target");
    const nativeTestLine = lines.slice(projectLine + 1, projectLine + 5)
      .find(line => line.trim().startsWith("native_test_files:"));
    if (expectedNativeTestFiles[project]) {
      assert.equal(
        nativeTestLine?.trim(),
        "native_test_files: " + expectedNativeTestFiles[project],
        project + " must run test files that exist at its selected ref"
      );
    } else {
      assert.equal(nativeTestLine, undefined, project + " uses the complete npm test suite");
    }
  }
  assert.equal(lines.filter(line => line.trim().startsWith("- project:")).length, 11);
  assert.match(workflow, /cancel-in-progress:\s*true/);
});

test("runs the full read-only portfolio audit on owner-authored pull requests", async () => {
  const workflow = await readFile(new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url), "utf8");
  const auditJob = workflow.split("\n  audit:\n")[1];
  assert.ok(auditJob, "the read-only audit job must exist");

  const auditGate = auditJob.split("\n    needs: test")[0];
  assert.ok(
    auditGate.includes("(github.event_name == 'pull_request' && github.event.pull_request.user.login == 'conz20')"),
    "owner-authored pull requests must run the full inventory audit"
  );
  assert.ok(auditGate.includes("github.event_name == 'schedule'"));
  assert.ok(auditGate.includes("github.event_name == 'workflow_dispatch'"));

  assert.ok(auditJob.includes("BRIGHTDESK_ECOSYSTEM_READ: ${{ secrets.BRIGHTDESK_ECOSYSTEM_READ }}"));
  assert.ok(auditJob.includes("GITHUB_TOKEN: ${{ github.token }}"));
});

test("writes the private audit report to the workflow summary after failure without using artifact storage", async () => {
  const workflow = await readFile(new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url), "utf8");
  const auditJob = workflow.split("\n  audit:\n")[1];
  assert.ok(auditJob, "the read-only audit job must exist");

  const summaryStep = auditJob.split("- name: Add private audit report to workflow summary")[1];
  assert.ok(summaryStep, "the private workflow summary step must exist");
  assert.ok(
    summaryStep.indexOf("if: always()") >= 0 && summaryStep.indexOf("if: always()") < summaryStep.indexOf("run:"),
    "the report must be retained even when the audit command fails"
  );
  assert.ok(summaryStep.includes("GITHUB_STEP_SUMMARY"), "the report must be written to this private workflow run's summary");
  assert.ok(summaryStep.includes("cat brightdesk-audit-report.md"), "the complete report must be preserved when present");
  assert.ok(summaryStep.includes("if [[ -s brightdesk-audit-report.md ]]"), "a missing report must be handled safely");
  assert.doesNotMatch(auditJob, /actions\/upload-artifact@/, "the workflow summary must not consume artifact quota");
});

test("inventories repositories without package.json and leaves test verification for manual review", () => {
  const summary = summarizeNonNodeRepository([
    "Cargo.toml",
    "Cargo.lock",
    "README.md",
    "crates"
  ]);

  assert.equal(summary.manifestStatus, "not-applicable");
  assert.equal(summary.testInventoryStatus, "manual-review-required");
  assert.deepEqual(summary.projectFiles, ["Cargo.toml", "Cargo.lock"]);
  assert.equal(summary.testCommand, null);
  assert.match(summary.reason, /no test command is inferred or executed/i);

  const report = buildAuditReport({
    checkedAt: "2026-11-13T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Engine",
      status: "ok",
      rootEntries: ["Cargo.toml", "Cargo.lock", "README.md"],
      ...summary
    }]
  });
  assert.match(report, /Brightdesk-Engine\*\* — ok/);
  assert.match(report, /test inventory status=manual-review-required/);
  assert.doesNotMatch(report, /Brightdesk-Engine.*missing/);
});

test("recursive Git tree inventory includes regular test files but excludes symlinks and submodules", () => {
  const result = summarizeGitTreeTestFiles({
    truncated: false,
    tree: [
      { path: "test/a.test.js", mode: "100644", type: "blob" },
      { path: "tests/legacy.spec.js", mode: "100755", type: "blob" },
      { path: "test/link.test.js", mode: "120000", type: "blob" },
      { path: "test/submodule.test.js", mode: "160000", type: "commit" },
      { path: "src/ordinary.js", mode: "100644", type: "blob" },
      { path: "test/nested", mode: "040000", type: "tree" }
    ]
  });

  assert.deepEqual(result, {
    status: "ok",
    testFiles: ["test/a.test.js", "tests/legacy.spec.js"]
  });
});

test("recursive Git tree inventory excludes embedded product snapshots when requested", () => {
  const result = summarizeGitTreeTestFiles({
    truncated: false,
    tree: [
      { path: "tests/suite.test.js", mode: "100644", type: "blob" },
      { path: "apps/pages/test/pages.test.js", mode: "100644", type: "blob" },
      { path: "packages/ui/__tests__/storage.test.js", mode: "100644", type: "blob" },
      { path: "Brightdesk-Pages/tests/copied.test.js", mode: "100644", type: "blob" },
      { path: "Brightdesk-Database/tests/copied.test.js", mode: "100644", type: "blob" }
    ]
  }, {
    excludeTopLevelDirectories: ["Brightdesk-Pages", "Brightdesk-Database"]
  });

  assert.deepEqual(result, {
    status: "ok",
    testFiles: [
      "apps/pages/test/pages.test.js",
      "packages/ui/__tests__/storage.test.js",
      "tests/suite.test.js"
    ]
  });
});


test("recursive Git tree truncation remains partial rather than claiming complete test inventory", () => {
  const result = summarizeGitTreeTestFiles({
    truncated: true,
    tree: [{ path: "test/visible.test.js", mode: "100644", type: "blob" }]
  });

  assert.equal(result.status, "partial");
  assert.deepEqual(result.testFiles, []);
  assert.match(result.reason, /truncated/i);
});

test("recursive Git tree inventory rejects unsafe paths and malformed entries", () => {
  assert.throws(() => summarizeGitTreeTestFiles({
    truncated: false,
    tree: [{ path: "../escape.test.js", mode: "100644", type: "blob" }]
  }), /safe repository-relative path/i);

  assert.throws(() => summarizeGitTreeTestFiles({
    truncated: false,
    tree: [{ path: "test/example.test.js", mode: "100644" }]
  }), /invalid Git tree entry/i);
});




test("the full ecosystem audit fails for missing, inaccessible, partial, or erroneous repositories", () => {
  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok"
  }));

  assert.equal(hasAuditFailures(complete), false);
  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-AI" ? { ...item, status: "inaccessible" } : item
  )), true);
  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-suite" ? { ...item, status: "partial" } : item
  )), true);
  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-suite" ? { ...item, status: "error" } : item
  )), true);
  assert.equal(hasAuditFailures(complete.slice(1)), true);
});

test("incomplete manifest or test-tree evidence fails but known manual review remains a warning", () => {
  const complete = REPOSITORIES.map(repository => ({ name: repository.name, status: "ok" }));

  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-Pages" ? { ...item, testInventoryStatus: "partial" } : item
  )), true);

  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-Engine"
      ? { ...item, manifestStatus: "not-applicable", testInventoryStatus: "manual-review-required" }
      : item
  )), false);

  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-suite"
      ? {
          ...item,
          testInventoryStatus: "ok",
          testSummary: {
            discovery: "unknown",
            discoveredTestFiles: [],
            selectedTestFiles: [],
            unselectedTestFiles: []
          }
        }
      : item
  )), true);
});

test("reviewed Suite composite command maps Node globs and Vitest include/exclude patterns", () => {
  const command = "node --test tests/*.test.js test/*.test.mjs && vitest run";
  const config = `
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    include: [
      'packages/**/*.{test,spec}.js',
      'apps/**/*.{test,spec}.js'
    ],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      'Brightdesk-Workspace/**',
      'Brightdesk-Forms/**'
    ]
  }
});
`;
  const summary = summarizeCompositeTestCoverage(command, [
    "tests/root.test.js",
    "tests/nested/nested.test.js",
    "test/root.test.mjs",
    "packages/core/math.test.js",
    "apps/pages/page.spec.js",
    "packages/dist/ignored.test.js",
    "apps/database/node_modules/ignored.test.js",
    "apps/pages/ordinary.js"
  ], config, "a503c856fc59e7be4c6da6a2f316024f68e56b06");

  assert.equal(summary.discovery, "profiled");
  assert.deepEqual(summary.selectedTestFiles, [
    "apps/pages/page.spec.js",
    "packages/core/math.test.js",
    "test/root.test.mjs",
    "tests/root.test.js"
  ]);
  assert.deepEqual(summary.unselectedTestFiles, [
    "apps/database/node_modules/ignored.test.js",
    "packages/dist/ignored.test.js",
    "tests/nested/nested.test.js"
  ]);
});

test("Suite composite coverage stays unknown for unreviewed commands or dynamic Vitest patterns", () => {
  const config = "export default defineConfig({ test: { include: process.env.TEST_GLOB } });";
  assert.equal(
    summarizeCompositeTestCoverage("node --test && vitest run", ["tests/a.test.js"], config, "a503c856fc59e7be4c6da6a2f316024f68e56b06").discovery,
    "unknown"
  );
  assert.equal(
    summarizeCompositeTestCoverage(
      "node --test tests/*.test.js test/*.test.mjs && vitest run",
      ["tests/a.test.js"],
      config,
      "a503c856fc59e7be4c6da6a2f316024f68e56b06"
    ).discovery,
    "unknown"
  );
});

test("audit snapshot resolves one immutable commit and tree from the selected default branch", () => {
  const snapshot = resolveAuditSnapshot("main", {
    sha: "a".repeat(40),
    commit: { tree: { sha: "b".repeat(40) } }
  });

  assert.deepEqual(snapshot, {
    defaultBranch: "main",
    commitSha: "a".repeat(40),
    treeSha: "b".repeat(40)
  });
});

test("audit snapshot rejects missing, malformed, or unsafe commit and tree identifiers", () => {
  for (const [branch, payload] of [
    ["", { sha: "a".repeat(40), commit: { tree: { sha: "b".repeat(40) } } }],
    ["main", null],
    ["main", { sha: "not-a-sha", commit: { tree: { sha: "b".repeat(40) } } }],
    ["main", { sha: "a".repeat(40), commit: { tree: { sha: "not-a-sha" } } }],
    ["main", { sha: "a".repeat(40), commit: {} }]
  ]) {
    assert.throws(() => resolveAuditSnapshot(branch, payload), /immutable commit snapshot/i);
  }
});

test("Suite composite coverage rejects a changed Vitest config blob even when the extracted patterns look familiar", () => {
  const config = `
export default defineConfig({
  test: {
    include: ['packages/**/*.{test,spec}.js', 'apps/**/*.{test,spec}.js'],
    exclude: ['**/node_modules/**', '**/dist/**', 'Brightdesk-Workspace/**', 'Brightdesk-Forms/**']
  }
});
`;
  const summary = summarizeCompositeTestCoverage(
    "node --test tests/*.test.js test/*.test.mjs && vitest run",
    ["tests/a.test.js", "packages/core/example.test.js"],
    config,
    "c".repeat(40)
  );

  assert.equal(summary.discovery, "unknown");
  assert.deepEqual(summary.selectedTestFiles, []);
});

