# Brightdesk AI Security Policy

This policy applies to the private Brightdesk AI engineering repository. It is a project security document, not a vulnerability-reporting service or a guarantee that GitHub private vulnerability reporting is enabled.

## Access model

Brightdesk-AI repository access is owner-only. Do not add collaborators, bots, deploy keys, external applications, or grant additional integration permissions without explicit owner approval for the exact access and scope. Existing workflow credentials and integrations must remain least-privilege and limited to their documented purpose.

## Supported versions and security scope

Assess security fixes against the default `main` branch and the exact affected commit. Any separately deployed internal component must record its supported version and patch status in its own release record. This repository does not offer a bug bounty or a fixed response-time commitment.

This policy covers source code, model and tool integrations, prompts, datasets, dependencies, build and release workflows, secrets, repository configuration, and internal services. Do not copy private source, prompts, models, datasets, build output, or sensitive diagnostic material to an unapproved external service.

## Reporting a vulnerability

- For a private repository, use its existing owner-approved private reporting channel.
- For a public Brightdesk repository, use GitHub's **Security → Report a vulnerability** option only when private vulnerability reporting is enabled.
- If no private route is available, request one without posting exploit details publicly.
- Do not include customer files, personal information, credentials, passwords, API keys, signing keys, private logs, recordings, transcripts, or unreleased source in public issues or discussions.

## Core security boundaries

- Brightdesk-AI is private engineering infrastructure. It must not be bundled into customer products, installers, application packages, update feeds, or telemetry.
- Customer applications must remain usable without Brightdesk-AI, external AI accounts, model-provider credentials, paid APIs, or a continuously running remote service.
- Do not introduce telemetry, advertising, analytics, crash reporting, cloud synchronisation, collaboration services, or customer-content uploads through engineering changes.
- Do not use broad personal access tokens. Cross-repository inspection must use a dedicated, short-lived, least-privilege GitHub App credential with read-only repository permissions. The Project #4 CLI proposal uses a separate owner-managed project-scoped token for the existing board; it is not the repository-read App token, does not imply a GitHub App Projects: write grant, and is not authorised for live use by this draft. It must never write repository source or settings.
- Credential routing is strict: `GITHUB_TOKEN` (the workflow-scoped credential) is for Brightdesk-AI only. If it is missing, do not fall back to `BRIGHTDESK_ECOSYSTEM_READ`; reserve that dedicated read-only credential for the other approved repositories.
- Routine Brightdesk-AI CI, audit, and portfolio checks must use ephemeral GitHub-hosted standard runners, normally Ubuntu, with read-only permissions by default. The two optional Qwen smoke workflows are manual-only and retain the existing owner-managed Apple Silicon runner for local model inference; they are not routine CI or customer release builds. Do not introduce paid hosted macOS runners, make customer software depend on a personal computer/MacBook, or enable paid runner overage. Keep private diagnostics off public logs/artifacts.
- Brightdesk-AI is private, so standard GitHub-hosted runner time draws from the account's included monthly Actions compute allowance; usage beyond the allowance can be billed. Use bounded job timeouts and standard Ubuntu runners only. Check the account's current allowance and spending controls before enabling recurring schedules. This workflow change does not inspect or change billing settings and does not guarantee zero cost.
- The full ecosystem audit starts daily at 08:13 Australia/Sydney (deliberately offset from the top of the hour to reduce schedule congestion). Relevant pull-request updates run the full unit-test suite only; the 29-repository live inventory runs on the daily `main` schedule or owner-triggered manual dispatch, not on every PR update. A separate watchdog checks at 09:17, 10:17 and 11:17 and after main-branch audit completion. It waits for recent active runs, treats a run older than 90 minutes as stale, and may dispatch at most two bounded recovery attempts per Sydney calendar day only when a scheduled run is missing or stale. A completed failed inventory is blocked from automatic repetition; inspect its private report, correct the underlying issue, and use an owner-triggered manual run after review. This avoids repeat API scans for deterministic failures such as incomplete Archive ref parity. This is recovery protection, not a guarantee against GitHub platform outages.
- No Project #4 synchronization schedule is configured in the reviewed Brightdesk-AI workflow set. The monitor remains an unmerged CLI proposal with dry-run as the default. Do not execute live board writes as part of this toolchain or documentation work. Any future owner-approved execution path must verify the board identity, exact five Status options, complete repository/issue/PR inventory, separate repository and project credential scopes, exact-head checks, duplicate-card protection, and mutation cap before changing Status fields.
- The ecosystem audit, portfolio Rust matrix, and native Node-API validation must use unique `github.run_id` concurrency groups with `cancel-in-progress: false`, so a later run cannot replace earlier queued validation. A queued, cancelled, unassigned, or step-less run is not verification.
- The eleven-target portfolio Rust matrix is an expensive validation job: run it when a relevant PR opens, when its workflow or tests change on `main`, or by owner-controlled manual dispatch. Do not run the full matrix on every `synchronize` event; the normal Brightdesk-AI PR test suite must still validate the matrix configuration on each PR update.
- The audit must distinguish inaccessible, partial, rate-limited, and not-checked repositories from verified results. A missing credential or skipped job is never a pass.
- The read-only portfolio audit must inventory source languages/support formats from immutable Git trees and triage Adobe-related evidence in dependency manifests, installer/build files, selected runtime entry points, and design references. Documentation references are informational; dependency declarations, installer/runtime launch candidates, and ambiguous source references require owner review. A text scan is never a compliance certificate, and truncated trees, unreadable blobs, or capped evidence remain partial.
- Portfolio validation must pin each external repository to an exact immutable commit SHA, use only the dedicated Contents: read-only credential, and select test files that actually exist at those pinned revisions. Draft integration branches remain proposals and must not be described as merged to `main`.
- Brightdesk-AI's internal control plane uses Node.js 26.14.0 LTS and Rust 1.100.1 stable. The eleven-target portfolio matrix is pinned per exact immutable source revision and must install only the Node.js/Rust versions declared for that revision. If a source pin does not match its matrix entry, fail before compilation and request review; never silently override it.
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

## Brightdesk-Archives assistance boundary

Brightdesk-Archives is the dedicated private backup/recovery centre for the 28 non-Archive repositories in the 29-repository portfolio. Brightdesk-AI may assist with read-only inventory, manifest validation, backup-status interpretation, exact commit/ref comparisons, checksum review, and preparation of a recovery plan.

- The Archive is never included in its own 27-repository mirror source list. Its separate self-recovery copy must be validated independently.
- Treat `ARCHIVE-MANIFEST.json`, `BACKUP-STATUS.md`, workflow summaries, commit pointers, and checksums as evidence to inspect, not proof by themselves that a backup can be restored. Manifest values such as `backup_status: verified` and recovery timestamps are owner-recorded claims only. The auditor must label them as claims and state that independent verification was not performed.
- A commit SHA reference is not a backup. A merged or enabled workflow is not a successful backup. A copied Git bundle is not a verified recovery until integrity, read-back, exact refs/object SHAs, and a fresh restore have been checked.
- Regression tests must keep manifest-recorded backup/recovery claim fields separate from independent ref-parity, object-integrity, checksum, read-back, and restore evidence.
- Brightdesk-AI must never request, read, echo, persist, or send Archive backup tokens or release credentials to a model. Credentials remain in the owner-controlled GitHub Actions secret store and are used only by the designated backup workflow.
- Brightdesk-AI's Archive integration is read-only. It must not write archive refs, force-push, prune snapshots, delete recovery points, change repository permissions, activate secret-bearing workflows, or perform a production restore.
- A restore plan may identify the source repository, verified recovery SHA, destination, required checks, and rollback point. Actual restore execution requires explicit owner approval, a preserved pre-restore state, isolated validation, and a separate reviewed write-capable workflow.
- The read-only auditor may compare the live branch/tag refs in all 28 non-Archive repositories with the corresponding stable Archive refs by exact name and object SHA. This is **ref-parity evidence only**; it does not independently prove copied object reachability, Git-bundle integrity, private release-asset read-back, checksum integrity, or a fresh restore. The Archive audit remains partial until all 28 source repositories have complete live ref parity; a complete manifest alone cannot produce an OK operational status.
- Never report the Archive as operationally backed up until all 28 working/source repositories and the separate Archive self-recovery copy have passed their documented object-integrity, read-back and restore tests. The auditor must keep manifest claims, live ref parity, independent backup verification and restore evidence as separate results.

The Project #4 monitor proposal uses separate credentials and does not request Projects: write from the repository-read GitHub App token. BRIGHTDESK_ECOSYSTEM_READ is a read-only repository-evidence token; BRIGHTDESK_PROJECT_TOKEN is a separate owner-managed classic token with the project scope only. The code does not create, rotate, expose, or broaden either credential. Do not reuse the Project token for repository reads or the repository token for board writes.

The primary backup controller is maintained in Brightdesk-Pages. Brightdesk-AI supports it by checking inventory and evidence; it does not replace the controller or independently activate backup jobs. The current Archive manifest correctly lists all 29 repositories: 28 working repositories, including private Brightdesk-Resource-Delivery, plus Brightdesk-Archives. This does not mean backup is active or verified. The manifest records the Pages Controller as merged but not configured or activated, every repository backup as not_started, and Archive self-recovery as implemented but not configured or activated. An earlier Pages diagnostic could read 14 of 15 private working sources. The newer scheduled Pages full-mirror attempt [run 47133369849](https://github.com/conz20/Brightdesk-Pages/actions/runs/47133369849) successfully minted its Contents: read token scoped to the 15 private working sources, but failed to create the separate Archive-only Contents: write token; the mirror step was skipped. Token creation is not proof that source content was read or mirrored. The separate Release-Tools recovery write path remains unavailable. Keep backup and self-recovery blocked until the Archive write mechanism is owner-reviewed, the required workflow variables are configured by the owner, and the first baseline/read-back/restore is verified. Brightdesk-AI remains read-only and must not change Archive data, permissions, secrets, or activation settings.

## Release and provenance

Internal builds must be traceable to an exact source commit and reviewed dependency set. Keep signing keys, access credentials, and recovery codes outside Git. A checksum is not a digital signature; do not claim authenticity verification unless the signed artifact and its verification process have been tested.

## Incident handling

- Keep reports and diagnostic evidence confidential.
- Preserve only the minimum non-sensitive evidence required to reproduce an issue.
- Revoke or rotate credentials that may have been exposed.
- Do not copy private source, raw test logs, or customer data to public workflow logs, artifacts, or external services.
- Record the affected component, corrective action, and verification without retaining unnecessary sensitive material.


Routine Brightdesk-AI native-engine, audit and portfolio validation must use GitHub-hosted standard Ubuntu runners. Optional Qwen smoke tests are manual-only and use the existing owner-managed Apple Silicon runner; they are not release or routine CI jobs. Do not use paid hosted macOS runners, paid overage, or a personal computer as a customer release dependency. macOS packaging and installation require separate release evidence and must not be inferred from Linux CI.


## Current verification snapshot — 4 December 2026

The canonical Brightdesk-AI Project #4 monitor work remains on draft PR #39, not PR #45. PR #45 was merged on 4 December 2026 and is no longer an open fallback; its safeguards are consolidated into PR #39. The last tested AI #39 source revision was `c0d5019e751b52b4222720ac002ba1d6223fa740`; public Project #4 validation [run 47200205609](https://github.com/conz20/Brightdesk-Assets/actions/runs/47200205609) used Node.js 26.14.0 and passed 18 focused Project #4 monitor tests and 249 full Node tests. The same run checked Developer Tools PR #19 exact head `f988455c0b1348e1fd9667a38ed6ac4b2411f9a1`, passing 253 Node and 32 Python tests. Later README and SECURITY-only commits advanced the AI PR branch; no new exact-head result is claimed for that docs revision.

That branch-validation path did not receive the project-board credential or broad portfolio credential. The protected-main board-monitor step was skipped; no board read/write or scheduled reconciliation occurred. This is Linux source-test evidence only, not a native macOS/Windows pass, Rust Node-API build, full portfolio audit, live board dry-run, backup, or release verification. Private AI Actions jobs have not supplied a successful exact-head run.

After that successful run, the existing AI PR #39 branch was updated to use immutable `actions/setup-node` **v7.2.0** across its seven workflows and the Qwen workflow-policy test. The new action pin matches the reviewed upstream stable release. The previous 47197900399 results apply to the preceding PR head, not the new action-pin commit; exact-head tests must run again before the new commit is considered validated.

The current AI PR #39 branch uses Node.js 26.14.0 and Rust 1.100.1. AI `main` remains on Node.js 24.22.2 and Rust 1.99.1 until an owner-reviewed change is accepted. No merge, permission/credential update, scheduled activation, board write, Archive backup activation, or release publication was performed.

## Historical review and CI snapshots — 1 December 2026 (superseded)

This section supersedes earlier status notes in this document where they describe the PR #39 head, CI results, repository count, or Archive access.

**Historical record:** the run IDs, credential diagnoses and toolchain review flags in this section describe earlier PR #39 revisions and are retained for traceability. They do not describe the current credentials, PR head, workflow pins or current validation results. The current state is recorded in the 3 December 2026 sections at the end of this document.

- Current portfolio: **29 repositories total (13 public, 16 private)**. This is **28 working repositories, including Brightdesk-AI, plus the separate Brightdesk-Archives recovery repository**. The 28 working repositories are 13 public and 15 private. From Brightdesk-AI, the cross-repository audit checks the other 28 repositories: 27 other working repositories plus Archives.
- Customer scope remains exactly ten products: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. Brightdesk-AI is private internal engineering only; Brightdesk-Resource-Delivery is shared infrastructure, not a product.
- PR #39 remains open, draft and unmerged at `85439c3761996d3ae3617fd56b7af9a5d1f10ee3`, based on `main` at `328a0c410eb72e847b0aaa68a548dae824c0a469`.
- Exact-head documentation freshness [run 46645135501](https://github.com/conz20/Brightdesk-AI/actions/runs/46645135501): **passed**.
- Exact-head Rust Node-API [run 46645135413](https://github.com/conz20/Brightdesk-AI/actions/runs/46645135413): **passed**. The native-required Node test summary was **203 passed, 0 failed, 0 skipped**.
- Exact-head ecosystem audit [run 46645135497](https://github.com/conz20/Brightdesk-AI/actions/runs/46645135497): unit tests **passed (203/203)**; the linked-repository inventory **failed with HTTP 401** for all 28 linked repositories. Brightdesk-AI itself remained readable using its workflow-scoped token.
- Exact-head 11-project portfolio validation [run 46645135442](https://github.com/conz20/Brightdesk-AI/actions/runs/46645135442): all 11 jobs failed at the first cross-repository access check with HTTP 401. No product or Suite checkout, Rust validation, native build or product/Suite test suite ran.
- All four workflow groups received GitHub-hosted runners. The earlier runner-allocation diagnosis is superseded. HTTP 401 does not establish whether the credential is invalid, expired, revoked, incorrectly stored or missing repository access.
- The existing `BRIGHTDESK_ECOSYSTEM_READ` secret still requires owner verification/update through GitHub's authorised secret settings. Its value must never be shared in chat, source, comments, logs or workflow output. The connected GitHub action cannot read or update this secret.
- Archive scope is corrected in merged work: Archives PR #36 and Pages PRs #133, #135 and #137 are merged. The manifest contains all 29 repositories; the Version Register contains 28 working repositories. Backup is **not verified**: all manifest entries remain `not_started`, histories are empty, and no complete mirror, recovery bundle or fresh restore is proven. The latest Pages diagnostic [run 46619490693](https://github.com/conz20/Brightdesk-Pages/actions/runs/46619490693) could read 14/15 private sources; Resource Delivery, Archives and Release-Tools App access blockers remain.
- Review flag: the PR #39 workflow diff uses Node.js **24.22.3** and Rust **1.100.1** for some portfolio matrix entries. These differ from the currently approved Brightdesk baseline pins of Node.js **24.22.2** and Rust **1.99.1**. Do not silently treat the differing values as an approved portfolio-wide pin change; resolve this discrepancy before promoting the PR.
- Keep this PR draft and unmerged. Do not widen permissions, substitute a broad token, use personal/self-hosted runners, run Archive backup/restore operations, merge other PRs, or publish releases as part of this documentation refresh.


## Follow-up exact-head checks — 1 December 2026

These results supersede the immediately preceding PR #39 run snapshot above. They apply to PR #39 head `a9f6f196823ef61d485c17da05dac09afe8ed48b`, based on `main` at `328a0c410eb72e847b0aaa68a548dae824c0a469`.

- Documentation and security freshness [run 46647623011](https://github.com/conz20/Brightdesk-AI/actions/runs/46647623011): **passed**.
- Rust Node-API [run 46647622906](https://github.com/conz20/Brightdesk-AI/actions/runs/46647622906): **passed**.
- Ecosystem audit [run 46647622870](https://github.com/conz20/Brightdesk-AI/actions/runs/46647622870): unit-test job **passed**; the live read-only inventory **failed with HTTP 401** for the 28 repositories outside Brightdesk-AI.
- Portfolio Rust validation [run 46647623034](https://github.com/conz20/Brightdesk-AI/actions/runs/46647623034): **all 11 of 11 matrix jobs failed** at the first repository-access check with HTTP 401. No product or Suite checkout, Rust validation, native build or product/Suite test suite ran.
- All workflow jobs were assigned GitHub-hosted Ubuntu runners. This is an access failure, not a runner-allocation failure. The HTTP 401 response does not establish the credential's underlying cause.

The documentation changes in this follow-up create a newer PR head. The run results above apply to the stated head only; they do not validate the new documentation commit. Fresh exact-head checks are required for that newer head.

The workflow diff still contains Node.js 24.22.3 and Rust 1.100.1 for some portfolio matrix entries. These differ from the approved Brightdesk baseline pins Node.js 24.22.2 and Rust 1.99.1. Keep this as an unresolved review item; this documentation update does not approve a toolchain-policy change.


## Latest completed exact-head verification — 1 December 2026

The immediately preceding PR #39 head was `81e9358bfe80cb43f7323259851bed4ab5778695`, based on `main` at `328a0c410eb72e847b0aaa68a548dae824c0a469`.

- Documentation/security freshness [run 46647904466](https://github.com/conz20/Brightdesk-AI/actions/runs/46647904466): **passed**.
- Rust Node-API [run 46647904349](https://github.com/conz20/Brightdesk-AI/actions/runs/46647904349): **passed**.
- Ecosystem audit [run 46647904339](https://github.com/conz20/Brightdesk-AI/actions/runs/46647904339): unit tests **passed**; cross-repository inventory **failed with HTTP 401**.
- Portfolio Rust matrix [run 46647904367](https://github.com/conz20/Brightdesk-AI/actions/runs/46647904367): **11/11 jobs failed** at the initial repository-access check with HTTP 401. No product or Suite checkout, Rust validation, native build or product/Suite test suite ran.

All jobs used GitHub-hosted Ubuntu. The credential's cause is not established by HTTP 401. The owner must update/verify the existing read-only secret in GitHub's authorised secret settings; never share its value in chat or logs.

This documentation update creates a newer PR head. The above run results apply only to `81e9358`; fresh exact-head checks must be reviewed for the new head. PR #39 remains draft and unmerged. The unresolved Node.js 24.22.3 / Rust 1.100.1 matrix values still differ from the approved baseline pins Node.js 24.22.2 / Rust 1.99.1 and require separate resolution.


## Cross-repository CI credential lifecycle — 1 December 2026

The ecosystem audit and portfolio Rust validation must not store a generated GitHub App installation token as a long-lived Actions secret. Each owner-authorised workflow run must mint a fresh installation token at runtime using the existing Brightdesk GitHub App ID and private key, request **Contents: read** only, and revoke the token at job completion.

Required Brightdesk-AI Actions secrets:

- `BRIGHTDESK_GITHUB_APP_ID`
- `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY` (PEM private key)

The App installation must be limited to the 28 repositories other than Brightdesk-AI (27 other working repositories plus Brightdesk-Archives) and have repository Contents read permission only. The workflow-scoped `GITHUB_TOKEN` remains restricted to Brightdesk-AI. Never use a personal access token, broad fallback credential, static installation token, or a write-capable App token for these read-only checks. Never print credentials or include them in artifacts.

The previous `BRIGHTDESK_ECOSYSTEM_READ` secret is no longer consumed by the two workflows after this change. The owner may remove it only after successful verification of the replacement setup. A missing or incorrectly configured App secret, an unavailable installation, or an excluded repository must remain a visible authentication/access failure; do not mark skipped or inaccessible repositories as verified.


Token scope is explicit in workflow configuration: the ecosystem audit requests only the 28 named non-AI portfolio repositories, while each portfolio matrix job requests only the 11 named validation targets. Do not remove these repository allowlists or broaden them to all repositories.


The pinned GitHub App token action must run on its Node.js 24 runtime. Its inputs are the GitHub App Client ID (Actions secret `BRIGHTDESK_GITHUB_APP_CLIENT_ID`) and matching PEM private key (Actions secret `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`); do not substitute the installation ID.


## Latest authentication verification — 1 December 2026

On PR #39 head `8d99b8d5223ed31d34b026b83049839f426a481d`, the ecosystem audit [run 46651098982](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098982) and all 11 portfolio jobs in [run 46651098889](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098889) failed in `actions/create-github-app-token` before a token was issued. The downloaded logs report that the `client-id` input must be a non-empty string. This establishes that `BRIGHTDESK_GITHUB_APP_CLIENT_ID` was empty or unavailable in that workflow context. The private key input was not validated.

`BRIGHTDESK_ECOSYSTEM_READ` is the runtime environment variable receiving the generated token; it is not the stored Actions secret these workflows read. The required owner-managed secrets are `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`. The connection cannot inspect secret values or updated-at metadata, so it cannot confirm the private-key value or its freshness. Do not rotate or recreate a static `BRIGHTDESK_ECOSYSTEM_READ` token as a substitute. Confirm the two App secrets and the existing read-only repository installation in GitHub Settings, then rerun the exact-head checks. No credential was read or changed here.


## Approved toolchain policy — 2 December 2026

Brightdesk-AI's internal control-plane pins are Node.js **26.14.0 LTS** and Rust **1.100.1 stable**. The portfolio matrix validates each target using the versions declared at its immutable source revision: six original Rust-integration PR heads remain on Node.js 24.22.2 / Rust 1.99.1; Planner, To Do and Workspace are checked on their draft Node.js 26.13.1 / Rust 1.100.1 migration PR heads; Lists and Suite are checked on their exact main revisions. This is a staged migration, not a claim that all product branches have merged the new versions. All candidates must pass exact-head checks before any merge. Prerelease versions are never accepted.


## Project #4 monitor status — 3 December 2026

The Project #4 reconciliation core is present only in the open draft PRs #39 and #45; the PR #45 hardening is being consolidated into PR #39. The reviewed workflow directory contains no Project #4 scheduled workflow, and the monitor is not active on main. Its CLI code defaults to dry-run unless PROJECT4_DRY_RUN=false is explicitly supplied. That explicit write mode is not authorised by the current toolchain-preparation issue; do not run it against the live board.

The credentials are intentionally separate. BRIGHTDESK_ECOSYSTEM_READ is supplied for read-only repository issue/PR evidence. BRIGHTDESK_PROJECT_TOKEN is a separate owner-managed classic token with the project scope only; the monitor uses it for Project #4 reads and writes. It is write-capable even during dry-run because board reads use the same credential; dry-run protects mutation behavior but does not reduce token scope. Never inject it into pull-request, untrusted-branch, preview, or model jobs. The reviewed Brightdesk-AI workflow directory contains no reference to this token, and a regression test now guards that boundary. Any future workflow that receives it must be separately owner-approved and restricted to protected main. The monitor code does not create tokens, change GitHub App permissions, or update secrets. Owner-controlled permissions and credentials must be checked in GitHub settings; never expose their values in chat, source, issues, workflow logs or reports.

When a public-runner wrapper is separately reviewed, it must set PROJECT4_SAFE_PUBLIC_LOGS=true. In that mode, console errors are generic; detailed diagnostics must stay only on the ephemeral runner and must not be uploaded as public artifacts. The local report file is not evidence of a board write. Repository discovery includes case-insensitive Brightdesk- names, including Brightdesk-suite. Source inventory, the exact five Status options, duplicate-card protection, GitHub's actual `changedFiles` count (failing closed when absent), preservation of owner-selected Ready, exact-head CI evidence and mutation limits must all pass before any future owner-authorised update.

No Project #4 schedule was configured or activated by the reviewed PRs. No live board write, token update, permission change, workflow activation, merge, release or backup operation was performed. The new monitor hardening creates a new unverified PR #39 head and requires fresh focused tests and exact-head review before it can be treated as validated.

## Local Qwen smoke-test runner policy — 3 December 2026

The Qwen live-chat and embedding smoke workflows are manual-only (workflow_dispatch); they do not run automatically on feature-branch pushes. They remain on the existing owner-managed self-hosted Apple Silicon runner because the model-server bootstrap and local inference path are macOS-specific in the current workflow. This is an optional local-model smoke test, not routine CI, product packaging, a public release build, or a customer runtime dependency. No GitHub-hosted macOS runner is selected, and no paid runner is authorised.

The workflows now pin Node.js 26.14.0, Rust 1.100.1 for the embedding test, actions/setup-node v7.2.0 at its verified commit SHA, and actions/checkout v7.0.1 at its verified commit SHA. Model and server downloads remain checksum-verified, use temporary runner storage, and are cleaned up on exit. Keep private task data on the local model path; do not send private code or customer content to external model providers. These workflow updates do not change secrets, permissions or product release workflows.

## Current daily maintenance verification — 2 December 2026

Current PR #39 head: 8d9fcf49043c65071e23e4186ee9bd32eede5703. PR #39 remains open, draft and unmerged.

- Project #4 monitor [run 46789490253](https://github.com/conz20/Brightdesk-AI/actions/runs/46789490253): **236 tests passed, 0 failed**. Its synchronization job was skipped because this was a pull-request run; no Project #4 write occurred.
- Ecosystem audit [run 46789490286](https://github.com/conz20/Brightdesk-AI/actions/runs/46789490286): **236 unit tests passed, 0 failed**. Its cross-repository inventory was skipped on the PR; that inventory is reserved for the daily main-branch schedule or owner-triggered manual dispatch.
- Rust Node-API [run 46789490284](https://github.com/conz20/Brightdesk-AI/actions/runs/46789490284): **passed** on Node.js 26.13.1 and Rust 1.100.1, including Rust formatting, Clippy, Rust tests, Linux Node-API addon build and native-required AI tests.
- Documentation/security freshness [run 46789490332](https://github.com/conz20/Brightdesk-AI/actions/runs/46789490332): **passed**.

The full daily repository audit is configured for 08:13 Sydney time. Its watchdog checks at 09:17, 10:17 and 11:17, plus after main-branch audit completion; it recovers missing/stale runs but blocks automatic repetition after a completed failed inventory. No Project #4 schedule is configured in the reviewed workflow set; the monitor remains a draft CLI capability and is not active on `main`.

The audit is not a substitute for backup verification. The previous completed exact-head audit [run 46786186967](https://github.com/conz20/Brightdesk-AI/actions/runs/46786186967) found all 29 repositories readable but reported **0 of 28 working repositories** with exact live branch/tag ref and object-SHA matches in Brightdesk-Archives. No Archive refs were written, and no mirror or restore was run. The Archive gap remains owner-reviewed work.

The portfolio matrix's staged version pins are recorded above. The three stable-update PR heads for Planner, To Do and Workspace passed their own product/Rust/native quality workflows, but the full eleven-target portfolio matrix has not yet been manually dispatched against the refreshed PR heads. Do not claim portfolio-wide success until that separate run completes.


## Latest Brightdesk-AI verification snapshot — 3 December 2026

The last successfully verified PR #39 revision before the current refresh was e97bc201fba07250d88a49459af4c7ae7ba7025e. Brightdesk-Pages hosted support validation [run 46852039776](https://github.com/conz20/Brightdesk-Pages/actions/runs/46852039776), Brightdesk-AI job 143359140068, completed successfully: Node.js regression tests, Rust formatting, Clippy, Rust tests and the native Node-API build all passed. This is exact-head evidence for e97bc20 only.

The current Project #4 monitor implementation includes the latest PR #45 safeguards at source/test revision 7c6e95c9dfb7991f5a54b6901dc84a1c56e84330: case-insensitive Brightdesk repository discovery, safe public-log redaction, GitHub's actual `changedFiles` count (failing closed when missing), preservation of owner-selected `Ready` Status, and explicit GraphQL query-shape coverage. The manual-only Qwen chat/embedding smoke workflows use Node.js 26.14.0 and Rust 1.100.1 on the existing owner-managed Apple Silicon runner; no paid hosted macOS runner is selected. The PR #39 test suite also verifies separate repository/project credentials and rejects any GitHub Actions workflow containing `BRIGHTDESK_PROJECT_TOKEN`, which is write-capable even during dry-run because it is required for board reads. The latest private runs [46915091111](https://github.com/conz20/Brightdesk-AI/actions/runs/46915091111), [46915091150](https://github.com/conz20/Brightdesk-AI/actions/runs/46915091150), and [46915091140](https://github.com/conz20/Brightdesk-AI/actions/runs/46915091140) were each retried twice; all attempts failed before the first job step and returned no logs. This is a runner-startup failure, not a source-test result. The Pages support request [PR #155](https://github.com/conz20/Brightdesk-Pages/pull/155) targets this exact AI revision on Linux and macOS. Its README freshness, Pages `npm ci`/`npm test`, and Archive-controller checks passed (runs 46915177328, 46915177163 and 46915177272); release, installer and Archive-mirror jobs were skipped. The private AI matrix has not run for this revision and remains owner-gated. No complete 29-repository audit, eleven-target product/Suite matrix, or Project #4 board mutation is claimed. PR #39 remains draft and unmerged.


### Regression-test authoring correction — 3 December 2026

The PR #39 Project #4 regression tests now correct over-escaped regex literals in the GraphQL query matcher and workflow-file extension matcher. These source changes still require a real exact-head CI run; no test pass is claimed until GitHub records execution steps and results.


### Exact-head regression matcher and validation note — 3 December 2026

The PR #39 monitor test regexes for extracting the GraphQL query, checking GraphQL delimiters, and locating workflow YAML files have been corrected. The latest private workflow retries still do not reach any source test step, so the corrected tests remain unverified by CI. The Pages support validation passed its public request/controller checks but did not execute private AI source.

### 3 December 2026 — Project #4 exact-head validation follow-up

Brightdesk-Assets Actions run [#149](https://github.com/conz20/Brightdesk-Assets/actions/runs/47099268682) successfully checked out the exact Brightdesk-AI PR #39 head `631d3177515d1863fae005fcd6ce8da5b3aaba36`, passed README freshness, and passed all **18 focused Project #4 monitor tests** using Node.js 26.14.0. The full Node suite exposed one failing test in the Qwen workflow-policy file: the test looked for a pinned model checksum in the embedding workflow instead of the bootstrap script that performs the download and checksum verification.

The test-only correction is committed on the PR #39 branch as `686a8ecf988a4fca6d0c6456ab393f511282ec7d`. It now checks that the workflow calls `scripts/start-local-qwen-embedding.sh` and that this script declares the model checksum. A new exact-head run is required before treating the full suite as passing. This was a read-only validation run; Project #4 was not queried or modified.

### 3 December 2026 — Project #4 exact-head validation result

Brightdesk-Assets Project 4 validation run [#150](https://github.com/conz20/Brightdesk-Assets/actions/runs/47100066119) checked out Brightdesk-AI PR #39 at exact head `a6246acc72f3526e716610556eea9d83e1c5f078`. It passed the focused Project #4 monitor suite (**18 passed, 0 failed**) and the full Brightdesk-AI Node.js suite (**249 passed, 0 failed**) on Node.js 26.14.0. README freshness, exact-head verification, and the additional read-only checks also passed. The protected-main monitor step was skipped, so Project #4 was neither read nor modified.

The run validates the current Node.js regression suite only. It does not validate Rust formatting, Clippy, Rust unit tests, the native Node-API build, or live Project #4 reconciliation. PR #39 remains draft and has not been merged. Its base branch is two commits behind current `main`; that divergence must be resolved and revalidated before merge. The Assets runner update remains in draft PR [#34](https://github.com/conz20/Brightdesk-Assets/pull/34).
## Action pin test correction — 4 December 2026

After actions/setup-node was upgraded to the immutable v7.2.0 SHA `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`, the first full exact-head Node test run failed because two workflow-policy regression tests still asserted the old v7.1.0 action SHA. Both assertions are now aligned to v7.2.0. The focused Project #4 monitor tests had passed, but the full suite failure means the intermediate head was not validated. The corrected test commit creates a new PR head; do not treat the earlier 18/18 focused result as proof that the full suite passes on the new head. Fresh exact-head tests are required.

## Final corrected exact-head test result — 4 December 2026

The current AI PR #39 candidate `bab77c200b667fe9980ade98d9bcf897b6ed18dd` passed the owner-gated public exact-head source validation [run 47199700017](https://github.com/conz20/Brightdesk-Assets/actions/runs/47199700017) on GitHub-hosted Ubuntu using Node.js 26.14.0: the focused Project #4 monitor tests passed **18/18** and the full AI Node.js suite passed **249/249**. The run also passed Developer Tools PR #19's 253 Node and 32 Python audit tests. Private diagnostics were not published; only aggregate counts were reported.

The intermediate head `ffdd8ba...` failed two tests because test expectations retained the old setup-node v7.1.0 SHA after the workflows moved to v7.2.0. Those expectations now match immutable v7.2.0 SHA `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`. This validation skipped Project #4 board access and made no board changes. It is Linux source-test evidence only, not proof of native macOS/Windows AI integration, portfolio audit completion, backup/restore, or release acceptance.

A documentation-only follow-up is being added after this validated code/test revision. Recheck exact-head validation for that new documentation commit before treating the new PR head as tested.
