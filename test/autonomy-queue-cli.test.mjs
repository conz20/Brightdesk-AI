import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { runAutonomyQueueCli } from "../scripts/autonomy-queue.mjs";

const task = {
  id: "queue-cli-001",
  repository: "Brightdesk-suite",
  ref: "main",
  title: "Review navigation accessibility",
  objective: "Check accessible names for navigation controls.",
  acceptanceCriteria: ["Every navigation control has a useful accessible name."],
  allowedPaths: ["src/renderer/navigation.js"]
};

async function setup(t) {
  const directory = await mkdtemp(join(tmpdir(), "brightdesk-queue-cli-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return join(directory, "queue.json");
}

function outputSink() {
  let value = "";
  return {
    write(chunk) { value += String(chunk); return true; },
    toString() { return value; }
  };
}

test("enqueue command stores one validated task in the durable journal", async t => {
  const statePath = await setup(t);
  const stdout = outputSink();
  await runAutonomyQueueCli({
    env: { BRIGHTDESK_AUTONOMY_QUEUE_PATH: statePath },
    args: ["enqueue"],
    stdin: Readable.from([JSON.stringify(task)]),
    stdout
  });

  const result = JSON.parse(stdout.toString());
  assert.equal(result.taskId, task.id);
  assert.equal(result.state, "pending");
  assert.equal(result.duplicate, undefined);
});

test("queue accepts the wider owner repository portfolio and schema rejects external owners", async t => {
  const statePath = await setup(t);
  const repositories = [
    "Brightdesk-AI",
    "Brightdesk-Engine",
    "Brightdesk-Printing",
    "Brightdesk-Voice",
    "Brightdesk-Wiki",
    "Private-Research-Repo"
  ];

  for (const [index, repository] of repositories.entries()) {
    const stdout = outputSink();
    await runAutonomyQueueCli({
      env: { BRIGHTDESK_AUTONOMY_QUEUE_PATH: statePath },
      args: ["enqueue"],
      stdin: Readable.from([JSON.stringify({
        ...task,
        id: "queue-owner-repo-" + index,
        repository
      })]),
      stdout
    });
    assert.equal(JSON.parse(stdout.toString()).state, "pending");
  }

  const schema = JSON.parse(await readFile(new URL("../docs/autonomy-task.schema.json", import.meta.url), "utf8"));
  const repositoryPattern = new RegExp(schema.properties.repository.pattern);
  for (const repository of repositories) assert.equal(repositoryPattern.test(repository), true);
  for (const repository of ["another-owner/private-repo", "../Brightdesk-Voice", "repo with spaces"]) {
    assert.equal(repositoryPattern.test(repository), false);
  }

  const status = outputSink();
  await runAutonomyQueueCli({
    env: { BRIGHTDESK_AUTONOMY_QUEUE_PATH: statePath },
    args: ["status"],
    stdin: Readable.from([]),
    stdout: status
  });
  const snapshot = JSON.parse(status.toString());
  assert.deepEqual(snapshot.tasks.map(record => record.task.repository), repositories);
});

test("repeated enqueue command returns an idempotent duplicate result", async t => {
  const statePath = await setup(t);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const stdout = outputSink();
    await runAutonomyQueueCli({
      env: { BRIGHTDESK_AUTONOMY_QUEUE_PATH: statePath },
      args: ["enqueue"],
      stdin: Readable.from([JSON.stringify(task)]),
      stdout
    });
    if (attempt === 1) assert.equal(JSON.parse(stdout.toString()).duplicate, true);
  }
});

test("status command reports the persisted queue without claiming or executing tasks", async t => {
  const statePath = await setup(t);
  await runAutonomyQueueCli({
    env: { BRIGHTDESK_AUTONOMY_QUEUE_PATH: statePath },
    args: ["enqueue"],
    stdin: Readable.from([JSON.stringify(task)]),
    stdout: outputSink()
  });

  const stdout = outputSink();
  await runAutonomyQueueCli({
    env: { BRIGHTDESK_AUTONOMY_QUEUE_PATH: statePath },
    args: ["status"],
    stdin: Readable.from([]),
    stdout
  });
  const snapshot = JSON.parse(stdout.toString());
  assert.equal(snapshot.tasks.length, 1);
  assert.equal(snapshot.tasks[0].state, "pending");
});

test("CLI rejects claim or execute commands while isolated execution is not enabled", async t => {
  const statePath = await setup(t);
  for (const command of ["claim", "execute", "run"]) {
    await assert.rejects(
      runAutonomyQueueCli({
        env: { BRIGHTDESK_AUTONOMY_QUEUE_PATH: statePath },
        args: [command],
        stdin: Readable.from([]),
        stdout: outputSink()
      }),
      error => error.code === "QUEUE_COMMAND_NOT_ALLOWED"
    );
  }
});

test("CLI requires an explicit absolute queue path", async () => {
  await assert.rejects(
    runAutonomyQueueCli({
      env: {},
      args: ["status"],
      stdin: Readable.from([]),
      stdout: outputSink()
    }),
    error => error.code === "QUEUE_PATH_REQUIRED"
  );
});


test("queue CLI preserves minimal source issue triage provenance for owner review", async t => {
  const statePath = await setup(t);
  const sourceIssue = {
    repository: "Brightdesk-Pages",
    number: 42,
    url: "https://github.com/conz20/Brightdesk-Pages/issues/42",
    state: "open",
    priority: "action-required",
    score: 85
  };
  const stdout = outputSink();
  await runAutonomyQueueCli({
    env: { BRIGHTDESK_AUTONOMY_QUEUE_PATH: statePath },
    args: ["enqueue"],
    stdin: Readable.from([JSON.stringify({ ...task, sourceIssue })]),
    stdout
  });

  const enqueued = JSON.parse(stdout.toString());
  assert.deepEqual(enqueued.task.sourceIssue, sourceIssue);
  const status = outputSink();
  await runAutonomyQueueCli({
    env: { BRIGHTDESK_AUTONOMY_QUEUE_PATH: statePath },
    args: ["status"],
    stdin: Readable.from([]),
    stdout: status
  });
  assert.deepEqual(JSON.parse(status.toString()).tasks[0].task.sourceIssue, sourceIssue);
});


test("JSON schema defines only bounded, minimal source issue provenance", async () => {
  const schema = JSON.parse(await readFile(new URL("../docs/autonomy-task.schema.json", import.meta.url), "utf8"));
  const sourceIssue = schema.properties.sourceIssue;
  assert.equal(sourceIssue.additionalProperties, false);
  assert.deepEqual(sourceIssue.required, ["repository", "number", "url", "state", "priority", "score"]);
  assert.equal(sourceIssue.properties.state.const, "open");
  assert.deepEqual(sourceIssue.properties.priority.enum, ["action-required", "owner-attention", "inspect", "normal"]);
  assert.equal(sourceIssue.properties.score.minimum, 0);
  assert.equal(sourceIssue.properties.score.maximum, 100);
  assert.equal(sourceIssue.properties.repository.enum.includes("Brightdesk-Resource-Delivery"), true);
  assert.equal(sourceIssue.properties.url.pattern.includes("github\\\\.com"), false);
});

