import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadApprovedDesignContract, buildDesignGuidance, validateDesignContract } from "../scripts/design-contract.mjs";

test("private AI loads the approved ten-product design contract", () => {
  const contract = loadApprovedDesignContract();
  assert.equal(contract.status, "approved");
  assert.equal(contract.portfolioBoundaries.exactApplicationCount, 10);
  assert.deepEqual(contract.applications.map(item => item.name), [
    "Pages", "Sheets", "Decks", "Notes", "Database", "Forms", "Lists", "Planner", "To Do", "Workspace"
  ]);
  assert.equal(new Set(contract.applications.map(item => item.repository)).size, 10);
});

test("design guidance includes shared shell tokens and all ten original product accents", () => {
  const guidance = buildDesignGuidance(loadApprovedDesignContract());
  const approved = loadApprovedDesignContract();
  assert.equal(guidance.contractVersion, "1.0.0");
  assert.equal(guidance.sharedDesign.direction, approved.sharedDesign.direction);
  assert.equal(guidance.sharedDesign.colors.navStart, "#14233F");
  assert.equal(guidance.sharedDesign.colors.canvas, "#F3F6FA");
  assert.equal(guidance.sharedDesign.typography.hierarchy, approved.sharedDesign.typography.hierarchy);
  assert.deepEqual(guidance.sharedDesign.accessibility, approved.sharedDesign.accessibility);
  assert.deepEqual(guidance.sharedDesign.evidence, approved.sharedDesign.evidence);
  assert.equal(guidance.applications.length, 10);
  assert.equal(guidance.applications[0].iconPath, "src/assets/icons/pages.svg");
  assert.equal(guidance.applications[0].previewPath, "assets/previews/pages-workspace.svg");
  assert.ok(guidance.sharedDesign.accessibility.length >= 3);
  assert.match(guidance.sharedDesign.evidence.conceptArtwork, /not a running-app screenshot/i);
  assert.equal(new Set(guidance.applications.map(item => item.accent)).size, 10);
  assert.ok(guidance.rules.some(rule => /do not invent, rename or add products/i.test(rule)));
});

test("design contract rejects an unapproved or incomplete product lineup", () => {
  const contract = loadApprovedDesignContract();
  assert.throws(() => validateDesignContract({...contract, applications:contract.applications.slice(0,9)}), /exactly ten/i);
  assert.throws(() => validateDesignContract({...contract, status:"draft"}), /approved/i);
});


test("design contract rejects missing accessibility and screenshot evidence requirements", () => {
  const contract = loadApprovedDesignContract();
  assert.throws(() => validateDesignContract({
    ...contract,
    sharedDesign: { ...contract.sharedDesign, accessibility: [] }
  }), /Typography, accessibility and screenshot evidence/i);
  assert.throws(() => validateDesignContract({
    ...contract,
    sharedDesign: { ...contract.sharedDesign, evidence: null }
  }), /Typography, accessibility and screenshot evidence/i);
});

test("AI design mirror is a local copy of the canonical suite contract schema", async () => {
  const contract = loadApprovedDesignContract();
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.match(readme, /BRIGHTDESK_DESIGN_CONTRACT\.json/);
  assert.equal(contract.sourceOfTruth, "https://github.com/connormolloy12/Brightdesk-suite/blob/fix/all-ten-products-after-upgrade/docs/BRIGHTDESK_DESIGN_CONTRACT.json");
});


test("the private AI design mirror carries the canonical Suite home experience", () => {
  const expected = {
    defaultView: "app-centre",
    allApprovedProductsVisible: true,
    persistentReturnNavigation: "All apps control in the suite sidebar and workspace header",
    appCardActions: "Open each included product directly",
    downloadPolicy: "Show Download only when a verified published installer URL exists; all ten products are currently included in the suite package."
  };
  const contract = loadApprovedDesignContract();
  const guidance = buildDesignGuidance(contract);
  assert.deepEqual(contract.sharedDesign.homeExperience, expected);
  assert.deepEqual(guidance.sharedDesign.homeExperience, expected);
});

test("the approved design contract rejects incomplete or misleading home behaviour", () => {
  const contract = loadApprovedDesignContract();
  assert.throws(() => validateDesignContract({
    ...contract,
    sharedDesign: { ...contract.sharedDesign, homeExperience: undefined }
  }), /home experience/i);
  assert.throws(() => validateDesignContract({
    ...contract,
    sharedDesign: {
      ...contract.sharedDesign,
      homeExperience: {
        ...contract.sharedDesign.homeExperience,
        defaultView: "workspace"
      }
    }
  }), /home experience/i);
  assert.throws(() => validateDesignContract({
    ...contract,
    sharedDesign: {
      ...contract.sharedDesign,
      homeExperience: {
        ...contract.sharedDesign.homeExperience,
        appCardActions: "Install"
      }
    }
  }), /home experience/i);
});
