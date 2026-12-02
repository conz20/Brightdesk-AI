import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { exactHeadChecksPassed, fetchWithRetry, initialProjectStatus, mapProjectStatus, missingRequiredStatuses, unexpectedProjectStatuses, selectBrightdeskRepositories, pullRequestHasChanges } from "../scripts/project-board-monitor.mjs";

test("pull-request progress requires an actual changed-file count, not merely different branch commits", () => {
  assert.equal(pullRequestHasChanges({
    type: "PullRequest",
    changedFiles: 0,
    commits: { totalCount: 3 },
    headRefOid: "a".repeat(40),
    baseRefOid: "b".repeat(40)
  }), false);
  assert.equal(pullRequestHasChanges({
    type: "PullRequest",
    changedFiles: 2,
    commits: { totalCount: 1 },
    headRefOid: "a".repeat(40),
    baseRefOid: "b".repeat(40)
  }), true);
  assert.equal(pullRequestHasChanges({
    type: "PullRequest",
    changedFiles: null,
    commits: { totalCount: 2 },
    headRefOid: "a".repeat(40),
    baseRefOid: "b".repeat(40)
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
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true, currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "In progress" }), null);
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", currentStatus: "Done" }), null);
});

test("Project #4 Status validation rejects unapproved extra options", () => {
  assert.deepEqual(unexpectedProjectStatuses(["Backlog", "Ready", "In progress", "In review", "Done"]), []);
  assert.deepEqual(unexpectedProjectStatuses(["Backlog", "Ready", "In progress", "In review", "Done", "On Hold"]), ["On Hold"]);
});

test("exact-head check gate requires every check run and status context to be successful", () => {
  const passing = {
    state: "SUCCESS",
    totalCount: 2,
    checkRunCount: 1,
    checkRunCountsByState: [{ state: "SUCCESS", count: 1 }],
    statusContextCount: 1,
    statusContextCountsByState: [{ state: "SUCCESS", count: 1 }]
  };
  assert.equal(exactHeadChecksPassed(null), false);
  assert.equal(exactHeadChecksPassed({ ...passing, totalCount: 0 }), false);
  assert.equal(exactHeadChecksPassed({ ...passing, totalCount: null }), false);
  assert.equal(exactHeadChecksPassed({ ...passing, totalCount: "2" }), false);
  assert.equal(exactHeadChecksPassed(passing), true);

  for (const state of ["EXPECTED", "PENDING", "FAILURE", "ERROR"]) {
    assert.equal(exactHeadChecksPassed({ ...passing, state }), false, state + " rollups must not pass");
  }
  for (const state of ["SKIPPED", "NEUTRAL", "FAILURE", "CANCELLED", "QUEUED", "IN_PROGRESS"]) {
    assert.equal(exactHeadChecksPassed({
      ...passing,
      totalCount: 3,
      checkRunCount: 2,
      checkRunCountsByState: [{ state: "SUCCESS", count: 1 }, { state, count: 1 }]
    }), false, state + " check runs must not pass");
  }
  assert.equal(exactHeadChecksPassed({
    ...passing,
    statusContextCountsByState: [{ state: "SUCCESS", count: 0 }, { state: "PENDING", count: 1 }]
  }), false, "pending legacy status contexts must not pass");
  assert.equal(exactHeadChecksPassed({
    ...passing,
    totalCount: 3
  }), false, "the overall context count must match the two source counts");
  assert.equal(exactHeadChecksPassed({
    ...passing,
    checkRunCountsByState: null
  }), false, "missing state counts must not pass");
  assert.equal(exactHeadChecksPassed({
    ...passing,
    statusContextCount: -1
  }), false, "negative source counts must not pass");
});

test("pull-request check query uses aggregate state counts without requesting restricted CheckRun details", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  const query = source.match(/const PULL_REQUEST_QUERY = `([\s\S]*?)`;/)?.[1];
  assert.ok(query, "pull-request GraphQL query exists");
  assert.ok(query.includes("statusCheckRollup{state contexts(first:1){totalCount checkRunCount checkRunCountsByState{state count} statusContextCount statusContextCountsByState{state count}}}"));
  assert.doesNotMatch(query, /on CheckRun|on StatusContext/);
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

test("pull-request GraphQL query requests and correctly balances the changed-file count fields", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  const query = source.match(/const PULL_REQUEST_QUERY = `([\s\S]*?)`;/)?.[1];
  assert.ok(query, "pull-request GraphQL query exists");
  assert.match(query, /\bchangedFiles\b/);
  assert.equal((query.match(/\{/g) || []).length, (query.match(/\}/g) || []).length, "GraphQL selection braces must balance");
  assert.equal((query.match(/\(/g) || []).length, (query.match(/\)/g) || []).length, "GraphQL argument parentheses must balance");
});

test("the Ready status is preserved as an owner-selected queue state", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", currentStatus: "Ready", isDraft: true, hasChanges: true }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", currentStatus: "Ready", isDraft: false, hasChanges: true, checksPassed: true }), null);
});
