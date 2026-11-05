# Brightdesk-AI

<p align="center"><img src="docs/brightdesk-portfolio-architecture.svg" alt="Brightdesk portfolio architecture: ten customer applications and a separate private AI engineering control plane" width="100%"></p>

Brightdesk-AI is the private development and maintenance control plane for the Brightdesk ecosystem. It is not a customer application and must never be included in customer installers, app packages, update feeds, or telemetry.

## Current repository portfolio — 5 November 2026

The latest connected GitHub inventory confirms **12 private Brightdesk repositories**: the shared Brightdesk Office Suite repository, all ten approved product repositories, and this separate Brightdesk-AI engineering repository. The ten approved products are Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace.

This current inventory supersedes older 4 November audit notes below that reported Lists, Planner, To Do and Workspace as not yet created separately. Those notes remain historical snapshots of the portfolio at the time they were recorded; they are not the current repository count.

This confirms repository existence and visibility only. It does not prove that each product repository has passed its latest test suite, installer build, installation, accessibility review or release gate. Brightdesk-AI remains private and is not shipped to customers.


## Fixed product scope

Brightdesk is limited to ten applications: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

Brightdesk-suite is the shared-suite repository, not an additional application. The ten application repositories are now established. Do not create duplicate product repositories or add products outside this approved set.


## Approved Brightdesk visual design knowledge

Brightdesk-AI reads the approved design rules from its private copy at [config/brightdesk-design-contract.json](config/brightdesk-design-contract.json). The canonical owner-controlled source is [Brightdesk-suite/docs/BRIGHTDESK_VISUAL_STANDARD.md](https://github.com/connormolloy12/Brightdesk-suite/blob/fix/all-ten-products-after-upgrade/docs/BRIGHTDESK_VISUAL_STANDARD.md) and its machine-readable companion [BRIGHTDESK_DESIGN_CONTRACT.json](https://github.com/connormolloy12/Brightdesk-suite/blob/fix/all-ten-products-after-upgrade/docs/BRIGHTDESK_DESIGN_CONTRACT.json).

The contract records the shared pale workspace canvas, deep navy navigation, white work surfaces, typography, accessibility and evidence rules, plus the exact original icon and product accent for each of the ten approved applications. The private AI builder receives this guidance whenever it prepares a development proposal, and the independent reviewer is instructed to reject visual changes that conflict with the same contract. The mirror also carries `sharedDesign.homeExperience`: Home is the default app-centre view, all ten products remain visible, workspaces provide persistent **All apps** return navigation, cards use direct **Open** actions, and **Download** is allowed only when a verified installer URL exists. `scripts/design-contract.mjs` validates and forwards these fields to the private guidance builder, and `test/design-contract.test.mjs` checks the mirror and rejects incomplete or misleading home policies. Its source link points to Suite PR #60's current draft branch until that contract is merged into `main`.

The AI contract is a checked-in mirror, not a claim that it automatically refreshes from GitHub. When the Suite owner approves a design change, update the canonical Suite file and deliberately sync this private copy. Never send private AI source, prompts, credentials or reports to customer repositories.

## Product version relationship

Brightdesk Office Suite owns its customer-facing release version. Its first official customer release is **0.1.0**, sourced from the suite repository's root `package.json`. Brightdesk-AI has no customer release number, is not included in customer downloads, and must not assign or override the suite's version. It reads the declared product version from each repository and checks compatibility against the product's actual interfaces. Any private tooling metadata is not a Brightdesk product release identifier.

## Current implementation status

The complete read-only auditor improvements from [PR #20](https://github.com/connormolloy12/Brightdesk-AI/pull/20) are now merged into `main` in commit `04b89493d380588df7f3f17d80dc60fbb3fe9e8c`. The auditor now:

- Checks repository metadata, visibility, default branch, root entries, and the approved application scope.
- Reads package manifests without executing application code.
- Reports declared versions, Node.js engine requirements, lockfile presence, test/preflight/licence/lock-verification scripts, build and verification targets, and whether a release script may publish.
- Recursively inventories test candidates across the repository, applies Node.js 24 automatic discovery rules, preserves exact repository-relative paths, and reports selected versus omitted candidates.
- Treats ambiguous commands, directory selectors, globs, wrapper commands, sharding, failed-test reruns, hidden-path exclusions and bounded/incomplete listings conservatively rather than overclaiming test coverage.
- Distinguishes GitHub primary and secondary API rate limits from ordinary permission failures, including rate limits returned as HTTP 403.
- Preserves inaccessible and partial results instead of treating missing evidence as a pass.

The PR's exact source tree was tested on the owner-managed private Mac runner using Node.js **24.22.2** and npm **11.19.1**. Run [41757065412](https://github.com/connormolloy12/Brightdesk-AI/actions/runs/41757065412) passed **67 tests, 0 failed, 0 skipped**. The merged commit has the same Git tree as that tested PR head. The cross-repository inventory job was skipped on the pull-request event; this is not evidence that the separate portfolio audit has run.

See the [Node.js 24.22.2 test-runner documentation](https://nodejs.org/docs/v24.22.2/api/test.html#running-tests-from-the-command-line) for the automatic discovery rules.

Historical 4 November 2026 inventory note: four application repository lookups returned HTTP 404 at that time. The 5 November inventory above supersedes this earlier repository-existence result.

The read-only inventory now covers Brightdesk-suite and the ten product repositories (11 external repositories); Brightdesk-AI itself is intentionally excluded from its own portfolio-token scan. The latest connector-based inventory is recorded in [the 4 November 2026 read-only audit](reports/CONNECTOR_ECOSYSTEM_AUDIT_2026-11-04.md). It records current visibility, package capabilities, recursive test candidates, explicit test omissions, and remaining access limitations. This is not a scheduled/manual GitHub Actions audit run.

## Product source-parity and portfolio validation

The current Suite source lock covers **13 pinned feature modules across all ten approved product repositories**:

- Pages: `src/page-layout.js`
- Sheets: `src/formula.js`
- Decks: `src/slides-service.js`
- Notes: `src/notes-service.js`
- Database: `src/database-service.js` and `src/database-workspace.js`
- Forms: `src/forms-service.js` and `src/forms-workspace.js`
- Lists: `src/lists-service.js`
- Planner: `src/planner-service.js`
- To Do: `src/todo-service.js`
- Workspace: `src/workspace-editor.js` and `src/workspace-service.js`

The Suite's `docs/PRODUCT_SOURCE_LOCK.json` records the Git blob SHA for each vendored feature module and covers thirteen modules across all ten approved product repositories: Pages (`src/page-layout.js`), Sheets (`src/formula.js`), Decks (`src/slides-service.js`), Notes (`src/notes-service.js`), Forms (`src/forms-service.js` and `src/forms-workspace.js`), Lists (`src/lists-service.js`), To Do (`src/todo-service.js`), Planner (`src/planner-service.js`), Database (`src/database-service.js` and `src/database-workspace.js`), and Workspace (`src/workspace-editor.js` and `src/workspace-service.js`). Eight modules use product `main` refs; five use immutable refs from four open, unmerged source-alignment PRs: Forms #15 (`0960d0ceee9e00bc7f0f78a053289c3d4d3699ce`), Database #15 (`46d0feeb9e7110c2025857b6a2d145eeed06d40a`), Decks #15 (`69ce10e2d9ebf10d0968c0808b9f2928660af653`), and Notes #15 (`c6e279974d3bde5df7ab024fc7805b984a2cb919`). On 5 November 2026, a fresh direct GitHub blob comparison at Suite PR #60 source-bearing commit `3c9e2fbfa836e76e92bcb53a52ffbc0853fb5481` confirmed **13/13** matches: each upstream file, the Suite vendor copy and the lock's `sourceBlobSha` are identical. The source lock and all thirteen vendored feature files were unchanged in the commits after that source-bearing revision, which only changed README, project memory, cross-platform documentation, package metadata and release-readiness tests. The 13/13 source-file comparison remains applicable through current Suite PR #60 head `02760a6cd2e9eae3b81224e23f15747b9840cf9b`. Comparison from source-bearing commit `3c9e2fbfa836e76e92bcb53a52ffbc0853fb5481` through this head shows no edits to the thirteen vendored feature modules or `docs/PRODUCT_SOURCE_LOCK.json` (lock blob `e725c57023288d1fb9f22f5d4d497782f2453ea0`): eight modules are pinned to product `main`, and five to four open source-alignment PRs. The Suite PR #60 branch is synchronised with `main`; GitHub reports 140 commits ahead, 0 behind and `mergeable: true`. PR #60 remains open as a draft. Previous Suite head `637bf792316acc1b7cab3896b82842b55cf6fdc6` passed native Rust, the quality gate, full Suite CI and README freshness. The current head adds the canonical Home/App Centre contract tests; its fresh native Rust, quality, full CI and README checks are queued, so prior passes are not claimed for this newer commit. The current Suite contract makes Home the default, keeps all ten products visible, requires All apps return navigation and direct Open actions, and only permits Download when a verified installer URL exists. This remains module-level source parity and does not prove complete source-tree or release parity. This PR's current 11-job portfolio run is `42030330540` and is queued. Both AI validator matrices currently pin the exact current Suite PR #60 head; no complete portfolio pass is claimed.

The private `.github/workflows/portfolio-rust-validation.yml` matrix covers all ten products plus Brightdesk-suite. It runs for pull requests to `main`, scheduled verification, manual dispatch, and pushes that change the validator workflow on either active validation branch (`maintenance/validate-current-rust-portfolio-2026-11-05` or `feature/approved-design-contract`), so updates to either PR's own matrix configuration trigger its 11-product/Suite matrix. It checks each product's pinned Rust integration revision, the approved UI design revision and (for Forms, Database, Decks and Notes) the exact product source-alignment revision used by the Suite lock. Each targeted source-alignment revision receives its own dependency install and full product test command. The regression suite isolates each of the four source-parity checkout steps and asserts that each resolves the exact `matrix.source_alignment_ref` and uses the scoped `BRIGHTDESK_ECOSYSTEM_READ` token as live, unescaped GitHub expressions; a targeted Forms regression catches escaping of either expression. The Suite job validates the exact immutable Suite PR commit with the native Rust engine required.

A portfolio result is complete only when all eleven matrix jobs finish successfully on the intended current commits. Queued, cancelled, unassigned-runner, skipped or older-commit jobs do not count as passes. Brightdesk-AI remains a private engineering tool; it is not required by or included in customer software.

The Rust Node-API workflow uses a unique concurrency group for each workflow run and sets `cancel-in-progress: false`. A newer commit therefore does not automatically cancel an earlier queued Rust validation run. The regression tests check both settings. This protects queued work from being replaced, but it does not guarantee that GitHub will assign a runner; no-runner jobs remain unverified until their steps execute.

## What is and is not verified

The auditor inventories declarations and test-file selection. It does not execute application test scripts and therefore does not prove that application tests pass.

The manifest inventory reports declared build and verification commands. It does not prove that those commands succeed or that Windows, macOS, or Linux installers work.

The separate public Brightdesk-Pages maintenance controller has now verified its GitHub App connection. The successful private-AI validation runs [41607999896](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41607999896) and [41608000023](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608000023) checked out the current Brightdesk-AI revision `39e667f773dc5878a4a0d0cf5ab9cdb76997f507` using a short-lived Contents: Read-only token and passed all 17 Brightdesk-AI unit tests.

The first trusted-push maintenance run [41608485072](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608485072) confirmed read-only token creation and private checkout for all six existing private repositories. Its Linux checks passed for Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms. Brightdesk-suite reached `npm test` but failed nine UI integration tests. Inspection found missing static DOM elements in the Database, Forms, Planner and Workspace modules, plus missing Lists renderer elements and accessible labels. The correction is merged in [Brightdesk-suite PR #30](https://github.com/connormolloy12/Brightdesk-suite/pull/30), commit `303ffe89a85991b790477c5ddb8768bfe4cfa164`; a new DOM contract test checks module references and unique IDs. The full Suite test command has not yet been rerun after this fix. Follow-up remains in [issue #27](https://github.com/connormolloy12/Brightdesk-suite/issues/27).

The trusted-push trigger runs the six daily private-project checks after controller changes reach `main`. The weekly Windows/macOS/Linux installer matrix was skipped on this ordinary push, as intended. No installer build, installation, first launch, upgrade, or uninstall is claimed as verified by this run.

No application feature, full source review, dependency audit, accessibility audit, actual app test run, installer installation, first launch, upgrade, uninstall, rollback, or public release is proven by the read-only auditor.

## Safety

Brightdesk-AI is private. Its source, prompts, private reports, credentials, and internal instructions must never appear in public app repositories, installers, update feeds, customer telemetry, or release artifacts.

The auditor is read-only. It cannot write to application repositories, create repair branches, open or merge repair pull requests, publish releases, or change repository settings. Any future repair capability must be isolated, separately permissioned, tested, and reviewed. The owner retains approval of merges, releases, permissions, and repository changes.

The merged Brightdesk-AI workflow restricts the owner-managed private Mac self-hosted runner. Its unit-test job runs only for pull requests authored by `connormolloy12`, scheduled runs on `main`, and owner-triggered manual runs on `main`. The separate read-only inventory job runs only on scheduled `main` or owner-triggered manual `main` runs; it never runs on a pull request or a manually selected feature branch. Both jobs use `contents: read`. Checkout credentials are not persisted, and automatic package-manager caching is disabled. The workflow pins `actions/checkout` v7.0.1, `actions/setup-node` v7.1.0, and `actions/upload-artifact` v7.0.2 to immutable commit SHAs; all three use the Node.js 24 action runtime. The owner-managed Mac runner reports version 2.338.2, above the Node.js 24 action-runtime minimum.

**Branch-protection limitation:** GitHub's current branch metadata reports `main` as `protected: false`. The connected GitHub integration cannot read the classic branch-protection details, and the private-repository rulesets endpoint returned an upgrade restriction. GitHub documents branch protection and rulesets for private repositories as requiring GitHub Pro, Team, or Enterprise; GitHub Free supports them only for public repositories ([branch protection plans](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches) and [ruleset plans](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets)). Brightdesk-AI will remain private and no paid upgrade will be enabled. Therefore, do not claim GitHub-enforced required reviews or status checks are configured; the owner's review remains a manual approval gate.

Use a dedicated GitHub App and short-lived, least-privilege tokens. Do not introduce a broad personal access token. The public Brightdesk-Pages controller must not publish private source, raw private logs, or private build artifacts. One diagnostic attempt exposed a base64-encoded list of failing test names in a public workflow log (run [41614218118](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41614218118)); no assertion messages, source contents, or stack traces were included. This was corrected in [Brightdesk-Pages PR #16](https://github.com/connormolloy12/Brightdesk-Pages/pull/16): the summary is now held in a runner-local temporary file and only its path is passed between steps. The old run log remains and should be deleted by the repository owner from GitHub Actions. Automatic private issue reporting is currently blocked: the runner's separate issue-only token request receives HTTP 422 because the Brightdesk maintenance GitHub App installation has not been granted Issues: Read and write. The workflow restricts that token request to Brightdesk-suite and uses it only to post sanitised test-name summaries to issue #27; the ordinary checkout token remains Contents: Read-only. No Contents: Write permission is requested.

Customer-facing applications must work independently of Brightdesk-AI. No customer should need an AI account, subscription, model provider, private AI service, or Brightdesk-AI credential to use Brightdesk.

## Availability

Scheduled workflows are best-effort, not an always-on service. GitHub may delay, limit, or fail jobs. A continuously running worker requires separately approved hosting and operating costs.

The public maintenance controller runs on GitHub-hosted runners and avoids relying on the failing private-repository runner path. Its GitHub App credentials and private-repository read access have been verified by completed workflow runs. No paid AI API, paid AI key, paid runner, or paid overage is part of the current design.

## Next development stage

Stage 3 is the quality and research engine. The first static workflow inventory is recorded in [WORKFLOW_SECURITY_INVENTORY_2026-11-03.md](docs/WORKFLOW_SECURITY_INVENTORY_2026-11-03.md). The initial review found 26 mutable action references across the seven Brightdesk-suite workflows. This was remediated in [Brightdesk-suite PR #29](https://github.com/connormolloy12/Brightdesk-suite/pull/29), merged as commit `61be8535b7d2222de4b483f3843fc02de6cfccf7`: all 26 references are now pinned to immutable SHAs, and the two generated-file workflows grant write permission only to their committing jobs. Issue #28 is closed. The private Suite runner-allocation issue remains in [issue #23](https://github.com/connormolloy12/Brightdesk-suite/issues/23). The nine failing Suite UI integration tests were traced to missing shell DOM markup and corrected in [PR #30](https://github.com/connormolloy12/Brightdesk-suite/pull/30). The next gate is a complete Node.js 24.22.2 Suite test run after that merge, followed by the non-publishing installer matrix. Detailed scope and acceptance criteria are in [the Stage 3 quality-engine plan](docs/STAGE_3_QUALITY_ENGINE_PLAN.md).

The current sequence and completion gates are maintained in [the implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md).


## Latest release-readiness check — 3 November 2026

- Brightdesk Office Suite remains the only customer product release and its first customer-facing version remains **0.1.0**. Brightdesk-AI's private package manifest has no version field. Brightdesk-AI is not a separately versioned customer product.
- The public Brightdesk-Pages validation workflows previously checked out a hard-pinned older Brightdesk-AI commit. Both workflows now check out the current main branch and record the exact private AI commit SHA in the workflow summary. A Pages regression test protects this behavior. The new workflow execution has not yet been confirmed as passing, so the current AI revision must not be described as freshly validated until that run succeeds.
- The latest repeat of the public maintenance run tested Brightdesk-suite commit d504abfa7084b6907235210b69c5d84f4b55f3ba under Node.js 24.22.2. Checkout, runtime setup, lockfile verification, locked dependency installation, licence verification and release preflight passed; the full Suite npm test command failed. The private output was deliberately withheld. Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database and Brightdesk-Forms passed their Linux test jobs. See [Suite issue #27](https://github.com/connormolloy12/Brightdesk-suite/issues/27).
- Suite PR #30 added missing workspace markup and a DOM-contract regression test, but the subsequent full test rerun still failed. The failure is not cleared; no test is skipped or disabled to obtain a green result.
- No Windows, macOS or Linux candidate installer has been verified in this release-readiness pass. Installation, first launch, data persistence, upgrade, rollback, uninstall and assistive-technology acceptance remain unverified.
- Stage 4 is still not an operational autonomous repair agent. The current AI remains read-only; no source-writing worker, repair-PR creator, automatic merger, or public release publisher is enabled. That is intentional: the current GitHub App access is Contents: Read-only, and a write-capable worker needs a separately scoped permission design, isolation, tests, rollback and review before it can safely be enabled.
- No paid AI API, paid runner, paid overage, new customer subscription or customer-facing AI dependency was introduced. No private repository was made public and no product release was published.

The current release gate is therefore **not passed**. Keep the product version at 0.1.0, retain the existing tests, resolve the Suite test failure with private evidence, then run the non-publishing platform build and real installation/runtime checks before claiming release readiness.


## Latest verification update — 3 November 2026

Both Brightdesk-AI validation workflows now check out the current private main branch rather than the older fixed commit. The two latest validation runs succeeded: [private AI validation 41622388441](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41622388441) and [AI test coverage validation 41622296895](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41622296895). The Brightdesk-Pages controller regression suite also passed all 18 tests in [run 41624129724](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41624129724).

The same run confirmed that Brightdesk-suite's full test command still fails after PR #30, while the other five existing private app repositories passed their Linux test checks. The sanitised diagnostic was kept private, but the attempt to post it to issue #27 was rejected with HTTP 422 because the maintenance GitHub App installation does not yet have Issues: Read and write. Instructions are in the [private maintenance runner guide](https://github.com/connormolloy12/Brightdesk-Pages/blob/main/docs/BRIGHTDESK_PRIVATE_MAINTENANCE_RUNNER.md).

The Brightdesk-AI current-main validation workflows are verified; the AI repair-worker, installer/runtime, accessibility, and autonomous repair stages are still incomplete. The customer-facing Suite release remains 0.1.0 and is not yet release-ready.


## Latest verification update — 3 November 2026 (supersedes earlier failure notes)

The Suite test blocker tracked in [Brightdesk-suite issue #27](https://github.com/connormolloy12/Brightdesk-suite/issues/27) is resolved and the issue is closed. The Brightdesk Private Agent Reader successfully posted the sanitised diagnostic using its narrowly scoped Issues: Write permission while retaining Contents: Read. The five remaining failing assertions were fixed in [Brightdesk-suite PR #31](https://github.com/connormolloy12/Brightdesk-suite/pull/31), merged as `c763f8f456a8fae3b50b9308720af2e13a00030f`. The trusted Brightdesk-Pages maintenance run [41631207648](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631207648) ran the complete Suite `npm test` under Node.js 24.22.2 and passed. The controller's 18 tests passed, and Linux checks passed for Sheets, Decks, Notes, Database, and Forms. The README contract was checked again after the final documentation-only update in [run 41631693992](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631693992).

This completes the outstanding Stage 3.3 Suite test gate. It does not complete Stage 3.4: no candidate Windows, macOS, or Linux installer has been built and verified. The private Suite Actions runner remains unavailable before job startup (`runner_id: 0`), so use the trusted public maintenance controller for permitted checks and do not count a private job that never starts as a pass. The latest Suite workflow run [41631559624](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41631559624) did not produce installer artifacts; its build, collect, and publish jobs were skipped. No installer, real installation, first launch, upgrade, uninstall, accessibility acceptance, or customer release is verified.

The next safe gate is a non-publishing cross-platform candidate build through the trusted maintenance controller, with no release publication. If the existing controller cannot run that matrix without new paid services or expanded permissions, record the exact limitation rather than enabling paid usage or broad credentials. Brightdesk remains at customer version 0.1.0, and all ten approved app names remain fixed.

## Latest verified update — 4 November 2026

The latest trusted maintenance run [41718905454](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41718905454) completed with an overall **failure** because the Brightdesk Suite macOS installer job was cancelled without a runner being assigned. Do not describe the workflow as fully successful.

The same run provides these verified results:

- All six existing private Suite/application repositories passed their Linux `npm test` jobs under Node.js 24.22.2.
- Brightdesk Suite's Linux and Windows candidate installer jobs passed build, package/checksum verification, temporary installation, packaged startup/interface validation, and uninstall.
- The Suite macOS job was cancelled with no runner and no executed steps. It is neither a pass nor a product test failure.
- The installer matrix for Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms was skipped. Their installer status remains unverified.
- No installer artifacts were uploaded and no customer release was published.

Stage 3.4 is therefore **partially verified, not complete**. Stage 3.5 still requires manual product-workflow, persistence, upgrade, keyboard, screen-reader, contrast, scaling, and accessibility acceptance. Stages 4–6 remain incomplete; there is no operational source-writing repair worker, autonomous merge, or release publisher.

Brightdesk-AI remains private and is not shipped with customer applications. Brightdesk Office Suite remains the only customer product, at version **0.1.0**. Keep publishing disabled and do not enable paid services or broaden permissions to force a skipped or runner-blocked check through.


## Latest Brightdesk-AI verification — 4 November 2026

The merged source tree from PR #20 passed the exact-runtime test gate in [GitHub Actions run 41757065412](https://github.com/connormolloy12/Brightdesk-AI/actions/runs/41757065412), immediately before merge. The owner-managed private Mac runner (version **2.338.2**) used Node.js **24.22.2** and npm **11.19.1**. The repository's actual `npm test` command completed with **67 passed, 0 failed, 0 skipped**. This run includes the workflow security regression test, recursive repository test inventory, Node.js discovery checks, primary/secondary rate-limit classification, and the immutable Node.js 24 `upload-artifact` pin check.

The merge commit `04b89493d380588df7f3f17d80dc60fbb3fe9e8c` has the same Git tree as the tested PR head. The read-only repository inventory job was intentionally skipped because validation used a pull-request event. The audit's separate cross-repository inventory has not yet run; this unit-test pass is not an ecosystem audit or a customer application release gate.


## Rust native engine and AI collaboration — 4 November 2026

Brightdesk-AI includes a Rust library exposed through Node-API 8. Rust performs bounded source chunking and statistics, and normalizes and ranks vectors returned by a separate embedding provider. It does not generate semantic embeddings, call chat models, access GitHub, or hold credentials. Node.js owns repository discovery, provider selection, policy, orchestration, and provenance.

The native engine and its JavaScript fallback are covered by the Rust workflow. The previous verified code revision passed the private Mac checks in [Rust workflow #68](https://github.com/connormolloy12/Brightdesk-AI/actions/runs/41758294889) and the audit unit tests in [workflow #157](https://github.com/connormolloy12/Brightdesk-AI/actions/runs/41758295184). Those checks ran before this ancestry-only integration commit; the updated PR head needs its own fresh status checks. The repository inventory job is intentionally skipped on pull requests.

Brightdesk-AI remains a private developer tool. No customer app depends on it, and no external provider, paid API, automatic source editing, merge, or release is enabled.

## Suite local Qwen interoperability — 4 November 2026

The local Qwen maintenance adapter is proposed in [Brightdesk Suite PR #41](https://github.com/connormolloy12/Brightdesk-suite/pull/41), as a follow-on to [Suite PR #25](https://github.com/connormolloy12/Brightdesk-suite/pull/25). It implements the same Node.js `generate(...)` provider shape. The factory is disabled by default, and the existing local maintenance reply script explicitly opts in. It can only contact the fixed loopback llama.cpp endpoint; it has no remote fallback.

This is contract compatibility, not a live cross-repository model session. The Suite helper and Brightdesk-AI coordinator remain separate workflows. Qwen is a chat model; embeddings use the separate `embed(text)` contract. The Suite adapter's seven focused tests passed on the private macOS ARM64 runner under Node.js 24.22.2 in [verification run #41761550501](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41761550501). This includes a regression test confirming the server's `--alias` matches the provider's model identifier. The Suite-side adapter also passed a real local inference smoke test on the private macOS ARM64 runner in [run #41762607034](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41762607034): the pinned llama.cpp b10343 binary and Qwen3-0.6B-Q8_0 model were checksum-verified, llama-server advertised the expected `brightdesk-qwen3-local` model ID, and the Suite provider returned a non-empty response. PR #41 remains a draft because its PR #25 base branch has diverged from current main: main has 92 commits not present on the feature branch, while the feature branch has 30 commits not on main. The two histories need a careful reconciliation followed by a fresh stacked-branch suite run. Current main's full Suite and six app test jobs passed in [run 41631207648](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631207648).


## Local Qwen provider and Suite interoperability — 4 November 2026

Brightdesk-AI now includes `scripts/local-qwen-provider.mjs`, a disabled-by-default chat adapter for the local Qwen3/llama.cpp server. It implements the coordinator's `generate(...)` contract, uses only the fixed loopback endpoint, and has no remote fallback. Tests verify explicit opt-in, coordinator allowlisting, zero-spend policy, private-data blocking, bounded input, and safe failure handling. The latest recorded private Mac checks on PR #17 passed the Node.js suite and native Rust engine workflow.

The Suite maintenance assistant has a matching adapter proposed in [Brightdesk Suite PR #41](https://github.com/connormolloy12/Brightdesk-suite/pull/41), building on [PR #25](https://github.com/connormolloy12/Brightdesk-suite/pull/25). The two adapters share a contract but remain separate workflows; they do not create a live cross-repository model session. Suite PR #41's latest head passed the full focused Node.js 24.22.2 provider verification, plus 9/9 provider/bootstrap regression tests and a real Qwen inference smoke test on the private Mac runner. PR #41 remains stacked on PR #25, whose branch needs to be safely updated to current main and re-tested; the two model workflows are still separate.

ChatGPT remains the user's interactive coordinator. ChatGPT account access is separate from API billing; no OpenAI API usage is configured. Gemini's free API tier has separate data-use terms, while DeepSeek and Claude API usage are metered/prepaid. The consumer Microsoft Copilot app is not a generic model API. No cloud provider is enabled. Local Qwen is the only implemented model adapter under the current free-only setup.


## Historical repository portfolio boundary — 4 November 2026

The Rust Node-API engine remains part of the private Brightdesk-AI developer tool. Its read-only auditor is configured for the seven existing Brightdesk code repositories (Suite plus the six product repositories at that historical point), and uses Rust locally to analyse fetched package manifests. This does not install Rust or the AI control plane into customer applications. At that historical point, the remaining four approved products (Lists, Planner, To Do and Workspace) still resided inside the Suite and did not yet have their own repositories.

## README freshness runner

The README freshness workflow uses the existing self-hosted macOS ARM64 runner so the check does not depend on hosted Linux runner allocation. Its shell logic is compatible with macOS system Bash and avoids `mapfile`/`readarray`. The check is read-only and does not change customer product platform support.

## Rust validation triggers

The private Rust Node-API workflow runs on pushes to `main`, `feature/**`, and the active PR #24 maintenance branch `maintenance/validate-current-rust-portfolio-2026-11-05`, as well as relevant pull-request changes and manual dispatch. Regression coverage checks that the maintenance branch remains in the push trigger, so changes to Rust-engine tests on PR #24 start a new validation run.
