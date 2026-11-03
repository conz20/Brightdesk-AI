# Private agent execution through the public maintenance controller

## Status

Proposed architecture only. It is not enabled by this branch. The public controller must not check out or execute Brightdesk-AI until the owner has reviewed the workflow diff, exact permissions, secret handling, model provider, data exposure, and draft-PR scope.

## Goal

Avoid consuming private-repository runner allowance while keeping Brightdesk-AI private. A public Brightdesk workflow may be a suitable scheduler and runner host, but it must not publish private source, prompts, plans, raw model output, audit reports, or stack traces.

## Required execution controls

1. Start only from the protected default branch on schedule or workflow_dispatch.
2. Never run private-agent code for pull_request, pull_request_target, fork events, or untrusted branch pushes.
3. Use a dedicated read-only source credential for Brightdesk-AI. Do not reuse the app-maintenance token.
4. Check out a reviewed commit SHA; never execute code from an unreviewed agent branch.
5. Use persist-credentials: false. Do not pass source credentials to the agent process.
6. Keep the runner workspace, logs, caches, and artifacts private. Publish only a deliberately sanitized status summary.
7. If draft pull request creation is later approved, mint a separate short-lived token scoped to the allowlisted repositories and minimum Contents/Pull requests permissions.
8. The agent cannot merge, publish, change branch protection, alter controller workflows, or modify its own governance.
9. Destroy the workspace after each job and never cache private source in the public controller repository.

## Model provider

No model provider is configured by this design. Before any private source is sent to an external model, approve the provider, data handling, retention, and exact data classes. Do not add API keys or paid services automatically.

## Availability

Public hosted runners may avoid private-repository compute allowance, but remain subject to GitHub concurrency, scheduling, service limits, and outages. This does not provide an always-on 24/7 worker. Do not incur paid hosting charges without explicit approval.

## Approval gate

Keep this route disabled until the public workflow diff, credentials, source-checkout process, logging, artifacts, model provider, and repair permissions have all been reviewed and approved.
