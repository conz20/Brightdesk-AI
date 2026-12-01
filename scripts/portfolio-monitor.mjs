import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const API = "https://api.github.com";
const GRAPHQL = "https://api.github.com/graphql";
const REQUIRED_REPOSITORIES = [
  "Brightdesk-suite", "Brightdesk-AI", "Brightdesk-Pages", "Brightdesk-Sheets",
  "Brightdesk-Decks", "Brightdesk-Notes", "Brightdesk-Database", "Brightdesk-Forms",
  "Brightdesk-Lists", "Brightdesk-Planner", "Brightdesk-To-Do", "Brightdesk-Workspace"
];

export function summarizeWorkflowText(content) {
  if (typeof content !== "string") throw new TypeError("Workflow content must be text");
  const unpinnedActions = [];
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*uses:\s*["\']?([^\s"\']+)/);
    if (!match) continue;
    const reference = match[1];
    if (reference.startsWith("./") || reference.startsWith("docker://")) continue;
    if (!/@[a-f0-9]{40}$/i.test(reference)) unpinnedActions.push(reference);
  }
  return {
    declaresPermissions: /^\s*permissions\s*:/m.test(content),
    usesSelfHostedRunner: /^\s*runs-on:\s*.*self-hosted/im.test(content),
    usesPullRequestTarget: /^\s*pull_request_target\s*:/m.test(content),
    unpinnedActions
  };
}

export function mapProjectStatus({ type, state, isDraft = false, merged = false, currentStatus = null }) {
  const closed = state === "CLOSED" || merged === true;
  if (closed) return currentStatus === "Done" ? null : "Done";
  if (state !== "OPEN" || currentStatus !== "Done") return null;
  if (type === "Issue") return "Backlog";
  if (type === "PullRequest") return isDraft ? "In progress" : "In review";
  return null;
}

function headers(token) {
  return {
    accept: "application/vnd.github+json",
    authorization: "Bearer " + token,
    "x-github-api-version": "2022-11-28",
    "user-agent": "Brightdesk-AI-portfolio-monitor"
  };
}

async function restJson(path, token) {
  const response = await fetch(API + path, { headers: headers(token), signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error("GitHub REST " + response.status + " for " + path);
  return response.json();
}

async function graphql(query, variables, token) {
  const response = await fetch(GRAPHQL, {
    method: "POST",
    headers: { ...headers(token), "content-type": "application/json" },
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

async function listAllPages(path, token) {
  const items = [];
  for (let page = 1; page <= 20; page += 1) {
    const separator = path.includes("?") ? "&" : "?";
    const pageItems = await restJson(path + separator + "per_page=100&page=" + page, token);
    const rows = Array.isArray(pageItems) ? pageItems : pageItems.repositories;
    if (!Array.isArray(rows)) throw new Error("GitHub repository listing returned an unexpected response");
    items.push(...rows);
    if (rows.length < 100) return items;
  }
  throw new Error("GitHub repository listing exceeded the safe pagination limit");
}

async function discoverRepositories(owner, token) {
  const candidates = [];
  const attempts = [
    "/user/repos?affiliation=owner&sort=full_name&direction=asc",
    "/installation/repositories"
  ];
  const failures = [];
  for (const path of attempts) {
    try {
      const rows = await listAllPages(path, token);
      const brightdesk = rows.filter((repo) => repo?.owner?.login?.toLowerCase() === owner.toLowerCase() &&
        typeof repo.name === "string" && repo.name.startsWith("Brightdesk-"));
      if (brightdesk.length) candidates.push({ source: path.startsWith("/user/") ? "authenticated-owner" : "app-installation", repos: brightdesk });
    } catch (error) {
      failures.push(error instanceof Error ? error.message : "Unknown repository discovery error");
    }
  }
  candidates.sort((a, b) => b.repos.length - a.repos.length);
  if (!candidates.length) throw new Error("Could not discover Brightdesk repositories. " + failures.join(" | "));
  const unique = new Map();
  for (const repo of candidates[0].repos) unique.set(repo.full_name, repo);
  const repos = [...unique.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { repos, source: candidates[0].source, failures };
}

function decodeContents(payload) {
  if (!payload || payload.encoding !== "base64" || typeof payload.content !== "string") {
    throw new Error("GitHub returned an unsupported file content response");
  }
  return Buffer.from(payload.content.replace(/\s/g, ""), "base64").toString("utf8");
}

async function inspectRepository(repo, token) {
  const result = {
    name: repo.name, fullName: repo.full_name, visibility: repo.private ? "private" : "public",
    archived: Boolean(repo.archived), defaultBranch: repo.default_branch || "unknown",
    updatedAt: repo.updated_at || null, status: "ok", manifest: null, workflows: null, findings: []
  };
  if (!repo.default_branch) {
    result.status = "partial";
    result.findings.push("default branch is not available");
    return result;
  }
  const base = "/repos/" + encodeURIComponent(repo.owner.login) + "/" + encodeURIComponent(repo.name);
  try {
    const root = await restJson(base + "/contents?ref=" + encodeURIComponent(repo.default_branch), token);
    if (!Array.isArray(root)) throw new Error("repository root did not return a directory listing");
    const rootNames = root.map((entry) => entry.name);
    result.packageLockPresent = rootNames.includes("package-lock.json");
    if (rootNames.includes("package.json")) {
      const manifestPayload = await restJson(base + "/contents/package.json?ref=" + encodeURIComponent(repo.default_branch), token);
      const manifest = JSON.parse(decodeContents(manifestPayload));
      const scripts = manifest.scripts && typeof manifest.scripts === "object" ? manifest.scripts : {};
      result.manifest = {
        version: typeof manifest.version === "string" ? manifest.version : "not declared",
        node: typeof manifest.engines?.node === "string" ? manifest.engines.node : "not declared",
        packageLockPresent: result.packageLockPresent,
        test: typeof scripts.test === "string",
        licenceCheck: typeof scripts["verify:licenses"] === "string",
        lockCheck: typeof scripts["lock:verify"] === "string",
        buildTargets: ["win", "mac", "linux"].filter((platform) => typeof scripts["dist:" + platform] === "string" || typeof scripts["dist:desktop:" + platform] === "string")
      };
      if (!result.packageLockPresent) result.findings.push("package-lock.json is missing");
      if (result.manifest.node !== "24.22.2") {
        result.findings.push("Node.js declaration differs from the Brightdesk 24.22.2 target");
      }
      if (!result.manifest.test) result.findings.push("test script is not declared");
    } else {
      result.manifest = { status: "not present" };
    }
    try {
      const workflowEntries = await restJson(base + "/contents/.github/workflows?ref=" + encodeURIComponent(repo.default_branch), token);
      if (!Array.isArray(workflowEntries)) throw new Error("workflow directory did not return a file listing");
      const workflowFiles = workflowEntries.filter((entry) => entry.type === "file" && /\.ya?ml$/i.test(entry.name));
      const totals = { files: workflowFiles.length, unpinnedActions: [], selfHosted: 0, missingPermissions: [], pullRequestTarget: [] };
      for (const file of workflowFiles) {
        const payload = await restJson(base + "/contents/" + file.path.split("/").map(encodeURIComponent).join("/") + "?ref=" + encodeURIComponent(repo.default_branch), token);
        const summary = summarizeWorkflowText(decodeContents(payload));
        if (summary.usesSelfHostedRunner) totals.selfHosted += 1;
        if (!summary.declaresPermissions) totals.missingPermissions.push(file.name);
        if (summary.usesPullRequestTarget) totals.pullRequestTarget.push(file.name);
        totals.unpinnedActions.push(...summary.unpinnedActions.map((item) => file.name + ": " + item));
      }
      result.workflows = totals;
      if (totals.files === 0) result.findings.push("no GitHub Actions workflow files found");
      if (totals.unpinnedActions.length) result.findings.push(totals.unpinnedActions.length + " mutable external action reference(s)");
      if (totals.selfHosted) result.findings.push(totals.selfHosted + " workflow file(s) use self-hosted runners");
      if (totals.missingPermissions.length) result.findings.push("workflow permissions missing in " + totals.missingPermissions.length + " file(s)");
      if (totals.pullRequestTarget.length) result.findings.push("pull_request_target present in " + totals.pullRequestTarget.length + " file(s)");
    } catch (error) {
      if (!String(error?.message || "").includes("REST 404")) throw error;
      result.workflows = { files: 0, unpinnedActions: [], selfHosted: 0, missingPermissions: [], pullRequestTarget: [] };
    }
  } catch (error) {
    result.status = "partial";
    result.findings.push(error instanceof Error ? error.message : "unknown repository inspection error");
  }
  return result;
}

const PROJECT_QUERY = [
  "query($login:String!,$number:Int!,$cursor:String) {",
  "  user(login:$login) { projectV2(number:$number) { id title url",
  "    fields(first:100) { nodes { ... on ProjectV2Field { id name } ... on ProjectV2SingleSelectField { id name options { id name } } } }",
  "    items(first:100,after:$cursor) { pageInfo { hasNextPage endCursor } nodes { id content { __typename ... on Issue { id number title state repository { nameWithOwner } } ... on PullRequest { id number title state isDraft merged repository { nameWithOwner } } } fieldValues(first:30) { nodes { ... on ProjectV2ItemFieldSingleSelectValue { name field { ... on ProjectV2SingleSelectField { name } } } } } } }",
  "  } }",
  "}"
].join("\n");

const REPOSITORY_ITEMS_QUERY = [
  "query($owner:String!,$name:String!,$issueCursor:String,$pullCursor:String) {",
  "  repository(owner:$owner,name:$name) {",
  "    issues(first:100,after:$issueCursor,states:[OPEN,CLOSED]) { pageInfo { hasNextPage endCursor } nodes { id number title state url } }",
  "    pullRequests(first:100,after:$pullCursor,states:[OPEN,CLOSED,MERGED]) { pageInfo { hasNextPage endCursor } nodes { id number title state isDraft merged url } }",
  "  }",
  "}"
].join("\n");

async function readProjectBoard(owner, token) {
  const items = [];
  let cursor = null;
  let project = null;
  do {
    const data = await graphql(PROJECT_QUERY, { login: owner, number: 4, cursor }, token);
    project = data?.user?.projectV2;
    if (!project) throw new Error("GitHub Project #4 was not found or is not accessible");
    items.push(...(project.items?.nodes || []));
    cursor = project.items?.pageInfo?.hasNextPage ? project.items.pageInfo.endCursor : null;
    if (project.items?.pageInfo?.hasNextPage && !cursor) throw new Error("Project pagination did not return a cursor");
  } while (cursor);
  return { project, items };
}

async function readRepositoryItems(owner, repoName, token) {
  const items = [];
  let issueCursor = null;
  let pullCursor = null;
  let issueDone = false;
  let pullDone = false;
  while (!issueDone || !pullDone) {
    const data = await graphql(REPOSITORY_ITEMS_QUERY, { owner, name: repoName, issueCursor, pullCursor }, token);
    const repository = data?.repository;
    if (!repository) throw new Error("Repository issue/PR listing was not accessible: " + repoName);
    items.push(...(repository.issues?.nodes || []).map((item) => ({ ...item, type: "Issue", repository: repoName })));
    items.push(...(repository.pullRequests?.nodes || []).map((item) => ({ ...item, type: "PullRequest", repository: repoName })));
    issueDone = !repository.issues?.pageInfo?.hasNextPage;
    pullDone = !repository.pullRequests?.pageInfo?.hasNextPage;
    issueCursor = issueDone ? null : repository.issues.pageInfo.endCursor;
    pullCursor = pullDone ? null : repository.pullRequests.pageInfo.endCursor;
    if ((!issueDone && !issueCursor) || (!pullDone && !pullCursor)) throw new Error("Issue/PR pagination did not return a cursor");
  }
  return items;
}

async function setProjectStatus(projectId, itemId, fieldId, optionId, token) {
  const mutation = "mutation($project:ID!,$item:ID!,$field:ID!,$option:String!){updateProjectV2ItemFieldValue(input:{projectId:$project,itemId:$item,fieldId:$field,value:{singleSelectOptionId:$option}}){projectV2Item{id}}}";
  await graphql(mutation, { project: projectId, item: itemId, field: fieldId, option: optionId }, token);
}

async function addProjectItem(projectId, contentId, token) {
  const mutation = "mutation($project:ID!,$content:ID!){addProjectV2ItemById(input:{projectId:$project,contentId:$content}){item{id}}}";
  const data = await graphql(mutation, { project: projectId, content: contentId }, token);
  return data.addProjectV2ItemById.item.id;
}

async function reconcileProject(owner, repos, token) {
  const { project, items } = await readProjectBoard(owner, token);
  const statusField = (project.fields?.nodes || []).find((field) => field.name === "Status" && Array.isArray(field.options));
  const options = new Map((statusField?.options || []).map((option) => [option.name, option.id]));
  const boardByContent = new Map();
  const statusCounts = new Map();
  for (const item of items) {
    const content = item.content;
    if (!content?.id || !["Issue", "PullRequest"].includes(content.__typename)) continue;
    const statusValue = (item.fieldValues?.nodes || []).find((value) => value.field?.name === "Status")?.name || null;
    boardByContent.set(content.id, { itemId: item.id, status: statusValue });
    if (statusValue) statusCounts.set(statusValue, (statusCounts.get(statusValue) || 0) + 1);
  }
  const sourceItems = [];
  const repoFailures = [];
  for (const repo of repos) {
    try {
      sourceItems.push(...await readRepositoryItems(owner, repo.name, token));
    } catch (error) {
      repoFailures.push(repo.name + ": " + (error instanceof Error ? error.message : "unknown error"));
    }
  }
  const changes = [];
  const errors = [];
  for (const sourceItem of sourceItems) {
    const current = boardByContent.get(sourceItem.id);
    const newItem = !current;
    const wanted = mapProjectStatus({
      type: sourceItem.type, state: sourceItem.state, isDraft: sourceItem.isDraft,
      merged: sourceItem.merged, currentStatus: current?.status || null
    });
    if (newItem) {
      try {
        const itemId = await addProjectItem(project.id, sourceItem.id, token);
        let statusApplied = false;
        const optionId = wanted ? options.get(wanted) : null;
        if (statusField && optionId) {
          await setProjectStatus(project.id, itemId, statusField.id, optionId, token);
          statusApplied = true;
        }
        changes.push({ action: "added", repository: sourceItem.repository, number: sourceItem.number, type: sourceItem.type, status: statusApplied ? wanted : "not set" });
        boardByContent.set(sourceItem.id, { itemId, status: statusApplied ? wanted : null });
      } catch (error) {
        errors.push("Could not add " + sourceItem.repository + " #" + sourceItem.number + ": " + (error instanceof Error ? error.message : "unknown error"));
      }
    } else if (wanted && wanted !== current.status) {
      const optionId = options.get(wanted);
      if (!statusField || !optionId) {
        errors.push("Status option " + wanted + " is not available for " + sourceItem.repository + " #" + sourceItem.number);
        continue;
      }
      try {
        await setProjectStatus(project.id, current.itemId, statusField.id, optionId, token);
        changes.push({ action: "status updated", repository: sourceItem.repository, number: sourceItem.number, type: sourceItem.type, from: current.status, to: wanted });
        current.status = wanted;
      } catch (error) {
        errors.push("Could not update " + sourceItem.repository + " #" + sourceItem.number + ": " + (error instanceof Error ? error.message : "unknown error"));
      }
    }
  }
  return {
    title: project.title, url: project.url, itemsBefore: items.length,
    trackedIssuesAndPRs: sourceItems.length, missingBefore: sourceItems.filter((item) => !items.some((boardItem) => boardItem.content?.id === item.id)).length,
    statusCounts: Object.fromEntries(statusCounts), changes, errors, repoFailures
  };
}

function buildReport({ checkedAt, discovery, repositories, project, tokenConfigured, failures }) {
  const lines = [
    "# Brightdesk GitHub portfolio monitor", "",
    "Checked: " + checkedAt,
    "Repository credential: " + (tokenConfigured ? "configured" : "missing"),
    "Discovery method: " + (discovery?.source || "not available"),
    "Repositories discovered: " + repositories.length,
    "Required core repositories missing: " + (REQUIRED_REPOSITORIES.filter((name) => !repositories.some((repo) => repo.name === name)).join(", ") || "none"),
    "", "## Repository checks", "",
    "| Repository | Visibility | Default branch | Manifest | Workflows | Findings |",
    "|---|---|---|---|---:|---|"
  ];
  for (const repo of repositories) {
    const manifest = repo.manifest ? (repo.manifest.version || repo.manifest.status || "unreadable") + " / Node " + (repo.manifest.node || "n/a") : "not checked";
    const workflows = repo.workflows ? String(repo.workflows.files) : "not checked";
    lines.push("| " + repo.name + " | " + repo.visibility + " | " + repo.defaultBranch + " | " + manifest + " | " + workflows + " | " + (repo.findings.join("; ") || "none observed") + " |");
  }
  if (failures?.length) lines.push("", "## Monitor errors", "", ...failures.map((item) => "- " + item));
  lines.push("", "## Project #4", "");
  if (!project) {
    lines.push("**BLOCKED:** Project #4 was not checked. Configure `BRIGHTDESK_PROJECT_TOKEN` with GitHub Projects read/write permission and repository issue/PR read access.");
  } else {
    lines.push("- Board: [" + project.title + "](" + project.url + ")");
    lines.push("- Items on board before reconciliation: " + project.itemsBefore);
    lines.push("- Issues and pull requests found across discovered repositories: " + project.trackedIssuesAndPRs);
    lines.push("- Current board status counts: " + JSON.stringify(project.statusCounts));
    lines.push("- Automatic board changes made: " + project.changes.length);
    lines.push("- Repository issue/PR access failures: " + project.repoFailures.length);
    lines.push("- Board update failures: " + project.errors.length);
    if (project.repoFailures.length) lines.push("", "### Repositories needing issue/PR access", ...project.repoFailures.map((item) => "- " + item));
    if (project.errors.length) lines.push("", "### Board update errors", ...project.errors.map((item) => "- " + item));
    if (project.changes.length) lines.push("", "### Board changes", ...project.changes.map((item) => "- " + item.action + ": " + item.repository + " #" + item.number + " (" + item.type + ")" + (item.status ? " — " + item.status : item.to ? " — " + item.from + " → " + item.to : "")));
  }
  lines.push("", "## Scope and limitations", "",
    "- This monitor inventories repository metadata, root manifests, and workflow configuration. Static findings are review prompts, not proof of a vulnerability.",
    "- Project #4 reconciliation adds missing issues and pull requests. New open issues enter Backlog; open draft PRs enter In progress; open non-draft PRs enter In review; closed or merged work enters Done.",
    "- Existing manual statuses are preserved except that closed/merged work is moved to Done and reopened work previously marked Done is moved back to an active status.",
    "- This monitor does not merge pull requests, publish releases, change source files, or expose private source/test logs.",
    "- Runtime tests and cross-platform installer verification remain separate checks; a manifest or workflow declaration is not evidence that a build or test passed."
  );
  return lines.join("\n") + "\n";
}

export async function runPortfolioMonitor({ env = process.env } = {}) {
  const owner = env.GITHUB_OWNER || "conz20";
  const repositoryToken = env.BRIGHTDESK_ECOSYSTEM_READ || env.GITHUB_TOKEN || "";
  const projectToken = env.BRIGHTDESK_PROJECT_TOKEN || "";
  let discovery = null;
  let repositories = [];
  let project = null;
  const failures = [];
  try {
    if (!repositoryToken) throw new Error("BRIGHTDESK_ECOSYSTEM_READ is not configured");
    discovery = await discoverRepositories(owner, repositoryToken);
    for (const repo of discovery.repos) repositories.push(await inspectRepository(repo, repositoryToken));
  } catch (error) {
    failures.push(error instanceof Error ? error.message : "unknown inventory error");
  }
  if (projectToken && discovery?.repos?.length) {
    try {
      project = await reconcileProject(owner, discovery.repos, projectToken);
    } catch (error) {
      failures.push(error instanceof Error ? error.message : "unknown Project #4 error");
    }
  }
  const report = buildReport({ checkedAt: new Date().toISOString(), discovery, repositories, project, tokenConfigured: Boolean(repositoryToken), failures });
  await writeFile("brightdesk-portfolio-monitor.md", report, "utf8");
  const missingCore = REQUIRED_REPOSITORIES.filter((name) => !repositories.some((repo) => repo.name === name));
  const partial = repositories.some((repo) => repo.status !== "ok");
  if (failures.length || missingCore.length || partial || !projectToken || !project || project.repoFailures.length || project.errors.length) {
    process.exitCode = 1;
  }
  return { repositoryCount: repositories.length, projectChecked: Boolean(project), failureCount: failures.length, missingCore };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runPortfolioMonitor().then((result) => {
    console.log("Brightdesk portfolio monitor report saved. Repositories checked: " + result.repositoryCount + "; Project #4 checked: " + result.projectChecked);
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : "Portfolio monitoring failed");
    process.exitCode = 1;
  });
}