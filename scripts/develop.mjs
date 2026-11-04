import { lstat, readFile, realpath } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolve, relative, isAbsolute } from "node:path";
import { Buffer } from "node:buffer";
import { createBrightdeskCollaborator } from "./collaboration-runtime.mjs";

const MAX_FILE_BYTES = 12_000;
const MAX_TOTAL_SOURCE_BYTES = 16_000;

function assertSafeSourcePath(path) {
  if (typeof path !== "string" || !path || path.length > 240 ||
      isAbsolute(path) || path.includes("\\") ||
      path.split("/").some(part => !part || part === "." || part === "..")) {
    throw new Error("An approved source path is not repository-relative.");
  }
  const lower = path.toLowerCase();
  const filename = lower.split("/").at(-1);
  if (
    lower.split("/").some(part => [".git", "node_modules", "secrets", "credentials", ".ssh", "dist", "target"].includes(part)) ||
    lower.includes(".github/workflows/") ||
    /^\.env(?:\.|$)/.test(filename) ||
    filename === ".npmrc" ||
    /(^|\/)(id_rsa|id_ed25519|.*\.pem|.*\.p12|.*\.pfx|.*\.key)$/.test(lower)
  ) {
    throw new Error("An approved source path points to a protected file.");
  }
}

export async function loadApprovedSourceFiles(allowedPaths, { cwd = process.cwd() } = {}) {
  if (!Array.isArray(allowedPaths) || allowedPaths.length < 1 || allowedPaths.length > 5) {
    throw new TypeError("allowedPaths must contain 1 to 5 paths.");
  }

  const root = await realpath(cwd);
  const entries = [];
  let totalBytes = 0;

  for (const path of allowedPaths) {
    assertSafeSourcePath(path);
    const target = resolve(root, path);
    const relativeTarget = relative(root, target);
    if (relativeTarget.startsWith("..") || isAbsolute(relativeTarget)) {
      throw new Error("An approved source path escapes the repository root.");
    }

    try {
      const info = await lstat(target);
      if (info.isSymbolicLink() || !info.isFile()) {
        throw new Error("Approved source entries must be regular files, not symlinks or directories.");
      }
      if (info.size > MAX_FILE_BYTES) {
        throw new Error("An approved source file exceeds the 12 KB limit.");
      }
      const resolvedTarget = await realpath(target);
      const realRelative = relative(root, resolvedTarget);
      if (realRelative.startsWith("..") || isAbsolute(realRelative)) {
        throw new Error("An approved source file resolves outside the repository root.");
      }
      const content = await readFile(target, "utf8");
      const bytes = Buffer.byteLength(content, "utf8");
      totalBytes += bytes;
      if (totalBytes > MAX_TOTAL_SOURCE_BYTES) {
        throw new Error("Approved source context exceeds the 16 KB total limit.");
      }
      entries.push({ path, exists: true, content });
    } catch (error) {
      if (error?.code === "ENOENT") {
        entries.push({ path, exists: false, content: "" });
      } else {
        throw error;
      }
    }
  }

  return entries;
}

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
  fetchImpl = globalThis.fetch,
  cwd = process.cwd()
} = {}) {
  const workItem = await readWorkItem(stdin);
  workItem.sourceFiles = await loadApprovedSourceFiles(workItem.allowedPaths, { cwd });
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
