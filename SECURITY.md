# Bright Desk Security Policy

## Reporting a vulnerability

- **Public repositories:** Use the repository's **Security → Report a vulnerability** option only when GitHub private vulnerability reporting is enabled.
- If that private reporting option is unavailable, do not publish exploit details in a public issue, pull request, discussion, or commit. Request a private reporting route without including technical details.
- **Private repositories:** Keep reports within the repository's existing owner-approved private channel. Do not copy source code, credentials, customer content, or private build output to an external service.
- Use a minimal synthetic example. Never attach real customer files, personal information, authentication tokens, passwords, signing keys, recovery codes, private logs, recordings, transcripts, or other sensitive data.

## Scope

This policy covers source code, dependencies, build and release workflows, installers, update/download paths, local data handling, and repository configuration.

Bright Desk software is intended to remain local-first. Security changes must not silently introduce telemetry, advertising, cloud synchronisation, remote AI processing, or customer-content uploads.

## Response and handling

- Treat reports as confidential and share details only with people explicitly approved by Bright Desk.
- Preserve the minimum non-sensitive evidence needed to investigate and reproduce the issue.
- Revoke or rotate any credential that may have been exposed.
- Record the affected component, fix, and verification without retaining unnecessary sensitive material.
- Do not claim that a vulnerability-reporting feature is enabled unless its GitHub setting has been checked.

## Repository access

A report, issue, pull request, fork, or contribution does not grant repository access. Collaboration permissions remain repository-specific and require explicit Bright Desk owner approval.

## Read-only portfolio audit credentials

The **current Brightdesk-AI source auditor** uses one short-lived GitHub App installation token with **Contents: read only** for all **29 approved repositories**. It does not request Pull requests, Issues, Checks, Actions, Commit statuses or any write permission. The token is revoked when the job completes and is not printed, saved as a long-lived secret, or passed to application source code.

The AI auditor inspects repository metadata, pinned default-branch/tree evidence, root contents, manifests, discovered test files, language/toolchain evidence, bounded governance evidence, root README structural metadata, and Archive manifest/backup-status/live-ref evidence. It does not discover or hydrate issue or pull-request inventories. **The existing Project #4 daily monitor owns issue and pull-request discovery**, exact head/base SHA records and its approved Project process; that monitor uses its own separately scoped credentials. The AI audit receives no Project #4 board token and never reads or writes the board.

Brightdesk-Archives has a deliberately restricted content-inspection boundary. The AI auditor may read its repository metadata, root listing, `ARCHIVE-MANIFEST.json`, `BACKUP-STATUS.md`, and Git refs required for source-to-archive ref comparison. It must not recursively inspect the Archive tree, read backup credentials, download or copy backup objects, write Archive refs, initiate a backup, or restore data. The ref comparison covers the other 28 repositories only; Archives never backs itself up. Brightdesk-Resource-Delivery receives ordinary read-only repository inspection and remains shared infrastructure, not a customer product.

Access failures, missing entries, rate limits and incomplete reads must fail the completeness gate rather than be reported as zero or passed. The auditor classifies primary and secondary rate-limit responses separately from permission denials, honours GitHub retry guidance within a bounded delay, and stops further cross-repository inspection after a rate limit is detected. Failed candidate Git-blob reads attach only an allowlisted `git-blob` stage label, HTTP status, classification, parsed remaining-request count and a boolean indicating whether `Retry-After` was present. The public summary emits aggregate counts for those signatures only; it excludes response bodies, repository names, blob paths and SHAs, reset timestamps, retry values, and file content. In particular, a failed Archive manifest or backup-status read is classified before any Archive ref comparison; it must not trigger additional ref requests after GitHub has throttled the audit. A rate-limited or partially read portfolio remains incomplete and never passes.

The current Contents: read-only audit does **not** collect workflow runs, jobs, steps, job logs, commit check-runs or legacy commit-status contexts. Its report must say these categories are **not collected**. Do not infer a passing CI state from repository metadata, README freshness or source tests from a different checkout. Exact-head CI evidence must come from a separate completed run that confirms the exact commit SHA. Do not expand GitHub App permissions as an automatic workaround; any future read-scope change requires a separate owner-reviewed task, minimal permission plan and updated security review.

For each readable repository, the auditor requests the root `README.md` from the exact pinned default-branch commit SHA, validates the GitHub Contents response and 40-character blob SHA, and records only the blob SHA, UTF-8 byte length, line count, first H1 title and heading count in its private report. It does not include the README body in the report, upload it as an artifact, or send it to an AI/model provider. This structural capture is not a semantic compliance certification: `semanticReviewStatus` remains `manual-review-required`. Missing, inaccessible, malformed or rate-limited README evidence is recorded as incomplete and fails the audit completeness gate.

## AI-assisted changes and owner review

Brightdesk-AI may prepare and validate proposals, but it must never approve its own changes and must never merge or publish its own work. Implementation changes must update **README.md and SECURITY.md in the same pull request** and remain subject to owner review and approval.

## Brightdesk-Archives assistance boundary

Portfolio monitoring may read the Archive manifest, backup status, and Git refs only. It must never access, disclose, or transmit Archive backup tokens. It must not write Archive refs, create backups, initiate restores, or activate recovery. Any backup or restore action requires explicit owner approval, a verified backup, and a separately checked restore plan.

## Brightdesk-AI follow-on audit on a public hosted runner

A separately reviewed proposal is recorded in [Brightdesk-Assets PR #58](https://github.com/conz20/Brightdesk-Assets/pull/58). It adds a follow-on workflow after the existing scheduled Brightdesk-Assets Project #4 monitor; it does not add a second daily schedule. The workflow remains inactive on the default branch until the owner reviews and merges the PR.

The proposed audit job has these boundaries:

- It runs on a standard ephemeral GitHub-hosted Ubuntu runner. The validation-branch push is restricted to the owner account and one named branch. The daily trigger is a completed scheduled run from the exact existing Project #4 workflow file on `main`.
- It checks out the reviewed Brightdesk-AI source and performs repository/content inspection with a short-lived GitHub App installation token requesting **Contents: read only** for the exact 29 approved repositories. It does not request Pull requests, Issues, Checks, Actions, Commit statuses or write permission.
- Issue and pull-request inventory remains with the existing Project #4 monitor. The AI audit does not repeat those calls and does not receive that monitor's board credential.
- The token is not printed or stored. Checkout uses `persist-credentials: false`; the token action revokes the installation token during job cleanup.
- Private source, the detailed 29-repository report, test output and diagnostics remain in the ephemeral runner workspace. They are not uploaded as artifacts or printed. The workflow emits only allowlisted aggregate repository/status counts and safe failure categories; the summary excludes repository names, PR titles, file paths, SHAs, URLs and raw error text.
- The audit job does not call the Project #4 monitor, mutate any board, write repository content, change Git refs, create PRs, merge, publish, or start Archive backup/restore operations.
- No model provider is called by the audit. Private source and audit reports are not sent to Gemini, Qwen, or another external service.

This design has been reviewed against the public-runner boundary. **The security review is not merge approval.** Keep the workflow draft until the exact-head hosted tests, the names-free audit result, and owner review have passed. Any change to the runner, token scope, trigger, report output, or data handling requires a renewed security review.

## Zero-spend local Qwen smoke-test boundary

A separate local-model smoke test was completed from the public Brightdesk-Assets GitHub-hosted Ubuntu runner in [run #47977795325](https://github.com/conz20/Brightdesk-Assets/actions/runs/47977795325). This workflow is distinct from the read-only portfolio audit and does not use the Project #4 board credential.

- Brightdesk-AI source is checked out with a temporary GitHub App token scoped to **Contents: read for Brightdesk-AI only**. The token is revoked by action cleanup. The private repository name, validation branch and exact checkout SHA are masked before checkout logs.
- The native Rust Node-API bridge is built on the ephemeral Linux runner. The model server is downloaded from a pinned llama.cpp release and both public Qwen model files are verified against fixed SHA-256 digests before execution.
- Qwen chat and embedding servers bind to **127.0.0.1 only** and use CPU-only inference. No API key, remote inference endpoint, Gemini call, or metered provider is configured.
- The chat prompt is synthetic public test text and is passed through the zero-spend model coordinator. A separate synthetic private-class input is confirmed blocked by coordinator policy; private repository content is not submitted to a model.
- The embedding test submits synthetic code text to the local embedding provider and checks that the native Rust bridge returns a unit-normalised 1,024-dimensional vector.
- Server logs, model files, temporary source logs and private checkout files remain on the ephemeral runner and are removed during cleanup. No model, log or report artifact is uploaded.

This is **Linux local-Qwen smoke-test evidence only**. It does not establish Gemini operation, Windows/macOS operation, model quality for engineering tasks, all-machine performance, or customer-product readiness. Keep Gemini disabled unless its separately approved policy and zero-spend requirement can be satisfied. Do not enable paid macOS runners or paid APIs to extend this test. The hosted workflow and its owner-only trigger must remain under review; the successful run is evidence, not merge approval.

## Project #4 monitor credentials and board writes

The Project #4 monitor has two independent credential boundaries:

- `BRIGHTDESK_ECOSYSTEM_READ` is a short-lived GitHub App installation token for the explicitly approved Brightdesk repositories. It is limited to read-only repository contents, issues, and pull requests.
- `BRIGHTDESK_PROJECT_TOKEN` is an owner-managed **classic personal access token** with the `project` scope only. For new work items, the monitor creates a Project draft card containing the source repository, issue/PR number, title and direct GitHub link. A hidden source-node marker lets the monitor match that draft card back to the original item on later runs. This uses Project-board permissions without asking the board token to access private repository content.
- `BRIGHTDESK_ECOSYSTEM_READ` remains the separate short-lived GitHub App token that reads the approved 29-repository inventory, issues, pull requests and exact-head checks. It stays read-only; the Project token is never used to read repository contents, issues or pull requests.
- Fine-grained personal access tokens and GitHub App access tokens are not supported for Projects owned by a user account. Do not substitute one and assume that it can write to the personal Project V2 board.
- The monitor performs a read-only `/user` identity and `X-OAuth-Scopes` preflight. A write-enabled run must stop before board mutations unless the credential is confirmed as a classic PAT for the configured owner with the `project` scope. The preflight reports only yes/no scope presence; it never prints the token or raw response. The Project query also reads each item type and stops before writes if any card is `REDACTED` or its source details are incomplete, so the monitor cannot mistake an unreadable existing private card for missing work and create a duplicate.

Never pass the Project token to pull-request code, feature-branch validation, tests, or untrusted workflows. The public runner may expose it only to the monitor step after checking out monitor code from protected `main`. Manual write attempts require the exact owner-only command; scheduled runs remain dry-run unless the protected workflow is deliberately changed after validation. The monitor adds draft Project cards rather than linking private issue/PR records, so it does not require the broad `repo` scope.

The monitor must fail closed if the installed repository inventory, issue/PR inventory, Project identity, or exact approved Status options cannot be completely read. Dry-run must perform no GraphQL mutations. Limit write-enabled runs to the existing Project #4 board and approved fields. An issue may move automatically to Done only when GitHub reports it closed with the completed reason; a merged pull request must never move its PR card or a linked issue to Done by itself. Acceptance and release evidence require owner review. Preserve owner-selected fields outside the approved automation. Keep private reports and board contents on the ephemeral runner, redact public diagnostics, and never store or print secret values.

The monitor evaluates pull-request checks using the aggregate GitHub commit `StatusCheckRollup`: the PR head commit must match exactly, the rollup state must be `SUCCESS`, and at least one check/status context must be reported. The short-lived repository App token therefore needs Checks: read and Commit statuses: read, in addition to Contents, Issues and Pull Requests: read, to access the aggregate CheckRun and StatusContext counts. It does not query individual CheckRun or StatusContext details. Unknown, missing, empty, pending, skipped, neutral, failed, errored or stale-head evidence never qualifies as a passed check. These permissions are read-only and are not given to the board-write token.

For write-enabled Project #4 runs, public diagnostics may report aggregate completed-mutation and failed-operation counts, plus operation-category counts for card-add and Status-update failures. Emit that same redacted aggregate-only summary to the normal workflow job log whenever `PROJECT4_SAFE_PUBLIC_LOGS=true`, in addition to the GitHub Actions step summary, so failed runs remain diagnosable through supported job-log access. They must never reveal work-item titles, repository names, issue or pull-request numbers, GraphQL response bodies, node IDs, or credential values. Keep detailed diagnostics on the ephemeral runner only; never upload them as artifacts. Treat a failed write run as potentially partial: reconcile the current board before retrying, and never infer that zero writes occurred solely from a failed job conclusion.

## Public validation boundary

The Brightdesk-Assets public GitHub-hosted workflow checks out a reviewed Brightdesk-AI commit and runs the read-only audit using a short-lived token scoped to Contents: read and Pull requests: read. It runs source tests without receiving the Project #4 board token and must not access or mutate the board. A passing source-validation result is not proof that protected-main board credentials, board permissions, or scheduled reconciliation are operational.
