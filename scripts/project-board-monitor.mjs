import { appendFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const API = "https://api.github.com";
const GRAPHQL = "https://api.github.com/graphql";

export const REQUIRED_STATUSES = Object.freeze(["Backlog", "Ready", "In progress", "In review", "Done"]);
export const REQUIRED_WORKSTREAMS = Object.freeze([
  "Customer products", "Suite", "Shared foundations", "Release and distribution",
  "Quality and security", "Help and documentation", "Internal engineering"
]);

const WORKSTREAM_REPOSITORIES = Object.freeze({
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
});

export const REQUIRED_BRIGHTDESK_REPOSITORIES = Object.freeze(
  [...new Set(Object.values(WORKSTREAM_REPOSITORIES).flat())].sort()
);
const ALLOWED_BRIGHTDESK_REPOSITORIES = new Set(
  REQUIRED_BRIGHTDESK_REPOSITORIES.map((repository) => repository.toLowerCase())
);

const WORKSTREAM_BY_REPOSITORY = new Map(
  Object.entries(WORKSTREAM_REPOSITORIES).flatMap(([workstream, repositories]) =>
    repositories.map((repository) => [repository.toLowerCase(), workstream])
  )
);

export function projectWorkstreamForRepository(repository) {
  if (typeof repository !== "string") return null;
  return WORKSTREAM_BY_REPOSITORY.get(repository.trim().toLowerCase()) || null;
}

export function draftSourceRepositoryFromBody(body, owner = "conz20") {
  if (typeof body !== "string") return null;
  const match = body.match(/^Source:\s*https:\/\/github\.com\/([^/]+)\/(Brightdesk-[^/]+)\/(?:issues\/\d+|pull\/\d+|tree\/.+)\s*$/im);
  if (!match || match[1].toLowerCase() !== owner.toLowerCase()) return null;
  const repository = match[2];
  if (!ALLOWED_BRIGHTDESK_REPOSITORIES.has(repository.toLowerCase())) return null;
  return repository;
}

export function branchWorkItemFromComparison({ owner, repository, defaultBranch, branch, comparison }) {
  if (typeof owner !== "string" || !owner.trim()
      || typeof repository !== "string" || !ALLOWED_BRIGHTDESK_REPOSITORIES.has(repository.toLowerCase())
      || typeof defaultBranch !== "string" || !defaultBranch.trim()
      || typeof branch !== "string" || !branch.trim()
      || !comparison || !["ahead", "behind", "identical", "diverged"].includes(comparison.status)
      || !Number.isSafeInteger(comparison.ahead_by) || comparison.ahead_by < 0
      || !Number.isSafeInteger(comparison.behind_by) || comparison.behind_by < 0
      || !Array.isArray(comparison.files)) {
    throw new TypeError("GitHub returned incomplete branch comparison evidence");
  }
  if (branch === defaultBranch || comparison.ahead_by === 0 || comparison.files.length === 0) return null;
  return {
    id: "branch:" + owner + "/" + repository + ":" + branch,
    type: "Branch",
    repository,
    branch,
    number: branch,
    state: "OPEN",
    title: "Unlinked branch: " + branch,
    url: "https://github.com/" + owner + "/" + repository + "/tree/" + branch,
    aheadBy: comparison.ahead_by,
    behindBy: comparison.behind_by,
    changedFiles: comparison.files.length
  };
}
export function missingProjectTokenScopes(scopes) {
  const available = new Set(String(scopes ?? "").split(",").map((scope) => scope.trim().toLowerCase()).filter(Boolean));
  return ["project"].filter((scope) => !available.has(scope));
}
export function safePublicError(error) {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  if (/Project #4 token must be a classic PAT with the project scope/i.test(message)) {
    return "the Project #4 token needs a classic PAT with project scope";
  }
  if (/Project token account does not match the configured owner/i.test(message)) {
    return "the Project #4 token belongs to a different GitHub account";
  }
  if (/owner-scoped GitHub Project token was not provided/i.test(message)) {
    return "the Project #4 token is missing";
  }
  if (/short-lived Brightdesk repository-read token was not provided/i.test(message)) {
    return "the repository-read token is missing";
  }
  if (/GitHub REST 401|Bad credentials|authentication failed/i.test(message)) {
    return "GitHub rejected an authentication credential";
  }
  if (/GitHub REST 403 during installation repository inventory/i.test(message)) {
    return "the GitHub App could not list its installed Brightdesk repositories";
  }
  if (/Branch inventory incomplete|branch inventory exceeded|pull-request history exceeded|branch comparison evidence/i.test(message)) {
    return "the 29-repository branch inventory could not be completed safely";
  }
  if (/GitHub GraphQL permission denied during Project #4 board read/i.test(message)) {
    return "the Project #4 board credential was denied access";
  }
  if (/GitHub GraphQL permission denied during pull-request check rollup/i.test(message)) {
    return "the GitHub App needs Checks: read and Commit statuses: read to inspect exact-head check rollups";
  }
  if (/GitHub GraphQL permission denied during (?:open issue\/PR inventory|repository issue\/PR inventory|closed issue history|closed pull-request history)/i.test(message)) {
    return "the GitHub App was denied issue or pull-request read access";
  }
  if (/GitHub REST 403|GitHub GraphQL 403|Resource not accessible by integration|FORBIDDEN/i.test(message)) {
    return "GitHub denied a permission required by the monitor";
  }
  if (/Project #4 was not found or is not accessible/i.test(message)) {
    return "Project #4 could not be found or accessed";
  }
  if (/Project #4 title does not match/i.test(message)) {
    return "Project #4 identity did not match the expected board";
  }
  if (/Project #4 Status options are not the exact approved five/i.test(message)) {
    return "Project #4 Status options do not match the approved five";
  }
  if (/Project #4 Workstream options are not the exact approved seven/i.test(message)) {
    return "Project #4 Workstream options do not match the approved seven";
  }
  if (/draft card whose Brightdesk source repository could not be identified/i.test(message)) {
    return "a Project #4 draft card source could not be matched safely";
  }
  if (/Issue\/PR inventory incomplete/i.test(message)) {
    if (/pull-request check rollup|closed pull-request history/i.test(message)) {
      return "a pull-request inventory query could not be read completely";
    }
    if (/closed issue history|open issue\/PR inventory/i.test(message)) {
      return "an issue inventory query could not be read completely";
    }
    if (/GitHub GraphQL permission denied/i.test(message)) {
      return "the GitHub App was denied issue or pull-request read access";
    }
    return "a repository issue/PR inventory could not be read completely";
  }
  if (/empty, incomplete, duplicate or out-of-owner Brightdesk inventory/i.test(message)) {
    return "the installed Brightdesk repository inventory was incomplete or invalid";
  }
  if (/redacted card|issue\/PR card details were unavailable|draft-card details were unavailable/i.test(message)) {
    return "Project #4 contains cards whose source details are unavailable; refusing to add duplicates";
  }
  if (/duplicate cards/i.test(message)) {
    return "Project #4 contains duplicate work-item cards";
  }
  if (/GitHub GraphQL permission denied during Project #4 card add/i.test(message)) {
    return "the Project #4 token was denied a card-add operation";
  }
  if (/GitHub GraphQL permission denied during Project #4 field update/i.test(message)) {
    return "the Project #4 token was denied a board-field update operation";
  }
  if (/GitHub GraphQL permission denied during Project #4 archive/i.test(message)) {
    return "the Project #4 token was denied archiving an unapproved card";
  }
  if (/GitHub GraphQL request failed during Project #4 archive/i.test(message)) {
    return "GitHub rejected archiving an unapproved Project card";
  }
  if (/GitHub did not confirm archiving the Project item/i.test(message)) {
    return "GitHub did not confirm archiving an unapproved Project card";
  }
  if (/outside-scope card archive incomplete/i.test(message)) {
    return "the Project #4 board could not finish archiving cards outside the approved repositories";
  }
  if (/outside-scope card archive is pending/i.test(message)) {
    return "the Project #4 board still has cards outside the approved repositories; cleanup continues on the next scheduled run";
  }
  if (/Could not archive an unapproved Project card/i.test(message)) {
    return "one or more outside-scope Project cards could not be archived";
  }
  if (/GitHub GraphQL permission denied during Project #4 update/i.test(message)) {
    return "the Project #4 token was denied write access";
  }
  if (/GitHub GraphQL request failed during Project #4 card add/i.test(message)) {
    return "GitHub rejected a Project #4 card-add operation";
  }
  if (/GitHub GraphQL request failed during Project #4 field update/i.test(message)) {
    return "GitHub rejected a Project #4 field-update operation";
  }
  if (/GitHub GraphQL request failed during Project #4 update/i.test(message)) {
    return "GitHub rejected a Project #4 board write";
  }
  if (/GitHub did not return the newly added (draft )?Project item ID/i.test(message)) {
    return "GitHub did not confirm adding a Project card";
  }
  if (/GitHub did not confirm the Project field update/i.test(message)) {
    return "GitHub did not confirm a Project field update";
  }
  if (/Project #4 update\(s\) could not be completed/i.test(message)) {
    return "one or more board updates failed";
  }
  if (/GitHub GraphQL request failed/i.test(message)) {
    return "GitHub rejected a GraphQL request";
  }
  return "an unexpected monitor error occurred";
}

function safeUpdateFailureCategories(errors) {
  if (!Array.isArray(errors)) return "not available";
  const counts = new Map();
  for (const detail of errors) {
    const category = safePublicError(detail);
    counts.set(category, (counts.get(category) || 0) + 1);
  }
  return [...counts.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([category, count]) => category + " (" + count + ")")
    .join("; ") || "not available";
}

function safeCount(value) {
  return Number.isSafeInteger(value) && value >= 0 ? String(value) : "unknown";
}

export function buildSafeSummary({ checkedAt, result, error, projectTokenCapabilities = null }) {
  const safeTime = typeof checkedAt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(checkedAt)
    ? checkedAt : "not available";
  const lines = [
    "## Brightdesk Project #4 monitor",
    "",
    "- Checked: " + safeTime,
    "- Result: " + (error ? "BLOCKED" : "completed"),
    "- Mode: " + (result ? (result.dryRun ? "dry-run (no board writes)" : "write-enabled") : "not started")
  ];
  if (projectTokenCapabilities) {
    lines.push(
      "- Project token type: " + (projectTokenCapabilities.classicToken ? "classic PAT" : "classic PAT not confirmed"),
      "- Project token project scope: " + (projectTokenCapabilities.projectScope ? "yes" : "no")
    );
  }
  if (result) {
    lines.push(
      "- Brightdesk repositories checked: " + safeCount(result.repositories),
      "- Open issues and pull requests: " + safeCount(result.issueAndPullRequestCount),
      "- Unlinked branches ahead of the default branch: " + safeCount(result.branchWorkItemCount),
      "- Existing Project cards before sync: " + safeCount(result.boardItemCountBefore),
      "- Cards outside the approved 29-repository scope: " + safeCount(result.unapprovedBoardItemCount),
      "- Missing cards found: " + safeCount(result.missingBefore),
      "- Planned changes: " + safeCount(Array.isArray(result.changes) ? result.changes.length : null),
      "- Planned mutations: " + safeCount(result.plannedMutations),
      "- Completed Project mutations: " + safeCount(result.mutations),
      "- Deferred items: " + safeCount(result.deferred),
      "- Failed operations: " + safeCount(Array.isArray(result.errors) ? result.errors.length : null),
      "- Missing Workstream metadata: " + safeCount(result.missingWorkstreamMetadata),
      "- Missing Priority metadata: " + safeCount(result.missingPriorityMetadata)
    );
    const fieldOptions = result.fieldOptions || {};
    for (const name of ["Workstream", "Priority"]) {
      const choices = Array.isArray(fieldOptions[name])
        ? fieldOptions[name].filter((choice) => typeof choice === "string").slice(0, 30)
        : [];
      lines.push("- " + name + " field choices: " + (choices.length ? choices.join(", ") : "not available"));
    }
    if (Array.isArray(result.errors) && result.errors.length) {
      lines.push("- Board write failure categories: " + safeUpdateFailureCategories(result.errors));
    }
  }
  if (error) lines.push("- Diagnostic: " + safePublicError(error));
  lines.push("", "Card names, issue/PR numbers, item contents, tokens and detailed diagnostics are not included. Only the approved Workstream and Priority choice labels are shown.", "");
  return lines.join("\n");
}


export function emitSafeRunSummary(log, summary) {
  if (typeof log !== "function") throw new TypeError("log must be a function");
  log(buildSafeSummary(summary));
}

export function missingRequiredStatuses(statuses) {
  if (!Array.isArray(statuses)) throw new TypeError("statuses must be an array");
  const available = new Set(statuses.filter((item) => typeof item === "string"));
  return REQUIRED_STATUSES.filter((status) => !available.has(status));
}

export function unexpectedProjectStatuses(statuses) {
  if (!Array.isArray(statuses)) throw new TypeError("statuses must be an array");
  const expected = new Set(REQUIRED_STATUSES);
  return [...new Set(statuses.filter((name) => typeof name === "string" && !expected.has(name)))].sort();
}

export function selectBrightdeskRepositories(repositories) {
  if (!Array.isArray(repositories)) throw new TypeError("repositories must be an array");
  return repositories.filter((repository) =>
    repository && typeof repository.name === "string" &&
    ALLOWED_BRIGHTDESK_REPOSITORIES.has(repository.name.toLowerCase())
  );
}

function countsAreAllSuccessful(counts, expectedCount) {
  if (!Array.isArray(counts) || !Number.isSafeInteger(expectedCount) || expectedCount < 0) {
    return false;
  }

  let successfulCount = 0;
  for (const entry of counts) {
    if (!entry || !Number.isSafeInteger(entry.count) || entry.count < 0) return false;
    if (entry.state === "SUCCESS") {
      successfulCount += entry.count;
    } else if (entry.count > 0) {
      return false;
    }
  }
  return successfulCount === expectedCount;
}

export function exactHeadChecksPassed(checks) {
  if (!checks || checks.state !== "SUCCESS"
      || !Number.isSafeInteger(checks.totalCount) || checks.totalCount < 1
      || !Number.isSafeInteger(checks.checkRunCount) || checks.checkRunCount < 0
      || !Number.isSafeInteger(checks.statusContextCount) || checks.statusContextCount < 0
      || checks.checkRunCount + checks.statusContextCount !== checks.totalCount) {
    return false;
  }

  return countsAreAllSuccessful(checks.checkRunCountsByState, checks.checkRunCount)
    && countsAreAllSuccessful(checks.statusContextCountsByState, checks.statusContextCount);
}

export function pullRequestHasChanges(item) {
  return item?.type === "PullRequest" && Number.isInteger(item.changedFiles) && item.changedFiles > 0;
}

export function issueHasReadinessEvidence(issue) {
  const body = typeof issue?.body === "string" ? issue.body : "";
  const match = body.match(/(?:^|\n)#{1,6}\s*(?:acceptance criteria|definition of done|completion criteria|success criteria)\s*:?\s*\n([\s\S]*?)(?=\n#{1,6}\s|$)/i);
  if (!match) return false;
  return match[1].split(/\r?\n/).some((line) =>
    /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s*)?\S/.test(line)
  );
}

export function branchBelongsToIssue(branchName, issueNumber) {
  if (typeof branchName !== "string" || !Number.isSafeInteger(issueNumber) || issueNumber < 1) return false;
  return new RegExp("(?:^|[/_-])#?" + String(issueNumber) + "(?=$|[/_-])").test(branchName);
}

function pullRequestChecksPassed(item) {
  const lastCommit = item?.type === "PullRequest" ? item.commits?.nodes?.at(-1)?.commit : null;
  const rollup = lastCommit?.statusCheckRollup;
  return lastCommit?.oid === item?.headRefOid && exactHeadChecksPassed({
    state: rollup?.state,
    totalCount: rollup?.contexts?.totalCount,
    checkRunCount: rollup?.contexts?.checkRunCount,
    checkRunCountsByState: rollup?.contexts?.checkRunCountsByState,
    statusContextCount: rollup?.contexts?.statusContextCount,
    statusContextCountsByState: rollup?.contexts?.statusContextCountsByState
  });
}

export async function fetchWithRetry(fetchImpl, url, init, { attempts = 4, sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms)), now = Date.now } = {}) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, init);
    } catch (error) {
      lastError = error;
      if (attempt + 1 >= attempts) throw error;
      await sleep(Math.min(1000 * (2 ** attempt), 15000));
      continue;
    }
    let retryable = response.status === 408 || response.status === 429 || response.status >= 500;
    if (response.status === 403) {
      const detail = await response.clone().text().catch(() => "");
      retryable = response.headers.get("x-ratelimit-remaining") === "0" || /secondary rate limit|abuse detection/i.test(detail);
    }
    if (!retryable || attempt + 1 >= attempts) return response;
    const retryAfter = Number(response.headers.get("retry-after"));
    const resetAt = Number(response.headers.get("x-ratelimit-reset"));
    const serverDelay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 :
      Number.isFinite(resetAt) && resetAt > 0 ? Math.max(0, resetAt * 1000 - now()) : 0;
    await sleep(Math.min(serverDelay || 1000 * (2 ** attempt), 15000));
  }
  throw lastError || new Error("GitHub request retry limit reached");
}

export function preferLinkedPullRequestStatus(previous, candidate) {
  if (!candidate || typeof candidate.status !== "string") return previous || null;
  if (!previous || typeof previous.status !== "string") return candidate;
  const previousIsOpen = previous.isOpen === true;
  const candidateIsOpen = candidate.isOpen === true;
  if (previousIsOpen !== candidateIsOpen) return candidateIsOpen ? candidate : previous;
  const rank = new Map([["Backlog", 1], ["Ready", 2], ["In progress", 3], ["In review", 4], ["Done", 5]]);
  return (rank.get(candidate.status) || 0) > (rank.get(previous.status) || 0) ? candidate : previous;
}

export function mapProjectStatus({
  type, state, stateReason, isDraft = false, merged = false, mergeable = "UNKNOWN",
  currentStatus = null, checksPassed = false, hasChanges = false,
  hasAssignees = false, hasReadinessEvidence = false, hasActiveBranch = false,
  linkedPullRequestStatus = null
}) {
  if (type === "Issue") {
    if (state === "CLOSED") return String(stateReason || "").toUpperCase() === "COMPLETED" ? "Done" : null;
    if (state !== "OPEN") return null;
    if (linkedPullRequestStatus === "In review") return "In review";
    if (hasAssignees || hasActiveBranch || linkedPullRequestStatus === "In progress") return "In progress";
    return hasReadinessEvidence ? "Ready" : "Backlog";
  }
  if (type === "PullRequest") {
    // A merged PR is not product acceptance; leave its existing Status unchanged.
    if (merged) return null;
    if (state === "CLOSED") return null;
    if (state !== "OPEN") return null;
    if (!hasChanges) return "Backlog";
    if (isDraft || !checksPassed || mergeable !== "MERGEABLE") return "In progress";
    return "In review";
  }
  if (type === "Branch") return state === "OPEN" ? "In progress" : null;
  return null;
}

export function initialProjectStatus({ type, desiredStatus, hasChanges = false }) {
  if (desiredStatus) return desiredStatus;
  if (type === "Branch") return "In progress";
  if (type === "Issue") return "Backlog";
  return hasChanges ? "In progress" : "Backlog";
}

function authHeaders(token) {
  return {
    accept: "application/vnd.github+json",
    authorization: "Bearer " + token,
    "x-github-api-version": "2022-11-28",
    "user-agent": "Brightdesk-AI-project-4-monitor"
  };
}

async function inspectProjectToken(owner, token) {
  const response = await fetchWithRetry(fetch, API + "/user", {
    headers: authHeaders(token),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) {
    throw new Error("GitHub REST " + response.status + " during Project token identity check");
  }
  const account = await response.json().catch(() => ({}));
  const rawScopes = response.headers.get("x-oauth-scopes");
  const missingScopes = missingProjectTokenScopes(rawScopes);
  const classicToken = typeof rawScopes === "string" && rawScopes.trim().length > 0;
  if (typeof account.login !== "string" || account.login.toLowerCase() !== owner.toLowerCase()) {
    throw new Error("Project token account does not match the configured owner");
  }
  return {
    classicToken,
    projectScope: !missingScopes.includes("project"),
    repoScope: !missingScopes.includes("repo"),
    ownerMatches: true,
    missingScopes
  };
}

async function restJson(path, token) {
  const response = await fetchWithRetry(fetch, API + path, { headers: authHeaders(token), signal: AbortSignal.timeout(30000) });
  if (!response.ok) {
    const operation = path.startsWith("/installation/repositories")
      ? "installation repository inventory" : "repository metadata read";
    throw new Error("GitHub REST " + response.status + " during " + operation);
  }
  return response.json();
}

function graphqlOperation(query, variables) {
  if (variables && typeof variables.login === "string" && variables.number === 4) return "Project #4 board read";
  if (typeof query === "string" && query.includes("pullRequests(") && query.includes("states:[CLOSED]")) return "closed pull-request history";
  if (typeof query === "string" && query.includes("issues(") && query.includes("states:[CLOSED]")) return "closed issue history";
  if (typeof query === "string" && query.includes("statusCheckRollup")) return "open pull-request check rollup";
  if (variables && typeof variables.name === "string") return "open issue/PR inventory";
  if (typeof query === "string" && query.includes("addProjectV2DraftIssue")) return "Project #4 card add";
  if (typeof query === "string" && query.includes("updateProjectV2ItemFieldValue")) return "Project #4 field update";
  if (typeof query === "string" && query.includes("archiveProjectV2Item")) return "Project #4 archive";
  return "Project #4 update";
}

async function graphql(query, variables, token) {
  const response = await fetchWithRetry(fetch, GRAPHQL, {
    method: "POST",
    headers: { ...authHeaders(token), "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(30000)
  });
  const payload = await response.json().catch(() => ({}));
  const operation = graphqlOperation(query, variables);
  const permissionDenied = response.status === 401 || response.status === 403 || payload.errors?.some((item) => /Resource not accessible by|FORBIDDEN|not authorized/i.test(item?.message || ""));
  if (permissionDenied) {
    throw new Error("GitHub GraphQL permission denied during " + operation);
  }
  if (!response.ok || payload.errors?.length) {
    throw new Error("GitHub GraphQL request failed during " + operation);
  }
  return payload.data;
}

async function listInstallationRepositories(owner, token) {
  const all = [];
  for (let page = 1; page <= 10; page += 1) {
    const payload = await restJson("/installation/repositories?per_page=100&page=" + page, token);
    if (!Array.isArray(payload.repositories)) throw new Error("GitHub App installation returned an invalid repository list");
    all.push(...payload.repositories);
    if (payload.repositories.length < 100) break;
    if (page === 10) throw new Error("GitHub App repository list exceeded the safe pagination limit");
  }
  const repos = all.filter((repo) => repo?.owner?.login?.toLowerCase() === owner.toLowerCase() &&
    typeof repo.name === "string" && repo.name.startsWith("Brightdesk-"));
  const unique = new Map(repos.map((repo) => [repo.name, repo]));
  return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const PROJECT_QUERY = [
  "query($login:String!,$number:Int!,$cursor:String) {",
  "  user(login:$login) { projectV2(number:$number) { id title url",
  "    fields(first:100) { nodes { ... on ProjectV2Field { id name } ... on ProjectV2SingleSelectField { id name options { id name } } } }",
  "    items(first:100,after:$cursor) { pageInfo { hasNextPage endCursor } nodes { id type content { __typename ... on DraftIssue { id title body } ... on Issue { id number title url state stateReason repository { nameWithOwner } } ... on PullRequest { id number title url state isDraft merged headRefOid baseRefOid commits(last:1) { totalCount nodes { commit { oid } } } repository { nameWithOwner } } } fieldValues(first:30) { nodes { ... on ProjectV2ItemFieldSingleSelectValue { name field { ... on ProjectV2SingleSelectField { name } } } } } } }",
  "  } }",
  "}"
].join("\n");

const ISSUE_QUERY = "query($owner:String!,$name:String!,$cursor:String){repository(owner:$owner,name:$name){issues(first:100,after:$cursor,states:[OPEN]){pageInfo{hasNextPage endCursor}nodes{id number title body url state stateReason assignees(first:1){totalCount}}}}}";
const CLOSED_ISSUE_QUERY = "query($owner:String!,$name:String!,$cursor:String){repository(owner:$owner,name:$name){issues(first:100,after:$cursor,states:[CLOSED]){pageInfo{hasNextPage endCursor}nodes{id number title url state stateReason}}}}";
const PULL_REQUEST_QUERY = `query($owner:String!,$name:String!,$cursor:String){repository(owner:$owner,name:$name){pullRequests(first:100,after:$cursor,states:[OPEN]){pageInfo{hasNextPage endCursor}nodes{id number title url state isDraft merged mergeable changedFiles headRefName headRefOid baseRefOid closingIssuesReferences(first:20){nodes{id number}} commits(last:1){totalCount nodes{commit{oid statusCheckRollup{state contexts(first:1){totalCount checkRunCount checkRunCountsByState{state count} statusContextCount statusContextCountsByState{state count}}}}}}}}}}`;
const CLOSED_PULL_REQUEST_QUERY = `query($owner:String!,$name:String!,$cursor:String){repository(owner:$owner,name:$name){pullRequests(first:100,after:$cursor,states:[CLOSED]){pageInfo{hasNextPage endCursor}nodes{id number title url state merged headRefName closingIssuesReferences(first:20){nodes{id number}}}}}}`;

async function readProjectBoard(owner, token) {
  let cursor = null;
  const items = [];
  let project = null;
  do {
    const data = await graphql(PROJECT_QUERY, { login: owner, number: 4, cursor }, token);
    project = data?.user?.projectV2;
    if (!project) throw new Error("Project #4 was not found or is not accessible to the GitHub App");
    items.push(...(project.items?.nodes || []));
    cursor = project.items?.pageInfo?.hasNextPage ? project.items.pageInfo.endCursor : null;
    if (project.items?.pageInfo?.hasNextPage && !cursor) throw new Error("Project #4 pagination did not return a cursor");
  } while (cursor);
  if (project.title !== "@conz20's Brightdesk Portfolio") throw new Error("Project #4 title does not match @conz20's Brightdesk Portfolio; refusing to update a different board");
  return { project, items };
}

async function readConnection(owner, repoName, token, query, connectionName, type) {
  const results = [];
  let cursor = null;
  do {
    const data = await graphql(query, { owner, name: repoName, cursor }, token);
    const repository = data?.repository;
    if (!repository) throw new Error("Issue/PR access was not available for " + repoName);
    const connection = repository[connectionName];
    if (!connection || !Array.isArray(connection.nodes)) throw new Error("GitHub returned an invalid " + connectionName + " connection for " + repoName);
    results.push(...connection.nodes.map((item) => ({ ...item, type, repository: repoName })));
    cursor = connection.pageInfo?.hasNextPage ? connection.pageInfo.endCursor : null;
    if (connection.pageInfo?.hasNextPage && !cursor) throw new Error("GitHub did not return a pagination cursor for " + repoName);
  } while (cursor);
  return results;
}

async function readAllWorkItems(owner, repos, token) {
  const items = [];
  const failures = [];
  for (const repo of repos) {
    try {
      items.push(...await readConnection(owner, repo.name, token, ISSUE_QUERY, "issues", "Issue"));
      items.push(...await readConnection(owner, repo.name, token, CLOSED_ISSUE_QUERY, "issues", "Issue"));
      items.push(...await readConnection(owner, repo.name, token, PULL_REQUEST_QUERY, "pullRequests", "PullRequest"));
      items.push(...await readConnection(owner, repo.name, token, CLOSED_PULL_REQUEST_QUERY, "pullRequests", "PullRequest"));
    } catch (error) {
      failures.push(repo.name + ": " + (error instanceof Error ? error.message : "unknown issue/PR access error"));
    }
  }
  return { items, failures };
}

async function readAllUnlinkedBranchWorkItems(owner, repos, token) {
  const items = [];
  const failures = [];
  for (const repo of repos) {
    try {
      const repositoryFullName = owner + "/" + repo.name;
      if (typeof repo.default_branch !== "string" || !repo.default_branch) {
        throw new Error("default branch metadata is unavailable");
      }
      const pullRequestHeads = new Set();
      let pullRequestsComplete = false;
      for (let page = 1; page <= 20; page += 1) {
        const pullRequests = await restJson(
          "/repos/" + owner + "/" + repo.name + "/pulls?state=all&per_page=100&page=" + page,
          token
        );
        if (!Array.isArray(pullRequests)) throw new Error("pull-request history returned an invalid response");
        for (const pullRequest of pullRequests) {
          if (pullRequest.head?.repo?.full_name?.toLowerCase() === repositoryFullName.toLowerCase()
              && typeof pullRequest.head.ref === "string") {
            pullRequestHeads.add(pullRequest.head.ref);
          }
        }
        if (pullRequests.length < 100) {
          pullRequestsComplete = true;
          break;
        }
      }
      if (!pullRequestsComplete) throw new Error("pull-request history exceeded the safe pagination limit");

      const branches = [];
      let branchesComplete = false;
      for (let page = 1; page <= 20; page += 1) {
        const pageItems = await restJson(
          "/repos/" + owner + "/" + repo.name + "/branches?per_page=100&page=" + page,
          token
        );
        if (!Array.isArray(pageItems)) throw new Error("branch inventory returned an invalid response");
        branches.push(...pageItems);
        if (pageItems.length < 100) {
          branchesComplete = true;
          break;
        }
      }
      if (!branchesComplete) throw new Error("branch inventory exceeded the safe pagination limit");

      for (const branch of branches) {
        if (branch.name === repo.default_branch || pullRequestHeads.has(branch.name)) continue;
        const comparePath = "/repos/" + owner + "/" + repo.name + "/compare/" +
          encodeURIComponent(repo.default_branch) + "..." + encodeURIComponent(branch.name);
        const comparison = await restJson(comparePath, token);
        const item = branchWorkItemFromComparison({
          owner,
          repository: repo.name,
          defaultBranch: repo.default_branch,
          branch: branch.name,
          comparison
        });
        if (item) items.push(item);
      }
    } catch (error) {
      failures.push(repo.name + ": " + (error instanceof Error ? error.message : "unknown branch inventory error"));
    }
  }
  return { items, failures };
}
async function addProjectDraftItem(projectId, title, body, token) {
  const mutation = "mutation($project:ID!,$title:String!,$body:String){addProjectV2DraftIssue(input:{projectId:$project,title:$title,body:$body}){projectItem{id}}}";
  const data = await graphql(mutation, { project: projectId, title, body }, token);
  const itemId = data?.addProjectV2DraftIssue?.projectItem?.id;
  if (!itemId) throw new Error("GitHub did not return the newly added draft Project item ID");
  return itemId;
}

async function updateProjectStatus(projectId, itemId, fieldId, optionId, token) {
  const mutation = "mutation($project:ID!,$item:ID!,$field:ID!,$option:String!){updateProjectV2ItemFieldValue(input:{projectId:$project,itemId:$item,fieldId:$field,value:{singleSelectOptionId:$option}}){projectV2Item{id}}}";
  const data = await graphql(mutation, { project: projectId, item: itemId, field: fieldId, option: optionId }, token);
  if (!data?.updateProjectV2ItemFieldValue?.projectV2Item?.id) {
    throw new Error("GitHub did not confirm the Project field update");
  }
}

async function archiveProjectItem(projectId, itemId, token) {
  const mutation = "mutation($project:ID!,$item:ID!){archiveProjectV2Item(input:{projectId:$project,itemId:$item}){item{id}}}";
  const data = await graphql(mutation, { project: projectId, item: itemId }, token);
  if (!data?.archiveProjectV2Item?.item?.id) {
    throw new Error("GitHub did not confirm archiving the Project item");
  }
}

export function draftSourceIdFromBody(body) {
  if (typeof body !== "string") return null;
  const match = body.match(/<!--\s*brightdesk-project4-source-id:\s*([^\s]+)\s*-->/);
  return match?.[1] || null;
}

function isApprovedRepositoryFullName(fullName, owner = "conz20") {
  if (typeof fullName !== "string") return false;
  const parts = fullName.split("/");
  return parts.length === 2 && parts[0].toLowerCase() === owner.toLowerCase() &&
    ALLOWED_BRIGHTDESK_REPOSITORIES.has(parts[1].toLowerCase());
}

function sourceUrlFromDraftBody(body) {
  if (typeof body !== "string") return null;
  return body.match(/^Source:\s*(https:\/\/github\.com\/[^\s]+)\s*$/im)?.[1] || null;
}

export function findUnapprovedProjectItems(items, owner = "conz20") {
  if (!Array.isArray(items)) throw new TypeError("items must be an array");
  const unapproved = [];
  for (const item of items) {
    const content = item?.content;
    if (["Issue", "PullRequest"].includes(content?.__typename)) {
      if (!isApprovedRepositoryFullName(content.repository?.nameWithOwner, owner)) {
        unapproved.push({ itemId: item.id, type: content.__typename });
      }
      continue;
    }
    if (content?.__typename !== "DraftIssue") continue;
    const marker = draftSourceIdFromBody(content.body);
    const trackedByTitle = typeof content.title === "string" && content.title.startsWith("[Brightdesk]");
    if (!marker && !trackedByTitle) continue;
    const sourceUrl = sourceUrlFromDraftBody(content.body);
    const repository = sourceUrl
      ? draftSourceRepositoryFromBody("Source: " + sourceUrl, owner)
      : null;
    if (!repository) {
      unapproved.push({ itemId: item.id, type: "DraftIssue" });
      continue;
    }
    if (marker?.startsWith("branch:")) {
      const branch = marker.match(/^branch:([^/]+)\/([^:]+):.+$/);
      if (!branch || branch[1].toLowerCase() !== owner.toLowerCase() ||
          branch[2].toLowerCase() !== repository.toLowerCase()) {
        unapproved.push({ itemId: item.id, type: "DraftIssue" });
      }
    }
  }
  return unapproved;
}

export function buildStatusIndex(items, sourceItems = []) {
  const byContent = new Map();
  const counts = new Map();
  const pullRequestsByBranch = new Map();
  for (const source of sourceItems) {
    if (source?.type === "PullRequest" && typeof source.repository === "string" && typeof source.headRefName === "string") {
      const key = source.repository + "|" + source.headRefName;
      const previous = pullRequestsByBranch.get(key);
      if (!previous || (source.state === "OPEN" && previous.state !== "OPEN")) {
        pullRequestsByBranch.set(key, source);
      }
    }
  }
  for (const item of items) {
    const content = item.content;
    if (item.type === "REDACTED" || content?.__typename === "REDACTED") {
      throw new Error("Project #4 contains a redacted card; refusing to add potentially duplicate work items");
    }
    if (["ISSUE", "PULL_REQUEST"].includes(item.type) && !["Issue", "PullRequest"].includes(content?.__typename)) {
      throw new Error("Project #4 issue/PR card details were unavailable; refusing to add potentially duplicate work items");
    }
    if (item.type === "DRAFT_ISSUE" && content?.__typename !== "DraftIssue") {
      throw new Error("Project #4 draft-card details were unavailable; refusing to add potentially duplicate work items");
    }
    const isDraft = content?.__typename === "DraftIssue";
    let sourceId = isDraft
      ? draftSourceIdFromBody(content.body)
      : (["Issue", "PullRequest"].includes(content?.__typename) ? content.id : null);
    if (isDraft && typeof sourceId === "string") {
      const branchMatch = sourceId.match(/^branch:[^/]+\/(Brightdesk-[^:]+):(.+)$/);
      if (branchMatch) {
        const linkedPullRequest = pullRequestsByBranch.get(branchMatch[1] + "|" + branchMatch[2]);
        if (linkedPullRequest) sourceId = linkedPullRequest.id;
      }
    }
    if (!sourceId) {
      if (isDraft && typeof content.title === "string" && content.title.startsWith("[Brightdesk]")) {
        throw new Error("Project #4 contains a Brightdesk draft card without its source marker; no board changes were made");
      }
      continue;
    }
    if (byContent.has(sourceId)) {
      const label = content.repository?.nameWithOwner
        ? content.repository.nameWithOwner + " #" + content.number
        : (content.title || "a draft work item");
      throw new Error("Project #4 contains duplicate cards for " + label + "; no board changes were made");
    }
    const status = (item.fieldValues?.nodes || []).find((value) => value.field?.name === "Status")?.name || null;
    const fieldValues = item.fieldValues?.nodes || [];
    const workstream = fieldValues.find((value) => value.field?.name === "Workstream")?.name || null;
    const priority = fieldValues.find((value) => value.field?.name === "Priority")?.name || null;
    byContent.set(sourceId, { itemId: item.id, status, workstream, priority, content, draftItem: isDraft });
    const key = status || "No status";
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return { byContent, counts: Object.fromEntries(counts) };
}

async function reconcileBoard(owner, projectToken, repositoryToken, { dryRun = true } = {}) {
  const installedRepositories = await listInstallationRepositories(owner, repositoryToken);
  const repos = selectBrightdeskRepositories(installedRepositories);
  const repositoryNames = repos.map((repository) => repository.name);
  const selectedNames = new Set(repositoryNames.map((name) => name.toLowerCase()));
  const missingRepositories = REQUIRED_BRIGHTDESK_REPOSITORIES.filter(
    (name) => !selectedNames.has(name.toLowerCase())
  );
  if (repos.length !== REQUIRED_BRIGHTDESK_REPOSITORIES.length ||
    missingRepositories.length > 0 ||
    new Set(repositoryNames.map((name) => name.toLowerCase())).size !== repositoryNames.length ||
    repos.some((repository) => repository.owner?.login?.toLowerCase() !== owner.toLowerCase())) {
    throw new Error("GitHub App returned an empty, incomplete, duplicate or out-of-owner Brightdesk inventory. No Project #4 changes were made.");
  }
  const { project, items: boardItems } = await readProjectBoard(owner, projectToken);
  const statusField = (project.fields?.nodes || []).find((field) => field.name === "Status" && Array.isArray(field.options));
  if (!statusField) throw new Error("Project #4 does not expose the expected single-select Status field; no board changes were made");
  const statusOptions = new Map(statusField.options.map((option) => [option.name, option.id]));
  const availableStatuses = statusField.options.map((option) => option.name);
  const workstreamField = (project.fields?.nodes || []).find((field) =>
    field.name === "Workstream" && Array.isArray(field.options)
  );
  if (!workstreamField) throw new Error("Project #4 does not expose the expected single-select Workstream field; no board changes were made");
  const workstreamOptions = new Map(workstreamField.options.map((option) => [option.name, option.id]));
  const availableWorkstreams = workstreamField.options.map((option) => option.name);
  const fieldOptions = Object.fromEntries((project.fields?.nodes || [])
    .filter((field) => ["Workstream", "Priority"].includes(field.name) && Array.isArray(field.options))
    .map((field) => [field.name, field.options.map((option) => option.name)]));
  const missingWorkstreams = REQUIRED_WORKSTREAMS.filter((name) => !workstreamOptions.has(name));
  const unexpectedWorkstreams = availableWorkstreams.filter((name) => !REQUIRED_WORKSTREAMS.includes(name));
  if (missingWorkstreams.length || unexpectedWorkstreams.length || availableWorkstreams.length !== REQUIRED_WORKSTREAMS.length) {
    throw new Error("Project #4 Workstream options are not the exact approved seven; no board changes were made");
  }
  const missingStatuses = missingRequiredStatuses(availableStatuses);
  const unexpectedStatuses = unexpectedProjectStatuses(availableStatuses);
  if (missingStatuses.length || unexpectedStatuses.length || availableStatuses.length !== REQUIRED_STATUSES.length) {
    throw new Error("Project #4 Status options are not the exact approved five. Missing: " +
      (missingStatuses.join(", ") || "none") + ". Unexpected: " + (unexpectedStatuses.join(", ") || "none") +
      ". No board changes were made.");
  }
  const issueSource = await readAllWorkItems(owner, repos, repositoryToken);
  if (issueSource.failures.length) throw new Error("Issue/PR inventory incomplete; no Project #4 changes were made. " + issueSource.failures.join(" | "));
  const branchSource = await readAllUnlinkedBranchWorkItems(owner, repos, repositoryToken);
  if (branchSource.failures.length) throw new Error("Branch inventory incomplete; no Project #4 changes were made. " + branchSource.failures.join(" | "));
  const source = {
    items: [...issueSource.items, ...branchSource.items],
    issueAndPullRequestCount: issueSource.items.filter((item) => item.state === "OPEN").length,
    branchWorkItemCount: branchSource.items.length
  };
  const unapprovedBoardItems = findUnapprovedProjectItems(boardItems, owner);
  const unapprovedBoardItemIds = new Set(unapprovedBoardItems.map((item) => item.itemId));
  const approvedBoardItems = boardItems.filter((item) => !unapprovedBoardItemIds.has(item.id));
  const missingMetadata = [];
  const changes = [];
  const errors = [];
  const needsReview = [];
  const MAX_BOARD_MUTATIONS_PER_RUN = 50;
  let mutations = 0;
  let plannedMutations = 0;
  let deferred = 0;

  for (const item of unapprovedBoardItems) {
    if (plannedMutations + 1 > MAX_BOARD_MUTATIONS_PER_RUN) {
      deferred += 1;
      continue;
    }
    plannedMutations += 1;
    if (dryRun) {
      changes.push({ action: "would archive unapproved card", type: item.type });
      continue;
    }
    try {
      await archiveProjectItem(project.id, item.itemId, projectToken);
      mutations += 1;
      changes.push({ action: "archived unapproved card", type: item.type });
    } catch (error) {
      errors.push("Could not archive an unapproved Project card: " +
        (error instanceof Error ? error.message : "unknown archive error"));
    }
  }
  if (deferred > 0 && !errors.length) {
    errors.push("Project #4 outside-scope card archive is pending; no further reconciliation was performed");
  }
  if (errors.length > 0) {
    return {
      projectTitle: project.title, projectUrl: project.url, dryRun, repositories: repos.length,
      issueAndPullRequestCount: source.issueAndPullRequestCount,
      branchWorkItemCount: source.branchWorkItemCount,
      boardItemCountBefore: boardItems.length,
      unapprovedBoardItemCount: unapprovedBoardItems.length,
      missingBefore: null,
      statusCountsBefore: {},
      missingMetadata: [],
      missingWorkstreamMetadata: 0,
      missingPriorityMetadata: 0,
      fieldOptions,
      changes,
      errors,
      needsReview,
      mutations,
      plannedMutations,
      deferred
    };
  }

  const sourceById = new Map(source.items.map((item) => [item.id, item]));
  for (const card of approvedBoardItems) {
    const content = card.content;
    if (!content?.id || !["Issue", "PullRequest"].includes(content.__typename) || content.state === "OPEN" || sourceById.has(content.id)) continue;
    sourceById.set(content.id, {
      ...content,
      type: content.__typename,
      repository: content.repository?.nameWithOwner?.split("/").at(-1) || "unknown-repository"
    });
  }
  const { byContent, counts } = buildStatusIndex(approvedBoardItems, source.items);
  for (const card of approvedBoardItems) {
    const content = card.content;
    if (content?.__typename !== "DraftIssue") continue;
    const sourceId = draftSourceIdFromBody(content.body);
    if (!sourceId || sourceById.has(sourceId)) continue;
    const repository = draftSourceRepositoryFromBody(content.body, owner);
    if (!repository) throw new Error("Project #4 contains a draft card whose Brightdesk source repository could not be identified; no changes were made");
    sourceById.set(sourceId, {
      id: sourceId, type: "DraftIssue", repository, state: "CLOSED",
      title: content.title, url: null
    });
  }
  const workItems = [...sourceById.values()];
  for (const item of workItems) {
    const indexed = byContent.get(item.id);
    if (!indexed) continue;
    const label = item.repository + " #" + (item.number ?? "draft");
    if (!indexed.workstream) missingMetadata.push({ item: label, field: "Workstream" });
    if (!indexed.priority) missingMetadata.push({ item: label, field: "Priority" });
  }
  const missingBefore = source.items.filter((item) => item.state === "OPEN" && !byContent.has(item.id)).length;
  const branchNamesByRepository = new Map();
  const linkedPullRequestStatusByIssue = new Map();
  for (const item of workItems) {
    if (item.type === "Branch" && typeof item.branch === "string") {
      const names = branchNamesByRepository.get(item.repository) || [];
      names.push(item.branch);
      branchNamesByRepository.set(item.repository, names);
    }
    if (item.type !== "PullRequest") continue;
    const status = mapProjectStatus({
      type: "PullRequest", state: item.state, merged: item.merged, isDraft: item.isDraft, mergeable: item.mergeable,
      hasChanges: pullRequestHasChanges(item), checksPassed: pullRequestChecksPassed(item)
    });
    for (const issue of item.closingIssuesReferences?.nodes || []) {
      if (!issue?.id || !status) continue;
      const previous = linkedPullRequestStatusByIssue.get(issue.id) || null;
      const candidate = { status, isOpen: item.state === "OPEN" && !item.merged };
      linkedPullRequestStatusByIssue.set(issue.id, preferLinkedPullRequestStatus(previous, candidate));
    }
  }
  for (const item of workItems) {
    const current = byContent.get(item.id);
    const checksPassed = item.type === "PullRequest" && pullRequestChecksPassed(item);
    const hasChanges = pullRequestHasChanges(item);
    const hasActiveBranch = item.type === "Issue" &&
      (branchNamesByRepository.get(item.repository) || []).some((name) => branchBelongsToIssue(name, item.number));
    const linkedPullRequestStatus = item.type === "Issue" ? linkedPullRequestStatusByIssue.get(item.id)?.status || null : null;
    const desired = mapProjectStatus({
      type: item.type,
      state: item.state,
      stateReason: item.stateReason,
      isDraft: item.isDraft,
      merged: item.merged,
      mergeable: item.mergeable,
      hasChanges,
      checksPassed,
      hasAssignees: item.type === "Issue" && (item.assignees?.totalCount || 0) > 0,
      hasReadinessEvidence: item.type === "Issue" && issueHasReadinessEvidence(item),
      hasActiveBranch,
      linkedPullRequestStatus,
      currentStatus: current?.status ?? null
    });
    const desiredWorkstream = projectWorkstreamForRepository(item.repository);
    if (!desiredWorkstream) {
      errors.push("No approved Workstream mapping exists for " + item.repository + "; its Workstream was left unchanged");
    }
    if (current && !current.workstream && desiredWorkstream) {
      if (plannedMutations + 1 > MAX_BOARD_MUTATIONS_PER_RUN) {
        deferred += 1;
      } else {
        plannedMutations += 1;
        if (dryRun) {
          changes.push({ action: "would set Workstream", repository: item.repository, number: item.number, type: item.type, to: desiredWorkstream });
        } else {
          try {
            await updateProjectStatus(project.id, current.itemId, workstreamField.id, workstreamOptions.get(desiredWorkstream), projectToken);
            mutations += 1;
            changes.push({ action: "Workstream set", repository: item.repository, number: item.number, type: item.type, to: desiredWorkstream });
            current.workstream = desiredWorkstream;
          } catch (error) {
            errors.push("Could not set Workstream for " + item.repository + ": " + (error instanceof Error ? error.message : "unknown field-update error"));
          }
        }
      }
    }
    if (!current) {
      if (item.state !== "OPEN") continue;
      const initialStatus = initialProjectStatus({ type: item.type, desiredStatus: desired, hasChanges });
      if (plannedMutations + (desiredWorkstream ? 3 : 2) > MAX_BOARD_MUTATIONS_PER_RUN) {
        deferred += 1;
        continue;
      }
      plannedMutations += desiredWorkstream ? 3 : 2;
      if (dryRun) {
        changes.push({
          action: "would add", repository: item.repository, number: item.number, type: item.type,
          status: initialStatus, workstream: desiredWorkstream || null
        });
        continue;
      }
      const sourceTitle = typeof item.title === "string" && item.title.trim() ? item.title.trim() : item.type;
      const draftTitle = (item.type === "Branch"
        ? "[Brightdesk] " + item.repository + " branch: " + item.branch
        : "[Brightdesk] " + item.repository + " #" + item.number + ": " + sourceTitle).slice(0, 250);
      if (typeof item.url !== "string" || !/^https:\/\/github\.com\//.test(item.url)) {
        errors.push("Could not add " + item.repository + " #" + item.number + ": GitHub source URL was unavailable");
        continue;
      }
      const draftBody = [
        "Source: " + item.url,
        "",
        item.type === "Branch"
          ? "This Project #4 draft card tracks a Brightdesk branch with commits ahead of the repository default branch and no pull-request record. Review the branch, decide whether to open a pull request, retain the work, or close the branch."
          : "This Project #4 draft card tracks the linked Brightdesk repository item.",
        "Keep the tracking marker below when editing this card so the monitor can match it safely.",
        "",
        "<!-- brightdesk-project4-source-id: " + item.id + " -->"
      ].join("\n");
      let itemId;
      try {
        itemId = await addProjectDraftItem(project.id, draftTitle, draftBody, projectToken);
        mutations += 1;
      } catch (error) {
        errors.push("Could not add a draft card for " + item.repository + " #" + item.number + ": " + (error instanceof Error ? error.message : "unknown error"));
        continue;
      }
      const change = { action: "added draft card", repository: item.repository, number: item.number, type: item.type, status: "Status pending" };
      changes.push(change);
      byContent.set(item.id, { itemId, status: null });
      try {
        await updateProjectStatus(project.id, itemId, statusField.id, statusOptions.get(initialStatus), projectToken);
        mutations += 1;
        change.status = initialStatus;
        byContent.set(item.id, { itemId, status: initialStatus, workstream: null, priority: null });
      } catch (error) {
        errors.push("Card added for " + item.repository + " #" + item.number + ", but its Status remains pending: " + (error instanceof Error ? error.message : "unknown field-update error"));
      }
      if (desiredWorkstream) {
        try {
          await updateProjectStatus(project.id, itemId, workstreamField.id, workstreamOptions.get(desiredWorkstream), projectToken);
          mutations += 1;
          change.workstream = desiredWorkstream;
          const indexed = byContent.get(item.id);
          if (indexed) indexed.workstream = desiredWorkstream;
        } catch (error) {
          errors.push("Card added for " + item.repository + " #" + item.number + ", but its Workstream remains blank: " + (error instanceof Error ? error.message : "unknown field-update error"));
        }
      }
    }
    if (current && desired && desired !== current.status) {
      if (plannedMutations + 1 > MAX_BOARD_MUTATIONS_PER_RUN) {
        deferred += 1;
      } else {
        plannedMutations += 1;
        if (dryRun) {
          changes.push({ action: "would update status", repository: item.repository, number: item.number, type: item.type, from: current.status, to: desired });
        } else {
          try {
            await updateProjectStatus(project.id, current.itemId, statusField.id, statusOptions.get(desired), projectToken);
            mutations += 1;
            changes.push({ action: "status updated", repository: item.repository, number: item.number, type: item.type, from: current.status, to: desired });
            current.status = desired;
          } catch (error) {
            errors.push("Could not update " + item.repository + " #" + item.number + ": " + (error instanceof Error ? error.message : "unknown field-update error"));
          }
        }
      }
    }
  }
  const missingWorkstreamMetadata = missingMetadata.filter((item) => item.field === "Workstream").length;
  const missingPriorityMetadata = missingMetadata.filter((item) => item.field === "Priority").length;
  return {
    projectTitle: project.title, projectUrl: project.url, dryRun, repositories: repos.length,
    issueAndPullRequestCount: source.issueAndPullRequestCount, branchWorkItemCount: source.branchWorkItemCount, boardItemCountBefore: boardItems.length,
    unapprovedBoardItemCount: unapprovedBoardItems.length,
    missingBefore, statusCountsBefore: counts, missingMetadata, missingWorkstreamMetadata, missingPriorityMetadata,
    fieldOptions, changes, errors, needsReview, mutations, plannedMutations, deferred
  };
}

function buildReport({ checkedAt, result, error }) {
  const lines = ["# Brightdesk Portfolio Project #4 sync", "", "Checked: " + checkedAt, ""];
  if (error) {
    lines.push("**FAILED / BLOCKED:** " + error, "", "No board changes are claimed unless a completed mutation is listed below.");
    return lines.join("\n") + "\n";
  }
  lines.push("- Board: [" + result.projectTitle + "](" + result.projectUrl + ")");
  lines.push("- Mode: " + (result.dryRun ? "dry-run; no board writes were attempted" : "write-enabled"));
  lines.push("- Brightdesk repositories checked: " + result.repositories);
  lines.push("- Issues and pull requests found: " + result.issueAndPullRequestCount);
  lines.push("- Unlinked branches ahead of the default branch: " + result.branchWorkItemCount);
  lines.push("- Existing project items before sync: " + result.boardItemCountBefore);
  lines.push("- Missing Project cards found before sync: " + result.missingBefore);
  lines.push("- Status counts before sync: " + JSON.stringify(result.statusCountsBefore));
  lines.push("- " + (result.dryRun ? "Board changes planned (not applied)" : "Successful board changes recorded") + ": " + result.changes.length);
  lines.push("- GraphQL mutations completed this run: " + result.mutations);
  lines.push("- Mutation budget allocated: " + result.plannedMutations + "/50");
  lines.push("- Items deferred to the next scheduled reconciliation: " + result.deferred);
  lines.push("- Failed board changes: " + result.errors.length);
  lines.push("- Missing Workstream values: " + result.missingWorkstreamMetadata);
  lines.push("- Missing Priority values: " + result.missingPriorityMetadata);
  if (result.changes.length) {
    lines.push("", result.dryRun ? "## Planned changes (not applied)" : "## Changes made", ...result.changes.map((item) =>
    "- " + item.action + ": " + item.repository + " #" + item.number + " (" + item.type + ") — " +
    (item.to ? item.from + " → " + item.to : item.status || "") +
    (item.workstream ? "; Workstream: " + item.workstream : "")
  ));
  }
  if (result.errors.length) lines.push("", "## Changes needing attention", ...result.errors.map((item) => "- " + item));
  if (result.needsReview.length) lines.push("", "## Manual review needed", ...result.needsReview.map((item) => "- " + item));
  if (result.missingMetadata.length) lines.push("", "## Missing project metadata", ...result.missingMetadata.slice(0, 50).map((item) => "- " + item.item + ": missing " + item.field),
    result.missingMetadata.length > 50 ? "- ...and " + (result.missingMetadata.length - 50) + " more missing values." : "");
  lines.push("", "## Safety", "",
    "- Project #4 Status is recalculated from repository evidence on every run; the monitor does not require manual Status changes.",
    "- New issues enter Backlog, clearly specified issues can enter Ready, and assigned issues or issues with active branches/linked pull requests move into In progress.",
    "- Pull requests move to In progress until the exact current head has successful checks and the PR is ready for review; then they move to In review.",
    "- Only issues closed with GitHub's completed reason move automatically to Done. A merged pull request does not automatically complete its PR card or linked issue; acceptance and release evidence require owner review.",
    "- Historical closed issues and pull requests are read to update existing cards, but closed items are never added as new cards.",
    "- No repository source, settings, labels, branches, pull-request merges, or releases are changed."
  );
  return lines.join("\n") + "\n";
}

export async function runProjectBoardMonitor({ env = process.env, log = console.log } = {}) {
  const owner = env.GITHUB_OWNER || "conz20";
  const projectToken = env.BRIGHTDESK_PROJECT_TOKEN || "";
  const repositoryToken = env.BRIGHTDESK_ECOSYSTEM_READ || "";
  const dryRun = env.PROJECT4_DRY_RUN !== "false";
  let result = null;
  let error = null;
  let projectTokenCapabilities = null;
  try {
    if (!projectToken) throw new Error("The owner-scoped GitHub Project token was not provided to the Project #4 monitor");
    if (!repositoryToken) throw new Error("The short-lived Brightdesk repository-read token was not provided to the Project #4 monitor");
    projectTokenCapabilities = await inspectProjectToken(owner, projectToken);
    if (!dryRun && (!projectTokenCapabilities.classicToken || !projectTokenCapabilities.projectScope)) {
      throw new Error("The Project #4 token must be a classic PAT with the project scope");
    }
    result = await reconcileBoard(owner, projectToken, repositoryToken, { dryRun });
    result.projectTokenCapabilities = projectTokenCapabilities;
    if (result.errors.length) error = result.errors.length + " Project #4 update(s) could not be completed";
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown Project #4 monitor failure";
  }
  const checkedAt = new Date().toISOString();
  const report = buildReport({ checkedAt, result, error });
  await writeFile("brightdesk-project-4-sync-report.md", report, "utf8");
  const safeSummary = { checkedAt, result, error, projectTokenCapabilities };
  if (env.GITHUB_STEP_SUMMARY) {
    await appendFile(env.GITHUB_STEP_SUMMARY, buildSafeSummary(safeSummary), "utf8");
  }
  if (env.PROJECT4_SAFE_PUBLIC_LOGS === "true") {
    emitSafeRunSummary(log, safeSummary);
  }
  if (error) process.exitCode = 1;
  return {
    success: !error,
    repositoryCount: result?.repositories ?? 0,
    changes: result?.changes?.length ?? 0,
    dryRun: env.PROJECT4_DRY_RUN !== "false",
    error
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runProjectBoardMonitor().then((result) => {
    const message = "Project #4 monitor " + (result.success ? "complete" : "FAILED / BLOCKED") + ". Mode: " + (result.dryRun ? "dry-run" : "write-enabled") + "; repositories checked: " + result.repositoryCount + "; " + (result.dryRun ? "planned changes: " : "changes: ") + result.changes;
    if (result.success) console.log(message);
    else console.error(process.env.PROJECT4_SAFE_PUBLIC_LOGS === "true" ? "Project #4 monitor failed: " + safePublicError(result.error) + ". See the run summary for the safe diagnostic category." : message + ". See brightdesk-project-4-sync-report.md for details.");
  }).catch((error) => {
    console.error(process.env.PROJECT4_SAFE_PUBLIC_LOGS === "true" ? "Project #4 monitor failed: " + safePublicError(error) + "." : error instanceof Error ? error.message : "Project #4 monitor failed");
    process.exitCode = 1;
  });
}
