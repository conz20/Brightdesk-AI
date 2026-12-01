import test from "node:test";
import assert from "node:assert/strict";
import { mapProjectStatus, missingRequiredRepositories } from "../scripts/project-board-monitor.mjs";

test("new open issues and pull requests receive the matching initial Status", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false }), "In review");
});

test("closed issues and merged or closed pull requests move to Done", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED" }), "Done");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: true }), "Done");
});

test("reopened work moves back from Done to an active Status", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Done" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, currentStatus: "Done" }), "In progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, currentStatus: "Done" }), "In review");
});

test("active manual Status selections are preserved", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", currentStatus: "In progress" }), null);
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", currentStatus: "Done" }), null);
});

test("repository inventory must include all 29 approved Brightdesk repositories", () => {
  const present = ["Brightdesk-suite", "Brightdesk-AI", "Brightdesk-Pages"];
  assert.ok(missingRequiredRepositories(present).includes("Brightdesk-Resource-Delivery"));
  assert.ok(missingRequiredRepositories(present).includes("Brightdesk-Archives"));
  assert.equal(missingRequiredRepositories(present).length, 26);
});
