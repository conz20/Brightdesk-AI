import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createAutonomyTaskJournal } from "../scripts/autonomy-task-journal.mjs";

const task = {
  id: "suite-navigation-001",
  repository: "Brightdesk-suite",
  ref: "main",
  title: "Improve navigation accessibility",
  objective: "Ensure each navigation control has a meaningful accessible name.",
  context: "Keep the existing keyboard behavior.",
  acceptanceCriteria: [
    "Every navigation control has an accessible name",
    "Keyboard navigation remains unchanged"
  ],
  allowedPaths: ["src/renderer/navigation.js"]
};

async function setup(t, { clock, idFactory } = {}) {
  const directory = await mkdtemp(join(tmpdir(), "brightdesk-task-journal-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  let now = 1_000_000;
  let counter = 0;
  const journal = createAutonomyTaskJournal({
    statePath: join(directory, "queue.json"),
    now: clock ?? (() => now),
    idFactory: idFactory ?? (() => "lease-token-" + (++counter))
  });
  return {
    journal,
    advance(ms) { now += ms; },
    directory,
    statePath: join(directory, "queue.json")
  };
}

test("accepts every current and future repository name beneath the fixed conz20 owner", async t => {
  const { journal } = await setup(t);
  const repositories = [
    "Brightdesk-suite", "Brightdesk-Pages", "Brightdesk-Sheets",
    "Brightdesk-Decks", "Brightdesk-Notes", "Brightdesk-Database",
    "Brightdesk-Forms", "Brightdesk-AI", "Brightdesk-Lists",
    "Brightdesk-Planner", "Brightdesk-To-Do", "Brightdesk-Workspace",
    "Brightdesk-Fonts", "Brightdesk-Localization", "Brightdesk-Engine",
    "Brightdesk-Design-System", "Brightdesk-Common-Libs",
    "Brightdesk-Common-Actions", "Brightdesk-Developer-Tools",
    "Brightdesk-Extensions", "Brightdesk-Wiki", "Brightdesk-Release-Tools",
    "Brightdesk-Services", "Brightdesk-Type-Preview", "Brightdesk-Assets",
    "Brightdesk-Printing", "Brightdesk-Voice", "Future-Private-Repo"
  ];

  for (const [index, repository] of repositories.entries()) {
    await journal.enqueue({ ...task, id: "owner-repo-" + index, repository });
  }

  const snapshot = await journal.getSnapshot();
  assert.equal(snapshot.tasks.length, repositories.length);
  assert.deepEqual(snapshot.tasks.map(record => record.task.repository), repositories);
});

test("rejects repository names that could escape the fixed conz20 owner", async t => {
  const { journal } = await setup(t);
  const invalidRepositories = [
    "another-owner/private-repo",
    "../Brightdesk-Voice",
    "Brightdesk-AI?ref=main",
    "repository name with spaces",
    ""
  ];

  for (const [index, repository] of invalidRepositories.entries()) {
    await assert.rejects(
      journal.enqueue({ ...task, id: "invalid-repo-" + index, repository }),
      error => error.code === "INVALID_QUEUE_TASK"
    );
  }
});

test("persists a task and treats a repeated identical enqueue as idempotent", async t => {
  const { journal, statePath } = await setup(t);
  const first = await journal.enqueue(task);
  const duplicate = await journal.enqueue({ ...task });

  assert.equal(first.state, "pending");
  assert.equal(first.attempts, 0);
  assert.equal(duplicate.duplicate, true);
  assert.equal(duplicate.taskId, task.id);

  const restarted = createAutonomyTaskJournal({ statePath });
  const snapshot = await restarted.getSnapshot();
  assert.equal(snapshot.tasks.length, 1);
  assert.equal(snapshot.tasks[0].task.id, task.id);
  assert.equal(snapshot.tasks[0].state, "pending");
});

test("rejects reuse of a task ID with different task contents", async t => {
  const { journal } = await setup(t);
  await journal.enqueue(task);
  await assert.rejects(
    journal.enqueue({ ...task, objective: "A different objective." }),
    error => error.code === "TASK_ID_CONFLICT"
  );
});

test("rejects source content, credentials and unapproved task fields before persistence", async t => {
  const { journal } = await setup(t);
  for (const extra of [
    { sourceFiles: [{ path: "src/a.js", content: "private source" }] },
    { githubToken: "must-not-be-stored" },
    { dataClass: "public" },
    { command: "npm run release" }
  ]) {
    await assert.rejects(
      journal.enqueue({ ...task, ...extra }),
      error => error.code === "INVALID_QUEUE_TASK"
    );
  }
  assert.equal((await journal.getSnapshot()).tasks.length, 0);
});

test("claims pending work with a time-limited worker lease and advances only allowed states", async t => {
  const { journal } = await setup(t);
  await journal.enqueue(task);

  const claimed = await journal.claim({ workerId: "worker-01", leaseDurationMs: 30_000 });
  assert.equal(claimed.state, "claimed");
  assert.equal(claimed.lease.workerId, "worker-01");
  assert.ok(claimed.leaseToken);
  assert.equal(claimed.attempts, 1);

  const pinned = await journal.transition({
    taskId: task.id,
    workerId: "worker-01",
    leaseToken: claimed.leaseToken,
    nextState: "source-pinned",
    evidence: { sourceCommit: "a".repeat(40) }
  });
  assert.equal(pinned.state, "source-pinned");
  assert.equal(pinned.history.at(-1).evidence.sourceCommit, "a".repeat(40));

  const proposed = await journal.transition({
    taskId: task.id,
    workerId: "worker-01",
    leaseToken: claimed.leaseToken,
    nextState: "proposed",
    evidence: { patchSha256: "b".repeat(64) }
  });
  assert.equal(proposed.state, "proposed");
});

test("rejects impossible state transitions", async t => {
  const { journal } = await setup(t);
  await journal.enqueue(task);
  const claimed = await journal.claim({ workerId: "worker-01", leaseDurationMs: 30_000 });

  await assert.rejects(
    journal.transition({
      taskId: task.id,
      workerId: "worker-01",
      leaseToken: claimed.leaseToken,
      nextState: "draft-pr-created"
    }),
    error => error.code === "INVALID_TASK_TRANSITION"
  );
});

test("rejects a wrong worker or lease token", async t => {
  const { journal } = await setup(t);
  await journal.enqueue(task);
  const claimed = await journal.claim({ workerId: "worker-01", leaseDurationMs: 30_000 });

  for (const attempt of [
    { workerId: "worker-02", leaseToken: claimed.leaseToken },
    { workerId: "worker-01", leaseToken: "not-the-lease" }
  ]) {
    await assert.rejects(
      journal.transition({
        taskId: task.id,
        ...attempt,
        nextState: "source-pinned"
      }),
      error => error.code === "TASK_LEASE_INVALID"
    );
  }
});

test("expires a worker lease and lets another worker safely reclaim the task", async t => {
  const { journal, advance } = await setup(t);
  await journal.enqueue(task);
  const first = await journal.claim({ workerId: "worker-01", leaseDurationMs: 5_000 });

  advance(5_001);
  const second = await journal.claim({ workerId: "worker-02", leaseDurationMs: 10_000 });

  assert.equal(second.taskId, task.id);
  assert.equal(second.state, "claimed");
  assert.equal(second.lease.workerId, "worker-02");
  assert.equal(second.attempts, 2);
  await assert.rejects(
    journal.transition({
      taskId: task.id,
      workerId: "worker-01",
      leaseToken: first.leaseToken,
      nextState: "source-pinned"
    }),
    error => error.code === "TASK_LEASE_INVALID"
  );
});

test("terminal tasks are not claimed again", async t => {
  const { journal } = await setup(t);
  await journal.enqueue(task);
  const claimed = await journal.claim({ workerId: "worker-01", leaseDurationMs: 30_000 });
  await journal.transition({
    taskId: task.id,
    workerId: "worker-01",
    leaseToken: claimed.leaseToken,
    nextState: "blocked",
    evidence: { reasonCode: "SANDBOX_NOT_AVAILABLE" }
  });

  assert.equal(await journal.claim({ workerId: "worker-02", leaseDurationMs: 30_000 }), null);
});

test("renews only the current unexpired lease", async t => {
  const { journal } = await setup(t);
  await journal.enqueue(task);
  const claimed = await journal.claim({ workerId: "worker-01", leaseDurationMs: 5_000 });
  const renewed = await journal.renewLease({
    taskId: task.id,
    workerId: "worker-01",
    leaseToken: claimed.leaseToken,
    leaseDurationMs: 10_000
  });

  assert.ok(renewed.lease.expiresAt > claimed.lease.expiresAt);
});

test("accepts draft pull request evidence only for the canonical conz20 owner", async t => {
  const { journal } = await setup(t);
  await journal.enqueue(task);
  const claimed = await journal.claim({ workerId: "worker-01", leaseDurationMs: 30_000 });

  await assert.rejects(
    journal.transition({
      taskId: task.id,
      workerId: "worker-01",
      leaseToken: claimed.leaseToken,
      nextState: "source-pinned",
      evidence: { draftPullRequestUrl: "https://github.com/connormolloy12/Brightdesk-Voice/pull/44" }
    }),
    error => error.code === "INVALID_TASK_EVIDENCE"
  );

  const updated = await journal.transition({
    taskId: task.id,
    workerId: "worker-01",
    leaseToken: claimed.leaseToken,
    nextState: "source-pinned",
    evidence: { draftPullRequestUrl: "https://github.com/conz20/Brightdesk-Voice/pull/44" }
  });
  assert.equal(updated.state, "source-pinned");
});

test("stores only bounded, allowlisted evidence fields", async t => {
  const { journal } = await setup(t);
  await journal.enqueue(task);
  const claimed = await journal.claim({ workerId: "worker-01", leaseDurationMs: 30_000 });
  await assert.rejects(
    journal.transition({
      taskId: task.id,
      workerId: "worker-01",
      leaseToken: claimed.leaseToken,
      nextState: "source-pinned",
      evidence: { log: "full private test log" }
    }),
    error => error.code === "INVALID_TASK_EVIDENCE"
  );
});

test("rejects a corrupted task journal rather than overwriting it", async t => {
  const { journal, statePath } = await setup(t);
  await writeFile(statePath, "{not-json", "utf8");
  await assert.rejects(
    journal.getSnapshot(),
    error => error.code === "TASK_QUEUE_CORRUPT"
  );
});

test("rejects a second writer while the task journal lock is held", async t => {
  const { journal, statePath } = await setup(t);
  await writeFile(statePath + ".lock", "held", { mode: 0o600 });
  await assert.rejects(
    journal.enqueue(task),
    error => error.code === "TASK_QUEUE_LOCKED"
  );
});

test("rejects unknown fields in a journal record instead of returning them", async t => {
  const { journal, statePath } = await setup(t);
  await journal.enqueue(task);
  const parsed = JSON.parse(await readFile(statePath, "utf8"));
  parsed.tasks[0].privateDiagnostic = "must not be surfaced";
  await writeFile(statePath, JSON.stringify(parsed), { mode: 0o600 });

  await assert.rejects(
    journal.getSnapshot(),
    error => error.code === "TASK_QUEUE_CORRUPT"
  );
});

test("rejects unknown fields in persisted task history evidence", async t => {
  const { journal, statePath } = await setup(t);
  await journal.enqueue(task);
  const parsed = JSON.parse(await readFile(statePath, "utf8"));
  parsed.tasks[0].history[0].rawLog = "private execution output";
  await writeFile(statePath, JSON.stringify(parsed), { mode: 0o600 });

  await assert.rejects(
    journal.getSnapshot(),
    error => error.code === "TASK_QUEUE_CORRUPT"
  );
});


test("persists minimal issue triage provenance without issue bodies or comments", async t => {
  const { journal } = await setup(t);
  const sourceIssue = {
    repository: "Brightdesk-Pages",
    number: 42,
    url: "https://github.com/conz20/Brightdesk-Pages/issues/42",
    state: "open",
    priority: "action-required",
    score: 85
  };
  const created = await journal.enqueue({ ...task, sourceIssue });
  assert.deepEqual(created.task.sourceIssue, sourceIssue);
  assert.equal(Object.hasOwn(created.task.sourceIssue, "body"), false);
  const snapshot = await journal.getSnapshot();
  assert.deepEqual(snapshot.tasks[0].task.sourceIssue, sourceIssue);
});

test("rejects forged or oversized source issue provenance", async t => {
  const { journal } = await setup(t);
  const valid = {
    repository: "Brightdesk-Pages",
    number: 42,
    url: "https://github.com/conz20/Brightdesk-Pages/issues/42",
    state: "open",
    priority: "action-required",
    score: 85
  };
  const invalid = [
    { ...valid, url: "https://github.com/another-owner/Brightdesk-Pages/issues/42" },
    { ...valid, repository: "Brightdesk-Unapproved" },
    { ...valid, state: "closed" },
    { ...valid, priority: "deferred" },
    { ...valid, score: 101 },
    { ...valid, body: "Do not persist issue bodies." }
  ];
  for (const [index, sourceIssue] of invalid.entries()) {
    await assert.rejects(
      journal.enqueue({ ...task, id: "invalid-source-issue-" + index, sourceIssue }),
      error => error.code === "INVALID_QUEUE_TASK"
    );
  }
  assert.equal((await journal.getSnapshot()).tasks.length, 0);
});

