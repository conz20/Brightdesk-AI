# Brightdesk AI

Brightdesk AI is Brightdesk's private engineering assistant and development control plane. It supports read-only repository inspection, code analysis, opt-in model collaboration, and bounded development proposals across the Brightdesk ecosystem.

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

The latest recorded attempt on PR #39 revision `b2779e65031bd34fd6735146c4d4b60ed9917177` (29 November 2026) is also unverified: [documentation freshness run 46218904782](https://github.com/conz20/Brightdesk-AI/actions/runs/46218904782) and [Rust Node-API run 46218904799](https://github.com/conz20/Brightdesk-AI/actions/runs/46218904799) failed with no recorded job steps; [portfolio Rust run 46218904762](https://github.com/conz20/Brightdesk-AI/actions/runs/46218904762) had all 11 jobs fail before any recorded steps; [ecosystem audit run 46218904811](https://github.com/conz20/Brightdesk-AI/actions/runs/46218904811) remained pending without assigned jobs. No validation commands ran in these jobs, so this is not a test pass and not a diagnosed source-code failure. The current branch still requires fresh exact-head checks. PR #39 moves documentation, native Rust and portfolio validation to GitHub-hosted Ubuntu. Brightdesk-AI and all eleven portfolio validation targets use the approved Brightdesk baseline of Node.js 24.22.2 and Rust 1.99.1. A source revision that declares a conflicting toolchain must be treated as a blocker for owner review; CI must not silently use a different version. Routine CI does not request macOS runners or depend on a personal computer. macOS packaging and installation remain separate release gates and are not claimed as verified by the Linux CI workflow. Exact-head CI must execute and pass after each workflow and regression-test update; older runs do not validate the current head.

**Follow-up exact-head attempt — 29 November 2026, revision `7dbf5c981244a021bc297bf8f15b431702f92658`:** fresh runs were returned for the documentation/security freshness check [run 46219109126](https://github.com/conz20/Brightdesk-AI/actions/runs/46219109126), native Rust Node-API [run 46219109194](https://github.com/conz20/Brightdesk-AI/actions/runs/46219109194), and the 11-project portfolio Rust matrix [run 46219109096](https://github.com/conz20/Brightdesk-AI/actions/runs/46219109096). The documentation and native jobs each recorded zero steps; all 11 portfolio jobs also recorded zero steps. No validation commands or tests ran. The ecosystem audit [run 46219109159](https://github.com/conz20/Brightdesk-AI/actions/runs/46219109159) remained pending with no jobs assigned. These are blocked/unverified outcomes, not source-code test failures or passes. Do not infer a cause from the empty job records. A subsequent documentation-only commit requires its own exact-head checks; no result for that later commit is implied here.

**Latest exact-head attempt — 29 November 2026, revision `ee0c209d22d244069b7c2d9eff02ac32a316f6fa`:**

documentation/security freshness [run 46219989533](https://github.com/conz20/Brightdesk-AI/actions/runs/46219989533) and native Rust Node-API [run 46219989544](https://github.com/conz20/Brightdesk-AI/actions/runs/46219989544) failed with zero recorded steps; portfolio Rust [run 46219989578](https://github.com/conz20/Brightdesk-AI/actions/runs/46219989578) had all 11 jobs fail with zero recorded steps; ecosystem audit [run 46219989545](https://github.com/conz20/Brightdesk-AI/actions/runs/46219989545) remained pending with no jobs assigned.

The three failed jobs returned empty step lists and their log downloads returned 404, so no validation commands or tests ran. GitHub's public status page reported Actions operational and no incidents for 29 November; that does not identify the cause of these earlier job-start failures. Treat these results as blocked/unverified, not passing checks or source-code failures. The Archive regression-test correction in this revision requires fresh exact-head validation.

The connected GitHub inventory confirms 29 repository records, but connector visibility does not prove the separate Actions secret has equivalent access. A full audit only passes when every expected repository is successfully inspected; inaccessible or not-checked entries remain failures to resolve.

## Development setup

Use **Node.js 24.22.2**.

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

- Node.js: **24.22.2**.
- Rust: **1.99.1**.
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



## Latest review refresh — 1 December 2026

This section supersedes earlier status notes in this document where they describe the PR #39 head, CI results, repository count, or Archive access.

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


## Cross-repository CI authentication — 1 December 2026

The ecosystem audit and portfolio Rust validation no longer depend on a long-lived `BRIGHTDESK_ECOSYSTEM_READ` token saved in Actions secrets. Each eligible owner-triggered workflow now mints a fresh, short-lived GitHub App installation token at runtime with **Contents: read** only. The token is passed only to the read-only inventory or checkout steps and is revoked by the token action when the job finishes.

One-time owner setup is required in **Brightdesk-AI → Settings → Secrets and variables → Actions**:

- Add secret `BRIGHTDESK_GITHUB_APP_ID` containing the existing Brightdesk GitHub App ID.
- Add secret `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY` containing that App's private key in PEM format. Never paste the key or any token into chat, issues, commits, or logs.
- Confirm the existing App installation is enabled for all **28 repositories other than Brightdesk-AI** (the 27 other working repositories plus Brightdesk-Archives), with repository **Contents: read** permission. Do not grant write, administration, secrets, workflow, or organisation permissions for these checks.

The workflows use the GitHub-hosted runner's own `GITHUB_TOKEN` only for Brightdesk-AI itself. The App token is used for the other repositories. The old `BRIGHTDESK_ECOSYSTEM_READ` secret is no longer read by these two workflows and can be retired by the owner after the new setup is verified.

This design avoids storing an expiring installation token as a permanent secret. It does not bypass GitHub installation scope: if a repository is not included in the App installation, it remains inaccessible and the audit must report that honestly. After the owner setup, run the ecosystem audit and portfolio Rust validation from the Actions tab and inspect their exact-head results.


The token scope is explicit: the ecosystem audit requests only the 28 named non-AI portfolio repositories; each portfolio matrix job requests only its own 11-project validation target set. No organisation-wide or unrelated repository access is requested.


The token generator is pinned to a reviewed commit of the official action and runs on Node.js 24. Configure the GitHub App **Client ID** (not the installation ID) as `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and its PEM private key as `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`.


## Latest authentication verification — 1 December 2026

This check supersedes earlier statements that described the cross-repository failure as an HTTP 401 from an existing `BRIGHTDESK_ECOSYSTEM_READ` token. It applies to PR #39 head `8d99b8d5223ed31d34b026b83049839f426a481d`, based on `main` at `328a0c410eb72e847b0aaa68a548dae824c0a469`.

- Documentation/security freshness [run 46651098885](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098885): **passed**.
- Rust Node-API [run 46651098891](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098891): **passed**.
- Ecosystem audit [run 46651098982](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098982): unit tests **passed**; token creation **failed before repository inspection**.
- Portfolio Rust matrix [run 46651098889](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098889): all 11 jobs **failed at token creation**; repository access checks and all product/Suite validation were skipped.

The downloaded job logs show the exact error: **the `client-id` input must be set to a non-empty string**. The workflows read `secrets.BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `secrets.BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`; the Client ID was empty or unavailable in this workflow context. The action stopped at the Client ID check, so the private key was not validated and no installation token was created. This is not evidence of an expired `BRIGHTDESK_ECOSYSTEM_READ` token or an HTTP 401 from repository access.

`BRIGHTDESK_ECOSYSTEM_READ` is populated from the token action's output for the audit process; it is **not** a stored Actions secret that needs rotation. The required owner-managed Actions secrets are `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`. The existing App installation must also cover the explicit repository allowlists with Contents: read permission only.

The connected GitHub actions do not expose secret values or secret `updated_at` metadata, so the secret values and private-key freshness cannot be inspected from this connection. The workflow log proves only that the Client ID input was empty/unavailable during these runs. No credential was read, changed, or disclosed here. After the owner confirms both exact secret names and the App installation scope in GitHub Settings, rerun the ecosystem audit and portfolio matrix; only successful exact-head runs can close this blocker. Keep PR #39 draft and unmerged.


## Approved toolchain alignment — 2 December 2026

The previously identified toolchain mismatch is corrected in PR #39. The portfolio matrix now specifies Node.js **24.22.2** and Rust **1.99.1** for all eleven targets. Brightdesk-AI's package engine, Rust toolchain file, audit workflow and native-engine workflow now use the same approved pins. The workflow and configuration changes are committed on the current PR branch; exact-head GitHub Actions validation is required before treating the changes as verified. Older run results and earlier references to Node.js 24.22.3 / Rust 1.100.1 are historical and do not authorise those versions for current builds.