import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  APPLICATIONS,
  REPOSITORIES,
  classifyHttpResult,
  classifyGitHubResponse,
  getGitHubRetryDelayMs,
  isGitHubRetryDelaySafeForInstallationToken,
  GITHUB_INSTALLATION_TOKEN_LIFETIME_MS,
  GITHUB_INSTALLATION_TOKEN_SAFETY_BUFFER_MS,
  buildAuditReport,
  normalizeInventory,
  summarizeManifest,
  summarizeTestCoverage,
  discoverTestFiles,
  selectTestDirectories,
  NOT_CREATED,
  PLANNED_REPOSITORIES,
  selectAuditCredential,
  shouldScanRepositoryTree,
  summarizeNonNodeRepository,
  hasAuditFailures,
  summarizeArchiveState,
  summarizeArchiveRefCoverage,
  classifyArchiveAuditStatus,
  nextGitHubApiPage,
  summarizeLanguageInventory,
  summarizePullRequestPage,
  summarizePullRequestInventory,
  classifyAdobeBoundaryEvidence,
  summarizeReadmeEvidence,
  summarizeAuditRun,
  summarizeGitHubRequestFailure
} from "../scripts/audit-core.mjs";

test("language inventory covers repository source files while excluding generated trees", () => {
  const summary = summarizeLanguageInventory([
    "src/app.js", "src/types.d.ts", "native/lib.rs", "scripts/check.ps1",
    "docs/guide.md", "package.json", "node_modules/pkg/index.js", "target/debug/out.rs"
  ]);
  assert.deepEqual(summary.languages.map(({ name, files }) => [name, files]), [
    ["JavaScript", 1], ["TypeScript", 1], ["Rust", 1], ["PowerShell", 1]
  ]);
  assert.deepEqual(summary.formats.map(({ name, files }) => [name, files]), [
    ["Markdown", 1], ["JSON", 1]
  ]);
  assert.equal(summary.filesScanned, 6);
});

test("Adobe policy evidence separates permitted references from dependency, installer and runtime risks", () => {
  const result = classifyAdobeBoundaryEvidence([
    { path: "README.md", content: "Adobe Creative Suite is a secondary workflow reference only." },
    { path: "apps/wiki/index.html", content: "<p>Adobe is a design workflow reference only.</p>" },
    { path: "package.json", content: JSON.stringify({ dependencies: { "@adobe/acrobat": "^1.0.0" } }) },
    { path: "src/launch.mjs", content: 'spawn("Photoshop.exe", ["--open", filePath]);' },
    { path: "installer/windows/app.nsi", content: 'ExecWait "AcrobatSetup.exe /quiet"' },
    { path: "installer/mac-welcome.txt", content: "Adobe application setup is not required." }
  ]);

  assert.equal(result.filesScanned, 6);
  assert.equal(result.overall, "review-required");
  assert.deepEqual(result.findings.map(({ path, classification }) => [path, classification]), [
    ["README.md", "permitted-reference"],
    ["apps/wiki/index.html", "permitted-reference"],
    ["package.json", "dependency-declaration"],
    ["src/launch.mjs", "runtime-launch-candidate"],
    ["installer/windows/app.nsi", "installer-content-candidate"],
    ["installer/mac-welcome.txt", "installer-content-candidate"]
  ]);
});

test("Adobe text in source without a launch or dependency signal stays a review candidate", () => {
  const result = classifyAdobeBoundaryEvidence([
    { path: "src/help.mjs", content: 'const guide = "Adobe Creative Suite is a reference point";' }
  ]);
  assert.equal(result.overall, "review-required");
  assert.equal(result.findings[0].classification, "source-reference-needs-review");
});

test("Adobe audit does not claim compliance when it finds no references", () => {
  const result = classifyAdobeBoundaryEvidence([
    { path: "package.json", content: '{"name":"brightdesk-product","dependencies":{"electron":"45.2.1"}}' }
  ]);
  assert.equal(result.overall, "no-matches-in-scanned-files");
  assert.equal(result.compliance, "not-certified");
});


test("Adobe-controlled dependency URLs in lockfiles are treated as dependency evidence", () => {
  const result = classifyAdobeBoundaryEvidence([{
    path: "package-lock.json",
    content: JSON.stringify({
      packages: {
        "": { name: "brightdesk-product" },
        "node_modules/pdf-helper": {
          name: "pdf-helper",
          resolved: "https://registry.adobe.com/pdf-helper.tgz"
        }
      }
    })
  }]);
  assert.equal(result.overall, "review-required");
  assert.equal(result.findings[0].classification, "dependency-declaration");
});


test("Adobe-controlled package source URLs in Yarn and pnpm lockfiles are dependency evidence", () => {
  const yarn = classifyAdobeBoundaryEvidence([{
    path: "yarn.lock",
    content: 'pdf-helper@^1.0.0:\\n  resolved "https://packages.adobe.com/pdf-helper.tgz"\\n'
  }]);
  const pnpm = classifyAdobeBoundaryEvidence([{
    path: "pnpm-lock.yaml",
    content: '  pdf-helper:\\n    resolution: {tarball: https://registry.adobe.com/pdf-helper.tgz}\\n'
  }]);

  assert.equal(yarn.findings[0].classification, "dependency-declaration");
  assert.equal(pnpm.findings[0].classification, "dependency-declaration");
  assert.equal(yarn.overall, "review-required");
  assert.equal(pnpm.overall, "review-required");
});


test("Adobe boundary file selection includes Electron runtime entry points and bounded scan limits", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.match(source, /main\|preload\|native-engine/);
  assert.match(source, /ADOBE_AUDIT_FILE_LIMIT = 1024/);
  assert.match(source, /MAX_ADOBE_EVIDENCE_BLOB_BYTES = 1_000_000/);
  assert.match(source, /MAX_ADOBE_TOTAL_EVIDENCE_BYTES = 32 \* 1_000_000/);
});

test("the live portfolio scan is wired to the immutable commit tree and reads candidate blobs", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.match(source, /inspectPinnedPortfolioTree/);
  assert.match(source, /auditSnapshot\.treeSha/);
  assert.match(source, /\/git\/blobs\//);
  assert.match(source, /blobStatus === "rate-limited"/);
  assert.match(source, /Stopped reading evidence blobs after GitHub rate-limit or abuse protection was detected/);
  assert.match(source, /summarizeLanguageInventory/);
  assert.match(source, /classifyAdobeBoundaryEvidence/);
});

test("the approved portfolio contains exactly the ten fixed applications", () => {
  assert.deepEqual(APPLICATIONS.map((item) => item.name), [
    "Pages", "Sheets", "Decks", "Notes", "Database", "Forms",
    "Lists", "Planner", "To Do", "Workspace"
  ]);
  assert.equal(APPLICATIONS.length, 10);
});

test("all ten approved applications map to existing repositories", () => {
  const inventory = normalizeInventory([]);
  assert.deepEqual(APPLICATIONS.map((item) => item.name), [
    "Pages", "Sheets", "Decks", "Notes", "Database", "Forms",
    "Lists", "Planner", "To Do", "Workspace"
  ]);
  assert.deepEqual(APPLICATIONS.map((item) => item.repository), [
    "Brightdesk-Pages", "Brightdesk-Sheets", "Brightdesk-Decks", "Brightdesk-Notes",
    "Brightdesk-Database", "Brightdesk-Forms", "Brightdesk-Lists", "Brightdesk-Planner",
    "Brightdesk-To-Do", "Brightdesk-Workspace"
  ]);
  assert.deepEqual(inventory.applications.filter((item) => item.status === "repository-not-created"), []);
});

test("unknown or duplicate repository results are rejected", () => {
  assert.throws(() => normalizeInventory([{ name: "Brightdesk-Mail", status: "ok" }]), /unknown repository/);
  assert.throws(() => normalizeInventory([
    { name: "Brightdesk-Pages", status: "ok" },
    { name: "Brightdesk-Pages", status: "ok" }
  ]), /duplicate repository/);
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
    engines: { node: "26.14.0" },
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
    nodeEngine: "26.14.0",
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

test("README evidence records the exact blob SHA and keeps semantic review manual", () => {
  const content = [
    "# Brightdesk Pages",
    "",
    "Create and edit documents locally.",
    "",
    "## Privacy",
    "Customer documents stay on the device."
  ].join("\n");
  const sha = "a".repeat(40);
  const summary = summarizeReadmeEvidence({
    path: "README.md",
    sha,
    content
  });

  assert.deepEqual(summary, {
    status: "captured",
    path: "README.md",
    blobSha: sha,
    byteLength: new TextEncoder().encode(content).length,
    lineCount: 6,
    title: "Brightdesk Pages",
    headingCount: 2,
    semanticReviewStatus: "manual-review-required"
  });
});

test("README evidence rejects a different path, invalid blob SHA and empty content", () => {
  assert.throws(() => summarizeReadmeEvidence({
    path: "docs/README.md",
    sha: "a".repeat(40),
    content: "# Not the root README"
  }), /root README\.md/);
  assert.throws(() => summarizeReadmeEvidence({
    path: "README.md",
    sha: "not-a-git-blob-sha",
    content: "# Brightdesk"
  }), /40-character Git blob SHA/);
  assert.throws(() => summarizeReadmeEvidence({
    path: "README.md",
    sha: "a".repeat(40),
    content: " \n "
  }), /non-empty text/);
});

test("README evidence fetch is pinned to the inspected commit and is required in live results", async () => {
  const auditSource = await readFile(
    new URL("../scripts/audit.mjs", import.meta.url),
    "utf8"
  );
  assert.match(auditSource, /\/contents\/README\.md\?ref=/);
  assert.match(auditSource, /summarizeReadmeEvidence/);
  assert.match(auditSource, /readmeEvidence/);

  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    readmeEvidence: { status: "captured" }
  }));
  assert.equal(hasAuditFailures(complete), false);

  const incomplete = structuredClone(complete);
  incomplete[0].readmeEvidence = { status: "inaccessible" };
  assert.equal(hasAuditFailures(incomplete), true);
});

test("audit report records README blob identity without treating semantic review as passed", () => {
  const sha = "b".repeat(40);
  const report = buildAuditReport({
    checkedAt: "2026-12-08T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Pages",
      status: "ok",
      visibility: "public",
      defaultBranch: "main",
      rootEntries: ["README.md", "package.json"],
      readmeEvidence: {
        status: "captured",
        path: "README.md",
        blobSha: sha,
        byteLength: 256,
        lineCount: 18,
        title: "Brightdesk Pages",
        headingCount: 4,
        semanticReviewStatus: "manual-review-required"
      }
    }]
  });

  assert.match(report, new RegExp("README blob=README\\.md@" + sha));
  assert.match(report, /README bytes=256/);
  assert.match(report, /README lines=18/);
  assert.match(report, /README title=Brightdesk Pages/);
  assert.match(report, /README semantic review=manual-review-required/);
});
 
test("audit report explicitly leaves Actions, Checks and commit-status evidence uncollected", () => {
  const report = buildAuditReport({
    checkedAt: "2026-12-08T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Pages",
      status: "ok",
      visibility: "public",
      defaultBranch: "main",
      rootEntries: ["README.md"]
    }]
  });

  assert.match(report, /Workflow runs, jobs, steps and logs: not collected \(Actions: read not requested\)/);
  assert.match(report, /Commit check-runs: not collected \(Checks: read not requested\)/);
  assert.match(report, /Legacy commit-status contexts: not collected \(Commit statuses: read not requested\)/);
  assert.match(report, /Evidence note: A PR head\/base SHA is not evidence that its CI checks passed/);
  assert.match(report, /Pull request inventory: delegated to the existing Project #4 daily monitor; not collected by this source audit/);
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
        nodeEngine: "26.14.0",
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
  assert.match(report, /Node.js=26.14.0/);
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
        nodeEngine: "26.14.0",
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
        nodeEngine: "26.14.0",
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
        nodeEngine: "26.14.0",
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


test("workflow text normalisation handles Windows CRLF line endings", () => {
  const windowsWorkflow = "jobs:\r\n  test:\r\n  audit:\r\n";
  const normalizedWorkflow = windowsWorkflow.replace(/\r\n/g, "\n");
  assert.notEqual(normalizedWorkflow.indexOf("\n  audit:\n"), -1);
});


test("audit workflows run on hosted runners and keep cross-repository access owner-gated", async () => {
  const workflow = (await readFile(
    new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url),
    "utf8"
  )).replace(/\r\n/g, "\n");
  const auditJobStart = workflow.indexOf("\n  audit:\n");
  assert.notEqual(auditJobStart, -1);
  const testJob = workflow.slice(workflow.indexOf("  test:\n"), auditJobStart);
  const auditJob = workflow.slice(auditJobStart);

  assert.ok(workflow.includes("runs-on: ubuntu-latest"));
  assert.ok(!workflow.includes("self-hosted"));
  assert.ok(testJob.includes("github.event_name == 'pull_request'"));
  assert.ok(testJob.includes("github.event.pull_request.user.login == github.repository_owner"));
  assert.ok(testJob.includes("github.event_name == 'workflow_dispatch'"));
  assert.ok(testJob.includes("github.actor == github.repository_owner"));

  assert.ok(!auditJob.includes("github.event_name == 'pull_request'"));
  assert.ok(!workflow.match(/^\s*schedule:/m));
  assert.ok(auditJob.includes("github.event_name == 'workflow_dispatch'"));
  assert.ok(auditJob.includes("github.actor == github.repository_owner"));
  assert.ok(auditJob.includes("BRIGHTDESK_ECOSYSTEM_READ:"));
  assert.ok(auditJob.includes("GITHUB_TOKEN: ${{ github.token }}"));
  assert.ok(workflow.includes("BRIGHTDESK_ECOSYSTEM_TOKEN_ISSUED_AT_MS"));
  assert.ok(auditJob.includes("persist-credentials: false"));
  assert.ok(auditJob.includes("GITHUB_STEP_SUMMARY"));
  assert.ok(!auditJob.includes("actions/upload-artifact@"));

  const repositoriesStart = auditJob.indexOf("          repositories: |");
  assert.ok(auditJob.includes("permission-contents: read"));
  assert.ok(!auditJob.includes("permission-pull-requests: read"));
  assert.ok(!auditJob.includes("permission-issues: read"));
  const permissionsStart = auditJob.indexOf("          permission-contents: read", repositoriesStart);
  assert.ok(repositoriesStart >= 0 && permissionsStart > repositoriesStart);
  const requestedRepositories = auditJob
    .slice(repositoriesStart, permissionsStart)
    .split("\n")
    .slice(1)
    .map(line => line.trim())
    .filter(Boolean);
  assert.deepEqual(
    requestedRepositories,
    REPOSITORIES.filter(repository => repository.name !== "Brightdesk-AI")
      .map(repository => repository.name)
  );
});


test("GitHub retry delay honours Retry-After seconds", () => {
  assert.equal(getGitHubRetryDelayMs(new Headers({ "retry-after": "3" }), 1_000), 3_000);
});

test("GitHub retry delay honours the primary rate-limit reset timestamp", () => {
  assert.equal(getGitHubRetryDelayMs(new Headers({
    "x-ratelimit-remaining": "0",
    "x-ratelimit-reset": "110"
  }), 10_000), 100_000);
});

test("GitHub retry delay preserves primary reset periods longer than 50 minutes", () => {
  const now = 1_000_000;
  const reset = Math.floor(now / 1_000) + 60 * 60;
  assert.equal(getGitHubRetryDelayMs(new Headers({
    "x-ratelimit-remaining": "0",
    "x-ratelimit-reset": String(reset)
  }), now), 60 * 60 * 1_000);
});

test("GitHub Retry-After values are not shortened to the old 50-minute cap", () => {
  assert.equal(getGitHubRetryDelayMs(new Headers({ "retry-after": "9999" }), 0), 9_999_000);
  assert.equal(
    getGitHubRetryDelayMs(new Headers({ "retry-after": "999999999" }), 0),
    2_147_483_647
  );
});
test("GitHub primary reset waits are honoured up to the safe installation-token window", () => {
  assert.equal(getGitHubRetryDelayMs(new Headers({
    "x-ratelimit-remaining": "0",
    "x-ratelimit-reset": "1000"
  }), 0), 1_000_000);
});

test("GitHub retry delay uses a bounded fallback when headers are missing or invalid", () => {
  assert.equal(getGitHubRetryDelayMs(new Headers(), 0), 60_000);
  assert.equal(getGitHubRetryDelayMs(new Headers({ "retry-after": "not-a-delay" }), 0, 12_000), 12_000);
  assert.equal(getGitHubRetryDelayMs(new Headers({ "x-ratelimit-remaining": "0", "x-ratelimit-reset": "not-a-time" }), 0), 60_000);
});
test("GitHub retry waits stay inside the remaining installation-token lifetime", () => {
  const issuedAt = 1_000_000;
  const now = issuedAt + 10 * 60 * 1_000;
  const remainingSafeWindow = GITHUB_INSTALLATION_TOKEN_LIFETIME_MS -
    GITHUB_INSTALLATION_TOKEN_SAFETY_BUFFER_MS - (now - issuedAt);

  assert.equal(remainingSafeWindow, 40 * 60 * 1_000);
  assert.equal(isGitHubRetryDelaySafeForInstallationToken(remainingSafeWindow, issuedAt, now), true);
  assert.equal(isGitHubRetryDelaySafeForInstallationToken(remainingSafeWindow + 1, issuedAt, now), false);
  assert.equal(isGitHubRetryDelaySafeForInstallationToken(50 * 60 * 1_000, issuedAt, now), false);
  assert.equal(isGitHubRetryDelaySafeForInstallationToken(1, Number.NaN, now), false);
  assert.equal(isGitHubRetryDelaySafeForInstallationToken(-1, issuedAt, now), false);
  assert.equal(isGitHubRetryDelaySafeForInstallationToken(1, issuedAt, issuedAt - 1), false);
});

test("live audit rejects unsafe installation-token waits before sleeping or retrying", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  const requestStart = source.indexOf("async function request(");
  const requestEnd = source.indexOf("let githubRateLimitDetected", requestStart);
  assert.ok(requestStart >= 0 && requestEnd > requestStart);
  const requestBody = source.slice(requestStart, requestEnd);
  const safetyGuard = requestBody.indexOf("if (!isGitHubRetryDelaySafeForInstallationToken(retryDelayMs, ecosystemTokenIssuedAtMs))");
  const wait = requestBody.indexOf("await new Promise(resolve => setTimeout(resolve, retryDelayMs))");
  const retry = requestBody.lastIndexOf("return scheduleGitHubRequest(url, requestHeaders)");
  assert.ok(safetyGuard >= 0 && wait > safetyGuard && retry > wait);
  assert.match(requestBody.slice(safetyGuard, wait), /return response;/);
});

test("GitHub primary rate limits are reported distinctly from access restrictions", async () => {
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

test("all 29 repositories use their verified visibility and distinct archive role", () => {
  assert.equal(REPOSITORIES.length, 29);
  const expectedPublic = new Set([
    "Brightdesk-suite", "Brightdesk-Pages", "Brightdesk-Sheets", "Brightdesk-Decks",
    "Brightdesk-Database", "Brightdesk-Forms", "Brightdesk-Planner", "Brightdesk-To-Do",
    "Brightdesk-Workspace", "Brightdesk-Design-System", "Brightdesk-Extensions",
    "Brightdesk-Wiki", "Brightdesk-Assets"
  ]);
  for (const repository of REPOSITORIES) {
    assert.equal(repository.private, !expectedPublic.has(repository.name), repository.name);
  }
  const archive = REPOSITORIES.find(repository => repository.name === "Brightdesk-Archives");
  assert.equal(archive?.purpose, "archive");
  assert.equal(archive?.private, true);
  const resourceDelivery = REPOSITORIES.find(repository => repository.name === "Brightdesk-Resource-Delivery");
  assert.equal(resourceDelivery?.purpose, "shared-infrastructure");
  assert.equal(resourceDelivery?.private, true);
  assert.equal(REPOSITORIES.filter(repository => repository.purpose === "application").length, 10);
});


test("the audit inventory covers all 29 repositories and keeps the ten-product boundary", () => {
  const names = REPOSITORIES.map(repository => repository.name);
  assert.equal(REPOSITORIES.length, 29);
  assert.equal(APPLICATIONS.length, 10);
  assert.deepEqual(NOT_CREATED, []);
  assert.deepEqual(PLANNED_REPOSITORIES, []);
  for (const name of [
    "Brightdesk-suite", "Brightdesk-AI",
    "Brightdesk-Pages", "Brightdesk-Sheets", "Brightdesk-Decks", "Brightdesk-Notes",
    "Brightdesk-Database", "Brightdesk-Forms", "Brightdesk-Lists", "Brightdesk-Planner",
    "Brightdesk-To-Do", "Brightdesk-Workspace",
    "Brightdesk-Design-System", "Brightdesk-Fonts", "Brightdesk-Localization",
    "Brightdesk-Engine", "Brightdesk-Common-Libs", "Brightdesk-Common-Actions",
    "Brightdesk-Developer-Tools", "Brightdesk-Extensions", "Brightdesk-Wiki",
    "Brightdesk-Release-Tools", "Brightdesk-Resource-Delivery", "Brightdesk-Services", "Brightdesk-Type-Preview",
    "Brightdesk-Assets", "Brightdesk-Printing", "Brightdesk-Voice", "Brightdesk-Archives"
  ]) assert.ok(names.includes(name), name + " must be present in the repository inventory");
  assert.equal(REPOSITORIES.filter(item => item.purpose === "shared-infrastructure").length, 14);
  assert.equal(REPOSITORIES.filter(item => item.purpose === "supporting").length, 2);
  assert.equal(REPOSITORIES.filter(item => item.purpose === "archive").length, 1);
  assert.equal(REPOSITORIES.find(item => item.name === "Brightdesk-Archives")?.purpose, "archive");
});

test("Archive is excluded from recursive tree scans while all other repositories remain inspectable", async () => {
  for (const repository of REPOSITORIES) {
    assert.equal(
      shouldScanRepositoryTree(repository.name),
      repository.name !== "Brightdesk-Archives",
      repository.name
    );
  }
  assert.throws(() => shouldScanRepositoryTree(""), /non-empty string/);

  const auditSource = await readFile(
    new URL("../scripts/audit.mjs", import.meta.url),
    "utf8"
  );
  assert.match(auditSource, /shouldScanRepositoryTree\(repo\.name\)/);
});

test("Archive readiness summary verifies the 29-entry manifest and reports disabled backups honestly", () => {
  const manifest = {
    schema_version: 1,
    portfolio: "Brightdesk",
    repository_count: 29,
    archive_repository: "conz20/Brightdesk-Archives",
    archive_visibility: "private",
    owner: "conz20",
    baseline_status: "pending",
    continuous_backup_status: "not_configured",
    repositories: REPOSITORIES.map(repository => ({
      name: repository.name,
      full_name: "conz20/" + repository.name,
      expected_visibility: repository.private ? "private" : "public",
      backup_status: "not_started"
    })),
    backup_automation_proposal: {
      status: "merged_to_main_not_configured_not_activated"
    },
    archive_self_recovery: {
      status: "implemented_not_configured_not_activated",
      last_verified_recovery: null
    }
  };
  const status = [
    "# Brightdesk Backup and Protection Status",
    "**Portfolio:** 29 repositories total — 28 working repositories plus Brightdesk-Archives",
    "No full mirror, private recovery release, remote asset read-back or restore is currently verified."
  ].join("\\n");

  const summary = summarizeArchiveState(JSON.stringify(manifest), status);
  assert.equal(summary.status, "ok");
  assert.equal(summary.repositoryCount, 29);
  assert.equal(summary.workingRepositoryCount, 28);
  assert.equal(summary.manifestComplete, true);
  assert.equal(summary.mirrorAutomation, "manifest_records_merged_not_configured_or_activated");
  assert.equal(summary.selfRecovery, "manifest_records_implemented_not_configured_or_activated");
  assert.equal(summary.manifestRecordsAllBackupsVerified, false);
  assert.equal(summary.manifestRecordsArchiveSelfRecoveryVerified, false);
  assert.equal(summary.independentBackupVerification, "not_performed");
  assert.equal(summary.independentArchiveRecoveryVerification, "not_performed");
});

test("Archive manifest rejects incorrect full names and expected visibility values", () => {
  const manifest = {
    schema_version: 1,
    portfolio: "Brightdesk",
    repository_count: 29,
    archive_repository: "conz20/Brightdesk-Archives",
    archive_visibility: "private",
    owner: "conz20",
    repositories: REPOSITORIES.map(repository => ({
      name: repository.name,
      full_name: "conz20/" + repository.name,
      expected_visibility: repository.private ? "private" : "public",
      backup_status: "not_started"
    }))
  };
  const status = [
    "**Portfolio:** 29 repositories total — 28 working repositories plus Brightdesk-Archives"
  ].join("\\n");
  const wrongFullName = structuredClone(manifest);
  wrongFullName.repositories[0].full_name = "another-owner/Brightdesk-suite";
  assert.equal(summarizeArchiveState(JSON.stringify(wrongFullName), status).manifestComplete, false);
  const wrongVisibility = structuredClone(manifest);
  wrongVisibility.repositories[0].expected_visibility = "private";
  assert.equal(summarizeArchiveState(JSON.stringify(wrongVisibility), status).manifestComplete, false);
  const wrongArchiveVisibility = { ...manifest, archive_visibility: "public" };
  assert.equal(summarizeArchiveState(JSON.stringify(wrongArchiveVisibility), status).manifestComplete, false);
});

test("manifest verification fields remain claims and never become independent backup or restore proof", () => {
  const manifest = {
    schema_version: 1,
    portfolio: "Brightdesk",
    repository_count: 29,
    archive_repository: "conz20/Brightdesk-Archives",
    archive_visibility: "private",
    owner: "conz20",
    repositories: REPOSITORIES.map(repository => ({
      name: repository.name,
      full_name: "conz20/" + repository.name,
      expected_visibility: repository.private ? "private" : "public",
      backup_status: repository.name === "Brightdesk-Archives" ? "not_started" : "verified",
      last_verified_backup: repository.name === "Brightdesk-Archives" ? null : "2026-11-29T00:00:00Z"
    })),
    backup_automation_proposal: { status: "active" },
    archive_self_recovery: {
      status: "verified",
      last_verified_recovery: "2026-11-29T00:00:00Z"
    }
  };
  const status = "**Portfolio:** 29 repositories total — 28 working repositories plus Brightdesk-Archives";
  const summary = summarizeArchiveState(JSON.stringify(manifest), status);
  assert.equal(summary.status, "ok");
  assert.equal(summary.manifestRecordsAllBackupsVerified, true);
  assert.equal(summary.manifestRecordsArchiveSelfRecoveryVerified, true);
  assert.equal(summary.selfRecovery, "manifest_records_verified");
  assert.equal(summary.independentBackupVerification, "not_performed");
  assert.equal(summary.independentArchiveRecoveryVerification, "not_performed");
  assert.match(summary.reason, /owner-recorded claims/);
  assert.match(summary.reason, /not independently checked/);
});

test("Archive readiness fails closed for wrong repository counts, missing repositories, or malformed manifests", () => {
  const manifest = {
    schema_version: 1,
    portfolio: "Brightdesk",
    repository_count: 29,
    archive_repository: "conz20/Brightdesk-Archives",
    owner: "conz20",
    repositories: REPOSITORIES.map(repository => ({ name: repository.name }))
  };
  const status = "No full mirror, private recovery release, remote asset read-back or restore is currently verified.";
  assert.equal(summarizeArchiveState(JSON.stringify({ ...manifest, repository_count: 28 }), status).status, "incomplete");
  assert.equal(summarizeArchiveState(JSON.stringify({ ...manifest, repositories: manifest.repositories.slice(1) }), status).manifestComplete, false);
  assert.equal(summarizeArchiveState("{", status).status, "error");
});

test("the auditor reads Archive readiness documents from the pinned Archive commit", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.match(source, /repo\.name === "Brightdesk-Archives"/);
  assert.match(source, /ARCHIVE-MANIFEST\.json/);
  assert.match(source, /BACKUP-STATUS\.md/);
  assert.match(source, /auditSnapshot\.commitSha/);
  assert.match(source, /summarizeArchiveState/);
  assert.match(source, /summarizeArchiveRefCoverage/);
  assert.ok(source.includes('/Brightdesk-Archives/git/matching-refs/archive/'));
  assert.ok(source.includes('readAllMatchingRefs(sourcePath + "heads"'));
  assert.ok(source.includes('readAllMatchingRefs(sourcePath + "tags"'));
  assert.match(source, /archiveSummary:\s*\{/);
  assert.match(source, /liveRefCoverage/);
});

test("Archive report labels manifest status as claims and states independent verification was not performed", () => {
  const archiveSummary = {
    status: "ok",
    repositoryCount: 29,
    workingRepositoryCount: 28,
    mirrorAutomation: "manifest_records_active",
    selfRecovery: "manifest_records_active",
    manifestRecordsAllBackupsVerified: true,
    manifestRecordsArchiveSelfRecoveryVerified: true,
    independentBackupVerification: "not_performed",
    independentArchiveRecoveryVerification: "not_performed",
    reason: "The manifest is complete. Backup and recovery fields are owner-recorded claims; this auditor has not independently checked copied Git objects, refs, private recovery assets, checksums, or a fresh restore."
  };
  const report = buildAuditReport({
    checkedAt: "2026-11-29T00:00:00.000Z",
    tokenConfigured: true,
    results: [{
      name: "Brightdesk-Archives",
      status: "ok",
      archiveSummary
    }]
  });
  assert.match(report, /Brightdesk-Archives.*ok/);
  assert.match(report, /repositories=29/);
  assert.match(report, /working repositories=28/);
  assert.match(report, /manifest-recorded 28-repository backup claim=yes/);
  assert.match(report, /independent backup verification=not_performed/);
  assert.match(report, /manifest-recorded Archive self-recovery claim=yes/);
  assert.match(report, /independent Archive restore verification=not_performed/);
  assert.match(report, /owner-recorded claims/);
});

test("Archive audit report distinguishes live ref parity from independent backup and restore verification", () => {
  const archiveSummary = {
    status: "ok",
    repositoryCount: 29,
    workingRepositoryCount: 28,
    mirrorAutomation: "manifest_records_merged_not_configured_or_activated",
    selfRecovery: "manifest_records_implemented_not_configured_or_activated",
    manifestRecordsAllBackupsVerified: false,
    manifestRecordsArchiveSelfRecoveryVerified: false,
    independentBackupVerification: "not_performed",
    independentArchiveRecoveryVerification: "not_performed",
    liveRefCoverage: {
      status: "incomplete",
      repositoryCount: 28,
      checkedRepositoryCount: 28,
      verifiedRepositoryCount: 0,
      repositories: [
        {
          name: "Brightdesk-Pages",
          status: "incomplete",
          sourceRefCount: 3,
          matchedRefCount: 0,
          missingRefs: ["refs/heads/main"],
          mismatchedRefs: [],
          reason: "Stable Archive refs are missing."
        }
      ],
      reason: "One or more source or Archive ref lists could not be read, or one or more current branch/tag refs are missing or point to a different object SHA."
    },
    reason: "Manifest values are owner-recorded claims only."
  };
  const report = buildAuditReport({
    checkedAt: "2026-11-29T00:00:00.000Z",
    tokenConfigured: true,
    results: [{ name: "Brightdesk-Archives", status: "ok", archiveSummary }]
  });
  assert.match(report, /live current branch\/tag ref parity=incomplete/);
  assert.match(report, /source repositories checked=28\/28/);
  assert.match(report, /repositories with exact ref\/SHA matches=0/);
  assert.match(report, /live ref parity Brightdesk-Pages=incomplete/);
  assert.match(report, /missing refs=refs\/heads\/main/);
  assert.match(report, /independent Git-object\/checksum\/restore verification=not_performed/);
});

test("the auditor defaults to conz20 and never falls back to a generic token for other repositories", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.match(source, /const owner = process\.env\.GITHUB_OWNER \?\? "conz20"/);
  assert.match(source, /const token = process\.env\.BRIGHTDESK_ECOSYSTEM_READ \|\| ""/);
  assert.match(source, /const currentRepositoryToken = process\.env\.GITHUB_TOKEN \|\| ""/);
  assert.doesNotMatch(source, /BRIGHTDESK_ECOSYSTEM_READ\s*\|\|\s*process\.env\.GITHUB_TOKEN/);
});

test("only Brightdesk-AI uses its workflow-scoped token; other repositories require the dedicated read-only credential", () => {
  assert.equal(selectAuditCredential("Brightdesk-AI", {
    currentRepositoryToken: "workflow-token",
    ecosystemToken: "ecosystem-read-token"
  }), "workflow-token");
  assert.equal(selectAuditCredential("Brightdesk-Pages", {
    currentRepositoryToken: "workflow-token",
    ecosystemToken: "ecosystem-read-token"
  }), "ecosystem-read-token");
  assert.equal(selectAuditCredential("Brightdesk-Archives", {
    currentRepositoryToken: "workflow-token",
    ecosystemToken: ""
  }), "");
});

test("Brightdesk-AI never falls back to the cross-repository credential", () => {
  assert.equal(selectAuditCredential("Brightdesk-AI", {
    currentRepositoryToken: "",
    ecosystemToken: "ecosystem-read-token"
  }), "");
});

test("non-Node repositories remain inventoried and require manual test review without guessed commands", () => {
  const result = summarizeNonNodeRepository(["Cargo.toml", "Cargo.lock", "README.md", "src"]);
  assert.equal(result.manifestStatus, "not-applicable");
  assert.equal(result.testInventoryStatus, "manual-review-required");
  assert.equal(result.testCommand, null);
});

test("the complete audit gate fails closed when any repository is not verified", () => {
  const complete = REPOSITORIES.map(repository => ({ name: repository.name, status: "ok" }));
  assert.equal(hasAuditFailures(complete), false);
  assert.equal(hasAuditFailures(complete.slice(1)), true);
  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-Archives" ? { ...item, status: "inaccessible" } : item
  )), true);
});


test("the audit gate fails closed for incomplete source scans and review-required Adobe findings", () => {
  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    languageInventoryStatus: "ok",
    adobeBoundaryStatus: "targeted",
    adobeBoundary: { overall: "no-matches-in-scanned-files", candidateFiles: 0, omittedFiles: 0 }
  }));
  assert.equal(hasAuditFailures(complete), false);
  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-Pages" ? { ...item, languageInventoryStatus: "partial" } : item
  )), true);
  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-Sheets" ? { ...item, adobeBoundaryStatus: "partial" } : item
  )), true);
  assert.equal(hasAuditFailures(complete.map(item =>
    item.name === "Brightdesk-Decks"
      ? { ...item, adobeBoundary: { overall: "review-required" } }
      : item
  )), true);
});

test("live Archive ref coverage requires exact stable ref names and object SHAs for every current branch and tag", () => {
  const repository = "Brightdesk-Pages";
  const sourceRefs = [
    { ref: "refs/heads/main", object: { sha: "a".repeat(40) } },
    { ref: "refs/heads/release/0.1.0", object: { sha: "b".repeat(40) } },
    { ref: "refs/tags/v0.1.0", object: { sha: "c".repeat(40) } }
  ];
  const archiveRefs = [
    { ref: "refs/archive/Brightdesk-Pages/heads/main", object: { sha: "a".repeat(40) } },
    { ref: "refs/archive/Brightdesk-Pages/heads/release/0.1.0", object: { sha: "b".repeat(40) } },
    { ref: "refs/archive/Brightdesk-Pages/tags/v0.1.0", object: { sha: "c".repeat(40) } },
    { ref: "refs/archive/Brightdesk-Pages/snapshots/run-1/heads/main", object: { sha: "d".repeat(40) } },
    { ref: "refs/archive/Brightdesk-Pages/heads/removed-old-branch", object: { sha: "e".repeat(40) } }
  ];

  const summary = summarizeArchiveRefCoverage(repository, sourceRefs, archiveRefs);
  assert.equal(summary.status, "all_current_refs_match");
  assert.equal(summary.sourceRefCount, 3);
  assert.equal(summary.matchedRefCount, 3);
  assert.deepEqual(summary.missingRefs, []);
  assert.deepEqual(summary.mismatchedRefs, []);
  assert.equal(summary.staleArchiveRefCount, 1);
  assert.equal(summary.snapshotRefCount, 1);
  assert.equal(summary.independentBackupVerification, "not_performed");
  assert.equal(summary.restoreVerification, "not_performed");
});

test("live Archive ref coverage reports a missing branch and a mismatched tag separately", () => {
  const repository = "Brightdesk-Sheets";
  const sourceRefs = [
    { ref: "refs/heads/main", object: { sha: "a".repeat(40) } },
    { ref: "refs/heads/feature/new-grid", object: { sha: "b".repeat(40) } },
    { ref: "refs/tags/v0.1.0", object: { sha: "c".repeat(40) } }
  ];
  const archiveRefs = [
    { ref: "refs/archive/Brightdesk-Sheets/heads/main", object: { sha: "a".repeat(40) } },
    { ref: "refs/archive/Brightdesk-Sheets/tags/v0.1.0", object: { sha: "d".repeat(40) } }
  ];

  const summary = summarizeArchiveRefCoverage(repository, sourceRefs, archiveRefs);
  assert.equal(summary.status, "incomplete");
  assert.equal(summary.matchedRefCount, 1);
  assert.deepEqual(summary.missingRefs, ["refs/heads/feature/new-grid"]);
  assert.deepEqual(summary.mismatchedRefs, [{
    sourceRef: "refs/tags/v0.1.0",
    archiveRef: "refs/archive/Brightdesk-Sheets/tags/v0.1.0",
    expectedSha: "c".repeat(40),
    actualSha: "d".repeat(40)
  }]);
});

test("live Archive ref coverage never reports success when source refs are empty or malformed", () => {
  assert.equal(
    summarizeArchiveRefCoverage("Brightdesk-Lists", [], []).status,
    "incomplete"
  );
  assert.throws(
    () => summarizeArchiveRefCoverage("Brightdesk-Lists", [{ ref: "refs/heads/main" }], []),
    /valid object SHA/
  );
  assert.throws(
    () => summarizeArchiveRefCoverage("../Brightdesk-Lists", [], []),
    /repository name/
  );
});


test("Archive audit cannot report OK from a complete manifest without complete live ref parity", () => {
  const completeManifest = { status: "ok" };
  assert.equal(
    classifyArchiveAuditStatus(completeManifest, { status: "not_performed" }),
    "partial"
  );
  assert.equal(
    classifyArchiveAuditStatus(completeManifest, {
      status: "incomplete",
      repositoryCount: 28,
      checkedRepositoryCount: 28,
      verifiedRepositoryCount: 27
    }),
    "partial"
  );
  assert.equal(
    classifyArchiveAuditStatus(completeManifest, {
      status: "complete",
      repositoryCount: 28,
      checkedRepositoryCount: 28,
      verifiedRepositoryCount: 27
    }),
    "partial"
  );
  assert.equal(
    classifyArchiveAuditStatus(completeManifest, {
      status: "complete",
      repositoryCount: 28,
      checkedRepositoryCount: 28,
      verifiedRepositoryCount: 28
    }),
    "ok"
  );
  assert.equal(
    classifyArchiveAuditStatus({ status: "incomplete" }, {
      status: "complete",
      repositoryCount: 28,
      checkedRepositoryCount: 28,
      verifiedRepositoryCount: 28
    }),
    "partial"
  );
});


test("GitHub ref pagination follows only the API next link and stays on the official API host", () => {
  const next = nextGitHubApiPage(
    '<https://api.github.com/repos/conz20/Brightdesk-Pages/git/matching-refs/heads?page=2>; rel="next", ' +
    '<https://api.github.com/repos/conz20/Brightdesk-Pages/git/matching-refs/heads?page=4>; rel="last"'
  );
  assert.equal(next, "/repos/conz20/Brightdesk-Pages/git/matching-refs/heads?page=2");
  assert.equal(nextGitHubApiPage(null), null);
  assert.equal(nextGitHubApiPage('<https://api.github.com/repos/conz20/Brightdesk-Pages/git/matching-refs/heads?page=2>; rel="prev"'), null);
  assert.throws(
    () => nextGitHubApiPage('<https://attacker.example/repos/conz20/Brightdesk-Pages?page=2>; rel="next"'),
    /GitHub REST API/
  );
});


test("pull request inventory preserves every open PR and exact head/base refs", () => {
  const summary = summarizePullRequestInventory({
    open: [{
      number: 78,
      title: "Add archive read-only PR coverage",
      state: "open",
      draft: true,
      updated_at: "2026-12-02T06:00:00Z",
      merged_at: null,
      head: { ref: "feature/archive-pr-read", sha: "a".repeat(40) },
      base: { ref: "main", sha: "b".repeat(40) },
      html_url: "https://github.com/conz20/Brightdesk-Archives/pull/78"
    }],
    recentlyClosed: [{
      number: 77,
      title: "Record Archive diagnostic evidence",
      state: "closed",
      draft: false,
      updated_at: "2026-12-01T06:00:00Z",
      merged_at: "2026-12-01T06:01:00Z",
      head: { ref: "docs/archive-evidence", sha: "c".repeat(40) },
      base: { ref: "main", sha: "d".repeat(40) },
      html_url: "https://github.com/conz20/Brightdesk-Archives/pull/77"
    }]
  });

  assert.equal(summary.status, "ok");
  assert.equal(summary.openCount, 1);
  assert.equal(summary.recentlyClosedCount, 1);
  assert.deepEqual(summary.open[0], {
    number: 78,
    title: "Add archive read-only PR coverage",
    state: "open",
    draft: true,
    updatedAt: "2026-12-02T06:00:00Z",
    mergedAt: null,
    merged: false,
    headRef: "feature/archive-pr-read",
    headSha: "a".repeat(40),
    baseRef: "main",
    baseSha: "b".repeat(40),
    url: "https://github.com/conz20/Brightdesk-Archives/pull/78"
  });
  assert.equal(summary.recentlyClosed[0].merged, true);
  assert.equal(summary.recentlyClosed[0].headSha, "c".repeat(40));
});

test("pull request inventory rejects missing exact SHAs and duplicate PR numbers", () => {
  const base = {
    number: 1,
    title: "Test",
    state: "open",
    head: { ref: "feature/test", sha: "a".repeat(40) },
    base: { ref: "main", sha: "b".repeat(40) },
    html_url: "https://github.com/conz20/Brightdesk-Archives/pull/1"
  };
  assert.throws(() => summarizePullRequestInventory({
    open: [{ ...base, head: { ref: "feature/test" } }],
    recentlyClosed: []
  }), /exact 40-character head and base commit SHAs/);
  assert.throws(() => summarizePullRequestInventory({
    open: [base],
    recentlyClosed: [{ ...base, state: "closed" }]
  }), /duplicate pull request number/);
});

test("audit report distinguishes blocked PR retrieval from a genuine zero-PR result", () => {
  const empty = summarizePullRequestInventory({ open: [], recentlyClosed: [] });
  const report = buildAuditReport({
    checkedAt: "2026-12-02T00:00:00.000Z",
    tokenConfigured: true,
    results: [
      {
        name: "Brightdesk-Archives",
        status: "ok",
        pullRequestInventory: {
          status: "inaccessible",
          reason: "Pull Requests: read permission is not available to this token (HTTP 404)"
        }
      },
      { name: "Brightdesk-AI", status: "ok", pullRequestInventory: empty }
    ]
  });

  assert.match(report, /Brightdesk-Archives.*\n  - root README evidence=not-captured[^\n]*\n  - pull request inventory=inaccessible/);
  assert.match(report, /Brightdesk-AI.*\n  - root README evidence=not-captured[^\n]*\n  - pull requests: open=0; recently closed=0/);
  assert.doesNotMatch(report, /Brightdesk-Archives.*open=0/);
});

test("source audit delegates PR inventory to the existing Project #4 monitor", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.match(source, /existing Project #4 daily monitor/);
  assert.doesNotMatch(source, /inspectPullRequestInventory|readPullRequestPage|pullRequestInventory/);
  assert.doesNotMatch(source, /\/pulls\?/);
  assert.doesNotMatch(source, /\/search\/issues\?/);
});

test("AI audit workflow has no duplicate daily schedule", async () => {
  const workflow = await readFile(new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url), "utf8");
  assert.match(workflow, /workflow_dispatch:/);
  assert.doesNotMatch(workflow, /^\\s*schedule:/m);
});

test("AI source audit workflow requests only read-only Contents access", async () => {
  const workflow = await readFile(new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url), "utf8");
  const testJob = workflow.slice(workflow.indexOf("  test:"), workflow.indexOf("  audit:"));
  const auditJob = workflow.slice(workflow.indexOf("  audit:"));
  assert.match(auditJob, /permissions:[\s\S]*?contents: read/);
  assert.match(workflow, /permission-contents: read/);
  assert.doesNotMatch(workflow, /pull-requests:\s*read|permission-pull-requests:/);
  assert.doesNotMatch(workflow, /permission-[a-z-]+: write/);
  assert.doesNotMatch(workflow, /permission-(issues|checks|statuses|actions):/);
  assert.match(auditJob, /BRIGHTDESK_ECOSYSTEM_READ:/);
  assert.match(testJob, /contents: read/);
});

test("GitHub pagination also accepts the official Search API next link", () => {
  const next = nextGitHubApiPage(
    '<https://api.github.com/search/issues?q=repo%3Aconz20%2FBrightdesk-Archives%20is%3Apr%20is%3Aopen&page=2&per_page=100>; rel="next"'
  );
  assert.equal(next, "/search/issues?q=repo%3Aconz20%2FBrightdesk-Archives%20is%3Apr%20is%3Aopen&page=2&per_page=100");
  assert.throws(
    () => nextGitHubApiPage('<https://api.github.com/search/users?q=conz20&page=2>; rel="next"'),
    /GitHub REST API/
  );
});


test("a blocked pull request inventory makes the portfolio audit incomplete", () => {
  const results = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    pullRequestInventory: {
      status: "ok",
      openCount: 0,
      recentlyClosedCount: 0,
      open: [],
      recentlyClosed: []
    }
  }));
  const archive = results.find(repository => repository.name === "Brightdesk-Archives");
  archive.pullRequestInventory = {
    status: "inaccessible",
    reason: "Pull Requests: read permission is not available"
  };

  assert.equal(hasAuditFailures(results), true);
});

test("a successfully retrieved empty PR inventory is not itself an audit failure", () => {
  const results = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    pullRequestInventory: {
      status: "ok",
      openCount: 0,
      recentlyClosedCount: 0,
      open: [],
      recentlyClosed: []
    }
  }));

  assert.equal(hasAuditFailures(results), false);
});


test("ecosystem read token covers all 28 non-AI repositories with Contents read only", async () => {
  const workflow = await readFile(new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url), "utf8");
  const allowlist = workflow.split("          repositories: |")[1]?.split("          permission-contents: read")[0] ?? "";
  const requestedRepositories = allowlist.split("\n").slice(1).map(line => line.trim()).filter(Boolean);
  const expectedRepositories = REPOSITORIES
    .filter(repository => repository.name !== "Brightdesk-AI")
    .map(repository => repository.name);

  assert.deepEqual(requestedRepositories, expectedRepositories);
  assert.equal(requestedRepositories.length, 28);
  assert.ok(requestedRepositories.includes("Brightdesk-Archives"));
  assert.ok(requestedRepositories.includes("Brightdesk-Resource-Delivery"));
  assert.ok(workflow.includes("          permission-contents: read"));

  const tokenPermissions = workflow.slice(
    workflow.indexOf("Create short-lived read-only GitHub App token"),
    workflow.indexOf("Inspect approved Brightdesk repositories")
  );
  assert.doesNotMatch(tokenPermissions, /permission-(issues|pull-requests|contents): write/);
  assert.doesNotMatch(tokenPermissions, /permission-(issues|pull-requests): read/);

  const auditJob = workflow.slice(workflow.indexOf("  audit:"));
  assert.ok(auditJob.includes("      contents: read"));
  assert.doesNotMatch(auditJob, /      (issues|pull-requests):/);
  assert.equal(REPOSITORIES.length, 29);
});

test("optional Qwen macOS smoke tests are manual-only and require explicit cost acknowledgement", async () => {
  for (const filename of ["qwen-embedding-smoke.yml", "qwen-live-smoke.yml"]) {
    const workflow = await readFile(
      new URL("../.github/workflows/" + filename, import.meta.url),
      "utf8"
    );
    assert.match(workflow, /workflow_dispatch:/, filename);
    assert.match(workflow, /confirm_paid_macos_runner:/, filename);
    assert.match(workflow, /default: false/, filename);
    assert.match(workflow, /if: \$\{\{ inputs\.confirm_paid_macos_runner \}\}/, filename);
    assert.match(workflow, /runs-on: macos-26/, filename);
    assert.match(workflow, /node-version: ["']?26\.14\.0["']?/, filename);
    assert.doesNotMatch(workflow, /self-hosted|^  push:|^  pull_request:/m, filename);
  }
  const embeddingWorkflow = await readFile(
    new URL("../.github/workflows/qwen-embedding-smoke.yml", import.meta.url),
    "utf8"
  );
  assert.match(embeddingWorkflow, /toolchain: 1\.100\.1/);
});


test("Archive readiness responses classify rate limits before any further ref inspection", async () => {
  const core = await import("../scripts/audit-core.mjs");
  assert.equal(typeof core.classifyArchiveReadinessResponses, "function");

  const classifiedStatuses = [];
  const manifestResponse = new Response(
    JSON.stringify({ message: "API rate limit exceeded for this token" }),
    { status: 403, headers: { "x-ratelimit-remaining": "0" } }
  );
  const backupStatusResponse = new Response("backup status", { status: 200 });

  const result = await core.classifyArchiveReadinessResponses(
    manifestResponse,
    backupStatusResponse,
    async response => {
      classifiedStatuses.push(response.status);
      return response.status === 403 ? "rate-limited" : "ok";
    }
  );

  assert.deepEqual(classifiedStatuses, [403]);
  assert.equal(result.status, "rate-limited");
  assert.equal(result.manifestStatus, "rate-limited");
  assert.equal(result.statusStatus, "ok");
});

test("Archive readiness permission failures stay partial rather than being labelled rate-limits", async () => {
  const core = await import("../scripts/audit-core.mjs");
  assert.equal(typeof core.classifyArchiveReadinessResponses, "function");

  const result = await core.classifyArchiveReadinessResponses(
    new Response(JSON.stringify({ message: "Resource not accessible by integration" }), { status: 403 }),
    new Response("backup status", { status: 200 }),
    async response => response.status === 403 ? "inaccessible" : "ok"
  );

  assert.equal(result.status, "partial");
  assert.equal(result.manifestStatus, "inaccessible");
  assert.equal(result.statusStatus, "ok");
});

test("aggregate audit summary reports counts only and never exposes repository identities", () => {
  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    manifestStatus: "ok",
    testInventoryStatus: "ok",
    languageInventoryStatus: "ok",
    adobeBoundaryStatus: "targeted",
    adobeBoundary: { overall: "no-matches-in-scanned-files", candidateFiles: 0, omittedFiles: 0 },
    pullRequestInventory: { status: "ok", openCount: 0, recentlyClosedCount: 0 },
    readmeEvidence: { status: "captured" }
  }));
  const completeSummary = summarizeAuditRun(complete);
  assert.equal(completeSummary.repositoryCount, 29);
  assert.equal(completeSummary.auditStatus, "complete");
  assert.deepEqual(completeSummary.repositoryStatuses, { ok: 29 });
  assert.deepEqual(completeSummary.manifestStatuses, { ok: 29 });
  assert.deepEqual(completeSummary.testInventoryStatuses, { ok: 29 });
  assert.deepEqual(completeSummary.languageInventoryStatuses, { ok: 29 });
  assert.deepEqual(completeSummary.adobeBoundaryStatuses, { targeted: 29 });
  assert.deepEqual(completeSummary.pullRequestInventoryStatuses, { ok: 29 });
  assert.deepEqual(completeSummary.readmeEvidenceStatuses, { captured: 29 });

  const incomplete = complete.map((item, index) =>
    index === 0 ? { ...item, status: "not-checked", testInventoryStatus: "partial" } : item
  );
  const incompleteSummary = summarizeAuditRun(incomplete);
  assert.equal(incompleteSummary.auditStatus, "incomplete");
  assert.deepEqual(incompleteSummary.repositoryStatuses, { "not-checked": 1, ok: 28 });
  assert.deepEqual(incompleteSummary.testInventoryStatuses, { ok: 28, partial: 1 });

  const serialized = JSON.stringify(incompleteSummary);
  assert.doesNotMatch(serialized, /Brightdesk-|https?:\/\/|[a-f0-9]{40}|"repositoryName"\s*:|"repoName"\s*:|"title"\s*:|"url"\s*:|"sha"\s*:|"reason"\s*:|"path"\s*:/i);
  assert.equal(Object.keys(incompleteSummary).includes("repositories"), false);
});

test("the AI audit marks pull-request inventory as delegated rather than a missing result", () => {
  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    manifestStatus: "ok",
    testInventoryStatus: "ok",
    languageInventoryStatus: "ok",
    adobeBoundaryStatus: "targeted",
    adobeBoundary: { overall: "no-matches-in-scanned-files", candidateFiles: 0, omittedFiles: 0 },
    readmeEvidence: { status: "captured" }
  }));
  const summary = summarizeAuditRun(complete);
  assert.equal(summary.auditStatus, "complete");
  assert.deepEqual(summary.pullRequestInventoryStatuses, { delegated: 29 });
  assert.deepEqual(summary.pullRequestInventoryFailureCategories, {});
  assert.deepEqual(summary.pullRequestInventoryUnclassifiedPatterns, {});
});

test("not-checked repositories are not counted as additional rate-limit failures", () => {
  const stopped = REPOSITORIES.map((repository, index) => ({
    name: repository.name,
    status: index === 0 ? "rate-limited" : "not-checked",
    reason: index === 0
      ? "GitHub API rate limit exceeded"
      : "Skipped after GitHub API rate-limit or abuse protection was detected.",
    manifestStatus: "not-checked",
    testInventoryStatus: "not-checked",
    languageInventoryStatus: "not-checked",
    adobeBoundaryStatus: "not-checked",
    pullRequestInventory: { status: "not-checked" },
    readmeEvidence: { status: "not-captured" }
  }));
  const summary = summarizeAuditRun(stopped);
  assert.deepEqual(summary.repositoryFailureCategories, {
    "not-checked-after-prior-failure": REPOSITORIES.length - 1,
    "rate-limited": 1
  });
});

test("direct pull-request list pages validate complete immutable head and base evidence", () => {
  const pullRequest = {
    number: 42,
    state: "open",
    title: "Example private pull request",
    draft: true,
    head: { ref: "feature/example", sha: "a".repeat(40) },
    base: { ref: "main", sha: "b".repeat(40) },
    html_url: "https://github.com/example/private/pull/42"
  };
  const result = summarizePullRequestPage([pullRequest], "open");
  assert.equal(result.status, "ok");
  assert.equal(result.pullRequests.length, 1);
  assert.equal(result.pullRequests[0].number, 42);
  assert.equal(result.pullRequests[0].head.sha, "a".repeat(40));
  assert.equal(result.pullRequests[0].base.sha, "b".repeat(40));
});

test("direct pull-request list pages reject duplicate numbers, state mismatch and incomplete refs", () => {
  const makePull = (number, state = "open") => ({
    number,
    state,
    title: "Example",
    head: { ref: "feature", sha: "a".repeat(40) },
    base: { ref: "main", sha: "b".repeat(40) }
  });
  assert.equal(
    summarizePullRequestPage([makePull(1), makePull(1)], "open").status,
    "error"
  );
  assert.equal(
    summarizePullRequestPage([makePull(2, "closed")], "open").status,
    "error"
  );
  const missingBase = makePull(3);
  missingBase.base.sha = "invalid";
  assert.equal(summarizePullRequestPage([missingBase], "open").status, "error");
});

test("direct closed pull-request listing preserves merged_at status", () => {
  const summary = summarizePullRequestInventory({
    open: [],
    recentlyClosed: [{
      number: 9,
      state: "closed",
      title: "Merged example",
      head: { ref: "feature", sha: "a".repeat(40) },
      base: { ref: "main", sha: "b".repeat(40) },
      merged_at: "2026-12-08T00:00:00Z"
    }]
  });
  assert.equal(summary.recentlyClosed[0].merged, true);
});

test("direct pull-request list pages reject malformed payloads without leaking details", () => {
  for (const payload of [null, {}, "private", [null], [{ number: 1 }]]) {
    const result = summarizePullRequestPage(payload, "open");
    assert.equal(result.status, "error");
    assert.equal(typeof result.reason, "string");
    assert.doesNotMatch(result.reason, /https?:\/\/|private|Brightdesk/i);
  }
});

test("aggregate audit summary classifies PR inventory failures without exposing private reasons", () => {
  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    manifestStatus: "ok",
    testInventoryStatus: "ok",
    languageInventoryStatus: "ok",
    adobeBoundaryStatus: "targeted",
    adobeBoundary: { overall: "no-matches-in-scanned-files", candidateFiles: 0, omittedFiles: 0 },
    pullRequestInventory: { status: "ok", openCount: 0, recentlyClosedCount: 0 },
    readmeEvidence: { status: "captured" }
  }));
  const incomplete = complete.map((item, index) => {
    if (index === 0) return {
      ...item,
      pullRequestInventory: {
        status: "inaccessible",
        reason: "GitHub returned HTTP 404 while loading pull requests for Brightdesk-Private-Example"
      }
    };
    if (index === 1) return {
      ...item,
      pullRequestInventory: {
        status: "partial",
        reason: "GitHub Search API returned incomplete_results for Brightdesk-Private-Example"
      }
    };
    if (index === 2) return {
      ...item,
      pullRequestInventory: {
        status: "rate-limited",
        reason: "GitHub API rate limit exceeded for Brightdesk-Private-Example"
      }
    };
    if (index === 3) return {
      ...item,
      pullRequestInventory: {
        status: "error",
        reason: "GitHub Search API returned HTTP 422 for state=open pull requests"
      }
    };
    if (index === 4) return {
      ...item,
      pullRequestInventory: {
        status: "error",
        reason: "GitHub returned an unexpected Search API response for state=open pull requests"
      }
    };
    if (index === 5) return {
      ...item,
      pullRequestInventory: {
        status: "error",
        reason: "Pull request response validation failed: duplicate pull request number"
      }
    };
    if (index === 6) return {
      ...item,
      pullRequestInventory: {
        status: "error",
        reason: "Pull request response validation failed: pull request must have state open"
      }
    };
    if (index === 7) return {
      ...item,
      pullRequestInventory: {
        status: "error",
        reason: "Pull request response validation failed: pull request must have a title"
      }
    };
    if (index === 8) return {
      ...item,
      pullRequestInventory: {
        status: "error",
        reason: "Pull request response validation failed: pull request must include exact 40-character head and base commit SHAs"
      }
    };
    if (index === 9) return {
      ...item,
      pullRequestInventory: {
        status: "error",
        reason: "Pull request response validation failed: pull request must be an object"
      }
    };
    return item;
  });

  const summary = summarizeAuditRun(incomplete);
  assert.equal(summary.auditStatus, "incomplete");
  assert.deepEqual(summary.pullRequestInventoryFailureCategories, {
    "duplicate-number": 1,
    "invalid-record-shape": 1,
    "missing-head-base-sha": 1,
    "missing-title": 1,
    "not-found-or-hidden": 1,
    "rate-limited": 1,
    "request-rejected": 1,
    "search-incomplete": 1,
    "state-mismatch": 1,
    "unexpected-response": 1
  });

  const serialized = JSON.stringify(summary);
  assert.doesNotMatch(serialized, /Brightdesk-|Private-Example|HTTP 404|incomplete_results|rate limit exceeded|[a-f0-9]{40}|"reason"\s*:|"url"\s*:|"path"\s*:/i);
  assert.ok(!serialized.includes("https://"));
});

test("aggregate audit summary classifies Adobe scan gaps without exposing file or repository details", () => {
  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    manifestStatus: "ok",
    testInventoryStatus: "ok",
    languageInventoryStatus: "ok",
    adobeBoundaryStatus: "targeted",
    adobeBoundary: { overall: "no-matches-in-scanned-files", candidateFiles: 0, omittedFiles: 0 },
    pullRequestInventory: { status: "ok", openCount: 0, recentlyClosedCount: 0 },
    readmeEvidence: { status: "captured" }
  }));
  const incomplete = complete.map((item, index) => {
    if (index === 0) return {
      ...item,
      adobeBoundaryStatus: "partial",
      adobeBoundary: {
        overall: "not-scanned",
        reason: "The bounded Adobe evidence-file limit was reached in Brightdesk-Private-Example.",
        candidateFiles: 24,
        omittedFiles: 8
      }
    };
    if (index === 1) return {
      ...item,
      adobeBoundaryStatus: "partial",
      adobeBoundary: {
        overall: "not-scanned",
        reason: "Candidate evidence blob returned HTTP 403 for Brightdesk-Private-Example at src/private/config.json",
        candidateFiles: 48,
        omittedFiles: 32
      }
    };
    if (index === 2) return {
      ...item,
      adobeBoundaryStatus: "partial",
      adobeBoundary: {
        overall: "not-scanned",
        reason: "GitHub truncated the recursive tree response for Brightdesk-Private-Example.",
        candidateFiles: 70,
        omittedFiles: 50
      }
    };
    return item;
  });

  const summary = summarizeAuditRun(incomplete);
  assert.equal(summary.auditStatus, "incomplete");
  assert.deepEqual(summary.adobeBoundaryFailureCategories, {
    "blob-permission-denied": 1,
    "candidate-file-limit": 1,
    "tree-truncated": 1
  });
  assert.deepEqual(summary.adobeCandidateFileBands, {
    "0": 26,
    "1-16": 0,
    "17-32": 1,
    "33-64": 1,
    "65-plus": 1,
    "not-reported": 0
  });
  assert.deepEqual(summary.adobeOmittedFileBands, {
    "0": 26,
    "1-8": 1,
    "9-16": 0,
    "17-32": 1,
    "33-plus": 1,
    "not-reported": 0
  });

  const serialized = JSON.stringify(summary);
  assert.doesNotMatch(serialized, /Brightdesk-|Private-Example|src\/private|config\.json|HTTP 403|https?:\/\/|[a-f0-9]{40}|"reason"\s*:|"url"\s*:|"sha"\s*:|"path"\s*:/i);
});

test("live audit emits only a names-free aggregate summary marker for hosted diagnostics", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.match(source, /summarizeAuditRun\(results\)/);
  assert.match(source, /BRIGHTDESK_AUDIT_SUMMARY /);
  assert.match(source, /JSON\.stringify\(safeAuditSummary\)/);
  assert.match(source, /writeFile\("brightdesk-audit-report\.md", report, "utf8"\)/);
});


test("aggregate audit summary classifies one unclassified PR inventory failure", () => {
  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    manifestStatus: "ok",
    testInventoryStatus: "ok",
    languageInventoryStatus: "ok",
    adobeBoundaryStatus: "targeted",
    adobeBoundary: { overall: "no-matches-in-scanned-files", candidateFiles: 0, omittedFiles: 0 },
    pullRequestInventory: { status: "ok", openCount: 0, recentlyClosedCount: 0 },
    readmeEvidence: { status: "captured" }
  }));
  const incomplete = complete.map((item, index) => index === 0 ? {
    ...item,
    pullRequestInventory: {
      status: "error",
      reason: "A transient edge case was received from Brightdesk-Private-Example pull request #123 at https://api.github.com/repos/conz20/Brightdesk-Private-Example/pulls/123 using src/private/worker.mjs:44"
    }
  } : item);

  const summary = summarizeAuditRun(incomplete);
  assert.deepEqual(summary.pullRequestInventoryUnclassifiedPatterns, {
    "a transient edge case was received from [repository] pull request # at [url] using [path]": 1
  });
});

test("unclassified PR inventory patterns contain no repository, PR, URL or path identifiers", () => {
  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    manifestStatus: "ok",
    testInventoryStatus: "ok",
    languageInventoryStatus: "ok",
    adobeBoundaryStatus: "targeted",
    adobeBoundary: { overall: "no-matches-in-scanned-files", candidateFiles: 0, omittedFiles: 0 },
    pullRequestInventory: { status: "ok", openCount: 0, recentlyClosedCount: 0 },
    readmeEvidence: { status: "captured" }
  }));
  const incomplete = complete.map((item, index) => index === 0 ? {
    ...item,
    pullRequestInventory: {
      status: "error",
      reason: "A transient edge case was received from Brightdesk-Private-Example pull request #123 at https://api.github.com/repos/conz20/Brightdesk-Private-Example/pulls/123 using src/private/worker.mjs:44"
    }
  } : item);

  const serialized = JSON.stringify(summarizeAuditRun(incomplete));
  const privatePattern = new RegExp("Brightdesk-|Private-Example|#123|pulls/123|worker\\.mjs|https?:", "i");
  assert.doesNotMatch(serialized, privatePattern);
});


test("live portfolio inventory uses conservative REST pacing without PR search requests", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.match(source, /const minimumIntervalMs = 1_500/);
  assert.doesNotMatch(source, /search\/issues|\/pulls\?/);
  assert.match(source, /let githubRequestQueue = Promise\.resolve\(\)/);
  assert.match(source, /githubRequestQueue = pending\.then\(\(\) => undefined, \(\) => undefined\)/);
});


test("GitHub rate-limit diagnostics expose only endpoint stage and safe response metadata", async () => {
  const core = await import("../scripts/audit-core.mjs");
  assert.equal(typeof core.summarizeGitHubRequestFailure, "function");

  const primary = core.summarizeGitHubRequestFailure(
    new Response("{}", { status: 403, headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1796700000" } }),
    "rate-limited",
    "repository-metadata"
  );
  assert.deepEqual(primary, {
    stage: "repository-metadata",
    classification: "rate-limited",
    httpStatus: 403,
    rateLimitCause: "primary-rate-limit",
    remainingRequests: 0,
    retryAfterPresent: false
  });

  const secondary = core.summarizeGitHubRequestFailure(
    new Response("{}", { status: 403, headers: { "retry-after": "60", "x-ratelimit-remaining": "37" } }),
    "rate-limited",
    "pull-request-search"
  );
  assert.deepEqual(secondary, {
    stage: "pull-request-search",
    classification: "rate-limited",
    httpStatus: 403,
    rateLimitCause: "retry-after",
    remainingRequests: 37,
    retryAfterPresent: true
  });

  const serialized = JSON.stringify({ primary, secondary });
  assert.doesNotMatch(serialized, /conz20|Brightdesk-|Private-Example|1796700000|https?:/i);
});


test("aggregate summary records a safe metadata-stage rate-limit signature", async () => {
  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    manifestStatus: "ok",
    testInventoryStatus: "ok",
    languageInventoryStatus: "ok",
    adobeBoundaryStatus: "targeted",
    adobeBoundary: { overall: "no-matches-in-scanned-files", candidateFiles: 0, omittedFiles: 0 },
    pullRequestInventory: { status: "ok", openCount: 0, recentlyClosedCount: 0 },
    readmeEvidence: { status: "captured" }
  }));
  const helper = (await import("../scripts/audit-core.mjs")).summarizeGitHubRequestFailure;
  const evidence = helper(
    new Response("{}", { status: 403, headers: { "x-ratelimit-remaining": "0" } }),
    "rate-limited",
    "repository-metadata"
  );
  const incomplete = complete.map((item, index) => index === 0 ? {
    ...item,
    status: "rate-limited",
    requestFailureEvidence: evidence,
    pullRequestInventory: { status: "rate-limited" }
  } : item);
  const summary = summarizeAuditRun(incomplete);
  assert.deepEqual(summary.requestFailureEvidence, {
    "repository-metadata:http-403:primary-rate-limit:remaining-0:no-retry-after": 1
  });
  assert.doesNotMatch(JSON.stringify(summary), /Brightdesk-|Private-Example|conz20|https?:/i);
});


test("Git blob failures keep a dedicated names-free rate-limit signature", () => {
  const denied = summarizeGitHubRequestFailure(
    new Response(JSON.stringify({ message: "Resource not accessible by integration" }), { status: 403 }),
    "inaccessible",
    "git-blob"
  );
  const primary = summarizeGitHubRequestFailure(
    new Response("{}", { status: 403, headers: {
      "x-ratelimit-remaining": "0",
      "x-ratelimit-reset": "1796700000"
    } }),
    "rate-limited",
    "git-blob"
  );
  const secondary = summarizeGitHubRequestFailure(
    new Response("{}", { status: 403, headers: {
      "retry-after": "600",
      "x-ratelimit-remaining": "37"
    } }),
    "rate-limited",
    "git-blob"
  );

  assert.deepEqual(denied, {
    stage: "git-blob",
    classification: "inaccessible",
    httpStatus: 403,
    rateLimitCause: "not-rate-limited",
    remainingRequests: null,
    retryAfterPresent: false
  });
  assert.deepEqual(primary, {
    stage: "git-blob",
    classification: "rate-limited",
    httpStatus: 403,
    rateLimitCause: "primary-rate-limit",
    remainingRequests: 0,
    retryAfterPresent: false
  });
  assert.deepEqual(secondary, {
    stage: "git-blob",
    classification: "rate-limited",
    httpStatus: 403,
    rateLimitCause: "retry-after",
    remainingRequests: 37,
    retryAfterPresent: true
  });

  const complete = REPOSITORIES.map(repository => ({
    name: repository.name,
    status: "ok",
    manifestStatus: "ok",
    testInventoryStatus: "ok",
    languageInventoryStatus: "ok",
    adobeBoundaryStatus: "targeted",
    adobeBoundary: { overall: "no-matches-in-scanned-files", candidateFiles: 0, omittedFiles: 0 },
    pullRequestInventory: { status: "delegated" },
    readmeEvidence: { status: "captured" }
  }));
  const evidence = [denied, primary, secondary];
  const incomplete = complete.map((item, index) => index < evidence.length
    ? { ...item, status: "partial", requestFailureEvidence: evidence[index] }
    : item);
  const summary = summarizeAuditRun(incomplete);

  assert.deepEqual(summary.requestFailureEvidence, {
    "git-blob:http-403:not-rate-limited:remaining-unknown:no-retry-after": 1,
    "git-blob:http-403:primary-rate-limit:remaining-0:no-retry-after": 1,
    "git-blob:http-403:retry-after:remaining-37:retry-after-present": 1
  });
  assert.doesNotMatch(
    JSON.stringify(summary),
    /Resource not accessible|1796700000|600|https?:|Brightdesk-|conz20/i
  );
});


test("failed Git blob reads attach only safe request evidence to the audit result", async () => {
  const source = await readFile(new URL("../scripts/audit.mjs", import.meta.url), "utf8");
  assert.match(source, /requestFailureEvidence ??= summarizeGitHubRequestFailure\(/);
  assert.match(source, /blobResponse,\s*blobStatus,\s*"git-blob"/);
  assert.match(source, /\.\.\.\(requestFailureEvidence \? \{ requestFailureEvidence \} : \{\}\)/);
});
