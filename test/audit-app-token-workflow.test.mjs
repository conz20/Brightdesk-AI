import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { REPOSITORIES } from "../scripts/audit-core.mjs";

const workflow = await readFile(
  new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url),
  "utf8"
);

test("ecosystem audit uses the pinned GitHub App token action with read-only permissions", () => {
  assert.ok(workflow.includes(
    "uses: actions/create-github-app-token@bcd2ba49218906704ab6c1aa796996da409d3eb1"
  ));
  assert.match(workflow, /client-id:\s*\$\{\{\s*vars\.BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID\s*\}\}/);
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
  const match = step.match(/repositories:\s*\|\s*\n((?:\s{14}[A-Za-z0-9.-]+\s*\n)+)/);
  assert.ok(match, "token repository allowlist must be a block scalar");

  const actual = match[1].split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const expected = REPOSITORIES
    .filter(repository => repository.name !== "Brightdesk-AI")
    .map(repository => repository.name);

  assert.deepEqual(actual, expected);
  assert.equal(actual.length, 26);
  assert.equal(actual.includes("Brightdesk-AI"), false);
});

test("auditor uses the short-lived App token only cross-repository and keeps its own repo on GITHUB_TOKEN", () => {
  assert.match(workflow, /GITHUB_TOKEN:\s*\$\{\{\s*github\.token\s*\}\}/);
  assert.match(
    workflow,
    /BRIGHTDESK_ECOSYSTEM_READ:\s*\$\{\{\s*steps\.ecosystem-token\.outputs\.token\s*\}\}/
  );
  assert.doesNotMatch(workflow, /secrets\.BRIGHTDESK_ECOSYSTEM_READ/);
  assert.match(workflow, /persist-credentials:\s*false/);
});

test("owner setup guide explains the missing App installation and keeps the private key out of source", async () => {
  const guide = await readFile(
    new URL("../docs/ECOSYSTEM_AUDIT_APP_SETUP.md", import.meta.url),
    "utf8"
  );

  assert.match(guide, /has not been created or installed/i);
  assert.match(guide, /Contents — Read-only/);
  assert.match(guide, /Install the App on only the 26 repositories/i);
  assert.match(guide, /do not paste it into ChatGPT/i);
  assert.match(guide, /BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID/);
  assert.match(guide, /BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY/);
  assert.match(guide, /not deleted or changed/i);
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

test("audit workflow concurrency is isolated per Git ref", () => {
  assert.match(workflow, /group:\\s*brightdesk-ecosystem-audit-\\$\\{\\{\\s*github\\.ref\\s*\\}\\}/);
});
