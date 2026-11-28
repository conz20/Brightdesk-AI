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


## Additional repository operating controls


Brightdesk-AI is private. Its source, prompts, private reports, credentials, and internal instructions must never appear in public app repositories, installers, update feeds, customer telemetry, or release artifacts.

The auditor is read-only. It cannot write to application repositories, create repair branches, open or merge repair pull requests, publish releases, or change repository settings. Any future repair capability must be isolated, separately permissioned, tested, and reviewed. The owner retains approval of merges, releases, permissions, and repository changes.

The merged Brightdesk-AI workflow restricts the owner-managed private Mac self-hosted runner. Its unit-test job runs only for pull requests authored by `connormolloy12`, scheduled runs on `main`, and owner-triggered manual runs on `main`. The separate read-only inventory job runs only on scheduled `main` or owner-triggered manual `main` runs; it never runs on a pull request or a manually selected feature branch. Both jobs use `contents: read`. Checkout credentials are not persisted, and automatic package-manager caching is disabled. The workflow pins `actions/checkout` v7.0.1, `actions/setup-node` v7.1.0, and `actions/upload-artifact` v7.0.2 to immutable commit SHAs; all three use the Node.js 24 action runtime. The owner-managed Mac runner reports version 2.338.2, above the Node.js 24 action-runtime minimum.

**Branch-protection limitation:** GitHub's current branch metadata reports `main` as `protected: false`. The connected GitHub integration cannot read the classic branch-protection details, and the private-repository rulesets endpoint returned an upgrade restriction. GitHub documents branch protection and rulesets for private repositories as requiring GitHub Pro, Team, or Enterprise; GitHub Free supports them only for public repositories ([branch protection plans](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches) and [ruleset plans](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets)). Brightdesk-AI will remain private and no paid upgrade will be enabled. Therefore, do not claim GitHub-enforced required reviews or status checks are configured; the owner's review remains a manual approval gate.

Use a dedicated GitHub App and short-lived, least-privilege tokens. Do not introduce a broad personal access token. The public Brightdesk-Pages controller must not publish private source, raw private logs, or private build artifacts. One diagnostic attempt exposed a base64-encoded list of failing test names in a public workflow log (run [41614218118](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41614218118)); no assertion messages, source contents, or stack traces were included. This was corrected in [Brightdesk-Pages PR #16](https://github.com/connormolloy12/Brightdesk-Pages/pull/16): the summary is now held in a runner-local temporary file and only its path is passed between steps. The old run log remains and should be deleted by the repository owner from GitHub Actions. Automatic private issue reporting is currently blocked: the runner's separate issue-only token request receives HTTP 422 because the Brightdesk maintenance GitHub App installation has not been granted Issues: Read and write. The workflow restricts that token request to Brightdesk-suite and uses it only to post sanitised test-name summaries to issue #27; the ordinary checkout token remains Contents: Read-only. No Contents: Write permission is requested.

Customer-facing applications must work independently of Brightdesk-AI. No customer should need an AI account, subscription, model provider, private AI service, or Brightdesk-AI credential to use Brightdesk.
