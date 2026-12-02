import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, readFile, rename, unlink, lstat } from "node:fs/promises";
import { dirname, isAbsolute, resolve } from "node:path";

const FORMAT_VERSION = 1;
const MAX_TASKS = 10_000;
const MAX_TASK_BYTES = 24_000;
const MAX_HISTORY = 1_000;
const MIN_LEASE_MS = 5_000;
const MAX_LEASE_MS = 30 * 60 * 1_000;
const MAX_STATE_BYTES = 5 * 1024 * 1024;

const REPOSITORY_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

const TASK_STATES = new Set([
  "pending", "claimed", "source-pinned", "proposed", "patch-validated",
  "sandbox-tested", "draft-pr-created", "owner-review", "blocked", "failed", "cancelled"
]);
const ACTIVE_STATES = new Set([
  "claimed", "source-pinned", "proposed", "patch-validated", "sandbox-tested", "draft-pr-created"
]);
const TERMINAL_STATES = new Set(["owner-review", "blocked", "failed", "cancelled"]);
const TRANSITIONS = Object.freeze({
  claimed: new Set(["source-pinned", "blocked", "failed", "cancelled"]),
  "source-pinned": new Set(["proposed", "blocked", "failed", "cancelled"]),
  proposed: new Set(["patch-validated", "blocked", "failed", "cancelled"]),
  "patch-validated": new Set(["sandbox-tested", "blocked", "failed", "cancelled"]),
  "sandbox-tested": new Set(["draft-pr-created", "owner-review", "blocked", "failed", "cancelled"]),
  "draft-pr-created": new Set(["owner-review", "blocked", "failed", "cancelled"])
});
const EVIDENCE_FIELDS = new Set([
  "sourceCommit", "patchSha256", "testProfileId", "testRunId",
  "testConclusion", "testExitCode", "draftPullRequestUrl", "reasonCode"
]);

function fail(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function safeTaskPayload(task) {
  if (!task || typeof task !== "object" || Array.isArray(task)) {
    throw fail("A JSON development task is required.", "INVALID_QUEUE_TASK");
  }
  const fields = new Set([
    "id", "repository", "ref", "title", "objective", "context",
    "acceptanceCriteria", "allowedPaths", "sourceIssue"
  ]);
  if (Object.keys(task).some(key => !fields.has(key))) {
    throw fail("The queue task contains unsupported fields.", "INVALID_QUEUE_TASK");
  }
  if (typeof task.id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(task.id)) {
    throw fail("The task requires a stable, safe identifier.", "INVALID_QUEUE_TASK");
  }
  if (typeof task.repository !== "string" || !REPOSITORY_NAME.test(task.repository)) {
    throw fail("The task repository must be a valid repository name beneath the fixed conz20 owner.", "INVALID_QUEUE_TASK");
  }
  const ref = task.ref ?? "main";
  if (typeof ref !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._/-]{0,127}$/.test(ref) ||
      ref.includes("..") || ref.includes("//") || ref.includes("@{") ||
      ref.split("/").some(part => !part || part.endsWith(".lock") || part.endsWith("."))) {
    throw fail("The task Git ref is invalid.", "INVALID_QUEUE_TASK");
  }
  for (const field of ["title", "objective"]) {
    if (typeof task[field] !== "string" || !task[field].trim() || task[field].length > 2_000) {
      throw fail(field + " must be non-empty text up to 2,000 characters.", "INVALID_QUEUE_TASK");
    }
  }
  if (task.context !== undefined &&
      (typeof task.context !== "string" || task.context.length > 2_000)) {
    throw fail("Task context must be text up to 2,000 characters.", "INVALID_QUEUE_TASK");
  }
  if (!Array.isArray(task.acceptanceCriteria) || task.acceptanceCriteria.length < 1 ||
      task.acceptanceCriteria.length > 15 ||
      task.acceptanceCriteria.some(item => typeof item !== "string" || !item.trim() || item.length > 500)) {
    throw fail("The task requires 1 to 15 bounded acceptance criteria.", "INVALID_QUEUE_TASK");
  }
  if (!Array.isArray(task.allowedPaths) || task.allowedPaths.length < 1 || task.allowedPaths.length > 5) {
    throw fail("The task requires 1 to 5 approved source paths.", "INVALID_QUEUE_TASK");
  }
  const seen = new Set();
  const allowedPaths = task.allowedPaths.map(path => {
    if (typeof path !== "string" || !path || path.length > 240 ||
        path.startsWith("/") || path.includes("\\") || path.includes("\0") ||
        /[\u0001-\u001f\u007f]/.test(path) ||
        path.split("/").some(part => !part || part === "." || part === "..")) {
      throw fail("A queue source path is not a safe repository-relative path.", "INVALID_QUEUE_TASK");
    }
    const lower = path.toLowerCase();
    const parts = lower.split("/");
    const filename = parts.at(-1) ?? "";
    if (parts.some(part => [".git", "node_modules", "secrets", "credentials", ".ssh", "dist", "target"].includes(part)) ||
        lower.includes(".github/workflows/") || lower === ".github/workflows" ||
        /^\.env(?:\.|$)/.test(filename) || [".npmrc", ".pypirc"].includes(filename) ||
        /(^|\/)(id_rsa|id_ed25519|.*\.(?:pem|p12|pfx|key))$/.test(lower)) {
      throw fail("A queue source path targets a protected location.", "INVALID_QUEUE_TASK");
    }
    if (seen.has(path)) throw fail("Queue source paths must be unique.", "INVALID_QUEUE_TASK");
    seen.add(path);
    return path;
  });

  let sourceIssue;
  if (task.sourceIssue !== undefined) {
    const issue = task.sourceIssue;
    const issueFields = new Set(["repository", "number", "url", "state", "priority", "score"]);
    if (!issue || typeof issue !== "object" || Array.isArray(issue) ||
        Object.keys(issue).some(key => !issueFields.has(key)) ||
        Object.keys(issue).length !== issueFields.size ||
        typeof issue.repository !== "string" || !REPOSITORY_NAME.test(issue.repository) ||
        !Number.isSafeInteger(issue.number) || issue.number < 1 ||
        issue.url !== "https://github.com/conz20/" + issue.repository + "/issues/" + issue.number ||
        issue.state !== "open" ||
        !["action-required", "owner-attention", "inspect", "normal"].includes(issue.priority) ||
        !Number.isSafeInteger(issue.score) || issue.score < 0 || issue.score > 100) {
      throw fail("The source issue reference is invalid or contains unsupported data.", "INVALID_QUEUE_TASK");
    }
    sourceIssue = {
      repository: issue.repository,
      number: issue.number,
      url: issue.url,
      state: "open",
      priority: issue.priority,
      score: issue.score
    };
  }

  const canonical = {
    id: task.id,
    repository: task.repository,
    ref,
    title: task.title,
    objective: task.objective,
    context: task.context ?? "",
    acceptanceCriteria: [...task.acceptanceCriteria],
    allowedPaths,
    ...(sourceIssue ? { sourceIssue } : {})
  };
  const encoded = JSON.stringify(canonical);
  if (BufferByteLength(encoded) > MAX_TASK_BYTES) {
    throw fail("The task exceeds the queue payload size limit.", "INVALID_QUEUE_TASK");
  }
  return canonical;
}

function BufferByteLength(value) {
  return new TextEncoder().encode(value).byteLength;
}

function fingerprint(task) {
  return createHash("sha256").update(JSON.stringify(task), "utf8").digest("hex");
}

function validateEvidence(evidence) {
  if (evidence === undefined) return null;
  if (!evidence || typeof evidence !== "object" || Array.isArray(evidence) ||
      Object.keys(evidence).some(key => !EVIDENCE_FIELDS.has(key))) {
    throw fail("Task evidence contains unsupported fields.", "INVALID_TASK_EVIDENCE");
  }
  const clean = {};
  for (const [key, value] of Object.entries(evidence)) {
    if (key === "testExitCode") {
      if (!Number.isInteger(value) || value < 0 || value > 255) {
        throw fail("The test exit code must be an integer from 0 to 255.", "INVALID_TASK_EVIDENCE");
      }
      clean[key] = value;
      continue;
    }
    if (typeof value !== "string" || !value.trim() || value.length > 512) {
      throw fail("Task evidence values must be bounded non-empty strings.", "INVALID_TASK_EVIDENCE");
    }
    if (key === "sourceCommit" && !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value)) {
      throw fail("Source commit evidence must be a full Git commit SHA.", "INVALID_TASK_EVIDENCE");
    }
    if (key === "patchSha256" && !/^[a-f0-9]{64}$/i.test(value)) {
      throw fail("Patch evidence must be a SHA-256 hash.", "INVALID_TASK_EVIDENCE");
    }
    if (key === "testConclusion" && !["success", "failure", "cancelled", "not-run", "skipped"].includes(value)) {
      throw fail("Test conclusion evidence is invalid.", "INVALID_TASK_EVIDENCE");
    }
    if (key === "draftPullRequestUrl" &&
        !/^https:\/\/github\.com\/conz20\/[A-Za-z0-9._-]+\/pull\/\d+$/.test(value)) {
      throw fail("Draft pull request evidence must be a Brightdesk GitHub PR URL.", "INVALID_TASK_EVIDENCE");
    }
    clean[key] = value;
  }
  if (BufferByteLength(JSON.stringify(clean)) > 4_096) {
    throw fail("Task evidence exceeds its size limit.", "INVALID_TASK_EVIDENCE");
  }
  return clean;
}

function validateWorkerId(workerId) {
  if (typeof workerId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/.test(workerId)) {
    throw fail("A safe worker identifier is required.", "INVALID_WORKER_ID");
  }
  return workerId;
}

function validateLeaseDuration(duration) {
  if (!Number.isInteger(duration) || duration < MIN_LEASE_MS || duration > MAX_LEASE_MS) {
    throw fail("Lease duration must be between 5 seconds and 30 minutes.", "INVALID_LEASE_DURATION");
  }
  return duration;
}

function safeRecord(record, duplicate = false) {
  return Object.freeze({
    taskId: record.taskId,
    fingerprint: record.fingerprint,
    task: Object.freeze({ ...record.task,
      acceptanceCriteria: Object.freeze([...record.task.acceptanceCriteria]),
      allowedPaths: Object.freeze([...record.task.allowedPaths]),
      ...(record.task.sourceIssue
        ? { sourceIssue: Object.freeze({ ...record.task.sourceIssue }) }
        : {})
    }),
    state: record.state,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    attempts: record.attempts,
    lease: record.lease
      ? Object.freeze({ workerId: record.lease.workerId, expiresAt: record.lease.expiresAt })
      : null,
    history: Object.freeze(record.history.map(entry => Object.freeze({
      ...entry,
      evidence: entry.evidence ? Object.freeze({ ...entry.evidence }) : null
    }))),
    ...(duplicate ? { duplicate: true } : {})
  });
}

function validateState(parsed) {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) ||
      Object.keys(parsed).some(key => !["version", "tasks"].includes(key)) ||
      parsed.version !== FORMAT_VERSION || !Array.isArray(parsed.tasks) || parsed.tasks.length > MAX_TASKS) {
    throw fail("The autonomy task journal has an unsupported or invalid format.", "TASK_QUEUE_CORRUPT");
  }
  const seen = new Set();
  for (const record of parsed.tasks) {
    if (!record || typeof record !== "object" || Array.isArray(record) ||
        Object.keys(record).some(key => ![
          "taskId", "fingerprint", "task", "state", "createdAt", "updatedAt",
          "attempts", "lease", "history"
        ].includes(key)) ||
        typeof record.taskId !== "string" || seen.has(record.taskId) ||
        typeof record.fingerprint !== "string" || !/^[a-f0-9]{64}$/.test(record.fingerprint) ||
        !TASK_STATES.has(record.state) || !Number.isFinite(record.createdAt) ||
        !Number.isFinite(record.updatedAt) || record.updatedAt < record.createdAt ||
        !Number.isInteger(record.attempts) || record.attempts < 0 ||
        !Array.isArray(record.history) || record.history.length < 1 || record.history.length > MAX_HISTORY) {
      throw fail("The autonomy task journal contains an invalid task record.", "TASK_QUEUE_CORRUPT");
    }
    if (record.lease !== null) {
      const lease = record.lease;
      if (!lease || typeof lease !== "object" || Array.isArray(lease) ||
          Object.keys(lease).some(key => !["workerId", "tokenHash", "expiresAt"].includes(key)) ||
          typeof lease.workerId !== "string" ||
          !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/.test(lease.workerId) ||
          typeof lease.tokenHash !== "string" || !/^[a-f0-9]{64}$/.test(lease.tokenHash) ||
          !Number.isFinite(lease.expiresAt)) {
        throw fail("The autonomy task journal contains an invalid worker lease.", "TASK_QUEUE_CORRUPT");
      }
    }
    if ((record.state === "pending" || TERMINAL_STATES.has(record.state)) && record.lease !== null) {
      throw fail("A pending or terminal task cannot retain an active lease.", "TASK_QUEUE_CORRUPT");
    }
    if (ACTIVE_STATES.has(record.state) && record.lease === null) {
      throw fail("An active task must retain its worker lease until expiry.", "TASK_QUEUE_CORRUPT");
    }

    const task = safeTaskPayload(record.task);
    if (task.id !== record.taskId || fingerprint(task) !== record.fingerprint) {
      throw fail("The task journal fingerprint does not match its payload.", "TASK_QUEUE_CORRUPT");
    }

    for (const [index, entry] of record.history.entries()) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry) ||
          Object.keys(entry).some(key => !["state", "at", "evidence"].includes(key)) ||
          !TASK_STATES.has(entry.state) || !Number.isFinite(entry.at) ||
          (index === 0 && (entry.state !== "pending" || entry.at !== record.createdAt))) {
        throw fail("The autonomy task journal contains invalid task history.", "TASK_QUEUE_CORRUPT");
      }
      if (entry.evidence !== null) {
        try {
          validateEvidence(entry.evidence);
        } catch {
          throw fail("The autonomy task journal contains unsafe task evidence.", "TASK_QUEUE_CORRUPT");
        }
      }
    }
    seen.add(record.taskId);
  }
  return parsed;
}
function nowValue(now) {
  const value = now();
  if (!Number.isFinite(value) || value < 0) {
    throw fail("The task journal clock returned an invalid timestamp.", "TASK_QUEUE_CLOCK_INVALID");
  }
  return Math.floor(value);
}

export function createAutonomyTaskJournal({
  statePath,
  now = Date.now,
  idFactory = randomUUID
} = {}) {
  if (typeof statePath !== "string" || !isAbsolute(statePath)) {
    throw new TypeError("statePath must be an absolute file path.");
  }
  if (typeof now !== "function" || typeof idFactory !== "function") {
    throw new TypeError("now and idFactory must be functions.");
  }

  const absolutePath = resolve(statePath);
  const lockPath = absolutePath + ".lock";

  async function acquireLock() {
    await mkdir(dirname(absolutePath), { recursive: true, mode: 0o700 });
    let handle;
    try {
      handle = await open(lockPath, "wx", 0o600);
      await handle.writeFile(JSON.stringify({ pid: process.pid, createdAt: nowValue(now) }), "utf8");
      await handle.sync();
      return handle;
    } catch (error) {
      if (handle) await handle.close().catch(() => {});
      if (error?.code === "EEXIST") {
        throw fail("Another task journal writer holds the lock.", "TASK_QUEUE_LOCKED");
      }
      throw error;
    }
  }

  async function withLock(operation) {
    const lockHandle = await acquireLock();
    try {
      return await operation();
    } finally {
      await lockHandle.close().catch(() => {});
      await unlink(lockPath).catch(() => {});
    }
  }

  async function readState() {
    let info;
    try {
      info = await lstat(absolutePath);
    } catch (error) {
      if (error?.code === "ENOENT") return { version: FORMAT_VERSION, tasks: [] };
      throw error;
    }
    if (info.isSymbolicLink() || !info.isFile() || info.size > MAX_STATE_BYTES) {
      throw fail("The autonomy task journal is not a safe regular file.", "TASK_QUEUE_CORRUPT");
    }
    let parsed;
    try {
      parsed = JSON.parse(await readFile(absolutePath, "utf8"));
    } catch {
      throw fail("The autonomy task journal is unreadable or invalid JSON.", "TASK_QUEUE_CORRUPT");
    }
    return validateState(parsed);
  }

  async function writeState(state) {
    const temporaryPath = absolutePath + "." + randomUUID() + ".tmp";
    let handle;
    try {
      handle = await open(temporaryPath, "wx", 0o600);
      await handle.writeFile(JSON.stringify(state, null, 2) + "\n", "utf8");
      await handle.sync();
      await handle.close();
      handle = null;
      await rename(temporaryPath, absolutePath);
    } catch (error) {
      if (handle) await handle.close().catch(() => {});
      await unlink(temporaryPath).catch(() => {});
      throw error;
    }
  }

  function requireLease(record, workerId, leaseToken, currentTime) {
    const safeWorker = validateWorkerId(workerId);
    if (typeof leaseToken !== "string" || !leaseToken ||
        !record.lease || record.lease.workerId !== safeWorker ||
        record.lease.expiresAt <= currentTime ||
        createHash("sha256").update(leaseToken, "utf8").digest("hex") !== record.lease.tokenHash) {
      throw fail("The task lease is missing, expired, or belongs to another worker.", "TASK_LEASE_INVALID");
    }
  }

  return Object.freeze({
    async enqueue(inputTask) {
      const task = safeTaskPayload(inputTask);
      const taskFingerprint = fingerprint(task);
      return withLock(async () => {
        const state = await readState();
        const existing = state.tasks.find(record => record.taskId === task.id);
        if (existing) {
          if (existing.fingerprint !== taskFingerprint) {
            throw fail("This task identifier already exists with different contents.", "TASK_ID_CONFLICT");
          }
          return safeRecord(existing, true);
        }
        if (state.tasks.length >= MAX_TASKS) {
          throw fail("The autonomy task journal has reached its task limit.", "TASK_QUEUE_FULL");
        }
        const timestamp = nowValue(now);
        const record = {
          taskId: task.id,
          fingerprint: taskFingerprint,
          task,
          state: "pending",
          createdAt: timestamp,
          updatedAt: timestamp,
          attempts: 0,
          lease: null,
          history: [{ state: "pending", at: timestamp, evidence: null }]
        };
        state.tasks.push(record);
        await writeState(state);
        return safeRecord(record);
      });
    },

    async claim({ workerId, leaseDurationMs } = {}) {
      const safeWorker = validateWorkerId(workerId);
      const duration = validateLeaseDuration(leaseDurationMs);
      return withLock(async () => {
        const state = await readState();
        const timestamp = nowValue(now);
        const available = state.tasks
          .filter(record => record.state === "pending" ||
            (ACTIVE_STATES.has(record.state) && (!record.lease || record.lease.expiresAt <= timestamp)))
          .sort((a, b) => a.createdAt - b.createdAt || a.taskId.localeCompare(b.taskId));
        const record = available[0];
        if (!record) return null;

        const token = idFactory();
        if (typeof token !== "string" || token.length < 8 || token.length > 256) {
          throw fail("The task journal could not create a valid lease token.", "TASK_LEASE_TOKEN_INVALID");
        }
        if (record.state === "pending") {
          record.state = "claimed";
        }
        record.attempts += 1;
        record.updatedAt = timestamp;
        record.lease = {
          workerId: safeWorker,
          tokenHash: createHash("sha256").update(token, "utf8").digest("hex"),
          expiresAt: timestamp + duration
        };
        if (record.history.length >= MAX_HISTORY) {
          throw fail("The task history has reached its limit.", "TASK_HISTORY_FULL");
        }
        record.history.push({ state: record.state, at: timestamp, evidence: null });
        await writeState(state);
        return Object.freeze({ ...safeRecord(record), leaseToken: token });
      });
    },

    async renewLease({ taskId, workerId, leaseToken, leaseDurationMs } = {}) {
      const duration = validateLeaseDuration(leaseDurationMs);
      return withLock(async () => {
        const state = await readState();
        const record = state.tasks.find(item => item.taskId === taskId);
        if (!record) throw fail("The requested task does not exist.", "TASK_NOT_FOUND");
        const timestamp = nowValue(now);
        requireLease(record, workerId, leaseToken, timestamp);
        if (TERMINAL_STATES.has(record.state)) {
          throw fail("A terminal task cannot renew a worker lease.", "TASK_NOT_ACTIVE");
        }
        record.lease.expiresAt = timestamp + duration;
        record.updatedAt = timestamp;
        await writeState(state);
        return safeRecord(record);
      });
    },

    async transition({ taskId, workerId, leaseToken, nextState, evidence } = {}) {
      if (!TASK_STATES.has(nextState)) {
        throw fail("The requested task state is not supported.", "INVALID_TASK_TRANSITION");
      }
      const cleanEvidence = validateEvidence(evidence);
      return withLock(async () => {
        const state = await readState();
        const record = state.tasks.find(item => item.taskId === taskId);
        if (!record) throw fail("The requested task does not exist.", "TASK_NOT_FOUND");
        const timestamp = nowValue(now);
        requireLease(record, workerId, leaseToken, timestamp);
        if (!TRANSITIONS[record.state]?.has(nextState)) {
          throw fail("The task cannot move from " + record.state + " to " + nextState + ".", "INVALID_TASK_TRANSITION");
        }
        if (record.history.length >= MAX_HISTORY) {
          throw fail("The task history has reached its limit.", "TASK_HISTORY_FULL");
        }
        record.state = nextState;
        record.updatedAt = timestamp;
        record.history.push({ state: nextState, at: timestamp, evidence: cleanEvidence });
        if (TERMINAL_STATES.has(nextState)) record.lease = null;
        await writeState(state);
        return safeRecord(record);
      });
    },

    async getSnapshot() {
      return withLock(async () => {
        const state = await readState();
        return Object.freeze({
          version: state.version,
          tasks: Object.freeze(state.tasks.map(record => safeRecord(record)))
        });
      });
    }
  });
}
