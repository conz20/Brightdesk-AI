import test from "node:test";
import assert from "node:assert/strict";
import {
  isDocumentationPath,
  summarizePullRequestReviews,
  classifyCommitActivity,
  summarizeReleaseInventory,
  summarizeArtifactInventory,
  classifyAgentActivity,
  paginateRestCollection
} from "../scripts/project4-activity-collectors.mjs";

const headSha = "a".repeat(40);
const staleSha = "b".repeat(40);

test("documentation path detection identifies docs and root help files without classifying source files", () => {
  for (const path of ["README.md", "SECURITY.md", "LICENSE", "docs/setup.md", "documentation/API.rst", "help/guide.adoc", "src/README.mdx"]) {
    assert.equal(isDocumentationPath(path), true, path);
  }
  for (const path of ["src/editor.ts", "Cargo.toml", "package.json", "src/readme_component.ts"]) {
    assert.equal(isDocumentationPath(path), false, path);
  }
  assert.equal(isDocumentationPath(""), false);
  assert.equal(isDocumentationPath(null), false);
});

test("pull-request review evidence uses the latest review per person and distinguishes stale approvals", () => {
  const summary = summarizePullRequestReviews({
    headSha,
    reviews: [
      { author: { login: "reviewer-a" }, state: "APPROVED", submittedAt: "2026-12-08T01:00:00Z", commit: { oid: headSha } },
      { author: { login: "reviewer-a" }, state: "CHANGES_REQUESTED", submittedAt: "2026-12-08T01:10:00Z", commit: { oid: headSha } },
      { author: { login: "reviewer-b" }, state: "APPROVED", submittedAt: "2026-12-08T01:05:00Z", commit: { oid: staleSha } },
      { author: { login: "reviewer-c" }, state: "COMMENTED", submittedAt: "2026-12-08T01:06:00Z", commit: { oid: headSha } }
    ],
    threads: [
      { isResolved: false, isOutdated: false },
      { isResolved: true, isOutdated: false },
      { isResolved: false, isOutdated: true }
    ]
  });
  assert.deepEqual(summary, {
    reviewCount: 4,
    reviewerCount: 3,
    approvals: 0,
    changesRequested: 1,
    comments: 1,
    staleReviews: 1,
    unknownFreshnessReviews: 0,
    unresolvedThreads: 1,
    outdatedThreads: 1,
    hasBlockingReview: true
  });
});

test("stale changes-requested reviews and outdated unresolved threads do not block the current PR head", () => {
  const summary = summarizePullRequestReviews({
    headSha,
    reviews: [
      { author: { login: "reviewer-a" }, state: "CHANGES_REQUESTED", submittedAt: "2026-12-08T01:00:00Z", commit: { oid: staleSha } }
    ],
    threads: [{ isResolved: false, isOutdated: true }]
  });
  assert.equal(summary.staleReviews, 1);
  assert.equal(summary.changesRequested, 0);
  assert.equal(summary.unresolvedThreads, 0);
  assert.equal(summary.outdatedThreads, 1);
  assert.equal(summary.hasBlockingReview, false);
});

test("reviews without a commit SHA are not treated as current-head approvals or blockers", () => {
  const summary = summarizePullRequestReviews({
    headSha,
    reviews: [{ author: { login: "reviewer-a" }, state: "APPROVED", submittedAt: "2026-12-08T01:00:00Z" }],
    threads: []
  });
  assert.equal(summary.approvals, 0);
  assert.equal(summary.unknownFreshnessReviews, 1);
  assert.equal(summary.hasBlockingReview, false);
});

test("review collector rejects incomplete source data rather than treating it as zero reviews", () => {
  assert.throws(() => summarizePullRequestReviews({ headSha, reviews: null, threads: [] }), /reviews must be an array/);
  assert.throws(() => summarizePullRequestReviews({ headSha, reviews: [], threads: [{ isOutdated: false }] }), /isResolved/);
  assert.throws(() => summarizePullRequestReviews({ headSha: "short", reviews: [], threads: [] }), /full 40-character/);
});

test("standalone commit classification skips commits already associated with pull requests", () => {
  const result = classifyCommitActivity({
    owner: "conz20",
    repository: "Brightdesk-Pages",
    defaultBranch: "main",
    commits: [
      { sha: headSha, commit: { message: "docs: update README", committer: { date: "2026-12-08T01:00:00Z" } }, files: [{ filename: "README.md" }], author: { login: "conz20" } },
      { sha: staleSha, commit: { message: "feat: independent command palette", committer: { date: "2026-12-08T01:02:00Z" } }, files: [{ filename: "src/commands.ts" }, { filename: "test/commands.test.ts" }], author: { login: "renovate[bot]" } }
    ],
    associatedPullRequestsBySha: { [headSha]: [{ number: 12, url: "https://github.com/conz20/Brightdesk-Pages/pull/12" }] }
  });
  assert.equal(result.inspectedCommits, 2);
  assert.equal(result.associated.length, 1);
  assert.equal(result.workItems.length, 0);
  assert.equal(result.activityRecords.length, 1);
  assert.equal(result.activityRecords[0].id, "commit:conz20/Brightdesk-Pages:" + staleSha);
  assert.equal(result.activityRecords[0].documentationOnly, false);
  assert.equal(result.activityRecords[0].automated, true);
});

test("standalone documentation commits are marked separately for help and freshness tracking", () => {
  const result = classifyCommitActivity({
    owner: "conz20",
    repository: "Brightdesk-Wiki",
    defaultBranch: "main",
    commits: [{ sha: headSha, commit: { message: "docs: refresh help", author: { date: "2026-12-08T01:00:00Z" } }, files: [{ filename: "docs/help.md" }, { filename: "README.md" }] }]
  });
  assert.equal(result.workItems.length, 0);
  assert.equal(result.activityRecords.length, 1);
  assert.equal(result.activityRecords[0].documentationOnly, true);
});

test("standalone commit classification rejects truncated or missing file evidence", () => {
  assert.throws(() => classifyCommitActivity({
    owner: "conz20", repository: "Brightdesk-Pages", defaultBranch: "main",
    commits: [{ sha: "bad", files: [] }]
  }), /full SHA/);
  assert.throws(() => classifyCommitActivity({
    owner: "conz20", repository: "Brightdesk-Pages", defaultBranch: "main",
    commits: [{ sha: headSha, files: null }]
  }), /commit files must be an array/);
});

test("release inventory distinguishes published releases, drafts, prereleases and tags", () => {
  const result = summarizeReleaseInventory([
    { id: 1, tag_name: "v0.1.0", name: "0.1.0", published_at: "2026-12-01T00:00:00Z", assets: [{ id: 10, name: "Brightdesk.dmg", size: 123, content_type: "application/x-apple-diskimage", download_count: 3 }] },
    { id: 2, tag_name: "v0.2.0-rc1", draft: false, prerelease: true, published_at: "2026-12-02T00:00:00Z", assets: [] },
    { id: 3, tag_name: "v0.2.0", draft: true, published_at: null, assets: [] }
  ], [{ name: "v0.1.0", commit: { sha: headSha } }, { name: "v0.2.0", commit: { sha: staleSha } }]);
  assert.equal(result.releaseCount, 3);
  assert.equal(result.publishedReleaseCount, 1);
  assert.equal(result.draftReleaseCount, 1);
  assert.equal(result.prereleaseCount, 1);
  assert.equal(result.tagCount, 2);
  assert.equal(result.releases[0].assets[0].downloadCount, 3);
});

test("artifact inventory records metadata and detects expired artifacts without downloading them", () => {
  const result = summarizeArtifactInventory([
    { id: 1, repository: "Brightdesk-Pages", name: "current-build", size_in_bytes: 100, expired: false, expires_at: "2026-12-09T00:00:00Z", workflow_run: { id: 20, head_sha: headSha } },
    { id: 2, name: "old-build", size_in_bytes: 50, expired: false, expires_at: "2026-12-01T00:00:00Z", workflow_run: { id: 19 } },
    { id: 3, name: "unknown-expiry", expired: false }
  ], "2026-12-08T00:00:00Z");
  assert.equal(result.artifactCount, 3);
  assert.equal(result.expiredCount, 1);
  assert.equal(result.expiredUnknownCount, 1);
  assert.equal(result.artifacts[0].workflowRunId, 20);
  assert.equal(result.artifacts[0].repository, "Brightdesk-Pages");
  assert.equal(result.artifacts[0].workflowRunHeadSha, headSha);
});

test("agent activity distinguishes proposed, running, tested, applied, failed and unverified work", () => {
  const result = classifyAgentActivity({
    pullRequests: [
      { author: { login: "assistant[bot]" }, state: "OPEN", isDraft: true },
      { author: { login: "conz20" }, state: "OPEN", isDraft: false, checks: "SUCCESS", headSha, checkedSha: headSha },
      { author: { login: "conz20" }, state: "OPEN", isDraft: false, checks: "FAILURE", headSha, checkedSha: headSha },
      { author: { login: "conz20" }, state: "CLOSED", merged: true }
    ],
    commits: [{ automated: true, author: "renovate[bot]" }],
    workflowRuns: [
      { status: "in_progress" },
      { status: "completed", conclusion: "success", actor: { login: "github-actions[bot]" } },
      { status: "completed", conclusion: "failure" }
    ]
  });
  assert.equal(result.proposed, 1);
  assert.equal(result.running, 3);
  assert.equal(result.tested, 2);
  assert.equal(result.applied, 1);
  assert.equal(result.failed, 2);
  assert.equal(result.automatedActors, 3);
});

test("agent classifier rejects missing evidence arrays", () => {
  assert.throws(() => classifyAgentActivity({ pullRequests: [], commits: [], workflowRuns: null }), /workflowRuns must be an array/);
});

test("REST pagination continues through full pages and stops only at a short page", async () => {
  const calls = [];
  const result = await paginateRestCollection(async (page) => {
    calls.push(page);
    if (page === 1) return Array.from({ length: 2 }, (_, i) => ({ id: i + 1 }));
    if (page === 2) return Array.from({ length: 2 }, (_, i) => ({ id: i + 3 }));
    return [{ id: 5 }];
  }, { pageSize: 2, maxPages: 5 });
  assert.deepEqual(calls, [1, 2, 3]);
  assert.equal(result.length, 5);
});

test("default-branch commits are activity evidence and never create new Backlog work", () => {
  const result = classifyCommitActivity({
    owner: "conz20",
    repository: "Brightdesk-Pages",
    defaultBranch: "main",
    commits: [{
      sha: headSha,
      commit: { message: "chore: update editor dependencies", committer: { date: "2026-12-08T01:00:00Z" } },
      files: [{ filename: "package.json" }, { filename: "package-lock.json" }]
    }]
  });
  assert.equal(result.workItems.length, 0);
  assert.equal(result.activityRecords.length, 1);
  assert.equal(result.activityRecords[0].type, "CommitActivity");
  assert.equal("state" in result.activityRecords[0], false);
  assert.equal("number" in result.activityRecords[0], false);
});

test("standalone commit references resolve to existing issues in the same repository only", () => {
  const result = classifyCommitActivity({
    owner: "conz20",
    repository: "Brightdesk-Pages",
    defaultBranch: "main",
    commits: [{
      sha: headSha,
      commit: { message: "fix(editor): restore selection; fixes #42 and closes #43", author: { date: "2026-12-08T01:00:00Z" } },
      files: [{ filename: "src/editor.ts" }]
    }],
    knownIssues: [
      { type: "Issue", repository: "Brightdesk-Pages", number: 42, id: "pages-42", title: "Selection state", url: "https://github.com/conz20/Brightdesk-Pages/issues/42", state: "OPEN" },
      { type: "Issue", repository: "Brightdesk-Notes", number: 43, id: "notes-43", title: "Unrelated issue", url: "https://github.com/conz20/Brightdesk-Notes/issues/43", state: "OPEN" }
    ]
  });
  assert.deepEqual(result.activityRecords[0].referencedIssueNumbers, [42, 43]);
  assert.deepEqual(result.activityRecords[0].relatedIssues.map(issue => issue.number), [42]);
  assert.equal(result.workItems.length, 0);
});

test("plain numeric and pull-request references do not link unrelated issues", () => {
  const result = classifyCommitActivity({
    owner: "conz20",
    repository: "Brightdesk-Pages",
    defaultBranch: "main",
    commits: [{
      sha: staleSha,
      commit: { message: "docs: mention issue #42 while updating PR #43", author: { date: "2026-12-08T01:00:00Z" } },
      files: [{ filename: "README.md" }]
    }],
    knownIssues: [
      { type: "Issue", repository: "Brightdesk-Pages", number: 42, id: "pages-42", title: "Unrelated issue", url: "https://github.com/conz20/Brightdesk-Pages/issues/42", state: "OPEN" },
      { type: "Issue", repository: "Brightdesk-Pages", number: 43, id: "pages-43", title: "Unrelated PR number", url: "https://github.com/conz20/Brightdesk-Pages/issues/43", state: "OPEN" }
    ]
  });
  assert.deepEqual(result.activityRecords[0].referencedIssueNumbers, []);
  assert.deepEqual(result.activityRecords[0].relatedIssues, []);
});

test("documentation detection recognises markdown files outside special folders", () => {
  assert.equal(isDocumentationPath("packages/editor/CHANGELOG.md"), true);
  assert.equal(isDocumentationPath("packages/editor/guide.mdx"), true);
  assert.equal(isDocumentationPath("src/editor.ts"), false);
});

test("REST pagination fails closed on duplicate items and page-limit overflow", async () => {
  await assert.rejects(
    paginateRestCollection(async () => [{ id: 1 }, { id: 1 }], { pageSize: 2, maxPages: 2 }),
    /duplicate item/
  );
  await assert.rejects(
    paginateRestCollection(async (page) => Array.from({ length: 2 }, (_, i) => ({ id: (page - 1) * 2 + i + 1 })), { pageSize: 2, maxPages: 2 }),
    /safe pagination limit/
  );
});
