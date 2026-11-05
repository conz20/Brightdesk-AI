import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CONTRACT_URL = new URL("../config/brightdesk-design-contract.json", import.meta.url);
export const APPROVED_APPLICATION_NAMES = Object.freeze([
  "Pages", "Sheets", "Decks", "Notes", "Database", "Forms", "Lists", "Planner", "To Do", "Workspace"
]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function validateDesignContract(contract) {
  if (!isRecord(contract) || contract.status !== "approved") {
    throw new TypeError("The Brightdesk design contract must be an approved object.");
  }
  if (!isRecord(contract.portfolioBoundaries) ||
      contract.portfolioBoundaries.exactApplicationCount !== 10) {
    throw new TypeError("The approved design contract must lock exactly ten applications.");
  }
  if (!Array.isArray(contract.applications) || contract.applications.length !== 10) {
    throw new TypeError("The approved design contract must contain exactly ten applications.");
  }

  const names = contract.applications.map(item => item?.name);
  if (names.some((name, index) => name !== APPROVED_APPLICATION_NAMES[index])) {
    throw new TypeError("The approved design contract application lineup or order is invalid.");
  }

  const repositories = new Set();
  const accents = new Set();
  for (const app of contract.applications) {
    if (!isRecord(app) || typeof app.repository !== "string" ||
        !/^Brightdesk-[A-Za-z-]+$/.test(app.repository) ||
        typeof app.iconPath !== "string" || !app.iconPath.endsWith(".svg") ||
        typeof app.previewPath !== "string" || !app.previewPath.endsWith(".svg") ||
        !["accent", "accentStrong", "accentSoft"].every(key =>
          typeof app[key] === "string" && /^#[0-9A-Fa-f]{6}$/.test(app[key]))) {
      throw new TypeError("Each approved application must define a repository, SVG assets and valid accent colours.");
    }
    if (repositories.has(app.repository)) {
      throw new TypeError("Approved application repositories must be unique.");
    }
    repositories.add(app.repository);
    accents.add(app.accent.toUpperCase());
  }

  if (accents.size !== 10) {
    throw new TypeError("Each approved application must retain its own distinct accent colour.");
  }

  const colors = contract.sharedDesign?.colors;
  if (!isRecord(colors) ||
      colors.canvas !== "#F3F6FA" ||
      colors.navStart !== "#14233F" ||
      colors.navEnd !== "#0D1930" ||
      colors.surface !== "#FFFFFF") {
    throw new TypeError("Shared shell colours do not match the approved Brightdesk design.");
  }
  const homeExperience = contract.sharedDesign?.homeExperience;
  if (!isRecord(homeExperience) ||
      homeExperience.defaultView !== "app-centre" ||
      homeExperience.allApprovedProductsVisible !== true ||
      homeExperience.persistentReturnNavigation !== "All apps control in the suite sidebar and workspace header" ||
      homeExperience.appCardActions !== "Open each included product directly" ||
      homeExperience.downloadPolicy !== "Show Download only when a verified published installer URL exists; all ten products are currently included in the suite package.") {
    throw new TypeError("The approved home experience must use the first-class app centre, direct Open actions and honest download policy.");
  }

  const typography = contract.sharedDesign?.typography;
  const accessibility = contract.sharedDesign?.accessibility;
  const evidence = contract.sharedDesign?.evidence;
  if (!isRecord(typography) ||
      typeof typography.fontFamily !== "string" ||
      !typography.fontFamily.trim() ||
      typeof typography.hierarchy !== "string" ||
      !typography.hierarchy.trim() ||
      !Array.isArray(accessibility) ||
      accessibility.length === 0 ||
      accessibility.some(rule => typeof rule !== "string" || !rule.trim()) ||
      !isRecord(evidence) ||
      typeof evidence.conceptArtwork !== "string" ||
      !evidence.conceptArtwork.trim() ||
      typeof evidence.screenshots !== "string" ||
      !evidence.screenshots.trim()) {
    throw new TypeError("Typography, accessibility and screenshot evidence requirements must be complete.");
  }

  if (!Array.isArray(contract.portfolioBoundaries.excludedProducts) ||
      !["Outlook", "OneDrive", "Teams"].every(name =>
        contract.portfolioBoundaries.excludedProducts.includes(name))) {
    throw new TypeError("The approved product exclusions must remain explicit.");
  }

  return contract;
}

export function loadApprovedDesignContract({ path = fileURLToPath(CONTRACT_URL) } = {}) {
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error("Unable to load the approved Brightdesk design contract.", { cause: error });
  }
  return validateDesignContract(parsed);
}

export function buildDesignGuidance(contract = loadApprovedDesignContract()) {
  validateDesignContract(contract);
  return Object.freeze({
    contractVersion: contract.contractVersion,
    status: "approved",
    sharedDesign: {
      direction: contract.sharedDesign.direction,
      colors: { ...contract.sharedDesign.colors },
      typography: { ...contract.sharedDesign.typography },
      shell: { ...contract.sharedDesign.shell },
      accessibility: [...contract.sharedDesign.accessibility],
      evidence: { ...contract.sharedDesign.evidence },
      homeExperience: { ...contract.sharedDesign.homeExperience }
    },
    applications: contract.applications.map(({
      name, repository, accent, accentStrong, accentSoft, iconPath, previewPath
    }) => ({
      name, repository, accent, accentStrong, accentSoft, iconPath, previewPath
    })),
    rules: [
      "Preserve the shared light canvas, deep navy navigation and white work surfaces.",
      "Keep the exact product accent and original SVG identity for the target application.",
      "Do not use emoji, Unicode pictographs, initials or generic placeholders as application icons.",
      "Do not invent, rename or add products; the approved lineup contains exactly ten applications.",
      "Treat the suite visual standard and this approved contract as higher priority than generic design suggestions.",
      "Never present concept artwork or a mockup as a screenshot from a running application.",
      "Follow every accessibility and screenshot/evidence requirement in the approved design contract."
    ]
  });
}
