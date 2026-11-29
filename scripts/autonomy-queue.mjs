import { pathToFileURL } from "node:url";
import { isAbsolute, resolve } from "node:path";
import { Buffer } from "node:buffer";
import { createAutonomyTaskJournal } from "./autonomy-task-journal.mjs";

function fail(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

async function readTask(stdin) {
  if (stdin.isTTY) {
    throw fail("Pipe one JSON task into the enqueue command.", "QUEUE_INPUT_REQUIRED");
  }
  const chunks = [];
  for await (const chunk of stdin) chunks.push(Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) throw fail("No task JSON was provided.", "QUEUE_INPUT_REQUIRED");
  try {
    return JSON.parse(raw);
  } catch {
    throw fail("Queue input must be one valid JSON task.", "INVALID_QUEUE_TASK");
  }
}

/**
 * Safe task intake and status CLI. Claiming and execution are deliberately
 * absent until the disposable sandbox and write broker are independently ready.
 */
export async function runAutonomyQueueCli({
  env = process.env,
  args = process.argv.slice(2),
  stdin = process.stdin,
  stdout = process.stdout
} = {}) {
  if (!Array.isArray(args) || args.length !== 1 || !["enqueue", "status"].includes(args[0])) {
    throw fail("Allowed queue commands are: enqueue, status.", "QUEUE_COMMAND_NOT_ALLOWED");
  }
  if (!env || typeof env !== "object") throw new TypeError("env must be environment-like.");
  const statePath = env.BRIGHTDESK_AUTONOMY_QUEUE_PATH;
  if (typeof statePath !== "string" || !isAbsolute(statePath)) {
    throw fail("Set BRIGHTDESK_AUTONOMY_QUEUE_PATH to an absolute private state-file path.", "QUEUE_PATH_REQUIRED");
  }

  const journal = createAutonomyTaskJournal({ statePath: resolve(statePath) });
  let result;
  if (args[0] === "enqueue") {
    const task = await readTask(stdin);
    result = await journal.enqueue(task);
  } else {
    result = await journal.getSnapshot();
  }
  stdout.write(JSON.stringify(result, null, 2) + "\n");
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runAutonomyQueueCli().catch(error => {
    const code = typeof error?.code === "string" ? error.code : "AUTONOMY_QUEUE_ERROR";
    const message = typeof error?.message === "string" ? error.message : "The queue command could not be completed.";
    process.stderr.write(code + ": " + message + "\n");
    process.exitCode = 1;
  });
}
