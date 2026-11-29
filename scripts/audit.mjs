import { writeFile } from "node:fs/promises";
import { analyzeSource } from "./rust-engine.mjs";
import { APPLICATIONS, buildAuditReport, classifyGitHubResponse, hasAuditFailures, REPOSITORIES, summarizeGitTreeTestFiles, summarizeCompositeTestCoverage, resolveAuditSnapshot, summarizeManifest, summarizeNonNodeRepository, summarizeTestCoverage, selectAuditCredential, summarizeArchiveState } from "./audit-core.mjs";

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
      return {
        ...baseResult,
        status: archiveSummary.status === "ok" ? "ok" : "partial",
        ...summarizeNonNodeRepository(rootEntries),
        archiveSummary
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
