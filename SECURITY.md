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


## Project #4 activity collection safety — 8 December 2026

The proposed activity collector in Brightdesk-AI PR #64 is read-only. It inventories active pull-request review decisions and threads, default-branch commits since a previous successful monitor run, commit-to-pull-request associations, release/tag metadata, workflow runs, artifact metadata and automated actors. It does not download artifact assets, modify repository data, or mutate the Project board.

The collector must fail closed when a source cannot be fully paginated, the prior successful sweep baseline is missing, a commit file list may be truncated, or Actions: read is unavailable for any portfolio repository. The optional short-lived App token requests Actions: read only; it does not grant that permission or change the installed App. A failed optional token request or inaccessible repository must remain an explicit coverage gap, not a successful zero count.

Default-branch commits are recorded as completed activity evidence with exact commit SHAs and direct source URLs; they are not turned into new Backlog cards. Commits associated with pull requests are not duplicated as standalone activity. Commit-message issue references are matched only to existing issues in the same repository and do not create additional Project items. Documentation-only paths are classified separately but are not proof that help or README content is semantically current. Review approvals and changes-requested decisions count only when the review commit SHA matches the current PR head. Outdated unresolved threads and stale reviews remain visible as evidence but do not block the current head; current unresolved threads and current-head changes-requested reviews are blocking evidence. The merged-PR acceptance safeguard from PR #61 is active on protected `main`. Owner acceptance and release evidence remain required for merged PR work.

PR #64 is based directly on protected `main` after PR #61 merged. Dedicated public GitHub-hosted validation of the previous PR #63 source head passed 49 monitor tests, 17 activity-collector tests and 230 full Node tests. PR #64 contains the same source tree under a new commit SHA and still needs exact-head validation. The optional `Actions: read` App token request failed; workflow-run and artifact collection across all 29 repositories remains permission-blocked. No board writes are enabled.
