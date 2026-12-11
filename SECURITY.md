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

## Project #4 exact repository and existing-board boundary

Project #4 is permitted to track source work only from the following exact 29 repositories owned by `conz20`: `Brightdesk-suite`, `Brightdesk-Pages`, `Brightdesk-Sheets`, `Brightdesk-Decks`, `Brightdesk-Notes`, `Brightdesk-Database`, `Brightdesk-Forms`, `Brightdesk-AI`, `Brightdesk-Lists`, `Brightdesk-Planner`, `Brightdesk-To-Do`, `Brightdesk-Workspace`, `Brightdesk-Fonts`, `Brightdesk-Localization`, `Brightdesk-Engine`, `Brightdesk-Design-System`, `Brightdesk-Common-Libs`, `Brightdesk-Common-Actions`, `Brightdesk-Developer-Tools`, `Brightdesk-Extensions`, `Brightdesk-Wiki`, `Brightdesk-Release-Tools`, `Brightdesk-Services`, `Brightdesk-Type-Preview`, `Brightdesk-Assets`, `Brightdesk-Printing`, `Brightdesk-Voice`, `Brightdesk-Archives`, and `Brightdesk-Resource-Delivery`.

Do not accept a repository merely because its name begins with `Brightdesk-`. Verify both owner and full repository name against the exact allowlist before reading or tracking source items. Event sender, event receiver, monitor inventory, source markers, branch work items, and the repository-read token must use the same allowlist. If the inventory is incomplete or a source cannot be identified, fail closed without creating cards or changing board fields.

The monitor-side exact selector and existing-board cleanup are being proposed in [Brightdesk-AI PR #74](https://github.com/conz20/Brightdesk-AI/pull/74). That proposal classifies existing linked issues and pull requests, plus source-marked or `[Brightdesk]` monitor-created draft cards, by their source repository. When merged, cards linked to non-allowlisted repositories are to be archived in bounded batches before normal reconciliation proceeds. Ordinary unlinked owner-created notes are preserved. An archive failure or unfinished cleanup must stop further reconciliation. Archiving is not deletion; no card is to be silently discarded.

Until PR #74 is reviewed and merged, do not claim that the monitor-side inventory guard and existing-card cleanup are active on `main`. The protected-main GitHub App token and event forwarder already carry the exact 29-repository allowlist, but the PR is the proposed final monitor-side and board-card enforcement layer.

## Project #4 monitor credentials and board writes

The Project #4 monitor has two independent credential boundaries:

- `BRIGHTDESK_ECOSYSTEM_READ` is a short-lived GitHub App installation token whose repository selection must match the exact 29-name Brightdesk allowlist. It is read-only for repository contents, issues, pull requests, aggregate Checks, and commit-status counts. Never broaden it to all repositories owned by the account or use a `Brightdesk-` prefix as an access rule.
- `BRIGHTDESK_PROJECT_TOKEN` is an owner-managed **classic personal access token** with the `project` scope only. For new work items, the monitor creates a Project draft card containing the source repository, issue/PR number, title and direct GitHub link. A hidden source-node marker lets the monitor match that draft card back to the original item on later runs. This uses Project-board permissions without asking the board token to access private repository content.
- `BRIGHTDESK_ECOSYSTEM_READ` remains the separate short-lived GitHub App token that reads the approved 29-repository inventory, issues, pull requests and exact-head checks. It stays read-only; the Project token is never used to read repository contents, issues or pull requests.
- Fine-grained personal access tokens and GitHub App access tokens are not supported for Projects owned by a user account. Do not substitute one and assume that it can write to the personal Project V2 board.
- The monitor performs a read-only `/user` identity and `X-OAuth-Scopes` preflight. A write-enabled run must stop before board mutations unless the credential is confirmed as a classic PAT for the configured owner with the `project` scope. The preflight reports only yes/no scope presence; it never prints the token or raw response. The Project query also reads each item type and stops before writes if any card is `REDACTED` or its source details are incomplete, so the monitor cannot mistake an unreadable existing private card for missing work and create a duplicate.

Never pass the Project token to pull-request code, feature-branch validation, tests, or untrusted workflows. The public runner may expose it only to the monitor step after checking out monitor code from protected `main`. The existing protected-main monitor is scheduled every 10 minutes in Australia/Sydney. Its scheduled runs and authenticated source-activity dispatches are the normal reconciliation path; pushes remain dry-run, and manual dispatch defaults to dry-run unless the owner explicitly sets `apply=true`. The monitor adds draft Project cards rather than linking private issue/PR records, so it does not require the broad `repo` scope. Before any board write it verifies the Project token belongs to the configured owner and is a classic PAT with the `project` scope. If that preflight or repository inventory fails, it must stop before board changes.

The monitor must fail closed if the installed repository inventory, issue/PR inventory, Project identity, or exact approved Status options cannot be completely read. Dry-run must perform no GraphQL mutations. Limit write-enabled runs to the existing Project #4 board and approved fields. An issue may move automatically to Done only when GitHub reports it closed with the completed reason; a merged pull request must never move its PR card or a linked issue to Done by itself. Acceptance and release evidence require owner review. Preserve owner-selected fields outside the approved automation. Keep private reports and board contents on the ephemeral runner, redact public diagnostics, and never store or print secret values.

The monitor evaluates pull-request checks using the aggregate GitHub commit `StatusCheckRollup`: the PR head commit must match exactly, the rollup state must be `SUCCESS`, and at least one check/status context must be reported. The short-lived repository App token therefore needs Checks: read and Commit statuses: read, in addition to Contents, Issues and Pull Requests: read, to access the aggregate CheckRun and StatusContext counts. It does not query individual CheckRun or StatusContext details. Unknown, missing, empty, pending, skipped, neutral, failed, errored or stale-head evidence never qualifies as a passed check. These permissions are read-only and are not given to the board-write token.

For write-enabled Project #4 runs, public diagnostics may report aggregate completed-mutation and failed-operation counts, plus operation-category counts for card-add and Status-update failures. Emit that same redacted aggregate-only summary to the normal workflow job log whenever `PROJECT4_SAFE_PUBLIC_LOGS=true`, in addition to the GitHub Actions step summary, so failed runs remain diagnosable through supported job-log access. They must never reveal work-item titles, repository names, issue or pull-request numbers, GraphQL response bodies, node IDs, or credential values. Keep detailed diagnostics on the ephemeral runner only; never upload them as artifacts. Treat a failed write run as potentially partial: reconcile the current board before retrying, and never infer that zero writes occurred solely from a failed job conclusion.
