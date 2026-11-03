import { writeFile } from "node:fs/promises";
import { analyzeSource } from "./rust-engine.mjs";
import { buildAuditReport, classifyHttpResult, REPOSITORIES, summarizeManifest, summarizeTestCoverage } from "./audit-core.mjs";

const owner = process.env.GITHUB_OWNER ?? "connormolloy12";
const token = process.env.BRIGHTDESK_ECOSYSTEM_READ || process.env.GITHUB_TOKEN || "";
const tokenConfigured = Boolean(process.env.BRIGHTDESK_ECOSYSTEM_READ);
const headers = {
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
  "user-agent": "Brightdesk-AI-read-only-auditor"
};

if (token) headers.authorization = "Bearer " + token;

async function request(path) {
  return fetch("https://api.github.com" + path, {
    headers,
    signal: AbortSignal.timeout(20_000)
  });
}

async function inspectRepository(repo) {
  const apiPath = "/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo.name);

  try {
    const metadataResponse = await request(apiPath);
    const metadataStatus = classifyHttpResult(metadataResponse.status);

    if (metadataStatus !== "ok") {
      return {
        name: repo.name,
        status: metadataStatus,
        reason: "Repository metadata API returned HTTP " + metadataResponse.status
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

    const contentsResponse = await request(
      apiPath + "/contents?ref=" + encodeURIComponent(metadata.default_branch)
    );

    if (!contentsResponse.ok) {
      return {
        name: repo.name,
        status: "partial",
        visibility: metadata.private ? "private" : "public",
        visibilityPrivate: Boolean(metadata.private),
        defaultBranch: metadata.default_branch,
        reason: "Repository metadata was readable, but root contents returned HTTP " +
          contentsResponse.status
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

    const rootEntries = contents.slice(0, 40).map((entry) => entry.name);
    const baseResult = {
      name: repo.name,
      visibility: metadata.private ? "private" : "public",
      visibilityPrivate: Boolean(metadata.private),
      defaultBranch: metadata.default_branch,
      archived: Boolean(metadata.archived),
      updatedAt: metadata.updated_at ?? null,
      rootEntries
    };

    if (!rootEntries.includes("package.json")) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "missing",
        reason: "Repository metadata and root listing were readable, but package.json is missing"
      };
    }

    const manifestResponse = await request(
      apiPath + "/contents/package.json?ref=" + encodeURIComponent(metadata.default_branch)
    );

    if (!manifestResponse.ok) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: classifyHttpResult(manifestResponse.status),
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

    const testDirectory = rootEntries.includes("tests")
      ? "tests"
      : rootEntries.includes("test")
        ? "test"
        : null;

    if (!testDirectory) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "ok",
        manifestSummary,
        testInventoryStatus: "missing",
        reason: "Package manifest was readable, but no tests or test directory was found"
      };
    }

    const testsResponse = await request(
      apiPath + "/contents/" + testDirectory + "?ref=" + encodeURIComponent(metadata.default_branch)
    );

    if (!testsResponse.ok) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "ok",
        manifestSummary,
        testInventoryStatus: classifyHttpResult(testsResponse.status),
        reason: testDirectory + " directory returned HTTP " + testsResponse.status
      };
    }

    const testEntries = await testsResponse.json();
    if (!Array.isArray(testEntries)) {
      return {
        ...baseResult,
        status: "error",
        manifestStatus: "ok",
        manifestSummary,
        testInventoryStatus: "error",
        reason: "GitHub returned an unexpected " + testDirectory + " directory response"
      };
    }

    const testFiles = testEntries
      .filter((entry) => entry && entry.type === "file" && typeof entry.name === "string")
      .map((entry) => entry.name);

    return {
      ...baseResult,
      status: "ok",
      manifestStatus: "ok",
      manifestSummary,
      testInventoryStatus: "ok",
      testSummary: summarizeTestCoverage(manifest.scripts?.test, testFiles)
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
for (const repo of REPOSITORIES) results.push(await inspectRepository(repo));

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

if (results.some((item) => item.status === "error" || item.status === "partial")) {
  process.exitCode = 1;
}
