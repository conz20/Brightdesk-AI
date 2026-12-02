import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { decideAuditRecovery } from "../scripts/audit-watchdog.mjs";

const at = (date, event = "schedule", status = "completed", conclusion = "failure") => ({
  created_at: date,
  event,
  status,
  conclusion,
  head_branch: "main"
});

test("does not dispatch while today's main audit is still queued or running", () => {
  const runs = [at("2026-12-02T00:00:00Z", "schedule", "in_progress", null)];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T01:00:00Z"), trigger: "workflow_run" }).action, "wait");
});

test("does not dispatch after a successful audit today", () => {
  const runs = [{ ...at("2026-12-02T00:00:00Z", "schedule", "completed", "success"), audit_job_conclusion: "success" }];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T01:00:00Z"), trigger: "workflow_run" }).action, "complete");
});

test("does not automatically repeat a completed failed audit", () => {
  const runs = [at("2026-12-02T00:00:00Z")];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T01:00:00Z"), trigger: "workflow_run" }).action, "blocked");
});

test("a completed inventory failure is blocked on the scheduled watchdog too", () => {
  const runs = [at("2026-12-02T00:00:00Z", "schedule", "completed", "failure")];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T01:00:00Z"), trigger: "watchdog_schedule" }).action, "blocked");
});

test("allows the watchdog to recover a daily schedule that never created a run", () => {
  assert.equal(decideAuditRecovery({ runs: [], now: new Date("2026-12-02T00:30:00Z"), trigger: "watchdog_schedule" }).action, "dispatch");
});

test("does not dispatch for an unrelated pull-request workflow completion", () => {
  const runs = [at("2026-12-02T00:00:00Z", "pull_request")];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T01:00:00Z"), trigger: "workflow_run" }).action, "skip");
});

test("ignores runs from the previous Sydney calendar day", () => {
  const runs = [at("2026-12-01T12:59:00Z")];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T00:01:00Z"), trigger: "watchdog_schedule" }).action, "dispatch");
});

test("stops after two stale workflow-dispatch recovery attempts in one Sydney day", () => {
  const runs = [
    at("2026-12-02T00:00:00Z", "schedule", "queued", null),
    at("2026-12-02T00:10:00Z", "workflow_dispatch", "queued", null),
    at("2026-12-02T00:20:00Z", "workflow_dispatch", "queued", null)
  ];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T02:00:00Z"), trigger: "workflow_run" }).action, "limit");
});

test("recovers a main-branch run that stays queued beyond the stale threshold", () => {
  const runs = [at("2026-12-02T00:00:00Z", "schedule", "queued", null)];
  assert.equal(decideAuditRecovery({
    runs,
    now: new Date("2026-12-02T02:00:00Z"),
    trigger: "watchdog_schedule"
  }).action, "dispatch");
});

test("blocks a completed workflow when the actual audit job was skipped", () => {
  const runs = [{ ...at("2026-12-02T00:00:00Z", "schedule", "completed", "success"), audit_job_conclusion: "skipped" }];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T01:00:00Z"), trigger: "workflow_run" }).action, "blocked");
});


test("daily portfolio audit uses Sydney local time away from the top of the hour", () => {
  const workflow = readFileSync(new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url), "utf8");
  const watchdog = readFileSync(new URL("../.github/workflows/audit-watchdog.yml", import.meta.url), "utf8");
  assert.match(workflow, /cron: "13 8 \* \* \*"[\s\S]*?timezone: "Australia\/Sydney"/);
  assert.match(watchdog, /cron: "17 9,10,11 \* \* \*"[\s\S]*?timezone: "Australia\/Sydney"/);
});

test("pull requests run the test suite but do not scan all 29 repositories", () => {
  const workflow = readFileSync(new URL("../.github/workflows/brightdesk-audit.yml", import.meta.url), "utf8");
  const auditJob = workflow.split("\n  audit:\n")[1] ?? "";
  assert.doesNotMatch(auditJob, /github\.event_name == 'pull_request'/);
  assert.match(auditJob, /github\.event_name == 'schedule'/);
  assert.match(auditJob, /github\.event_name == 'workflow_dispatch'/);
  const unitTests = workflow.split("\n  test:\n")[1]?.split("\n  audit:\n")[0] ?? "";
  assert.match(unitTests, /github\.event_name == 'pull_request'/);
  assert.match(unitTests, /run: npm test/);
});
