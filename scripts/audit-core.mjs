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

export const REPOSITORIES = Object.freeze([
  { name: "Brightdesk-suite", purpose: "shared-suite", private: true },
  { name: "Brightdesk-Pages", purpose: "application", private: true },
  { name: "Brightdesk-Sheets", purpose: "application", private: true },
  { name: "Brightdesk-Decks", purpose: "application", private: true },
  { name: "Brightdesk-Notes", purpose: "application", private: true },
  { name: "Brightdesk-Database", purpose: "application", private: true },
  { name: "Brightdesk-Forms", purpose: "application", private: true },
  { name: "Brightdesk-Lists", purpose: "application", private: true },
  { name: "Brightdesk-Planner", purpose: "application", private: true },
  { name: "Brightdesk-To-Do", purpose: "application", private: true },
  { name: "Brightdesk-Workspace", purpose: "application", private: true }
]);

export const NOT_CREATED = Object.freeze([]);

export function classifyHttpResult(status) {
  if (Number.isInteger(status) && status >= 200 && status < 300) return "ok";
  if ([401, 403, 404].includes(status)) return "inaccessible";
  return "error";
}

/**
 * Classify a GitHub API response without mistaking rate limiting for a
 * repository permission failure. GitHub can use HTTP 403 for both cases.
 */
export async function classifyGitHubResponse(response) {
  if (!response || !Number.isInteger(response.status)) {
    throw new TypeError("response must be a Fetch API Response");
  }

  if (response.status !== 403) return classifyHttpResult(response.status);

  const remaining = response.headers?.get?.("x-ratelimit-remaining");
  const retryAfter = response.headers?.get?.("retry-after");
  if (remaining === "0" || retryAfter) return "error";

  let message = "";
  try {
    const payload = await response.clone().json();
    if (typeof payload?.message === "string") message = payload.message;
  } catch {
    // A non-JSON error body is not evidence of a rate limit.
  }

  if (/rate limit|abuse detection/i.test(message)) return "error";
  return classifyHttpResult(response.status);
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
      status: app.repository ? (byName.get(app.repository)?.status ?? "not-checked") : "repository-not-created"
    })),
    notCreated: [...NOT_CREATED]
  };
}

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
  { name: "JSON", extensions: [".json", ".jsonc", ".json5"] },
  { name: "YAML", extensions: [".yml", ".yaml"] },
  { name: "TOML", extensions: [".toml"] },
  { name: "XML", extensions: [".xml"] },
  { name: "Markdown", extensions: [".md", ".mdx"] },
  { name: "SVG", extensions: [".svg"] },
  { name: "INI", extensions: [".ini"] },
  { name: "Text", extensions: [".txt"] }
]);

const GENERATED_DIRECTORY_NAMES = new Set([
  ".git", "node_modules", "coverage", "target", "dist", "release"
]);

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

export function buildAuditReport({ checkedAt, results, tokenConfigured }) {
  const inventory = normalizeInventory(results);
  const lines = [
    "# Brightdesk ecosystem audit",
    "",
    "Checked: " + checkedAt,
    "Mode: read-only",
    "Cross-repository credential: " + (tokenConfigured ? "configured" : "not configured"),
    "",
    "## Approved applications (exactly ten)",
    "",
    "| Application | Repository | Status |",
    "|---|---|---|"
  ];

  for (const app of inventory.applications) {
    lines.push("| " + app.name + " | " + (app.repository ?? "not created") + " | " + app.status + " |");
  }

  lines.push("", "## Existing repositories", "");
  for (const item of inventory.known) {
    lines.push("- **" + item.name + "** — " + item.status + ": " + repositoryDetail(item));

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
      lines.push("  - package manifest status=" + item.manifestStatus);
    }

    if (item.testInventoryStatus === "ok" && item.testSummary) {
      const summary = item.testSummary;
      lines.push(
        "  - test inventory=" + summary.discovery +
        "; files discovered=" + summary.discoveredTestFiles.length +
        "; files selected by the test script=" + summary.selectedTestFiles.length +
        "; files not selected=" + (summary.discovery === "explicit" || summary.discovery === "automatic"
          ? (summary.unselectedTestFiles.join(", ") || "none")
          : "not determined")
      );
    } else if (item.testInventoryStatus) {
      lines.push("  - test inventory status=" + item.testInventoryStatus);
    }
  }

  lines.push(
    "",
    "## Detected source languages",
    "",
    "| Repository | Inventory | Tracked files scanned | Code languages | Supporting formats |",
    "|---|---|---:|---|---|"
  );
  for (const item of inventory.known) {
    if (item.languageSummary && ["ok", "partial"].includes(item.languageInventoryStatus)) {
      const languages = item.languageSummary.languages
        .map((entry) => entry.name + " (" + entry.files + ")").join(", ") || "none detected";
      const formats = item.languageSummary.formats
        .map((entry) => entry.name + " (" + entry.files + ")").join(", ") || "none detected";
      lines.push(
        "| " + item.name + " | " + item.languageInventoryStatus + " | " +
        item.languageSummary.filesScanned + " | " + languages + " | " + formats + " |"
      );
      if (item.languageInventoryReason) {
        lines.push("| " + item.name + " detail | " + item.languageInventoryReason + " | | | |");
      }
    } else {
      lines.push(
        "| " + item.name + " | " + (item.languageInventoryStatus ?? "not-checked") +
        " | — | — | — |"
      );
    }
  }

  lines.push(
    "",
    "## Important limits",
    "",
    "- An inaccessible repository means the current credential could not read it; it does not mean the repository is missing.",
    "- A partial result means repository metadata, root contents, package manifest, test-file listing, or recursive source tree was not fully verified.",
    "- Language detection classifies tracked file extensions; it does not prove that a language is used at runtime, compiles successfully, or passes tests. Generated output folders are excluded.",
    "- This inventory does not prove application features, tests, builds, installers, uninstallers, upgrades, or releases work.",
    "- Brightdesk-AI is a private maintenance project and is not a customer application or runtime dependency.",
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
