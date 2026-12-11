import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildSafeSummary, emitSafeRunSummary, missingProjectTokenScopes, exactHeadChecksPassed, fetchWithRetry, initialProjectStatus, mapProjectStatus, missingRequiredStatuses, unexpectedProjectStatuses, safePublicError, selectBrightdeskRepositories, REQUIRED_BRIGHTDESK_REPOSITORIES, findUnapprovedProjectItems, pullRequestHasChanges, buildStatusIndex, draftSourceIdFromBody, draftSourceRepositoryFromBody, projectWorkstreamForRepository, branchWorkItemFromComparison, issueHasReadinessEvidence, branchBelongsToIssue, preferLinkedPullRequestStatus, REQUIRED_WORKSTREAMS } from "../scripts/project-board-monitor.mjs";

test("Project #4 monitor tests run on GitHub-hosted CI for owner pull requests", async () => {
  const workflow = await readFile(new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url), "utf8");
  const testJob = workflow.match(/  test:\\n([\\s\\S]*?)\\n  audit:/)?.[1];
  assert.ok(testJob, "the unit-test job exists");
  assert.match(testJob, /github\.event\.pull_request\.user\.login == github\.repository_owner/);
  assert.match(testJob, /runs-on:\s*ubuntu-latest/);
  assert.doesNotMatch(testJob, /runs-on:\s*self-hosted/);
  assert.doesNotMatch(testJob, /secrets\.|BRIGHTDESK_ECOSYSTEM_READ|GITHUB_TOKEN/);
});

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

test("open issues and pull requests move automatically from evidence", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", hasReadinessEvidence: true }), "Ready");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", hasReadinessEvidence: true, hasAssignees: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", hasActiveBranch: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", linkedPullRequestStatus: "In progress" }), "In progress");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", linkedPullRequestStatus: "In review" }), "In review");
  // A merged historical PR must not re-close an issue that has since been reopened.
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", linkedPullRequestStatus: "Done" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", linkedPullRequestStatus: "Done", hasReadinessEvidence: true }), "Ready");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", linkedPullRequestStatus: "Done", hasAssignees: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: false }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true, mergeable: "MERGEABLE" }), "In review");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: false, checksPassed: true }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "Ready" }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true, mergeable: "MERGEABLE", currentStatus: "Ready" }), "In review");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: false, currentStatus: "In review" }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: false, currentStatus: "In progress" }), "Backlog");
});

test("pull requests enter In review only when GitHub confirms mergeability", () => {
  const reviewCandidate = {
    type: "PullRequest",
    state: "OPEN",
    isDraft: false,
    hasChanges: true,
    checksPassed: true
  };

  assert.equal(mapProjectStatus({ ...reviewCandidate, mergeable: "MERGEABLE" }), "In review");
  assert.equal(mapProjectStatus({ ...reviewCandidate, mergeable: "CONFLICTING" }), "In progress");
  assert.equal(mapProjectStatus({ ...reviewCandidate, mergeable: "UNKNOWN" }), "In progress");
  assert.equal(mapProjectStatus(reviewCandidate), "In progress");
  assert.equal(mapProjectStatus({ ...reviewCandidate, mergeable: null }), "In progress");
});

test("new cards do not claim work has started without a real PR diff", () => {
  assert.equal(initialProjectStatus({ type: "Issue" }), "Backlog");
  assert.equal(initialProjectStatus({ type: "Issue", desiredStatus: "Ready" }), "Ready");
  assert.equal(initialProjectStatus({ type: "PullRequest", hasChanges: false }), "Backlog");
  assert.equal(initialProjectStatus({ type: "PullRequest", hasChanges: true }), "In progress");
  assert.equal(initialProjectStatus({ type: "PullRequest", desiredStatus: "In review", hasChanges: true }), "In review");
});

test("dry-run plans new cards before any Project mutation can execute", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  const start = source.indexOf("    if (!current) {");
  const end = source.indexOf("    if (current && desired && desired !== current.status) {", start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const newCardBranch = source.slice(start, end);
  const dryRunGuard = newCardBranch.indexOf("      if (dryRun) {");
  const addMutation = newCardBranch.indexOf("addProjectDraftItem(project.id");
  assert.notEqual(dryRunGuard, -1);
  assert.notEqual(addMutation, -1);
  assert.ok(dryRunGuard < addMutation, "the dry-run branch must continue before addProjectDraftItem can run");
  assert.match(newCardBranch, /plannedMutations \+ \(desiredWorkstream \? 3 : 2\) > MAX_BOARD_MUTATIONS_PER_RUN/);
  assert.match(newCardBranch, /updateProjectStatus\(project\.id, itemId, workstreamField\.id/);
});

test("completed issues move to Done but merged pull requests do not", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", stateReason: "COMPLETED", currentStatus: "Backlog" }), "Done");
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", stateReason: "NOT_PLANNED", currentStatus: "In progress" }), null);
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", stateReason: "DUPLICATE", currentStatus: "Backlog" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: true, currentStatus: "In review" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: true, currentStatus: "In progress" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: false, currentStatus: "In review" }), null);
});

test("reopened work moves back from Done to an active Status", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Done" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "Done" }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true, mergeable: "MERGEABLE", currentStatus: "Done" }), "In review");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", hasChanges: false, currentStatus: "Done" }), "Backlog");
});

test("board statuses are recalculated from repository evidence instead of manual selections", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "In progress", hasReadinessEvidence: true }), "Ready");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "Ready" }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, hasChanges: true, checksPassed: true, mergeable: "MERGEABLE", currentStatus: "Ready" }), "In review");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, hasChanges: true, currentStatus: "In progress" }), "In progress");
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

test("Project #4 inventory accepts only the exact 29-repository Brightdesk allowlist", () => {
  const expectedRepositories = [
    "Brightdesk-suite",
    "Brightdesk-Pages",
    "Brightdesk-Sheets",
    "Brightdesk-Decks",
    "Brightdesk-Notes",
    "Brightdesk-Database",
    "Brightdesk-Forms",
    "Brightdesk-AI",
    "Brightdesk-Lists",
    "Brightdesk-Planner",
    "Brightdesk-To-Do",
    "Brightdesk-Workspace",
    "Brightdesk-Fonts",
    "Brightdesk-Localization",
    "Brightdesk-Engine",
    "Brightdesk-Design-System",
    "Brightdesk-Common-Libs",
    "Brightdesk-Common-Actions",
    "Brightdesk-Developer-Tools",
    "Brightdesk-Extensions",
    "Brightdesk-Wiki",
    "Brightdesk-Release-Tools",
    "Brightdesk-Services",
    "Brightdesk-Type-Preview",
    "Brightdesk-Assets",
    "Brightdesk-Printing",
    "Brightdesk-Voice",
    "Brightdesk-Archives",
    "Brightdesk-Resource-Delivery"
  ];
  assert.equal(REQUIRED_BRIGHTDESK_REPOSITORIES.length, 29);
  assert.equal(new Set(REQUIRED_BRIGHTDESK_REPOSITORIES).size, 29);
  assert.deepEqual([...REQUIRED_BRIGHTDESK_REPOSITORIES].sort(), [...expectedRepositories].sort(),
    "the monitor repository list must be exactly the owner-approved 29 repositories");

  const installed = [
    { name: "Brightdesk-AI" },
    { name: "Brightdesk-Pages" },
    { name: "Brightdesk-Unapproved-Repository" },
    { name: "Other-Project" },
    { name: "Personal-Playground" }
  ];
  assert.deepEqual(
    selectBrightdeskRepositories(installed).map((repository) => repository.name),
    ["Brightdesk-AI", "Brightdesk-Pages"]
  );
});

test("Project #4 draft source and branch work items reject non-allowlisted Brightdesk repositories", () => {
  assert.equal(
    draftSourceRepositoryFromBody("Source: https://github.com/conz20/Brightdesk-Unapproved/issues/42"),
    null
  );
  assert.throws(() => branchWorkItemFromComparison({
    owner: "conz20",
    repository: "Brightdesk-Unapproved",
    defaultBranch: "main",
    branch: "feature/test",
    comparison: {
      status: "ahead",
      ahead_by: 1,
      behind_by: 0,
      files: [{ filename: "README.md" }]
    }
  }), /incomplete branch comparison evidence/);
});

test("Project #4 board isolates source-linked cards to the approved 29 repositories", () => {
  const cards = [
    { id: "approved-issue", content: { __typename: "Issue", repository: { nameWithOwner: "conz20/Brightdesk-Pages" } } },
    { id: "outside-issue", content: { __typename: "Issue", repository: { nameWithOwner: "other/Unrelated" } } },
    { id: "unapproved-brightdesk", content: { __typename: "PullRequest", repository: { nameWithOwner: "conz20/Brightdesk-Unapproved" } } },
    { id: "approved-draft", content: { __typename: "DraftIssue", title: "[Brightdesk] Pages issue", body: "Source: https://github.com/conz20/Brightdesk-Pages/issues/42\n\n<!-- brightdesk-project4-source-id: I_approved -->" } },
    { id: "outside-draft", content: { __typename: "DraftIssue", title: "[Brightdesk] unrelated", body: "Source: https://github.com/conz20/Other-Project/issues/2\n\n<!-- brightdesk-project4-source-id: I_outside -->" } },
    { id: "mismatched-branch-draft", content: { __typename: "DraftIssue", title: "[Brightdesk] mismatched branch", body: "Source: https://github.com/conz20/Brightdesk-Pages/tree/main\n\n<!-- brightdesk-project4-source-id: branch:conz20/Brightdesk-Unapproved:feature/test -->" } },
    { id: "ordinary-note", content: { __typename: "DraftIssue", title: "Portfolio note", body: "A normal owner-created note." } }
  ];
  assert.deepEqual(
    findUnapprovedProjectItems(cards).map((item) => item.itemId),
    ["outside-issue", "unapproved-brightdesk", "outside-draft", "mismatched-branch-draft"]
  );
});

test("Project #4 board cleanup classifies malformed tracked cards as unapproved", () => {
  const cards = [
    { id: "missing-source", content: { __typename: "DraftIssue", title: "[Brightdesk] orphan", body: "<!-- brightdesk-project4-source-id: branch:conz20/Brightdesk-Pages:feature -->" } },
    { id: "wrong-owner", content: { __typename: "Issue", repository: { nameWithOwner: "someone/Brightdesk-Pages" } } },
    { id: "missing-repository", content: { __typename: "PullRequest" } }
  ];
  assert.deepEqual(
    findUnapprovedProjectItems(cards).map((item) => item.itemId),
    ["missing-source", "wrong-owner", "missing-repository"]
  );
});

test("Project #4 archives unapproved source cards before status reconciliation", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  const classify = source.indexOf("findUnapprovedProjectItems(boardItems, owner)");
  const archive = source.indexOf("archiveProjectItem(project.id");
  const statusIndex = source.indexOf("buildStatusIndex(approvedBoardItems, source.items)");
  assert.notEqual(classify, -1);
  assert.notEqual(archive, -1);
  assert.notEqual(statusIndex, -1);
  assert.ok(classify < archive && archive < statusIndex,
    "outside-scope source cards must be identified and archived before approved cards are reconciled");
  assert.match(source, /archiveProjectV2Item/);
  assert.match(source, /if \(errors\.length > 0\)/);
  assert.match(source, /outside-scope card archive is pending/);
  assert.match(source, /mutations,\s*plannedMutations,\s*deferred/);
  assert.match(source, /unapprovedBoardItemCount: unapprovedBoardItems\.length/);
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

test("Ready is assigned automatically only when issue acceptance criteria are present", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", hasReadinessEvidence: true }), "Ready");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", hasReadinessEvidence: false }), "Backlog");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", hasReadinessEvidence: true, hasActiveBranch: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", hasReadinessEvidence: true, hasAssignees: true }), "In progress");
});


test("public monitor errors are actionable but never echo private API diagnostics", () => {
  assert.equal(
    safePublicError(new Error("The owner-scoped GitHub Project token was not provided to the Project #4 monitor")),
    "the Project #4 token is missing"
  );
  assert.equal(
    safePublicError(new Error("GitHub REST 403 while reading /repos/conz20/private-repository")),
    "GitHub denied a permission required by the monitor"
  );
  assert.equal(
    safePublicError(new Error("Issue/PR inventory incomplete; no Project #4 changes were made. Brightdesk-Private: GitHub GraphQL request failed during pull-request check rollup")),
    "a pull-request inventory query could not be read completely"
  );
  assert.equal(
    safePublicError(new Error("Issue/PR inventory incomplete; no Project #4 changes were made. Brightdesk-Private: GitHub GraphQL request failed during closed issue history")),
    "an issue inventory query could not be read completely"
  );
  assert.equal(
    safePublicError(new Error("Issue/PR inventory incomplete; no Project #4 changes were made. Brightdesk-Private: GitHub GraphQL permission denied during repository issue/PR inventory")),
    "the GitHub App was denied issue or pull-request read access"
  );
  assert.equal(
    safePublicError(new Error("Unexpected response containing private item title and token-like content")),
    "an unexpected monitor error occurred"
  );
});
test("public Project #4 run summary contains aggregate counts but no card identifiers", () => {
  const summary = buildSafeSummary({
    checkedAt: "2026-12-04T00:00:00.000Z",
    result: {
      dryRun: true,
      repositories: 29,
      issueAndPullRequestCount: 321,
      boardItemCountBefore: 388,
      missingBefore: 5,
      changes: [{ action: "would add", repository: "Brightdesk-Private", number: 123, type: "Issue", status: "Backlog" }],
      errors: [],
      missingMetadata: [{ item: "Brightdesk-Private #123", field: "Priority" }],
      plannedMutations: 10,
      mutations: 0,
      deferred: 2
    },
    error: null
  });
  assert.match(summary, /dry-run/);
  assert.match(summary, /Brightdesk repositories checked: 29/);
  assert.match(summary, /Open issues and pull requests: 321/);
  assert.match(summary, /Planned changes: 1/);
  assert.match(summary, /Completed Project mutations: 0/);
  assert.doesNotMatch(summary, /Brightdesk-Private|#123|token-like|private item title/);
});

test("failed Project #4 summary exposes only a safe error category", () => {
  const summary = buildSafeSummary({
    checkedAt: "2026-12-04T00:00:00.000Z",
    result: null,
    error: new Error("GitHub REST 403 while reading /repos/conz20/private-repository")
  });
  assert.match(summary, /BLOCKED/);
  assert.match(summary, /GitHub denied a permission required by the monitor/);
  assert.doesNotMatch(summary, /private-repository|conz20/);
});


test("safe public diagnostics identify which read credential boundary was denied", () => {
  assert.equal(
    safePublicError(new Error("GitHub REST 403 during installation repository inventory")),
    "the GitHub App could not list its installed Brightdesk repositories"
  );
  assert.equal(
    safePublicError(new Error("GitHub GraphQL permission denied during Project #4 board read")),
    "the Project #4 board credential was denied access"
  );
  assert.equal(
    safePublicError(new Error("GitHub GraphQL permission denied during pull-request check rollup")),
    "the GitHub App needs Checks: read and Commit statuses: read to inspect exact-head check rollups"
  );
  assert.equal(
    safePublicError(new Error("GitHub GraphQL permission denied during repository issue/PR inventory")),
    "the GitHub App was denied issue or pull-request read access"
  );
  assert.equal(
    safePublicError(new Error("GitHub GraphQL permission denied during Project #4 card add")),
    "the Project #4 token was denied a card-add operation"
  );
  assert.equal(
    safePublicError(new Error("GitHub GraphQL permission denied during Project #4 field update")),
    "the Project #4 token was denied a board-field update operation"
  );
  assert.equal(
    safePublicError(new Error("GitHub GraphQL permission denied during Project #4 update")),
    "the Project #4 token was denied write access"
  );
  assert.equal(
    safePublicError(new Error("GitHub GraphQL request failed during Project #4 update")),
    "GitHub rejected a Project #4 board write"
  );
  assert.equal(
    safePublicError(new Error("GitHub did not return the newly added Project item ID")),
    "GitHub did not confirm adding a Project card"
  );
  assert.equal(
    safePublicError(new Error("GitHub did not confirm the Project field update")),
    "GitHub did not confirm a Project field update"
  );
  assert.equal(
    safePublicError(new Error("3 Project #4 update(s) could not be completed")),
    "one or more board updates failed"
  );
});


test("write failure summaries expose safe categories and aggregate mutation counts only", () => {
  const summary = buildSafeSummary({
    checkedAt: "2026-12-04T00:00:00.000Z",
    result: {
      dryRun: false,
      repositories: 29,
      issueAndPullRequestCount: 411,
      boardItemCountBefore: 390,
      missingBefore: 194,
      changes: [],
      errors: [
        "Could not add PrivateRepo #123: GitHub GraphQL permission denied during Project #4 update",
        "Could not update AnotherPrivateRepo #456: GitHub GraphQL permission denied during Project #4 update"
      ],
      missingMetadata: [],
      plannedMutations: 50,
      mutations: 0,
      deferred: 358
    },
    error: new Error("2 Project #4 update(s) could not be completed")
  });
  assert.match(summary, /write-enabled/);
  assert.match(summary, /Completed Project mutations: 0/);
  assert.match(summary, /Failed operations: 2/);
  assert.match(summary, /Board write failure categories: the Project #4 token was denied write access \(2\)/);
  assert.match(summary, /Diagnostic: one or more board updates failed/);
  assert.doesNotMatch(summary, /PrivateRepo|AnotherPrivateRepo|#123|#456/);
});

test("safe Project #4 run summary is emitted as one stdout payload with aggregate diagnostics only", () => {
  const emitted = [];
  emitSafeRunSummary((message) => emitted.push(message), {
    checkedAt: "2026-12-04T00:00:00.000Z",
    result: {
      dryRun: false,
      repositories: 29,
      issueAndPullRequestCount: 400,
      boardItemCountBefore: 390,
      missingBefore: 20,
      changes: [{ action: "added", repository: "PrivateRepo", number: 12, type: "Issue", status: "Backlog" }],
      errors: [
        "Could not add PrivateRepo #12: GitHub GraphQL permission denied during Project #4 card add"
      ],
      missingMetadata: [],
      plannedMutations: 40,
      mutations: 1,
      deferred: 0
    },
    error: new Error("1 Project #4 update(s) could not be completed")
  });

  assert.equal(emitted.length, 1);
  assert.match(emitted[0], /write-enabled/);
  assert.match(emitted[0], /Completed Project mutations: 1/);
  assert.match(emitted[0], /Failed operations: 1/);
  assert.match(emitted[0], /Board write failure categories: the Project #4 token was denied a card-add operation \(1\)/);
  assert.doesNotMatch(emitted[0], /PrivateRepo|#12|GraphQL permission denied|conz20/);
});

test("safe error classification never includes raw API paths, private names or response details", () => {
  const error = new Error("GitHub GraphQL permission denied during repository issue/PR inventory: private/repository GraphQL detail and secret-like content");
  const safe = safePublicError(error);
  assert.match(safe, /issue or pull-request read access/);
  assert.doesNotMatch(safe, /private\/repository|secret-like|GraphQL detail/);
});


test("permission diagnostics separate check-rollup access from repository inventory access", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  assert.match(source, /query\.includes\("statusCheckRollup"\)/);
  assert.ok(source.includes('query.includes("addProjectV2DraftIssue")'));
  assert.match(source, /query\.includes\("updateProjectV2ItemFieldValue"\)/);
  assert.match(source, /GitHub GraphQL permission denied during /);
  assert.match(source, /pull-request check rollup/);
  assert.match(source, /response\.status === 401/);
});


test("user-owned Project #4 draft-card writes require only the classic PAT project scope", () => {
  assert.deepEqual(missingProjectTokenScopes("project, repo"), []);
  assert.deepEqual(missingProjectTokenScopes("project"), []);
  assert.deepEqual(missingProjectTokenScopes("repo"), ["project"]);
  assert.deepEqual(missingProjectTokenScopes(""), ["project"]);
  assert.deepEqual(missingProjectTokenScopes(null), ["project"]);
});

test("Project token scope diagnostics never expose raw scope or token data", () => {
  const summary = buildSafeSummary({
    checkedAt: "2026-12-07T00:00:00.000Z",
    result: null,
    error: new Error("The Project #4 token must be a classic PAT with the project scope"),
    projectTokenCapabilities: {
      classicToken: true,
      projectScope: true,
      repoScope: false,
      ownerMatches: true
    }
  });
  assert.match(summary, /Project token type: classic PAT/);
  assert.match(summary, /Project token project scope: yes/);
  assert.match(summary, /the Project #4 token needs a classic PAT with project scope/);
  assert.doesNotMatch(summary, /Project token repo scope|Bearer|gh[pousr]_[A-Za-z0-9_]+|project, repo|conz20/);
});

test("Project #4 draft cards carry a stable hidden source marker and reconcile by source node ID", () => {
  const sourceId = "I_kwDOExample_123";
  const body = [
    "Source: https://github.com/conz20/Brightdesk-Pages/issues/123",
    "",
    "<!-- brightdesk-project4-source-id: " + sourceId + " -->"
  ].join("\n");
  assert.equal(draftSourceIdFromBody(body), sourceId);
  assert.equal(draftSourceIdFromBody("manual note without a marker"), null);

  const index = buildStatusIndex([{
    id: "PVTI_example",
    content: { __typename: "DraftIssue", id: "DI_example", title: "[Brightdesk] Brightdesk-Pages #123: sample", body },
    fieldValues: { nodes: [{ name: "Backlog", field: { name: "Status" } }] }
  }]);
  assert.equal(index.byContent.get(sourceId).itemId, "PVTI_example");
  assert.equal(index.byContent.get(sourceId).status, "Backlog");
  assert.equal(index.byContent.get(sourceId).draftItem, true);
});

test("Project #4 stops rather than duplicating a Brightdesk draft card if its source marker is removed", () => {
  assert.throws(() => buildStatusIndex([{
    id: "PVTI_missing_marker",
    content: { __typename: "DraftIssue", id: "DI_missing_marker", title: "[Brightdesk] Brightdesk-Pages #123: sample", body: "Source link only" },
    fieldValues: { nodes: [] }
  }]), /without its source marker/);
});

test("Project #4 stops before writes when a board item is redacted or its content is incomplete", () => {
  assert.throws(() => buildStatusIndex([{
    id: "PVTI_redacted",
    type: "REDACTED",
    content: null,
    fieldValues: { nodes: [] }
  }]), /redacted card/);

  assert.throws(() => buildStatusIndex([{
    id: "PVTI_incomplete",
    type: "ISSUE",
    content: null,
    fieldValues: { nodes: [] }
  }]), /issue\/PR card details were unavailable/);
});

test("Project #4 creates draft cards rather than linking repository issues or pull requests", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  assert.match(source, /addProjectV2DraftIssue/);
  assert.ok(source.includes("... on DraftIssue { id title body }"));
  assert.ok(source.includes("nodes { id type content {"));
  assert.ok(source.includes("nodes{id number title body url state stateReason assignees(first:1){totalCount}}"));
  assert.doesNotMatch(source, /addProjectV2ItemById/);
  assert.ok(source.includes("!projectTokenCapabilities.classicToken || !projectTokenCapabilities.projectScope"));
});

test("safe Project summary exposes only Workstream and Priority choice labels", () => {
  const summary = buildSafeSummary({
    checkedAt: "2026-12-07T00:00:00.000Z",
    result: {
      dryRun: true,
      repositories: 29,
      issueAndPullRequestCount: 429,
      boardItemCountBefore: 496,
      missingBefore: 0,
      changes: [],
      plannedMutations: 0,
      mutations: 0,
      deferred: 0,
      errors: [],
      missingMetadata: [],
      missingWorkstreamMetadata: 0,
      missingPriorityMetadata: 0,
      fieldOptions: {
        Workstream: ["Product", "Platform"],
        Priority: ["High", "Medium", "Low"],
        PrivateField: ["do not expose"]
      }
    },
    error: null
  });
  assert.match(summary, /Missing Workstream metadata: 0/);
  assert.match(summary, /Missing Priority metadata: 0/);
  assert.match(summary, /Workstream field choices: Product, Platform/);
  assert.match(summary, /Priority field choices: High, Medium, Low/);
  assert.doesNotMatch(summary, /PrivateField|do not expose|Issue title|PR title|ghp_/);
});

test("the 29 Brightdesk repositories map to the seven approved Project Workstreams", () => {
  const expected = {
    "Customer products": [
      "Brightdesk-Pages", "Brightdesk-Sheets", "Brightdesk-Decks", "Brightdesk-Notes",
      "Brightdesk-Database", "Brightdesk-Forms", "Brightdesk-Lists", "Brightdesk-Planner",
      "Brightdesk-To-Do", "Brightdesk-Workspace"
    ],
    "Suite": ["Brightdesk-suite"],
    "Shared foundations": [
      "Brightdesk-Fonts", "Brightdesk-Localization", "Brightdesk-Engine",
      "Brightdesk-Design-System", "Brightdesk-Common-Libs", "Brightdesk-Common-Actions",
      "Brightdesk-Extensions", "Brightdesk-Type-Preview", "Brightdesk-Assets",
      "Brightdesk-Printing", "Brightdesk-Voice", "Brightdesk-Services",
      "Brightdesk-Archives", "Brightdesk-Resource-Delivery"
    ],
    "Release and distribution": ["Brightdesk-Release-Tools"],
    "Quality and security": ["Brightdesk-Developer-Tools"],
    "Help and documentation": ["Brightdesk-Wiki"],
    "Internal engineering": ["Brightdesk-AI"]
  };
  assert.deepEqual(Object.keys(expected), [...REQUIRED_WORKSTREAMS]);
  const allRepositories = Object.values(expected).flat();
  assert.equal(allRepositories.length, 29);
  assert.equal(new Set(allRepositories.map(name => name.toLowerCase())).size, 29);
  for (const [workstream, repositories] of Object.entries(expected)) {
    for (const repository of repositories) {
      assert.equal(projectWorkstreamForRepository(repository), workstream, repository);
    }
  }
  assert.equal(projectWorkstreamForRepository("BRIGHTDESK-SUITE"), "Suite");
  assert.equal(projectWorkstreamForRepository("Brightdesk-unknown"), null);
  assert.equal(projectWorkstreamForRepository(null), null);
});

test("draft cards reveal their repository only from a valid Brightdesk source URL", () => {
  assert.equal(
    draftSourceRepositoryFromBody("Source: https://github.com/conz20/Brightdesk-Pages/issues/123"),
    "Brightdesk-Pages"
  );
  assert.equal(
    draftSourceRepositoryFromBody("Source: https://github.com/conz20/Brightdesk-AI/pull/54"),
    "Brightdesk-AI"
  );
  assert.equal(
    draftSourceRepositoryFromBody("Source: https://github.com/someone-else/Brightdesk-Pages/issues/123"),
    null
  );
  assert.equal(
    draftSourceRepositoryFromBody("Source: https://github.com/conz20/Other-Repository/issues/123"),
    null
  );
  assert.equal(draftSourceRepositoryFromBody("no source link"), null);
});

test("missing Workstream is filled from repository ownership without changing manual Priority", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  assert.match(source, /const desiredWorkstream = projectWorkstreamForRepository\(item\.repository\)/);
  assert.match(source, /if \(current && !current\.workstream && desiredWorkstream\)/);
  assert.match(source, /workstreamField\.id, workstreamOptions\.get\(desiredWorkstream\)/);
  assert.doesNotMatch(source, /updateProjectPriority|priorityOptions\.get|Priority field update/);
  const item = {
    id: "PVTI_workstream_priority",
    type: "ISSUE",
    content: { __typename: "Issue", id: "I_workstream_priority", number: 12, state: "OPEN", repository: { nameWithOwner: "conz20/Brightdesk-Pages" } },
    fieldValues: {
      nodes: [
        { name: "Backlog", field: { name: "Status" } },
        { name: "P1", field: { name: "Priority" } }
      ]
    }
  };
  const index = buildStatusIndex([item]);
  assert.equal(index.byContent.get("I_workstream_priority").workstream, null);
  assert.equal(index.byContent.get("I_workstream_priority").priority, "P1");
});


test("branch work items are created only for unlinked branches ahead of the default branch", () => {
  const branch = branchWorkItemFromComparison({
    owner: "conz20",
    repository: "Brightdesk-Pages",
    defaultBranch: "main",
    branch: "docs/pages-dictation-implementation-spec-2026-12-07",
    comparison: { status: "ahead", ahead_by: 2, behind_by: 0, files: [{ filename: "docs/dictation.md" }] }
  });
  assert.deepEqual(branch, {
    id: "branch:conz20/Brightdesk-Pages:docs/pages-dictation-implementation-spec-2026-12-07",
    type: "Branch",
    repository: "Brightdesk-Pages",
    branch: "docs/pages-dictation-implementation-spec-2026-12-07",
    number: "docs/pages-dictation-implementation-spec-2026-12-07",
    state: "OPEN",
    title: "Unlinked branch: docs/pages-dictation-implementation-spec-2026-12-07",
    url: "https://github.com/conz20/Brightdesk-Pages/tree/docs/pages-dictation-implementation-spec-2026-12-07",
    aheadBy: 2,
    behindBy: 0,
    changedFiles: 1
  });
  assert.equal(branchWorkItemFromComparison({
    owner: "conz20", repository: "Brightdesk-Pages", defaultBranch: "main",
    branch: "docs/already-contained", comparison: { status: "identical", ahead_by: 0, behind_by: 0, files: [] }
  }), null);
  assert.equal(branchWorkItemFromComparison({
    owner: "conz20", repository: "Brightdesk-Pages", defaultBranch: "main",
    branch: "docs/behind-main", comparison: { status: "behind", ahead_by: 0, behind_by: 8, files: [] }
  }), null);
  assert.equal(branchWorkItemFromComparison({
    owner: "conz20", repository: "Brightdesk-Pages", defaultBranch: "main",
    branch: "docs/squash-merged-but-identical", comparison: { status: "ahead", ahead_by: 1, behind_by: 0, files: [] }
  }), null);
  assert.equal(initialProjectStatus({ type: "Branch", hasChanges: false }), "In progress");
  assert.throws(() => branchWorkItemFromComparison({
    owner: "conz20", repository: "Brightdesk-Pages", defaultBranch: "main",
    branch: "docs/unknown", comparison: { status: "ahead", ahead_by: null, behind_by: 0, files: [] }
  }), /incomplete branch comparison evidence/);
});

test("a branch draft card becomes the existing pull-request card when a PR later opens from that branch", () => {
  const branch = "feature/offline-dictionary-delivery";
  const branchId = "branch:conz20/Brightdesk-Pages:" + branch;
  const index = buildStatusIndex([{
    id: "PVTI_branch_draft",
    type: "DRAFT_ISSUE",
    content: {
      __typename: "DraftIssue",
      id: "DI_branch_draft",
      title: "[Brightdesk] Brightdesk-Pages branch: " + branch,
      body: [
        "Source: https://github.com/conz20/Brightdesk-Pages/tree/" + branch,
        "",
        "<!-- brightdesk-project4-source-id: " + branchId + " -->"
      ].join("\n")
    },
    fieldValues: { nodes: [{ name: "Backlog", field: { name: "Status" } }] }
  }], [{
    id: "PR_node_123",
    type: "PullRequest",
    repository: "Brightdesk-Pages",
    headRefName: branch
  }]);
  assert.equal(index.byContent.get("PR_node_123").itemId, "PVTI_branch_draft");
  assert.equal(index.byContent.has(branchId), false);
});

test("a branch draft card maps to the open pull request rather than an older closed pull request from the same branch", () => {
  const branch = "feature/retry-offline-delivery";
  const branchId = "branch:conz20/Brightdesk-Pages:" + branch;
  const draftCard = {
    id: "PVTI_branch_active",
    type: "DRAFT_ISSUE",
    content: {
      __typename: "DraftIssue",
      id: "DI_branch_active",
      title: "[Brightdesk] Brightdesk-Pages branch: " + branch,
      body: [
        "Source: https://github.com/conz20/Brightdesk-Pages/tree/" + branch,
        "",
        "<!-- brightdesk-project4-source-id: " + branchId + " -->"
      ].join("\\n")
    },
    fieldValues: { nodes: [{ name: "In progress", field: { name: "Status" } }] }
  };
  const index = buildStatusIndex([draftCard], [
    {
      id: "PR_open",
      type: "PullRequest",
      repository: "Brightdesk-Pages",
      headRefName: branch,
      state: "OPEN"
    },
    {
      id: "PR_old_closed",
      type: "PullRequest",
      repository: "Brightdesk-Pages",
      headRefName: branch,
      state: "CLOSED"
    }
  ]);
  assert.equal(index.byContent.get("PR_open").itemId, "PVTI_branch_active");
  assert.equal(index.byContent.has("PR_old_closed"), false);
});

test("linked issues prefer current open pull requests over historical merged pull requests", () => {
  const merged = { status: "Done", isOpen: false };
  const active = { status: "In progress", isOpen: true };
  const inReview = { status: "In review", isOpen: true };
  assert.deepEqual(preferLinkedPullRequestStatus(merged, active), active);
  assert.deepEqual(preferLinkedPullRequestStatus(active, merged), active);
  assert.deepEqual(preferLinkedPullRequestStatus(active, inReview), inReview);
  assert.deepEqual(preferLinkedPullRequestStatus(null, merged), merged);
});

test("Project branch draft markers are recoverable from a direct tree URL", () => {
  const source = "Source: https://github.com/conz20/Brightdesk-Pages/tree/docs/pages/dictation/spec";
  const body = [source, "", "<!-- brightdesk-project4-source-id: branch:conz20/Brightdesk-Pages:docs/pages/dictation/spec -->"].join("\n");
  assert.equal(draftSourceRepositoryFromBody(body), "Brightdesk-Pages");
  assert.equal(draftSourceIdFromBody(body), "branch:conz20/Brightdesk-Pages:docs/pages/dictation/spec");
  assert.equal(draftSourceRepositoryFromBody(source.replace("conz20", "someone-else")), null);
});

test("branch inventory failures receive a safe public diagnostic", () => {
  assert.equal(
    safePublicError(new Error("Branch inventory incomplete; no Project #4 changes were made")),
    "the 29-repository branch inventory could not be completed safely"
  );
  assert.equal(
    safePublicError(new Error("Brightdesk-Pages: GitHub returned incomplete branch comparison evidence")),
    "the 29-repository branch inventory could not be completed safely"
  );
});

test("unlinked branch inventory fully paginates branches and all historical pull requests before comparison", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  assert.ok(source.includes("/pulls?state=all&per_page=100&page="));
  assert.ok(source.includes("/branches?per_page=100&page="));
  assert.ok(source.includes("/compare/"));
  assert.ok(source.includes("pullRequest.head?.repo?.full_name"));
  assert.ok(source.includes("branchWorkItemFromComparison"));
  assert.ok(source.includes("Branch inventory incomplete; no Project #4 changes were made"));
});

test("safe public summary reports unlinked branch count separately from issue and pull-request count", () => {
  const summary = buildSafeSummary({
    checkedAt: "2026-12-07T00:00:00.000Z",
    result: {
      dryRun: true,
      repositories: 29,
      issueAndPullRequestCount: 429,
      branchWorkItemCount: 17,
      boardItemCountBefore: 496,
      missingBefore: 0,
      changes: [],
      plannedMutations: 0,
      mutations: 0,
      deferred: 0,
      errors: [],
      missingMetadata: [],
      missingWorkstreamMetadata: 0,
      missingPriorityMetadata: 496,
      fieldOptions: { Workstream: [], Priority: [] }
    },
    error: null
  });
  assert.match(summary, /Open issues and pull requests: 429/);
  assert.match(summary, /Unlinked branches ahead of the default branch: 17/);
  assert.ok(!summary.includes("docs/pages/dictation") && !summary.includes("branch:conz20"));
});



test("assigned open issues move from Backlog into In progress while unassigned issues stay in Backlog", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", hasAssignees: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Backlog", hasAssignees: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready", hasAssignees: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "In progress", hasAssignees: false, hasReadinessEvidence: true }), "Ready");
});

test("completed issues move to Done but merged and abandoned pull requests do not", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", stateReason: "COMPLETED", currentStatus: "In progress" }), "Done");
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", stateReason: "NOT_PLANNED", currentStatus: "In progress" }), null);
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", stateReason: "DUPLICATE", currentStatus: "Backlog" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: true, currentStatus: "In review" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: true, currentStatus: "In progress" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: false, currentStatus: "In review" }), null);
});

test("verified unlinked branches start in In progress because they contain work ahead of main", () => {
  assert.equal(initialProjectStatus({ type: "Branch", hasChanges: true }), "In progress");
  assert.equal(initialProjectStatus({ type: "Branch", hasChanges: false }), "In progress");
});


test("issue readiness requires a non-empty Acceptance Criteria or Definition of Done section", () => {
  assert.equal(issueHasReadinessEvidence({
    body: "## Goal\nA short description.\n\n## Acceptance Criteria\n- [ ] The feature works offline\n- [ ] Errors are handled"
  }), true);
  assert.equal(issueHasReadinessEvidence({
    body: "We should add acceptance criteria to this issue later."
  }), false);
  assert.equal(issueHasReadinessEvidence({
    body: "## Acceptance Criteria\n\n## Notes\nNothing defined yet."
  }), false);
  assert.equal(issueHasReadinessEvidence({ body: null }), false);
});

test("branch names can associate active repository work with an issue without false number matches", () => {
  assert.equal(branchBelongsToIssue("feature/123-dictation", 123), true);
  assert.equal(branchBelongsToIssue("fix-123-rendering", 123), true);
  assert.equal(branchBelongsToIssue("123-add-offline-mode", 123), true);
  assert.equal(branchBelongsToIssue("feature/1234-dictation", 123), false);
  assert.equal(branchBelongsToIssue("feature/dictation-1234", 123), false);
  assert.equal(branchBelongsToIssue("feature/dictation", 123), false);
});


test("open and closed issue/PR history uses separate bounded GraphQL connections", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  assert.ok(source.includes("states:[OPEN]"));
  assert.ok(source.includes("states:[CLOSED]"));
  assert.ok(source.includes("const CLOSED_ISSUE_QUERY ="));
  assert.ok(source.includes("const CLOSED_PULL_REQUEST_QUERY ="));
  assert.ok(source.includes("closingIssuesReferences(first:20){nodes{id number}}"));
  assert.ok(source.includes("readConnection(owner, repo.name, token, CLOSED_ISSUE_QUERY"));
  assert.ok(source.includes("readConnection(owner, repo.name, token, CLOSED_PULL_REQUEST_QUERY"));
  assert.ok(source.includes('const missingBefore = source.items.filter((item) => item.state === "OPEN"'));
  assert.ok(source.includes('if (item.state !== "OPEN") continue;'));
});

test("historical issue and pull-request queries keep heavy review data off closed records", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  const closedPrQuery = source.match(/const CLOSED_PULL_REQUEST_QUERY = ([^;]+);/)?.[1] || "";
  const openPrQuery = source.match(/const PULL_REQUEST_QUERY = ([^;]+);/)?.[1] || "";
  assert.ok(openPrQuery.includes("statusCheckRollup"));
  assert.ok(openPrQuery.includes("mergeable"), "the open pull-request query must fetch mergeability");
  assert.equal((source.match(/mergeable: item\.mergeable/g) || []).length, 2, "PR card and linked-issue status calculations must both use mergeability");
  assert.ok(openPrQuery.includes("closingIssuesReferences(first:20)"));
  assert.ok(closedPrQuery.includes("merged"));
  assert.ok(closedPrQuery.includes("headRefName"));
  assert.ok(closedPrQuery.includes("closingIssuesReferences(first:20)"));
  assert.ok(!closedPrQuery.includes("statusCheckRollup"));
  const queries = [
    source.match(/const ISSUE_QUERY = "([^"]+)";/)?.[1] || "",
    source.match(/const CLOSED_ISSUE_QUERY = "([^"]+)";/)?.[1] || "",
    openPrQuery,
    closedPrQuery
  ];
  for (const query of queries) {
    assert.ok(query.length > 0);
    assert.equal((query.match(/\{/g) || []).length, (query.match(/\}/g) || []).length, "GraphQL object braces must be balanced");
    assert.equal((query.match(/\(/g) || []).length, (query.match(/\)/g) || []).length, "GraphQL argument parentheses must be balanced");
  }
});

test("daily reconciliation discovers fresh issue, pull-request and unlinked-branch work without requiring repository activity on Assets", async () => {
  const source = await readFile(new URL("../scripts/project-board-monitor.mjs", import.meta.url), "utf8");
  assert.match(source, /readAllWorkItems\(owner, repos, repositoryToken\)/);
  assert.match(source, /readAllUnlinkedBranchWorkItems\(owner, repos, repositoryToken\)/);
  assert.match(source, /addProjectDraftItem\(project\.id, draftTitle, draftBody, projectToken\)/);
  assert.match(source, /MAX_BOARD_MUTATIONS_PER_RUN = 50/);
});
