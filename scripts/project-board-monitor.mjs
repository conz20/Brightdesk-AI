import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const API = "https://api.github.com";
const GRAPHQL = "https://api.github.com/graphql";

export const REQUIRED_BRIGHTDESK_REPOSITORIES = Object.freeze([
  "Brightdesk-suite", "Brightdesk-Pages", "Brightdesk-Sheets", "Brightdesk-Decks",
  "Brightdesk-Notes", "Brightdesk-Database", "Brightdesk-Forms", "Brightdesk-AI",
  "Brightdesk-Lists", "Brightdesk-Planner", "Brightdesk-To-Do", "Brightdesk-Workspace",
  "Brightdesk-Fonts", "Brightdesk-Localization", "Brightdesk-Engine", "Brightdesk-Design-System",
  "Brightdesk-Common-Libs", "Brightdesk-Common-Actions", "Brightdesk-Developer-Tools",
  "Brightdesk-Extensions", "Brightdesk-Wiki", "Brightdesk-Release-Tools",
  "Brightdesk-Services", "Brightdesk-Type-Preview", "Brightdesk-Assets",
  "Brightdesk-Printing", "Brightdesk-Voice", "Brightdesk-Archives", "Brightdesk-Resource-Delivery"
]);

export const REQUIRED_STATUSES = Object.freeze(["Backlog", "Ready", "In progress", "In review", "Done"]);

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

export function missingRequiredRepositories(repositories) {
  if (!Array.isArray(repositories)) throw new TypeError("repositories must be an array");
  const names = new Set(repositories.filter((item) => typeof item === "string"));
  return REQUIRED_BRIGHTDESK_REPOSITORIES.filter((name) => !names.has(name));
}

export function unexpectedBrightdeskRepositories(repositories) {
  if (!Array.isArray(repositories)) throw new TypeError("repositories must be an array");
  const expected = new Set(REQUIRED_BRIGHTDESK_REPOSITORIES);
  return [...new Set(repositories.filter((name) => typeof name === "string" && name.startsWith("Brightdesk-") && !expected.has(name)))].sort();
}

export function selectBrightdeskRepositories(repositories) {
  if (!Array.isArray(repositories)) throw new TypeError("repositories must be an array");
  return repositories.filter((repository) =>
    repository && typeof repository.name === "string" && repository.name.startsWith("Brightdesk-")
  );
}

export function exactHeadChecksPassed(checks) {
  if (!checks || checks.hasMore === true || !Array.isArray(checks.contexts) || checks.contexts.length === 0) return false;
  return checks.contexts.every((context) => {
    if (context?.__typename === "CheckRun") return context.status === "COMPLETED" && context.conclusion === "SUCCESS";
    if (context?.__typename === "StatusContext") return context.state === "SUCCESS";
    return false;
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

export function mapProjectStatus({ type, state, stateReason = null, isDraft = false, merged = false,
  currentStatus = null, checksPassed = false, hasChanges = false }) {
  if (type === "PullRequest" && merged === true) {
    if (checksPassed) return currentStatus === "Done" ? null : "Done";
    return currentStatus === "Backlog" ? null : "Backlog";
  }
  if (type === "Issue" && state === "CLOSED" && stateReason === "COMPLETED") {
    return currentStatus === "Done" ? null : "Done";
  }
  // Closed-but-unmerged PRs and issues closed as not planned are ambiguous. Preserve
  // their existing card status for an owner to review instead of inferring completion.
  if (state !== "OPEN") return null;
  if (currentStatus === "Done") {
    if (type === "Issue") return "Backlog";
    if (type === "PullRequest") return hasChanges ? (isDraft || !checksPassed ? "In progress" : "In review") : "Backlog";
    return null;
  }
  if (type === "Issue") {
    if (currentStatus === "Done") return "Backlog";
    return currentStatus === null ? "Backlog" : null;
  }
  if (type === "PullRequest") {
    if (currentStatus === "In review" && !checksPassed) return "In progress";
    if (!hasChanges) return ["In progress", "In review"].includes(currentStatus) ? "Backlog" : null;
    if (isDraft || !checksPassed) return currentStatus === "In progress" ? null : "In progress";
    return currentStatus === "In review" ? null : "In review";
  }
  return null;
}

export function initialProjectStatus({ type, desiredStatus, hasChanges = false }) {
  if (desiredStatus) return desiredStatus;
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

async function restJson(path, token) {
  const response = await fetchWithRetry(fetch, API + path, { headers: authHeaders(token), signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error("GitHub REST " + response.status + " while reading " + path);
  return response.json();
}

async function graphql(query, variables, token) {
  const response = await fetchWithRetry(fetch, GRAPHQL, {
    method: "POST",
    headers: { ...authHeaders(token), "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(30000)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.errors?.length) {
    const message = payload.errors?.map((item) => item.message).join("; ") || ("HTTP " + response.status);
    throw new Error("GitHub GraphQL request failed: " + message);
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
  "    items(first:100,after:$cursor) { pageInfo { hasNextPage endCursor } nodes { id content { __typename ... on Issue { id number state stateReason repository { nameWithOwner } } ... on PullRequest { id number state isDraft merged headRefOid baseRefOid commits(last:1) { totalCount nodes { commit { oid } } } repository { nameWithOwner } } } fieldValues(first:30) { nodes { ... on ProjectV2ItemFieldSingleSelectValue { name field { ... on ProjectV2SingleSelectField { name } } } } } } }",
  "  } }",
  "}"
].join("\n");

const ISSUE_QUERY = "query($owner:String!,$name:String!,$cursor:String){repository(owner:$owner,name:$name){issues(first:100,after:$cursor,states:[OPEN]){pageInfo{hasNextPage endCursor}nodes{id number state stateReason}}}}";
const PULL_REQUEST_QUERY = `query($owner:String!,$name:String!,$cursor:String){repository(owner:$owner,name:$name){pullRequests(first:100,after:$cursor,states:[OPEN]){pageInfo{hasNextPage endCursor}nodes{id number state isDraft merged headRefOid baseRefOid commits(last:1){totalCount nodes{commit{oid statusCheckRollup{contexts(first:100){pageInfo{hasNextPage} nodes{__typename ... on CheckRun{name status conclusion} ... on StatusContext{context state}}}}}}}}}}}`;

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
      items.push(...await readConnection(owner, repo.name, token, PULL_REQUEST_QUERY, "pullRequests", "PullRequest"));
    } catch (error) {
      failures.push(repo.name + ": " + (error instanceof Error ? error.message : "unknown issue/PR access error"));
    }
  }
  return { items, failures };
}

async function readMergedPullRequestChecks(pullRequestIds, token) {
  const byId = new Map();
  const query = `query($ids:[ID!]!){nodes(ids:$ids){... on PullRequest{id headRefOid commits(last:1){nodes{commit{oid statusCheckRollup{contexts(first:100){pageInfo{hasNextPage} nodes{__typename ... on CheckRun{name status conclusion} ... on StatusContext{context state}}}}}}}}}}`;
  for (let offset = 0; offset < pullRequestIds.length; offset += 50) {
    const ids = pullRequestIds.slice(offset, offset + 50);
    const data = await graphql(query, { ids }, token);
    const nodes = data?.nodes;
    if (!Array.isArray(nodes) || nodes.length !== ids.length) throw new Error("GitHub returned an incomplete merged-PR check inventory; no Project #4 changes were made");
    for (const node of nodes) if (node?.id) byId.set(node.id, node);
  }
  return byId;
}

async function addProjectItem(projectId, contentId, token) {
  const mutation = "mutation($project:ID!,$content:ID!){addProjectV2ItemById(input:{projectId:$project,contentId:$content}){item{id}}}";
  const data = await graphql(mutation, { project: projectId, content: contentId }, token);
  const itemId = data?.addProjectV2ItemById?.item?.id;
  if (!itemId) throw new Error("GitHub did not return the newly added Project item ID");
  return itemId;
}

async function updateProjectStatus(projectId, itemId, fieldId, optionId, token) {
  const mutation = "mutation($project:ID!,$item:ID!,$field:ID!,$option:String!){updateProjectV2ItemFieldValue(input:{projectId:$project,itemId:$item,fieldId:$field,value:{singleSelectOptionId:$option}}){projectV2Item{id}}}";
  const data = await graphql(mutation, { project: projectId, item: itemId, field: fieldId, option: optionId }, token);
  if (!data?.updateProjectV2ItemFieldValue?.projectV2Item?.id) {
    throw new Error("GitHub did not confirm the Project Status update");
  }
}

function buildStatusIndex(items) {
  const byContent = new Map();
  const counts = new Map();
  for (const item of items) {
    const content = item.content;
    if (!content?.id || !["Issue", "PullRequest"].includes(content.__typename)) continue;
    if (byContent.has(content.id)) {
      throw new Error("Project #4 contains duplicate cards for " + content.repository?.nameWithOwner + " #" + content.number + "; no board changes were made");
    }
    const status = (item.fieldValues?.nodes || []).find((value) => value.field?.name === "Status")?.name || null;
    const fieldValues = item.fieldValues?.nodes || [];
    const workstream = fieldValues.find((value) => value.field?.name === "Workstream")?.name || null;
    const priority = fieldValues.find((value) => value.field?.name === "Priority")?.name || null;
    byContent.set(content.id, { itemId: item.id, status, workstream, priority, content });
    const key = status || "No status";
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return { byContent, counts: Object.fromEntries(counts) };
}

async function reconcileBoard(owner, token, { dryRun = true } = {}) {
  const installedRepositories = await listInstallationRepositories(owner, token);
  const repos = selectBrightdeskRepositories(installedRepositories);
  const repositoryNames = repos.map((repository) => repository.name);
  const missingRepos = missingRequiredRepositories(repositoryNames);
  const unexpectedRepos = unexpectedBrightdeskRepositories(repositoryNames);
  if (repos.length !== REQUIRED_BRIGHTDESK_REPOSITORIES.length || missingRepos.length || unexpectedRepos.length) {
    throw new Error("GitHub App Brightdesk inventory is not the exact approved 29-repository set. Missing: " +
      (missingRepos.join(", ") || "none") + ". Unexpected: " + (unexpectedRepos.join(", ") || "none") +
      ". No Project #4 changes were made.");
  }
  const { project, items: boardItems } = await readProjectBoard(owner, token);
  const statusField = (project.fields?.nodes || []).find((field) => field.name === "Status" && Array.isArray(field.options));
  if (!statusField) throw new Error("Project #4 does not expose the expected single-select Status field; no board changes were made");
  const statusOptions = new Map(statusField.options.map((option) => [option.name, option.id]));
  const availableStatuses = statusField.options.map((option) => option.name);
  const missingStatuses = missingRequiredStatuses(availableStatuses);
  const unexpectedStatuses = unexpectedProjectStatuses(availableStatuses);
  if (missingStatuses.length || unexpectedStatuses.length || availableStatuses.length !== REQUIRED_STATUSES.length) {
    throw new Error("Project #4 Status options are not the exact approved five. Missing: " +
      (missingStatuses.join(", ") || "none") + ". Unexpected: " + (unexpectedStatuses.join(", ") || "none") +
      ". No board changes were made.");
  }
  const source = await readAllWorkItems(owner, repos, token);
  if (source.failures.length) throw new Error("Issue/PR inventory incomplete; no Project #4 changes were made. " + source.failures.join(" | "));
  const sourceById = new Map(source.items.map((item) => [item.id, item]));
  for (const card of boardItems) {
    const content = card.content;
    if (!content?.id || !["Issue", "PullRequest"].includes(content.__typename) || content.state === "OPEN" || sourceById.has(content.id)) continue;
    sourceById.set(content.id, {
      ...content,
      type: content.__typename,
      repository: content.repository?.nameWithOwner?.split("/").at(-1) || "unknown-repository"
    });
  }
  const workItems = [...sourceById.values()];
  const mergedPullRequestIds = workItems.filter((item) => item.type === "PullRequest" && item.merged === true).map((item) => item.id);
  const mergedChecksById = await readMergedPullRequestChecks(mergedPullRequestIds, token);
  const { byContent, counts } = buildStatusIndex(boardItems);
  const missingMetadata = [];
  for (const item of boardItems) {
    const content = item.content;
    if (!content?.id || !["Issue", "PullRequest"].includes(content.__typename)) continue;
    const indexed = byContent.get(content.id);
    const label = (content.repository?.nameWithOwner || "unknown repository") + " #" + content.number;
    if (!indexed.workstream) missingMetadata.push({ item: label, field: "Workstream" });
    if (!indexed.priority) missingMetadata.push({ item: label, field: "Priority" });
  }
  const missingBefore = source.items.filter((item) => !byContent.has(item.id)).length;
  const changes = [];
  const errors = [];
  const needsReview = [];
  const MAX_BOARD_MUTATIONS_PER_RUN = 50;
  let mutations = 0;
  let plannedMutations = 0;
  let deferred = 0;
  for (const item of workItems) {
    const current = byContent.get(item.id);
    const lastCommit = item.type === "PullRequest" ? item.commits?.nodes?.at(-1)?.commit : null;
    const mergedPR = item.type === "PullRequest" && item.merged === true ? mergedChecksById.get(item.id) : null;
    const checkedCommit = lastCommit?.oid ? lastCommit : mergedPR?.commits?.nodes?.at(-1)?.commit;
    const checks = checkedCommit?.statusCheckRollup?.contexts;
    const checksPassed = checkedCommit?.oid === item.headRefOid && exactHeadChecksPassed({
      contexts: checks?.nodes,
      hasMore: checks?.pageInfo?.hasNextPage
    });
    const hasChanges = item.type === "PullRequest" && item.commits?.totalCount > 0 && item.headRefOid !== item.baseRefOid;
    if (current && item.type === "PullRequest" && item.state === "CLOSED" && !item.merged) {
      needsReview.push(item.repository + " #" + item.number + " is closed but unmerged; its current Status was preserved for owner review.");
    }
    if (current && item.type === "Issue" && item.state === "CLOSED" && item.stateReason !== "COMPLETED") {
      needsReview.push(item.repository + " #" + item.number + " is closed as " + (item.stateReason || "unknown") + "; completion was not inferred.");
    }
    if (current && item.type === "PullRequest" && item.merged && !checksPassed) {
      needsReview.push(item.repository + " #" + item.number + " is merged, but successful checks on exact head " + (item.headRefOid || "unknown") + " could not be verified; it is assigned Backlog for verification follow-up.");
    }
    const desired = mapProjectStatus({
      type: item.type, state: item.state, stateReason: item.stateReason,
      isDraft: item.isDraft, merged: item.merged, hasChanges, checksPassed,
      currentStatus: current?.status ?? null
    });
    if (!current) {
      // Closed history is never auto-imported; only current open work is eligible.
      if (item.state !== "OPEN") continue;
      const initialStatus = initialProjectStatus({ type: item.type, desiredStatus: desired, hasChanges });
      if (plannedMutations + 2 > MAX_BOARD_MUTATIONS_PER_RUN) {
        deferred += 1;
        continue;
      }
      plannedMutations += 2;
      if (dryRun) {
        changes.push({ action: "would add", repository: item.repository, number: item.number, type: item.type, status: initialStatus });
        continue;
      }
      let itemId;
      try {
        itemId = await addProjectItem(project.id, item.id, token);
        mutations += 1;
      } catch (error) {
        errors.push("Could not add " + item.repository + " #" + item.number + ": " + (error instanceof Error ? error.message : "unknown error"));
        continue;
      }
      const change = { action: "added", repository: item.repository, number: item.number, type: item.type, status: "Status pending" };
      changes.push(change);
      byContent.set(item.id, { itemId, status: null });
      try {
        await updateProjectStatus(project.id, itemId, statusField.id, statusOptions.get(initialStatus), token);
        mutations += 1;
        change.status = initialStatus;
        byContent.set(item.id, { itemId, status: initialStatus });
      } catch (error) {
        errors.push("Card added for " + item.repository + " #" + item.number + ", but its Status remains pending: " + (error instanceof Error ? error.message : "unknown Status-update error"));
      }
    } else if (desired && desired !== current.status) {
      if (plannedMutations + 1 > MAX_BOARD_MUTATIONS_PER_RUN) {
        deferred += 1;
        continue;
      }
      plannedMutations += 1;
      if (dryRun) {
        changes.push({ action: "would update status", repository: item.repository, number: item.number, type: item.type, from: current.status, to: desired });
        continue;
      }
      try {
        await updateProjectStatus(project.id, current.itemId, statusField.id, statusOptions.get(desired), token);
        mutations += 1;
        changes.push({ action: "status updated", repository: item.repository, number: item.number, type: item.type, from: current.status, to: desired });
        current.status = desired;
      } catch (error) {
        errors.push("Could not update " + item.repository + " #" + item.number + ": " + (error instanceof Error ? error.message : "unknown error"));
      }
    }
  }
  return {
    projectTitle: project.title, projectUrl: project.url, dryRun, repositories: repos.length,
    issueAndPullRequestCount: source.items.length, boardItemCountBefore: boardItems.length,
    missingBefore, statusCountsBefore: counts, missingMetadata, changes, errors, needsReview, mutations, plannedMutations, deferred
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
  lines.push("- Existing project items before sync: " + result.boardItemCountBefore);
  lines.push("- Missing issue/PR cards found before sync: " + result.missingBefore);
  lines.push("- Status counts before sync: " + JSON.stringify(result.statusCountsBefore));
  lines.push("- " + (result.dryRun ? "Board changes planned (not applied)" : "Successful board changes recorded") + ": " + result.changes.length);
  lines.push("- GraphQL mutations completed this run: " + result.mutations);
  lines.push("- Mutation budget allocated: " + result.plannedMutations + "/50");
  lines.push("- Items deferred to a later six-hour cycle: " + result.deferred);
  lines.push("- Failed board changes: " + result.errors.length);
  lines.push("- Missing Workstream/Priority values on existing cards: " + result.missingMetadata.length);
  if (result.changes.length) {
    lines.push("", result.dryRun ? "## Planned changes (not applied)" : "## Changes made", ...result.changes.map((item) => "- " + item.action + ": " + item.repository + " #" + item.number + " (" + item.type + ") — " + (item.to ? item.from + " → " + item.to : item.status)));
  }
  if (result.errors.length) lines.push("", "## Changes needing attention", ...result.errors.map((item) => "- " + item));
  if (result.needsReview.length) lines.push("", "## Manual review needed", ...result.needsReview.map((item) => "- " + item));
  if (result.missingMetadata.length) lines.push("", "## Missing project metadata", ...result.missingMetadata.slice(0, 50).map((item) => "- " + item.item + ": missing " + item.field),
    result.missingMetadata.length > 50 ? "- ...and " + (result.missingMetadata.length - 50) + " more missing values." : "");
  lines.push("", "## Safety", "",
    "- Only Project #4 cards and the Status field were changed.",
    "- New open issues enter Backlog. Pull requests enter In progress until the exact current head has completed successful checks; only then can a non-draft PR enter In review.",
    "- Done is assigned only to completed issues or merged PRs with successful checks tied to the exact head SHA. Closed unmerged PRs are left for owner review.",
    "- Existing manual statuses, including Ready, are preserved unless verified lifecycle evidence requires a transition.",
    "- No repository source, settings, labels, branches, pull-request merges, or releases are changed."
  );
  return lines.join("\n") + "\n";
}

export async function runProjectBoardMonitor({ env = process.env } = {}) {
  const owner = env.GITHUB_OWNER || "conz20";
  const token = env.BRIGHTDESK_PROJECT_TOKEN || "";
  if (!token) throw new Error("The short-lived Brightdesk GitHub App token was not provided to the Project #4 monitor");
  let result = null;
  let error = null;
  try {
    result = await reconcileBoard(owner, token, { dryRun: env.PROJECT4_DRY_RUN !== "false" });
    if (result.errors.length) error = result.errors.length + " Project #4 update(s) could not be completed";
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Unknown Project #4 monitor failure";
  }
  const report = buildReport({ checkedAt: new Date().toISOString(), result, error });
  await writeFile("brightdesk-project-4-sync-report.md", report, "utf8");
  if (error) process.exitCode = 1;
  return { success: !error, repositoryCount: result?.repositories ?? 0, changes: result?.changes?.length ?? 0, error };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runProjectBoardMonitor().then((result) => {
    const message = "Project #4 monitor " + (result.success ? "complete" : "FAILED / BLOCKED") + ". Repositories checked: " + result.repositoryCount + "; " + (process.env.PROJECT4_DRY_RUN !== "false" ? "planned changes: " : "changes: ") + result.changes;
    if (result.success) console.log(message);
    else console.error(message + ". See brightdesk-project-4-sync-report.md for details.");
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : "Project #4 monitor failed");
    process.exitCode = 1;
  });
}
