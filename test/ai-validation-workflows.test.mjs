import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (name) => readFile(new URL("../.github/workflows/" + name, import.meta.url), "utf8");

for (const name of ["brightdesk-ai-validation.yml", "brightdesk-ai-test-coverage-validation.yml"]) {
  test(name + " validates the private AI repository without external credentials", async () => {
    const workflow = await read(name);
    assert.match(workflow, /repository: connormolloy12\/Brightdesk-AI/);
    assert.match(workflow, /ref: main/);
    assert.match(workflow, /token: \$\{\{ github\.token \}\}/);
    assert.match(workflow, /node:24\.22\.2-bookworm-slim node --test/);
    assert.match(workflow, /--network none/);
    assert.match(workflow, /--read-only/);
    assert.match(workflow, /persist-credentials: false/);
    assert.doesNotMatch(workflow, /BRIGHTDESK_APP_PRIVATE_KEY|BRIGHTDESK_APP_ID|steps\.credentials|steps\.app-token/);
  });
}
