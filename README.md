# Brightdesk-AI

<p align="center"><img src="docs/brightdesk-portfolio-architecture.svg" alt="Brightdesk portfolio architecture: ten customer applications and a separate private AI engineering control plane" width="100%"></p>

Brightdesk-AI is the private development and maintenance control plane for the Brightdesk ecosystem. It is not a customer application and must never be included in customer installers, app packages, update feeds, or telemetry.

## Current repository portfolio — 5 November 2026

The latest connected GitHub inventory confirms **12 private Brightdesk repositories**: the shared Brightdesk-suite repository, all ten standalone application repositories, and this separate Brightdesk-AI engineering repository. The ten standalone apps are Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace.

This current inventory supersedes older 4 November audit notes below that reported Lists, Planner, To Do and Workspace as not yet created separately. Those notes remain historical snapshots of the portfolio at the time they were recorded; they are not the current repository count.

This check confirms repository existence and visibility only. It does not prove that every standalone repository has passed its latest test suite, installer build, installation, accessibility review or release gate. Brightdesk-AI remains private and is not shipped to customers.


## Fixed product scope

Brightdesk is limited to ten applications: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

Brightdesk-suite is the shared-suite repository, not an additional application. The ten application repositories are now established. Do not create duplicate product repositories or add products outside this approved set.

## Brightdesk visual and platform contract

Brightdesk-AI is the private engineering control plane, not a customer-facing product. Its audits and development guidance must treat the Suite's [Brightdesk visual and interaction standard](https://github.com/connormolloy12/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md) as the source of truth for all ten products. Do not invent new products, substitute generic or emoji icons, or create separate Windows/macOS/Linux visual identities.

**5 November 2026 consistency audit:** all ten approved product repositories contain a shared portfolio-level UI styling layer, common focus-visible and reduced-motion treatments, a product-specific original icon/accent and a link to the central visual standard. All ten product entry points also enforce a blocking Terms and Conditions acceptance gate before opening the workspace. Their configured desktop package targets are Windows x64 NSIS (.exe), universal macOS (.dmg/.pkg/.zip), and Linux x64 AppImage/.deb.

The style-source review confirms common design tokens and shared interaction rules; it is not a substitute for visual comparison of genuine running application windows. The package formats are configured targets, not proof of successful native builds, installation, updates or uninstallation. Keep these checks separate in every audit and report any missing platform evidence as unverified.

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

The latest connector-based inventory is recorded in [the 4 November 2026 read-only audit](reports/CONNECTOR_ECOSYSTEM_AUDIT_2026-11-04.md). It records current visibility, package capabilities, recursive test candidates, explicit test omissions, and remaining access limitations. This is not a scheduled/manual GitHub Actions audit run.

## Cross-repository development proposal worker

The first bounded autonomous-development capability is available through:

```sh
npm run autonomy:task < task.json
```

The worker accepts one JSON task containing an approved repository, optional Git ref, objective, acceptance criteria, and one to five exact repository-relative source paths. Start from [the example task](examples/autonomy-task.example.json); its field contract is documented in [the JSON schema](docs/autonomy-task.schema.json).

Example invocation from the repository root:

```sh
cp examples/autonomy-task.example.json task.json
BRIGHTDESK_ENABLE_LOCAL_QWEN=1 npm run autonomy:task < task.json
```

The command also requires the dedicated read-only `BRIGHTDESK_ECOSYSTEM_READ` credential and a working local Qwen-compatible endpoint at `127.0.0.1:8080`. The sample source path is illustrative and must be changed to an existing file in the selected repository. It can read from the Suite and the ten approved product repositories using the dedicated `BRIGHTDESK_ECOSYSTEM_READ` environment variable, which must have Contents: Read only. It deliberately does not fall back to a generic `GITHUB_TOKEN`; this worker does not need or request repository write permission.

Security and execution limits:

- The repository is selected from a fixed eleven-repository allowlist. Brightdesk-AI itself is not a target.
- Workflow files, secrets, credentials, private keys, dependencies, build output, path traversal, symlinks, and directory responses are rejected.
- Each source file is limited to 12 KB and total source context to 16 KB.
- All repository source is classified as private and is routed only to the explicitly enabled local Qwen development provider. The worker passes the model runtime only the local-Qwen enable flag; GitHub tokens and cloud API credentials are not forwarded. Cloud review is not used for private source.
- The worker uses the canonical `conz20` GitHub repository namespace for the Brightdesk portfolio. Owner-only workflow guards also use this current repository identity; they do not broaden pull-request execution to other authors. The worker resolves the requested branch/tag/ref once to a full immutable commit SHA and obtains that commit's Git tree SHA. Before reading source or the test manifest, it verifies every requested path and root `package.json` is a regular blob (`100644` or `100755`) in that exact tree; symlinks, submodules, missing paths, malformed metadata, and truncated recursive-tree responses are rejected. Only then does it fetch requested source from the pinned commit. Every Contents API response for a requested file and `package.json` must include a well-formed Git blob SHA matching that path's pinned-tree entry; missing, malformed or mismatched SHAs fail closed, and no locally computed SHA-256 is substituted. The output records the repository, requested ref, commit and tree SHAs, source paths, verified blob hashes, and byte counts for provenance.
- Before returning a proposed change, a separate in-memory validator checks every unified-diff header, hunk count, path, and context/deleted line against the exact fetched source. It reports source/result hashes and byte counts; a mismatch is rejected as an invalid proposal.
- The worker also fetches `package.json` from the same pinned commit and selects a fixed test profile for that repository only when the Node.js engine and `scripts.test` exactly match the reviewed profile. The current profiles cover all eleven repositories and use Node.js 24.22.2; each profile returns the fixed `npm test` argument vector, manifest blob SHA, and an explicit `executionEnabled: false` flag.
- A changed or missing test script blocks model work rather than allowing a model- or repository-selected command to run. Updating a profile requires review.
- Test-profile selection is planning metadata only. It does not install dependencies, invoke npm, execute repository scripts, or prove that the test suite passes.
- This validation does not write a file, execute a test, or prove that the proposed code compiles or behaves correctly.
- Generated changes remain proposals. The worker does not write files, run commands, create branches, push commits, open pull requests, merge, publish, or change repository settings.

A persistent task journal is available through the safe enqueue/status CLI. Set `BRIGHTDESK_AUTONOMY_QUEUE_PATH` to an absolute private file path, then use:

```sh
export BRIGHTDESK_AUTONOMY_QUEUE_PATH="/absolute/private/path/brightdesk-queue.json"
npm run autonomy:queue -- enqueue < task.json
npm run autonomy:queue -- status
```

The journal deduplicates task IDs, stores only validated task metadata (not fetched source, logs, or credentials), uses an exclusive writer lock, and issues expiring worker leases through its library API. Newly created state files use mode 0600 and new parent directories use mode 0700. Only `enqueue` and `status` are exposed by the CLI. Claiming and execution commands are intentionally unavailable until the sandbox is ready. A crashed writer can leave a lock file; verify the recorded process is no longer running before manually removing a stale lock.

The implementation and activation criteria for a future sandboxed executor, durable task queue, fixed test profiles, and separate draft-PR broker are tracked in [the autonomous execution gate](docs/AUTONOMY_EXECUTION_GATE.md). The current self-hosted macOS build/test workflow is not that sandbox.

This is a real cross-repository read-and-propose workflow, not yet an autonomous repair worker. Applying a patch and running tests still require a separately isolated execution environment and a verified, least-privilege write path. Do not describe the worker as having applied or tested a change.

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

The Rust Node-API engine remains part of the private Brightdesk-AI developer tool. Its read-only auditor is configured for the seven existing Brightdesk code repositories (Suite plus the six current standalone apps), and uses Rust locally to analyse fetched package manifests. This does not install Rust or the AI control plane into customer applications. Four remaining app repositories (Lists, Planner, To Do, Workspace) have not been created separately and remain inside the Suite.

## Documentation freshness

The README freshness workflow uses the repository's existing private macOS ARM64 self-hosted runner and pins `actions/checkout` to the reviewed full commit `11bd71901bbe5b1630ceea73d27597364c9af683` rather than a moving version tag. Its live check passed on 5 November 2026 after this pin was applied. This verifies the documentation guard only; it does not imply that the separate native-engine test suite passed on the same revision.


The root README is maintained alongside the product, not as an end-of-project task. Every pull request that changes application code, tests, UI, design assets, screenshots, icons, configuration, dependencies, packaging, or build/release workflows must also update this README in the same pull request. Keep feature status, screenshots and visual references, application icons, setup/build instructions, platform compatibility, and repository links aligned with the latest verified implementation. Describe planned or untested functionality as planned, never as completed. The **README freshness** GitHub Actions check runs on the existing self-hosted macOS ARM64 runner, requires a root `README.md` update whenever a pull request or direct push to `main` changes a non-Markdown file, and uses shell logic compatible with macOS system Bash. A passing check confirms inclusion, while reviewers remain responsible for checking factual accuracy and current visuals.

## Rust validation triggers

The private Rust Node-API workflow runs on pushes to `main`, `feature/**`, and the active PR #24 maintenance branch `maintenance/validate-current-rust-portfolio-2026-11-05`, as well as relevant pull-request changes and manual dispatch. Regression coverage checks that the maintenance branch remains in the push trigger, so changes to Rust-engine tests on PR #24 start a new validation run.
