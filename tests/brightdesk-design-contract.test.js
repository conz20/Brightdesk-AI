import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const contract = JSON.parse(await readFile(new URL("../docs/BRIGHTDESK_DESIGN_CONTRACT.json", import.meta.url), "utf8"));

test("Brightdesk-AI mirrors the approved ten-product design contract", () => {
  assert.equal(contract.status, "approved");
  assert.equal(contract.portfolioBoundaries.exactApplicationCount, 10);
  assert.deepEqual(contract.applications.map(app => app.name), [
    "Pages", "Sheets", "Decks", "Notes", "Database", "Forms", "Lists", "Planner", "To Do", "Workspace"
  ]);
  assert.deepEqual(contract.portfolioBoundaries.excludedProducts, ["Outlook", "OneDrive", "Teams"]);
  assert.equal(new Set(contract.applications.map(app => app.accent)).size, 10);
  for (const app of contract.applications) {
    assert.match(app.iconPath, /\.svg$/);
    assert.match(app.accent, /^#[0-9A-F]{6}$/);
    assert.match(app.accentStrong, /^#[0-9A-F]{6}$/);
    assert.match(app.accentSoft, /^#[0-9A-F]{6}$/);
  }
});
