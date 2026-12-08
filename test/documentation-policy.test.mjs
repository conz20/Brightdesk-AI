import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [workflow, security, codeowners] = await Promise.all([
  readFile(new URL("../.github/workflows/readme-freshness.yml", import.meta.url), "utf8"),
  readFile(new URL("../SECURITY.md", import.meta.url), "utf8"),
  readFile(new URL("../CODEOWNERS", import.meta.url), "utf8")
]);

test("documentation guard runs on an ephemeral GitHub-hosted runner", () => {
  assert.match(workflow, /runs-on: ubuntu-latest/);
  assert.doesNotMatch(workflow, /self-hosted/);
});

test("implementation changes require both README and SECURITY updates", () => {
  assert.match(workflow, /readme_changed=false/);
  assert.match(workflow, /security_changed=false/);
  assert.match(workflow, /implementation_changed=false/);
  assert.match(workflow, /README\.md/);
  assert.match(workflow, /SECURITY\.md/);
  assert.match(workflow, /implementation_changed.*readme_changed/s);
  assert.match(workflow, /implementation_changed.*security_changed/s);
});

test("AI-assisted changes require updated documentation and owner review", () => {
  assert.ok(security.includes("README.md and SECURITY.md in the same pull request"));
  assert.ok(security.includes("must never approve its own changes"));
  assert.ok(security.includes("must never merge or publish its own work"));
  assert.match(codeowners, /\* @conz20/);
});

test("Archive assistance is read-only and requires explicit owner approval", () => {
  assert.ok(security.includes("Brightdesk-Archives assistance boundary"));
  assert.ok(security.includes("never access, disclose, or transmit Archive backup tokens"));
  assert.ok(security.includes("must not write Archive refs"));
  assert.ok(security.includes("explicit owner approval"));
});

test("README records the live 29-repository scope, visibility split, and exactly-ten customer products", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.match(readme, /29 repositories/);
  assert.match(readme, /13 public and 16 private/);
  assert.match(readme, /28 working repositories excluding Brightdesk-Archives/);
  assert.match(readme, /Brightdesk-Resource-Delivery/);
  assert.match(readme, /Exactly 10 customer applications/);
  assert.match(readme, /Brightdesk-Archives/);
  assert.match(readme, /not finished/i);
  assert.match(readme, /every open pull request/);
  assert.match(readme, /exact head\/base commit SHAs/);
});
