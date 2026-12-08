export const APPLICATIONS = Object.freeze([
  { name: "Pages", repository: "Brightdesk-Pages" },
  { name: "Sheets", repository: "Brightdesk-Sheets" },
  { name: "Decks", repository: "Brightdesk-Decks" },
  { name: "Notes", repository: "Brightdesk-Notes" },
  { name: "Database", repository: "Brightdesk-Database" },
  { name: "Forms", repository: "Brightdesk-Forms" },
  { name: "Lists", repository: "Brightdesk-Lists" },
  { name: "Planner", repository: "Brightdesk-Planner" },
  { name: "To Do", repository: "Brightdesk-To-Do" },
  { name: "Workspace", repository: "Brightdesk-Workspace" }
]);

const PUBLIC_REPOSITORIES = new Set([
  "Brightdesk-suite", "Brightdesk-Pages", "Brightdesk-Sheets", "Brightdesk-Decks",
  "Brightdesk-Database", "Brightdesk-Forms", "Brightdesk-Planner", "Brightdesk-To-Do",
  "Brightdesk-Workspace", "Brightdesk-Design-System", "Brightdesk-Extensions",
  "Brightdesk-Wiki", "Brightdesk-Assets"
]);

export const REPOSITORIES = Object.freeze([
  { name: "Brightdesk-suite", purpose: "shared-suite", private: !PUBLIC_REPOSITORIES.has("Brightdesk-suite") },
  { name: "Brightdesk-AI", purpose: "ai-control-plane", private: !PUBLIC_REPOSITORIES.has("Brightdesk-AI") },
  ...APPLICATIONS.map((application) => ({
    name: application.repository,
    purpose: "application",
    private: !PUBLIC_REPOSITORIES.has(application.repository)
  })),
  { name: "Brightdesk-Design-System", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Design-System") },
  { name: "Brightdesk-Fonts", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Fonts") },
  { name: "Brightdesk-Localization", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Localization") },
  { name: "Brightdesk-Engine", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Engine") },
  { name: "Brightdesk-Common-Libs", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Common-Libs") },
  { name: "Brightdesk-Common-Actions", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Common-Actions") },
  { name: "Brightdesk-Developer-Tools", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Developer-Tools") },
  { name: "Brightdesk-Extensions", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Extensions") },
  { name: "Brightdesk-Wiki", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Wiki") },
  { name: "Brightdesk-Release-Tools", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Release-Tools") },
  { name: "Brightdesk-Resource-Delivery", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Resource-Delivery") },
  { name: "Brightdesk-Services", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Services") },
  { name: "Brightdesk-Type-Preview", purpose: "supporting", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Type-Preview") },
  { name: "Brightdesk-Assets", purpose: "supporting", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Assets") },
  { name: "Brightdesk-Printing", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Printing") },
  { name: "Brightdesk-Voice", purpose: "shared-infrastructure", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Voice") },
  { name: "Brightdesk-Archives", purpose: "archive", private: !PUBLIC_REPOSITORIES.has("Brightdesk-Archives") }
]);

export const PLANNED_REPOSITORIES = Object.freeze([]);

export const NOT_CREATED = Object.freeze([]);

const SOURCE_LANGUAGE_DEFINITIONS = Object.freeze([
  { name: "JavaScript", extensions: [".js", ".mjs", ".cjs", ".jsx"] },
  { name: "TypeScript", extensions: [".ts", ".mts", ".cts", ".tsx"] },
  { name: "Rust", extensions: [".rs"] },
  { name: "Python", extensions: [".py", ".pyi"] },
  { name: "Go", extensions: [".go"] },
  { name: "Java", extensions: [".java"] },
  { name: "Kotlin", extensions: [".kt", ".kts"] },
  { name: "Swift", extensions: [".swift"] },
  { name: "Objective-C", extensions: [".m", ".mm"] },
  { name: "C", extensions: [".c", ".h"] },
  { name: "C++", extensions: [".cc", ".cpp", ".cxx", ".hh", ".hpp", ".hxx"] },
  { name: "C#", extensions: [".cs"] },
  { name: "F#", extensions: [".fs", ".fsi", ".fsx"] },
  { name: "Ruby", extensions: [".rb"] },
  { name: "PHP", extensions: [".php"] },
  { name: "Dart", extensions: [".dart"] },
  { name: "Lua", extensions: [".lua"] },
  { name: "R", extensions: [".r"] },
  { name: "Scala", extensions: [".scala", ".sc"] },
  { name: "Perl", extensions: [".pl", ".pm"] },
  { name: "Elixir", extensions: [".ex", ".exs"] },
  { name: "Erlang", extensions: [".erl", ".hrl"] },
  { name: "Haskell", extensions: [".hs", ".lhs"] },
  { name: "Julia", extensions: [".jl"] },
  { name: "Groovy", extensions: [".groovy", ".gradle"] },
  { name: "SQL", extensions: [".sql"] },
  { name: "HTML", extensions: [".html", ".htm", ".xhtml"] },
  { name: "CSS", extensions: [".css", ".scss", ".sass", ".less"] },
  { name: "Shell", extensions: [".sh", ".bash", ".zsh"] },
  { name: "PowerShell", extensions: [".ps1", ".psm1", ".psd1"] }
]);

const SUPPORT_FORMAT_DEFINITIONS = Object.freeze([
  { name: "Markdown", extensions: [".md", ".mdx"] },
  { name: "JSON", extensions: [".json", ".jsonc", ".json5"] },
  { name: "YAML", extensions: [".yml", ".yaml"] },
  { name: "TOML", extensions: [".toml"] },
  { name: "XML", extensions: [".xml"] },
  { name: "SVG", extensions: [".svg"] },
  { name: "INI", extensions: [".ini"] },
  { name: "Text", extensions: [".txt"] }
]);

const GENERATED_DIRECTORY_NAMES = new Set([
  ".git", "node_modules", "coverage", "target", "dist", "release"
]);

export function summarizeRepositoryScaffold(paths, { complete = true } = {}) {
  if (!Array.isArray(paths)) {
    throw new TypeError("Repository paths must be an array");
  }
  if (typeof complete !== "boolean") {
    throw new TypeError("Repository tree complete flag must be a boolean");
  }

  const normalizedPaths = paths.map((rawPath) => {
    if (typeof rawPath !== "string" || !rawPath.trim()) {
      throw new TypeError("Every repository path must be a non-empty string");
    }
    return rawPath.replace(/^\.\/+/, "");
  });

  const rootEntries = new Set(normalizedPaths.map((path) => path.split("/")[0])).size;
  let classification = "has-content";
  if (!complete) {
    classification = "incomplete";
  } else if (normalizedPaths.length === 0) {
    classification = "empty";
  } else if (
    normalizedPaths.length === 1 &&
    rootEntries === 1 &&
    /^readme(?:\.[^/]+)?$/i.test(normalizedPaths[0])
  ) {
    classification = "readme-only";
  }

  return {
    classification,
    trackedEntries: normalizedPaths.length,
    rootEntries
  };
}

export function summarizeLanguageInventory(filePaths) {
  if (!Array.isArray(filePaths)) {
    throw new TypeError("Repository file paths must be an array");
  }

  const languageCounts = new Map(SOURCE_LANGUAGE_DEFINITIONS.map((item) => [item.name, { files: 0, samplePaths: [] }]));
  const formatCounts = new Map(SUPPORT_FORMAT_DEFINITIONS.map((item) => [item.name, { files: 0, samplePaths: [] }]));
  let filesScanned = 0;
  let otherFiles = 0;

  for (const rawPath of filePaths) {
    if (typeof rawPath !== "string" || !rawPath.trim()) {
      throw new TypeError("Every repository file path must be a non-empty string");
    }

    const normalized = rawPath.startsWith("./") ? rawPath.slice(2) : rawPath;
    const segments = normalized.split("/");
    if (segments.some((segment) => GENERATED_DIRECTORY_NAMES.has(segment.toLowerCase()))) continue;

    filesScanned += 1;
    const basename = segments.at(-1).toLowerCase();
    const dot = basename.lastIndexOf(".");
    const extension = dot > 0 ? basename.slice(dot) : "";

    const language = SOURCE_LANGUAGE_DEFINITIONS.find((item) => item.extensions.includes(extension));
    if (language) {
      const entry = languageCounts.get(language.name);
      entry.files += 1;
      if (entry.samplePaths.length < 3) entry.samplePaths.push(normalized);
      continue;
    }

    const format = SUPPORT_FORMAT_DEFINITIONS.find((item) => item.extensions.includes(extension));
    if (format) {
      const entry = formatCounts.get(format.name);
      entry.files += 1;
      if (entry.samplePaths.length < 3) entry.samplePaths.push(normalized);
      continue;
    }

    otherFiles += 1;
  }

  return {
    filesScanned,
    languages: [...languageCounts.entries()]
      .filter(([, value]) => value.files > 0)
      .map(([name, value]) => ({ name, files: value.files, samplePaths: value.samplePaths })),
    formats: [...formatCounts.entries()]
      .filter(([, value]) => value.files > 0)
      .map(([name, value]) => ({ name, files: value.files, samplePaths: value.samplePaths })),
    otherFiles
  };
}



const ADOBE_BOUNDARY_TERMS = /(?:adobe|acrobat|photoshop|illustrator|creative[\s_-]*cloud|premiere[\s_-]*pro|after[\s_-]*effects|indesign)/gi;

function matchedAdobeTerms(content) {
  return [...new Set((content.match(ADOBE_BOUNDARY_TERMS) ?? []).map((term) => term.toLowerCase()))];
}

function isDocumentationFile(path) {
  return /(?:^|\/)docs?(?:\/|$)/i.test(path) ||
    /^apps\/wiki\//i.test(path) ||
    /\.(?:md|mdx|rst|adoc|txt)$/i.test(path);
}

function isDependencyManifest(path) {
  const name = path.split("/").at(-1).toLowerCase();
  return new Set([
    "package.json", "package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml",
    "yarn.lock", "cargo.toml", "cargo.lock", "gemfile", "gemfile.lock",
    "requirements.txt", "pyproject.toml", "poetry.lock", "go.mod", "go.sum",
    "composer.json", "composer.lock", "pom.xml", "build.gradle", "build.gradle.kts",
    "gradle.lockfile", "bun.lock"
  ]).has(name);
}

function hasAdobeDependencyDeclaration(path, content) {
  const name = path.split("/").at(-1).toLowerCase();
  const brandTerm = /adobe|acrobat|photoshop|illustrator|creative.?cloud|premiere.?pro|after.?effects|indesign/i;

  if (["package.json", "package-lock.json", "npm-shrinkwrap.json"].includes(name)) {
    try {
      const manifest = JSON.parse(content);
      const dependencySectionNames = new Set([
        "dependencies", "devDependencies", "optionalDependencies", "peerDependencies", "packages"
      ]);
      const dependencySourceFields = new Set([
        "resolved", "repository", "url", "git", "source"
      ]);
      const matches = (value, parentKey = "") => {
        if (Array.isArray(value)) return value.some((entry) => matches(entry, parentKey));
        if (!value || typeof value !== "object") {
          return typeof value === "string" &&
            ((dependencySectionNames.has(parentKey) || dependencySourceFields.has(parentKey)) &&
              brandTerm.test(value));
        }
        return Object.entries(value).some(([key, entry]) =>
          brandTerm.test(key) ||
          (key === "name" && typeof entry === "string" && brandTerm.test(entry)) ||
          (typeof entry === "object" && matches(entry, key)) ||
          (typeof entry === "string" &&
            (dependencySectionNames.has(parentKey) || dependencySourceFields.has(key)) &&
            brandTerm.test(entry))
        );
      };
      const dependencySectionNamesToScan = [
        "dependencies", "devDependencies", "optionalDependencies", "peerDependencies", "packages"
      ];
      if (dependencySectionNamesToScan.some((sectionName) =>
        matches(manifest[sectionName], sectionName)
      )) return true;
    } catch {
  return /(?:@adobe\/|https?:\/\/(?:[a-z0-9-]+\.)*(?:adobe\.com|adobe\.io|adobe\.net)(?:[:/]|\b)|(?:adobe|acrobat|photoshop|illustrator|creative.?cloud|premiere.?pro|after.?effects|indesign)[-_][a-z0-9._-]+)/i.test(content);
    }
    return false;
  }

  if (["cargo.toml", "cargo.lock"].includes(name)) {
    return /^\s*name\s*=\s*["'][^"']*(?:adobe|acrobat|photoshop|illustrator)[^"']*["']/im.test(content) ||
      /^\s*(?:git|registry|source)\s*=\s*["'][^"']*(?:adobe|acrobat|photoshop|illustrator)[^"']*["']/im.test(content);
  }

  return /(?:@adobe\/|https?:\/\/(?:[a-z0-9-]+\.)*(?:adobe\.com|adobe\.io|adobe\.net)(?:[:/]|\b)|(?:adobe|acrobat|photoshop|illustrator|creative.?cloud|premiere.?pro|after.?effects|indesign)[-_][a-z0-9._-]+)/i.test(content);
}

function isInstallerFile(path) {
  return /(?:^|\/)(?:installer|installers|packaging|build)\//i.test(path) ||
    /(?:electron-builder.*\.(?:js|cjs|mjs|json|ya?ml)|\.(?:nsi|wxs|iss|appxmanifest|spec|plist|desktop))$/i.test(path);
}

function isSourceCodeFile(path) {
  return /\.(?:[cm]?js|jsx|tsx?|rs|py|go|java|kt|swift|m|mm|c|h|cc|cpp|cxx|cs|rb|php|dart|sh|bash|zsh|ps1)$/i.test(path);
}

/**
 * Classify Adobe-related text by file role. This is evidence triage, not a
 * compliance certificate: source and deployment candidates always require
 * contextual review before a pass can be claimed.
 */
export function classifyAdobeBoundaryEvidence(files) {
  if (!Array.isArray(files)) {
    throw new TypeError("Adobe boundary evidence must be an array of files");
  }

  const findings = [];
  for (const file of files) {
    if (!file || typeof file.path !== "string" || !file.path.trim() ||
        typeof file.content !== "string") {
      throw new TypeError("Every Adobe boundary file must include a path and text content");
    }

    const terms = matchedAdobeTerms(file.content);
    if (terms.length === 0) continue;

    let classification;
    let severity;
    if (isDependencyManifest(file.path)) {
      classification = hasAdobeDependencyDeclaration(file.path, file.content)
        ? "dependency-declaration"
        : "manifest-reference-needs-review";
      severity = classification === "dependency-declaration" ? "high" : "review";
    } else if (isInstallerFile(file.path)) {
      classification = "installer-content-candidate";
      severity = "high";
    } else if (isDocumentationFile(file.path)) {
      classification = "permitted-reference";
      severity = "info";
    } else if (isSourceCodeFile(file.path) &&
      /\b(?:spawn|exec|execFile|fork|open|launch|start|Process\.Start|ShellExecute|CreateProcess)\b/i.test(file.content)) {
      classification = "runtime-launch-candidate";
      severity = "high";
    } else {
      classification = "source-reference-needs-review";
      severity = "review";
    }

    findings.push({ path: file.path, classification, severity, terms });
  }

  const hasRisk = findings.some((item) => item.severity !== "info");
  return {
    filesScanned: files.length,
    findings,
    overall: hasRisk ? "review-required" :
      findings.length > 0 ? "references-only" : "no-matches-in-scanned-files",
    compliance: "not-certified"
  };
}

export function summarizeArchiveState(manifestText, statusText, expectedRepositories = REPOSITORIES) {
  if (typeof manifestText !== "string" || typeof statusText !== "string" ||
      !Array.isArray(expectedRepositories) ||
      expectedRepositories.some(repository =>
        !repository || typeof repository.name !== "string" ||
        typeof repository.private !== "boolean"
      )) {
    throw new TypeError("Archive manifest and status inputs must be text and a valid repository list");
  }

  let manifest;
  try {
    manifest = JSON.parse(manifestText);
  } catch {
    return { status: "error", reason: "Archive manifest is not valid JSON" };
  }

  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest) ||
      !Array.isArray(manifest.repositories)) {
    return { status: "error", reason: "Archive manifest has an invalid structure" };
  }

  const expectedNames = expectedRepositories.map(repository => repository.name);
  const actualNames = manifest.repositories.map(repository => repository?.name);
  const uniqueNames = new Set(actualNames);
  const entriesByName = new Map(
    manifest.repositories
      .filter(repository => repository && typeof repository.name === "string")
      .map(repository => [repository.name, repository])
  );
  const repositoryEntriesMatch = expectedRepositories.every(expected => {
    const actual = entriesByName.get(expected.name);
    const expectedVisibility = expected.private ? "private" : "public";
    return actual &&
      actual.full_name === manifest.owner + "/" + expected.name &&
      actual.expected_visibility === expectedVisibility;
  });
  const expectedArchive = expectedRepositories.find(repository => repository.name === "Brightdesk-Archives");
  const archiveVisibilityMatches = expectedArchive
    ? manifest.archive_visibility === (expectedArchive.private ? "private" : "public")
    : false;
  const manifestComplete =
    manifest.schema_version === 1 &&
    manifest.portfolio === "Brightdesk" &&
    manifest.owner === "conz20" &&
    manifest.archive_repository === "conz20/Brightdesk-Archives" &&
    manifest.repository_count === expectedNames.length &&
    manifest.repositories.length === expectedNames.length &&
    uniqueNames.size === expectedNames.length &&
    expectedNames.every(name => uniqueNames.has(name)) &&
    repositoryEntriesMatch &&
    archiveVisibilityMatches &&
    statusText.includes("29 repositories") &&
    statusText.includes("28 working repositories") &&
    statusText.includes("Brightdesk-Archives");

  const sourceRepositories = manifest.repositories.filter(
    repository => repository?.name !== "Brightdesk-Archives"
  );
  const manifestRecordsAllBackupsVerified = sourceRepositories.length === 28 &&
    sourceRepositories.every(repository =>
      repository?.backup_status === "verified" &&
      typeof repository.last_verified_backup === "string" &&
      repository.last_verified_backup.length > 0
    );

  const archiveRecovery = manifest.archive_self_recovery;
  const manifestRecordsArchiveSelfRecoveryVerified =
    archiveRecovery?.status === "verified" &&
    typeof archiveRecovery.last_verified_recovery === "string" &&
    archiveRecovery.last_verified_recovery.length > 0;

  const mirrorStatus = manifest.backup_automation_proposal?.status;
  const mirrorAutomation = mirrorStatus === "merged_to_main_not_configured_not_activated"
    ? "manifest_records_merged_not_configured_or_activated"
    : mirrorStatus === "active"
      ? "manifest_records_active"
      : "unknown";

  const selfRecoveryStatus = archiveRecovery?.status;
  const selfRecovery = selfRecoveryStatus === "implemented_not_configured_not_activated"
    ? "manifest_records_implemented_not_configured_or_activated"
    : selfRecoveryStatus === "active"
      ? "manifest_records_active"
      : selfRecoveryStatus === "verified"
        ? "manifest_records_verified"
        : "unknown";

  return {
    status: manifestComplete ? "ok" : "incomplete",
    repositoryCount: manifest.repositories.length,
    workingRepositoryCount: sourceRepositories.length,
    manifestComplete,
    mirrorAutomation,
    selfRecovery,
    manifestRecordsAllBackupsVerified,
    manifestRecordsArchiveSelfRecoveryVerified,
    independentBackupVerification: "not_performed",
    independentArchiveRecoveryVerification: "not_performed",
    reason: manifestComplete
      ? "The manifest lists all 29 expected repositories with matching full names and expected visibility. Backup and recovery fields are owner-recorded claims; this auditor has not independently checked copied Git objects, refs, private recovery assets, checksums, or a fresh restore."
      : "Archive manifest does not match the complete 29-repository inventory, repository paths, and expected visibility."
  };
}

/**
 * Classify both pinned Archive readiness document responses before attempting
 * the more expensive per-repository ref comparison. Rate limits must propagate
 * to the caller so the auditor stops further GitHub API requests.
 */
export async function classifyArchiveReadinessResponses(
  manifestResponse,
  backupStatusResponse,
  classifyResponse
) {
  if (!manifestResponse || !backupStatusResponse || typeof classifyResponse !== "function") {
    throw new TypeError("Archive readiness classification requires two responses and a classifier");
  }

  const classify = response => response.ok
    ? Promise.resolve("ok")
    : classifyResponse(response);

  const [manifestStatus, statusStatus] = await Promise.all([
    classify(manifestResponse),
    classify(backupStatusResponse)
  ]);

  const status = manifestStatus === "rate-limited" || statusStatus === "rate-limited"
    ? "rate-limited"
    : manifestStatus === "ok" && statusStatus === "ok"
      ? "ok"
      : "partial";

  return Object.freeze({ status, manifestStatus, statusStatus });
}

/**
 * Compare the current source branch/tag refs with the stable Archive namespace.
 * A matching ref name and SHA proves only live ref coverage; it is not a Git
 * object, checksum, asset-readback or restore verification.
 */
export function classifyArchiveAuditStatus(archiveSummary, liveRefCoverage) {
  if (!archiveSummary || archiveSummary.status !== "ok") return "partial";
  if (!liveRefCoverage || liveRefCoverage.status !== "complete") return "partial";
  if (liveRefCoverage.repositoryCount !== 28 ||
      liveRefCoverage.checkedRepositoryCount !== 28 ||
      liveRefCoverage.verifiedRepositoryCount !== 28) {
    return "partial";
  }
  return "ok";
}

export function summarizeArchiveRefCoverage(repositoryName, sourceRefs, archiveRefs) {
  if (typeof repositoryName !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(repositoryName) ||
      repositoryName === "Brightdesk-Archives") {
    throw new TypeError("Archive ref coverage requires a valid non-Archive repository name");
  }
  if (!Array.isArray(sourceRefs) || !Array.isArray(archiveRefs)) {
    throw new TypeError("Source and Archive refs must be arrays");
  }

  const validSha = value =>
    typeof value === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value);

  const sourceByRef = new Map();
  for (const entry of sourceRefs) {
    if (!entry || typeof entry !== "object" ||
        typeof entry.ref !== "string" ||
        !validSha(entry.object?.sha)) {
      throw new TypeError("Source refs must contain a ref name and valid object SHA");
    }
    if (!entry.ref.startsWith("refs/heads/") && !entry.ref.startsWith("refs/tags/")) {
      continue;
    }
    if (entry.ref.endsWith("/") || sourceByRef.has(entry.ref)) {
      throw new TypeError("Source refs contain an empty or duplicate branch/tag ref");
    }
    sourceByRef.set(entry.ref, entry.object.sha.toLowerCase());
  }

  const archivePrefix = "refs/archive/" + repositoryName + "/";
  const stableByRef = new Map();
  let snapshotRefCount = 0;
  for (const entry of archiveRefs) {
    if (!entry || typeof entry !== "object" ||
        typeof entry.ref !== "string" ||
        !validSha(entry.object?.sha)) {
      throw new TypeError("Archive refs must contain a ref name and valid object SHA");
    }
    if (!entry.ref.startsWith(archivePrefix)) continue;
    const localRef = entry.ref.slice(archivePrefix.length);
    if (localRef.startsWith("snapshots/")) {
      snapshotRefCount += 1;
      continue;
    }
    if (!localRef.startsWith("heads/") && !localRef.startsWith("tags/")) continue;
    if (localRef.endsWith("/") || stableByRef.has(entry.ref)) {
      throw new TypeError("Archive refs contain an empty or duplicate stable ref");
    }
    stableByRef.set(entry.ref, entry.object.sha.toLowerCase());
  }

  const missingRefs = [];
  const mismatchedRefs = [];
  const expectedArchiveRefs = new Set();
  let matchedRefCount = 0;

  for (const [sourceRef, sourceSha] of sourceByRef) {
    const kind = sourceRef.startsWith("refs/heads/") ? "heads" : "tags";
    const name = sourceRef.slice(("refs/" + kind + "/").length);
    const archiveRef = archivePrefix + kind + "/" + name;
    expectedArchiveRefs.add(archiveRef);
    const archiveSha = stableByRef.get(archiveRef);

    if (!archiveSha) {
      missingRefs.push(sourceRef);
    } else if (archiveSha !== sourceSha) {
      mismatchedRefs.push({
        sourceRef,
        archiveRef,
        expectedSha: sourceSha,
        actualSha: archiveSha
      });
    } else {
      matchedRefCount += 1;
    }
  }

  const staleArchiveRefCount = [...stableByRef.keys()]
    .filter(ref => !expectedArchiveRefs.has(ref)).length;
  const complete = sourceByRef.size > 0 &&
    missingRefs.length === 0 &&
    mismatchedRefs.length === 0;

  return {
    status: complete ? "all_current_refs_match" : "incomplete",
    sourceRefCount: sourceByRef.size,
    matchedRefCount,
    missingRefs: missingRefs.sort(),
    mismatchedRefs: mismatchedRefs.sort((a, b) => a.sourceRef.localeCompare(b.sourceRef)),
    staleArchiveRefCount,
    snapshotRefCount,
    independentBackupVerification: "not_performed",
    restoreVerification: "not_performed",
    reason: complete
      ? "Every current source branch and tag has a stable Archive ref with the same object SHA. This does not independently verify object reachability, bundle integrity, asset read-back, or restore."
      : sourceByRef.size === 0
        ? "No current source branch or tag refs were available to verify."
        : "One or more current source branch or tag refs are missing from the stable Archive namespace or point to a different object SHA."
  };
}

/**
 * Keep the auditor's own repository on the workflow-scoped read token.
 * All other private repositories use the separately managed ecosystem token.
 */
export function shouldScanRepositoryTree(repositoryName) {
  if (typeof repositoryName !== "string" || !repositoryName.trim()) {
    throw new TypeError("repositoryName must be a non-empty string");
  }
  // Archive is a recovery destination. Inspect only its metadata, manifest,
  // backup-status document and refs; never recursively inspect archived content.
  return repositoryName !== "Brightdesk-Archives";
}

export function selectAuditCredential(repositoryName, {
  currentRepositoryToken = "",
  ecosystemToken = ""
} = {}) {
  // Never substitute the cross-repository credential for Brightdesk-AI.
  // A missing workflow token must leave this request unauthenticated.
  if (repositoryName === "Brightdesk-AI") {
    return currentRepositoryToken;
  }
  return ecosystemToken;
}

export function classifyHttpResult(status) {
  if (Number.isInteger(status) && status >= 200 && status < 300) return "ok";
  if ([401, 403, 404].includes(status)) return "inaccessible";
  return "error";
}

/**
 * Classify a GitHub API response without mistaking rate limiting for a
 * repository permission failure. GitHub can use HTTP 403 for both cases.
 */
/**
 * An ecosystem audit is incomplete when any known repository cannot be
 * inspected, even when the credential failure is reported as HTTP 404.
 */
export function hasAuditFailures(results) {
  const inventory = normalizeInventory(results);
  const incompleteStatuses = new Set(["not-checked", "inaccessible", "rate-limited", "partial", "error", "incomplete"]);

  return inventory.known.some((repository) =>
    repository.status !== "ok" ||
    incompleteStatuses.has(repository.manifestStatus) ||
    incompleteStatuses.has(repository.testInventoryStatus) ||
    incompleteStatuses.has(repository.languageInventoryStatus) ||
    incompleteStatuses.has(repository.adobeBoundaryStatus) ||
    repository.adobeBoundary?.overall === "review-required" ||
    repository.testSummary?.discovery === "unknown" ||
    (repository.pullRequestInventory !== undefined &&
      repository.pullRequestInventory.status !== "ok") ||
    (repository.readmeEvidence !== undefined &&
      repository.readmeEvidence.status !== "captured")
  );
}

/**
 * Produce a public-safe aggregate of a private audit run.
 * Only allowlisted status labels and counts leave the ephemeral runner; repository
 * names, paths, titles, URLs, SHA values and failure reasons are never included.
 */
export function summarizeAuditRun(results) {
  const repositories = normalizeInventory(results).known;
  const failureCategory = (reason) => {
    if (typeof reason !== "string" || !reason.trim()) return "not-reported";
    const value = reason.toLowerCase();
    if (/\b429\b|rate.?limit|abuse detection/.test(value)) return "rate-limited";
    if (/\b401\b|bad credentials|requires authentication/.test(value)) return "authentication";
    if (/\b403\b|forbidden|resource not accessible|permission/.test(value)) return "permission-denied";
    if (/\b404\b|not found/.test(value)) return "not-found-or-hidden";
    if (/\b5\d\d\b|internal server error|service unavailable/.test(value)) return "server-error";
    if (/\b400\b|\b422\b/.test(value)) return "request-rejected";
    if (/duplicate pull request number/.test(value)) return "duplicate-number";
    if (/must have state/.test(value)) return "state-mismatch";
    if (/must have a title/.test(value)) return "missing-title";
    if (/must include exact 40-character head and base commit shas/.test(value)) return "missing-head-base-sha";
    if (/pull request must be an object|open and recentlyclosed pull requests must be arrays/.test(value)) return "invalid-record-shape";
    if (/open pull request search returned/.test(value)) return "search-count-mismatch";
    if (/search api returned a result that was not a pull request/.test(value)) return "search-result-type";
    if (/could not hydrate pull request/.test(value)) return "detail-hydration-failed";
    if (/incomplete pull request detail/.test(value)) return "incomplete-pr-detail";
    if (/validation failed/.test(value)) return "request-rejected";
    if (/unexpected|not a pull request|response validation failed|hydrated records/.test(value)) return "unexpected-response";
    if (/incomplete_results|search api.*incomplete|marked.*incomplete/.test(value)) return "search-incomplete";
    if (/pagination|1000-result|repeated.*link/.test(value)) return "pagination-incomplete";
    if (/timeout|timed out|abort|network|fetch failed/.test(value)) return "network-or-timeout";
    return "other";
  };
  const summarizeFailureCategories = (readReason, readStatus) => {
    const counts = Object.create(null);
    for (const repository of repositories) {
      const status = readStatus(repository);
      if (status === "ok" || status === "delegated") continue;
      const category = status === "not-checked"
        ? "not-checked-after-prior-failure"
        : failureCategory(readReason(repository));
      counts[category] = (counts[category] ?? 0) + 1;
    }
    return Object.fromEntries(Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)));
  };
  const sanitizedFailurePattern = (reason) => {
    if (typeof reason !== "string" || !reason.trim()) return "not-reported";
    return reason.toLowerCase()
      .replace(/https?:\/\/[^\s)]+/g, "[url]")
      .replace(/\bbrightdesk-[a-z0-9_-]+\b/gi, "[repository]")
      .replace(/\bconz20\b/gi, "[owner]")
      .replace(/#[0-9]+\b/g, "#")
      .replace(/\b[a-f0-9]{40}\b/gi, "[sha]")
      .replace(/\b(?:[a-z0-9._-]+\/)+[a-z0-9._-]+(?::[0-9]+(?::[0-9]+)?)?/gi, "[path]")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 160);
  };
  const summarizeUnclassifiedFailurePatterns = (readReason, readStatus) => {
    const counts = Object.create(null);
    for (const repository of repositories) {
      const status = readStatus(repository);
      if (status === "ok" || status === "delegated") continue;
      const reason = readReason(repository);
      if (failureCategory(reason) !== "other") continue;
      const pattern = sanitizedFailurePattern(reason);
      counts[pattern] = (counts[pattern] ?? 0) + 1;
    }
    return Object.fromEntries(Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)));
  };
  const adobeFailureCategory = (reason) => {
    if (typeof reason !== "string" || !reason.trim()) return "not-reported";
    const value = reason.toLowerCase();
    if (value.includes("bounded adobe evidence-file limit")) return "candidate-file-limit";
    if (value.includes("bounded adobe evidence-byte limit")) return "evidence-byte-limit";
    if (value.includes("truncated the recursive tree")) return "tree-truncated";
    if (value.includes("rate-limit or abuse protection")) return "rate-limited";
    if (value.includes("too large or lacked a git blob sha")) return "candidate-blob-metadata";
    if (value.includes("unexpected candidate evidence blob")) return "blob-response-shape";
    if (value.includes("incomplete recursive git tree response")) return "tree-response-shape";
    if (value.includes("candidate evidence blob returned http")) {
      return failureCategory(reason).replace("not-found-or-hidden", "blob-not-found")
        .replace("permission-denied", "blob-permission-denied")
        .replace("server-error", "blob-server-error")
        .replace("other", "blob-http-other");
    }
    if (value.includes("recursive git tree lookup returned http")) {
      return failureCategory(reason).replace("not-found-or-hidden", "tree-not-found")
        .replace("permission-denied", "tree-permission-denied")
        .replace("server-error", "tree-server-error")
        .replace("other", "tree-http-other");
    }
    return failureCategory(reason);
  };
  const summarizeAdobeFailureCategories = () => {
    const counts = Object.create(null);
    const failedStatuses = new Set(["partial", "inaccessible", "rate-limited", "error", "incomplete"]);
    for (const repository of repositories) {
      if (!failedStatuses.has(repository.adobeBoundaryStatus)) continue;
      const category = adobeFailureCategory(repository.adobeBoundary?.reason);
      counts[category] = (counts[category] ?? 0) + 1;
    }
    return Object.fromEntries(Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)));
  };
  const summarizeAdobeCandidateFileBands = () => {
    const bands = { "0": 0, "1-16": 0, "17-32": 0, "33-64": 0, "65-plus": 0, "not-reported": 0 };
    for (const repository of repositories) {
      const count = repository.adobeBoundary?.candidateFiles;
      if (!Number.isInteger(count) || count < 0) bands["not-reported"] += 1;
      else if (count === 0) bands["0"] += 1;
      else if (count <= 16) bands["1-16"] += 1;
      else if (count <= 32) bands["17-32"] += 1;
      else if (count <= 64) bands["33-64"] += 1;
      else bands["65-plus"] += 1;
    }
    return bands;
  };
  const summarizeAdobeOmittedFileBands = () => {
    const bands = { "0": 0, "1-8": 0, "9-16": 0, "17-32": 0, "33-plus": 0, "not-reported": 0 };
    for (const repository of repositories) {
      const count = repository.adobeBoundary?.omittedFiles;
      if (!Number.isInteger(count) || count < 0) bands["not-reported"] += 1;
      else if (count === 0) bands["0"] += 1;
      else if (count <= 8) bands["1-8"] += 1;
      else if (count <= 16) bands["9-16"] += 1;
      else if (count <= 32) bands["17-32"] += 1;
      else bands["33-plus"] += 1;
    }
    return bands;
  };
  const statusSets = {
    repository: new Set(["ok", "partial", "inaccessible", "rate-limited", "error", "incomplete", "not-checked"]),
    manifest: new Set(["ok", "missing", "partial", "inaccessible", "rate-limited", "error", "incomplete", "not-applicable", "manual-review-required"]),
    testInventory: new Set(["ok", "partial", "inaccessible", "rate-limited", "error", "incomplete", "not-checked", "not-applicable", "manual-review-required"]),
    languageInventory: new Set(["ok", "partial", "inaccessible", "rate-limited", "error", "incomplete", "not-scanned", "not-checked", "not-applicable"]),
    adobeBoundary: new Set(["targeted", "partial", "inaccessible", "rate-limited", "error", "incomplete", "not-scanned", "not-checked", "not-applicable"]),
    pullRequestInventory: new Set(["ok", "partial", "inaccessible", "rate-limited", "error", "incomplete", "not-checked", "delegated"]),
    readmeEvidence: new Set(["captured", "partial", "inaccessible", "rate-limited", "error", "incomplete", "not-captured", "not-checked"])
  };
  const summarize = (readStatus, allowed) => {
    const counts = Object.create(null);
    for (const repository of repositories) {
      const raw = readStatus(repository);
      const status = typeof raw === "string" && allowed.has(raw) ? raw : "not-reported";
      counts[status] = (counts[status] ?? 0) + 1;
    }
    return Object.fromEntries(Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)));
  };

  return Object.freeze({
    repositoryCount: repositories.length,
    auditStatus: hasAuditFailures(results) ? "incomplete" : "complete",
    repositoryStatuses: summarize(repository => repository.status, statusSets.repository),
    manifestStatuses: summarize(repository => repository.manifestStatus, statusSets.manifest),
    testInventoryStatuses: summarize(repository => repository.testInventoryStatus, statusSets.testInventory),
    languageInventoryStatuses: summarize(repository => repository.languageInventoryStatus, statusSets.languageInventory),
    adobeBoundaryStatuses: summarize(repository => repository.adobeBoundaryStatus, statusSets.adobeBoundary),
    pullRequestInventoryStatuses: summarize(repository => repository.pullRequestInventory?.status ?? "delegated", statusSets.pullRequestInventory),
    readmeEvidenceStatuses: summarize(repository => repository.readmeEvidence?.status, statusSets.readmeEvidence),
    repositoryFailureCategories: summarizeFailureCategories(
      repository => repository.reason,
      repository => repository.status
    ),
    requestFailureEvidence: (() => {
      const counts = Object.create(null);
      for (const repository of repositories) {
        const evidence = repository.requestFailureEvidence;
        if (!evidence || typeof evidence !== "object") continue;
        const key = [
          evidence.stage,
          "http-" + evidence.httpStatus,
          evidence.rateLimitCause,
          evidence.remainingRequests === null ? "remaining-unknown" : "remaining-" + evidence.remainingRequests,
          evidence.retryAfterPresent ? "retry-after-present" : "no-retry-after"
        ].join(":");
        counts[key] = (counts[key] ?? 0) + 1;
      }
      return Object.fromEntries(Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)));
    })(),
    pullRequestInventoryFailureCategories: summarizeFailureCategories(
      repository => repository.pullRequestInventory?.reason,
      repository => repository.pullRequestInventory?.status ?? "delegated"
    ),
    pullRequestInventoryUnclassifiedPatterns: summarizeUnclassifiedFailurePatterns(
      repository => repository.pullRequestInventory?.reason,
      repository => repository.pullRequestInventory?.status ?? "delegated"
    ),
    adobeBoundaryFailureCategories: summarizeAdobeFailureCategories(),
    adobeCandidateFileBands: summarizeAdobeCandidateFileBands(),
    adobeOmittedFileBands: summarizeAdobeOmittedFileBands()
  });
}

export function nextGitHubApiPage(linkHeader) {
  if (linkHeader == null || linkHeader === "") return null;
  if (typeof linkHeader !== "string") {
    throw new TypeError("GitHub Link header must be a string");
  }

  const links = linkHeader.split(",");
  const nextLink = links.find(link => /rel="?next"?/i.test(link));
  if (!nextLink) return null;

  const match = nextLink.match(/<([^>]+)>/);
  if (!match) throw new Error("GitHub next-page link is malformed");

  const url = new URL(match[1]);
  const allowedPath = url.pathname.startsWith("/repos/") ||
    url.pathname === "/search/issues";
  if (url.origin !== "https://api.github.com" || !allowedPath) {
    throw new Error("GitHub pagination link must stay within the GitHub REST API");
  }
  return url.pathname + url.search;
}

export function getGitHubRetryDelayMs(headers, now = Date.now(), fallbackMs = 60_000) {
  // Preserve GitHub's full reset/Retry-After delay. The upper bound is only
  // Node's maximum supported setTimeout delay; the hosted audit has a shorter
  // job timeout and will fail closed rather than retrying before a longer reset.
  const maximumDelayMs = 2_147_483_647;
  const bounded = value => Math.min(maximumDelayMs, Math.max(0, value));
  const retryAfter = headers?.get?.("retry-after");

  if (retryAfter !== null && retryAfter !== undefined && retryAfter !== "") {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return bounded(Math.ceil(seconds * 1_000));
    }
    const date = Date.parse(retryAfter);
    if (Number.isFinite(date)) return bounded(date - now);
  }

  if (headers?.get?.("x-ratelimit-remaining") === "0") {
    const resetSeconds = Number(headers.get("x-ratelimit-reset"));
    if (Number.isFinite(resetSeconds) && resetSeconds > 0) {
      return bounded(Math.ceil(resetSeconds * 1_000 - now));
    }
  }

  return bounded(Number.isFinite(fallbackMs) ? fallbackMs : 60_000);
}

export const GITHUB_INSTALLATION_TOKEN_LIFETIME_MS = 60 * 60 * 1_000;
export const GITHUB_INSTALLATION_TOKEN_SAFETY_BUFFER_MS = 10 * 60 * 1_000;

export function isGitHubRetryDelaySafeForInstallationToken(delayMs, tokenIssuedAtMs, now = Date.now()) {
  if (!Number.isFinite(delayMs) || delayMs < 0) return false;
  if (!Number.isFinite(tokenIssuedAtMs) || tokenIssuedAtMs <= 0) return false;
  if (!Number.isFinite(now) || now < tokenIssuedAtMs) return false;

  const latestSafeRetryAtMs = tokenIssuedAtMs +
    GITHUB_INSTALLATION_TOKEN_LIFETIME_MS -
    GITHUB_INSTALLATION_TOKEN_SAFETY_BUFFER_MS;
  return now + delayMs <= latestSafeRetryAtMs;
}

export async function classifyGitHubResponse(response) {
  if (!response || !Number.isInteger(response.status)) {
    throw new TypeError("response must be a Fetch API Response");
  }

  if (response.status === 429) return "rate-limited";
  if (response.status !== 403) return classifyHttpResult(response.status);

  const remaining = response.headers?.get?.("x-ratelimit-remaining");
  const retryAfter = response.headers?.get?.("retry-after");
  if (remaining === "0" || retryAfter) return "rate-limited";

  let message = "";
  try {
    const payload = await response.clone().json();
    if (typeof payload?.message === "string") message = payload.message;
  } catch {
    // A non-JSON error body is not evidence of a rate limit.
  }

  if (/rate limit|abuse detection/i.test(message)) return "rate-limited";
  return classifyHttpResult(response.status);
}

export function summarizeGitHubRequestFailure(response, classification, stage) {
  if (!response || !Number.isInteger(response.status)) {
    throw new TypeError("response must be a Fetch API Response");
  }
  const allowedStages = new Set([
    "repository-metadata", "pull-request-search", "pull-request-hydration",
    "commit-lookup", "root-contents", "manifest", "readme", "git-tree", "git-blob", "other"
  ]);
  const safeStage = allowedStages.has(stage) ? stage : "other";
  const rawRemaining = response.headers?.get?.("x-ratelimit-remaining");
  const parsedRemaining = rawRemaining !== null && rawRemaining !== undefined && /^\d+$/.test(rawRemaining)
    ? Number(rawRemaining)
    : null;
  const retryAfterPresent = Boolean(response.headers?.get?.("retry-after"));
  let rateLimitCause = "not-rate-limited";
  if (classification === "rate-limited") {
    if (response.status === 429) rateLimitCause = "http-429";
    else if (parsedRemaining === 0) rateLimitCause = "primary-rate-limit";
    else if (retryAfterPresent) rateLimitCause = "retry-after";
    else rateLimitCause = "secondary-or-abuse";
  }
  return Object.freeze({
    stage: safeStage,
    classification: ["ok", "rate-limited", "inaccessible", "partial", "error"].includes(classification)
      ? classification
      : "error",
    httpStatus: response.status,
    rateLimitCause,
    remainingRequests: parsedRemaining,
    retryAfterPresent
  });
}

export function normalizeInventory(results) {
  if (!Array.isArray(results)) throw new TypeError("Repository results must be an array");
  const allowed = new Set(REPOSITORIES.map((repo) => repo.name));
  const byName = new Map();

  for (const item of results) {
    if (!item || typeof item.name !== "string" || !allowed.has(item.name)) {
      throw new Error("Audit returned an unknown repository");
    }
    if (byName.has(item.name)) throw new Error("Audit returned a duplicate repository: " + item.name);
    byName.set(item.name, item);
  }

  return {
    known: REPOSITORIES.map((repo) => ({
      ...repo,
      ...(byName.get(repo.name) ?? { status: "not-checked" })
    })),
    applications: APPLICATIONS.map((app) => ({
      ...app,
      status: byName.get(app.repository)?.status ?? "not-checked"
    })),
    planned: PLANNED_REPOSITORIES.map((repo) => ({ ...repo, status: "planned-not-created" })),
    notCreated: [...NOT_CREATED]
  };
}

/**
 * Capture structural metadata for the exact root README blob from a pinned
 * repository commit. This does not assess whether the document is compliant.
 */
export function summarizeReadmeEvidence({ path, sha, content } = {}) {
  if (path !== "README.md") {
    throw new TypeError("README evidence must reference the root README.md");
  }
  if (typeof sha !== "string" || !/^[a-f0-9]{40}$/i.test(sha)) {
    throw new TypeError("README evidence requires an exact 40-character Git blob SHA");
  }
  if (typeof content !== "string" || !content.trim()) {
    throw new TypeError("README evidence requires non-empty text");
  }

  const lines = content.split(/\r?\n/);
  const titleLine = lines.find(line => /^#\s+/.test(line));
  const title = titleLine ? titleLine.replace(/^#\s+/, "").replace(/\s+#+\s*$/, "").trim() : null;
  const headingCount = lines.filter(line => /^#{1,6}\s+/.test(line)).length;

  return Object.freeze({
    status: "captured",
    path,
    blobSha: sha,
    byteLength: new TextEncoder().encode(content).length,
    lineCount: lines.length,
    title,
    headingCount,
    semanticReviewStatus: "manual-review-required"
  });
}

function repositoryDetail(item) {
  if (item.status === "ok") {
    const entries = Array.isArray(item.rootEntries)
      ? item.rootEntries.join(", ") || "(empty directory)"
      : "(directory listing not returned)";
    const mismatch = typeof item.visibilityPrivate === "boolean" &&
      item.visibilityPrivate !== item.private
      ? " WARNING: visibility differs from the expected inventory."
      : "";
    return "visibility=" + (item.visibility ?? "unknown") +
      "; default branch=" + (item.defaultBranch ?? "unknown") +
      "; root entries=" + entries + mismatch;
  }
  return item.reason ?? "No further detail";
}

export function summarizePullRequestPage(payload, expectedState) {
  if (!Array.isArray(payload)) {
    return {
      status: "error",
      reason: "GitHub returned an unexpected pull-request list response"
    };
  }

  const seenNumbers = new Set();
  for (const pullRequest of payload) {
    if (!pullRequest || typeof pullRequest !== "object" ||
        !Number.isInteger(pullRequest.number) || pullRequest.number < 1) {
      return {
        status: "error",
        reason: "GitHub returned an invalid pull-request record"
      };
    }
    if (seenNumbers.has(pullRequest.number)) {
      return {
        status: "error",
        reason: "GitHub returned a duplicate pull-request number"
      };
    }
    seenNumbers.add(pullRequest.number);

    if (pullRequest.state !== expectedState) {
      return {
        status: "error",
        reason: "GitHub returned a pull request with an unexpected state"
      };
    }
    if (typeof pullRequest.title !== "string" ||
        !pullRequest.head || !pullRequest.base ||
        typeof pullRequest.head.ref !== "string" ||
        typeof pullRequest.base.ref !== "string" ||
        typeof pullRequest.head.sha !== "string" ||
        typeof pullRequest.base.sha !== "string" ||
        !/^[a-f0-9]{40}$/i.test(pullRequest.head.sha) ||
        !/^[a-f0-9]{40}$/i.test(pullRequest.base.sha)) {
      return {
        status: "error",
        reason: "GitHub returned pull-request detail without complete head and base evidence"
      };
    }
  }

  return { status: "ok", pullRequests: payload };
}

export function summarizePullRequestInventory({ open, recentlyClosed }) {
  if (!Array.isArray(open) || !Array.isArray(recentlyClosed)) {
    throw new TypeError("open and recentlyClosed pull requests must be arrays");
  }

  const seenNumbers = new Set();
  const normalize = (pullRequest, expectedState) => {
    if (!pullRequest || typeof pullRequest !== "object" || Array.isArray(pullRequest)) {
      throw new TypeError("pull request must be an object");
    }
    if (!Number.isInteger(pullRequest.number) || pullRequest.number < 1) {
      throw new TypeError("pull request number must be a positive integer");
    }
    if (seenNumbers.has(pullRequest.number)) {
      throw new Error("duplicate pull request number: " + pullRequest.number);
    }
    seenNumbers.add(pullRequest.number);

    if (pullRequest.state !== expectedState) {
      throw new Error("pull request #" + pullRequest.number + " must have state " + expectedState);
    }
    if (typeof pullRequest.title !== "string" || !pullRequest.title.trim()) {
      throw new TypeError("pull request #" + pullRequest.number + " must have a title");
    }

    const headSha = pullRequest.head?.sha;
    const baseSha = pullRequest.base?.sha;
    if (typeof headSha !== "string" || !/^[a-f0-9]{40}$/i.test(headSha) ||
        typeof baseSha !== "string" || !/^[a-f0-9]{40}$/i.test(baseSha)) {
      throw new Error("pull request #" + pullRequest.number + " must include exact 40-character head and base commit SHAs");
    }

    return {
      number: pullRequest.number,
      title: pullRequest.title.replace(/\s+/g, " ").trim(),
      state: expectedState,
      draft: Boolean(pullRequest.draft),
      updatedAt: typeof pullRequest.updated_at === "string" ? pullRequest.updated_at : null,
      mergedAt: typeof pullRequest.merged_at === "string" ? pullRequest.merged_at : null,
      merged: typeof pullRequest.merged_at === "string",
      headRef: typeof pullRequest.head?.ref === "string" ? pullRequest.head.ref : "unknown",
      headSha,
      baseRef: typeof pullRequest.base?.ref === "string" ? pullRequest.base.ref : "unknown",
      baseSha,
      url: typeof pullRequest.html_url === "string" ? pullRequest.html_url : null
    };
  };

  const normalizedOpen = open.map(pullRequest => normalize(pullRequest, "open"));
  const normalizedRecentlyClosed = recentlyClosed.map(pullRequest => normalize(pullRequest, "closed"));

  return {
    status: "ok",
    openCount: normalizedOpen.length,
    recentlyClosedCount: normalizedRecentlyClosed.length,
    open: normalizedOpen,
    recentlyClosed: normalizedRecentlyClosed
  };
}

export function buildAuditReport({ checkedAt, results, tokenConfigured }) {
  const inventory = normalizeInventory(results);
  const lines = [
    "# Brightdesk ecosystem audit",
    "",
    "Checked: " + checkedAt,
    "Mode: read-only",
    "Cross-repository credential: " + (tokenConfigured ? "configured" : "not configured"),
    "Workflow runs, jobs, steps and logs: not collected (Actions: read not requested)",
    "Commit check-runs: not collected (Checks: read not requested)",
    "Legacy commit-status contexts: not collected (Commit statuses: read not requested)",
    "Pull request inventory: delegated to the existing Project #4 daily monitor; not collected by this source audit",
    "Evidence note: A PR head/base SHA is not evidence that its CI checks passed",
    "",
    "## Approved applications (exactly ten)",
    "",
    "| Application | Repository | Status |",
    "|---|---|---|"
  ];

  for (const app of inventory.applications) {
    lines.push("| " + app.name + " | " + (app.repository ?? "not created") + " | " + app.status + " |");
  }

  lines.push("", "## Portfolio repositories (28 working repositories plus Brightdesk-Archives)", "");
  for (const item of inventory.known) {
    lines.push("- **" + item.name + "** — " + item.status + ": " + repositoryDetail(item));

    if (item.readmeEvidence?.status === "captured") {
      const readme = item.readmeEvidence;
      lines.push(
        "  - root README blob=" + readme.path + "@" + readme.blobSha +
        "; README bytes=" + readme.byteLength +
        "; README lines=" + readme.lineCount +
        "; README title=" + (readme.title ?? "missing H1") +
        "; README headings=" + readme.headingCount +
        "; README semantic review=" + readme.semanticReviewStatus
      );
    } else {
      const evidence = item.readmeEvidence;
      lines.push(
        "  - root README evidence=" + (evidence?.status ?? "not-captured") +
        (evidence?.reason ? "; " + evidence.reason : "; pinned README content was not retrieved")
      );
    }

    if (item.pullRequestInventory?.status === "ok") {
      const pullRequests = item.pullRequestInventory;
      lines.push(
        "  - pull requests: open=" + pullRequests.openCount +
        "; recently closed=" + pullRequests.recentlyClosedCount +
        " (latest 5); exact head/base SHAs captured; retrieval=" +
        (pullRequests.retrievalMethod ?? "not recorded")
      );
      for (const pullRequest of pullRequests.open) {
        lines.push(
          "  - open PR #" + pullRequest.number +
          (pullRequest.draft ? " [draft]" : " [ready for review]") +
          ": " + pullRequest.title +
          "; head=" + pullRequest.headRef + "@" + pullRequest.headSha +
          "; base=" + pullRequest.baseRef + "@" + pullRequest.baseSha +
          (pullRequest.url ? "; " + pullRequest.url : "")
        );
      }
      for (const pullRequest of pullRequests.recentlyClosed) {
        lines.push(
          "  - recently closed PR #" + pullRequest.number +
          (pullRequest.merged ? " [merged]" : " [closed unmerged]") +
          ": " + pullRequest.title +
          "; head=" + pullRequest.headRef + "@" + pullRequest.headSha +
          "; base=" + pullRequest.baseRef + "@" + pullRequest.baseSha +
          (pullRequest.url ? "; " + pullRequest.url : "")
        );
      }
    } else if (item.pullRequestInventory) {
      lines.push(
        "  - pull request inventory=" + item.pullRequestInventory.status +
        "; result count=unknown; " +
        (item.pullRequestInventory.reason ?? "Pull request metadata was not verified")
      );
    }
    if (item.name === "Brightdesk-Archives" && item.archiveSummary) {
      const archive = item.archiveSummary;
      lines.push(
        "  - archive manifest=" + archive.status +
        "; repositories=" + archive.repositoryCount +
        "; working repositories=" + archive.workingRepositoryCount +
        "; manifest mirror-automation claim=" + archive.mirrorAutomation +
        "; manifest self-recovery claim=" + archive.selfRecovery +
        "; manifest-recorded 28-repository backup claim=" + (archive.manifestRecordsAllBackupsVerified ? "yes" : "no") +
        "; independent backup verification=" + archive.independentBackupVerification +
        "; manifest-recorded Archive self-recovery claim=" + (archive.manifestRecordsArchiveSelfRecoveryVerified ? "yes" : "no") +
        "; independent Archive restore verification=" + archive.independentArchiveRecoveryVerification
      );
      lines.push("  - " + archive.reason);
      if (archive.liveRefCoverage) {
        const coverage = archive.liveRefCoverage;
        lines.push(
          "  - live current branch/tag ref parity=" + coverage.status +
          "; source repositories checked=" + coverage.checkedRepositoryCount + "/" + coverage.repositoryCount +
          "; repositories with exact ref/SHA matches=" + coverage.verifiedRepositoryCount +
          "; independent Git-object/checksum/restore verification=" + "not_performed"
        );
        for (const repository of coverage.repositories ?? []) {
          if (repository.status !== "all_current_refs_match") {
            lines.push(
              "  - live ref parity " + repository.name + "=" + repository.status +
              (Number.isInteger(repository.sourceRefCount) ? "; source refs=" + repository.sourceRefCount : "") +
              (Number.isInteger(repository.matchedRefCount) ? "; matching refs=" + repository.matchedRefCount : "") +
              (Array.isArray(repository.missingRefs) && repository.missingRefs.length
                ? "; missing refs=" + repository.missingRefs.join(", ")
                : "") +
              (Array.isArray(repository.mismatchedRefs) && repository.mismatchedRefs.length
                ? "; SHA mismatches=" + repository.mismatchedRefs.length
                : "") +
              (repository.reason ? "; " + repository.reason : "")
            );
          }
        }
        lines.push("  - " + coverage.reason);
      }
    }

    if (item.manifestStatus === "ok" && item.manifestSummary) {
      const summary = item.manifestSummary;
      lines.push(
        "  - manifest version=" + summary.version +
        "; Node.js=" + summary.nodeEngine +
        "; package-lock=" + (summary.packageLockPresent ? "present" : "missing") +
        "; tests=" + (summary.hasTestScript ? "yes" : "no") +
        "; preflight=" + (summary.hasPreflightScript ? "yes" : "no") +
        "; licence check=" + (summary.hasLicenseVerification ? "yes" : "no") +
        "; lock check=" + (summary.hasLockVerification ? "yes" : "no") +
        "; build targets=" + (summary.buildTargets.join(", ") || "none") +
        "; verification targets=" + (summary.verificationTargets.join(", ") || "none") +
        "; release script may publish=" + (summary.releaseMayPublish ? "yes" : "no")
      );
    } else if (item.manifestStatus) {
      const projectFiles = Array.isArray(item.projectFiles) && item.projectFiles.length > 0
        ? item.projectFiles.join(", ")
        : "not identified";
      lines.push(
        "  - package manifest status=" + item.manifestStatus +
        (item.manifestStatus === "not-applicable" ? "; project files=" + projectFiles : "")
      );
      if (item.reason) lines.push("  - inventory note=" + item.reason);
    }

    if (item.testInventoryStatus === "ok" && item.testSummary) {
      const summary = item.testSummary;
      lines.push(
        "  - test inventory=" + summary.discovery +
        "; files discovered=" + summary.discoveredTestFiles.length +
        "; files selected by the test script=" + summary.selectedTestFiles.length +
        "; files not selected=" + (["explicit", "automatic", "profiled"].includes(summary.discovery)
          ? (summary.unselectedTestFiles.join(", ") || "none")
          : "not determined")
      );
    } else if (item.testInventoryStatus) {
      lines.push("  - test inventory status=" + item.testInventoryStatus);
    }
  }

  lines.push("", "## Planned repositories", "");
  for (const item of inventory.planned) {
    lines.push("- **" + item.name + "** — " + item.status + " (not included in the existing repository count).");
  }

  lines.push(
    "",
    "## Important limits",
    "",
    "- An inaccessible repository means the current credential could not read it; it does not mean the repository is missing.",
    "- A partial result means repository metadata, root contents, package manifest, or test-file listing was not fully verified.",
    "- This inventory does not prove application features, tests, builds, installers, uninstallers, upgrades, or releases work.",
    "- Brightdesk-AI is a private maintenance project and is not a customer application or runtime dependency.",
    "- Brightdesk-Archives is the dedicated private backup/recovery repository, not a customer product; it is intentionally not mirrored into itself.",
    "",
    "## Safety",
    "",
    "This audit performs read-only GitHub API requests. It does not edit source, create branches, open pull requests, merge changes, publish releases, or change repository settings."
  );

  if (!tokenConfigured) {
    lines.splice(
      lines.indexOf("## Important limits"),
      0,
      "A cross-repository GitHub App read token has not been supplied to this run. The built-in token can inspect only the repositories it is allowed to read.",
      ""
    );
  }

  return lines.join("\n") + "\n";
}


const NON_NODE_PROJECT_FILES = Object.freeze([
  "Cargo.toml",
  "Cargo.lock",
  "pyproject.toml",
  "go.mod",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "Gemfile",
  "Makefile",
  "CMakeLists.txt",
  "Package.swift",
  "build.zig",
  "mix.exs",
  "composer.json",
  "deno.json",
  "deno.jsonc"
]);

/**
 * A missing Node package manifest is not an incomplete repository inventory.
 * Keep the repository visible while refusing to guess a test command.
 */
export function summarizeNonNodeRepository(rootEntries = []) {
  if (!Array.isArray(rootEntries) || rootEntries.some(entry => typeof entry !== "string")) {
    throw new TypeError("rootEntries must be an array of entry names");
  }
  if (rootEntries.includes("package.json")) {
    throw new Error("Use summarizeManifest when package.json is present");
  }

  const projectFiles = NON_NODE_PROJECT_FILES.filter(name => rootEntries.includes(name));
  const projectDescription = projectFiles.length > 0
    ? "Recognised project files: " + projectFiles.join(", ") + "."
    : "No recognised root project manifest was found.";
  return Object.freeze({
    manifestStatus: "not-applicable",
    testInventoryStatus: "manual-review-required",
    projectFiles: Object.freeze(projectFiles),
    testCommand: null,
    reason: "No root package.json is present. " + projectDescription +
      " Test tooling must be reviewed for this repository; no test command is inferred or executed."
  });
}

export function summarizeManifest(manifest, rootEntries = []) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new TypeError("manifest must be an object");
  }

  const scripts = manifest.scripts && typeof manifest.scripts === "object" && !Array.isArray(manifest.scripts)
    ? manifest.scripts
    : {};
  const hasScript = (name) => typeof scripts[name] === "string" && scripts[name].trim().length > 0;
  const targets = ["win", "mac", "linux"];
  const releaseCommand = typeof scripts.release === "string" ? scripts.release : "";

  return {
    version: typeof manifest.version === "string" ? manifest.version : "not-declared",
    nodeEngine: typeof manifest.engines?.node === "string" ? manifest.engines.node : "not-declared",
    packageLockPresent: Array.isArray(rootEntries) && rootEntries.includes("package-lock.json"),
    hasTestScript: hasScript("test"),
    hasPreflightScript: hasScript("release:preflight"),
    hasLicenseVerification: hasScript("verify:licenses"),
    hasLockVerification: hasScript("lock:verify"),
    buildTargets: targets.filter((target) => hasScript("dist:" + target)),
    verificationTargets: targets.filter((target) =>
      hasScript("release:verify:" + target) || hasScript("verify:product:" + target)
    ),
    releaseMayPublish: releaseCommand.toLowerCase().includes("--publish always") ||
      releaseCommand.toLowerCase().includes("--publish=always")
  };
}



const SCRIPT_FILE_EXTENSIONS = [
  ".js", ".cjs", ".mjs", ".ts", ".cts", ".mts"
];

const TEST_FILE_STEMS = [".test", ".spec", "-test", "_test"];
const NODE_TEST_FILE_STEMS = [".test", "-test", "_test"];

function normalizeTestPath(value) {
  return value.replace(/\\/g, "/").replace(/^\.\/+/, "");
}

function scriptFileExtension(value) {
  return SCRIPT_FILE_EXTENSIONS.find((extension) => value.endsWith(extension)) ?? null;
}

function isScriptFilePath(value) {
  return typeof value === "string" && scriptFileExtension(normalizeTestPath(value)) !== null;
}

function isInsideTestDirectory(repositoryPath) {
  return normalizeTestPath(repositoryPath).split("/").slice(0, -1).includes("test");
}

function isTestFilePath(value, repositoryPath = value) {
  const normalized = normalizeTestPath(value);
  const extension = scriptFileExtension(normalized);
  if (!extension) return false;
  if (isInsideTestDirectory(repositoryPath)) return true;

  const fileName = normalized.slice(normalized.lastIndexOf("/") + 1);
  const stem = fileName.slice(0, -extension.length);
  return stem === "test" || stem.startsWith("test-") ||
    TEST_FILE_STEMS.some((suffix) => stem.endsWith(suffix));
}

function isNodeDefaultTestFilePath(value, { noStripTypes = false } = {}) {
  const normalized = normalizeTestPath(value);
  const extension = scriptFileExtension(normalized);
  if (!extension) return false;
  if (normalized.split("/").some((segment) => segment.startsWith("."))) return false;
  if (noStripTypes && [".ts", ".cts", ".mts"].includes(extension)) return false;
  if (isInsideTestDirectory(normalized)) return true;

  const fileName = normalized.slice(normalized.lastIndexOf("/") + 1);
  const stem = fileName.slice(0, -extension.length);
  return stem === "test" || stem.startsWith("test-") ||
    NODE_TEST_FILE_STEMS.some((suffix) => stem.endsWith(suffix));
}

export function selectTestDirectories(rootEntries) {
  if (!Array.isArray(rootEntries)) {
    throw new TypeError("rootEntries must be an array");
  }
  return ["tests", "test"].filter((directory) => rootEntries.includes(directory));
}

export async function discoverTestFiles(rootDirectory, readDirectory, {
  maxDirectories = 100,
  maxDepth = 12,
  maxEntriesPerDirectory = 1000,
  initialEntries = null
} = {}) {
  if (typeof rootDirectory !== "string" || !rootDirectory.trim()) {
    throw new TypeError("rootDirectory must be a non-empty string");
  }
  if (typeof readDirectory !== "function") {
    throw new TypeError("readDirectory must be a function");
  }
  if (!Number.isInteger(maxDirectories) || maxDirectories < 1 ||
      !Number.isInteger(maxDepth) || maxDepth < 0 ||
      !Number.isInteger(maxEntriesPerDirectory) || maxEntriesPerDirectory < 1) {
    throw new TypeError("directory discovery limits must be valid positive integers");
  }
  if (initialEntries !== null && !Array.isArray(initialEntries)) {
    throw new TypeError("initialEntries must be an array when supplied");
  }

  const normalizedRoot = normalizeTestPath(rootDirectory);
  if (normalizedRoot.startsWith("/") || /^[A-Za-z]:/.test(normalizedRoot)) {
    throw new TypeError("rootDirectory must be a safe repository-relative path");
  }
  const root = normalizedRoot === "."
    ? ""
    : normalizedRoot.replace(/\/+$/, "");
  if (!root && normalizedRoot !== ".") {
    throw new TypeError("rootDirectory must be a safe repository-relative path");
  }
  if (root && root.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new TypeError("rootDirectory must be a safe repository-relative path");
  }

  const pending = [{ path: root, depth: 0, entries: root === "" ? initialEntries : null }];
  const visited = new Set();
  const files = [];

  while (pending.length > 0) {
    const current = pending.shift();
    if (visited.has(current.path)) continue;
    if (visited.size >= maxDirectories) {
      const error = new Error("Test directory discovery exceeded the configured directory limit");
      error.code = "TEST_INVENTORY_LIMIT";
      throw error;
    }
    visited.add(current.path);

    const entries = current.entries ?? await readDirectory(current.path);
    if (!Array.isArray(entries)) {
      throw new TypeError("Directory reader must return an array of entries");
    }
    if (entries.length >= maxEntriesPerDirectory) {
      const error = new Error("Test directory listing reached the API entry limit and may be incomplete");
      error.code = "TEST_INVENTORY_LIMIT";
      throw error;
    }

    for (const entry of entries) {
      if (!entry || typeof entry !== "object" || typeof entry.path !== "string") {
        throw new TypeError("Directory listing contains an invalid entry");
      }

      const entryPath = normalizeTestPath(entry.path);
      const segments = entryPath.split("/");
      if (segments.some((part) => !part || part === "." || part === "..")) {
        throw new Error("A discovered path is outside the selected test directory");
      }

      const parentPrefix = current.path ? current.path + "/" : "";
      if (!entryPath.startsWith(parentPrefix)) {
        throw new Error("A discovered path is outside the selected test directory");
      }
      const childName = entryPath.slice(parentPrefix.length);
      if (!childName || childName.includes("/")) {
        throw new Error("Directory listing contains a path that is not an immediate child");
      }

      if (entry.type === "dir") {
        // Node's default test discovery deliberately skips node_modules.
        if (childName === "node_modules") continue;

        const nextDepth = current.depth + 1;
        if (nextDepth > maxDepth) {
          const error = new Error("Test directory discovery exceeded the configured depth limit");
          error.code = "TEST_INVENTORY_LIMIT";
          throw error;
        }
        pending.push({ path: entryPath, depth: nextDepth, entries: null });
      } else if (entry.type === "file") {
        const relativePath = root ? entryPath.slice(root.length + 1) : entryPath;
        if (isTestFilePath(relativePath, entryPath)) files.push(relativePath);
      } else {
        throw new Error("Directory listing contains an unsupported entry type");
      }
    }
  }

  return [...new Set(files)].sort();
}

export function summarizeTestCoverage(testCommand, testEntries = []) {
  const command = typeof testCommand === "string" ? testCommand.trim() : "";
  const discoveredTestFiles = Array.isArray(testEntries)
    ? [...new Set(testEntries
        .filter((name) => typeof name === "string" && isTestFilePath(name, name))
        .map((name) => normalizeTestPath(name)))]
    : [];
  const tokens = command.split(/\s+/)
    .map((token) => normalizeTestPath(token.trim().replace(/^["']|["']$/g, "")))
    .filter(Boolean);
  const testFlagIndex = tokens.indexOf("--test");
  const executableName = (tokens[0] ?? "").split("/").at(-1)?.toLowerCase();
  const isNodeExecutable = ["node", "node.exe", "nodejs"].includes(executableName);
  const nodeTestCommand = isNodeExecutable && testFlagIndex > 0;
  const preTestArguments = nodeTestCommand ? tokens.slice(1, testFlagIndex) : [];
  const commandArguments = nodeTestCommand ? tokens.slice(testFlagIndex + 1) : [];
  const hasPreTestArguments = preTestArguments.length > 0;
  const hasQuotedWhitespace = /"[^"]*\s[^"]*"|'[^']*\s[^']*'/.test(command);
  const hasNodeOptionsOverride = /\bNODE_OPTIONS\s*=/i.test(command);

  // Node's CLI accepts test files and glob patterns as positional arguments.
  // A bare directory path is not proof that all files below it are selected.
  const explicitFilePaths = nodeTestCommand
    ? commandArguments.filter((token) => !token.startsWith("-") && isScriptFilePath(token))
    : tokens.filter((token) =>
      (token.startsWith("tests/") || token.startsWith("test/")) && isScriptFilePath(token)
    );
  const pathArguments = explicitFilePaths;
  const hasUnexpandedGlob = pathArguments.some((token) => /[*?\[\]{}]/.test(token));
  const hasUnsafeTestPath = pathArguments.some((token) =>
    token !== "." && token.split("/").some((segment) =>
      !segment || segment === "." || segment === ".."
    )
  );
  const hasUnexpectedNodeArgument = nodeTestCommand && commandArguments.some((token) =>
    !token.startsWith("-") && !isScriptFilePath(token)
  );
  const hasAmbiguousOptionPath = nodeTestCommand && commandArguments.some((token, index) =>
    index > 0 &&
    (isScriptFilePath(token) || token.includes("/") || token.startsWith(".")) &&
    commandArguments[index - 1].startsWith("-") &&
    commandArguments[index - 1] !== "--test"
  );
  const normalizedOptions = tokens.map((token) => token.replace(/_/g, "-"));
  const hasSelectiveNodeTestMode = normalizedOptions.some((token) =>
    token === "--test-shard" ||
    token.startsWith("--test-shard=") ||
    token === "--test-rerun-failures" ||
    token.startsWith("--test-rerun-failures=")
  );
  const hasObsoleteTypeStripOption = normalizedOptions.includes("--no-experimental-strip-types");
  const noStripTypes = normalizedOptions.includes("--no-strip-types");
  const hasDisabledExplicitTypeScript = noStripTypes && explicitFilePaths.some((filePath) =>
    [".ts", ".cts", ".mts"].some((extension) => normalizeTestPath(filePath).endsWith(extension))
  );

  const available = new Set(discoveredTestFiles);
  const resolveExplicitFile = (filePath) => {
    const normalizedPath = normalizeTestPath(filePath);
    return available.has(normalizedPath) ? normalizedPath : null;
  };

  const hasUnindexedTestPath = explicitFilePaths.some((filePath) =>
    resolveExplicitFile(filePath) === null
  );
  let discovery = "unknown";
  let selectedTestFiles = [];

  if (!command) {
    discovery = "not-declared";
  } else if (
    hasQuotedWhitespace ||
    hasNodeOptionsOverride ||
    hasPreTestArguments ||
    hasUnexpandedGlob ||
    hasUnsafeTestPath ||
    hasUnexpectedNodeArgument ||
    hasAmbiguousOptionPath ||
    hasSelectiveNodeTestMode ||
    hasObsoleteTypeStripOption ||
    hasDisabledExplicitTypeScript ||
    hasUnindexedTestPath
  ) {
    // Shell expansion, complex quoting, unindexed paths and unsupported arguments
    // cannot be resolved safely from the package script text alone.
    discovery = "unknown";
  } else if (nodeTestCommand && explicitFilePaths.length === 0) {
    // Only treat a positional-argument-free Node test command as automatic discovery.
    // Directory arguments, globs and other unresolved positional values stay unknown.
    discovery = "automatic";
    selectedTestFiles = discoveredTestFiles.filter((filePath) =>
      isNodeDefaultTestFilePath(filePath, { noStripTypes })
    );
  } else if (explicitFilePaths.length > 0) {
    discovery = "explicit";
    selectedTestFiles = explicitFilePaths.map(resolveExplicitFile).filter(Boolean);
  }

  selectedTestFiles = [...new Set(selectedTestFiles)];
  const selected = new Set(selectedTestFiles);
  return {
    discovery,
    discoveredTestFiles,
    selectedTestFiles,
    unselectedTestFiles: discovery === "explicit" || discovery === "automatic"
      ? discoveredTestFiles.filter((name) => !selected.has(name))
      : []
  };
}

/**
 * Extract test candidates from GitHub's recursive Git tree response.
 * Never treat a truncated tree as complete, and never follow symlinks or submodules.
 */
export function summarizeGitTreeTestFiles(payload, {
  excludeTopLevelDirectories = []
} = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      !Array.isArray(payload.tree) || typeof payload.truncated !== "boolean") {
    throw new TypeError("Git tree response must include a tree array and truncated flag");
  }
  if (!Array.isArray(excludeTopLevelDirectories) ||
      excludeTopLevelDirectories.some((directory) =>
        typeof directory !== "string" ||
        !directory.trim() ||
        directory.includes("/") ||
        directory.includes("\\") ||
        directory === "." ||
        directory === ".."
      )) {
    throw new TypeError("excludeTopLevelDirectories must contain safe top-level directory names");
  }

  const excludedDirectories = new Set(excludeTopLevelDirectories);
  if (payload.truncated) {
    return {
      status: "partial",
      reason: "Recursive Git tree response was truncated; test inventory completeness cannot be confirmed",
      testFiles: []
    };
  }

  const testFiles = [];
  for (const entry of payload.tree) {
    if (!entry || typeof entry !== "object" ||
        typeof entry.path !== "string" ||
        typeof entry.type !== "string" ||
        typeof entry.mode !== "string") {
      throw new TypeError("Git tree contains an invalid Git tree entry");
    }

    const path = normalizeTestPath(entry.path);
    if (path.startsWith("/") || /^[A-Za-z]:/.test(path) ||
        path.split("/").some((segment) => !segment || segment === "." || segment === "..")) {
      throw new Error("Git tree contains a path outside the safe repository-relative path");
    }

    const regularBlob = entry.type === "blob" && ["100644", "100755"].includes(entry.mode);
    const symlink = entry.type === "blob" && entry.mode === "120000";
    const directory = entry.type === "tree" && entry.mode === "040000";
    const submodule = entry.type === "commit" && entry.mode === "160000";
    if (!regularBlob && !symlink && !directory && !submodule) {
      throw new Error("Git tree contains an unsupported entry type or mode");
    }

    const topLevelDirectory = path.split("/")[0];
    if (regularBlob && !excludedDirectories.has(topLevelDirectory) && isTestFilePath(path)) {
      testFiles.push(path);
    }
  }

  return {
    status: "ok",
    testFiles: [...new Set(testFiles)].sort()
  };
}


export function resolveAuditSnapshot(defaultBranch, commitPayload) {
  const validSha = value =>
    typeof value === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value);

  if (typeof defaultBranch !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$/.test(defaultBranch) ||
      defaultBranch.includes("..") || defaultBranch.includes("//") ||
      !commitPayload || typeof commitPayload !== "object" || Array.isArray(commitPayload) ||
      !validSha(commitPayload.sha) ||
      !validSha(commitPayload.commit?.tree?.sha)) {
    throw new TypeError("GitHub did not return a safe immutable commit snapshot.");
  }

  return Object.freeze({
    defaultBranch,
    commitSha: commitPayload.sha.toLowerCase(),
    treeSha: commitPayload.commit.tree.sha.toLowerCase()
  });
}


function readStaticStringArray(source, property) {
  const matches = [...source.matchAll(new RegExp("\b" + property + "\\s*:\\s*\\[([^\\]]*)\\]", "g"))];
  if (matches.length !== 1) return null;

  const body = matches[0][1];
  const pattern = /(['"])([^'"\\]*)\1/g;
  const values = [...body.matchAll(pattern)].map(match => match[2]);
  const residue = body.replace(pattern, "").replace(/[\s,]/g, "");
  return residue ? null : values;
}

/**
 * Review the fixed Brightdesk Suite composite test command without executing
 * JavaScript configuration or expanding arbitrary shell input.
 */
export function summarizeCompositeTestCoverage(testCommand, testEntries = [], vitestConfig = "", vitestConfigBlobSha = "") {
  if (typeof testCommand !== "string" || !Array.isArray(testEntries) ||
      testEntries.some(entry => typeof entry !== "string") ||
      typeof vitestConfig !== "string") {
    throw new TypeError("Composite test coverage inputs are invalid");
  }

  const command = testCommand.trim();
  const expectedCommand = "node --test tests/*.test.js test/*.test.mjs && vitest run";
  const expectedVitestConfigBlobSha = "a503c856fc59e7be4c6da6a2f316024f68e56b06";
  const includes = readStaticStringArray(vitestConfig, "include");
  const excludes = readStaticStringArray(vitestConfig, "exclude");
  const expectedIncludes = [
    "packages/**/*.{test,spec}.js",
    "apps/**/*.{test,spec}.js"
  ];
  const expectedExcludes = [
    "**/node_modules/**",
    "**/dist/**",
    "Brightdesk-Workspace/**",
    "Brightdesk-Forms/**"
  ];

  const sameValues = (actual, expected) =>
    Array.isArray(actual) &&
    actual.length === expected.length &&
    expected.every(value => actual.includes(value));

  const discoveredTestFiles = [...new Set(testEntries
    .filter(name => isTestFilePath(name, name))
    .map(normalizeTestPath))].sort();

  if (command !== expectedCommand ||
      vitestConfigBlobSha !== expectedVitestConfigBlobSha ||
      !sameValues(includes, expectedIncludes) ||
      !sameValues(excludes, expectedExcludes)) {
    return {
      discovery: "unknown",
      discoveredTestFiles,
      selectedTestFiles: [],
      unselectedTestFiles: []
    };
  }

  const isNodeGlobMatch = path =>
    /^tests\/[^/]+\.test\.js$/.test(path) ||
    /^test\/[^/]+\.test\.mjs$/.test(path);

  const isVitestMatch = path => {
    const segments = path.split("/");
    if (!["packages", "apps"].includes(segments[0])) return false;
    if (segments.some(segment => segment === "node_modules" || segment === "dist")) return false;
    if (path.startsWith("Brightdesk-Workspace/") || path.startsWith("Brightdesk-Forms/")) return false;
    return /^(?:packages|apps)\/(?:.*\/)?[^/]+\.(?:test|spec)\.js$/.test(path);
  };

  const selectedTestFiles = discoveredTestFiles.filter(path =>
    isNodeGlobMatch(path) || isVitestMatch(path)
  );
  const selected = new Set(selectedTestFiles);

  return {
    discovery: "profiled",
    discoveredTestFiles,
    selectedTestFiles,
    unselectedTestFiles: discoveredTestFiles.filter(path => !selected.has(path))
  };
}
