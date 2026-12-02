import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OWNER = "conz20";
const REPOSITORY = "Brightdesk-AI";
const WORKFLOW = "brightdesk-audit.yml";
const TIME_ZONE = "Australia/Sydney";
const MAX_RECOVERY_DISPATCHES_PER_DAY = 2;
const STALE_RUN_AFTER_MS = 90 * 60 * 1000;

function sydneyDateKey(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new TypeError("A valid date is required");
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

/**
 * Decide whether a missing or failed daily main-branch audit needs a recovery.
 * Only today's main-branch schedule/workflow_dispatch runs are considered.
 */
export function decideAuditRecovery({ runs, now = new Date(), trigger = "watchdog_schedule" }) {
  if (!Array.isArray(runs)) throw new TypeError("runs must be an array");
  if (!["watchdog_schedule", "workflow_run"].includes(trigger)) {
    throw new TypeError("trigger must be watchdog_schedule or workflow_run");
  }

  const nowDate = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(nowDate.getTime())) throw new TypeError("A valid current date is required");
  const today = sydneyDateKey(nowDate);
  const todaysRuns = runs.filter((run) => {
    if (!run || run.head_branch !== "main") return false;
    if (!["schedule", "workflow_dispatch"].includes(run.event)) return false;
    if (typeof run.created_at !== "string") return false;
    return sydneyDateKey(run.created_at) === today;
  });

  if (trigger === "workflow_run" && todaysRuns.length === 0) {
    return { action: "skip", reason: "The completed workflow was not today's main-branch audit cycle." };
  }
  const staleActiveRuns = todaysRuns.filter((run) =>
    ["queued", "in_progress"].includes(run.status) &&
    typeof run.created_at === "string" &&
    nowDate.getTime() - new Date(run.created_at).getTime() >= STALE_RUN_AFTER_MS
  );
  const recentActiveRuns = todaysRuns.filter((run) =>
    ["queued", "in_progress"].includes(run.status) && !staleActiveRuns.includes(run)
  );
  if (recentActiveRuns.length) {
    return { action: "wait", reason: "Today's main-branch audit is still queued or running and is not yet stale." };
  }
  if (todaysRuns.some((run) =>
    run.status === "completed" &&
    run.conclusion === "success" &&
    run.audit_job_conclusion === "success"
  )) {
    return { action: "complete", reason: "A successful main-branch audit already exists for today." };
  }

  const completedRuns = todaysRuns.filter((run) => run.status === "completed");
  if (completedRuns.length) {
    return {
      action: "blocked",
      reason: "A completed main-branch audit did not pass the full inventory gate. Automatic retries are disabled for completed failures; inspect the audit report and correct the underlying issue before manually dispatching another cycle."
    };
  }

  const dispatchAttempts = todaysRuns.filter((run) => run.event === "workflow_dispatch").length;
  if (dispatchAttempts >= MAX_RECOVERY_DISPATCHES_PER_DAY) {
    return { action: "limit", reason: "The daily limit of two recovery dispatches has been reached." };
  }

  return {
    action: "dispatch",
    reason: todaysRuns.length === 0
      ? "No main-branch audit run exists for today."
      : staleActiveRuns.length
        ? "Today's main-branch audit remained queued or running for more than 90 minutes."
        : "Today's main-branch audit did not complete successfully."
  };
}

export async function runAuditWatchdog({ env = process.env, fetchImpl = fetch, now = new Date() } = {}) {
  const token = env.GITHUB_TOKEN || "";
  if (!token) throw new Error("GITHUB_TOKEN is required for the read-and-dispatch watchdog.");
  const trigger = env.GITHUB_EVENT_NAME === "workflow_run" ? "workflow_run" : "watchdog_schedule";
  const api = "https://api.github.com/repos/" + OWNER + "/" + REPOSITORY;
  const response = await fetchImpl(api + "/actions/workflows/" + WORKFLOW + "/runs?branch=main&per_page=100", {
    headers: {
      accept: "application/vnd.github+json",
      authorization: "Bearer " + token,
      "x-github-api-version": "2022-11-28",
      "user-agent": "Brightdesk-AI-daily-audit-watchdog"
    },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error("Could not read Brightdesk audit workflow history (HTTP " + response.status + ").");
  const payload = await response.json();
  if (!Array.isArray(payload.workflow_runs)) throw new Error("GitHub returned an invalid workflow-run list.");

  const today = sydneyDateKey(now);
  const relevantRuns = payload.workflow_runs.filter((run) =>
    run &&
    run.head_branch === "main" &&
    ["schedule", "workflow_dispatch"].includes(run.event) &&
    typeof run.created_at === "string" &&
    sydneyDateKey(run.created_at) === today
  );
  for (const run of relevantRuns) {
    if (run.status !== "completed" || run.conclusion !== "success") continue;
    const jobsResponse = await fetchImpl(api + "/actions/runs/" + run.id + "/jobs?per_page=100", {
      headers: {
        accept: "application/vnd.github+json",
        authorization: "Bearer " + token,
        "x-github-api-version": "2022-11-28",
        "user-agent": "Brightdesk-AI-daily-audit-watchdog"
      },
      signal: AbortSignal.timeout(30000)
    });
    if (!jobsResponse.ok) {
      throw new Error("Could not verify audit job evidence for workflow run " + run.id + " (HTTP " + jobsResponse.status + ").");
    }
    const jobsPayload = await jobsResponse.json();
    if (!Array.isArray(jobsPayload.jobs)) throw new Error("GitHub returned an invalid job list for workflow run " + run.id + ".");
    const auditJob = jobsPayload.jobs.find((job) => job.name === "Read-only repository inventory");
    run.audit_job_conclusion = auditJob?.conclusion || "missing";
  }

  const decision = decideAuditRecovery({ runs: relevantRuns, now, trigger });
  if (decision.action !== "dispatch") {
    return { ...decision, dispatched: false };
  }

  const dispatchResponse = await fetchImpl(api + "/actions/workflows/" + WORKFLOW + "/dispatches", {
    method: "POST",
    headers: {
      accept: "application/vnd.github+json",
      authorization: "Bearer " + token,
      "content-type": "application/json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "Brightdesk-AI-daily-audit-watchdog"
    },
    body: JSON.stringify({ ref: "main", inputs: { recovery: "true" } }),
    signal: AbortSignal.timeout(30000)
  });
  if (dispatchResponse.status !== 204) {
    const detail = await dispatchResponse.text().catch(() => "");
    throw new Error("Audit recovery dispatch failed (HTTP " + dispatchResponse.status + "). " + detail.slice(0, 500));
  }
  return { ...decision, dispatched: true };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  runAuditWatchdog().then((result) => {
    console.log("Daily audit watchdog: " + result.action + ". " + result.reason);
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : "Daily audit watchdog failed.");
    process.exitCode = 1;
  });
}
