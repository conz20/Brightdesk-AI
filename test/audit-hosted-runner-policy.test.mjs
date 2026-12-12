import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (name) => readFileSync(
  new URL("../.github/workflows/" + name, import.meta.url),
  "utf8"
);

const audit = read("brightdesk-audit.yml");
const rust = read("rust-engine.yml");
const portfolio = read("portfolio-rust-validation.yml");
const embedding = read("qwen-embedding-smoke.yml");
const live = read("qwen-live-smoke.yml");
const readme = read("readme-freshness.yml");

test("routine AI audit and Rust checks use GitHub-hosted Ubuntu and current toolchains", () => {
  for (const workflow of [audit, rust]) {
    assert.match(workflow, /runs-on: ubuntu-latest/);
    assert.doesNotMatch(workflow, /self-hosted/);
    assert.match(workflow, /node-version: ["']?26\.14\.0/);
  }
  assert.match(rust, /toolchain: 1\.100\.1/);
  assert.match(audit, /GITHUB_OWNER: conz20/);
  assert.doesNotMatch(audit, /connormolloy12/);
});

test("portfolio Rust matrix is manual, owner controlled and default off", () => {
  assert.match(portfolio, /workflow_dispatch:/);
  assert.doesNotMatch(portfolio, /^\s*(pull_request|push|schedule):/m);
  assert.match(portfolio, /confirm_included_compute_available/);
  assert.match(portfolio, /default: false/);
  assert.match(portfolio, /inputs\.confirm_included_compute_available == true/);
  assert.match(portfolio, /github\.ref == 'refs\/heads\/main'/);
  assert.match(portfolio, /runs-on: ubuntu-latest/);
  assert.doesNotMatch(portfolio, /self-hosted/);
  assert.match(portfolio, /node-version: ["']?26\.14\.0/);
  assert.match(portfolio, /toolchain: 1\.100\.1/);
});

test("portfolio Rust matrix pins the current main revision of all eleven repositories", () => {
  const expected = [
    ["Brightdesk-Pages", "4d6e3a84393795d467aba97df9a7d7d728861371"],
    ["Brightdesk-Sheets", "d55927d4f50872751d910119f992d7b3305971b9"],
    ["Brightdesk-Decks", "bcb288cd5e0139e8c63c437f0f01f64ae41e0469"],
    ["Brightdesk-Notes", "b51dcc85e23c5b9ea46b7cd62c8a54cbe3048596"],
    ["Brightdesk-Database", "c3dfd027525cab81c511def9037a00d7c08323e0"],
    ["Brightdesk-Forms", "a73c0e49d1f9c4ad0006973894471e8e147cc8e6"],
    ["Brightdesk-Lists", "0b9cd82fa69b16c14ee56e0e15fadce56a6e7e6b"],
    ["Brightdesk-Planner", "0b4ea4b6a4d7b09d81316a622fbef2999d79658c"],
    ["Brightdesk-To-Do", "af8941e66e4c42f1c677a891237ee9491d540fa4"],
    ["Brightdesk-Workspace", "1c290e5df3b8cad43c55527375c6337526d1f20c"],
    ["Brightdesk-suite", "95b21549406bf74d8388e6c1100c38b318fe2eae"]
  ];
  for (const [name, sha] of expected) {
    assert.match(portfolio, new RegExp("project: " + name + "\\s+ref: " + sha));
  }
});

test("optional Qwen smoke tests are manual, owner controlled and default off", () => {
  for (const workflow of [embedding, live]) {
    assert.match(workflow, /workflow_dispatch:/);
    assert.doesNotMatch(workflow, /^\s*(push|pull_request|schedule):/m);
    assert.match(workflow, /confirm_included_compute_available/);
    assert.match(workflow, /default: false/);
    assert.match(workflow, /github\.actor == github\.repository_owner/);
    assert.match(workflow, /github\.ref == 'refs\/heads\/main'/);
    assert.match(workflow, /inputs\.confirm_included_compute_available == true/);
    assert.match(workflow, /runs-on: macos-26/);
    assert.doesNotMatch(workflow, /self-hosted/);
    assert.match(workflow, /node-version: 26\.14\.0/);
    assert.match(workflow, /toolchain: 1\.100\.1/);
  }
});

test("README freshness remains on GitHub-hosted Ubuntu", () => {
  assert.match(readme, /runs-on: ubuntu-latest/);
  assert.doesNotMatch(readme, /self-hosted/);
});
