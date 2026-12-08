import { writeFile } from "node:fs/promises";
import { analyzeSource } from "./rust-engine.mjs";
import { APPLICATIONS, buildAuditReport, classifyAdobeBoundaryEvidence, classifyGitHubResponse, getGitHubRetryDelayMs, hasAuditFailures, REPOSITORIES, summarizeGitTreeTestFiles, summarizeCompositeTestCoverage, resolveAuditSnapshot, summarizeManifest, summarizeNonNodeRepository, summarizeTestCoverage, selectAuditCredential, shouldScanRepositoryTree, summarizeArchiveState, summarizeArchiveRefCoverage, classifyArchiveAuditStatus, classifyArchiveReadinessResponses, nextGitHubApiPage, summarizeLanguageInventory, summarizeRepositoryScaffold, summarizePullRequestInventory, summarizeReadmeEvidence, summarizeAuditRun, summarizeGitHubRequestFailure } from "./audit-core.mjs";

const owner = process.env.GITHUB_OWNER ?? "conz20";
const token = process.env.BRIGHTDESK_ECOSYSTEM_READ || "";
const currentRepositoryToken = process.env.GITHUB_TOKEN || "";
const tokenConfigured = Boolean(process.env.BRIGHTDESK_ECOSYSTEM_READ);
const headers = {
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
  "user-agent": "Brightdesk-AI-read-only-auditor"
};

let githubRequestQueue = Promise.resolve();
let lastGitHubRequestAt = 0;

function scheduleGitHubRequest(url, requestHeaders) {
  const pending = githubRequestQueue.then(async () => {
    // Search endpoints have a lower secondary rate limit. Use a conservative
    // shared queue across Search, PR hydration and Contents calls so a full
    // portfolio sweep does not exhaust the installation's secondary budget.
    const minimumIntervalMs = url.includes("/search/issues?")
      ? 5_000
      : 1_500;
    const waitMs = Math.max(0, minimumIntervalMs - (Date.now() - lastGitHubRequestAt));
    if (waitMs > 0) await new Promise(resolve => setTimeout(resolve, waitMs));
    lastGitHubRequestAt = Date.now();
    return fetch(url, {
      headers: requestHeaders,
      signal: AbortSignal.timeout(20_000)
    });
  });
  githubRequestQueue = pending.then(() => undefined, () => undefined);
  return pending;
}

async function request(path, repositoryName) {
  // The Search API does not require Pull requests permission. Search is
  // performed with the existing repository-scoped read token; each result is
  // hydrated through GET /pulls/{number}, which accepts Contents: read.
  const credential = selectAuditCredential(repositoryName, {
    currentRepositoryToken,
    ecosystemToken: token
  });
  const requestHeaders = { ...headers };
  if (credential) requestHeaders.authorization = "Bearer " + credential;
  const url = "https://api.github.com" + path;

  const response = await scheduleGitHubRequest(url, requestHeaders);
  const classification = await classifyGitHubResponse(response.clone());
  if (classification !== "rate-limited") return response;

  const retryDelayMs = getGitHubRetryDelayMs(response.headers);
  if (retryDelayMs > 0) {
    await new Promise(resolve => setTimeout(resolve, retryDelayMs));
  }
  // Retry a rate-limited request once after honouring GitHub's retry headers.
  // A second rate limit remains visible to the audit and stops further calls.
  return scheduleGitHubRequest(url, requestHeaders);
}

let githubRateLimitDetected = false;

async function classifyResponse(response) {
  const classification = await classifyGitHubResponse(response);
  if (classification === "rate-limited") githubRateLimitDetected = true;
  return classification;
}

const ADOBE_AUDIT_FILE_LIMIT = 16;
const MAX_ADOBE_EVIDENCE_BLOB_BYTES = 1_000_000;
const ADOBE_DEPENDENCY_MANIFEST_NAMES = new Set([
  "package.json", "package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml",
  "yarn.lock", "cargo.toml", "cargo.lock", "gemfile", "gemfile.lock",
  "requirements.txt", "pyproject.toml", "poetry.lock", "go.mod", "go.sum",
  "composer.json", "composer.lock", "pom.xml", "build.gradle", "build.gradle.kts",
  "gradle.lockfile", "bun.lock"
]);

function adobeAuditPriority(filePath) {
  const name = filePath.split("/").at(-1).toLowerCase();
  if (ADOBE_DEPENDENCY_MANIFEST_NAMES.has(name)) return 0;
  if (/(?:^|\/)(?:installer|installers|packaging|build)(?:\/|$)/i.test(filePath) ||
      /(?:electron-builder.*\.(?:js|cjs|mjs|json|ya?ml)|\.(?:nsi|wxs|iss|appxmanifest|plist))$/i.test(filePath)) return 1;
  if ((/^(?:readme(?:\.md)?|docs?\/)/i.test(filePath) &&
       /(?:readme|visual|brand|design|architecture|policy|standard|integration|reference)/i.test(filePath)) ||
      /^apps\/wiki\/.*\.(?:html|md|mdx)$/i.test(filePath)) return 3;
  const isSourceCode = /\.(?:[cm]?js|jsx|tsx?|rs|py|go|java|kt|swift|m|mm|c|h|cc|cpp|cxx|cs|rb|php|dart|sh|bash|zsh|ps1)$/i.test(filePath);
  const isRuntimePath =
    /(?:^|\/)(?:scripts|installer|installers|build|native|rust|src\/(?:main|platform|services|integration))(?:\/|$)/i.test(filePath) ||
    /(?:^|\/)(?:main|preload|native-engine|protocol|launcher|bootstrap)\.(?:[cm]?js|jsx|tsx?|rs)$/i.test(filePath) ||
    /(?:launch|external|process|shell|protocol|integration|bootstrap|open|handler|update)/i.test(filePath);
  if (isSourceCode && isRuntimePath) return 2;
  return null;
}

/**
 * Inspect a single immutable commit tree and read only the bounded evidence
 * blobs selected from that tree. This is static evidence triage, not execution
 * or a compliance certification.
 */
async function readPullRequestPage(apiPath, repositoryName, state, {
  perPage,
  followPages
}) {
  const pullRequests = [];
  const visited = new Set();
  const query = "repo:" + owner + "/" + repositoryName + " is:pr is:" + state;
  let nextPath = "/search/issues?q=" + encodeURIComponent(query) +
    "&sort=updated&order=desc&per_page=" + perPage;
  let expectedTotalCount = null;

  while (nextPath) {
    if (visited.has(nextPath)) {
      return {
        status: "error",
        reason: "GitHub returned a repeated pagination link while searching " + state + " pull requests"
      };
    }
    if (visited.size >= 10 && followPages) {
      return {
        status: "partial",
        reason: "GitHub Search API reached its 1,000-result pagination ceiling for " + state + " pull requests"
      };
    }
    visited.add(nextPath);

    const response = await request(nextPath, repositoryName);
    const status = await classifyResponse(response);
    if (status !== "ok") {
      return {
        status,
        reason: "GitHub Search API returned HTTP " + response.status +
          " for state=" + state
      };
    }

    const page = await response.json();
    if (!page || !Array.isArray(page.items) ||
        !Number.isInteger(page.total_count) ||
        typeof page.incomplete_results !== "boolean") {
      return {
        status: "error",
        reason: "GitHub returned an unexpected Search API response for state=" + state
      };
    }
    if (page.incomplete_results) {
      return {
        status: "partial",
        reason: "GitHub marked the Search API result as incomplete for state=" + state
      };
    }
    if (expectedTotalCount === null) expectedTotalCount = page.total_count;

    for (const item of page.items) {
      if (!Number.isInteger(item?.number) || !item.pull_request) {
        return {
          status: "error",
          reason: "Search API returned a result that was not a pull request"
        };
      }

      // Pull-request listing is discovered by Search API. Hydration uses the
      // existing Contents: read token, avoiding a separate Pull requests scope.
      const detailResponse = await request(
        apiPath + "/pulls/" + item.number,
        repositoryName,
      );
      const detailStatus = await classifyResponse(detailResponse);
      if (detailStatus !== "ok") {
        return {
          status: detailStatus,
          reason: "Could not hydrate pull request #" + item.number +
            " through the Contents: read endpoint (HTTP " + detailResponse.status + ")"
        };
      }

      const detail = await detailResponse.json();
      if (!detail || detail.number !== item.number ||
          detail.state !== state ||
          typeof detail.title !== "string" ||
          !detail.head || !detail.base) {
        return {
          status: "error",
          reason: "GitHub returned incomplete pull request detail for #" + item.number
        };
      }
      pullRequests.push(detail);
    }

    nextPath = followPages
      ? nextGitHubApiPage(response.headers?.get?.("link"))
      : null;
  }

  if (followPages && expectedTotalCount !== pullRequests.length) {
    return {
      status: "partial",
      reason: "Open pull request search returned " + pullRequests.length +
        " hydrated records, but GitHub reported " + expectedTotalCount
    };
  }

  return {
    status: "ok",
    pullRequests,
    totalCount: expectedTotalCount ?? pullRequests.length,
    sampled: !followPages && (expectedTotalCount ?? 0) > pullRequests.length
  };
}

async function inspectPullRequestInventory(apiPath, repositoryName) {
  const [open, recentlyClosed] = await Promise.all([
    readPullRequestPage(apiPath, repositoryName, "open", {
      perPage: 100,
      followPages: true
    }),
    readPullRequestPage(apiPath, repositoryName, "closed", {
      perPage: 5,
      followPages: false
    })
  ]);

  if (open.status !== "ok") return open;
  if (recentlyClosed.status !== "ok") return recentlyClosed;

  try {
    return {
      ...summarizePullRequestInventory({
        open: open.pullRequests,
        recentlyClosed: recentlyClosed.pullRequests
      }),
      searchReportedOpenCount: open.totalCount,
      searchReportedClosedCount: recentlyClosed.totalCount,
      closedSampled: recentlyClosed.sampled,
      retrievalMethod: "GitHub Search API plus Contents: read PR-detail endpoint"
    };
  } catch (error) {
    return {
      status: "error",
      reason: error instanceof Error
        ? "Pull request response validation failed: " + error.message
        : "Pull request response validation failed"
    };
  }
}

async function inspectPinnedPortfolioTree(apiPath, repositoryName, auditSnapshot) {
  const notScanned = (status, reason) => ({
    treePayload: null,
    summary: {
      repositoryContentSummary: summarizeRepositoryScaffold([], { complete: false }),
      languageInventoryStatus: status,
      languageInventoryReason: reason,
      adobeBoundaryStatus: status,
      adobeBoundary: {
        filesScanned: 0,
        findings: [],
        overall: "not-scanned",
        compliance: "not-certified",
        scope: "not scanned",
        candidateFiles: 0,
        omittedFiles: 0,
        reason
      }
    }
  });

  try {
    const treeResponse = await request(
      apiPath + "/git/trees/" + encodeURIComponent(auditSnapshot.treeSha) + "?recursive=1",
      repositoryName
    );
    const treeStatus = await classifyResponse(treeResponse);
    if (treeStatus !== "ok") {
      return notScanned(
        treeStatus,
        "Pinned recursive Git tree lookup returned HTTP " + treeResponse.status
      );
    }

    const tree = await treeResponse.json();
    if (!tree || !Array.isArray(tree.tree) || typeof tree.truncated !== "boolean") {
      throw new Error("GitHub returned an incomplete recursive Git tree response");
    }

    const trackedEntries = tree.tree.filter(entry =>
      (entry?.type === "blob" || entry?.type === "commit") &&
      typeof entry.path === "string"
    );
    const blobs = trackedEntries.filter(entry => entry.type === "blob");
    const filePaths = blobs.map(entry => entry.path);
    const repositoryContentSummary = summarizeRepositoryScaffold(
      trackedEntries.map(entry => entry.path),
      { complete: !tree.truncated }
    );
    const languageSummary = summarizeLanguageInventory(filePaths);
    const candidates = blobs
      .map(entry => ({ ...entry, auditPriority: adobeAuditPriority(entry.path) }))
      .filter(entry => entry.auditPriority !== null)
      .sort((left, right) =>
        left.auditPriority - right.auditPriority || left.path.localeCompare(right.path)
      );
    const selected = candidates.slice(0, ADOBE_AUDIT_FILE_LIMIT);
    const evidenceFiles = [];
    let incomplete = Boolean(tree.truncated) || candidates.length > selected.length;
    let failureReason = tree.truncated
      ? "GitHub truncated the recursive tree response"
      : candidates.length > selected.length
        ? "The bounded Adobe evidence-file limit was reached"
        : null;

    for (const entry of selected) {
      if (githubRateLimitDetected) {
        incomplete = true;
        failureReason ??= "Stopped reading evidence blobs after GitHub rate-limit or abuse protection was detected";
        break;
      }
      if (!Number.isInteger(entry.size) ||
          entry.size < 0 ||
          entry.size > MAX_ADOBE_EVIDENCE_BLOB_BYTES ||
          typeof entry.sha !== "string") {
        incomplete = true;
        failureReason ??= "One or more candidate files were too large or lacked a Git blob SHA";
        continue;
      }

      const blobResponse = await request(
        apiPath + "/git/blobs/" + encodeURIComponent(entry.sha),
        repositoryName
      );
      const blobStatus = await classifyResponse(blobResponse);
      if (blobStatus !== "ok") {
        incomplete = true;
        failureReason ??= "A candidate evidence blob returned HTTP " + blobResponse.status;
        continue;
      }

      const blob = await blobResponse.json();
      if (!blob || blob.encoding !== "base64" || typeof blob.content !== "string") {
        incomplete = true;
        failureReason ??= "GitHub returned an unexpected candidate evidence blob";
        continue;
      }

      evidenceFiles.push({
        path: entry.path,
        content: Buffer.from(blob.content, "base64").toString("utf8")
      });
    }

    const adobeBoundary = classifyAdobeBoundaryEvidence(evidenceFiles);
    adobeBoundary.scope =
      "targeted dependency manifests/locks, installer/build configuration, selected launcher/runtime source paths and selected design references";
    adobeBoundary.candidateFiles = candidates.length;
    adobeBoundary.omittedFiles = Math.max(0, candidates.length - evidenceFiles.length);
    adobeBoundary.reason = failureReason;

    return {
      treePayload: tree,
      summary: {
        repositoryContentSummary,
        languageInventoryStatus: tree.truncated ? "partial" : "ok",
        languageSummary,
        languageInventoryReason: tree.truncated
          ? "GitHub truncated the recursive tree response; language counts cover only returned paths"
          : null,
        adobeBoundaryStatus: incomplete ? "partial" : "targeted",
        adobeBoundary
      }
    };
  } catch (error) {
    const reason = error instanceof Error
      ? error.name + ": " + error.message
      : "Unknown pinned portfolio tree inspection error";
    return notScanned("error", reason);
  }
}


async function readAllMatchingRefs(apiPath, repositoryName) {
  const refs = [];
  const visited = new Set();
  let nextPath = apiPath;

  while (nextPath) {
    if (visited.has(nextPath)) {
      throw new Error("GitHub returned a repeated pagination link while reading refs.");
    }
    if (visited.size >= 50) {
      throw new Error("GitHub ref pagination exceeded the 50-page safety limit.");
    }
    visited.add(nextPath);

    const response = await request(nextPath, repositoryName);
    const status = await classifyResponse(response);
    if (status !== "ok") {
      return { status, httpStatus: response.status };
    }

    const page = await response.json();
    if (!Array.isArray(page)) {
      return {
        status: "error",
        httpStatus: response.status,
        reason: "GitHub returned a non-array ref page."
      };
    }
    refs.push(...page);
    nextPath = nextGitHubApiPage(response.headers?.get?.("link"));
  }

  return { status: "ok", refs };
}

async function inspectArchiveRefCoverage() {
  const sourceRepositories = REPOSITORIES.filter(
    repository => repository.name !== "Brightdesk-Archives"
  );
  if (!tokenConfigured) {
    return {
      status: "not_performed",
      repositoryCount: sourceRepositories.length,
      checkedRepositoryCount: 0,
      verifiedRepositoryCount: 0,
      repositories: [],
      reason: "The dedicated cross-repository read credential is not configured; live source and Archive refs were not inspected."
    };
  }

  const repositories = [];
  for (const repository of sourceRepositories) {
    if (githubRateLimitDetected) {
      repositories.push({
        name: repository.name,
        status: "not_checked",
        reason: "Skipped after GitHub API rate-limit or abuse protection was detected."
      });
      continue;
    }

    const sourcePath = "/repos/" + encodeURIComponent(owner) + "/" +
      encodeURIComponent(repository.name) + "/git/matching-refs/";
    const archivePath = "/repos/" + encodeURIComponent(owner) +
      "/Brightdesk-Archives/git/matching-refs/archive/" +
      encodeURIComponent(repository.name);

    try {
      const refResults = await Promise.all([
        readAllMatchingRefs(sourcePath + "heads", repository.name),
        readAllMatchingRefs(sourcePath + "tags", repository.name),
        readAllMatchingRefs(archivePath, "Brightdesk-Archives")
      ]);
      const failedIndex = refResults.findIndex(result => result.status !== "ok");
      if (failedIndex !== -1) {
        const names = ["source branch refs", "source tag refs", "Archive stable/snapshot refs"];
        const failed = refResults[failedIndex];
        repositories.push({
          name: repository.name,
          status: failed.status,
          reason: failed.reason ||
            "Could not read " + names[failedIndex] +
            " (GitHub HTTP " + failed.httpStatus + ")."
        });
        continue;
      }

      const [heads, tags, archiveRefs] = refResults.map(result => result.refs);

      const summary = summarizeArchiveRefCoverage(
        repository.name,
        [...heads, ...tags],
        archiveRefs
      );
      repositories.push({ name: repository.name, ...summary });
    } catch (error) {
      repositories.push({
        name: repository.name,
        status: "error",
        reason: error instanceof Error ? error.name + ": " + error.message : "Unknown live-ref inspection error"
      });
    }
  }

  const checkedRepositoryCount = repositories.filter(repository =>
    repository.status === "all_current_refs_match" || repository.status === "incomplete"
  ).length;
  const verifiedRepositoryCount = repositories.filter(repository =>
    repository.status === "all_current_refs_match"
  ).length;
  const complete = checkedRepositoryCount === sourceRepositories.length &&
    verifiedRepositoryCount === sourceRepositories.length;

  return {
    status: complete ? "complete" : "incomplete",
    repositoryCount: sourceRepositories.length,
    checkedRepositoryCount,
    verifiedRepositoryCount,
    repositories,
    reason: complete
      ? "All current branch and tag refs for the 28 working repositories have matching stable Archive ref names and object SHAs. This is live ref-parity evidence only, not independent Git-object, checksum, bundle, asset-readback or restore verification."
      : "One or more source or Archive ref lists could not be read, or one or more current branch/tag refs are missing or point to a different object SHA."
  };
}

async function inspectRootReadme(apiPath, repositoryName, auditSnapshot, rootEntries) {
  if (!rootEntries.includes("README.md")) {
    return {
      status: "missing",
      reason: "The pinned repository root does not contain README.md."
    };
  }

  const response = await request(
    apiPath + "/contents/README.md?ref=" + encodeURIComponent(auditSnapshot.commitSha),
    repositoryName
  );
  const responseStatus = await classifyResponse(response);
  if (responseStatus !== "ok") {
    return {
      status: responseStatus,
      reason: "Pinned root README lookup returned HTTP " + response.status
    };
  }

  const payload = await response.json();
  if (!payload || payload.type !== "file" || payload.path !== "README.md" ||
      payload.encoding !== "base64" || typeof payload.content !== "string" ||
      typeof payload.sha !== "string" || !/^[a-f0-9]{40}$/i.test(payload.sha)) {
    return {
      status: "error",
      reason: "GitHub returned an unexpected root README contents response."
    };
  }

  try {
    const content = Buffer.from(payload.content, "base64").toString("utf8");
    return summarizeReadmeEvidence({
      path: payload.path,
      sha: payload.sha,
      content
    });
  } catch {
    return {
      status: "error",
      reason: "The pinned root README could not be summarized safely."
    };
  }
}

function applyReadmeEvidenceStatus(result, readmeEvidence) {
  if (readmeEvidence?.status === "captured") return result;
  const detail = "Root README evidence " + (readmeEvidence?.status ?? "not-captured") +
    ": " + (readmeEvidence?.reason ?? "No pinned README content was retrieved.");
  return {
    ...result,
    status: result.status === "ok" ? "partial" : result.status,
    readmeEvidence,
    reason: [result.reason, detail].filter(Boolean).join("; ")
  };
}

async function inspectRepository(repo) {
  const apiPath = "/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo.name);
  let readmeEvidence = null;

  try {
    const metadataResponse = await request(apiPath, repo.name);
    const metadataStatus = await classifyResponse(metadataResponse);

    if (metadataStatus !== "ok") {
      const requestFailureEvidence = summarizeGitHubRequestFailure(
        metadataResponse,
        metadataStatus,
        "repository-metadata"
      );
      return {
        name: repo.name,
        status: metadataStatus,
        requestFailureEvidence,
        pullRequestInventory: {
          status: metadataStatus,
          reason: "Repository metadata was not accessible, so pull requests could not be listed (HTTP " +
            metadataResponse.status + ")"
        },
        reason: metadataStatus === "rate-limited"
          ? "GitHub API rate-limit or abuse protection blocked the request (HTTP " + metadataResponse.status + ")"
          : "Repository metadata API returned HTTP " + metadataResponse.status
      };
    }

    const metadata = await metadataResponse.json();
    if (!metadata || typeof metadata.default_branch !== "string") {
      return {
        name: repo.name,
        status: "error",
        reason: "GitHub returned repository metadata without a default branch"
      };
    }

    const pullRequestInventory = await inspectPullRequestInventory(apiPath, repo.name);

    const commitResponse = await request(
      apiPath + "/commits/" + encodeURIComponent(metadata.default_branch),
      repo.name
    );

    if (!commitResponse.ok) {
      const classification = await classifyResponse(commitResponse);
      return {
        name: repo.name,
        status: classification === "rate-limited" ? "rate-limited" : "partial",
        visibility: metadata.private ? "private" : "public",
        visibilityPrivate: Boolean(metadata.private),
        defaultBranch: metadata.default_branch,
        pullRequestInventory,
        reason: classification === "rate-limited"
          ? "GitHub API rate-limit or abuse protection blocked commit lookup (HTTP " + commitResponse.status + ")"
          : "Repository metadata was readable, but the default branch could not be pinned to a commit (HTTP " +
            commitResponse.status + ")"
      };
    }

    let auditSnapshot;
    try {
      auditSnapshot = resolveAuditSnapshot(metadata.default_branch, await commitResponse.json());
    } catch (error) {
      return {
        name: repo.name,
        status: "error",
        pullRequestInventory,
        reason: error instanceof Error ? error.message : "GitHub returned an invalid commit snapshot"
      };
    }

    const contentsResponse = await request(
      apiPath + "/contents?ref=" + encodeURIComponent(auditSnapshot.commitSha),
      repo.name
    );

    if (!contentsResponse.ok) {
      const classification = await classifyResponse(contentsResponse);
      return {
        name: repo.name,
        status: classification === "rate-limited" ? "rate-limited" : "partial",
        visibility: metadata.private ? "private" : "public",
        visibilityPrivate: Boolean(metadata.private),
        defaultBranch: metadata.default_branch,
        pullRequestInventory,
        reason: classification === "rate-limited"
          ? "GitHub API rate-limit or abuse protection blocked root contents (HTTP " + contentsResponse.status + ")"
          : "Repository metadata was readable, but root contents returned HTTP " + contentsResponse.status
      };
    }

    const contents = await contentsResponse.json();
    if (!Array.isArray(contents)) {
      return {
        name: repo.name,
        status: "error",
        reason: "GitHub returned an unexpected root contents response"
      };
    }

    const rootEntries = contents.map((entry) => entry.name);
    readmeEvidence = await inspectRootReadme(apiPath, repo.name, auditSnapshot, rootEntries);
    const portfolioScan = shouldScanRepositoryTree(repo.name)
      ? await inspectPinnedPortfolioTree(apiPath, repo.name, auditSnapshot)
      : { summary: {} };
    const baseResult = {
      name: repo.name,
      visibility: metadata.private ? "private" : "public",
      visibilityPrivate: Boolean(metadata.private),
      defaultBranch: metadata.default_branch,
      commitSha: auditSnapshot.commitSha,
      archived: Boolean(metadata.archived),
      updatedAt: metadata.updated_at ?? null,
      rootEntries,
      pullRequestInventory,
      readmeEvidence,
      ...portfolioScan.summary
    };

    if (contents.length >= 1000) {
      return applyReadmeEvidenceStatus({
        ...baseResult,
        status: "partial",
        manifestStatus: "incomplete",
        reason: "Root directory listing reached GitHub's 1,000-entry Contents API limit; completeness cannot be confirmed"
      }, readmeEvidence);
    }

    if (repo.name === "Brightdesk-Archives") {
      const manifestResponse = await request(
        apiPath + "/contents/ARCHIVE-MANIFEST.json?ref=" + encodeURIComponent(auditSnapshot.commitSha),
        repo.name
      );
      const statusResponse = await request(
        apiPath + "/contents/BACKUP-STATUS.md?ref=" + encodeURIComponent(auditSnapshot.commitSha),
        repo.name
      );

      const archiveReadiness = await classifyArchiveReadinessResponses(
        manifestResponse,
        statusResponse,
        classifyResponse
      );
      if (archiveReadiness.status !== "ok") {
        const failedResponse = !manifestResponse.ok ? manifestResponse : statusResponse;
        return {
          ...baseResult,
          status: archiveReadiness.status,
          manifestStatus: archiveReadiness.status === "rate-limited" ? "rate-limited" : "incomplete",
          testInventoryStatus: "manual-review-required",
          reason: archiveReadiness.status === "rate-limited"
            ? "GitHub API rate-limit or abuse protection blocked the Archive manifest or backup status document (HTTP " + failedResponse.status + ")"
            : "Archive metadata is readable, but its manifest or backup status document could not be read (HTTP " +
              failedResponse.status + ")"
        };
      }

      const [manifestPayload, statusPayload] = await Promise.all([
        manifestResponse.json(),
        statusResponse.json()
      ]);
      if (manifestPayload?.encoding !== "base64" ||
          typeof manifestPayload.content !== "string" ||
          statusPayload?.encoding !== "base64" ||
          typeof statusPayload.content !== "string") {
        return {
          ...baseResult,
          status: "partial",
          manifestStatus: "error",
          testInventoryStatus: "manual-review-required",
          reason: "Archive manifest or backup status returned an unexpected GitHub contents response"
        };
      }

      const archiveSummary = summarizeArchiveState(
        Buffer.from(manifestPayload.content, "base64").toString("utf8"),
        Buffer.from(statusPayload.content, "base64").toString("utf8")
      );
      const liveRefCoverage = await inspectArchiveRefCoverage();
      return applyReadmeEvidenceStatus({
        ...baseResult,
        status: classifyArchiveAuditStatus(archiveSummary, liveRefCoverage),
        ...summarizeNonNodeRepository(rootEntries),
        archiveSummary: {
          ...archiveSummary,
          liveRefCoverage
        }
      }, readmeEvidence);
    }

    if (!rootEntries.includes("package.json")) {
      return applyReadmeEvidenceStatus({
        ...baseResult,
        status: "ok",
        ...summarizeNonNodeRepository(rootEntries)
      }, readmeEvidence);
    }

    const manifestResponse = await request(
      apiPath + "/contents/package.json?ref=" + encodeURIComponent(auditSnapshot.commitSha),
      repo.name
    );

    if (!manifestResponse.ok) {
      return applyReadmeEvidenceStatus({
        ...baseResult,
        status: "partial",
        manifestStatus: await classifyResponse(manifestResponse),
        reason: "Repository metadata and root listing were readable, but package.json returned HTTP " +
          manifestResponse.status
      }, readmeEvidence);
    }

    const manifestPayload = await manifestResponse.json();
    if (!manifestPayload || manifestPayload.encoding !== "base64" || typeof manifestPayload.content !== "string") {
      return applyReadmeEvidenceStatus({
        ...baseResult,
        status: "error",
        manifestStatus: "error",
        reason: "GitHub returned an unexpected package.json contents response"
      }, readmeEvidence);
    }

    const manifestText = Buffer.from(manifestPayload.content, "base64").toString("utf8");
    const manifest = JSON.parse(manifestText);
    const manifestSummary = summarizeManifest(manifest, rootEntries);
    baseResult.manifestSourceStats = analyzeSource(manifestText);

    if (!portfolioScan.treePayload) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "ok",
        manifestSummary,
        testInventoryStatus: "error",
        reason: portfolioScan.summary.languageInventoryReason ||
          portfolioScan.summary.adobeBoundary?.reason ||
          "Pinned recursive Git tree could not be inspected"
      };
    }

    let treeInventory;
    try {
      treeInventory = summarizeGitTreeTestFiles(portfolioScan.treePayload, {
        excludeTopLevelDirectories: repo.name === "Brightdesk-suite"
          ? APPLICATIONS.map((application) => application.repository)
          : []
      });
    } catch (error) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "ok",
        manifestSummary,
        testInventoryStatus: "error",
        reason: error instanceof Error ? error.message : "Unknown Git tree inventory error"
      };
    }

    if (treeInventory.status !== "ok") {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "ok",
        manifestSummary,
        testInventoryStatus: "partial",
        reason: treeInventory.reason
      };
    }

    const testCommand = manifest.scripts?.test;
    let testSummary;

    if (typeof testCommand === "string" &&
        testCommand.includes("&& vitest run") &&
        rootEntries.includes("vitest.config.js")) {
      const vitestResponse = await request(
        apiPath + "/contents/vitest.config.js?ref=" + encodeURIComponent(auditSnapshot.commitSha),
        repo.name
      );
      if (!vitestResponse.ok) await classifyResponse(vitestResponse);

      let vitestConfig = "";
      let vitestConfigBlobSha = "";
      if (vitestResponse.ok) {
        const vitestPayload = await vitestResponse.json();
        if (vitestPayload?.encoding === "base64" &&
            typeof vitestPayload.content === "string" &&
            typeof vitestPayload.sha === "string") {
          vitestConfig = Buffer.from(vitestPayload.content, "base64").toString("utf8");
          vitestConfigBlobSha = vitestPayload.sha;
        }
      }

      testSummary = summarizeCompositeTestCoverage(
        testCommand,
        treeInventory.testFiles,
        vitestConfig,
        vitestConfigBlobSha
      );
    } else {
      testSummary = summarizeTestCoverage(testCommand, treeInventory.testFiles);
    }

    return applyReadmeEvidenceStatus({
      ...baseResult,
      status: "ok",
      manifestStatus: "ok",
      manifestSummary,
      testInventoryStatus: "ok",
      testSummary
    }, readmeEvidence);
  } catch (error) {
    return {
      name: repo.name,
      status: "error",
      ...(readmeEvidence ? { readmeEvidence } : {}),
      reason: error instanceof Error ? error.name + ": " + error.message : "Unknown request error"
    };
  }
}

const results = [];
// Check Brightdesk-AI first with its workflow-scoped token. If the separate
// cross-repository credential is throttled later, record that fact once and
// leave the remaining inventory explicitly not-checked instead of hammering
// the GitHub API with repeated requests that cannot succeed.
const auditRepositories = [...REPOSITORIES].sort((left, right) =>
  Number(right.name === "Brightdesk-AI") - Number(left.name === "Brightdesk-AI")
);
for (const repo of auditRepositories) {
  if (githubRateLimitDetected) {
    results.push({
      name: repo.name,
      status: "not-checked",
      reason: "Skipped after GitHub API rate-limit or abuse protection was detected."
    });
    continue;
  }
  results.push(await inspectRepository(repo));
}

const safeAuditSummary = summarizeAuditRun(results);
const baseReport = buildAuditReport({
  checkedAt: new Date().toISOString(),
  results,
  tokenConfigured
});
const localRustStats = results.filter((item) => item.manifestSourceStats).map((item) => {
  const stats = item.manifestSourceStats;
  return "- " + item.name + ": " + stats.bytes + " bytes, " + stats.lines + " lines, " + stats.tokenCount + " tokens";
});
const report = baseReport + (localRustStats.length
  ? "\n## Local Rust source analysis\n\n" + localRustStats.join("\n") + "\n"
  : "");

await writeFile("brightdesk-audit-report.md", report, "utf8");
// This one-line marker contains only allowlisted aggregate status labels and counts.
// The hosted workflow may publish this marker; the private report remains local.
process.stdout.write("BRIGHTDESK_AUDIT_SUMMARY " + JSON.stringify(safeAuditSummary) + "\n");
console.log(report);

if (hasAuditFailures(results)) {
  process.exitCode = 1;
}
