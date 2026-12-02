import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { Buffer } from "node:buffer";
import { createBrightdeskCollaborator } from "./collaboration-runtime.mjs";
import { REPOSITORIES } from "./audit-core.mjs";
import { validateProposalAgainstSourceFiles } from "./autonomy-patch-validator.mjs";
import { createManualReviewProfile, resolveTestProfile } from "./autonomy-test-profiles.mjs";

const API_ROOT = "https://api.github.com";
const OWNER = "conz20";
const APPROVED_REPOSITORIES = new Set(REPOSITORIES.map(repository => repository.name));
const MAX_FILES = 5;
const MAX_FILE_BYTES = 12_000;
const MAX_TOTAL_SOURCE_BYTES = 16_000;
const MAX_TIMEOUT_MS = 20_000;

function fail(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

// Repository slugs are resolved only beneath this fixed owner. This allows
// existing and future Brightdesk repositories without accepting a model-
// supplied owner, arbitrary URL, or another GitHub account.
function validateRepository(repository) {
  if (typeof repository !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(repository) ||
      repository.length > 100) {
    throw fail("The requested repository must be a single valid repository name under conz20.", "REPOSITORY_NOT_ALLOWED");
  }
  if (!APPROVED_REPOSITORIES.has(repository)) {
    throw fail("The requested repository is outside the approved 29-repository Brightdesk portfolio.", "REPOSITORY_NOT_ALLOWED");
  }
  return repository;
}

function validateRef(ref) {
  if (typeof ref !== "string" || !ref || ref.length > 128 ||
      !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(ref) ||
      ref.includes("..") || ref.includes("//") || ref.includes("@{") ||
      ref.split("/").some(part => !part || part.endsWith(".lock") || part.endsWith("."))) {
    throw fail("The source ref is not a valid, bounded Git reference.", "INVALID_SOURCE_REF");
  }
  return ref;
}

function validateSourcePath(path) {
  if (typeof path !== "string" || !path || path.length > 240 ||
      path.startsWith("/") || path.includes("\\") || path.includes("\0") || /[\u0001-\u001f\u007f]/.test(path) ||
      path.split("/").some(part => !part || part === "." || part === "..")) {
    throw fail("A source path is not a safe repository-relative path.", "PATH_NOT_ALLOWED");
  }

  const lower = path.toLowerCase();
  const parts = lower.split("/");
  const filename = parts.at(-1) ?? "";
  const protectedSegment = parts.some(part =>
    [
      ".git", "node_modules", "secrets", "credentials", ".ssh",
      ".aws", ".docker", ".azure", ".kube", ".gnupg", "dist", "target"
    ].includes(part)
  );
  const protectedFile = /^\.env(?:\.|$)/.test(filename) ||
    /^\.npmrc(?:\..*)?$/.test(filename) ||
    /^\.pypirc(?:\..*)?$/.test(filename) ||
    [".netrc", ".git-credentials"].includes(filename) ||
    /^credentials?(?:[._-].*)?$/.test(filename) ||
    /^service-account(?:[-_.].*)?\.json$/.test(filename) ||
    /(^|\/)(?:id_rsa|id_ed25519)(?:\.(?:bak|backup|old|orig|save|swp)|~)*$/.test(lower) ||
    /(^|\/)[^/]+\.(?:pem|p12|pfx|key)(?:\.(?:bak|backup|old|orig|save|swp)|~)*$/.test(lower);
  if (protectedSegment || lower.includes(".github/workflows/") || lower === ".github/workflows" || protectedFile) {
    throw fail("A source path targets a protected file or directory.", "PROTECTED_PATH");
  }
  return path;
}

function validatePaths(allowedPaths) {
  if (!Array.isArray(allowedPaths) || allowedPaths.length < 1 || allowedPaths.length > MAX_FILES ||
      allowedPaths.some(path => typeof path !== "string" || !path.trim())) {
    throw fail("allowedPaths must contain between 1 and 5 non-empty source paths.", "INVALID_PATH_LIST");
  }

  const seen = new Set();
  return allowedPaths.map(path => {
    const safePath = validateSourcePath(path);
    if (seen.has(safePath)) {
      throw fail("allowedPaths must not contain duplicate paths.", "INVALID_PATH_LIST");
    }
    seen.add(safePath);
    return safePath;
  });
}

function classifyResponse(status) {
  if (status === 404) return fail("An approved source file could not be found.", "SOURCE_NOT_FOUND");
  if (status === 401 || status === 403) return fail("GitHub denied access to the approved source file.", "SOURCE_ACCESS_DENIED");
  return fail("GitHub source retrieval failed with HTTP " + status + ".", "SOURCE_FETCH_FAILED");
}

async function fetchGitHubPayload(url, token, fetchImpl, purpose) {
  let response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      headers: {
        accept: "application/vnd.github+json",
        authorization: "Bearer " + token,
        "x-github-api-version": "2022-11-28",
        "user-agent": "Brightdesk-AI-read-only-development-worker"
      },
      signal: AbortSignal.timeout(MAX_TIMEOUT_MS)
    });
  } catch {
    throw fail(
      purpose === "ref"
        ? "GitHub could not be reached while resolving the source ref."
        : "GitHub could not be reached while retrieving approved source.",
      purpose === "ref" ? "SOURCE_REF_RESOLUTION_FAILED" : "SOURCE_FETCH_FAILED"
    );
  }

  if (!response || response.ok !== true) {
    const status = Number.isInteger(response?.status) ? response.status : 0;
    if (status === 401 || status === 403) {
      throw fail("GitHub denied access to the approved source.", "SOURCE_ACCESS_DENIED");
    }
    if (purpose === "ref") {
      throw fail("GitHub could not resolve the requested source ref.", "SOURCE_REF_RESOLUTION_FAILED");
    }
    throw classifyResponse(status);
  }

  try {
    return await response.json();
  } catch {
    throw fail(
      purpose === "ref"
        ? "GitHub returned an unreadable commit response."
        : "GitHub returned an unreadable source response.",
      purpose === "ref" ? "SOURCE_REF_RESOLUTION_FAILED" : "UNSAFE_SOURCE_RESPONSE"
    );
  }
}

function decodeContents(payload, path, expectedBlobSha) {
  if (!payload || payload.type !== "file" || payload.encoding !== "base64" ||
      typeof payload.content !== "string" || (payload.size !== undefined && !Number.isInteger(payload.size))) {
    throw fail("GitHub did not return a regular base64-encoded source file.", "UNSAFE_SOURCE_RESPONSE");
  }

  if (typeof payload.sha !== "string" || payload.sha.length === 0) {
    throw fail("GitHub did not return the source file's Git blob SHA.", "SOURCE_BLOB_SHA_MISSING");
  }
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(payload.sha)) {
    throw fail("GitHub returned a malformed source blob SHA.", "INVALID_SOURCE_BLOB_SHA");
  }
  if (typeof expectedBlobSha !== "string" ||
      !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(expectedBlobSha)) {
    throw fail("The pinned Git tree does not contain a valid source blob SHA.", "UNSAFE_SOURCE_RESPONSE");
  }
  if (payload.sha.toLowerCase() !== expectedBlobSha.toLowerCase()) {
    throw fail("GitHub source blob SHA does not match the pinned commit tree.", "SOURCE_BLOB_SHA_MISMATCH");
  }

  const base64 = payload.content.replace(/\s/g, "");
  if (!base64 || !/^[A-Za-z0-9+/]*={0,2}$/.test(base64) || base64.length % 4 !== 0) {
    throw fail("GitHub returned malformed source encoding.", "INVALID_SOURCE_ENCODING");
  }

  const bytes = Buffer.from(base64, "base64");
  if (bytes.toString("base64") !== base64) {
    throw fail("GitHub returned non-canonical source encoding.", "INVALID_SOURCE_ENCODING");
  }
  if (bytes.byteLength > MAX_FILE_BYTES) {
    throw fail("An approved source file exceeds the 12 KB limit.", "SOURCE_FILE_TOO_LARGE");
  }
  if (Number.isInteger(payload.size) && payload.size !== bytes.byteLength) {
    throw fail("GitHub source size metadata does not match the decoded file.", "UNSAFE_SOURCE_RESPONSE");
  }

  let content;
  try {
    content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw fail("The source file is not valid UTF-8 text.", "INVALID_SOURCE_ENCODING");
  }

  return {
    path,
    content,
    bytes: bytes.byteLength,
    sha: payload.sha.toLowerCase()
  };
}

/**
 * Fetches only explicitly approved files from the fixed private Brightdesk
 * repository allowlist. This function never writes to GitHub or local files.
 */
export async function readRemoteSourceFiles({
  repository,
  ref = "main",
  allowedPaths,
  token,
  fetchImpl = globalThis.fetch
} = {}) {
  const safeRepository = validateRepository(repository);
  const safeRef = validateRef(ref);
  const paths = validatePaths(allowedPaths);
  const credential = typeof token === "string" ? token.trim() : "";
  if (!credential) {
    throw fail("A read-only Brightdesk repository token is required.", "READ_TOKEN_REQUIRED");
  }
  if (typeof fetchImpl !== "function") {
    throw new TypeError("A Fetch API implementation is required.");
  }

  const commitUrl = API_ROOT + "/repos/" + OWNER + "/" + encodeURIComponent(safeRepository) +
    "/commits/" + encodeURIComponent(safeRef);
  const commitPayload = await fetchGitHubPayload(commitUrl, credential, fetchImpl, "ref");
  const commitSha = typeof commitPayload?.sha === "string" ? commitPayload.sha : "";
  const treeSha = typeof commitPayload?.commit?.tree?.sha === "string"
    ? commitPayload.commit.tree.sha
    : "";
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(commitSha) ||
      !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(treeSha)) {
    throw fail("GitHub did not return immutable commit and tree SHAs for the source ref.", "SOURCE_REF_RESOLUTION_FAILED");
  }

  const treeEntries = await readPinnedTreeEntries(safeRepository, treeSha, credential, fetchImpl);
  // Existing paths must be regular files. A missing path may be proposed as a
  // new file only when every parent is an existing, verified Git tree directory.
  const pinnedSourceEntries = new Map(
    paths.map(path => [path, resolvePinnedSourcePath(path, treeEntries)])
  );

  const sourceFiles = [];
  const evidenceFiles = [];
  let totalBytes = 0;

  for (const path of paths) {
    const pinnedEntry = pinnedSourceEntries.get(path);
    if (!pinnedEntry) {
      sourceFiles.push({ path, exists: false, content: "" });
      evidenceFiles.push({ path, exists: false, bytes: 0 });
      continue;
    }

    const encodedPath = path.split("/").map(encodeURIComponent).join("/");
    const url = API_ROOT + "/repos/" + OWNER + "/" + encodeURIComponent(safeRepository) +
      "/contents/" + encodedPath + "?ref=" + encodeURIComponent(commitSha);
    const payload = await fetchGitHubPayload(url, credential, fetchImpl, "source");
    const decoded = decodeContents(payload, path, pinnedEntry.sha);
    totalBytes += decoded.bytes;
    if (totalBytes > MAX_TOTAL_SOURCE_BYTES) {
      throw fail("The combined approved source context exceeds the 16 KB limit.", "SOURCE_CONTEXT_TOO_LARGE");
    }

    sourceFiles.push({ path: decoded.path, exists: true, content: decoded.content });
    evidenceFiles.push({ path: decoded.path, sha: decoded.sha, bytes: decoded.bytes });
  }

  return {
    sourceFiles,
    evidence: {
      repository: safeRepository,
      ref: safeRef,
      commit: commitSha,
      tree: treeSha,
      files: evidenceFiles
    },
    treeEntries
  };
}

function validateSourceIssue(sourceIssue) {
  if (sourceIssue === undefined) return null;
  const fields = new Set(["repository", "number", "url", "state", "priority", "score"]);
  if (!sourceIssue || typeof sourceIssue !== "object" || Array.isArray(sourceIssue) ||
      Object.keys(sourceIssue).some(field => !fields.has(field)) ||
      Object.keys(sourceIssue).length !== fields.size) {
    throw fail("The source issue reference contains unsupported or missing fields.", "INVALID_SOURCE_ISSUE");
  }

  let repository;
  try {
    repository = validateRepository(sourceIssue.repository);
  } catch {
    throw fail("The source issue repository is outside the reviewed Brightdesk portfolio.", "INVALID_SOURCE_ISSUE");
  }
  const number = sourceIssue.number;
  const url = "https://github.com/" + OWNER + "/" + repository + "/issues/" + number;
  if (!Number.isSafeInteger(number) || number < 1 ||
      sourceIssue.url !== url ||
      sourceIssue.state !== "open" ||
      !["action-required", "owner-attention", "inspect", "normal"].includes(sourceIssue.priority) ||
      !Number.isSafeInteger(sourceIssue.score) || sourceIssue.score < 0 || sourceIssue.score > 100) {
    throw fail("The source issue reference is not a canonical open Brightdesk issue triage record.", "INVALID_SOURCE_ISSUE");
  }

  return Object.freeze({
    repository,
    number,
    url,
    state: "open",
    priority: sourceIssue.priority,
    score: sourceIssue.score
  });
}

function validateWorkItem(workItem) {
  if (!workItem || typeof workItem !== "object" || Array.isArray(workItem)) {
    throw fail("A development task object is required.", "INVALID_WORK_ITEM");
  }

  const allowedFields = new Set([
    "id", "repository", "ref", "title", "objective", "context",
    "acceptanceCriteria", "allowedPaths", "sourceIssue"
  ]);
  if (Object.keys(workItem).some(field => !allowedFields.has(field))) {
    throw fail("The development task contains unsupported fields.", "INVALID_WORK_ITEM");
  }
  if (workItem.id !== undefined &&
      (typeof workItem.id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(workItem.id))) {
    throw fail("The task identifier must be 1 to 128 safe characters.", "INVALID_WORK_ITEM");
  }
  for (const field of ["title", "objective"]) {
    if (typeof workItem[field] !== "string" || !workItem[field].trim() || workItem[field].length > 2_000) {
      throw fail(field + " must be non-empty text up to 2,000 characters.", "INVALID_WORK_ITEM");
    }
  }
  if (!Array.isArray(workItem.acceptanceCriteria) || workItem.acceptanceCriteria.length < 1 ||
      workItem.acceptanceCriteria.length > 15 ||
      workItem.acceptanceCriteria.some(item => typeof item !== "string" || !item.trim() || item.length > 500)) {
    throw fail("acceptanceCriteria must contain 1 to 15 non-empty strings.", "INVALID_WORK_ITEM");
  }
  if (workItem.context !== undefined &&
      (typeof workItem.context !== "string" || workItem.context.length > 2_000)) {
    throw fail("context must be text up to 2,000 characters.", "INVALID_WORK_ITEM");
  }
  const repository = validateRepository(workItem.repository);
  const sourceIssue = validateSourceIssue(workItem.sourceIssue);
  return {
    repository,
    ref: validateRef(workItem.ref ?? "main"),
    allowedPaths: validatePaths(workItem.allowedPaths),
    ...(sourceIssue ? { sourceIssue } : {})
  };
}

const MAX_TREE_ENTRIES = 100_000;

async function readPinnedTreeEntries(repository, treeSha, token, fetchImpl) {
  const url = API_ROOT + "/repos/" + OWNER + "/" + encodeURIComponent(repository) +
    "/git/trees/" + encodeURIComponent(treeSha) + "?recursive=1";
  const payload = await fetchGitHubPayload(url, token, fetchImpl, "tree");
  if (!payload || payload.truncated !== false || !Array.isArray(payload.tree) ||
      payload.tree.length > MAX_TREE_ENTRIES) {
    throw fail("GitHub returned an incomplete or unsafe pinned source tree.", "UNSAFE_SOURCE_RESPONSE");
  }

  const entries = new Map();
  for (const entry of payload.tree) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry) ||
        typeof entry.path !== "string" || !entry.path || entry.path.length > 1_024 ||
        typeof entry.mode !== "string" || typeof entry.type !== "string" ||
        entries.has(entry.path)) {
      throw fail("GitHub returned malformed or duplicate pinned tree metadata.", "UNSAFE_SOURCE_RESPONSE");
    }
    entries.set(entry.path, Object.freeze({
      mode: entry.mode,
      type: entry.type,
      sha: typeof entry.sha === "string" ? entry.sha : ""
    }));
  }
  return entries;
}

function requirePinnedRegularFile(path, treeEntries) {
  const entry = treeEntries.get(path);
  if (!entry) {
    throw fail("An approved source file could not be found in the pinned commit tree.", "SOURCE_NOT_FOUND");
  }
  if (entry.type !== "blob" || !["100644", "100755"].includes(entry.mode) ||
      !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(entry.sha)) {
    throw fail("The requested source path is not a regular file in the pinned commit.", "UNSAFE_SOURCE_RESPONSE");
  }
  return entry;
}

function resolvePinnedSourcePath(path, treeEntries) {
  const entry = treeEntries.get(path);
  if (entry) return requirePinnedRegularFile(path, treeEntries);

  const segments = path.split("/");
  for (let index = 1; index < segments.length; index += 1) {
    const parentPath = segments.slice(0, index).join("/");
    const parent = treeEntries.get(parentPath);
    if (!parent) {
      throw fail("A new source file must be placed inside an existing directory.", "SOURCE_PARENT_NOT_FOUND");
    }
    if (parent.type !== "tree" || parent.mode !== "040000" ||
        !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(parent.sha)) {
      throw fail("A new source file cannot be placed beneath a symlink, submodule, or unsafe tree entry.", "UNSAFE_SOURCE_RESPONSE");
    }
  }

  return null;
}

async function readPinnedTestProfile(repository, commitSha, token, fetchImpl, treeEntries) {
  // Test discovery is separate from source review. Never block a repository
  // proposal merely because its build system has no Node package manifest.
  if (!treeEntries.has("package.json")) {
    return Object.freeze({
      ...createManualReviewProfile(repository, "No root package.json exists at the pinned commit; no test command is approved."),
      sourceCommit: commitSha
    });
  }

  const manifestEntry = requirePinnedRegularFile("package.json", treeEntries);
  const url = API_ROOT + "/repos/" + OWNER + "/" + encodeURIComponent(repository) +
    "/contents/package.json?ref=" + encodeURIComponent(commitSha);
  const payload = await fetchGitHubPayload(url, token, fetchImpl, "source");
  const decoded = decodeContents(payload, "package.json", manifestEntry.sha);
  let manifest;
  try {
    manifest = JSON.parse(decoded.content);
  } catch {
    return Object.freeze({
      ...createManualReviewProfile(repository, "The pinned package.json is not valid JSON; no test command is approved."),
      packageManifestBlobSha: decoded.sha,
      packageManifestBytes: decoded.bytes,
      sourceCommit: commitSha
    });
  }
  const profile = resolveTestProfile(repository, manifest, decoded.sha);
  return Object.freeze({
    ...profile,
    packageManifestBlobSha: decoded.sha,
    packageManifestBytes: decoded.bytes,
    sourceCommit: commitSha
  });
}

/**
 * Runs one bounded development task using private source context on local Qwen.
 * Model-generated patches remain proposals: no files, branches, commits, PRs,
 * workflows, settings or releases are changed.
 */
export async function runAutonomousTask(workItem, {
  env = process.env,
  fetchImpl = globalThis.fetch,
  createCollaborator = createBrightdeskCollaborator
} = {}) {
  const validated = validateWorkItem(workItem);
  if (!env || typeof env !== "object") throw new TypeError("env must be an environment-like object.");
  const token = env.BRIGHTDESK_ECOSYSTEM_READ || "";

  const remote = await readRemoteSourceFiles({
    repository: validated.repository,
    ref: validated.ref,
    allowedPaths: validated.allowedPaths,
    token,
    fetchImpl
  });
  const testProfile = await readPinnedTestProfile(
    validated.repository,
    remote.evidence.commit,
    token,
    fetchImpl,
    remote.treeEntries
  );

  const safeWorkItem = {
    ...(workItem.id === undefined ? {} : { id: workItem.id }),
    title: workItem.title,
    objective: workItem.objective,
    context: workItem.context ?? "",
    acceptanceCriteria: [...workItem.acceptanceCriteria],
    allowedPaths: [...validated.allowedPaths],
    dataClass: "private",
    sourceFiles: remote.sourceFiles
  };
  const modelEnv = Object.freeze({
    BRIGHTDESK_ENABLE_LOCAL_QWEN: env.BRIGHTDESK_ENABLE_LOCAL_QWEN === "1" ? "1" : "0",
    BRIGHTDESK_DEVELOPMENT_BUILDER: "brightdesk-local-qwen"
  });
  const collaborator = createCollaborator({ env: modelEnv, fetchImpl });
  if (!collaborator || typeof collaborator.develop !== "function") {
    throw new TypeError("The Brightdesk development collaborator is not available.");
  }

  const development = await collaborator.develop(safeWorkItem);
  if (!development || typeof development !== "object" || Array.isArray(development)) {
    throw fail("The development collaborator returned an invalid result.", "INVALID_DEVELOPMENT_RESULT");
  }

  let patchValidation = null;
  if (development.proposal !== undefined) {
    try {
      patchValidation = validateProposalAgainstSourceFiles(
        development.proposal,
        remote.sourceFiles,
        validated.allowedPaths
      );
    } catch (error) {
      patchValidation = Object.freeze({
        valid: false,
        reasonCode: typeof error?.code === "string" ? error.code : "INVALID_PATCH",
        reason: typeof error?.message === "string" ? error.message : "The proposal could not be matched to the fetched source."
      });
    }
  }

  return Object.freeze({
    taskId: typeof development.taskId === "string"
      ? development.taskId
      : (typeof workItem.id === "string" && workItem.id.trim() ? workItem.id.trim() : "development-task"),
    status: patchValidation && !patchValidation.valid
      ? "invalid-proposal"
      : (patchValidation?.valid === true
        ? (["review-unavailable", "changes-requested", "awaiting-owner-approval"].includes(development.status)
          ? development.status
          : "proposal-validated")
        : (["builder-unavailable", "builder-failed", "blocked-by-policy"].includes(development.status)
          ? development.status
          : "proposal-unavailable")),
    repository: validated.repository,
    ref: validated.ref,
    ...(validated.sourceIssue ? { sourceIssue: validated.sourceIssue } : {}),
    sourceEvidence: remote.evidence,
    testProfile,
    patchValidation,
    development,
    applied: false,
    notice: "Private source was supplied to the local development provider. The proposal was not applied; no commands or GitHub writes were performed."
  });
}

async function readTask(stdin) {
  if (stdin.isTTY) throw new Error("Provide one JSON development task through standard input.");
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

export async function runAutonomyCli({
  env = process.env,
  stdin = process.stdin,
  stdout = process.stdout,
  stderr = process.stderr,
  fetchImpl = globalThis.fetch
} = {}) {
  const workItem = await readTask(stdin);
  const result = await runAutonomousTask(workItem, { env, fetchImpl });
  stdout.write(JSON.stringify(result, null, 2) + "\n");
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runAutonomyCli().catch(error => {
    const code = typeof error?.code === "string" ? error.code : "AUTONOMY_TASK_ERROR";
    const message = typeof error?.message === "string" ? error.message : "The autonomous task could not be completed.";
    process.stderr.write(code + ": " + message + "\n");
    process.exitCode = 1;
  });
}
