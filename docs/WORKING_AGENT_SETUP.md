# Read-only auditor setup

## Status

The corrected workflow and auditor are in draft PR #6. They are not active on main until reviewed and merged. The most recent GitHub Actions attempt failed without returning step details or usable logs, so cloud execution is not verified.

## What this version does

The proposed component validates the approved ten-application list, reads metadata and root directory listings for the seven known repositories, reports inaccessible repositories separately from repositories that have not been created, and reports partial results when metadata is readable but the root listing is not.

It does not inspect full source trees, run application tests, build installers, modify code, create branches, open pull requests, merge, or publish releases.

## Credentials

The workflow receives GitHub's built-in GITHUB_TOKEN, limited to contents: read in this repository. That token may also read public repositories, but it does not automatically grant access to the other private Brightdesk repositories.

An optional BRIGHTDESK_ECOSYSTEM_READ secret can supply a dedicated short-lived GitHub App installation token with read-only access to approved repositories. It is not required for the workflow to run. Do not create or paste a broad personal access token to work around missing access.

The existing GitHub App integration and any token-minting workflow must be reviewed and connected before cross-repository private access is treated as operational. Never put private keys or tokens in workflow files, commits, logs, or chat.

## Run the audit after activation

1. Open the private Brightdesk-AI repository.
2. Open Actions.
3. Select Brightdesk ecosystem audit.
4. Choose Run workflow.
5. Open the completed run and download the brightdesk-audit-report artifact.

The workflow also has a daily schedule. GitHub may delay scheduled jobs, and private-repository runner limits may prevent execution. A missing run is not evidence that the audit passed.

## Current limitations

A successful run proves only that the workflow and repository inventory ran. It does not prove that any app is release-ready. Separate tests must verify application behavior, platform builds, installers, uninstallers, data preservation, update metadata, and rollback.
