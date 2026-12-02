import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { exactHeadChecksPassed, fetchWithRetry, initialProjectStatus, mapProjectStatus, missingRequiredRepositories, missingRequiredStatuses, unexpectedBrightdeskRepositories, unexpectedProjectStatuses, selectBrightdeskRepositories } from "../scripts/project-board-monitor.mjs";

test("new open issues and pull requests require real work and exact-head passing checks", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: false }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true }), "In review");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: false, checksPassed: true }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "Ready" }), "In progress");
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

test("repository inventory must include all 29 approved Brightdesk repositories", () => {
  const present = ["Brightdesk-suite", "Brightdesk-AI", "Brightdesk-Pages"];
  assert.ok(missingRequiredRepositories(present).includes("Brightdesk-Resource-Delivery"));
  assert.ok(missingRequiredRepositories(present).includes("Brightdesk-Archives"));
  assert.equal(missingRequiredRepositories(present).length, 26);
});

test("Project #4 requires the exact five Status options", () => {
  assert.deepEqual(missingRequiredStatuses(["Backlog", "Ready", "In progress", "In review", "Done"]), []);
  assert.deepEqual(missingRequiredStatuses(["Backlog", "In Progress", "In Review", "Done"]), ["Ready", "In progress", "In review"]);
});

test("the Ready status is preserved as an active manual selection", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready" }), null);
});

test("Project #4 inventory rejects unapproved extra Brightdesk repositories", () => {
  assert.deepEqual(unexpectedBrightdeskRepositories(["Brightdesk-AI", "Brightdesk-New-Experimental"]), ["Brightdesk-New-Experimental"]);
  assert.deepEqual(unexpectedBrightdeskRepositories(["Brightdesk-AI", "Brightdesk-Pages"]), []);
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


test("Project 4 monitor is manual or one daily Sydney run, not every PR update", async () => {
  const source = await readFile(new URL("../.github/workflows/project-board-monitor.yml", import.meta.url), "utf8");
  assert.match(source, /workflow_dispatch:/);
  assert.match(source, /cron: "0 8 \\* \\* \\*"/);
  assert.match(source, /timezone: "Australia\\/Sydney"/);
  assert.doesNotMatch(source, /pull_request:/);
  assert.match(source, /ref: \\$\\{\\{ github\\.ref \\}\\}/);
  assert.match(source, /Run tests before any Project 4 read or write[\\s\\S]*?run: npm test/);
});

test("Project #4 monitor runs once daily at 8 a.m. Australia/Sydney", async () => {
  const source = await readFile(new URL("../.github/workflows/project-board-monitor.yml", import.meta.url), "utf8");
  assert.match(source, /cron: "0 8 \\* \\* \\*"/);
  assert.match(source, /timezone: "Australia\\/Sydney"/);
  assert.equal((source.match(/cron:/g) || []).length, 1);
});
test("Project 4 monitor keeps repository and board credentials separate", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  const workflow = await readFile(new URL("../.github/workflows/project-board-monitor.yml", import.meta.url), "utf8");
  assert.match(source, /const projectToken = env\\.BRIGHTDESK_PROJECT_TOKEN/);
  assert.match(source, /const repositoryToken = env\\.BRIGHTDESK_ECOSYSTEM_READ/);
  assert.match(workflow, /permission-contents: read/);
  assert.match(workflow, /permission-issues: read/);
  assert.doesNotMatch(workflow, /permission-projects: write|permission-pull-requests: read/);
  assert.match(workflow, /BRIGHTDESK_PROJECT_TOKEN: \\$\\{\\{ secrets\\.BRIGHTDESK_PROJECT_TOKEN \\}\\}/);
});
