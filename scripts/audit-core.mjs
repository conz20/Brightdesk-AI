export const APPLICATIONS = Object.freeze([
  { name: "Pages", repository: "Brightdesk-Pages" },
  { name: "Sheets", repository: "Brightdesk-Sheets" },
  { name: "Decks", repository: "Brightdesk-Decks" },
  { name: "Notes", repository: "Brightdesk-Notes" },
  { name: "Database", repository: "Brightdesk-Database" },
  { name: "Forms", repository: "Brightdesk-Forms" },
  { name: "Lists", repository: null },
  { name: "Planner", repository: null },
  { name: "To Do", repository: null },
  { name: "Workspace", repository: null }
]);

export const REPOSITORIES = Object.freeze([
  { name: "Brightdesk-suite", purpose: "shared-suite", private: true },
  { name: "Brightdesk-Pages", purpose: "application", private: false },
  { name: "Brightdesk-Sheets", purpose: "application", private: true },
  { name: "Brightdesk-Decks", purpose: "application", private: true },
  { name: "Brightdesk-Notes", purpose: "application", private: true },
  { name: "Brightdesk-Database", purpose: "application", private: true },
  { name: "Brightdesk-Forms", purpose: "application", private: true }
]);

export const NOT_CREATED = Object.freeze([
  "Brightdesk-Lists", "Brightdesk-Planner", "Brightdesk-To-Do", "Brightdesk-Workspace"
]);

export function classifyHttpResult(status) {
  if (Number.isInteger(status) && status >= 200 && status < 300) return "ok";
  if ([401, 403, 404].includes(status)) return "inaccessible";
  return "error";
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
        "; files not selected=" + (summary.discovery === "explicit"
          ? (summary.unselectedTestFiles.join(", ") || "none")
          : "not determined")
      );
    } else if (item.testInventoryStatus) {
      lines.push("  - test inventory status=" + item.testInventoryStatus);
    }
  }

  lines.push(
    "",
    "## Important limits",
    "",
    "- An inaccessible repository means the current credential could not read it; it does not mean the repository is missing.",
    "- A partial result means repository metadata, root contents, package manifest, or test-file listing was not fully verified.",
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


export function summarizeTestCoverage(testCommand, testEntries = []) {
  const command = typeof testCommand === "string" ? testCommand.trim() : "";
  const discoveredTestFiles = Array.isArray(testEntries)
    ? testEntries.filter((name) =>
        typeof name === "string" &&
        [".test.js", ".test.mjs", ".test.cjs", ".spec.js", ".spec.mjs", "-test.js", "_test.js"]
          .some((suffix) => name.endsWith(suffix))
      )
    : [];
  const tokens = command.split(" ").map((token) => token.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
  const explicitPaths = tokens.filter((token) => token.startsWith("tests/") || token.startsWith("test/"));
  const explicitNames = explicitPaths.map((filePath) => filePath.slice(filePath.lastIndexOf("/") + 1));
  let discovery = "unknown";
  let selectedTestFiles = [];

  if (!command) {
    discovery = "not-declared";
  } else if (tokens.includes("--test") && explicitNames.length === 0) {
    discovery = "automatic";
    selectedTestFiles = [...discoveredTestFiles];
  } else if (explicitNames.length > 0) {
    discovery = "explicit";
    const available = new Set(discoveredTestFiles);
    selectedTestFiles = explicitNames.filter((name) => available.has(name));
  }

  const selected = new Set(selectedTestFiles);
  return {
    discovery,
    discoveredTestFiles,
    selectedTestFiles,
    unselectedTestFiles: discovery === "explicit"
      ? discoveredTestFiles.filter((name) => !selected.has(name))
      : []
  };
}
