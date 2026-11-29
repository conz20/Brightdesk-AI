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
  assert.match(workflow, /project: Brightdesk-Lists\\s+ref: e51ee9135c870ab0b4707fe8aa0fbe353517fff4/);
  assert.match(workflow, /project: Brightdesk-Planner\\s+ref: 4aafa752a3cb63ccb626af26888a1309daf73ceb\\s+node_version: "24\\.22\\.3"\\s+rust_toolchain: "1\\.100\\.1"/);
  assert.match(workflow, /project: Brightdesk-To-Do\\s+ref: 49126bf333a8102e465dd886c083d8831248499f\\s+node_version: "24\\.22\\.3"\\s+rust_toolchain: "1\\.100\\.1"/);
  assert.match(workflow, /project: Brightdesk-Workspace\\s+ref: 6c149bbd8d6f6e6e9b22d493153a5faaa570ffbf\\s+node_version: "24\\.22\\.3"\\s+rust_toolchain: "1\\.100\\.1"/);
  assert.match(workflow, /repository: conz20\\/\\$\\{\\{ matrix\\.project \\}\\}/);
  assert.doesNotMatch(workflow, /connormolloy12/);
  assert.match(workflow, /matrix\\.node_version \\|\\| '24\\.22\\.2'/);
  assert.match(workflow, /matrix\\.rust_toolchain \\|\\| '1\\.99\\.1'/);
});
