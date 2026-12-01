import test from "node:test";
import assert from "node:assert/strict";
import { mapProjectStatus, summarizeWorkflowText } from "../scripts/portfolio-monitor.mjs";

test("workflow inspection detects unpinned actions and self-hosted runners", () => {
  const result = summarizeWorkflowText([
    "name: sample",
    "permissions:",
    "  contents: read",
    "jobs:",
    "  check:",
    "    runs-on: self-hosted",
    "    steps:",
    "      - uses: actions/checkout@v4",
    "      - uses: actions/setup-node@0123456789012345678901234567890123456789"
  ].join("\n"));

  assert.equal(result.declaresPermissions, true);
  assert.equal(result.usesSelfHostedRunner, true);
  assert.equal(result.usesPullRequestTarget, false);
  assert.deepEqual(result.unpinnedActions, ["actions/checkout@v4"]);
});

test("workflow inspection detects missing permissions and pull_request_target", () => {
  const result = summarizeWorkflowText([
    "on:",
    "  pull_request_target:",
    "jobs:",
    "  build:",
    "    runs-on: ubuntu-latest"
  ].join("\n"));

  assert.equal(result.declaresPermissions, false);
  assert.equal(result.usesSelfHostedRunner, false);
  assert.equal(result.usesPullRequestTarget, true);
});

test("new open issues and draft pull requests enter the correct project status", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false }), "In review");
});

test("completed items become Done and reopened items leave Done", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED" }), "Done");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: true }), "Done");
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Done" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, currentStatus: "Done" }), "In review");
});

test("active items keep their manually selected project status", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, currentStatus: "In progress" }), null);
});
