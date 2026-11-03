# Read-only auditor setup

## Status

The corrected auditor is merged into the private Brightdesk-AI `main` branch. All six unit tests passed under the required Node.js 24.22.2 runtime using the isolated validation workflow in Brightdesk-Pages.

The private repository's own GitHub Actions job has still failed before runner assignment. The public-runner validation proves the unit tests pass; it does not prove that the private scheduled audit can run.

A read-only inspection through the connected GitHub access verified metadata and root-directory listings for all seven existing suite/application repositories. The current snapshot is in [ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md](ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md).

## What this version does

The auditor validates the approved ten-application list, reads metadata and root directory listings for the seven known repositories, reports inaccessible repositories separately from repositories that have not been created, and reports partial results when metadata is readable but the root listing is not.

It does not inspect full source trees, run application tests, build installers, modify code, create branches, open pull requests, merge, or publish releases.

## Credentials

The private workflow receives GitHub's built-in `GITHUB_TOKEN`, limited to `contents: read` in this repository. That token does not automatically grant access to the other private Brightdesk repositories.

An optional `BRIGHTDESK_ECOSYSTEM_READ` secret can supply a dedicated short-lived GitHub App installation token with read-only access to approved repositories. It is not required for the workflow to run. Do not create or paste a broad personal access token to work around missing access.

The isolated Brightdesk-Pages validation workflow uses a short-lived GitHub App token scoped only to Brightdesk-AI with Contents: read permission. It runs only the built-in unit tests in a network-disabled, read-only container. It does not run the auditor's networked inventory script and does not inspect other application repositories.

Never put private keys or tokens in workflow files, commits, logs, or chat.

## Run the private audit after runner availability is restored

1. Open the private Brightdesk-AI repository.
2. Open Actions.
3. Select Brightdesk ecosystem audit.
4. Choose Run workflow.
5. Open the completed run and download the `brightdesk-audit-report` artifact.

The workflow also has a daily schedule. GitHub may delay scheduled jobs, and private-repository runner limits may prevent execution. A missing run is not evidence that the audit passed.

## Current limitations

A successful run proves only that the workflow and repository inventory ran. It does not prove that any app is release-ready. Separate tests must verify application behavior, platform builds, installers, uninstallers, data preservation, update metadata, and rollback.
