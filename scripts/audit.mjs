import { writeFile } from "node:fs/promises";
import { analyzeSource } from "./rust-engine.mjs";
import { buildAuditReport, classifyGitHubResponse, classifyHttpResult, discoverTestFiles, REPOSITORIES, summarizeLanguageInventory, summarizeManifest, summarizeTestCoverage } from "./audit-core.mjs";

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

async function inspectLanguageInventory(apiPath, defaultBranch) {
  try {
    const commitResponse = await request(
      apiPath + "/commits/" + encodeURIComponent(defaultBranch)
    );
    if (!commitResponse.ok) {
      return {
        status: await classifyGitHubResponse(commitResponse),
        reason: "Default-branch commit lookup returned HTTP " + commitResponse.status
      };
    }

    const commit = await commitResponse.json();
    const treeSha = commit?.commit?.tree?.sha;
    if (typeof treeSha !== "string" || !treeSha) {
      return { status: "error", reason: "Default-branch commit did not include a Git tree SHA" };
    }

    const treeResponse = await request(
      apiPath + "/git/trees/" + encodeURIComponent(treeSha) + "?recursive=1"
    );
    if (!treeResponse.ok) {
      return {
        status: await classifyGitHubResponse(treeResponse),
        reason: "Recursive Git tree lookup returned HTTP " + treeResponse.status
      };
    }

    const tree = await treeResponse.json();
    if (!tree || !Array.isArray(tree.tree)) {
      return { status: "error", reason: "GitHub returned an unexpected recursive tree response" };
    }

    const filePaths = tree.tree
      .filter((entry) => entry?.type === "blob" && typeof entry.path === "string")
      .map((entry) => entry.path);
    return {
      status: tree.truncated ? "partial" : "ok",
      summary: summarizeLanguageInventory(filePaths),
      reason: tree.truncated
        ? "GitHub truncated the recursive tree response; language counts cover only the returned paths"
        : null
    };
  } catch (error) {
    return {
      status: "error",
      reason: error instanceof Error ? error.name + ": " + error.message : "Unknown language inventory error"
    };
  }
}

async function inspectRepository(repo) {
  const apiPath = "/repos/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo.name);

  try {
    const metadataResponse = await request(apiPath);
    const metadataStatus = await classifyGitHubResponse(metadataResponse);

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

    const languageInventory = await inspectLanguageInventory(apiPath, metadata.default_branch);
    const languageFields = {
      languageInventoryStatus: languageInventory.status,
      languageSummary: languageInventory.summary,
      languageInventoryReason: languageInventory.reason ?? null
    };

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
        ...languageFields,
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

    const rootEntries = contents.map((entry) => entry.name);
    const baseResult = {
      name: repo.name,
      visibility: metadata.private ? "private" : "public",
      visibilityPrivate: Boolean(metadata.private),
      defaultBranch: metadata.default_branch,
      archived: Boolean(metadata.archived),
      updatedAt: metadata.updated_at ?? null,
      rootEntries,
      ...languageFields
    };

    if (contents.length >= 1000) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "incomplete",
        reason: "Root directory listing reached GitHub's 1,000-entry Contents API limit; completeness cannot be confirmed"
      };
    }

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
        manifestStatus: await classifyGitHubResponse(manifestResponse),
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

    let testFiles;
    try {
      testFiles = await discoverTestFiles(".", async (directoryPath) => {
        const encodedPath = directoryPath
          ? "/" + directoryPath.split("/").map(encodeURIComponent).join("/")
          : "";
        const response = await request(
          apiPath + "/contents" + encodedPath + "?ref=" + encodeURIComponent(metadata.default_branch)
        );

        if (!response.ok) {
          const error = new Error(
            (directoryPath || "root") + " directory returned HTTP " + response.status
          );
          error.httpStatus = response.status;
          error.httpClassification = await classifyGitHubResponse(response);
          throw error;
        }

        const entries = await response.json();
        if (!Array.isArray(entries)) {
          throw new Error(
            "GitHub returned an unexpected " + (directoryPath || "root") + " directory response"
          );
        }
        return entries;
      }, { initialEntries: contents });
    } catch (error) {
      return {
        ...baseResult,
        status: "partial",
        manifestStatus: "ok",
        manifestSummary,
        testInventoryStatus: Number.isInteger(error?.httpStatus)
          ? (error.httpClassification ?? classifyHttpResult(error.httpStatus))
          : error?.code === "TEST_INVENTORY_LIMIT"
            ? "partial"
            : "error",
        reason: error instanceof Error ? error.message : "Unknown test inventory error"
      };
    }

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
