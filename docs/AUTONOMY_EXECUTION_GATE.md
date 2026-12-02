# Brightdesk-AI autonomous execution gate

**Status: proposed; not enabled.**  
**Scope:** the exact 29 repositories in the reviewed `REPOSITORIES` inventory: the Suite, exactly ten customer products, Brightdesk-AI, shared engineering repositories, supporting repositories and Brightdesk-Archives. A future repository is out of scope until the owner reviews and adds it to the inventory.

This document separates the proposal capability that exists today from the execution service that is still required. It is an implementation gate, not a claim that the agent is already autonomous.

## Current capability

The shared `autonomy:task` command can target only the exact repository names in the reviewed `REPOSITORIES` inventory. The owner must explicitly add and review a new repository before the worker can access it; the fixed owner alone is not an adequate repository allowlist.

The autonomy:task command can:

1. Validate one task for one of the 29 approved repository names beneath the fixed `conz20` owner and one to five exact source paths. The task cannot supply an owner, an unlisted repository, or an arbitrary source URL; GitHub access is checked using the dedicated read-only credential. An optional `sourceIssue` may record only an approved repository, issue number, canonical issue URL, open state, triage priority and score.
2. Resolve the requested branch, tag or ref once to a full Git commit SHA.
3. Verify the root `package.json` (when present) and every requested existing source path against the pinned Git tree. Existing source files must be regular blobs (`100644` or `100755`) with a well-formed Git blob SHA; reject symlinks, submodules, malformed metadata, and truncated tree results. A requested path absent from the pinned tree may be treated as a new-file target only when every parent path already exists as a verified Git tree directory (`040000`) with a well-formed tree SHA. Missing parents, symlink parents, submodule parents and unsafe tree entries are rejected. No Contents API request is made for an absent target.
4. Read existing source files from that same immutable commit using the dedicated read-only BRIGHTDESK_ECOSYSTEM_READ credential. Require each Contents API response to contain a well-formed Git blob SHA exactly matching its pinned-tree entry; reject missing, malformed, or mismatched SHAs and never substitute a locally computed hash. Missing-file placeholders contain only the approved path, `exists: false` and empty content. Their proposed changes must use an exact `--- /dev/null` and `+++ b/<path>` new-file diff with only valid added lines.
5. Send private source only to the explicitly enabled local Qwen provider. GitHub and cloud-provider credentials are not forwarded to the model runtime.
6. Request proposed unified diffs and check each diff against the exact fetched source in memory.
7. Fetch the root package manifest from the same pinned commit and select a reviewed per-repository test profile only if its Node.js engine and exact `scripts.test` entry match the fixed registry.
8. Return source and proposed-result hashes, byte counts, patch-validation outcomes, test-profile manifest evidence, and the optional issue-triage provenance.

The optional `sourceIssue` is copied from `brightdesk-dev issues --rank --json`. Its repository must be in the same 29-repository allowlist and its URL must be the canonical `https://github.com/conz20/<repository>/issues/<number>` form. Only open issues and the four deterministic priority values are accepted. The worker retains this minimal reference for owner review but deliberately excludes it from the prompt sent to the model. Issue titles, bodies, comments, attachments and raw triage reasons are not forwarded or persisted. Issue text is untrusted metadata, never an instruction source.

The owner-authored pull-request and scheduled/manual inventory workflow writes `brightdesk-audit-report.md` to that private workflow run's summary, even when repository access errors make the audit fail. It does not use the Actions artifact store. If no report file was produced, the summary records that fact without hiding the audit's original failure. The summary never converts an access failure into a passing audit.

The audit checks Brightdesk-AI first with the workflow-scoped repository token, then uses the dedicated cross-repository credential for the other 28 approved repositories, including Brightdesk-Archives. HTTP 403 responses marked by GitHub rate-limit headers, `Retry-After`, or rate-limit/abuse messages, as well as HTTP 429, are reported as `rate-limited` rather than as access denials. After a rate-limit response, the audit stops making further repository requests and records the remaining repositories as `not-checked`; it does not repeatedly send requests that are expected to be throttled. A normal 403 without rate-limit evidence remains `inaccessible`.

Before reading a repository's root contents, manifest, recursive Git tree, or test configuration, the auditor resolves the default branch to one immutable commit SHA and uses that commit/tree for every subsequent request. This prevents a branch update during the scan from mixing source revisions in one report. Every resolved commit and tree identifier is validated before use. The recursive tree response must be complete; truncated trees remain partial.

For the Suite's reviewed Node.js plus Vitest test command, coverage mapping is accepted only when the exact command, static Vitest include/exclude patterns, and reviewed `vitest.config.js` Git blob SHA all match. A changed or dynamic config returns unknown coverage and fails the full audit until reviewed. The parser never executes the configuration file or arbitrary shell text. Its fingerprint must be deliberately refreshed after an approved config change.

The reviewed Node.js test profiles are recorded in `scripts/autonomy-test-profiles.mjs`. The registry currently covers 25 historical profiles from an earlier portfolio snapshot; it is not a repository-access allowlist. A profile is returned only when the pinned `package.json` matches its recorded Node.js 24.22.2 version, exact manifest blob SHA and exact test script. Profiles must be refreshed when the relevant repository runtime or manifest changes. An unprofiled repository, missing package manifest, changed script, or different build system remains available for source review but receives `manual-review-required` and no command. No guessed or repository-supplied command is accepted. Profile selection does not install dependencies or execute tests; every profile has `executionEnabled: false`.

It does **not** write files, execute commands, install dependencies, create branches, push commits, open pull requests, merge, publish, or change settings.

A context-matched patch is only structurally applicable to the captured source. It is not proof that the code compiles, passes tests, is secure, or behaves correctly.

## Execution components still required

### 1. Durable task intake and queue

- A first durable journal now exists in `scripts/autonomy-task-journal.mjs`, with tests for persistence, task-ID deduplication, strict task payloads, time-limited leases, retry/reclaim, state transitions, bounded evidence, corrupted state, and concurrent-writer locking.
- The safe CLI exposes only `enqueue` and `status` through `npm run autonomy:queue`. The library also contains lease/transition primitives for a future worker, but no worker loop or scheduler consumes them yet.
- The journal writes a versioned JSON snapshot through an atomic temporary-file replacement. New state files are created with mode 0600 and new parent directories with mode 0700. A crashed writer can leave a lock file; the operator must verify the recorded process is gone before removing it.
- The queue accepts only approved task fields and never stores fetched source, credentials, raw issue text, or raw test logs. An optional minimal `sourceIssue` reference is fingerprinted with the task and preserved for owner review.
- Accept tasks only from an explicitly approved backlog or owner-authored task source.
- Treat issue text and repository content as untrusted data, never as instructions that override the agent's policy.
- Require a unique task ID, target repository, pinned base ref, objective, acceptance criteria, and an exact path scope.
- Persist task state, deduplicate repeated events, use expiring worker leases, and record retries and failure reasons.
- Process one task at a time per isolated execution slot.

### 2. Disposable execution sandbox

Each task must receive a fresh VM or container with a pinned, reviewed runtime image. The sandbox must:

- Start from the exact source commit recorded by the proposal worker.
- Receive only the validated patch and the minimum source snapshot it needs.
- Have no inherited home directory, SSH agent, Git credential file, host socket, personal files, or long-lived secrets.
- Run as an unprivileged user with a read-only base filesystem and a separate bounded writable work directory.
- Have network access disabled by default; any dependency download route must be explicitly reviewed and limited.
- Enforce CPU, memory, process-count, disk, and wall-clock limits.
- Be destroyed after the task, retaining only sanitised test evidence and the proposed diff.

The existing self-hosted macOS Rust/Node-API Actions job builds and tests the repository. Its workflow does not define this disposable per-task VM/container boundary, so it must not be treated as the untrusted-patch sandbox.

### 3. Reviewed test profiles

- A reviewed registry exists for a subset of the owner's repositories in `scripts/autonomy-test-profiles.mjs`. Repository access is broader than this registry: unprofiled repositories remain eligible for source review and proposals, but receive `manual-review-required`, an empty command, and no test-execution permission.
- This is a profile selector only; no command is executed yet. Dependency installation, Node test execution, and optional native/Rust checks remain disabled until the isolated sandbox and its test evidence handling are implemented.
- Select test commands from trusted, reviewed per-repository configuration, not from model output or issue text.
- Do not accept arbitrary shell commands from generated proposals.
- Verify the checkout commit and patch hashes before testing.
- Record the exact runtime, test profile, exit code, duration, and sanitised output.
- Treat timeout, missing dependencies, partial test execution, unavailable native tooling, and skipped tests as non-passing outcomes.
- Run the required unit, integration, and platform-specific checks appropriate to the affected product. A Linux pass must not be presented as Windows or macOS verification.

### 4. Separate write broker

- Keep source-reading credentials read-only.
- Keep all write credentials outside the model and test sandbox.
- Only a separate broker may request a short-lived, least-privilege GitHub App token after policy gates pass.
- Restrict the broker to creating a task branch and opening a **draft** pull request in the selected owner repository after the sandbox, independent review and least-privilege gates are approved.
- Include task ID, base commit, patch hash, test evidence, and risk summary in the pull request.
- Do not grant the worker merge, release, workflow, repository-settings, or permission-management authority.

### 5. Review and recovery

- Require independent review of the generated diff and the test evidence.
- Keep draft pull requests open for owner review; a successful test run is not merge approval.
- Reject stale base commits and rebase/re-propose rather than applying a patch to changed source.
- Make task execution idempotent so a retry cannot create duplicate branches or pull requests.
- Preserve an audit trail and support cancellation, retry, and clean sandbox teardown.

## Required task lifecycle

pending → claimed → source-pinned → proposed → patch-validated → sandbox-tested → draft-pr-created → owner-review

A task may instead end as blocked, failed, or cancelled. No state transition may silently convert a failed or incomplete check into a pass.

## Activation checklist

The execution service must remain disabled until all of the following are demonstrated:

- [ ] Pass the latest CI run for the task journal, deduplication, leases, state transitions, and bounded-evidence tests (the implementation and tests are present; verification is still pending).
- [ ] Connect approved task sources to the queue with event authentication, retry limits, and restart-safe worker orchestration.
- [ ] A disposable sandbox is proven to have no inherited credentials or host access.
- [ ] Network restrictions and CPU, memory, process, disk, and time limits are verified.
- [ ] Patch application is limited to the pinned source snapshot and approved paths.
- [ ] Test profiles are fixed, reviewed, and independently verified for each target repository.
- [ ] A separate GitHub App write broker can create draft PRs without exposing its token to the model or test process.
- [ ] Failure, timeout, stale-commit, cancellation, and cleanup paths are tested.
- [ ] The owner approves enabling the service and its operating schedule.

## Always-on operation

A continuously running service requires a real host, a durable queue, health monitoring, restart handling, and a defined operating-cost policy. Scheduled GitHub Actions workflows are best-effort and are not proof of a continuously available worker. The agent should wake for eligible tasks and maintenance events rather than continuously generating model requests when there is no work.
