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

A report, issue, pull request, fork, or contribution does not grant repository access. Collaboration permissions remain repository-specific and require explicit Bright Desk owner approval. Cross-repository automation is limited to the exact approved 29-repository Brightdesk allowlist; unrelated repositories and non-Brightdesk projects are out of scope.

## Project #4 monitor credentials and board writes

The Project #4 monitor has two independent credential boundaries:

- `BRIGHTDESK_ECOSYSTEM_READ` is a short-lived GitHub App installation token for the explicitly approved Brightdesk repositories. It is limited to read-only repository contents, issues, pull requests, and aggregate pull-request check evidence. The Project #4 workflow requests **Contents: read, Issues: read, Pull requests: read, Checks: read, and Commit statuses: read**; it does not give this repository-reading token board-write capability.
- `BRIGHTDESK_PROJECT_TOKEN` is an owner-managed **classic personal access token** for the user-owned Project #4 board. Its intended least-privilege configuration is the `project` scope only. For new work items, the monitor creates a Project draft card containing the source repository, issue/PR number, title and direct GitHub link. A hidden source marker lets the monitor match that draft card back to the original item on later runs. The Project token is not used to access private repository content.
- `BRIGHTDESK_ECOSYSTEM_READ` remains the separate short-lived GitHub App token that reads the approved 29-repository inventory, issues, pull requests and aggregate exact-head checks. It stays read-only; the Project token is never used to read repository contents, issues or pull requests.
- Fine-grained personal access tokens and GitHub App access tokens are not supported for Projects owned by a user account. Do not substitute one and assume that it can write to the personal Project V2 board.
- The monitor performs a read-only `/user` identity and `X-OAuth-Scopes` preflight. A write-enabled run must stop before board mutations unless the credential is confirmed as a classic PAT for the configured owner with the `project` scope. The preflight reports only yes/no scope presence; it never prints the token or raw response. The Project query also reads each item type and stops before writes if any card is `REDACTED` or its source details are incomplete, so the monitor cannot mistake an unreadable existing private card for missing work and create a duplicate.

Never pass the Project token to pull-request code, feature-branch validation, tests, or untrusted workflows. The public runner may expose it only to the monitor step after checking out the monitor source from Brightdesk-AI main. Brightdesk-Assets PR [#66](https://github.com/conz20/Brightdesk-Assets/pull/66) merged on 11 December 2026 and changed the existing protected-main monitor to run one full reconciliation every **10 minutes** (`*/10 * * * *`) on GitHub-hosted Ubuntu. The scheduled path is configured to apply the existing bounded Project #4 reconciliation after the source-read and Project-token checks pass. Push-triggered runs remain dry-run. Manual dispatch defaults to dry-run and only applies a one-off write when the owner explicitly selects apply=true on main. The latest verified post-merge run, [Brightdesk-Assets run #48756029348, attempt 2](https://github.com/conz20/Brightdesk-Assets/actions/runs/48756029348), was a push-triggered dry-run: 29 repositories checked, zero failed operations, zero board mutations, 18 planned changes and 86 deferred items. This does not establish a successful scheduled execution or specific board changes.

The monitor adds Project draft cards rather than linking private issue/PR records, so the board token does not need the broad repo scope. Fine-grained personal access tokens and GitHub App tokens are not supported for this user-owned Project V2 board. The Project token remains separate from the read-only repository App token.

The installed portfolio App does not currently grant Actions: read across the 29 source repositories. Activity collection that needs to list workflow runs or artifacts remains blocked until the owner separately reviews and approves that installation permission. The proposed event-driven sender is also separate from the periodic scan: Brightdesk-Assets PR #69 and Brightdesk-AI PR #77 remain draft/unmerged, and the owner-managed BRIGHTDESK_PROJECT4_DISPATCH_TOKEN has not been configured or verified. The 10-minute full scan does not depend on event forwarding. A permission failure is unavailable evidence, not a zero count.

The monitor must fail closed if the installed repository inventory, issue/PR inventory, Project identity, or exact approved Status options cannot be completely read. Dry-run must perform no GraphQL mutations. Limit write-enabled runs to the existing Project #4 board and approved fields. An issue may move automatically to Done only when GitHub reports it closed with the completed reason; a merged pull request must never move its PR card or a linked issue to Done by itself. Acceptance and release evidence require owner review. Preserve owner-selected fields outside the approved automation. Keep private reports and board contents on the ephemeral runner, redact public diagnostics, and never store or print secret values.

The monitor evaluates pull-request checks using the aggregate GitHub commit `StatusCheckRollup`: the PR head commit must match exactly, the rollup state must be `SUCCESS`, and at least one check/status context must be reported. The short-lived repository App token therefore needs Checks: read and Commit statuses: read, in addition to Contents, Issues and Pull Requests: read, to access the aggregate CheckRun and StatusContext counts. It does not query individual CheckRun or StatusContext details. Unknown, missing, empty, pending, skipped, neutral, failed, errored or stale-head evidence never qualifies as a passed check. These permissions are read-only and are not given to the board-write token.

For write-enabled Project #4 runs, public diagnostics may report aggregate completed-mutation and failed-operation counts, plus operation-category counts for card-add and Status-update failures. Emit that same redacted aggregate-only summary to the normal workflow job log whenever `PROJECT4_SAFE_PUBLIC_LOGS=true`, in addition to the GitHub Actions step summary, so failed runs remain diagnosable through supported job-log access. They must never reveal work-item titles, repository names, issue or pull-request numbers, GraphQL response bodies, node IDs, or credential values. Keep detailed diagnostics on the ephemeral runner only; never upload them as artifacts. Treat a failed write run as potentially partial: reconcile the current board before retrying, and never infer that zero writes occurred solely from a failed job conclusion.
