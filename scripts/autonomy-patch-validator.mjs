import { createHash } from "node:crypto";
import { Buffer } from "node:buffer";

const MAX_FILES = 5;
const MAX_FILE_BYTES = 12_000;
const MAX_TOTAL_BYTES = 16_000;
const MAX_DIFF_BYTES = 24_000;

function fail(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function validatePath(path) {
  if (typeof path !== "string" || !path || path.length > 240 ||
      path.startsWith("/") || path.includes("\\") || path.includes("\0") || /[\u0001-\u001f\u007f]/.test(path) ||
      path.split("/").some(part => !part || part === "." || part === "..")) {
    throw fail("A patch path is not a safe repository-relative path.", "PATCH_PATH_NOT_ALLOWED");
  }

  const lower = path.toLowerCase();
  const parts = lower.split("/");
  const filename = parts.at(-1) ?? "";
  if (parts.some(part => [
    ".git", "node_modules", "secrets", "credentials", ".ssh", "dist", "target"
  ].includes(part))) {
    throw fail("The patch targets a protected repository location.", "PROTECTED_PATH");
  }
  if (lower.includes(".github/workflows/") || lower === ".github/workflows" ||
      /^\.env(?:\.|$)/.test(filename) || [".npmrc", ".pypirc"].includes(filename) ||
      /(^|\/)(id_rsa|id_ed25519|.*\.(?:pem|p12|pfx|key))$/.test(lower)) {
    throw fail("The patch targets a protected repository file.", "PROTECTED_PATH");
  }
  return path;
}

function splitSource(source) {
  if (typeof source !== "string") {
    throw fail("Fetched patch source must be UTF-8 text.", "PATCH_SOURCE_UNAVAILABLE");
  }
  if (source.includes("\r") && /\r(?!\n)/.test(source)) {
    throw fail("Source contains unsupported mixed carriage-return characters.", "PATCH_SOURCE_UNAVAILABLE");
  }
  const lineEnding = source.includes("\r\n") ? "\r\n" : "\n";
  const normalized = source.replace(/\r\n/g, "\n");
  const trailingNewline = normalized.endsWith("\n");
  const lines = normalized.length === 0 ? [] : normalized.split("\n");
  if (trailingNewline) lines.pop();
  return { lines, lineEnding, trailingNewline };
}

function applyNewFileDiff(path, diff) {
  if (typeof diff !== "string" || !diff.startsWith("--- /dev/null\\n+++ b/" + path + "\\n")) {
    throw fail("A new file must use /dev/null and the exact approved destination path.", "INVALID_PATCH");
  }
  const lines = diff.replace(/\\r\\n/g, "\\n").split("\\n");
  lines[0] = "--- a/" + path;
  return applyDiff("", path, lines.join("\\n"));
}

function applyDiff(source, path, diff) {
  if (typeof diff !== "string" || !diff.trim() ||
      Buffer.byteLength(diff, "utf8") > MAX_DIFF_BYTES) {
    throw fail("The proposed diff is empty or exceeds the size limit.", "INVALID_PATCH");
  }

  const lines = diff.replace(/\r\n/g, "\n").split("\n");
  if (lines.at(-1) === "") lines.pop();
  if (lines.length < 4 || lines[0] !== "--- a/" + path || lines[1] !== "+++ b/" + path) {
    throw fail("The diff headers do not match the approved path.", "INVALID_PATCH");
  }

  const sourceState = splitSource(source);
  const output = [];
  let sourceCursor = 0;
  let hunkCount = 0;
  let changedLines = 0;
  let index = 2;

  while (index < lines.length) {
    const header = lines[index].match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?: .*)?$/);
    if (!header) throw fail("The diff contains a malformed hunk header.", "INVALID_PATCH");

    const oldStart = Number(header[1]);
    const oldCount = header[2] === undefined ? 1 : Number(header[2]);
    const newStart = Number(header[3]);
    const newCount = header[4] === undefined ? 1 : Number(header[4]);
    const oldIndex = oldCount === 0 ? oldStart : oldStart - 1;
    const newIndex = newCount === 0 ? newStart : newStart - 1;

    if (!Number.isSafeInteger(oldIndex) || !Number.isSafeInteger(newIndex) ||
        oldIndex < sourceCursor || oldIndex > sourceState.lines.length || output.length > newIndex) {
      throw fail("The diff hunk positions are inconsistent with the source.", "INVALID_PATCH");
    }

    while (sourceCursor < oldIndex) {
      output.push(sourceState.lines[sourceCursor]);
      sourceCursor += 1;
    }
    if (output.length !== newIndex) {
      throw fail("The diff new-line positions do not match the resulting file.", "INVALID_PATCH");
    }

    index += 1;
    let actualOld = 0;
    let actualNew = 0;
    let hunkChanges = 0;

    while (index < lines.length && !lines[index].startsWith("@@ ")) {
      const line = lines[index];
      if (line.startsWith("\\ No newline at end of file")) {
        throw fail("Diffs that change final-newline state are not supported yet.", "INVALID_PATCH");
      }
      if (line.startsWith(" ")) {
        const expected = line.slice(1);
        if (sourceState.lines[sourceCursor] !== expected) {
          throw fail("A context line does not match the fetched source.", "PATCH_CONTEXT_MISMATCH");
        }
        output.push(expected);
        sourceCursor += 1;
        actualOld += 1;
        actualNew += 1;
      } else if (line.startsWith("-")) {
        const expected = line.slice(1);
        if (sourceState.lines[sourceCursor] !== expected) {
          throw fail("A removed line does not match the fetched source.", "PATCH_CONTEXT_MISMATCH");
        }
        sourceCursor += 1;
        actualOld += 1;
        changedLines += 1;
        hunkChanges += 1;
      } else if (line.startsWith("+")) {
        output.push(line.slice(1));
        actualNew += 1;
        changedLines += 1;
        hunkChanges += 1;
      } else {
        throw fail("The diff contains an unsupported hunk line.", "INVALID_PATCH");
      }
      index += 1;
    }

    if (actualOld !== oldCount || actualNew !== newCount || hunkChanges === 0) {
      throw fail("The diff hunk counts do not match its contents.", "INVALID_PATCH");
    }
    hunkCount += 1;
  }

  if (hunkCount === 0 || changedLines === 0) {
    throw fail("The diff does not contain an actual source change.", "INVALID_PATCH");
  }

  while (sourceCursor < sourceState.lines.length) {
    output.push(sourceState.lines[sourceCursor]);
    sourceCursor += 1;
  }

  const normalizedResult = output.join("\n") + (sourceState.trailingNewline ? "\n" : "");
  const result = normalizedResult.replace(/\n/g, sourceState.lineEnding);
  return result;
}

/**
 * Checks model-generated unified diffs against the exact fetched source in memory.
 * It produces hashes and byte counts only; it never writes files or runs commands.
 */
export function validateProposalAgainstSourceFiles(proposal, sourceFiles, allowedPaths) {
  if (!proposal || typeof proposal !== "object" || Array.isArray(proposal) ||
      !Array.isArray(proposal.files) || proposal.files.length < 1 || proposal.files.length > MAX_FILES) {
    throw fail("The proposal must contain between one and five file patches.", "INVALID_PATCH");
  }
  if (!Array.isArray(allowedPaths) || allowedPaths.length < 1 || allowedPaths.length > MAX_FILES) {
    throw fail("An explicit list of approved paths is required.", "PATCH_PATH_NOT_ALLOWED");
  }
  if (!Array.isArray(sourceFiles) || sourceFiles.length < 1 || sourceFiles.length > MAX_FILES) {
    throw fail("Fetched source entries are unavailable.", "PATCH_SOURCE_UNAVAILABLE");
  }

  const approved = new Set(allowedPaths.map(validatePath));
  const sources = new Map();
  let totalSourceBytes = 0;
  for (const entry of sourceFiles) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry) ||
        typeof entry.path !== "string" || typeof entry.exists !== "boolean" ||
        typeof entry.content !== "string" || (entry.exists === false && entry.content !== "")) {
      throw fail("Source entries must be fetched files or empty placeholders for verified missing paths.", "PATCH_SOURCE_UNAVAILABLE");
    }
    const path = validatePath(entry.path);
    if (!approved.has(path) || sources.has(path)) {
      throw fail("Fetched source is duplicated or outside the approved path list.", "PATCH_PATH_NOT_ALLOWED");
    }
    const bytes = Buffer.byteLength(entry.content, "utf8");
    if (bytes > MAX_FILE_BYTES) throw fail("Fetched source exceeds the file size limit.", "PATCH_SOURCE_TOO_LARGE");
    if (entry.exists) {
      totalSourceBytes += bytes;
      if (totalSourceBytes > MAX_TOTAL_BYTES) {
        throw fail("Fetched source exceeds the combined size limit.", "PATCH_SOURCE_TOO_LARGE");
      }
    }
    sources.set(path, Object.freeze({ exists: entry.exists, content: entry.content }));
  }

  const patched = new Set();
  const validatedFiles = [];
  let totalProposedBytes = 0;

  for (const file of proposal.files) {
    if (!file || typeof file !== "object" || Array.isArray(file) ||
        Object.keys(file).some(key => !["path", "unifiedDiff"].includes(key))) {
      throw fail("A proposed patch entry contains unsupported fields.", "INVALID_PATCH");
    }
    const path = validatePath(file.path);
    if (!approved.has(path)) {
      throw fail("The patch targets a path outside the task allowlist.", "PATCH_PATH_NOT_ALLOWED");
    }
    if (patched.has(path)) throw fail("A file appears more than once in the proposal.", "INVALID_PATCH");
    patched.add(path);

    const source = sources.get(path);
    if (source === undefined) {
      throw fail("The exact source or missing-file placeholder for a proposed patch was not fetched.", "PATCH_SOURCE_UNAVAILABLE");
    }
    if (!source.exists &&
        (typeof file.unifiedDiff !== "string" || !file.unifiedDiff.startsWith("--- /dev/null\\n"))) {
      throw fail("A missing source path can only be created with a /dev/null new-file diff.", "PATCH_SOURCE_UNAVAILABLE");
    }
    const updated = source.exists
      ? applyDiff(source.content, path, file.unifiedDiff)
      : applyNewFileDiff(path, file.unifiedDiff);
    const sourceBytes = Buffer.byteLength(source.content, "utf8");
    const proposedBytes = Buffer.byteLength(updated, "utf8");
    if (proposedBytes > MAX_FILE_BYTES) {
      throw fail("The resulting file exceeds the file size limit.", "PATCH_SOURCE_TOO_LARGE");
    }
    totalProposedBytes += proposedBytes;
    if (totalProposedBytes > MAX_TOTAL_BYTES) {
      throw fail("The resulting source set exceeds the combined size limit.", "PATCH_SOURCE_TOO_LARGE");
    }
    validatedFiles.push(Object.freeze({
      path,
      sourceSha256: createHash("sha256").update(source.content, "utf8").digest("hex"),
      proposedSha256: createHash("sha256").update(updated, "utf8").digest("hex"),
      sourceBytes,
      proposedBytes
    }));
  }

  return Object.freeze({ valid: true, files: Object.freeze(validatedFiles) });
}
