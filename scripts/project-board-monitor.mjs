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

export const REQUIRED_STATUSES = Object.freeze(["Backlog", "Ready", "In Progress", "In Review", "Done"]);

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

export function mapProjectStatus({ type, state, isDraft = false, merged = false, currentStatus = null }) {
  const closed = state === "CLOSED" || merged === true;
  if (closed) return currentStatus === "Done" ? null : "Done";
  if (state !== "OPEN") return null;
  if (currentStatus !== null && currentStatus !== "Done") return null;
  if (type === "Issue") return "Backlog";
  if (type === "PullRequest") return isDraft ? "In Progress" : "In Review";
  return null;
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
  const response = await fetch(API + path, { headers: authHeaders(token), signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error("GitHub REST " + response.status + " while reading " + path);
  return response.json();
}

async function graphql(query, variables, token) {
  const response = await fetch(GRAPHQL, {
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
  "    items(first:100,after:$cursor) { pageInfo { hasNextPage endCursor } nodes { id content { __typename ... on Issue { id number state repository { nameWithOwner } } ... on PullRequest { id number state isDraft merged repository { nameWithOwner } } } fieldValues(first:30) { nodes { ... on ProjectV2ItemFieldSingleSelectValue { name field { ... on ProjectV2SingleSelectField { name } } } } } } }",
  "  } }",
  "}"
].join("\n");

const ISSUE_QUERY = "query($owner:String!,$name:String!,$cursor:String){repository(owner:$owner,name:$name){issues(first:100,after:$cursor,states:[OPEN,CLOSED]){pageInfo{hasNextPage endCursor}nodes{id number state}}}}";
const PULL_REQUEST_QUERY = "query($owner:String!,$name:String!,$cursor:String){repository(owner:$owner,name:$name){pullRequests(first:100,after:$cursor,states:[OPEN,CLOSED,MERGED]){pageInfo{hasNextPage endCursor}nodes{id number state isDraft merged}}}}";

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
  if (project.title !== "Brightdesk Portfolio") throw new Error("Project #4 title does not match Brightdesk Portfolio; refusing to update a different board");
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
    byContent.set(content.id, { itemId: item.id, status });
    const key = status || "No status";
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return { byContent, counts: Object.fromEntries(counts) };
}

async function reconcileBoard(owner, token) {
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
  const { byContent, counts } = buildStatusIndex(boardItems);
  const missingBefore = source.items.filter((item) => !byContent.has(item.id)).length;
  const changes = [];
  const errors = [];
  const MAX_BOARD_MUTATIONS_PER_RUN = 50;
  let mutations = 0;
  let deferred = 0;
  for (const item of source.items) {
    const current = byContent.get(item.id);
    const desired = mapProjectStatus({
      type: item.type, state: item.state, isDraft: item.isDraft, merged: item.merged,
      currentStatus: current?.status ?? null
    });
    if (!current) {
      if (mutations + 2 > MAX_BOARD_MUTATIONS_PER_RUN) {
        deferred += 1;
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
      const initialStatus = desired || (item.type === "Issue" ? "Backlog" : item.isDraft ? "In Progress" : "In Review");
      try {
        await updateProjectStatus(project.id, itemId, statusField.id, statusOptions.get(initialStatus), token);
        mutations += 1;
        change.status = initialStatus;
        byContent.set(item.id, { itemId, status: initialStatus });
      } catch (error) {
        errors.push("Card added for " + item.repository + " #" + item.number + ", but its Status remains pending: " + (error instanceof Error ? error.message : "unknown Status-update error"));
      }
    } else if (desired && desired !== current.status) {
      if (mutations + 1 > MAX_BOARD_MUTATIONS_PER_RUN) {
        deferred += 1;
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
    projectTitle: project.title, projectUrl: project.url, repositories: repos.length,
    issueAndPullRequestCount: source.items.length, boardItemCountBefore: boardItems.length,
    missingBefore, statusCountsBefore: counts, changes, errors, mutations, deferred
  };
}

function buildReport({ checkedAt, result, error }) {
  const lines = ["# Brightdesk Portfolio Project #4 sync", "", "Checked: " + checkedAt, ""];
  if (error) {
    lines.push("**FAILED / BLOCKED:** " + error, "", "No board changes are claimed unless a completed mutation is listed below.");
    return lines.join("\n") + "\n";
  }
  lines.push("- Board: [" + result.projectTitle + "](" + result.projectUrl + ")");
  lines.push("- Brightdesk repositories checked: " + result.repositories);
  lines.push("- Issues and pull requests found: " + result.issueAndPullRequestCount);
  lines.push("- Existing project items before sync: " + result.boardItemCountBefore);
  lines.push("- Missing issue/PR cards found before sync: " + result.missingBefore);
  lines.push("- Status counts before sync: " + JSON.stringify(result.statusCountsBefore));
  lines.push("- Successful board changes recorded: " + result.changes.length);
  lines.push("- GraphQL mutations completed this run: " + result.mutations);
  lines.push("- Items deferred to a later six-hour cycle: " + result.deferred);
  lines.push("- Failed board changes: " + result.errors.length);
  if (result.changes.length) {
    lines.push("", "## Changes made", ...result.changes.map((item) => "- " + item.action + ": " + item.repository + " #" + item.number + " (" + item.type + ") — " + (item.to ? item.from + " → " + item.to : item.status)));
  }
  if (result.errors.length) lines.push("", "## Changes needing attention", ...result.errors.map((item) => "- " + item));
  lines.push("", "## Safety", "",
    "- Only Project #4 cards and the Status field were changed.",
    "- New issues enter Backlog; draft pull requests enter In Progress; ready pull requests enter In Review; closed or merged work enters Done.",
    "- Existing active manual statuses are preserved. Work reopened after Done returns to an active status.",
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
    result = await reconcileBoard(owner, token);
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
    console.log("Project #4 monitor complete. Repositories checked: " + result.repositoryCount + "; changes: " + result.changes);
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : "Project #4 monitor failed");
    process.exitCode = 1;
  });
}
