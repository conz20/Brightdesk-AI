import test from "node:test";
import assert from "node:assert/strict";
import {
  APPLICATIONS,
  classifyHttpResult,
  buildAuditReport,
  normalizeInventory,
  summarizeManifest,
  summarizeTestCoverage
} from "../scripts/audit-core.mjs";

test("the approved portfolio contains exactly the ten fixed applications", () => {
  assert.deepEqual(APPLICATIONS.map((item) => item.name), [
    "Pages", "Sheets", "Decks", "Notes", "Database", "Forms",
    "Lists", "Planner", "To Do", "Workspace"
  ]);
  assert.equal(APPLICATIONS.length, 10);
});

test("uncreated application repositories are reported without inventing repositories", () => {
  const inventory = normalizeInventory([]);
  const missing = inventory.applications.filter((item) => item.status === "repository-not-created");
  assert.deepEqual(missing.map((item) => item.name), ["Lists", "Planner", "To Do", "Workspace"]);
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
    ["a.test.js", "b.test.js", "c.test.js", "dictionary-service-live.test.js"]
  );

  assert.deepEqual(summary, {
    discovery: "explicit",
    discoveredTestFiles: ["a.test.js", "b.test.js", "c.test.js", "dictionary-service-live.test.js"],
    selectedTestFiles: ["a.test.js", "b.test.js"],
    unselectedTestFiles: ["c.test.js", "dictionary-service-live.test.js"]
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
