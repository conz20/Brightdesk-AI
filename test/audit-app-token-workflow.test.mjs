import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { REPOSITORIES } from "../scripts/audit-core.mjs";

const workflow = await readFile(
  new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url),
  "utf8"
);

test("ecosystem audit uses the pinned GitHub App token action with read-only contents access", () => {
  assert.ok(workflow.includes(
    "uses: actions/create-github-app-token@bcd2ba49218906704ab6c1aa796996da409d3eb1"
  ));
  assert.match(workflow, /client-id:\s*\$\{\{\s*vars\.BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID\s*\|\|\s*secrets\.BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID\s*\}\}/);
  assert.match(workflow, /APP_CLIENT_ID:\s*\$\{\{\s*vars\.BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID\s*\|\|\s*secrets\.BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID\s*\}\}/);
  assert.match(workflow, /private-key:\s*\$\{\{\s*secrets\.BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY\s*\}\}/);
  assert.match(workflow, /owner:\s*conz20/);
  assert.match(workflow, /permission-contents:\s*read/);
  assert.match(workflow, /permission-metadata:\s*read/);
  assert.doesNotMatch(workflow, /permission-[a-z-]+:\s*write/);
});

test("ecosystem App token is restricted to the exact 26 non-AI Brightdesk repositories", () => {
  const stepStart = workflow.indexOf("      - name: Create short-lived read-only ecosystem token");
  const stepEnd = workflow.indexOf("      - name: Inspect approved Brightdesk repositories", stepStart);
  assert.notEqual(stepStart, -1, "token creation step must exist");
  assert.ok(stepEnd > stepStart, "token creation must happen before the audit");
  const step = workflow.slice(stepStart, stepEnd);
  const listStart = step.indexOf("repositories: |");
  assert.notEqual(listStart, -1, "token repository allowlist must be a block scalar");
  const listContentStart = step.indexOf("\n", listStart) + 1;
  const permissionsStart = step.indexOf("\n          permission-contents:", listContentStart);
  assert.ok(permissionsStart > listContentStart, "permission settings must follow the allowlist");
  const actual = step.slice(listContentStart, permissionsStart)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const expected = REPOSITORIES
    .filter((repository) => repository.name !== "Brightdesk-AI")
    .map((repository) => repository.name);

  assert.deepEqual(actual, expected);
  assert.equal(actual.length, 26);
  assert.equal(actual.includes("Brightdesk-AI"), false);
});

test("auditor uses the App token only cross-repository and its own token only for Brightdesk-AI", () => {
  assert.match(workflow, /GITHUB_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}/);
  assert.match(
    workflow,
    /BRIGHTDESK_ECOSYSTEM_READ:\s*\$\{\{\s*steps\.ecosystem-token\.outputs\.token\s*\}\}/
  );
  assert.doesNotMatch(workflow, /secrets\.BRIGHTDESK_ECOSYSTEM_READ/);
  assert.match(workflow, /persist-credentials:\s*false/);
});

test("owner setup guide explains missing App installation and keeps private key out of source", async () => {
  const guide = await readFile(
    new URL("../docs/ECOSYSTEM_AUDIT_APP_SETUP.md", import.meta.url),
    "utf8"
  );

  assert.match(guide, /live configuration is not yet verified/i);
  assert.match(guide, /Contents — Read-only/);
  assert.match(guide, /install.*only the 26 repositories/i);
  assert.match(guide, /do not paste it into ChatGPT/i);
  assert.match(guide, /BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID/);
  assert.match(guide, /BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY/);
  assert.match(guide, /is not deleted or changed/i);
  assert.match(guide, /Brightdesk-AI is deliberately excluded/i);
});

test("live 27-repository inventory does not run on pull requests", () => {
  const auditJobStart = workflow.indexOf("\n  audit:\n");
  assert.notEqual(auditJobStart, -1);
  const auditJob = workflow.slice(auditJobStart);

  assert.doesNotMatch(auditJob, /github\.event_name == 'pull_request'/);
  assert.match(auditJob, /github\.event_name == 'schedule'/);
  assert.match(auditJob, /github\.event_name == 'workflow_dispatch'/);
  assert.match(auditJob, /github\.ref == 'refs\/heads\/main'/);
});


test("every cross-repository portfolio validation job uses the short-lived read-only App token", async () => {
  const validation = await readFile(
    new URL("../.github/workflows/portfolio-rust-validation.yml", import.meta.url),
    "utf8"
  );
  const tokenStepTitle = "      - name: Create short-lived read-only ecosystem token";
  const tokenSteps = validation.split(tokenStepTitle).slice(1);
  const expected = REPOSITORIES
    .filter((repository) => repository.name !== "Brightdesk-AI")
    .map((repository) => repository.name);

  assert.equal(tokenSteps.length, 8, "the 11-project matrix and seven shared verification jobs each mint a scoped token");
  assert.equal(
    (validation.match(/token:\s*\$\{\{\s*steps\.ecosystem-token\.outputs\.token\s*\}\}/g) || []).length,
    8,
    "every private repository checkout must use the scoped token"
  );
  assert.match(validation, /vars\.BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID\s*\|\|\s*secrets\.BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID/);
  assert.match(validation, /secrets\.BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY/);
  assert.match(validation, /PORTFOLIO_TOKEN:\s*\$\{\{\s*steps\.ecosystem-token\.outputs\.token\s*\}\}/);
  assert.match(validation, /short-lived GitHub App token was not created/);
  assert.doesNotMatch(validation, /secrets\.BRIGHTDESK_ECOSYSTEM_READ/);

  for (const step of tokenSteps) {
    const listStart = step.indexOf("repositories: |");
    assert.notEqual(listStart, -1, "each App token must declare an explicit repository allowlist");
    const listContentStart = step.indexOf("\n", listStart) + 1;
    const permissionsStart = step.indexOf("\n          permission-contents:", listContentStart);
    assert.ok(permissionsStart > listContentStart, "each App token must explicitly set read permissions");
    const actual = step.slice(listContentStart, permissionsStart)
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    assert.deepEqual(actual, expected);
    assert.match(step, /permission-contents:\s*read/);
    assert.match(step, /permission-metadata:\s*read/);
    assert.doesNotMatch(step, /permission-[a-z-]+:\s*write/);
  }
});

test("portfolio validation checks App credential presence once before launching cross-repository jobs", async () => {
  const validation = await readFile(
    new URL("../.github/workflows/portfolio-rust-validation.yml", import.meta.url),
    "utf8"
  );
  const preflightStart = validation.indexOf("\\n  check-ecosystem-app-configuration:\\n");
  const portfolioStart = validation.indexOf("\\n  validate:\\n");
  assert.ok(preflightStart >= 0, "a shared App credential preflight job must exist");
  assert.ok(portfolioStart > preflightStart, "the preflight must be declared before portfolio jobs");
  const preflight = validation.slice(preflightStart, portfolioStart);

  assert.match(preflight, /APP_CLIENT_ID:\\s*\\$\\{\\{\\s*vars\\.BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID\\s*\\|\\|\\s*secrets\\.BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID\\s*\\}\\}/);
  assert.match(preflight, /APP_PRIVATE_KEY:\\s*\\$\\{\\{\\s*secrets\\.BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY\\s*\\}\\}/);
  assert.match(preflight, /Missing repository Actions variable or secret.*BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID/s);
  assert.match(preflight, /Missing repository Actions secret.*BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY/s);
  assert.doesNotMatch(preflight, /echo[^\\n]*APP_PRIVATE_KEY/);

  assert.equal(
    (validation.match(/^    needs:\\s*check-ecosystem-app-configuration\\s*$/gm) || []).length,
    8,
    "the matrix job and all seven shared-repository jobs must wait for the single preflight"
  );
});
