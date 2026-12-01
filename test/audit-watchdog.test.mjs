import test from "node:test";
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

test("allows a bounded recovery after a failed scheduled audit", () => {
  const runs = [at("2026-12-02T00:00:00Z")];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T01:00:00Z"), trigger: "workflow_run" }).action, "dispatch");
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

test("stops after two workflow-dispatch recovery attempts in one Sydney day", () => {
  const runs = [
    at("2026-12-02T00:00:00Z"),
    at("2026-12-02T00:10:00Z", "workflow_dispatch"),
    at("2026-12-02T00:20:00Z", "workflow_dispatch")
  ];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T01:00:00Z"), trigger: "workflow_run" }).action, "limit");
});

test("recovers a main-branch run that stays queued beyond the stale threshold", () => {
  const runs = [at("2026-12-02T00:00:00Z", "schedule", "queued", null)];
  assert.equal(decideAuditRecovery({
    runs,
    now: new Date("2026-12-02T02:00:00Z"),
    trigger: "watchdog_schedule"
  }).action, "dispatch");
});

test("does not accept a successful workflow when the actual audit job was skipped", () => {
  const runs = [{ ...at("2026-12-02T00:00:00Z", "schedule", "completed", "success"), audit_job_conclusion: "skipped" }];
  assert.equal(decideAuditRecovery({ runs, now: new Date("2026-12-02T01:00:00Z"), trigger: "workflow_run" }).action, "dispatch");
});
