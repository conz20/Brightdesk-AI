import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { createBrightdeskCollaborator } from "./collaboration-runtime.mjs";

async function readRequest(stdin) {
  if (stdin.isTTY) {
    throw new Error("Provide one JSON collaboration request through standard input.");
  }

  const chunks = [];
  for await (const chunk of stdin) chunks.push(Buffer.from(chunk));
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) throw new Error("No JSON collaboration request was provided.");

  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("Input must be one valid JSON collaboration request.");
  }
}

export async function runCollaborationCli({
  env = process.env,
  stdin = process.stdin,
  stdout = process.stdout,
  fetchImpl = globalThis.fetch
} = {}) {
  const request = await readRequest(stdin);
  const runtime = createBrightdeskCollaborator({ env, fetchImpl });
  const result = await runtime.collaborate(request);
  stdout.write(JSON.stringify({ providers: runtime.providers, ...result }, null, 2) + "\n");
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runCollaborationCli().catch(error => {
    const code = typeof error?.code === "string" ? error.code : "COLLABORATION_ERROR";
    const message = typeof error?.message === "string" ? error.message : "Collaboration could not be started.";
    process.stderr.write(code + ": " + message + "\n");
    process.exitCode = 1;
  });
}
