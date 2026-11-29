import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(
  new URL("../.github/workflows/portfolio-rust-validation.yml", import.meta.url),
  "utf8"
);
const readinessStep = workflow
  .split("id: portfolio_access")[1]
  ?.split("\n      - name: Report repository awaiting its application scaffold")[0] ?? "";

test("only repositories without an application package are deferred", () => {
  assert.match(readinessStep, /if \[\[ "\$package_status" == "404" \]\]; then/);
  assert.match(readinessStep, /if \[\[ "\$package_status" != "200" \]\]; then/);
  assert.match(readinessStep, /if \[\[ "\$rust_status" != "200" \]\]; then/);
  assert.doesNotMatch(
    readinessStep,
    /"\$package_status" == "404" \|\| "\$rust_status" == "404"/
  );
});

test("uses exact current repository revisions and matching declared toolchains", () => {
  assert.ok(workflow.includes("project: Brightdesk-Lists\n            ref: e51ee9135c870ab0b4707fe8aa0fbe353517fff4"));
  assert.ok(workflow.includes("project: Brightdesk-Planner\n            ref: 4aafa752a3cb63ccb626af26888a1309daf73ceb\n            node_version: \"24.22.3\"\n            rust_toolchain: \"1.100.1\""));
  assert.ok(workflow.includes("project: Brightdesk-To-Do\n            ref: 49126bf333a8102e465dd886c083d8831248499f\n            node_version: \"24.22.3\"\n            rust_toolchain: \"1.100.1\""));
  assert.ok(workflow.includes("project: Brightdesk-Workspace\n            ref: 6c149bbd8d6f6e6e9b22d493153a5faaa570ffbf\n            node_version: \"24.22.3\"\n            rust_toolchain: \"1.100.1\""));
  assert.ok(workflow.includes("repository: conz20/${{ matrix.project }}"));
  assert.ok(workflow.includes("node-version: ${{ matrix.node_version || '24.22.2' }}"));
  assert.ok(workflow.includes("toolchain: ${{ matrix.rust_toolchain || '1.99.1' }}"));
  assert.doesNotMatch(workflow, /connormolloy12/);
});
