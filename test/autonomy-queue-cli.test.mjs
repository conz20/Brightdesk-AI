import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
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
