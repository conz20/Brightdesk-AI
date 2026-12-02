import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { exactHeadChecksPassed, fetchWithRetry, formatProjectMonitorFailure, initialProjectStatus, mapProjectStatus, missingRequiredStatuses, unexpectedProjectStatuses, selectBrightdeskRepositories, pullRequestHasChanges } from "../scripts/project-board-monitor.mjs";

test("pull-request progress requires an actual changed-file count, not merely different branch commits", () => {
  assert.equal(pullRequestHasChanges({
    type: "PullRequest", changedFiles: 0, commits: { totalCount: 3 },
    headRefOid: "a".repeat(40), baseRefOid: "b".repeat(40)
  }), false);
  assert.equal(pullRequestHasChanges({
    type: "PullRequest", changedFiles: 2, commits: { totalCount: 1 },
    headRefOid: "a".repeat(40), baseRefOid: "b".repeat(40)
  }), true);
  assert.equal(pullRequestHasChanges({
    type: "PullRequest", changedFiles: null, commits: { totalCount: 2 },
    headRefOid: "a".repeat(40), baseRefOid: "b".repeat(40)
  }), false);
  assert.equal(pullRequestHasChanges({ type: "Issue", changedFiles: 10 }), false);
});

test("new open issues and pull requests require real work and exact-head passing checks", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: false }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true }), "In review");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: false, checksPassed: true }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true, currentStatus: "In progress" }), "In review");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: false, currentStatus: "In review" }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: false, currentStatus: "In progress" }), "Backlog");
});

test("new cards do not claim work has started without a real PR diff", () => {
  assert.equal(initialProjectStatus({ type: "Issue" }), "Backlog");
  assert.equal(initialProjectStatus({ type: "PullRequest", hasChanges: false }), "Backlog");
  assert.equal(initialProjectStatus({ type: "PullRequest", hasChanges: true }), "In progress");
  assert.equal(initialProjectStatus({ type: "PullRequest", desiredStatus: "In review", hasChanges: true }), "In review");
});

test("dry-run plans new cards before any Project mutation can execute", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  const start = source.indexOf("    if (!current) {");
  const end = source.indexOf("    } else if (desired && desired !== current.status) {", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const newCardBranch = source.slice(start, end);
  const dryRunGuard = newCardBranch.indexOf("      if (dryRun) {");
  const addMutation = newCardBranch.indexOf("addProjectItem(project.id");
  assert.notEqual(dryRunGuard, -1);
  assert.notEqual(addMutation, -1);
  assert.ok(dryRunGuard < addMutation, "the dry-run branch must continue before addProjectItem can run");
  assert.match(newCardBranch, /plannedMutations \+ 2 > MAX_BOARD_MUTATIONS_PER_RUN/);
});

test("closed issues and merged PRs never become Done without separately verified acceptance", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", stateReason: "COMPLETED", currentStatus: "Backlog" }), null);
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", stateReason: "NOT_PLANNED", currentStatus: "In progress" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: true, checksPassed: true, currentStatus: "In review" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: true, checksPassed: false, currentStatus: "In progress" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: false, currentStatus: "Done" }), null);
});

test("reopened work moves back from Done to an active Status", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Done" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "Done" }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true, currentStatus: "Done" }), "In review");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", hasChanges: false, currentStatus: "Done" }), "Backlog");
});

test("active manual Status selections are preserved", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "In progress" }), null);
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", currentStatus: "Done" }), null);
});

test("repository discovery follows the live Brightdesk installation, including new repositories and Brightdesk-suite", () => {
  const installed = [
    { name: "Brightdesk-AI" },
    { name: "Brightdesk-Pages" },
    { name: "Brightdesk-suite" },
    { name: "Brightdesk-New-Support-Repository" },
    { name: "brightdesk-lowercase" },
    { name: "BRIGHTDESK-UPPERCASE" },
    { name: "Personal-Playground" }
  ];
  assert.deepEqual(
    selectBrightdeskRepositories(installed).map((repository) => repository.name),
    ["Brightdesk-AI", "Brightdesk-Pages", "Brightdesk-suite", "Brightdesk-New-Support-Repository", "brightdesk-lowercase", "BRIGHTDESK-UPPERCASE"]
  );
});

test("Project #4 requires the exact five Status options", () => {
  assert.deepEqual(missingRequiredStatuses(["Backlog", "Ready", "In progress", "In review", "Done"]), []);
  assert.deepEqual(missingRequiredStatuses(["Backlog", "In Progress", "In Review", "Done"]), ["Ready", "In progress", "In review"]);
});

test("the Ready status is preserved as an active manual selection", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true, currentStatus: "Ready" }), null);
});



test("Project #4 Status validation rejects unapproved extra options", () => {
  assert.deepEqual(unexpectedProjectStatuses(["Backlog", "Ready", "In progress", "In review", "Done"]), []);
  assert.deepEqual(unexpectedProjectStatuses(["Backlog", "Ready", "In progress", "In review", "Done", "On Hold"]), ["On Hold"]);
});

test("exact-head check gate rejects missing, queued, skipped, failed, and paginated contexts", () => {
  assert.equal(exactHeadChecksPassed(null), false);
  assert.equal(exactHeadChecksPassed({ contexts: [] }), false);
  assert.equal(exactHeadChecksPassed({ contexts: [{ __typename: "CheckRun", status: "QUEUED", conclusion: null }] }), false);
  assert.equal(exactHeadChecksPassed({ contexts: [{ __typename: "CheckRun", status: "COMPLETED", conclusion: "SKIPPED" }] }), false);
  assert.equal(exactHeadChecksPassed({ contexts: [{ __typename: "CheckRun", status: "COMPLETED", conclusion: "FAILURE" }] }), false);
  assert.equal(exactHeadChecksPassed({ contexts: [{ __typename: "StatusContext", state: "PENDING" }] }), false);
  assert.equal(exactHeadChecksPassed({ contexts: [{ __typename: "CheckRun", status: "COMPLETED", conclusion: "SUCCESS" }], hasMore: true }), false);
  assert.equal(exactHeadChecksPassed({ contexts: [{ __typename: "CheckRun", status: "COMPLETED", conclusion: "SUCCESS" }, { __typename: "StatusContext", state: "SUCCESS" }] }), true);
});

test("GitHub retry helper retries transient failures with bounded backoff", async () => {
  const waits = [];
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return calls < 3 ? new Response("temporary", { status: 503 }) : new Response("ok", { status: 200 });
  };
  const response = await fetchWithRetry(fetchImpl, "https://example.test", {}, { sleep: async (ms) => waits.push(ms) });
  assert.equal(response.status, 200);
  assert.equal(calls, 3);
  assert.deepEqual(waits, [1000, 2000]);
});

test("Project #4 inventory ignores unrelated repositories outside the Brightdesk portfolio", () => {
  const installed = [
    { name: "Brightdesk-AI" },
    { name: "Brightdesk-Pages" },
    { name: "Other-Project" },
    { name: "Personal-Playground" }
  ];
  assert.deepEqual(selectBrightdeskRepositories(installed).map((repository) => repository.name), ["Brightdesk-AI", "Brightdesk-Pages"]);
});


test("Project 4 monitor keeps repository-read and personal-board credentials separate", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  assert.match(source, /const projectToken = env\.BRIGHTDESK_PROJECT_TOKEN/);
  assert.match(source, /const repositoryToken = env\.BRIGHTDESK_ECOSYSTEM_READ/);
  assert.match(source, /readProjectBoard\(owner, projectToken\)/);
  assert.match(source, /readAllWorkItems\(owner, repos, repositoryToken\)/);
});


test("safe public logs redact private Project #4 diagnostic details", () => {
  const privateDiagnostic = "GitHub GraphQL returned an internal repository access failure";
  assert.equal(
    formatProjectMonitorFailure(privateDiagnostic, true),
    "Project #4 monitor failed; detailed diagnostics remain on the ephemeral runner."
  );
  assert.equal(formatProjectMonitorFailure(privateDiagnostic, false), privateDiagnostic);
});

test("pull-request GraphQL query requests the changed-file count and keeps its selection balanced", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  const query = source.match(/const PULL_REQUEST_QUERY = `([\\s\\S]*?)`;/)?.[1];
  assert.ok(query, "pull-request GraphQL query exists");
  assert.match(query, /\\bchangedFiles\\b/);
  assert.equal((query.match(/\\{/g) || []).length, (query.match(/\\}/g) || []).length, "GraphQL selection braces must balance");
  assert.equal((query.match(/\\(/g) || []).length, (query.match(/\\)/g) || []).length, "GraphQL argument parentheses must balance");
});

test("write-capable Project #4 token is absent from all CI workflow definitions", async () => {
  const workflowDirectory = new URL("../.github/workflows/", import.meta.url);
  const filenames = await readdir(workflowDirectory);
  const workflowFiles = filenames.filter((name) => /\\.(?:yml|yaml)$/i.test(name));
  assert.ok(workflowFiles.length > 0, "workflow definitions exist");
  for (const filename of workflowFiles) {
    const source = await readFile(new URL(filename, workflowDirectory), "utf8");
    assert.doesNotMatch(
      source,
      /BRIGHTDESK_PROJECT_TOKEN/,
      filename + " must not receive the write-capable Project #4 token"
    );
  }
});
