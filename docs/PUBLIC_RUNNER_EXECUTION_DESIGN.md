# Private agent execution through the public maintenance controller

## Decision status

Proposed architecture only. Do not enable private-agent checkout from a public repository workflow until this design has been reviewed, the workflow changes have been tested, and the owner has explicitly approved the integration.

## Goal

Avoid consuming private-repository GitHub-hosted runner allowance while keeping Brightdesk-AI private. GitHub documents standard GitHub-hosted runners as free for public repositories and for self-hosted runners; private repositories draw on plan-included compute and may be blocked when the allowance is exhausted and no valid payment method is available.

The existing public Brightdesk-Pages maintenance controller already runs scheduled jobs successfully and checks out approved private application repositories with a read-only secret. It may be a suitable scheduler/runner host, but its public workflow must not receive broad access or publish private data.

## Proposed execution flow

1. A schedule or owner-triggered workflow on the protected Brightdesk-Pages `main` branch starts the job.
2. A separate secret, `BRIGHTDESK_AI_SOURCE_READ`, permits read-only checkout of only the private Brightdesk-AI repository. Do not reuse the app-repository token.
3. Checkout uses `persist-credentials: false`; the secret is not passed to agent code and is not written to files or logs.
4. Pin the private agent checkout to a reviewed commit SHA or signed release tag. Never execute code from a Brightdesk-AI pull-request branch.
5. Run the private agent in an isolated job/container with no public artifact containing source, prompts, plans, repository contents, or raw model output.
6. Start with read-only repository access. When draft-PR creation is approved, mint a short-lived GitHub App installation token scoped only to the allowlisted Brightdesk repositories and only to Contents: read/write plus Pull requests: read/write. Do not grant admin, Actions, secrets, releases, or repository settings permissions.
7. The agent may create isolated branches and draft pull requests. It cannot merge, publish, change branch protection, or modify its own governance.
8. The workflow emits only a small sanitized status summary: run ID, agent version, repository identifiers, test counts, pass/fail status, and links to draft PRs. Never include source excerpts, diffs, prompt text, environment variables, tokens, file paths revealing private internals, or raw stack traces.
9. Destroy the runner workspace at job completion. Do not cache private source or agent state in a public repository cache.

## Required protections

- Public controller workflow must run private-agent jobs only for `schedule` and `workflow_dispatch`, never for `pull_request`, `pull_request_target`, fork events, or untrusted branch pushes.
- The public controller's `main` branch and workflow files must be protected by owner-controlled branch rules and required review.
- Do not use `pull_request_target` to check out or execute untrusted PR code.
- Use a separate, read-only source secret for Brightdesk-AI checkout. Do not expose it to shell steps after checkout.
- Use separate credentials for reading source and proposing pull requests.
- Keep agent logs private or suppress them; only publish a deliberately sanitized summary.
- Do not send private source, prompts, or customer data to external model providers unless that provider and data handling have been explicitly approved.
- Do not allow the agent to alter the public controller workflow or its secrets.
- Audit dependencies and pin third-party Actions to immutable commit SHAs.

## Limits and honest availability

Public standard GitHub-hosted runners do not consume private-repository compute allowance, but GitHub can still delay or disable workflows, impose concurrency limits, and change service terms. This is not an unlimited or guaranteed 24/7 compute service. Scheduled jobs are best-effort and should resume from durable checkpoints.

A genuinely always-on autonomous worker requires a continuously available host. Free tiers have limits and can be suspended; paid compute may be required for guaranteed capacity. Do not incur charges or create a paid service without owner approval.

## Approval gate

Before implementing this design, the owner must review:
- The public controller workflow diff.
- The exact permissions of each secret/token.
- The private-source checkout path and log/artifact handling.
- The model/inference provider and what data it receives.
- The proposed draft-PR scope.

Until those checks pass, the current public controller remains limited to its existing private-app maintenance workflow, and Brightdesk-AI stays private and inactive as an autonomous runtime.
