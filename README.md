# Brightdesk-AI

Brightdesk-AI is the private development and maintenance control plane for the Brightdesk ecosystem. It is not a customer application and must never be included in customer installers, app packages, update feeds, or telemetry.

## Fixed product scope

Brightdesk is limited to ten applications: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

Brightdesk-suite is the shared-suite repository, not an additional application. Do not create the four remaining application repositories until the owner has created or explicitly approved them.

## Product version relationship

Brightdesk Office Suite owns its customer-facing release version. Its first official customer release is **0.1.0**, sourced from the suite repository's root `package.json`. Brightdesk-AI has no customer release number, is not included in customer downloads, and must not assign or override the suite's version. It reads the declared product version from each repository and checks compatibility against the product's actual interfaces. Any private tooling metadata is not a Brightdesk product release identifier.

## Current implementation status

The read-only Brightdesk-AI auditor is merged into `main`. It currently:

- Checks repository metadata, visibility, default branch, root entries, and approved application scope.
- Reads package manifests without executing application code.
- Reports declared package version, Node.js engine, lockfile presence, test/preflight/licence/lock-verification scripts, platform build and verification targets, and whether the release script may publish.
- Compares discovered test filenames with the package's declared test command, including automatic discovery, explicitly selected files, omitted files, and incomplete or unknown inventories.
- Preserves inaccessible and partial results instead of treating missing evidence as a pass.

The package-manifest and declared-test-coverage inventory was merged into Brightdesk-AI `main` in commit `39e667f773dc5878a4a0d0cf5ab9cdb76997f507`. The auditor's 17 unit tests passed under Node.js 24.22.2 in the isolated Brightdesk-Pages validation workflow for that source revision. The test container used a read-only source mount, no network, dropped capabilities, no-new-privileges, and resource limits.

A read-only inspection verified metadata, package manifests, and root-directory listings for the seven existing suite/application repositories. See [the verified ecosystem audit](docs/ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md).

The four remaining application repository lookups returned HTTP 404. Treat them as not found/not accessible; do not create them automatically.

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


## Rust, language-model and code-embedding engine

A Rust engine is being introduced as the shared local code-intelligence and deterministic execution layer for Brightdesk-AI. It works alongside Node.js orchestration and future approved model/embedding adapters; it does not replace existing JavaScript workflows or become a customer-app dependency.

The initial Rust workspace provides JSON Lines operations for health checks, source chunking, local lexical feature vectors and source statistics. A Node.js process bridge starts the compiled Rust binary with bounded execution time and structured errors. The bridge reports clearly when the binary has not been built.

**Important:** current local vectors are deterministic lexical features, not semantic neural embeddings. Real semantic embedding and language-model providers remain adapter interfaces to be selected and approved. No provider is enabled, no private source is sent to an external model, no API key is required, and no paid service is introduced.

See [the Rust/model integration design](docs/RUST_MODEL_INTEGRATION.md). Build and test from the repository root with `npm run rust:fmt`, `npm run rust:test`, `npm run rust:check`, and `npm run rust:build`. The Rust CI workflow runs formatting, Clippy, Rust tests, release compilation and Node bridge checks.

This work does not change Brightdesk's ten-app scope, customer version 0.1.0, or private control-plane boundary. Brightdesk-AI remains excluded from customer installers and application repositories.

## Rust Node-API engine

Brightdesk-AI now uses a direct Rust Node-API 8 library for local source analysis, embedding-vector normalization, cosine similarity, and stable ranking. The repository auditor passes package-manifest text through Rust locally and reports only byte, line, and token counts. Embedding models remain provider-neutral Node adapters; no model provider, credential, paid API, or remote source upload is enabled by this integration. Brightdesk-AI remains private and is never bundled into customer apps. See [Rust and model integration](docs/RUST_MODEL_INTEGRATION.md).
