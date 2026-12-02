# Brightdesk-AI implementation roadmap

This is a staged plan. A capability is not operational until implemented and tested. Reports must distinguish static declarations, executed checks, and real installation/runtime evidence.

## Current implementation plan — Project #4 cloud maintenance (2 December 2026)

### Phase 1 — Inspect and design

- The existing private Project #4 is project ID `PVT_kwHOFOp7zs4Bt7NP`, owned by `conz20`; the authenticated account has read/write access. It has 388 cards: Backlog 365, Ready 0, In progress 3, In review 1, Done 19. The five existing Status values and 19 project fields are retained.
- The project has five views: Backlog board (sorted by Priority), Priority board (grouped by Priority), Team items table (currently grouped by Status), Roadmap, and My items table. Issue #165 calls for Team items to group by Workstream; GraphQL does not expose view-update operations, and no authenticated browser-control surface is available to this workflow. Change only after a browser view/edit path is provided.
- The seven native Project workflows are all enabled: Auto-add sub-issues to project, Auto-add to project, Auto-close issue, Item added to project, Item closed, Pull request linked to issue, and Pull request merged. The ProjectV2 GraphQL response exposes names and enabled states, but not triggers, actions, or fields written. The owner offered browser access; inspect the authenticated Workflows page before relying on or replacing any native behavior.
- The live board UI previously showed Backlog `365 / 5`, In progress `3 / 3`, and In review `1 / 5`. The API does not expose WIP-limit settings, so the displayed Backlog limit and intent remain unverified. Preserve every limit until the browser confirms it.
- Use the existing open draft PR #39 as the implementation branch. PR #40 overlaps the Project #4 monitor and should not be activated as a second system. The existing six-hour monitor is scheduled on GitHub-hosted runners and uses the configured short-lived GitHub App credentials; no live Project write or successful hosted monitor run is claimed before the updated workflow is on `main` and a run is observed.

### Phases 2–6 — implementation and acceptance gates

1. **Cloud maintenance first:** retain the daily read-only 29-repository audit and bounded recovery watchdog; harden the Project #4 monitor with exact board identity/status checks, duplicate detection, read-only dry-run, bounded retries, accurate lifecycle rules, and a clear workflow summary. Six-hour schedules are best-effort reconciliation, not guaranteed always-on service. Cross-repository issue/PR events are not delivered to Brightdesk-AI automatically; evaluate per-repository event dispatch only after native workflow behavior and least-privilege permissions are verified.
2. **Status lifecycle:** add only open issues and pull requests absent from the board. New issues start in Backlog. A PR may enter In progress only with a real branch diff; it may enter In review only when it is non-draft and every observed check on the exact head SHA completed successfully. Done requires a completed issue or merged PR with successful exact-head checks. Closed unmerged PRs, skipped/queued/failed checks, and incomplete check inventories are reported for human review. Preserve manually managed Workstream, Priority, Ready, and other fields.
3. **Stable-version monitoring:** retain the approved Node.js `24.22.2` and Rust `1.99.1` pins until a focused proposal has official-release, compatibility, security, and exact-head test evidence. In the official-source check on 2 December, Node.js 24.23.0 LTS was listed (30 November), Rust 1.100.1 was a stable release (27 November), Electron 45.5.0 was the latest listed stable release (24 November), and electron-builder 26.18.1 was listed as the latest 26.x stable while 27.x entries were alpha. These are candidates for a later focused review, not approved replacements; no version declaration is changed in this PR. [Node.js release](https://nodejs.org/en/blog/release/v24.23.0), [Rust release](https://blog.rust-lang.org/2026/11/27/Rust-1.100.1/), [Electron stable releases](https://releases.electronjs.org/?channel=stable), [electron-builder releases](https://github.com/electron-userland/electron-builder/releases). A version monitor may propose updates but must not change the baseline silently.
4. **Autonomous coding:** do not enable a source-writing worker until cloud maintenance, claims/expiry, isolated patch execution, tests, PR evidence, and failure recovery are independently demonstrated. Current provider/model helpers are not proof of a continuously available GitHub-hosted coding agent. Do not use paid services or runners.
5. **Portfolio verification:** verify all 29 repositories and Project #4 from GitHub-hosted Actions, including permissions, exact tested revisions, skipped/queued/failed jobs, recovery behavior, and costs. Keep merge, release, publication, and installer distribution human-controlled.

**Current evidence and blockers:** the project/repository inventory and the monitor draft are available, but no updated Project #4 monitor run or independent hosted reconciliation is verified yet. Native workflow details and the Backlog WIP value require the authenticated browser. Private-repository Actions compute may consume the account's included allowance; available quota/spending status was not verified. No autonomous source-writing agent has been verified as available without a paid service.

## Stage 1 — Private foundation

- Record the Brightdesk vision, ten-app scope, research method, security boundaries, and approval rules.
- Inventory existing repositories and identify missing future repositories without creating unapproved projects.
- Record current blockers and evidence needed to resolve them.

**Status:** Complete. The private foundation and fixed product scope were merged in PR #1. Brightdesk-AI remains private and is not part of customer applications or installers.

## Stage 2 — Read-only portfolio visibility

- Connect approved repositories using least-privilege access.
- Inventory each app, repository, version, toolchain, tests, build targets, installer formats, and known gaps.
- Keep the AI repository private and prevent its source or instructions from appearing in public runner output.

Known repositories: Brightdesk-suite, Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms. The four remaining approved application repositories are Lists, Planner, To Do, and Workspace; connect them only after the owner creates them or explicitly approves their creation.

The verified read-only snapshot is in [ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md](ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md). All seven existing repositories returned metadata and root listings. Their manifests report version 0.1.0 and Node.js 24.22.2.

The auditor now reads package manifests and compares discovered test filenames with declared npm test commands. It identifies explicit test selections that omit files and does not treat an inaccessible test directory as complete coverage.

**Status:** The read-only auditor and manifest/test inventory are merged into main. The package-manifest and declared-test-coverage inventory commit `39e667f773dc5878a4a0d0cf5ab9cdb76997f507` was validated by all 17 Brightdesk-AI unit tests under Node.js 24.22.2 in the isolated Brightdesk-Pages runner. No application test scripts were run by the auditor.

The public Brightdesk-Pages maintenance controller is merged, and its GitHub App connection is verified. Runs [41607999896](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41607999896) and [41608000023](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608000023) validated current Brightdesk-AI main revision `39e667f773dc5878a4a0d0cf5ab9cdb76997f507`; all 17 Brightdesk-AI unit tests passed under Node.js 24.22.2.

The first trusted-push maintenance run [41608485072](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608485072) successfully created short-lived read-only tokens and checked out all six existing private repositories. Linux checks passed for Sheets, Decks, Notes, Database, and Forms. Brightdesk-suite's `npm test` failed; issue [Brightdesk-suite #27](https://github.com/connormolloy12/Brightdesk-suite/issues/27) tracks the investigation. The weekly Windows/macOS/Linux build matrix was skipped on this ordinary push, so no candidate installer result is claimed.

## Stage 3 — Quality and research engine

### 3.1 Static quality inventory

- Compare each repository's manifest, lockfile, Node.js requirement, scripts, and platform targets.
- Discover test files and compare them with the package's declared test command.
- Identify explicit test selections that omit discovered test files.
- Record missing, inaccessible, malformed, or unknown evidence as incomplete rather than passing it.

**Status:** Implemented in the read-only auditor and covered by 17 unit tests. This is inventory evidence, not proof that application tests pass.

### 3.2 CI workflow and security-control inventory

- List workflow files in each existing repository.
- Record triggers, runner types, job permissions, action references, and whether third-party actions are pinned to immutable commit SHAs.
- Identify workflows that can publish releases, packages, or artifacts, and record the approval gates around them.
- Flag broad or missing workflow permissions, unsafe pull-request triggers, unpinned actions, unexpected secret exposure, and public artifact/log paths for human review.
- Treat static pattern matches as review findings, not as a complete security audit.
- Never execute repository workflow code as part of this static inspection.

**Status:** The first static inventory is complete and recorded in [WORKFLOW_SECURITY_INVENTORY_2026-11-03.md](WORKFLOW_SECURITY_INVENTORY_2026-11-03.md). Sixteen workflow files across the seven existing repositories were inspected. No `pull_request_target` trigger was found, all inspected workflows declare permissions, and release publishing is gated by explicit manual dispatch inputs. The 26 mutable action references in Brightdesk-suite were pinned in [PR #29](https://github.com/connormolloy12/Brightdesk-suite/pull/29), merged as `61be8535b7d2222de4b483f3843fc02de6cfccf7`; the two generated-file workflows now use workflow-level `contents: read` and job-level `contents: write`. Issue #28 is closed, and reinspection confirms no mutable action references remain in the seven Suite workflow files. The post-merge private workflow runs were rejected before their first step with `runner_id: 0`; runner allocation remains tracked in [issue #23](https://github.com/connormolloy12/Brightdesk-suite/issues/23).

### 3.3 Executed dependency, licence, and test checks

- Use the public Brightdesk-Pages maintenance controller with the dedicated GitHub App to check the six existing private repositories.
- Verify the exact Node.js 24.22.2 runtime, lockfile integrity, dependency advisories, third-party licence checks, release preflight, and each repository's actual test command.
- Keep raw private source, logs, test output, and build artifacts off the public repository.
- Record run IDs, exact commit SHAs, platform, command, and pass/fail status.
- Do not mark a check passed when credentials are missing, a job is skipped, or a runner never starts.

**Status:** The public Pages runner verified read-only checkout of all six private repositories. The first daily Linux run passed Sheets, Decks, Notes, Database, and Forms; Brightdesk-suite failed nine UI integration tests. The missing DOM elements and Lists accessibility/status markup were corrected in [Brightdesk-suite PR #30](https://github.com/connormolloy12/Brightdesk-suite/pull/30), merged as `303ffe89a85991b790477c5ddb8768bfe4cfa164`. Static comparison now confirms all module DOM references exist and there are no duplicate HTML IDs. The complete Suite test command still needs a post-merge Node.js 24.22.2 run. The private Suite Actions runner remains unavailable (`runner_id: 0`); see [issue #23](https://github.com/connormolloy12/Brightdesk-suite/issues/23). Automatic issue reporting also awaits Issues: Write permission for the Brightdesk GitHub App on Brightdesk-suite only; the read-only checkout token remains unchanged.

### 3.4 Cross-platform package verification

- Build non-publishing Windows, macOS, and Linux candidate packages for each existing repository with a declared target.
- Verify expected filenames, formats, architecture, checksums, and installer metadata.
- Keep release commands and publishing disabled.
- Record missing platform support as a gap, not a pass.

**Status:** The public Pages controller contains a non-publishing build matrix, but no candidate build has completed. The Suite `build-release.yml` prepare job previously failed before runner assignment (`runner_id: 0`); platform build and publish jobs were skipped. No Windows, macOS, or Linux candidate build is verified yet. Package creation alone is not proof of installation or app operation.

### 3.5 Runtime, accessibility, and product research

- Verify clean installation, first launch, core workflows, data persistence, upgrade preservation, and uninstall cleanup on supported operating systems.
- Add accessibility checks for keyboard operation, focus order, labels, contrast, readable scaling, and assistive technology behavior.
- Research Microsoft 365, Adobe, Minecraft, and ArtCraft using public evidence.
- Convert useful findings into original Brightdesk specifications and testable acceptance criteria.
- Assess each approved app against its own purpose and cross-app workflows.

**Status:** Planned. No runtime or accessibility pass is claimed yet.

## Stage 4 — Controlled development assistance

- Diagnose failures with bounded logs and reproducible evidence.
- Prepare isolated repair branches and draft pull requests.
- Run relevant tests and explain proposed changes and remaining risks.
- Keep read-only diagnosis separate from any separately authorised write-capable repair worker.
- Never merge or release without owner approval.

**Status:** Not yet operational. No autonomous code repair or repair-PR worker is enabled.

## Stage 5 — Cross-platform release readiness

For Windows, macOS, and Linux, verify clean installation, first launch, core workflows, upgrades, user-data preservation, uninstall behavior, package integrity, update metadata, rollback/recovery, and release notes as applicable.

A successful source build alone does not prove that an installer, updater, or uninstaller works. The full release gates are defined in [RELEASE_INSTALLER_AND_UPDATE_REQUIREMENTS.md](RELEASE_INSTALLER_AND_UPDATE_REQUIREMENTS.md).

**Status:** Requirements merged in PR #4. This is a specification, not proof that application installers have passed.

## Stage 6 — Approved maintenance automation

- Add scheduled and event-triggered checks with clear run history and failure reports.
- Enable safe automatic maintenance only after scope, tests, rollback, and permissions are reviewed.
- Keep public customer updates separate from private AI operations.
- Publish only owner-approved releases.

**Status:** The read-only audit foundation and public maintenance controller exist. Automated repairs, automatic merges, and release publishing remain disabled.

## Current status — 2026-11-03

- PR #1 (private foundation), PR #4 (release requirements), PR #5 (manifest audit and roadmap), PR #6 (corrected auditor), PR #7 (verified ecosystem audit), PR #8 (manifest inventory), and PR #9 (declared test coverage inventory) are merged in Brightdesk-AI.
- The package-manifest and declared-test-coverage auditor was merged into Brightdesk-AI `main` in commit `39e667f773dc5878a4a0d0cf5ab9cdb76997f507`; the 17-test result validates that source revision.
- Seventeen Brightdesk-AI unit tests passed under Node.js 24.22.2 on the isolated public runner for the feature commit included in main.
- All seven existing suite/application repositories returned readable metadata, package manifests, and root-directory listings in the connected read-only inspection.
- The four remaining application repository lookups returned HTTP 404. No new repositories were created.
- The public Brightdesk-Pages controller is merged. GitHub App credentials and private read access to all six existing private repositories are verified.
- Brightdesk-suite PR #29 merged the 26 immutable action pins and narrowed generated-file write permissions; issue #28 is closed. All seven Suite workflow files were re-read from main and no mutable action references remain.
- Latest-revision Brightdesk-AI validation passed in runs [41607999896](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41607999896) and [41608000023](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608000023): 17 unit tests passed under Node.js 24.22.2.
- Trusted-push private maintenance run [41608485072](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608485072) passed the Linux checks for Sheets, Decks, Notes, Database, and Forms; Brightdesk-suite failed at `npm test`. Follow-up is tracked in [Brightdesk-suite issue #27](https://github.com/connormolloy12/Brightdesk-suite/issues/27).
- The weekly installer matrix was skipped on the first Pages trusted push. The Suite installer workflow later failed before runner assignment and its matrix was skipped. No candidate package build, actual installation, first launch, upgrade, or uninstall has yet been verified.
- Private Suite runner-dispatch remains blocked: post-merge workflow jobs reported `runner_id: 0` and zero steps. See issue #23. The public-runner Suite test failure was traced to missing workspace DOM markup and corrected in PR #30; post-merge full test verification is pending. The previous diagnostic summary exposed base64-encoded test names in public run [41614218118](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41614218118); the workflow now stores the summary in a runner-local file, and the old run should be deleted by the owner.
- Static audit declarations do not prove app tests, builds, installers, uninstallers, upgrades, or releases work.
- No model provider, autonomous model-driven development agent, repair worker, continuously available private AI runtime, or release publisher is verified as operational.

Implement and verify each capability before describing it as active. Do not introduce broad personal access tokens, paid services, public source disclosure, or unapproved application repositories.


## Latest revalidation — 3 November 2026

The release/version pass exposed and corrected one maintenance gap: both public Brightdesk-Pages AI validation workflows had been checking out the older fixed AI revision 39e667f773dc5878a4a0d0cf5ab9cdb76997f507. They now check out Brightdesk-AI main, record the exact checked-out commit SHA, and are protected by a controller regression test. The workflow configuration is verified in source; a successful run against the current AI main revision has not yet been confirmed.

The public Pages maintenance runner was used to repeat the Suite check against commit d504abfa7084b6907235210b69c5d84f4b55f3ba under Node.js 24.22.2. Repository checkout, runtime setup, lock verification, locked dependency installation, third-party licence verification and release preflight passed. The Suite's full npm test command failed again. Raw private output remains on the temporary runner and was not published. The five other existing app repositories passed their Linux test jobs. Suite issue [#27](https://github.com/connormolloy12/Brightdesk-suite/issues/27) remains open; PR [#30](https://github.com/connormolloy12/Brightdesk-suite/pull/30) did not yet make the complete suite green.

This result keeps Stage 3.3 **incomplete**. Stage 3.4 has no verified platform build; Stage 3.5 has no runtime/accessibility pass; Stage 4 has no operational write-capable repair worker; Stage 5 has no install/upgrade/uninstall acceptance; Stage 6 has no approved repair or publishing automation. Do not report the Brightdesk-AI project as finished or the 0.1.0 customer release as ready until those acceptance gates are met.

Brightdesk-AI itself remains private and unversioned for customers. Brightdesk Office Suite alone owns customer-facing version 0.1.0. No paid AI API, paid runner, paid overage, public source disclosure, or product release was introduced by this work.


The older integrated local-model helper proposal in [Brightdesk-suite PR #25](https://github.com/connormolloy12/Brightdesk-suite/pull/25) was reviewed but deliberately left as a draft. It still has mutable action references, workflow-wide write permissions, a model-generated comment path fed by pattern-redacted logs, and a call to the removed `release_tag` input on the current Suite workflow. These are concrete blockers, not a completed repair agent. A review comment records the required changes. Do not merge or activate that draft until the permissions, untrusted-log boundary, workflow contract, and tests have been corrected and verified.


## Latest controller verification — 3 November 2026

The maintenance controller regression suite now protects both current-main Brightdesk-AI validation workflows and triggers when either workflow definition changes. All **18 controller tests passed** under Node.js 24.22.2 in [Brightdesk-Pages run 41624129724](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41624129724). The two current-main AI validation workflows also passed in runs [41622388441](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41622388441) and [41622296895](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41622296895).

In that same maintenance run, the Linux tests passed for Sheets, Decks, Notes, Database and Forms. Brightdesk-suite still failed at its full `npm test` step after checkout, Node.js 24.22.2 setup, lock verification, dependency installation, licence verification and release preflight. The diagnostic summary was generated in a runner-local file, but the separate issue-only token was rejected with HTTP 422 because the Brightdesk maintenance GitHub App installation lacks Issues: Read and write. No private test names or raw logs were published. The exact failing test names remain unavailable until the installation owner approves the optional issue permission; see the [runner guide](https://github.com/connormolloy12/Brightdesk-Pages/blob/main/docs/BRIGHTDESK_PRIVATE_MAINTENANCE_RUNNER.md).

Stage 3.3 remains incomplete until the Suite tests pass. The other project check results do not clear that gate. No installer matrix, real installation, first-launch, upgrade, uninstall, accessibility acceptance, autonomous repair, automatic merge or customer release was performed by this run.


## Latest verified update — 3 November 2026 (supersedes earlier Stage 3.3 status)

- The Brightdesk Private Agent Reader is installed for the owner account with Contents: Read, Issues: Read and write, and Metadata: Read on the selected Brightdesk repositories. It is a diagnostic/reporting identity, not a source-writing repair worker.
- Its sanitised diagnostic comment on [Brightdesk-suite issue #27](https://github.com/connormolloy12/Brightdesk-suite/issues/27) reported five remaining failures: README first-release scope, CSV formula neutralisation, negative numeric CSV preservation, Lists local-service wiring, and To Do save-flow wiring.
- Those failures were fixed in [Brightdesk-suite PR #31](https://github.com/connormolloy12/Brightdesk-suite/pull/31), merged to `main` as `c763f8f456a8fae3b50b9308720af2e13a00030f`. The complete Suite `npm test` passed under Node.js 24.22.2 in trusted maintenance run [41631207648](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631207648). The controller's 18 tests passed, and Linux tests passed for Sheets, Decks, Notes, Database, and Forms. The post-README contract check passed in run [41631693992](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631693992). [Issue #27 is closed](https://github.com/connormolloy12/Brightdesk-suite/issues/27).
- Stage 3.3 is now complete for the six existing private application repositories on Linux. This does not imply dependency vulnerability clearance unless the specific audit result is recorded, and it does not establish Windows/macOS tests or installer/runtime success.
- Stage 3.4 remains incomplete: no non-publishing candidate installer build has passed for Linux, Windows, or macOS. The private Suite Actions jobs still fail before runner allocation (`runner_id: 0`); the latest Suite workflow run [41631559624](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41631559624) did not run the platform matrix and produced no installers. No release was published.
- Stage 3.5 remains incomplete: no clean installation, first-launch, persistence, upgrade, uninstall, keyboard, screen-reader, contrast, or scaling acceptance has been recorded.
- Stage 4 remains not operational. The Reader app can inspect source and post sanitised issue diagnostics but cannot modify source or create repair branches/PRs. Do not claim autonomous repair. A separate, least-privilege write-capable worker would require an explicit permission design, isolated execution, patch validation, test gates, rollback, and owner review; do not request broad PATs or enable paid services.
- Stage 5 and Stage 6 remain incomplete. Publishing stays manual and owner-approved. Brightdesk Office Suite remains the sole customer product at version 0.1.0; Brightdesk-AI remains private and is not shipped to customers.

**Next action:** implement and verify the non-publishing installer matrix using the existing trusted controller if it can do so within the current no-cost and least-privilege constraints. Otherwise document the runner/platform limitation and keep the release gate closed. Never publish or label installers ready without verified artifacts and real platform acceptance.


## Latest verified update — 4 November 2026

The Stage 3.3 Linux test gate remains complete for the six existing private Suite/application repositories. The public Brightdesk-Pages controller regression suite also passed after the installer smoke-test changes.

The native install/launch checks were strengthened: the temporary launch now invokes Brightdesk's packaged startup path, which verifies the product version, protected terms, default language resource and actual loaded main navigation shell before returning success. The normal customer startup and terms-acceptance flow is unchanged. The implementation is merged in [Brightdesk-suite PR #34](https://github.com/connormolloy12/Brightdesk-suite/pull/34), and the trusted runner integration is merged in [Brightdesk-Pages PR #33](https://github.com/connormolloy12/Brightdesk-Pages/pull/33).

In [Brightdesk-Pages run 41718905454](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41718905454), all six private project Linux `npm test` jobs passed under Node.js 24.22.2. The Brightdesk Suite Linux and Windows candidate installer jobs also passed build, package/checksum verification, temporary installation, packaged startup/interface validation and uninstall. The macOS job remains queued without a hosted runner assigned; it has not passed or failed. The run has no uploaded artifacts and no release was published.

**Stage 3.4 is partially verified, not complete.** Suite Linux and Windows are verified; Suite macOS is pending. The native installer matrix for Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database and Brightdesk-Forms has not been run in this pass. Do not infer their installer status from the Suite result.

Stage 3.5 still requires manual product-workflow, persistence, upgrade, keyboard, screen-reader, contrast, scaling and accessibility acceptance on supported platforms. Stages 4–6 remain governed by their existing boundaries: no source-writing autonomous repair worker, no unapproved merge, and no release publishing without owner approval. Brightdesk remains at customer version **0.1.0**. Brightdesk-AI remains private and is not shipped to customers.

The next verification gate is to complete the queued Suite macOS job, then run the permitted non-publishing installer matrix for the other five existing product repositories. Keep all builds and diagnostics private to ephemeral runners. Do not enable paid services, broaden permissions or publish any customer download to force these checks through.

## Latest verified update — 4 November 2026 (supersedes the earlier 4 November runner status)

The Stage 3.3 Linux test gate remains complete for the six existing private Suite/application repositories. The public Brightdesk-Pages controller regression suite also passed after the installer smoke-test changes.

In trusted maintenance run [41718905454](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41718905454):

- All six private project Linux `npm test` jobs passed under Node.js 24.22.2.
- The Brightdesk Suite Linux and Windows candidate installer jobs passed build, package/checksum verification, temporary installation, packaged startup/interface validation, and uninstall.
- The Suite macOS job was **cancelled without a hosted runner being assigned**. It had no executed steps. This is a runner-availability blocker, not a product test failure and not a pass.
- The installer matrices for Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms were skipped in this run. Their installer status remains unverified.
- No installer artifacts were uploaded and no customer release was published.

**Stage 3.4 is partially verified, not complete.** Suite Linux and Windows candidate checks passed. Suite macOS did not run, and the five application installer matrices were skipped. The earlier statement that macOS was still queued is superseded by the completed run outcome above.

**Stage 3.5 remains open.** Manual product-workflow, persistence, upgrade preservation, keyboard, screen-reader, contrast, scaling, and accessibility acceptance still require evidence on supported platforms.

Stages 4–6 remain incomplete. Brightdesk-AI has no operational source-writing repair worker, automatic merge, or release publisher. The existing private AI remains read-only. Keep the Rust-related pull requests and work separate from this documentation update. Do not enable paid services, broaden permissions, expose private source or logs, or publish releases to force progress.

Brightdesk Office Suite remains at customer version **0.1.0**. Brightdesk-AI remains private and is not shipped to customers.

## Latest Brightdesk-AI update — 4 November 2026

Brightdesk-AI PR #20 was approved by the owner and squash-merged into `main` as commit `04b89493d380588df7f3f17d80dc60fbb3fe9e8c`. The merged commit has the same Git tree as the tested PR head.

Verified in [Brightdesk-AI Actions run 41757065412](https://github.com/connormolloy12/Brightdesk-AI/actions/runs/41757065412):

- The owner-managed Mac runner (version 2.338.2) used Node.js 24.22.2 and npm 11.19.1.
- The repository's actual `npm test` command passed **67 tests, 0 failures, 0 skipped**.
- Tests cover recursive inventory, Node.js discovery rules, workflow security conditions, rate-limit classification, and the pinned upload action.
- The read-only cross-repository inventory job was skipped because validation used a pull-request event. No new ecosystem audit report was produced by this run.

The merged workflow pins `actions/checkout` v7.0.1, `actions/setup-node` v7.1.0, and `actions/upload-artifact` v7.0.2 to immutable commit SHAs. It restricts private Mac runner execution to owner-authored pull requests, scheduled runs on `main`, and owner-triggered manual runs on `main`; the cross-repository audit is restricted to scheduled or owner-triggered manual runs on `main`.

The README and roadmap have been updated to describe the merged state. No Rust source or Rust PR, other repository, credential, permission expansion, paid service, or customer release was modified. Rust integration remains a separate later step.

**Repository protection limitation:** The `main` branch metadata reports `protected: false`. The connected GitHub integration could not read classic protection details, and the private-repository rulesets API returned a plan restriction. GitHub's [branch-protection documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches) and [rulesets documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets) state that protection controls for private repositories require Pro, Team, or Enterprise. Brightdesk-AI remains private and no paid upgrade will be enabled. Required reviews/status checks are therefore not claimed as GitHub-enforced; owner approval remains manual.

**Next gate:** run the separately restricted read-only repository inventory on `main` through a real scheduled or owner-triggered manual GitHub Actions event and inspect its private artifact. The connector-based static report is recorded in [CONNECTOR_ECOSYSTEM_AUDIT_2026-11-04.md](../reports/CONNECTOR_ECOSYSTEM_AUDIT_2026-11-04.md), but is not a substitute for that workflow run. The expected visibility for Brightdesk-Pages has been corrected to private and covered by a regression test. The five repeated explicit-test omissions remain for review; no application repository source was changed. Product installer, real installation/runtime, and accessibility gates remain separate and incomplete. Product installer, real installation/runtime, and accessibility gates remain separate and incomplete.


## Rust native engine and Suite AI interoperability — 4 November 2026

Historical validation on an owner-managed Mac runner is not accepted as current release evidence and must not be re-used as proof for a later commit. Routine Rust Node-API and 11-repository portfolio validation are configured for GitHub-hosted Ubuntu only. Brightdesk-AI and all eleven portfolio targets use the approved Node.js 24.22.2 and Rust 1.99.1 pins. If a pinned source revision declares a conflicting toolchain, validation must stop for owner review rather than silently using an unapproved version. This validates the Linux native build and test suite only when exact-head jobs actually execute. macOS packaging, installation and removal still require separate platform-specific release evidence; no macOS pass is inferred from Ubuntu CI. Current exact-head jobs must be executed and reviewed before any merge or release.

The Rust branch is now based on `main`, which already contains the merged PR #20 test-inventory and workflow-hardening work. [PR #17](https://github.com/connormolloy12/Brightdesk-AI/pull/17) remains open and unmerged for owner review.

The Suite-side Qwen adapter is proposed in [Brightdesk Suite PR #41](https://github.com/connormolloy12/Brightdesk-suite/pull/41). It implements the shared chat-model provider contract but does not create a live cross-repository session. Qwen remains separate from the embedding provider interface; Rust only processes vectors returned by an embedding model.

No external provider, paid service, automatic repair, merge, release, or customer-app dependency is introduced. The Office Suite customer applications continue to work independently of Brightdesk-AI.

## Brightdesk 29-repository monitoring scope — 30 November 2026

The live owner inventory contains **29 repositories: 13 public and 16 private**. Brightdesk-AI monitors all 28 linked Brightdesk repositories regardless of visibility and includes itself as the 29th inventory entry. The ten customer applications remain exactly Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. Brightdesk-AI is not a customer product.

Brightdesk-Resource-Delivery is the newly added private shared-infrastructure repository for secure resource downloading and installation. It is included in the auditor's expected inventory, not in the ten-product list or the 11-project Rust application matrix. The portfolio contains 14 shared-infrastructure repositories, two supporting repositories, the Suite, ten applications, Brightdesk-AI and the separate Archives repository.

Brightdesk-Archives remains the dedicated private backup/recovery centre. The 29-repository portfolio consists of 28 non-Archive repositories plus Brightdesk-Archives. The auditor checks current branch/tag refs for all 28 non-Archive repositories and never includes Archives in its own mirror. Ref parity remains separate from independent Git-object, bundle, checksum, recovery-asset read-back and restore proof.

**Archive scope update — 1 December 2026:** the earlier manifest gap is resolved. Archives PR #36 and Pages PRs #133, #135 and #137 have merged. The live `ARCHIVE-MANIFEST.json` now lists all 29 repositories, including Brightdesk-Resource-Delivery; the `VERSION-REGISTER.json` contains exactly the 28 working repositories and excludes Archives. Every manifest backup entry remains `not_started`, all baseline SHAs and verified-backup timestamps are null, and all Version History arrays are empty. The separate live GitHub App access blocker still prevents the first baseline: the latest Pages diagnostic read 14 of 15 private sources, could not issue Resource Delivery's read token or the Archives write token because their installation lookups returned “Not Found”, and could not issue the Release-Tools write token because the installation lacks the requested permission. The owner must resolve the App installation and Contents permissions in GitHub, then pass the full access diagnostic before enabling the mirror. Brightdesk-AI must not edit Archive files or refs, access backup secrets, change App settings, activate backup jobs or perform restores.

The primary 28-source backup controller remains in Brightdesk-Pages, with Archive Version Register and owner-only Safe/restore-preparation controls merged. The controller is not yet operationally verified: the per-repository App diagnostic still has the 14-of-15 private-source and two destination-write blockers recorded below. The full mirror and Version History activation must remain gated. No live baseline, complete 28-source backup, verified Archive self-recovery bundle or fresh restore is claimed. Commit references are pointers, not Git-object backups.

The root README and SECURITY.md remain mandatory maintained documents. The documentation-freshness workflow requires both to change with implementation/configuration changes. A passing inclusion check is not proof of factual accuracy; owner review remains required. Brightdesk-AI may draft both documents but must not approve or merge its own changes.

**Acceptance gates:** unit tests must verify exact 29-repository membership, actual visibility, the ten-application boundary, Resource-Delivery classification, Archive separation, 29-entry manifest handling, 28-repository live ref parity, malformed/stale manifest handling and fail-closed behavior. The exact PR head must pass the Node.js suite, audit tests and documentation-freshness workflow. The Archive integration is complete only when the manifest, live ref parity and independent object-integrity/read-back/restore checks have all been verified.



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


## Live open pull-request register — 1 December 2026

GitHub currently reports **13 open pull requests**, all still drafts. This is a live status snapshot, not approval to merge. A mergeable result is only GitHub's conflict assessment; it is not review approval or passing CI.

| PR | Current purpose | GitHub mergeability | Current disposition |
|---:|---|---|---|
| #39 | 29-repository auditor and documentation/security controls | Mergeable | Keep draft; exact-head checks include two access-blocked workflows and a toolchain-pin discrepancy |
| #37 | Portfolio-aligned contributor instructions | Conflicts | Keep draft; reconcile against current main before review |
| #36 | Short-lived read-only ecosystem audit token | Conflicts; stacked on PR #28 | Keep draft; old 26/27-repository scope must be reconciled with the 28 linked repositories |
| #35 | Live Qwen embedding ranking through Rust | Mergeable | Keep draft; its recorded live-inference evidence is not current-head proof |
| #33 | Complete portfolio inventory audit | Mergeable | Keep draft; old 27-repository and visibility statements are superseded |
| #31 | Centralise private AI validation | Mergeable | Keep draft; no current-head verification was established in this refresh |
| #28 | Cross-repository development proposal worker | Mergeable | Keep draft; old 27/28-repository scope and runner assumptions require reconciliation |
| #27 | Portfolio language inventory | Mergeable | Keep draft; old 27-repository inventory is superseded |
| #26 | Mirror approved design contract | Conflicts | Keep draft; reconcile against current main |
| #25 | Approved product design contract | Conflicts | Keep draft; reconcile owner-name and current portfolio references |
| #24 | Ten-app Rust integration validation | Conflicts | Keep draft; old self-hosted runner and version assumptions are not approved for routine CI |
| #16 | Isolated Rust foundation | Conflicts | Keep as reference; do not merge the incompatible package layout |
| #15 | Shared Rust integration documentation | Conflicts | Keep draft; reconcile docs with current main and exact toolchain policy |

No current exact-head CI pass is claimed for PRs #15, #16, #24–#28, #31, #33, #35–#37 by this review. Their own branch-specific checks and dependencies must be inspected before any future promotion. Do not close, merge, retarget or rewrite their branches merely to make the register look tidy.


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


## CI authentication remediation — 1 December 2026

The 1 December exact-head checks confirmed that the cross-repository credential was present but GitHub rejected it with HTTP 401 for the other repositories. The available evidence does not distinguish an expired, revoked, malformed, or otherwise invalid credential. The old workflow design depended on a fixed `BRIGHTDESK_ECOSYSTEM_READ` Actions secret, which is unsuitable if its value is a time-limited GitHub App installation token.

**Workflow remediation committed to PR #39:** both `.github/workflows/brightdesk-audit.yml` and `.github/workflows/portfolio-rust-validation.yml` now use the official, commit-pinned `actions/create-github-app-token` action to mint a fresh installation token at runtime. The requested token permission is **Contents: read** only. The portfolio workflow creates a token within each matrix job; the audit creates one within its inventory job. The token action revokes each token when its job completes. The workflows retain GitHub-hosted runners and the existing owner-only execution guards. The workflow-scoped `GITHUB_TOKEN` remains dedicated to Brightdesk-AI itself.

**One-time owner setup remains required:** configure Actions secrets `BRIGHTDESK_GITHUB_APP_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY` in Brightdesk-AI, then confirm the existing App installation covers all 28 repositories other than Brightdesk-AI (27 other working repositories plus Brightdesk-Archives) with Contents read permission only. Do not paste the private key or generated token into chat. The old `BRIGHTDESK_ECOSYSTEM_READ` secret is no longer consumed by these two workflows and should only be retired after the new setup has passed.

This is a credential-lifecycle repair, not an access-control bypass. The App installation still determines which repositories can be read. A missing installation or excluded repository must continue to fail visibly; no workflow may silently treat an inaccessible repository as verified. The next verification must be run after the owner adds the two secrets and confirms the App installation scope. The current PR head checks cannot prove that owner-only setup is complete.


The runtime token request also carries an explicit repository allowlist: 28 named non-AI repositories for the full audit, and only the 11 exact validation targets for each portfolio matrix job. The App installation must include those named repositories; this is not a request for organisation-wide access.


The token generator is pinned to the reviewed Node.js 24 release of the official action. Its configuration uses the GitHub App Client ID, not the installation ID, plus the matching PEM private key. Actions secrets are named `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`.


## Latest authentication verification — 1 December 2026

This update supersedes earlier remediation notes that still described the old static-token HTTP 401 diagnosis or named `BRIGHTDESK_GITHUB_APP_ID`. The current PR #39 head at the time of this check was `8d99b8d5223ed31d34b026b83049839f426a481d`.

- Documentation/security freshness [run 46651098885](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098885): passed.
- Rust Node-API [run 46651098891](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098891): passed.
- Ecosystem audit [run 46651098982](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098982): unit tests passed, but GitHub App token creation failed before repository inspection.
- Portfolio Rust matrix [run 46651098889](https://github.com/conz20/Brightdesk-AI/actions/runs/46651098889): all 11 jobs failed at GitHub App token creation; all repository checks and downstream product/Suite tests were skipped.

The downloaded logs for both failed workflows show: `The 'client-id' (or deprecated 'app-id') input must be set to a non-empty string.` The workflows consume `secrets.BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `secrets.BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`. The Client ID was empty or unavailable in the workflow context, so the action stopped before validating the private key or minting an installation token. Do not classify this as a repository HTTP 401 or an expired `BRIGHTDESK_ECOSYSTEM_READ` token.

`BRIGHTDESK_ECOSYSTEM_READ` is the runtime environment variable populated from the generated token output; it is not the stored Actions secret to rotate. The required owner-managed secret names are `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`. The linked GitHub connection cannot inspect secret values or updated-at metadata. The Client ID failure is verified from logs; the private-key value/freshness and installation scope remain unverified. The owner must confirm both secrets and the existing App installation's explicit repository allowlist with Contents: read only, then rerun the audit and portfolio checks. No credential was read or changed during this review.


## Approved toolchain alignment — 2 December 2026

PR #39 now aligns the portfolio matrix, Brightdesk-AI `package.json`, `rust-toolchain.toml`, ecosystem-audit workflow and Rust Node-API workflow with the approved baseline: Node.js **24.22.2** and Rust **1.99.1**. The earlier mixed-version matrix (Node.js 24.22.3 / Rust 1.100.1 for Planner, To Do, Workspace and Suite) is superseded. Fresh exact-head checks on the final corrected commit must pass before the new pins are treated as validated. A repository revision requiring a different version is a blocker for owner review, not permission to upgrade the CI pin.

## Independent GitHub monitoring hardening — 2 December 2026

The target operating model is an independent GitHub-hosted service, not a ChatGPT task or a process on the owner's devices.

- The full read-only portfolio audit is scheduled daily at 08:00 using the IANA timezone `Australia/Sydney`.
- A watchdog runs at 09:17, 10:17 and 11:17, and after main-branch audit completion. It checks Sydney-local run history, waits for recent work, treats runs older than 90 minutes as stale, and allows no more than two recovery dispatches per Sydney day.
- Project #4 card and Status reconciliation is scheduled every six hours at 02:15, 08:15, 14:15 and 20:15 Sydney time. It requires complete 29-repository issue/PR inventory, exact board identity and exact five Status-option checks, preserves active manual selections, and caps each run at 50 GraphQL mutations so large backlogs are processed over successive cycles.
- The Project #4 workflow requests a short-lived token with Contents: read, Issues: read, Pull requests: read and Projects: write. It stops before any board write if the existing GitHub App installation does not grant those permissions. Owner approval of App permission changes remains separate.
- The current PR branch pins Brightdesk-AI to Node.js 26.14.0 and Rust 1.100.1, matching its current package/toolchain files and added monitoring workflows. Keep all eleven product/Suite source revisions on their own exact, reviewed pins; do not silently override another repository's toolchain during portfolio validation.
- All monitoring workflows use GitHub-hosted Ubuntu runners. No personal computer, MacBook or self-hosted runner is required. Schedules become active only after owner-reviewed changes reach the default branch. GitHub can delay or drop scheduled runs; bounded watchdog recovery improves resilience but cannot guarantee uninterrupted platform availability.

### Archive controller dependency — verified 2 December 2026

Brightdesk-AI monitors Archives but does not activate or operate the backup controller. The existing Pages Controller defines a full mirror every six hours (`17 */6 * * *` UTC), a separately gated five-minute change check, an hourly Archive watchdog, and a daily private self-recovery workflow. These are GitHub-hosted workflows, but their jobs are gated by owner-controlled Actions variables; the Archive manifest records full mirroring as merged but not configured/activated and self-recovery as implemented but not configured/activated.

The latest recorded Pages App diagnostic could read 14 of 15 private working repositories. Brightdesk-Resource-Delivery and Brightdesk-Archives were not available through the App installation, and Brightdesk-Release-Tools did not grant the required Contents: write permission. The current Archive manifest still has all 28 working-repository entries at `not_started`, with no verified backup timestamps; no full mirror or fresh restore is verified. The Pages backup watchdog and self-recovery remain separately gated.

Required owner-controlled work: correct the existing GitHub App installation's selected-repository access and narrow Contents permissions, approve the updated installation access in GitHub, configure the existing activation variables, run the source/destination diagnostic, then verify the first complete mirror, Git/LFS integrity, ref parity, checksums/read-back and a fresh restore. Brightdesk-AI must continue to report these as blockers and must not change App permissions, secrets, activation variables, or Archives contents itself.
