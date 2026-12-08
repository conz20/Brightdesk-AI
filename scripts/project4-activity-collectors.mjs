const SHA_PATTERN = /^[a-f0-9]{40}$/i;
const DOCUMENTATION_BASENAMES = /^(readme|security|contributing|code_of_conduct|changelog|license)(?:\..*)?$/i;

function requireArray(value, name) {
  if (!Array.isArray(value)) throw new TypeError(name + " must be an array");
  return value;
}

function safeDate(value) {
  const parsed = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(parsed) ? parsed : null;
}

function latestByReviewer(reviews) {
  const latest = new Map();
  for (const review of reviews) {
    if (!review || typeof review !== "object") throw new TypeError("review entries must be objects");
    const login = review.author?.login || review.user?.login;
    if (typeof login !== "string" || !login.trim()) continue;
    const timestamp = safeDate(review.submittedAt || review.submitted_at || review.updated_at || review.created_at);
    const previous = latest.get(login);
    if (!previous || (timestamp ?? -1) >= (previous.timestamp ?? -1)) {
      latest.set(login, { review, timestamp });
    }
  }
  return latest;
}

export function isDocumentationPath(filePath) {
  if (typeof filePath !== "string" || !filePath.trim()) return false;
  const normalized = filePath.replace(/\\/g, "/").replace(/^\.\//, "");
  const segments = normalized.split("/");
  const basename = segments.at(-1) || "";
  return segments.some((segment) => /^(docs?|documentation|help|guides?)$/i.test(segment))
    || DOCUMENTATION_BASENAMES.test(basename)
    || /\.(md|mdx|rst|adoc)$/i.test(basename);
}

export function summarizePullRequestReviews({ headSha, reviews, threads }) {
  if (typeof headSha !== "string" || !SHA_PATTERN.test(headSha)) {
    throw new TypeError("headSha must be a full 40-character commit SHA");
  }
  requireArray(reviews, "reviews");
  requireArray(threads, "threads");

  const latest = latestByReviewer(reviews);
  let approvals = 0;
  let changesRequested = 0;
  let comments = 0;
  let staleReviews = 0;
  let unknownFreshnessReviews = 0;
  for (const { review } of latest.values()) {
    const state = String(review.state || "").toUpperCase();
    const reviewSha = review.commit?.oid || review.commit_id || review.commitSha || null;
    if (!reviewSha) {
      unknownFreshnessReviews += 1;
      continue;
    }
    if (reviewSha.toLowerCase() !== headSha.toLowerCase()) {
      staleReviews += 1;
      continue;
    }
    if (state === "APPROVED") approvals += 1;
    else if (state === "CHANGES_REQUESTED") changesRequested += 1;
    else if (state === "COMMENTED") comments += 1;
  }

  let unresolvedThreads = 0;
  let outdatedThreads = 0;
  for (const thread of threads) {
    if (!thread || typeof thread !== "object" || typeof thread.isResolved !== "boolean") {
      throw new TypeError("review thread entries must include isResolved");
    }
    if (thread.isOutdated === true) outdatedThreads += 1;
    if (!thread.isResolved && thread.isOutdated !== true) unresolvedThreads += 1;
  }

  return Object.freeze({
    reviewCount: reviews.length,
    reviewerCount: latest.size,
    approvals,
    changesRequested,
    comments,
    staleReviews,
    unknownFreshnessReviews,
    unresolvedThreads,
    outdatedThreads,
    hasBlockingReview: changesRequested > 0 || unresolvedThreads > 0
  });
}

export function classifyCommitActivity({
  owner, repository, defaultBranch, commits,
  associatedPullRequestsBySha = {}, knownIssues = []
}) {
  if (typeof owner !== "string" || !owner.trim()) throw new TypeError("owner is required");
  if (typeof repository !== "string" || !/^Brightdesk-[^/]+$/.test(repository)) {
    throw new TypeError("a Brightdesk repository name is required");
  }
  if (typeof defaultBranch !== "string" || !defaultBranch.trim()) throw new TypeError("defaultBranch is required");
  requireArray(commits, "commits");
  requireArray(knownIssues, "knownIssues");
  if (!associatedPullRequestsBySha || typeof associatedPullRequestsBySha !== "object" || Array.isArray(associatedPullRequestsBySha)) {
    throw new TypeError("associatedPullRequestsBySha must be an object");
  }

  const seen = new Set();
  const activityRecords = [];
  const associated = [];
  for (const entry of commits) {
    if (!entry || typeof entry !== "object") throw new TypeError("commit entries must be objects");
    const sha = entry.sha;
    if (typeof sha !== "string" || !SHA_PATTERN.test(sha)) throw new TypeError("commit entries must include a full SHA");
    if (seen.has(sha)) continue;
    seen.add(sha);
    const prs = associatedPullRequestsBySha[sha] || [];
    if (!Array.isArray(prs)) throw new TypeError("associated pull-request entries must be arrays");
    if (prs.length) {
      associated.push({ sha, pullRequests: prs });
      continue;
    }

    const files = requireArray(entry.files, "commit files");
    if (files.length === 0) continue;
    const paths = files.map((file) => {
      if (!file || typeof file.filename !== "string" || !file.filename.trim()) {
        throw new TypeError("commit file entries must include a filename");
      }
      return file.filename;
    });
    const message = String(entry.commit?.message || entry.message || "").trim();
    const subject = (message.split(/\r?\n/, 1)[0] || "Untitled commit").slice(0, 180);
    const committerLogin = entry.author?.login || entry.committer?.login || null;
    // Link only explicit GitHub issue-closing syntax; a bare #number can be a PR,
    // release, external ticket or ordinary prose and must not create a false link.
    const referencedIssueNumbers = [...new Set(
      [...message.matchAll(/\b(?:close[sd]?|fix(?:es|ed)?|resolve[sd]?)\s+#(\d+)\b/gi)]
        .map((match) => Number(match[1]))
    )];
    const relatedIssues = knownIssues
      .filter((issue) => issue && issue.type === "Issue" && issue.repository === repository &&
        Number.isSafeInteger(issue.number) && referencedIssueNumbers.includes(issue.number))
      .map((issue) => ({
        id: issue.id,
        number: issue.number,
        title: issue.title || null,
        url: issue.url || null,
        state: issue.state || null
      }));

    // A commit on the default branch is completed source activity, not new backlog work.
    // Preserve its evidence and issue links without creating a duplicate Project card.
    activityRecords.push({
      id: "commit:" + owner + "/" + repository + ":" + sha,
      type: "CommitActivity",
      repository,
      defaultBranch,
      sha,
      title: subject,
      url: "https://github.com/" + owner + "/" + repository + "/commit/" + sha,
      committedAt: entry.commit?.committer?.date || entry.commit?.author?.date || null,
      changedFiles: files.length,
      files: paths,
      documentationOnly: paths.every(isDocumentationPath),
      referencedIssueNumbers,
      relatedIssues,
      author: typeof committerLogin === "string" ? committerLogin : null,
      automated: typeof committerLogin === "string" && /\[bot\]$/i.test(committerLogin)
    });
  }
  return { workItems: [], activityRecords, associated, inspectedCommits: seen.size };
}
export function summarizeReleaseInventory(releases, tags) {
  requireArray(releases, "releases");
  requireArray(tags, "tags");
  return Object.freeze({
    releaseCount: releases.length,
    publishedReleaseCount: releases.filter((release) => release && !release.draft && !release.prerelease && Boolean(release.published_at)).length,
    draftReleaseCount: releases.filter((release) => release?.draft === true).length,
    prereleaseCount: releases.filter((release) => release?.prerelease === true).length,
    tagCount: tags.length,
    releases: releases.map((release) => ({
      id: release.id ?? null,
      name: typeof release.name === "string" ? release.name : null,
      tagName: typeof release.tag_name === "string" ? release.tag_name : null,
      url: typeof release.html_url === "string" ? release.html_url : null,
      publishedAt: typeof release.published_at === "string" ? release.published_at : null,
      draft: release.draft === true,
      prerelease: release.prerelease === true,
      assets: requireArray(release.assets ?? [], "release assets").map((asset) => ({
        id: asset.id ?? null,
        name: typeof asset.name === "string" ? asset.name : null,
        size: Number.isSafeInteger(asset.size) ? asset.size : null,
        contentType: typeof asset.content_type === "string" ? asset.content_type : null,
        downloadCount: Number.isSafeInteger(asset.download_count) ? asset.download_count : null
      }))
    })),
    tags: tags.map((tag) => ({
      name: typeof tag.name === "string" ? tag.name : null,
      sha: typeof tag.commit?.sha === "string" ? tag.commit.sha : null
    }))
  });
}

export function summarizeArtifactInventory(artifacts, checkedAt = new Date().toISOString()) {
  requireArray(artifacts, "artifacts");
  const checkedTime = safeDate(checkedAt);
  if (checkedTime === null) throw new TypeError("checkedAt must be a valid timestamp");
  let expiredCount = 0;
  let expiredUnknownCount = 0;
  const normalized = artifacts.map((artifact) => {
    if (!artifact || typeof artifact !== "object") throw new TypeError("artifact entries must be objects");
    const expiration = safeDate(artifact.expires_at);
    const expired = artifact.expired === true || (expiration !== null && expiration <= checkedTime);
    if (expired) expiredCount += 1;
    if (expiration === null && artifact.expired !== true) expiredUnknownCount += 1;
    return {
      id: Number.isSafeInteger(artifact.id) ? artifact.id : null,
      repository: typeof artifact.repository === "string" ? artifact.repository : null,
      name: typeof artifact.name === "string" ? artifact.name : null,
      sizeInBytes: Number.isSafeInteger(artifact.size_in_bytes) ? artifact.size_in_bytes : null,
      expired,
      expiresAt: typeof artifact.expires_at === "string" ? artifact.expires_at : null,
      workflowRunId: Number.isSafeInteger(artifact.workflow_run?.id) ? artifact.workflow_run.id : null,
      workflowRunHeadSha: typeof artifact.workflow_run?.head_sha === "string" ? artifact.workflow_run.head_sha : null
    };
  });
  return Object.freeze({
    artifactCount: normalized.length,
    expiredCount,
    expiredUnknownCount,
    artifacts: normalized
  });
}

export function classifyAgentActivity({ pullRequests, commits, workflowRuns }) {
  requireArray(pullRequests, "pullRequests");
  requireArray(commits, "commits");
  requireArray(workflowRuns, "workflowRuns");
  const result = { proposed: 0, running: 0, tested: 0, applied: 0, failed: 0, unverified: 0, automatedActors: 0 };
  const actors = new Set();

  for (const pr of pullRequests) {
    if (!pr || typeof pr !== "object") throw new TypeError("pull-request entries must be objects");
    const actor = pr.author?.login || pr.user?.login;
    if (typeof actor === "string" && /\[bot\]$/i.test(actor)) actors.add(actor);
    if (pr.merged === true || pr.mergedAt) result.applied += 1;
    else if (pr.state === "OPEN" && pr.isDraft === true) result.proposed += 1;
    else if (pr.state === "OPEN") result.running += 1;
    else result.unverified += 1;

    const checks = pr.checks;
    if (checks === "SUCCESS" && pr.headSha === pr.checkedSha) result.tested += 1;
    else if (checks === "FAILURE" || checks === "ERROR") result.failed += 1;
    else if (pr.state === "OPEN" && pr.headSha !== pr.checkedSha) result.unverified += 1;
  }

  for (const commit of commits) {
    if (!commit || typeof commit !== "object") throw new TypeError("commit entries must be objects");
    if (commit.automated === true && typeof commit.author === "string") actors.add(commit.author);
  }

  for (const run of workflowRuns) {
    if (!run || typeof run !== "object") throw new TypeError("workflow run entries must be objects");
    const actor = run.actor?.login;
    if (typeof actor === "string" && /\[bot\]$/i.test(actor)) actors.add(actor);
    const status = String(run.status || "").toLowerCase();
    if (status === "queued" || status === "in_progress" || status === "waiting" || status === "requested") result.running += 1;
    else if (status === "completed") {
      if (run.conclusion === "success") result.tested += 1;
      else if (["failure", "timed_out", "action_required"].includes(run.conclusion)) result.failed += 1;
      else result.unverified += 1;
    } else result.unverified += 1;
  }
  result.automatedActors = actors.size;
  return Object.freeze(result);
}

export async function paginateRestCollection(fetchPage, { pageSize = 100, maxPages = 100 } = {}) {
  if (typeof fetchPage !== "function") throw new TypeError("fetchPage must be a function");
  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 100) throw new RangeError("pageSize must be between 1 and 100");
  if (!Number.isSafeInteger(maxPages) || maxPages < 1) throw new RangeError("maxPages must be positive");

  const all = [];
  const identities = new Set();
  for (let page = 1; page <= maxPages; page += 1) {
    const items = await fetchPage(page);
    requireArray(items, "page " + page);
    for (const item of items) {
      const identity = item && (item.id ?? item.sha ?? item.node_id);
      if (identity !== undefined && identity !== null) {
        const key = String(identity);
        if (identities.has(key)) throw new Error("GitHub collection pagination returned a duplicate item");
        identities.add(key);
      }
      all.push(item);
    }
    if (items.length < pageSize) return all;
    if (page === maxPages) throw new Error("GitHub collection exceeded the safe pagination limit");
  }
  throw new Error("GitHub collection pagination did not complete");
}
