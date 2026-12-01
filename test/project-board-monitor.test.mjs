import test from "node:test";
import assert from "node:assert/strict";
import { mapProjectStatus, missingRequiredRepositories, missingRequiredStatuses, unexpectedBrightdeskRepositories, unexpectedProjectStatuses, selectBrightdeskRepositories } from "../scripts/project-board-monitor.mjs";

test("new open issues and pull requests receive the matching initial Status", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true }), "In Progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false }), "In Review");
});

test("closed issues and merged or closed pull requests move to Done", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED" }), "Done");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "CLOSED", merged: true }), "Done");
});

test("reopened work moves back from Done to an active Status", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Done" }), "Backlog");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: true, currentStatus: "Done" }), "In Progress");
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", isDraft: false, currentStatus: "Done" }), "In Review");
});

test("active manual Status selections are preserved", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready" }), null);
  assert.equal(mapProjectStatus({ type: "PullRequest", state: "OPEN", currentStatus: "In Progress" }), null);
  assert.equal(mapProjectStatus({ type: "Issue", state: "CLOSED", currentStatus: "Done" }), null);
});

test("repository inventory must include all 29 approved Brightdesk repositories", () => {
  const present = ["Brightdesk-suite", "Brightdesk-AI", "Brightdesk-Pages"];
  assert.ok(missingRequiredRepositories(present).includes("Brightdesk-Resource-Delivery"));
  assert.ok(missingRequiredRepositories(present).includes("Brightdesk-Archives"));
  assert.equal(missingRequiredRepositories(present).length, 26);
});

test("Project #4 requires the exact five Status options", () => {
  assert.deepEqual(missingRequiredStatuses(["Backlog", "Ready", "In Progress", "In Review", "Done"]), []);
  assert.deepEqual(missingRequiredStatuses(["Backlog", "In progress", "In review", "Done"]), ["Ready", "In Progress", "In Review"]);
});

test("the Ready status is preserved as an active manual selection", () => {
  assert.equal(mapProjectStatus({ type: "Issue", state: "OPEN", currentStatus: "Ready" }), null);
});

test("Project #4 inventory rejects unapproved extra Brightdesk repositories", () => {
  assert.deepEqual(unexpectedBrightdeskRepositories(["Brightdesk-AI", "Brightdesk-New-Experimental"]), ["Brightdesk-New-Experimental"]);
  assert.deepEqual(unexpectedBrightdeskRepositories(["Brightdesk-AI", "Brightdesk-Pages"]), []);
});

test("Project #4 Status validation rejects unapproved extra options", () => {
  assert.deepEqual(unexpectedProjectStatuses(["Backlog", "Ready", "In Progress", "In Review", "Done"]), []);
  assert.deepEqual(unexpectedProjectStatuses(["Backlog", "Ready", "In Progress", "In Review", "Done", "On Hold"]), ["On Hold"]);
});

test("Project #4 inventory ignores unrelated repositories outside the Brightdesk portfolio", () => {
  const installed = [
    { name: "Brightdesk-AI" },
    { name: "Brightdesk-Pages" },
    { name: "Other-Project" },
    { name: "Personal-Playground" }
  ];
  assert.deepEqual(selectBrightdeskRepositories(installed).map((repository) => repository.name), ["Brightdesk-AI", "Brightdesk-Pages"]);
});
