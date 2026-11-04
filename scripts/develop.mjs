import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { createBrightdeskCollaborator } from "./collaboration-runtime.mjs";

async function readWorkItem(stdin) {
  if (stdin.isTTY) {
    throw new Error("Provide one JSON development task through standard input.");
  }
  const chunks = [];
  for await (const chunk of stdin) chunks.push(Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) throw new Error("No JSON development task was provided.");
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("Input must be one valid JSON development task.");
  }
}

export async function runDevelopmentCli({
  env = process.env,
  stdin = process.stdin,
  stdout = process.stdout,
  fetchImpl = globalThis.fetch
} = {}) {
  const workItem = await readWorkItem(stdin);
  const runtime = createBrightdeskCollaborator({ env, fetchImpl });
  const result = await runtime.develop(workItem);
  stdout.write(JSON.stringify({
    providers: runtime.providers,
    ...result,
    notice: "This is an untrusted model-generated patch proposal. No files were changed or commands executed."
  }, null, 2) + "\n");
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runDevelopmentCli().catch(error => {
    const code = typeof error?.code === "string" ? error.code : "DEVELOPMENT_TASK_ERROR";
    const message = typeof error?.message === "string" ? error.message : "The development task could not be started.";
    process.stderr.write(code + ": " + message + "\n");
    process.exitCode = 1;
  });
}
