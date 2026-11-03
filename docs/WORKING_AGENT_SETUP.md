# First working Brightdesk-AI agent

## What this first version does

The private GitHub Actions workflow runs daily and can also be started manually. It runs Node.js unit tests, performs a read-only audit of the seven known repositories, and saves a report as a downloadable workflow artifact.

It also lists the four app repositories that have not yet been created. It does not create them.

## One required connection step

The workflow needs a fine-grained GitHub personal access token to read private repositories other than Brightdesk-AI.

Create a fine-grained token in GitHub with:
- Resource owner: connormolloy12
- Repository access: only the Brightdesk repositories to be inspected
- Repository permissions: Contents: Read-only and Metadata: Read-only
- No write permissions

Then add it to Brightdesk-AI → Settings → Secrets and variables → Actions → New repository secret:
- Name: BRIGHTDESK_ECOSYSTEM_READ
- Secret: paste the token

Do not paste the token into chat, a file, a commit, or workflow YAML. Do not reuse a broad personal access token.

## Run it

Open Brightdesk-AI → Actions → Brightdesk ecosystem audit → Run workflow.

Open the completed run and download the brightdesk-audit-report artifact.

A daily run is scheduled for 07:17 UTC. GitHub may delay scheduled runs, and Actions usage is subject to account and service limits. This is not a guarantee of uninterrupted 24/7 execution.

## Current safety boundary

This first agent only reads repository metadata and root directory listings. It cannot modify source, create branches, open pull requests, merge changes, publish releases, or change repository settings. Those capabilities will be added as separate, tested stages with explicit approval gates.
