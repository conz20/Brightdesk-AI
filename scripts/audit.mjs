import { writeFile } from "node:fs/promises";
import { analyzeSource } from "./rust-engine.mjs";
import { APPLICATIONS, buildAuditReport, classifyGitHubResponse, hasAuditFailures, REPOSITORIES, summarizeGitTreeTestFiles, summarizeCompositeTestCoverage, resolveAuditSnapshot, summarizeManifest, summarizeNonNodeRepository, summarizeTestCoverage, selectAuditCredential, summarizeArchiveState, summarizeArchiveRefCoverage, classifyArchiveAuditStatus, nextGitHubApiPage } from "./audit-core.mjs";

const owner = process.env.GITHUB_OWNER ?? "conz20";
const token = process.env.BRIGHTDESK_ECOSYSTEM_READ || "";
const currentRepositoryToken = process.env.GITHUB_TOKEN || "";
const tokenConfigured = Boolean(process.env.BRIGHTDESK_ECOSYSTEM_READ);
const headers = {
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
  "user-agent": "Brightdesk-AI-read-only-auditor"
};

async function request(path, repositoryName) {
  const credential = selectAuditCredential(repositoryName, {
    currentRepositoryToken,
    ecosystemToken: token
  });
  const requestHeaders = { ...headers };
  if (credential) requestHeaders.authorization = "Bearer " + credential;

  return fetch("https://api.github.com" + path, {
    headers: requestHeaders,
    signal: AbortSignal.timeout(20_000)
  });
}

let githubRateLimitDetected = false;

async function classifyResponse(response) {
  const classification = await classifyGitHubResponse(response);
  if (classification === "rate-limited") githubRateLimitDetected = true;
  return classification;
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
      ? "All current branch and tag refs for the 27 working repositories have matching stable Archive ref names and object SHAs. This is live ref-parity evidence only, not independent Git-object, checksum, bundle, asset-readback or restore verification."
      : "One or more source or Archive ref lists could not be read, or one or more current branch/tag refs are missing or point to a different object SHA."
  };
}

async function inspectRepository(repo) {
  const apiPath = "/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo.name);

  try {
    const metadataResponse = await request(apiPath, repo.name);
    const metadataStatus = await classifyResponse(metadataResponse);

    if (metadataStatus !== "ok") {
      return {
        name: repo.name,
        status: metadataStatus,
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
    const baseResult = {
      name: repo.name,
      visibility: metadata.private ? "private" : "public",
      visibilityPrivate: Boolean(metadata.private),
      defaultBranch: metadata.default_branch,
      commitSha: auditSnapshot.commitSha,
      archived: Boolean(metadata.archived),
      updatedAt: metadata.updated_at ?? null,
      rootEntries
    };

    if (contents.length >= 1000) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "incomplete",
        reason: "Root directory listing reached GitHub's 1,000-entry Contents API limit; completeness cannot be confirmed"
      };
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

      if (!manifestResponse.ok || !statusResponse.ok) {
        const failedResponse = !manifestResponse.ok ? manifestResponse : statusResponse;
        return {
          ...baseResult,
          status: "partial",
          manifestStatus: "incomplete",
          testInventoryStatus: "manual-review-required",
          reason: "Archive metadata is readable, but its manifest or backup status document could not be read (HTTP " +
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
      return {
        ...baseResult,
        status: classifyArchiveAuditStatus(archiveSummary, liveRefCoverage),
        ...summarizeNonNodeRepository(rootEntries),
        archiveSummary: {
          ...archiveSummary,
          liveRefCoverage
        }
      };
    }

    if (!rootEntries.includes("package.json")) {
      return {
        ...baseResult,
        status: "ok",
        ...summarizeNonNodeRepository(rootEntries)
      };
    }

    const manifestResponse = await request(
      apiPath + "/contents/package.json?ref=" + encodeURIComponent(auditSnapshot.commitSha),
      repo.name
    );

    if (!manifestResponse.ok) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: await classifyResponse(manifestResponse),
        reason: "Repository metadata and root listing were readable, but package.json returned HTTP " +
          manifestResponse.status
      };
    }

    const manifestPayload = await manifestResponse.json();
    if (!manifestPayload || manifestPayload.encoding !== "base64" || typeof manifestPayload.content !== "string") {
      return {
        ...baseResult,
        status: "error",
        manifestStatus: "error",
        reason: "GitHub returned an unexpected package.json contents response"
      };
    }

    const manifestText = Buffer.from(manifestPayload.content, "base64").toString("utf8");
    const manifest = JSON.parse(manifestText);
    const manifestSummary = summarizeManifest(manifest, rootEntries);
    baseResult.manifestSourceStats = analyzeSource(manifestText);

    const treeResponse = await request(
      apiPath + "/git/trees/" + encodeURIComponent(auditSnapshot.treeSha) + "?recursive=1",
      repo.name
    );

    if (!treeResponse.ok) {
      const classification = await classifyResponse(treeResponse);
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "ok",
        manifestSummary,
        testInventoryStatus: classification,
        reason: "Repository metadata, root listing and package manifest were readable, but recursive Git tree returned HTTP " +
          treeResponse.status
      };
    }

    let treeInventory;
    try {
      treeInventory = summarizeGitTreeTestFiles(await treeResponse.json(), {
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

    return {
      ...baseResult,
      status: "ok",
      manifestStatus: "ok",
      manifestSummary,
      testInventoryStatus: "ok",
      testSummary
    };
  } catch (error) {
    return {
      name: repo.name,
      status: "error",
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
console.log(report);

if (hasAuditFailures(results)) {
  process.exitCode = 1;
}
