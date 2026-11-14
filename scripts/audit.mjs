import { writeFile } from "node:fs/promises";
import { analyzeSource } from "./rust-engine.mjs";
import { buildAuditReport, classifyAdobeBoundaryEvidence, classifyGitHubResponse, classifyHttpResult, discoverTestFiles, REPOSITORIES, summarizeLanguageInventory, summarizeRepositoryScaffold, summarizeManifest, summarizeTestCoverage } from "./audit-core.mjs";

const owner = process.env.GITHUB_OWNER ?? "conz20";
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


const ADOBE_AUDIT_FILE_LIMIT = 400;
const DEPENDENCY_MANIFEST_NAMES = new Set([
  "package.json", "package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml",
  "yarn.lock", "cargo.toml", "cargo.lock", "gemfile", "gemfile.lock",
  "requirements.txt", "pyproject.toml", "poetry.lock", "go.mod", "go.sum",
  "composer.json", "composer.lock", "pom.xml", "build.gradle", "build.gradle.kts",
  "gradle.lockfile", "bun.lock"
]);

function adobeAuditPriority(path) {
  const name = path.split("/").at(-1).toLowerCase();
  if (DEPENDENCY_MANIFEST_NAMES.has(name)) return 0;
  if (/(?:^|\/)(?:installer|installers|packaging|build)(?:\/|$)/i.test(path) ||
      /(?:electron-builder.*\.(?:js|cjs|mjs|json|ya?ml)|\.(?:nsi|wxs|iss|appxmanifest|plist))$/i.test(path)) return 1;
  if ((/^(?:readme(?:\.md)?|docs?\/)/i.test(path) &&
       /(?:readme|visual|brand|design|architecture|policy|standard|integration|reference)/i.test(path)) ||
      /^apps\/wiki\/.*\.(?:html|md|mdx)$/i.test(path)) return 3;
  const isSourceCode = /\.(?:[cm]?js|jsx|tsx?|rs|py|go|java|kt|swift|m|mm|c|h|cc|cpp|cxx|cs|rb|php|dart|sh|bash|zsh|ps1)$/i.test(path);
  const isRuntimePath =
    /(?:^|\/)(?:scripts|installer|installers|build|native|rust|src\/(?:main|platform|services|integration))(?:\/|$)/i.test(path) ||
    /(?:^|\/)(?:main|preload|native-engine|protocol|launcher|bootstrap)\.(?:[cm]?js|jsx|tsx?|rs)$/i.test(path) ||
    /(?:launch|external|process|shell|protocol|integration|bootstrap|open|handler|update)/i.test(path);
  if (isSourceCode && isRuntimePath) return 2;
  return null;
}

async function inspectPortfolioTree(apiPath, defaultBranch) {
  try {
    const commitResponse = await request(
      apiPath + "/commits/" + encodeURIComponent(defaultBranch)
    );
    if (!commitResponse.ok) {
      const status = await classifyGitHubResponse(commitResponse);
      return {
        languageInventoryStatus: status,
        languageInventoryReason: "Default-branch commit lookup returned HTTP " + commitResponse.status,
        adobeBoundaryStatus: status,
        adobeBoundary: {
          filesScanned: 0, findings: [], overall: "not-scanned",
          compliance: "not-certified", scope: "not scanned"
        }
      };
    }

    const commit = await commitResponse.json();
    const treeSha = commit?.commit?.tree?.sha;
    if (typeof treeSha !== "string" || !treeSha) {
      throw new Error("Default-branch commit did not include a Git tree SHA");
    }

    const treeResponse = await request(
      apiPath + "/git/trees/" + encodeURIComponent(treeSha) + "?recursive=1"
    );
    if (!treeResponse.ok) {
      const status = await classifyGitHubResponse(treeResponse);
      return {
        languageInventoryStatus: status,
        languageInventoryReason: "Recursive Git tree lookup returned HTTP " + treeResponse.status,
        adobeBoundaryStatus: status,
        adobeBoundary: {
          filesScanned: 0, findings: [], overall: "not-scanned",
          compliance: "not-certified", scope: "not scanned"
        }
      };
    }

    const tree = await treeResponse.json();
    if (!tree || !Array.isArray(tree.tree)) {
      throw new Error("GitHub returned an unexpected recursive tree response");
    }

    const trackedEntries = tree.tree.filter((entry) =>
      (entry?.type === "blob" || entry?.type === "commit") && typeof entry.path === "string"
    );
    const blobs = trackedEntries.filter((entry) => entry.type === "blob");
    const filePaths = blobs.map((entry) => entry.path);
    const repositoryContentSummary = summarizeRepositoryScaffold(
      trackedEntries.map((entry) => entry.path),
      { complete: !tree.truncated }
    );
    const languageSummary = summarizeLanguageInventory(filePaths);
    const candidates = blobs
      .map((entry) => ({ ...entry, auditPriority: adobeAuditPriority(entry.path) }))
      .filter((entry) => entry.auditPriority !== null)
      .sort((a, b) => a.auditPriority - b.auditPriority || a.path.localeCompare(b.path));
    const selected = candidates.slice(0, ADOBE_AUDIT_FILE_LIMIT);
    const evidenceFiles = [];
    let incomplete = Boolean(tree.truncated) || candidates.length > selected.length;
    let failureReason = tree.truncated
      ? "GitHub truncated the recursive tree response"
      : candidates.length > selected.length
        ? "The targeted Adobe evidence-file limit was reached"
        : null;

    for (const entry of selected) {
      if (!Number.isInteger(entry.size) || entry.size > 1_000_000 ||
          typeof entry.sha !== "string") {
        incomplete = true;
        failureReason ??= "One or more candidate files were too large or lacked a Git blob SHA";
        continue;
      }

      const blobResponse = await request(apiPath + "/git/blobs/" + encodeURIComponent(entry.sha));
      if (!blobResponse.ok) {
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

      const decoded = Buffer.from(blob.content, "base64").toString("utf8");
      evidenceFiles.push({ path: entry.path, content: decoded });
    }

    const adobeBoundary = classifyAdobeBoundaryEvidence(evidenceFiles);
    adobeBoundary.scope =
      "targeted dependency manifests/locks, installer/build configuration, selected launcher/runtime source paths and selected design references";
    adobeBoundary.candidateFiles = candidates.length;
    adobeBoundary.omittedFiles = Math.max(0, candidates.length - evidenceFiles.length);
    adobeBoundary.reason = failureReason;
    return {
      repositoryContentSummary,
      languageInventoryStatus: tree.truncated ? "partial" : "ok",
      languageSummary,
      languageInventoryReason: tree.truncated
        ? "GitHub truncated the recursive tree response; language counts cover only returned paths"
        : null,
      adobeBoundaryStatus: incomplete ? "partial" : "targeted",
      adobeBoundary
    };
  } catch (error) {
    const reason = error instanceof Error ? error.name + ": " + error.message : "Unknown portfolio tree error";
    return {
      languageInventoryStatus: "error",
      languageInventoryReason: reason,
      adobeBoundaryStatus: "error",
      adobeBoundary: {
        filesScanned: 0, findings: [], overall: "not-scanned",
        compliance: "not-certified", scope: "not scanned", reason
      }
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

    const portfolioTree = await inspectPortfolioTree(apiPath, metadata.default_branch);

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
        ...portfolioTree,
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
      ...portfolioTree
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
        status: portfolioTree.languageInventoryStatus === "ok" && portfolioTree.adobeBoundaryStatus === "targeted"
          ? "ok"
          : "partial",
        manifestStatus: "not-applicable",
        testInventoryStatus: "not-applicable",
        reason: "Repository metadata and root listing were verified. No root package.json is present; this repository may use another language/toolchain or contain documentation only."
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
      status: portfolioTree.languageInventoryStatus === "ok" && portfolioTree.adobeBoundaryStatus === "targeted"
        ? "ok"
        : "partial",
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
