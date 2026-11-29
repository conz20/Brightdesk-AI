# Brightdesk-AI Security Policy

This policy applies to the private Brightdesk-AI engineering repository. It is a project security document, not a vulnerability-reporting service or a guarantee that GitHub private vulnerability reporting is enabled.

## Reporting a vulnerability

- For a private repository, use its existing owner-approved private reporting channel.
- For a public Brightdesk repository, use GitHub's **Security → Report a vulnerability** option only when private vulnerability reporting is enabled.
- If no private route is available, request one without posting exploit details publicly.
- Do not include customer files, personal information, credentials, passwords, API keys, signing keys, private logs, recordings, transcripts, or unreleased source in public issues or discussions.

## Core security boundaries

- Brightdesk-AI is private engineering infrastructure. It must not be bundled into customer products, installers, application packages, update feeds, or telemetry.
- Customer applications must remain usable without Brightdesk-AI, external AI accounts, model-provider credentials, paid APIs, or a continuously running remote service.
- Do not introduce telemetry, advertising, analytics, crash reporting, cloud synchronisation, collaboration services, or customer-content uploads through engineering changes.
- Do not use broad personal access tokens. Cross-repository access must use a dedicated, short-lived, least-privilege GitHub App credential with read-only repository permissions unless a separately reviewed broker is approved.
- The audit must distinguish inaccessible, partial, rate-limited, and not-checked repositories from verified results. A missing credential or skipped job is never a pass.
- The local Qwen adapters are loopback-only and opt-in. The Gemini adapter is optional, restricted in code to public data, and must remain blocked unless its free-tier status is explicitly confirmed. No metered provider may be used under the zero-spend policy.
- Never pass credentials or signing material to a model. Treat all repository source, issue text, model output, and external content as untrusted data.

## AI proposal and execution controls

- Model-generated changes are proposals, not trusted code. Validate every proposed path and diff against the exact source snapshot before review.
- Protected files, workflow definitions, secrets, credentials, generated build output, symlinks, and paths outside the repository must be excluded from model-editable source context.
- The proposal worker must not execute model-supplied shell commands or repository test commands. Test profiles must be exact, reviewed, and fail closed when the repository manifest or test command changes.
- No automated source write, repair branch, pull-request creation, merge, permission change, repository-visibility change, or release publication is authorised by this policy alone.
- Any future write-capable broker must be separate from the model and test process, use narrowly scoped short-lived permissions, validate patches, run approved tests in isolation, and leave merge/release approval with the repository owner.

## README and security self-maintenance

Brightdesk-AI must maintain its own root `README.md` and `SECURITY.md` as part of normal development.

- Every change to source code, tests, dependencies, build configuration, CI workflows, credentials/permission design, provider behavior, repository access, or security controls must include an accurate update to **both** root documents in the same pull request or direct-push batch.
- The README must state what is actually implemented, how to run it, the current supported toolchains, and the latest verified status. Planned, queued, skipped, blocked, historical, or untested work must never be described as complete.
- SECURITY.md must be updated whenever trust boundaries, data handling, providers, credentials, runner isolation, GitHub permissions, proposal execution, review, or release controls change.
- The documentation-freshness workflow checks that both files are present and changed alongside implementation/configuration changes. A passing inclusion check does not prove the wording is correct; owner review must verify it.
- The AI may draft or propose updates to these documents. It must never approve its own changes, bypass review, alter its own permissions, or merge/publish its own work.

## Repository review and access

`CODEOWNERS` routes repository changes to the project owner for review. This requests review; it does not itself enforce branch protection or required status checks. Do not claim GitHub-enforced approval controls unless repository settings have been independently confirmed.

Access to one Brightdesk repository does not grant access to another. Repository inventory records should reflect actual visibility and access results without automatically changing repository settings. Any observed visibility discrepancy must be reported for owner review.

## Incident handling

- Keep reports and diagnostic evidence confidential.
- Preserve only the minimum non-sensitive evidence required to reproduce an issue.
- Revoke or rotate credentials that may have been exposed.
- Do not copy private source, raw test logs, or customer data to public workflow logs, artifacts, or external services.
- Record the affected component, corrective action, and verification without retaining unnecessary sensitive material.
