# Brightdesk-AI

Brightdesk-AI is Brightdesk's private engineering assistant and development control plane. It supports read-only repository inspection, code analysis, opt-in model collaboration, and bounded development proposals across the Brightdesk ecosystem.

It is internal engineering infrastructure, not a customer application. It is not included in customer installers, application packages, update feeds, or customer runtime dependencies.

<p align="center"><img src="docs/brightdesk-portfolio-architecture.svg" alt="Brightdesk Office Suite with exactly ten customer applications and a separate private Brightdesk-AI engineering control plane" width="100%"></p>

Repository access is owner-only. Adding a collaborator, bot, deploy key, or external integration requires explicit owner approval for the exact access requested.

## Brightdesk portfolio

The live GitHub account inventory contains **29 repositories** (13 public and 16 private):

- **1 shared desktop Suite:** Brightdesk-suite.
- **Exactly 10 customer applications:** Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.
- **1 separate engineering control plane:** Brightdesk-AI.
- **14 shared engineering repositories:** Design-System, Fonts, Localization, Engine, Common-Libs, Common-Actions, Developer-Tools, Extensions, Wiki, Release-Tools, Resource-Delivery, Services, Printing, and Voice.
- **2 supporting repositories:** Type-Preview and Assets.
- **1 dedicated archive repository:** Brightdesk-Archives; it is backup/recovery infrastructure, not a product or ordinary supporting library.

The Suite is not an eleventh application. Brightdesk-AI is not a customer product. Brightdesk-Wiki is a separate help/documentation repository. Brightdesk-Resource-Delivery is private shared infrastructure for secure resource downloading and installation, not a customer application. Brightdesk-Services remains experimental, optional, and owner-operated; it must not become a customer login or mandatory runtime dependency. Type-Preview is local/offline. Printing and Voice are supporting engineering repositories.

## Product design governance

For any product UI analysis, development proposal, design guidance, or asset review, use the Suite's [Brightdesk visual and interaction standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) as the shared design contract for all ten approved applications. Preserve original Brightdesk branding, product-specific icons, layouts and interaction rules. Familiar productivity-software conventions are acceptable; copying proprietary Microsoft, Adobe or other third-party code, logos, screenshots, or distinctive trade dress is not.

The live GitHub inventory contains **29 repositories: 13 public and 16 private**. The 28 working repositories excluding Brightdesk-Archives comprise 13 public and 15 private. The auditor compares each repository's actual visibility with its own expected setting and reports only genuine mismatches. It does not change visibility or permissions.

## Current status — 29 November 2026

**Status: In development — not finished.**

The repository contains functioning foundations, but the complete autonomous engineering system is not yet operational. Source implementation, current-head automated checks, credential access, real model execution, application validation, and release readiness are separate gates.

### Implemented capabilities

**Read-only ecosystem auditor**

- `scripts/audit.mjs` inventories the 29 approved repositories under the fixed owner `conz20`.
- The inventory keeps the customer application list fixed at exactly ten products and treats Brightdesk-AI, the Suite, shared infrastructure, and supporting repositories as separate categories.
- It pins each repository's default branch to an immutable commit/tree before inspecting contents.
- It records repository metadata and visibility, manifests, declared scripts, and test-file coverage.
- It inventories source-language and support-format files from each immutable Git tree, excluding generated dependency/build directories.
- It performs bounded, read-only Adobe evidence triage on dependency manifests/locks, installer/build files, selected runtime entry points, and design references. Documentation mentions are informational; dependency, installer, runtime-launch, and ambiguous source findings require owner review. This is not a compliance certification, and incomplete tree/blob scans remain partial.
- It classifies non-Node repositories for manual review rather than guessing or executing a test command.
- It records inaccessible, incomplete, partial, and rate-limited results distinctly and fails the audit when any required repository is not verified.
- Brightdesk-AI itself uses only its workflow-scoped token; if that token is missing, its request remains unauthenticated and never falls back to `BRIGHTDESK_ECOSYSTEM_READ`. Other repositories use only the dedicated `BRIGHTDESK_ECOSYSTEM_READ` credential. There is no generic personal-token fallback.
- The audit is read-only. It does not edit repositories, execute application tests, create branches, merge, or publish.

**Validation run isolation**

The ecosystem audit, 11-project portfolio Rust matrix, and native Rust Node-API workflow use unique `github.run_id` concurrency groups with `cancel-in-progress: false`. A later update therefore cannot replace an earlier queued run in the same workflow. This preserves queued validation evidence; it does not guarantee runner allocation, and a run without executed steps is not a pass.

**Model collaboration**

- `scripts/collaboration-runtime.mjs` coordinates the configured providers.
- The local Qwen chat and embedding adapters use fixed loopback endpoints and are disabled unless explicitly enabled.
- The Gemini adapter is optional, disabled by default, and restricted in code to public data. It requires an API key and explicit free-tier confirmation; the coordinator blocks metered providers under the zero-spend policy.
- Rust normalises embedding vectors and ranks supplied vectors; it does not generate semantic embeddings or call language models.
- Adapter code and unit tests do not prove that a local model server is running or that a live session has succeeded on the current main commit.

**Bounded development proposals**

- `scripts/develop.mjs` accepts a structured task and a list of explicitly approved local source paths.
- Source paths are bounded and repository-relative. Protected locations, symlinks, credentials, oversized files, and paths outside the repository are rejected.
- The development team validates a structured proposal and requests independent review.
- The output is an untrusted proposal. It does not write source files, execute commands, create branches or pull requests, merge changes, or publish releases.

**Rust and Node-API foundation**

- The Rust workspace provides bounded source analysis and embedding-vector processing through the JavaScript bridge.
- Formatting, Clippy, Rust tests, native addon builds, and JavaScript parity must all be verified on the current revision before the native path is considered qualified.

**Current portfolio validation pins — 29 November 2026:** the 11-project matrix now uses exact current revisions. Pages PR [#41](https://github.com/conz20/Brightdesk-Pages/pull/41), Sheets PR [#14](https://github.com/conz20/Brightdesk-Sheets/pull/14), Decks PR [#13](https://github.com/conz20/Brightdesk-Decks/pull/13), Notes PR [#13](https://github.com/conz20/Brightdesk-Notes/pull/13), Database PR [#13](https://github.com/conz20/Brightdesk-Database/pull/13), and Forms PR [#13](https://github.com/conz20/Brightdesk-Forms/pull/13) are still draft integration proposals; the matrix validates those exact proposal heads rather than claiming their Rust work is on `main`. Lists, Planner, To Do, Workspace and Brightdesk-suite are pinned to the current `main` commit SHA. The first six products use their existing `tests/rust-engine.test.js` path; the newer four use `tests/rust-engine.test.mjs` and `tests/embedding-bridge.test.js`; the Suite runs its complete `npm test` suite. The matrix must be refreshed whenever any pinned PR head or main revision changes.

### Work not yet complete

- A successful current-head read-only inventory of all 29 repositories using the Actions credential, including the actual visibility discrepancies.
- Fresh passing Node.js, Rust, native Node-API, README/security freshness, and portfolio checks on the current commit.
- Successful end-to-end local Qwen collaboration, embeddings, ranking, and independent review against the current commit.
- A reviewed cross-repository worker with confirmed access to all intended repositories and current exact-head validation.
- Automated source repair or draft pull-request creation through a separate permission-limited broker.
- Non-publishing Windows, macOS, and Linux product builds, plus installation, launch, upgrade, persistence, and uninstall acceptance.
- Manual accessibility and core-workflow acceptance for supported platforms.
- Approved maintenance automation with rollback and owner-controlled review.

There is no verified always-on worker, autonomous source-writing agent, automatic merger, or release publisher in the current approved implementation. Open or draft pull requests are proposals, not merged functionality.

## Brightdesk-Archives support

Brightdesk-Archives is the dedicated private backup/recovery centre for the 28 working repositories. It is not a customer product and must never be treated as an ordinary source repository or mirrored into itself.

Brightdesk-AI assists the Archive by:
- Auditing the exact 29-repository inventory and checking that the Archive manifest lists all 28 working repositories plus Brightdesk-Archives.
- Reading `ARCHIVE-MANIFEST.json` and `BACKUP-STATUS.md` from the Archive's pinned commit. Manifest automation, backup, and recovery fields are reported only as owner-recorded claims, not independent verification. The auditor checks repository names, full GitHub paths, and each repository's expected visibility.
- Comparing the live branch and tag refs in each of the 28 working repositories with the matching stable `refs/archive/{repository}/heads/*` and `tags/*` refs, using exact ref names and object SHAs. The report lists missing or mismatched refs and retained historical refs.
- Marking the Archive audit **partial** unless all 28 repositories have complete live branch/tag ref parity. A complete manifest alone never makes the Archive operationally OK.
- Distinguishing live ref parity from backup proof. A manifest entry marked `verified`, a matching ref name/SHA, or an initial commit pointer does not prove copied object reachability, bundle integrity, private recovery-asset read-back, or a fresh restore. The auditor always reports independent Git-object, checksum, and restore verification separately as not performed.
- Flagging missing repositories, stale status records, incomplete backup entries, and absent Archive self-recovery evidence for owner action.

The primary backup controller remains in **Brightdesk-Pages**; Brightdesk-AI only performs read-only checks. The portfolio-scope changes have since merged: Archives PR #36 and Pages PRs #133, #135 and #137 are merged, while the superseded Archives #26 and Pages #129 drafts are closed unmerged. The live Archives `main` manifest now lists all 29 repositories, including private Brightdesk-Resource-Delivery; the Version Register contains exactly the 28 working repositories and excludes Archives. The scope mismatch is resolved, but no backup is verified: all 29 manifest entries remain `not_started`, baseline SHAs and verified-backup timestamps are null, and all 28 Version History arrays are empty. The latest per-repository GitHub App diagnostic, Pages run [46619490693](https://github.com/conz20/Brightdesk-Pages/actions/runs/46619490693), could read 14 of 15 private source repositories. Resource Delivery's read token could not be issued because the App installation lookup returned “Not Found”; the separate Archives write token also could not be issued because the Archive is not included in the App installation; and the Release-Tools write token could not be issued because the installation does not grant the requested permission. No full mirror, Archive snapshot, recovery bundle or restore was created. The owner must correct the existing App installation and Contents permission, then rerun the access diagnostic before enabling any mirror or recovery workflow. Initial commit references and manifest entries are pointers, not backups.

Brightdesk-AI's Archive assistance is read-only. It must not handle, print, request, or store backup tokens; change Archive settings or refs; overwrite or prune recovery history; trigger a destructive restore; or claim a backup/restore succeeded without exact ref/object SHA and restore evidence. Any actual restore must follow the Archive's [RECOVERY.md](https://github.com/conz20/Brightdesk-Archives/blob/main/RECOVERY.md), preserve the displaced state, and remain owner-approved. See the [Archive backup setup](https://github.com/conz20/Brightdesk-Archives/blob/main/BACKUP-SETUP.md) and [backup status](https://github.com/conz20/Brightdesk-Archives/blob/main/BACKUP-STATUS.md).

## Current verification evidence

The last recorded successful main-line Node.js test result is **67 passed, 0 failed, 0 skipped** in [run 41757065412](https://github.com/conz20/Brightdesk-AI/actions/runs/41757065412), using Node.js 24.22.2 and npm 11.19.1 on 4 November 2026. This is historical evidence for the tested tree, not a fresh result for the current commit.

The 28 November runner-migration attempt on the earlier PR #38 head failed before its first steps because GitHub did not assign runners; see [README freshness run 46152957852](https://github.com/conz20/Brightdesk-AI/actions/runs/46152957852), [Rust Node-API run 46152957510](https://github.com/conz20/Brightdesk-AI/actions/runs/46152957510), and [portfolio Rust run 46152957490](https://github.com/conz20/Brightdesk-AI/actions/runs/46152957490).

The latest recorded attempt on PR #39 revision `b2779e65031bd34fd6735146c4d4b60ed9917177` (29 November 2026) is also unverified: [documentation freshness run 46218904782](https://github.com/conz20/Brightdesk-AI/actions/runs/46218904782) and [Rust Node-API run 46218904799](https://github.com/conz20/Brightdesk-AI/actions/runs/46218904799) failed with no recorded job steps; [portfolio Rust run 46218904762](https://github.com/conz20/Brightdesk-AI/actions/runs/46218904762) had all 11 jobs fail before any recorded steps; [ecosystem audit run 46218904811](https://github.com/conz20/Brightdesk-AI/actions/runs/46218904811) remained pending without assigned jobs. No validation commands ran in these jobs, so this is not a test pass and not a diagnosed source-code failure. The current branch still requires fresh exact-head checks. PR #39 moves documentation, native Rust and portfolio validation to GitHub-hosted Ubuntu. Brightdesk-AI itself uses Node.js 24.22.3 and Rust 1.100.1. The 11-project portfolio matrix pins each source revision and selects the toolchain declared at that revision: Pages, Sheets, Decks, Notes, Database, Forms and Lists use Node.js 24.22.2/Rust 1.99.1; Planner, To Do, Workspace and Brightdesk Suite use Node.js 24.22.3/Rust 1.100.1. Routine CI does not request macOS runners or depend on a personal computer. macOS packaging and installation remain separate release gates and are not claimed as verified by the Linux CI workflow. Exact-head CI must execute and pass after each workflow and regression-test update; older runs do not validate the current head.

**Follow-up exact-head attempt — 29 November 2026, revision `7dbf5c981244a021bc297bf8f15b431702f92658`:** fresh runs were returned for the documentation/security freshness check [run 46219109126](https://github.com/conz20/Brightdesk-AI/actions/runs/46219109126), native Rust Node-API [run 46219109194](https://github.com/conz20/Brightdesk-AI/actions/runs/46219109194), and the 11-project portfolio Rust matrix [run 46219109096](https://github.com/conz20/Brightdesk-AI/actions/runs/46219109096). The documentation and native jobs each recorded zero steps; all 11 portfolio jobs also recorded zero steps. No validation commands or tests ran. The ecosystem audit [run 46219109159](https://github.com/conz20/Brightdesk-AI/actions/runs/46219109159) remained pending with no jobs assigned. These are blocked/unverified outcomes, not source-code test failures or passes. Do not infer a cause from the empty job records. A subsequent documentation-only commit requires its own exact-head checks; no result for that later commit is implied here.

**Latest exact-head attempt — 29 November 2026, revision `ee0c209d22d244069b7c2d9eff02ac32a316f6fa`:**

documentation/security freshness [run 46219989533](https://github.com/conz20/Brightdesk-AI/actions/runs/46219989533) and native Rust Node-API [run 46219989544](https://github.com/conz20/Brightdesk-AI/actions/runs/46219989544) failed with zero recorded steps; portfolio Rust [run 46219989578](https://github.com/conz20/Brightdesk-AI/actions/runs/46219989578) had all 11 jobs fail with zero recorded steps; ecosystem audit [run 46219989545](https://github.com/conz20/Brightdesk-AI/actions/runs/46219989545) remained pending with no jobs assigned.

The three failed jobs returned empty step lists and their log downloads returned 404, so no validation commands or tests ran. GitHub's public status page reported Actions operational and no incidents for 29 November; that does not identify the cause of these earlier job-start failures. Treat these results as blocked/unverified, not passing checks or source-code failures. The Archive regression-test correction in this revision requires fresh exact-head validation.

The connected GitHub inventory confirms 29 repository records, but connector visibility does not prove the separate Actions secret has equivalent access. A full audit only passes when every expected repository is successfully inspected; inaccessible or not-checked entries remain failures to resolve.

## Development setup

Use **Node.js 24.22.3**.

Brightdesk-AI currently declares no npm dependencies or package lockfile, so run the tests directly. If an npm dependency is introduced, add and commit the lockfile before switching to `npm ci`.

```sh
npm test
```

Run the read-only ecosystem auditor:

```sh
npm run audit
```

Run Rust formatting, Clippy, Rust tests, and the native addon build:

```sh
npm run rust:check
```

Run the structured collaboration or local development proposal CLI:

```sh
npm run collaborate
npm run develop
```

Both CLIs read one JSON request from standard input. The development CLI requires explicit approved source paths and returns a proposal only; it does not apply or execute that proposal.

## Toolchain and operating boundaries

- Node.js: **24.22.3**.
- Rust: **1.100.1**.
- Brightdesk-AI remains private internal tooling.
- The ten customer applications remain independent of Brightdesk-AI.
- Do not introduce paid AI usage, paid runner overages, broad credentials, remote customer-content processing, or automatic publishing as a workaround for blocked checks.
- Repository visibility and access discrepancies must be reported, not silently changed.
- Owner approval remains required for repository changes, merges, permissions, and releases.

## Repository structure

| Path | Purpose |
| --- | --- |
| `scripts/audit.mjs` | Read-only 29-repository inventory |
| `scripts/audit-core.mjs` | Portfolio, manifest, and test-coverage analysis |
| `scripts/collaboration-runtime.mjs` | Model and embedding collaboration runtime |
| `scripts/model-coordinator.mjs` | Provider allowlisting, data policy, zero-spend controls, and provenance |
| `scripts/development-team.mjs` | Bounded builder and independent-review proposal workflow |
| `scripts/develop.mjs` | Local source loading and proposal CLI |
| `scripts/local-qwen-provider.mjs` | Optional loopback-only Qwen chat adapter |
| `scripts/local-qwen-embedding-provider.mjs` | Optional loopback-only Qwen embedding adapter |
| `scripts/embedding-bridge.mjs` | Embedding normalisation and ranking bridge |
| `rust/` | Native analysis and vector operations |
| `test/` | Node.js regression and integration tests |
| `docs/` | Architecture, implementation plans, and verification records |

## README and security maintenance

Brightdesk-AI maintains its own root `README.md` and `SECURITY.md`. Every source, test, dependency, build, workflow, credential, provider, or security-control change must update **both** files in the same pull request or direct-push batch.

The documentation-freshness workflow enforces that requirement. It checks inclusion, not factual correctness; owner review must still verify that the documents match the code and that security controls remain appropriate. The AI may prepare updates but must not approve, merge, or publish its own changes.

See [SECURITY.md](SECURITY.md) for the full security policy and review boundaries.

## Completion standard

A capability is complete only when its implementation is merged, the exact current commit passes the relevant automated checks, and any required real workflow has been exercised. Static source inspection, a configured workflow, an older passing commit, a queued job, or a skipped job is not a substitute for current execution evidence.


## Latest exact-head verification — 1 December 2026

PR #39 remains open, draft and unmerged. The exact branch head reviewed immediately before this documentation refresh was `890fcd449059500f5eb2c76655b4216e05ccc05d`, based on `main` at `328a0c410eb72e847b0aaa68a548dae824c0a469`.

The four GitHub Actions runs on that reviewed head reported:

- [README and SECURITY freshness — run 46620431590](https://github.com/conz20/Brightdesk-AI/actions/runs/46620431590): **passed**.
- [Rust Node-API engine — run 46620431696](https://github.com/conz20/Brightdesk-AI/actions/runs/46620431696): **passed**. Formatting, module syntax, Clippy, Rust tests, the Linux native addon build and the native-required Brightdesk-AI Node test suite completed.
- [Ecosystem audit — run 46620431554](https://github.com/conz20/Brightdesk-AI/actions/runs/46620431554): the unit-test job **passed**; the read-only inventory **failed** because `BRIGHTDESK_ECOSYSTEM_READ` received HTTP 401 for every linked repository. Brightdesk-AI itself was readable with its workflow-scoped token. The 28-repository linked inventory did not complete.
- [11-project Portfolio Rust validation — run 46620431555](https://github.com/conz20/Brightdesk-AI/actions/runs/46620431555): all 11 GitHub-hosted matrix jobs started but failed at the initial repository-access check with HTTP 401. Checkouts, toolchain installation, builds and product/Suite test suites did not run.

These are real runner executions, so the old pre-runner allocation diagnosis is superseded. The 401 response does not establish whether the credential is invalid, expired, revoked, incorrectly stored or missing access. Do not guess. An owner with authorised secret-administration access must verify the existing read-only credential and its exact repository scope. Never paste or expose the credential. Do not use the workflow token as a fallback for other repositories, broaden credentials, widen permissions, use a personal/self-hosted runner or enable paid overage.

The review-document refresh creates a new PR head; the four run results above belong to the pre-refresh head `890fcd4` and do **not** validate the new documentation commit. Fresh exact-head results must be checked before any merge.

## Archive and backup status — 1 December 2026

The earlier manifest-scope gap is resolved. Archives PR #36 and Pages PRs #133, #135 and #137 are merged. The live Archives manifest has 29 entries (28 working repositories plus Archives), including Resource Delivery. The Version Register has 28 working-repository entries, but every history remains empty and no Safe designation exists.

The latest Pages App diagnostic [run 46619490693](https://github.com/conz20/Brightdesk-Pages/actions/runs/46619490693) confirmed access to 14 of 15 private source repositories. It could not issue the Resource Delivery read token because the App installation lookup returned “Not Found”; the Archives write token was unavailable because Archives is not included in the installation; and the Release-Tools write token was unavailable because the installation does not grant the requested permission. The Pages backup status records those exact blockers.

**Owner action:** update the existing Brightdesk GitHub App installation to include Brightdesk-Resource-Delivery and Brightdesk-Archives, grant the App the required Contents read/write permission, approve the updated installation access if prompted, and rerun the Pages App access diagnostic. Keep the effective tokens narrowly scoped: read-only for the 15 private sources, write only to Brightdesk-Archives, and write only to Brightdesk-Release-Tools. Confirm App configuration privately; never share the Client ID/private key or tokens in chat.

Do not run the full 28-source mirror until all 15 private source reads and both destination write/cleanup probes pass. After that, the owner must verify the complete mirror, exact ref/SHA read-back, Git object integrity, Git LFS payloads where applicable, retention and fresh recovery. Keep all backup entries `not_started` until evidence proves the relevant checks. No live baseline, complete backup, recovery bundle or source restore is currently verified.

Brightdesk-AI must remain read-only with respect to Archives and Pages backup controls. It does not edit Archive files or refs, access backup secrets, change App settings, activate backup workflows, or perform restores. PR #39 must remain draft and unmerged until its current-head checks pass and the separate owner-controlled credential and Archive acceptance gates are resolved.
