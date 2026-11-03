import test from "node:test";
import assert from "node:assert/strict";
import {
  APPLICATIONS,
  classifyHttpResult,
  buildAuditReport,
  normalizeInventory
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
