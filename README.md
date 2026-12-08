# Brightdesk AI

> **Last reviewed: Tuesday, 8 December 2026.** This README reflects the latest recorded Brightdesk-AI audit, hosted-runner and security-boundary work, alongside the AutoCraft-informed architecture proposal.

Brightdesk AI is Brightdesk's **private engineering and development control plane**. It provides read-only portfolio inspection, bounded code analysis, optional model collaboration, Rust-based code intelligence, and structured development proposals.

It is an internal engineering tool. It is **not a customer product**, is not bundled with Brightdesk applications, and is never required for a customer application to install, launch, update, or operate.

<p align="center">
  <img src="docs/brightdesk-portfolio-architecture.svg" alt="Current Brightdesk portfolio architecture dated 2 December 2026: one desktop Suite, ten customer applications, fourteen shared engineering repositories, two supporting repositories, one internal Brightdesk-AI repository, and one separate recovery repository" width="100%">
</p>

> [!IMPORTANT]
> Brightdesk AI must remain separate from customer software. It does not provide customer accounts, customer-facing AI services, cloud synchronisation, telemetry, advertising, or a runtime dependency for the Suite.

## 8 December 2026 — auditor scope, permissions and validation

The Brightdesk-AI read-only auditor covers the full **29-repository portfolio**. The current audit uses one short-lived GitHub App installation token with **Contents: read only** for all 29 approved repositories, including Brightdesk-AI, Brightdesk-Archives and Brightdesk-Resource-Delivery. It does **not** request Pull requests, Issues, Checks, Actions, Commit statuses or any write permission.

The AI audit inspects repository metadata, default-branch commit and tree evidence, root contents, package manifests, test-file coverage, language/toolchain evidence, bounded governance evidence and the exact root `README.md` blob. README evidence records only the Git blob SHA, UTF-8 byte length, line count, first H1 and heading count. It does not copy the README body into the report. The full detailed report stays on the temporary GitHub-hosted runner; only allowlisted aggregate status counts and safe failure categories are printed. Failed candidate Git-blob reads also contribute a names-free aggregate signature containing only the fixed `git-blob` stage, HTTP status, rate-limit classification, remaining-request count and `Retry-After` presence. Blob paths, blob SHAs, response bodies, reset timestamps, retry values and file contents are never included in that signature.

**Pull-request and issue inventory belongs to the existing Project #4 daily monitor, not this AI audit.** That separate monitor reads every open issue and pull request, checks exact head/base commit SHAs and required status evidence, and performs its separately approved Project #4 process. The AI audit does not repeat those API calls, does not receive the Project #4 write token, and does not read or write the board.

Brightdesk-Archives is inspected as a recovery destination: the audit reads its metadata, root listing, manifest, backup-status document and relevant refs, then compares source refs for the other **28 repositories**. It does not recursively scan archive contents, read backup credentials, create backups, write refs or restore anything. Missing backup verification or incomplete ref parity remains an explicit Archive gap; it is never reported as a completed backup.

The follow-on AI audit is designed to run on GitHub-hosted Ubuntu **after the existing Project #4 daily monitor completes**. It reuses that monitor's existing schedule and adds no second daily cron. The follow-on workflow is in the draft Brightdesk-Assets PR #58 and is not yet active on the default branch.

The earlier exact-source public validation [Brightdesk-Assets run #47968200922](https://github.com/conz20/Brightdesk-Assets/actions/runs/47968200922) checked out executable source revision `b413056a51abbdf5c9b4bec0763df960ceb9ab3e`. It passed Rust formatting, Clippy with warnings denied, locked Rust workspace tests, Linux Node-API native build, all 14 isolated Node test-file buckets and **274/274 native-required Node tests**. Separate checkouts in that run passed **49/49 Project #4 tests** and **213/213 monitor-source tests**; those counts are not part of the Brightdesk-AI 274 tests. That run did not perform the live 29-repository audit or access Project #4.

Optional Qwen smoke tests remain manual-only and cost-gated. The AI workflow does not activate paid model runners by default.

## Brightdesk portfolio

The approved GitHub portfolio contains **29 repositories**: 28 working repositories excluding Brightdesk-Archives, plus the dedicated recovery repository. The current visibility split is **13 public and 16 private**. A dated owner inventory on 1 December 2026 recorded **373 open pull requests** across the 29 repositories. **Exactly 10 customer applications** are in scope: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

| Area | Repositories | Purpose |
| --- | ---: | --- |
| Desktop Suite | 1 | Brightdesk-suite, the shared desktop application |
| Customer applications | **10** | Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, Workspace |
| Internal engineering | 1 | Brightdesk-AI |
| Shared engineering | 14 | Design-System, Fonts, Localization, Engine, Common-Libs, Common-Actions, Developer-Tools, Extensions, Wiki, Release-Tools, Resource-Delivery, Services, Printing, Voice |
| Supporting repositories | 2 | Type-Preview and Assets |
| Recovery infrastructure | 1 | Brightdesk-Archives |

The product boundary is fixed:

- The Suite is the shared desktop application, not an eleventh product.
- Brightdesk-AI is private engineering infrastructure, not a customer product.
- Brightdesk-Wiki is a separate help and documentation website, not an application inside the Suite.
- Brightdesk-Resource-Delivery is private shared infrastructure, not a customer product.
- Brightdesk-Services is experimental, optional, and owner-operated. It must not become a mandatory customer runtime dependency.
- Brightdesk-Type-Preview is local and offline; it must not depend on a hosted preview service.
- Brightdesk-Printing and Brightdesk-Voice are supporting repositories, not separate customer products.
- Brightdesk-Archives is recovery infrastructure and is excluded from the 28-repository working-source register.

## Current AI audit coverage — 8 December 2026

The Brightdesk-AI auditor reads all **29 approved repositories** with a temporary **Contents: read-only** GitHub App token. It reports metadata, pinned source/tree, manifests, discovered test files, toolchain/language and bounded governance evidence, plus structural evidence for each root README. Its report is kept private on the ephemeral GitHub-hosted runner; only aggregate, names-free status counts and safe failure categories may appear in public run logs.

The AI auditor does not retrieve open or closed issues or pull requests. The existing Project #4 daily monitor owns that work: it discovers every open issue and every open pull request, records exact head/base commit SHAs, checks the applicable aggregate status evidence, and separately manages its approved Project #4 process. The monitor has its own read-only repository token and a separate owner-controlled board credential. Neither credential is passed to the AI audit job, and the AI audit cannot write to Project #4.

The AI token does not request Pull requests, Issues, Checks, Actions or Commit statuses permission. Workflow runs, check-runs and legacy commit-status contexts are therefore **not collected by the AI auditor**. A repository/PR SHA is not evidence that CI passed.

Archives is included as the **recovery destination**, not as a working source that backs itself up. The auditor reads its manifest, backup-status document and live refs, and compares source refs for the other 28 repositories. Backup/object integrity, recovery-bundle availability and a fresh restore are separate gates and remain unverified until independently evidenced. No backup, ref write or restore is performed by the AI audit.

Brightdesk-Resource-Delivery is included in the 29-repository read-only inventory as private shared infrastructure, not as a customer product.

## Brightdesk-AI development history

This is the dated record of how Brightdesk-AI was built and changed. It is arranged from the latest update at the top to the earliest recoverable record at the bottom. Each entry describes what was known or verified at that date; older repository counts, test results, and limitations are historical snapshots and must not be mistaken for today's status.

**History date basis:** Australia/Sydney dates. The earliest README version currently recoverable from the repository's Git history is present in the **3 November 2026** commit [`64b98c2`](https://github.com/conz20/Brightdesk-AI/commit/64b98c2056c5d982e13c998224f43d3235bdf906). This is the earliest surviving README snapshot found, not a claim that no earlier private draft ever existed.

### 7 December 2026 — Project #4 live monitor, token preflight and write safety

Brightdesk-AI PR [#51](https://github.com/conz20/Brightdesk-AI/pull/51) merged to `main` on 6 December at 19:34 UTC (merge commit [`e5d51ce`](https://github.com/conz20/Brightdesk-AI/commit/e5d51cebc641046c9b01b760583a125dd0deb060)). It emits the existing redacted aggregate monitor summary to normal Actions job logs when `PROJECT4_SAFE_PUBLIC_LOGS=true`.

Brightdesk-AI PR [#52](https://github.com/conz20/Brightdesk-AI/pull/52) merged to `main` on 6 December at 20:15 UTC (merge commit [`fbee0b9`](https://github.com/conz20/Brightdesk-AI/commit/fbee0b9759e33dacc81fe5eba6a1798da0be4b3f)). Before any write-enabled run, the monitor now checks the configured owner's identity and the classic PAT's `X-OAuth-Scopes` through a read-only `GET /user`. It reports only safe yes/no capabilities. A write-enabled run is blocked before board access or mutation unless the credential is a classic PAT for the configured owner with both `project` and `repo` scopes. The token itself, raw scope header and account identity are never printed.

The Assets public GitHub-hosted runner validated exact PR #52 head [`d05f752`](https://github.com/conz20/Brightdesk-AI/commit/d05f7520aa8ff51c4fce6c28e681970c7bcfeddc) in [run 47696322400](https://github.com/conz20/Brightdesk-Assets/actions/runs/47696322400): **25 focused Project #4 monitor tests passed**, **189 full Brightdesk-AI Node tests passed**, README freshness passed, and the wider workflow completed with **41 successful steps, 4 skipped, 0 failed**. This feature-branch validation did not receive the Project-board token and did not read or change Project #4.

Brightdesk-Assets PR [#39](https://github.com/conz20/Brightdesk-Assets/pull/39) merged to `main` on 6 December at 19:33 UTC (merge commit [`bcee235`](https://github.com/conz20/Brightdesk-Assets/commit/bcee235a745e846851cc55a068af1816b79170d5)). The current daily Project #4 schedule is **08:07 Australia/Sydney** on protected `main`, with a maximum of 50 board mutations per run. Scheduled writes are enabled only after the classic PAT owner and `project`-scope preflight. The first occurrence under this current daily schedule is due at **08:07 on 8 December 2026**; that scheduled execution has not yet been verified.

The latest protected-main owner-triggered dry-run [47696505330](https://github.com/conz20/Brightdesk-Assets/actions/runs/47696505330) confirmed the current secret's capabilities without exposing its value:
- Credential type: **classic PAT**.
- `project` scope: **present**.
- `repo` scope: **missing**.

That run checked **29 repositories**, **429 open issues and pull requests**, and **393 existing Project cards**. It found **209 missing cards**, planned **25 changes** within the 50-mutation cap, deferred **372** items, and identified **261 missing Workstream/Priority values**. It completed **0 mutations** and had **0 failed operations**, as expected for a dry-run.

The earlier protected-main write attempt [47692460110](https://github.com/conz20/Brightdesk-Assets/actions/runs/47692460110) completed **0 mutations** and recorded **25 rejected card-add operations**. The now-confirmed missing `repo` scope is a likely explanation for private-repository card-add failures; the earlier run did not expose its raw API response, so its exact underlying error remains unverified. The scope preflight is now on `main` and blocks another write attempt with this token before any board mutation.

GitHub's [Projects API guide](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects) documents the `project` scope for queries and mutations. For new work items, this monitor now uses GitHub's `addProjectV2DraftIssue` mutation to create a draft card with the source issue/PR title and direct link, instead of linking the private repository item through `addProjectV2ItemById`. The separate GitHub App token continues to read repository work items and exact-head checks with read-only permissions. This avoids the broader classic PAT `repo` scope. User-owned Projects still require a classic PAT; GitHub App tokens and fine-grained PATs cannot access this user-owned board. The draft cards are references to the source work, not GitHub-linked issue/PR cards. The board query also checks every item's type and fails closed if GitHub reports `REDACTED` or withholds source details, preventing the fallback from creating duplicates when a private card cannot be identified. **No permission expansion has been made.**
### 3 December 2026 — AutoCraft-informed engineering intelligence proposal

A read-only assessment of [storytold/AutoCraft](https://github.com/storytold/autocraft) was completed against its inspected `main` commit `2260dd1059190ad4b95806204b4bcc0f0c6fec22` and the Brightdesk-AI architecture on `main` commit `cceb593a7f76cfeb3d90498688867c2a0d2131ad`. The decision is to develop selected concepts independently inside Brightdesk-AI: a read-only work-item index, explainable classification and priority, duplicate candidates, explicit resumable states, and evidence-backed reporting.

The architecture and rollout proposal is in [AutoCraft-informed engineering intelligence](docs/design/AUTOCRAFT_INSPIRED_ENGINEERING_INTELLIGENCE.md). This is **design documentation only**, not an implemented feature. No AutoCraft source, dependencies, brand assets, hosted services, credentials, GitHub permissions, customer application code, or Project #4 operations were added or changed. The first implementation phase must remain read-only; future writes require separate task-specific owner approval and a central audit gate.

### 7 December 2026 — Project #4 automatic lifecycle and daily discovery

The Project #4 lifecycle extension is being developed in [Brightdesk-AI PR #57](https://github.com/conz20/Brightdesk-AI/pull/57). It builds on the existing daily monitor rather than creating another schedule or another board. Every scheduled run checks the full 29-repository Brightdesk inventory, even when no repository has changed since the previous run. It discovers open issues and pull requests, reads closed history so existing cards can be completed, fully inventories repository branches, and compares unlinked branches with their default branches. Only new open work and genuine unlinked branches with changed files are added; stable source markers prevent duplicate cards. Closed historical items are used only to update existing cards, not to create new historical cards.

All five Status values are calculated automatically from repository evidence:

- **Backlog:** an open issue has no recorded acceptance criteria and no evidence that work has started.
- **Ready:** an issue contains a non-empty Acceptance Criteria or Definition of Done section and has no active development evidence.
- **In progress:** an issue is assigned, has a matching active branch, or is linked to active development; draft pull requests, incomplete checks, and unlinked branches with real changes also stay here.
- **In review:** a non-draft pull request has a real diff and every check on its exact current head succeeds. A linked issue follows the pull request's status.
- **Done:** an issue is closed with GitHub's completed reason. A merged pull request does not automatically move either its PR card or its linked issue to Done; the owner must verify acceptance and release evidence before completing the work item. Reopened work is recalculated from current evidence.

The monitor updates existing cards as well as adding new ones. It does not rely on the owner manually moving cards between columns. The existing 50-mutation limit remains in place; any excess work is safely deferred to a later daily run. Blank Workstream values are filled from the approved repository map. Priority values and repository contents are not changed by this lifecycle update.

### 7 December 2026 — prefer active pull requests when matching branch cards

The closed-history query extension exposed an edge case in the branch-to-pull-request card matcher: a historical closed pull request could be encountered after an active pull request from the same branch and replace it in the lookup map. The monitor could then treat the active pull request as a missing card even though its existing branch draft card was already tracking that work.

The matcher now explicitly prefers an open pull request over any closed pull request for the same repository and branch. When more than one pull request closes the same issue, the linked issue follows an active open pull request before considering a historical merged pull request. Existing historical records remain available for completion tracking, and the monitor still uses stable source markers to avoid creating duplicate cards.

Regression tests cover an active and historical closed pull request sharing a branch, as well as linked issues with both merged historical work and newer active work. This change is being independently validated on a GitHub-hosted runner and does not itself write to Project #4.

### 7 December 2026 — bounded Project #4 history queries and diagnostics

After the automatic lifecycle was merged, the first protected-main reconciliation failed closed during repository issue/PR inventory. It stopped before any Project #4 board mutation; the previously verified 503-card board remained unchanged. The cause was an extra closing brace in the closed-issue GraphQL query.

The follow-up fix separates open and closed issue/PR inventory into four paginated GraphQL connections. Open issues retain their description and assignee evidence; closed issues return only the fields needed to determine completion. Open pull requests retain exact-head check rollups, while closed pull requests return only merge, branch and linked-issue information. Linked-issue lookups are bounded to the first 20 referenced issues per pull request. The monitor continues to read closed source history only to update existing cards; it never creates cards for historical closed work.

The focused regression tests now verify that all four query definitions have balanced GraphQL braces and parentheses, that closed pull-request history does not request expensive check-rollup data, and that safe error categories distinguish issue and pull-request inventory failures without exposing private repository names or raw API diagnostics. The corrected revision is being revalidated on the GitHub-hosted runner before another protected-main reconciliation.

### 3 December 2026 — Project #4 monitor safeguards and current verification

Brightdesk-AI PR #45 adds a private, read-only-source / owner-board reconciliation engine for the existing personal Brightdesk Portfolio Project #4. The monitor discovers the installed Brightdesk repository set, checks that every repository's open issue and pull-request inventory is readable, verifies the exact Project #4 identity and its five approved Status options, and refuses to reconcile if any source inventory is incomplete.

The monitor separates the short-lived repository-read token from the owner-created Project token and limits each run to 50 planned board mutations. Its Actions run summary publishes aggregate counts and safe operator-facing error categories only. When `PROJECT4_SAFE_PUBLIC_LOGS=true`, the same redacted summary is also printed to the normal workflow job log. Card names, issue/PR numbers, board contents, credentials, raw API responses and detailed diagnostics remain excluded from public logs. It can add draft Project cards for open issues, pull requests and verified unlinked branches with a real diff ahead of the repository default branch. It fills only blank Workstream values using the approved 29-repository mapping. Existing manual Workstream, Priority and Status values—including **Ready**—are preserved. An open issue without a Status starts in Backlog; a pull request needs a real diff and passing checks on its exact current head before it can enter In review. The monitor requires the aggregate rollup to be `SUCCESS` and every reported check-run and legacy status-context count to be `SUCCESS`; skipped, neutral, queued, pending, cancelled, failed, missing, or inconsistent check evidence is not a pass. Closed issues and merged pull requests are never automatically marked Done; the owner must verify acceptance and release evidence.

The older monitor revision `6215423f591bf6493c8be938d172727204faf32d` passed its focused 14-test suite in [Assets runner run 46920113380](https://github.com/conz20/Brightdesk-Assets/actions/runs/46920113380). That evidence does not certify the current PR #45 head: the monitor has since been tightened to inspect per-state aggregate counts and reject skipped or neutral contexts. At the time of the 3 December snapshot, the latest monitor revision still required exact-head public-runner validation; the subsequent 7 December PR #51 validation evidence is recorded above. The public runner performs the private README freshness check and full Brightdesk-AI Node suite using the repository-pinned Node.js 24.22.2 runtime. Native Rust/Node-API workflows are path-filtered and run only when native engine files change. No live Project #4 connection or board read/write is claimed.

No Project #4 read/write reconciliation, status mutation, scheduled run, Safe designation, backup or restore is claimed from this branch validation. Keep the Project monitor protected-main-only, run the first live dry-run using merged main code, inspect its report, and require explicit owner approval before any board write or daily-write activation.

### 2 December 2026 — current position and latest recorded checks

The Brightdesk Private Agent Reader installation was configured for the 29 approved repositories. The owner-managed Actions secrets `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY` were configured, and short-lived installation-token creation succeeded in the ecosystem-audit and portfolio workflows. The workflows request **Contents: read** and **Pull requests: read** with explicit repository allowlists; both are read-only. The App's Issues permission was reduced to **Read-only**; no broader permission was added. The old stored `BRIGHTDESK_ECOSYSTEM_READ` secret was not used by the current token workflows.

The latest PR #39 check cycle reviewed here was tied to branch commit [`746b600`](https://github.com/conz20/Brightdesk-AI/commit/746b6001ce041a2f574482e2fd16906451a01088), not to `main`. On that exact revision:
- Documentation and security freshness passed in [run 46672569267](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569267).
- Rust Node-API validation passed in [run 46672569244](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569244).
- Brightdesk-AI unit tests passed: **209 passed, 0 failed**, in [run 46672569223](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569223).
- Seven portfolio Rust targets had completed successfully and four remained queued in [run 46672569168](https://github.com/conz20/Brightdesk-AI/actions/runs/46672569168).
- The read-only repository inventory was still running at the last recorded check. The earlier completed audit had stopped after partial inspection because of GitHub API rate-limit/abuse protection. Unchecked repositories were not counted as passes.

The seven completed portfolio targets were Pages, Sheets, Decks, Notes, Database, Forms, and Lists. Planner, To Do, Workspace, and Suite were still queued at the last check. Earlier source preflight evidence had also identified Node.js/Rust pin mismatches in those four source revisions; those declarations require reviewed changes in their own repositories, not silent overrides.

The latest README and SVG refresh on `main` was committed as README commit [`6489cf8`](https://github.com/conz20/Brightdesk-AI/commit/6489cf8df801ba8efdb7528bede603ed9513e8ef) and architecture SVG commit [`f48e700`](https://github.com/conz20/Brightdesk-AI/commit/f48e700ffc631ff6a80657df72ce67b2093ff908). This history restoration updates the README only; it does not change the SVG.

### 1 December 2026 — 29-repository inventory and Project #4 board snapshot

The owner inventory recorded **29 repositories: 13 public and 16 private**, comprising 28 working repositories plus Brightdesk-Archives. It also recorded **373 open pull requests** across the portfolio at approximately 14:20 Australia/Sydney time. These are dated inventory figures, not live counts.

The supplied Brightdesk Portfolio Project #4 export contained **388 items**: 365 Backlog, 3 In progress, 1 In review, 19 Done, and 0 Ready. Four status changes were verified in that board update: Assets PR #27, Lists PR #31, and Notes PR #47 moved to In progress; Suite PR #162 moved to In review.

The Project #4 monitor work was being developed on Brightdesk-AI PR #39. Its proposed role was to inspect the approved repository set and refuse reconciliation when source inventory was incomplete. The dated board export is not proof that the monitor itself performed those four changes. PR #39 remained draft and unmerged, and the overlapping PR #40 required consolidation and owner review. No automated Project #4 writes or scheduled reconciliation were approved.

### 29 November 2026 — portfolio-wide proposal worker and expanded audit review

The recorded portfolio snapshot was **28 repositories**: 27 working repositories plus Brightdesk-Archives, with **13 public and 15 private**. This was the snapshot immediately before the 29-repository inventory recorded on 1 December.

The cross-repository development proposal worker was expanded from the earlier eleven-repository product scope to the reviewed **28-repository** portfolio. It was designed to inspect repositories even when they did not contain a Node.js package manifest, while preserving bounded source selection and returning proposals for review rather than writing to source repositories.

The portfolio review also restored and checked language and Adobe-related policy coverage, security and backup evidence, and repository-specific review boundaries. One recorded review checked **25 developer-tool profiles**: 14 matched the expected profile and 11 were left for manual review. The Developer-Tools fingerprint was refreshed. These profile results were review evidence, not automatic approval of every tool.

PR #39 remained a draft. Its verification was incomplete: four workflow groups failed before their steps could run, so those groups supplied no passing evidence. The README and security policy were updated on the branch, but the work was not treated as merged or operational. Related work also included a Rust integration foundation that documented the intended shared architecture and qualification gates without claiming that every application had adopted or passed the native engine.

### 28 November 2026 — security policy and owner-review routing

The repository added a dedicated [security policy](SECURITY.md) explaining private vulnerability reporting, safe evidence handling, the local-first privacy boundary, and the rule that repository access is not granted by filing an issue or pull request. A [CODEOWNERS](CODEOWNERS) file was also added to request owner review. CODEOWNERS requests review; it does not itself enforce approval without an applicable branch-protection rule.

The security-policy and owner-routing changes are recorded in commits [`eee7b7a`](https://github.com/conz20/Brightdesk-AI/commit/eee7b7af505dd5560e159c90454e7e0e7717129b) and [`328a0c4`](https://github.com/conz20/Brightdesk-AI/commit/328a0c410eb72e847b0aaa68a548dae824c0a469).

### 14–27 November 2026 — continued implementation, with evidence kept revision-specific

Work continued on the portfolio auditor, Rust validation, collaboration safeguards, and bounded cross-repository development. The available dated README snapshots do not provide a reliable daily narrative for every change in this interval, so individual implementation commits and pull requests remain the source of detail. Unverified, queued, cancelled, or failed workflow groups were not to be described as successful.

### 13 November 2026 — one shared engineering assistant across Brightdesk

The intended scope was clarified: Brightdesk-AI is the shared private engineering assistant for every Brightdesk repository, not a separate AI instance for each product. The ten customer applications, shared Suite, and supporting repositories remain separate from the AI control plane. The fixed ten-product boundary and preservation of Rust and other project languages remained in force.

### 10 November 2026 — integrity checks for cross-repository proposals

The cross-repository proposal work added checks around the Git tree and Contents API blob SHA so a source file could not be silently substituted between inventory and review. Missing, malformed, or mismatched blob hashes were to fail validation; only a matching blob was accepted. The development proposal worker remained bounded and read-only: it returned proposed changes for review and did not apply them to customer repositories.

### 7 November 2026 — validation moved into Brightdesk-AI and portfolio scope expanded

The private AI validation workflows were being moved into Brightdesk-AI so the engineering control plane could validate its own main branch without relying on the public Brightdesk-Pages controller for its own tests. The intended boundary remained a network-isolated, read-only test container with Node.js 24.22.2 and no external application credentials.

The portfolio inventory had grown to **21 private repositories** in the 7 November snapshot: the Suite, ten product repositories, Brightdesk-AI, and nine shared infrastructure repositories. This count was later superseded. Brightdesk-Release-Tools was still recorded as planned rather than created in that snapshot. The audit was also being expanded to cover every approved product repository and preserve Rust and the other source languages rather than treating Brightdesk as Node.js-only.

A private mirror of the Suite-owned design contract was added to guide AI builder and reviewer work. It mapped the fixed ten-product lineup and product-specific accent/icon identities. This was design guidance and audit coverage, not a replacement for the Suite's canonical design standard or proof of finished product implementations.

The related work also recorded that nine shared-repository READMEs had been merged but still contained placeholder content. The Pages and Sheets Wordcraft/Gridcraft roadmaps were documentation plans, not completed application implementations. Missing Suite workspace entry points, placeholder Save/Export behavior, duplicated product modules, and full product verification remained open.

### 5 November 2026 — portfolio and visual consistency, plus README freshness checks

The portfolio snapshot recorded at that time showed **12 private Brightdesk repositories**: the shared Suite, ten standalone applications, and Brightdesk-AI. That count is a historical snapshot and is superseded by the 29-repository inventory recorded on 1 December below.

The README recorded a consistency audit across the ten product repositories: shared portfolio-level UI styling, common focus-visible and reduced-motion treatments, original product-specific icons and accents, and links to the central Brightdesk visual standard. It also recorded Terms and Conditions acceptance gates at product entry points and the configured desktop package targets: Windows x64 NSIS EXE, universal macOS DMG/PKG/ZIP, and Linux x64 AppImage/DEB. These were configuration and consistency findings, not proof that every installer had been built, installed, or accepted.

A README freshness guard was introduced so implementation and configuration changes also update the root README. It was configured for pull requests and direct pushes to `main`, using the existing owner-managed macOS ARM64 runner. The checkout action was pinned to a reviewed immutable commit. The documentation check passed after the pin was applied on 5 November. Relevant history includes [the README freshness requirement](https://github.com/conz20/Brightdesk-AI/commit/a1ef4126d71b4d90985f459af61a435789f778c6), [the direct-push check documentation](https://github.com/conz20/Brightdesk-AI/commit/0485db57c9752ea8800bf08922391347a5a71fda), and [the pinned checkout update](https://github.com/conz20/Brightdesk-AI/commit/9a38307eb262e4816352739bbf02ff08e106eaa7).

### 4 November 2026 — auditor expansion, test recovery, Rust engine and model adapters

The expanded auditor work from [PR #20](https://github.com/conz20/Brightdesk-AI/pull/20) was merged in commit [`04b8949`](https://github.com/conz20/Brightdesk-AI/commit/04b89493d380588df7f3f17d80dc60fbb3fe9e8c). It added recursive test-candidate discovery, conservative Node.js 24 test-selection analysis, exact repository-relative paths, clearer reporting of selected and omitted tests, and better handling of ambiguous commands, partial listings, and GitHub primary or secondary API rate limits. The exact tested source tree passed **67 tests, 0 failed, 0 skipped** on the owner-managed Mac runner using Node.js 24.22.2 and npm 11.19.1 in [run 41757065412](https://github.com/connormolloy12/Brightdesk-AI/actions/runs/41757065412).

The Suite test blocker was resolved through the follow-up Suite changes recorded in the earlier verification notes. The complete Suite test command then passed in trusted maintenance run [41631207648](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41631207648). That result completed the recorded Stage 3.3 Suite test gate; it did not prove all installer platforms or release acceptance.

The Rust native engine was integrated through Node-API 8 in [PR #17](https://github.com/conz20/Brightdesk-AI/pull/17). Rust performs bounded source chunking and processes vectors supplied by a separate embedding provider; it does not itself generate semantic embeddings or call chat models. Node.js remains responsible for repository discovery, provider selection, policy, orchestration, and provenance.

Local Qwen chat and semantic embeddings were developed as separate capabilities. The Brightdesk-AI chat adapter was disabled by default and limited to a fixed loopback llama.cpp endpoint, with no remote fallback. Embeddings used a separate provider contract. The matching Suite-side Qwen adapter was proposed in Suite PR #41; its local inference smoke test returned a non-empty response using checksum-verified llama.cpp and Qwen model assets in [run 41762607034](https://github.com/connormolloy12/Brightdesk-suite/actions/runs/41762607034). The two repositories' adapters were contract-compatible but remained separate workflows, not a live cross-repository AI session.

The Gemini collaboration adapter was merged through [PR #21](https://github.com/conz20/Brightdesk-AI/pull/21). Provider code and unit tests did not mean that a provider was enabled or operational: Gemini remained optional and disabled by default, while local Qwen was the implemented local provider under the free-only setup. No paid AI API or customer-facing AI dependency was introduced.

Portfolio Rust validation was also developed to check the shared Suite and ten application repositories. The matrix was a validation mechanism, not proof that all eleven targets had passed.

### 3 November 2026 — original README and read-only auditor baseline

The first recoverable README described Brightdesk-AI as a private engineering and maintenance control plane, separate from customer applications. It established the fixed ten-application scope and the rule that Brightdesk-AI must never be included in customer installers, app packages, update feeds, or telemetry.

The original auditor baseline was read-only. It checked repository metadata, visibility, default branches, root entries, approved product scope, package manifests, declared versions and Node.js requirements, lockfiles, test and preflight scripts, licence and lock-verification scripts, platform build targets, and whether release scripts could publish. It compared discovered test files with declared test commands and kept inaccessible or partial results distinct from successful checks.

At this point the inspection covered **seven existing Suite/application repositories**. Four further product-repository lookups returned HTTP 404 at that time; the auditor was not allowed to create repositories automatically. The first recorded unit-test evidence for the then-current AI revision was **17 passing tests** in the Brightdesk-Pages private validation runs [41607999896](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41607999896) and [41608000023](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608000023).

The first trusted maintenance run [41608485072](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608485072) verified short-lived, read-only private checkout. Linux checks passed for Sheets, Decks, Notes, Database, and Forms, while the Suite test command failed and was tracked in Suite issue #27. No installer, installation, first launch, upgrade, or uninstall was proven by that run.

The first static GitHub Actions security inventory covered **16 workflow files across seven repositories**. It found no `pull_request_target` triggers, confirmed explicit permissions declarations, and found **26 mutable action references across seven Brightdesk-suite workflow files**. It also identified two generated-file workflows whose write permission could be narrowed to their committing jobs. The report was recorded in [`WORKFLOW_SECURITY_INVENTORY_2026-11-03.md`](docs/WORKFLOW_SECURITY_INVENTORY_2026-11-03.md). This was a static review, not a security certification.


---

## What Brightdesk AI does

### Read-only ecosystem auditor

The auditor in `scripts/audit.mjs` and `scripts/audit-core.mjs` inspects the approved 29-repository portfolio.

It can:

- Check repository identity, visibility, default branches, and immutable commit/tree snapshots.
- Inventory manifests, declared scripts, source files, language coverage, and discovered test files.
- Compare discovered test files with declared test commands and report coverage gaps.
- Perform bounded static evidence triage for dependencies, installers, build configuration, runtime entry points, and selected design or policy references.
- Classify non-Node repositories for manual review instead of guessing which commands to run.
- Record inaccessible, partial, incomplete, truncated, and rate-limited results separately.
- Report Archive manifest and ref-coverage evidence without treating declarations as proof of a completed backup.

The earlier 26-repository App-token allow-list was incomplete. The 8 December revision expands it to all **28 repositories other than Brightdesk-AI**, including **Brightdesk-Archives** and **Brightdesk-Resource-Delivery**. Brightdesk-AI continues to use its own workflow-scoped read-only `GITHUB_TOKEN`. The audit must fail its completeness gate for any source that is inaccessible, rate-limited or incompletely read; it must never treat an unavailable source as empty or as zero pull requests.

The pull-request inventory is also read-only. It attempts to discover every open pull request across the 29 repositories using complete Search API pagination (up to GitHub's 1,000-result limit per repository), and samples up to five of the most recently updated closed pull requests per repository. Each detailed record captures the PR number, title, draft/merged state, URL, head and base branches, and exact head/base commit SHAs. Incomplete search results, rate limits, inaccessible repositories, or failed detail lookups are reported as partial or inaccessible; they are never treated as zero pull requests. Pull-request metadata remains separate from the Archive Git mirror.

**CI evidence boundary:** this Contents and Pull requests read-only audit does not query GitHub Actions runs/jobs/steps/logs, commit check-runs, or legacy commit-status contexts for every pull request. Those require separate read scopes (Actions: read, Checks: read and Commit statuses: read) that are not requested by this workflow. A PR's head/base SHA is not evidence that its checks passed. These fields are reported as `not collected`, never as passed, failed or unknown. Exact-head CI is validated separately through the owner-controlled public Linux validation path when an approved support request exists.

The auditor is **read-only**. It does not execute application test suites, change source repositories, alter permissions or visibility, create branches, merge pull requests, or publish releases. Static inspection is not a security certification or proof that an application works.

### Rust code-intelligence engine

The Rust workspace provides bounded source analysis and embedding-vector processing through a Node-API bridge.

- Rust handles bounded source processing and normalises and ranks vectors supplied by an embedding provider.
- Semantic embeddings are generated by a separate provider; the Rust engine does not generate embeddings or call chat models.
- The JavaScript fallback remains available where the native module is not used.
- Native qualification requires the Rust checks, Node-API build, and native-required JavaScript tests to pass on the revision being assessed.

### Optional model collaboration

The collaboration runtime in `scripts/collaboration-runtime.mjs` coordinates explicitly configured providers.

- Local Qwen chat and embedding adapters use fixed loopback endpoints and are disabled unless explicitly enabled.
- The optional Gemini adapter is disabled by default and restricted in code to public data. It requires its own API key and explicit free-tier confirmation.
- The coordinator blocks metered providers under the zero-spend policy.
- Chat and embedding are separate capabilities with separate provider contracts.

Provider code and passing unit tests do not prove that a model server is running or that a live collaboration session has succeeded. Do not describe an adapter as operational without current runtime evidence.

### Bounded development proposals

The development interface in `scripts/develop.mjs` accepts a structured task and a small, explicit list of repository-relative source paths.

- It accepts between one and five approved paths.
- Individual source files are limited to 12 KB, with a 16 KB total source-context limit.
- Credentials, protected paths, symlinks, generated directories, and paths outside the repository are rejected.
- The result is an untrusted proposal for independent review.

The current development interface **does not write source files, execute commands, create branches or pull requests, merge changes, or publish releases**. A proposal is not an applied repair.

## Security and access boundaries

Security controls are part of the implementation, not optional setup advice.

- Brightdesk-AI remains private and owner-controlled.
- GitHub Actions use read-only repository permissions.
- Cross-repository audit workflows create short-lived GitHub App installation tokens with **Contents: read** and **Pull requests: read** only, plus explicit repository allowlists. No write permission is requested. Tokens are revoked when the job finishes.
- The workflow-scoped `GITHUB_TOKEN` is used only for Brightdesk-AI itself.
- No broad personal access token or generic credential fallback is used.
- Private audit output is written to the private workflow summary, not a public artifact.
- Credentials, private source, customer content, and sensitive logs must not be copied into public issues, pull requests, artifacts, or external services.
- Brightdesk AI must not grant itself permissions, approve its own changes, merge its own pull requests, or publish a customer release.

The GitHub App credentials are stored as owner-managed Actions secrets named `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY`. Never put either value, a generated token, or private-key material in source code, documentation, issues, chat, or workflow logs.

See [SECURITY.md](SECURITY.md) and [Integration and Trust Boundaries](docs/INTEGRATION_AND_TRUST_BOUNDARIES.md).

## Current implementation and verification status

**Last reviewed: Tuesday, 8 December 2026.**  
**Overall status: NOT FINISHED — NOT COMPLETE.** Brightdesk-AI remains private internal engineering infrastructure, not a customer product. Passing source tests do not establish completion of the live portfolio audit, all model providers, cross-platform operation, development assistance, or product release acceptance.

### Current source and verified validation

- **Brightdesk-AI PR #39:** open, draft and unmerged, based on protected `main` at `69890be321f4a17d8a7ff3d6ac713b2446a684f2` (zero commits behind). The latest executable source revision is `35b7563248e0ab4bc0e780c8b60997da040b133d`; subsequent commits on this branch update documentation only and do not change that validated source. The Project #4 safeguard remains in scope: only issues closed with GitHub's `COMPLETED` reason move automatically to Done; merged pull requests and linked issues do not move to Done without owner-verified acceptance.
- The Adobe evidence scanner now examines up to **1,024 candidate files per repository**, with a 1 MB per-file ceiling and 32 MB aggregate byte ceiling per repository. The test suite asserts the 1,024-file limit. Any candidate-limit, byte-limit or tree-truncation condition remains explicitly incomplete rather than being certified.
- Rate-limit handling preserves GitHub's full `Retry-After` and primary reset delay. It retries only when the wait fits within the remaining one-hour GitHub App installation-token lifetime, reserving a 10-minute safety buffer. Otherwise it returns the original rate-limit response and leaves the audit incomplete; it never retries early with a potentially expired token.
- Public hosted native matrix [Assets run #47993583525](https://github.com/conz20/Brightdesk-Assets/actions/runs/47993583525) passed on **Windows, macOS and Linux** against executable revision `35b7563248e0ab4bc0e780c8b60997da040b133d`. Each platform passed Rust formatting, Clippy, workspace tests, native Node-API build, 14 isolated test buckets and **296 Node tests (0 failed)**. This run includes the 1,024-file Adobe evidence cap and its regression test.
- Exact-source public validation [Assets run #47993271135](https://github.com/conz20/Brightdesk-Assets/actions/runs/47993271135) passed the 29-repository Contents-read preflight, including all 16 private repositories, exact private source checkout, Rust formatting/syntax, Clippy, Rust workspace tests, Linux native build and full Node suite. Its live portfolio scan was deliberately skipped because it was a validation-only push. The newer native matrix #47993583525 then passed the 1,024-file source on all three platforms.
- Brightdesk-AI's own Actions checks continue to fail before useful runner steps are allocated. Latest attempts [#47994666824](https://github.com/conz20/Brightdesk-AI/actions/runs/47994666824), [#47994666821](https://github.com/conz20/Brightdesk-AI/actions/runs/47994666821) and [#47994666827](https://github.com/conz20/Brightdesk-AI/actions/runs/47994666827) are runner-start failures, not source-test failures. Public Assets-hosted runs are the current successful validation route.

### Live 29-repository audit

**Not yet complete.** The first full audit [Assets run #47990315391](https://github.com/conz20/Brightdesk-Assets/actions/runs/47990315391) has completed with `auditStatus=incomplete`: 28 repositories OK, one partial; 29/29 root README records captured; 29/29 PR inventories delegated to Project #4. One Adobe scan exceeded the older 512-candidate ceiling. The failure was correctly reported as incomplete, private diagnostics were removed and the temporary token was revoked. The first replacement attempt [#47994284772](https://github.com/conz20/Brightdesk-Assets/actions/runs/47994284772) was cancelled before job allocation. The fresh current-source audit [#47995344901](https://github.com/conz20/Brightdesk-Assets/actions/runs/47995344901) remains pending with no job assigned; it is intended to test the current 1,024-candidate source. No current-head complete result is available.

A successful preflight [Assets run #47993271135](https://github.com/conz20/Brightdesk-Assets/actions/runs/47993271135) confirmed read-only Contents access across all 29 approved repositories, including all 16 private repositories. A fresh full scan is queued for the current source and workflow after the older scan releases the live-audit concurrency slot. The detailed report must remain on the ephemeral runner; only the approved aggregate summary may be surfaced. Root README capture is not semantic policy approval. Archive backup/object integrity, recovery bundles and a fresh restore are separate and remain unverified.

### Daily follow-on audit and Project #4 boundaries

- Brightdesk-Assets PR [#58](https://github.com/conz20/Brightdesk-Assets/pull/58) is open, draft and unmerged, based on current protected Assets `main` at `38593b8e24d88f28a7c12e2ef7dfecc55825d14e` (zero commits behind). Its dedicated branch now contains the reusable owner-only full-audit marker route and the 1,024-file Adobe evidence cap note.
- The follow-on audit runs only after the existing Project #4 daily monitor has a scheduled main-branch conclusion of `success`. It adds no second cron schedule, no Project-board write permission and no customer-facing product. Its GitHub App token is restricted to Contents: read for the explicit 29-repository allowlist.
- The owner-only manual audit route and the one-off `[run-portfolio-audit]` branch marker remain separate from the daily schedule. Ordinary validation pushes check source and access but skip the full portfolio scan.
- Latest Assets quality validation [run #47994444970](https://github.com/conz20/Brightdesk-Assets/actions/runs/47994444970) passed on the latest PR head, including workflow regression tests, manifest/schema validation and Project verification. The 29/16 read-access preflight passed in [#47993271135](https://github.com/conz20/Brightdesk-Assets/actions/runs/47993271135). Fresh current-head audit [#47995344901](https://github.com/conz20/Brightdesk-Assets/actions/runs/47995344901), triggered by owner marker commit `5f27d61e2ed1bdc1712c5682d8f4fb1517897dae`, remains pending with no runner allocated. Its matching Assets quality validation [#47995348200](https://github.com/conz20/Brightdesk-Assets/actions/runs/47995348200) is in progress.

### Optional Project #4 activity collectors

Brightdesk-AI PR [#64](https://github.com/conz20/Brightdesk-AI/pull/64) is a separate draft proposal for review activity, commit associations, releases, workflow-run metadata and artifact metadata. Its exact-head public tests passed: **49 Project #4 monitor tests, 18 activity-collector tests and 231 Brightdesk-AI Node tests**. The full workflow still fails at the final portfolio gate because the installed GitHub App does not grant `Actions: read`; GitHub rejected that permission request with HTTP 422. Workflow-run and artifact discovery was skipped, not reported as zero. This is not a blocker for the core Contents: read AI auditor; it is a separate permission decision for the optional activity collectors.

### Model and platform evidence

- **Local Qwen:** live CPU-only, loopback-only, zero-spend chat and embedding inference passed in [run #47991189134](https://github.com/conz20/Brightdesk-Assets/actions/runs/47991189134). The native bridge normalised 1,024-dimensional embeddings, private-class data was blocked by policy, and cleanup revoked the temporary token and removed model files. This Linux smoke does not prove Windows/macOS operation or customer-machine performance.
- **Gemini:** adapter code exists but remains disabled. Live Gemini operation is not verified; no paid API or key was used.
- **Rust/Node-API:** Linux format, lint, workspace tests and native build are verified on the named AI revision. Windows and macOS native runtime acceptance remain unverified.

### Capability and completion checklist

| Area | Verified position |
| --- | --- |
| Read-only auditor and regression tests | Implemented; current AI source tests pass. A fresh complete live 29-repository audit is **not yet verified**. |
| Root README structural inspection | Implemented in the PR source; current live all-repository completion and human semantic review remain outstanding. |
| Rust code-intelligence engine and Node-API bridge | Linux, Windows and macOS formatting, Clippy, workspace tests, native builds and 296 Node tests per platform passed in run #47993583525. Product application packaging, install/launch, persistence, upgrade/uninstall and accessibility acceptance remain separate. |
| Local Qwen chat and embeddings | Zero-spend Linux smoke passed. Windows/macOS and real engineering-work quality remain unverified. |
| Gemini collaboration | Adapter exists but is disabled; live operation is not verified. |
| Bounded development assistance | Proposal and analysis boundaries exist. The current workflow is read-only; it does not edit repositories, execute generated commands, create branches or pull requests, or merge changes. |
| Autonomous repair and delivery | **Not implemented or accepted.** No self-writing, self-approval, self-merge or unattended source repair is enabled. |
| Project #4 integration | AI audit has no board credential and does not read or write the board. Optional activity collectors remain blocked on Actions: read approval. |
| Archive recovery | Manifest/ref inspection is read-only. Backup integrity, recovery assets and a fresh restore are unverified. |
| Product and Suite release acceptance | Separate portfolio gates: builds, installers, installation, first launch, persistence, upgrade/uninstall and accessibility acceptance are not established by AI source tests. |

### Staged completion

| Stage | Status |
| --- | --- |
| 1. Private foundation and fixed product scope | Complete. |
| 2. Read-only portfolio visibility | Auditor implemented; fresh complete 29-repository audit still outstanding. |
| 3. Quality and research engine | Partial: Linux/Windows/macOS native validation and local Qwen smoke passed; the current live portfolio audit remains outstanding. |
| 4. Controlled development assistance | Not operational as a source-writing repair/PR worker. |
| 5. Cross-platform release readiness | Requirements are documented; this is not evidence that customer installers have passed. |
| 6. Approved maintenance automation | Read-only foundations exist; the AI follow-on is still a draft and autonomous repair, automatic merge and release publishing remain disabled. |

### Remaining work before Brightdesk-AI can be called complete

1. Reconcile PR #39 with current AI main, complete owner review, and merge only after the fresh exact-head checks are repeated.
2. Reconcile Assets PR #58 with current Assets main, complete owner/security review, and activate the single daily follow-on only after approval.
3. Run and inspect a fresh live read-only audit on the approved 29 repositories. Inaccessible, rate-limited, truncated and partial evidence must remain gaps, never passes.
4. Decide separately whether to grant the optional activity collector the minimum required Actions: read permission; no write permissions are needed or requested.
5. Keep Gemini, Archive backup/restore, controlled code repair, product/Suite application runtime and accessibility, installer acceptance, and customer release acceptance as separate evidence gates.

**Safety boundary:** keep routine validation on GitHub-hosted runners. Do not increase billing limits, use personal/self-hosted hardware, expose secrets, broaden permissions as a workaround, activate unapproved Project #4 writes, start Archive backups/restores, merge drafts without owner review or publish releases. Brightdesk-AI remains private and is never a customer runtime dependency.

The dated sections that follow are retained as historical engineering records. Where an older status note conflicts with this current checkpoint, use this 8 December checkpoint; historical run results apply only to the exact revisions and dates named in those notes.


### GitHub App and permission update — 2 December 2026

Owner setup for the current read-only token flow is complete:

- The **Brightdesk Private Agent Reader** installation selects all **29 approved repositories**.
- The owner-managed Actions secrets `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY` are configured.
- Short-lived installation-token creation has succeeded in the ecosystem-audit and portfolio workflows.
- Both workflows request **Contents: read** and use explicit repository allowlists.
- The owner reduced the App's **Issues** permission to **Read-only**. Contents was left unchanged; no other App permissions were changed.
- The old stored `BRIGHTDESK_ECOSYSTEM_READ` secret is not used by the current token workflows. That name is populated as a temporary runtime environment variable from the new token output.

No additional App permissions should be requested as a workaround for incomplete repository inventory. The exact-head PR gate has a separate, specific requirement: read-only Checks and Commit statuses permissions are needed for the aggregate StatusCheckRollup because it combines CheckRun and legacy StatusContext states. The monitor reads only aggregate counts, never individual check details.

### Latest repository-wide activity — 1 December 2026

The live owner inventory recorded **29 Brightdesk repositories (13 public and 16 private)** and **373 open pull requests** across the portfolio at approximately 14:20 Australia/Sydney time on 1 December. These are dated inventory figures, not a live count.

### Project #4 board monitor and latest export

The merged Project #4 monitor checks the installed 29-repository portfolio, confirms the **Brightdesk Portfolio** Project #4 identity and exact five Status options, and refuses reconciliation if any source issue/PR inventory is incomplete. It defaults to dry-run, separates repository-read and Project-board credentials, preserves owner-selected Ready statuses, and requires a real PR diff plus exact-head check evidence before an eligible pull request enters In review. The aggregate rollup must be `SUCCESS`, with every check-run and legacy status-context count explicitly `SUCCESS`; skipped, neutral, queued, pending, cancelled, failed, missing, or inconsistent evidence keeps the PR in progress. The GitHub App's main-branch read token requests Contents, Issues, Pull Requests, Checks and Commit statuses as read-only, because the aggregate query contains both CheckRun and StatusContext counts. The monitor does not fetch individual check details. Closed issues and merged pull requests are never automatically moved to Done; the owner must verify acceptance and release evidence. The monitor changes only Project #4 card membership, Status and blank Workstream values. It does not change Priority, assignees, labels, source issues, pull requests, repository branches, releases or source files.

The latest supplied Project #4 export, dated **1 December 2026**, contained **388 items**:

| Status | Items |
| --- | ---: |
| Backlog | 365 |
| In progress | 3 |
| In review | 1 |
| Done | 19 |
| Ready | 0 |
| **Total** | **388** |

Selected workstreams and verified board moves in that export:

- **Assets PR #27 — In progress:** approve the Lists mark and ten product icons for Lists and Notes.
- **Lists PR #31 — In progress:** show the local Brightdesk mark and favicon.
- **Notes PR #47 — In progress:** consolidate Notes branding, navigation, and hosted CI.
- **Suite PR #162 — In review:** validate HTML entry points for all ten products.

The 1 December board update verified four status moves: Assets PR #27, Lists PR #31, and Notes PR #47 moved to **In progress**; Suite PR #162 moved to **In review**.

The four status changes above were verified in the 1 December board update. They must not be attributed to the PR #39 monitor unless a matching workflow run proves that the monitor made them. The export is a dated snapshot, not a live board reading. PR #45 was merged on 4 December 2026. Its first protected-main dry-run was then executed and failed closed on a GitHub permission denial. No board mutation occurred. Exact-stage diagnostics and the minimum read-only check permissions are being added before repeating the dry-run. Automated reconciliation and scheduled writes are not yet verified.

The separate [PR #40](https://github.com/conz20/Brightdesk-AI/pull/40) proposes an overlapping monitor. Do not merge it as written: it uses a separate reconciliation path, different credential names, and additional permissions outside the current least-privilege setup. Its initial-status mapping also has a defect for new open work items. Review and consolidate useful read-only work only after owner review.

### Archive recovery status

The Archive manifest lists all 29 repositories and the Version Register lists the 28 working repositories, excluding Archives. Backup and recovery are **not operationally verified**:

- Manifest entries remain `not_started`; baseline commit SHAs and verified-backup timestamps are empty.
- Version History arrays are empty and no repository has a verified Safe designation.
- The latest recorded Archive comparison found **0 of 28** working repositories with exact source branch/tag ref and object-SHA matches in the Archive namespace.
- No full mirror, verified backup, recovery bundle, or fresh restore has been completed.

Manifest completeness and matching refs are not proof of copied Git-object integrity, LFS recovery, checksum read-back, recovery-asset availability, or a successful restore. Archive assistance remains read-only. Do not start a mirror or restore until the required access, integrity checks, and owner approvals are in place.

### Other open work and next steps

- PR #39 remains **open, draft, and unmerged**.
- Other open Brightdesk-AI drafts have overlapping work across PRs #36, #35, #33, #31, #28, #27, #26, #25, and #24. Some are dirty/non-mergeable or have stale, cancelled, queued, or missing check evidence. No other PR was merged, closed, or retargeted as part of this review.
- Improve audit API rate-limit handling so a complete 29-repository inventory can finish without broadening permissions or treating unchecked repositories as passes.
- Align the four source toolchains in Planner, To Do, Workspace, and Suite through their own reviewed repository changes, then rerun portfolio validation.
- Complete Archive ref parity, Git-object and LFS integrity, checksum/read-back evidence, recovery-asset availability, and a fresh restore.
- Complete actual application and Suite acceptance, including product tests, platform builds, installation, first launch, persistence, upgrade, uninstall, keyboard, screen-reader, and accessibility checks.
- Keep Project #4 writes and scheduled monitoring disabled until the owner approves the exact behaviour, credentials, and permissions.
- Keep autonomous source-writing repair, self-approval, self-merge, and release publishing disabled. No complete customer release has been verified or published.

A skipped job, incomplete inventory, rate-limited request, unavailable runner, or untested platform is a gap—not a pass. Always attach verification results to the exact commit tested.

## Development setup

### Required toolchains

Use the approved versions:

- Node.js **26.14.0 LTS**
- Rust **1.100.1**, with `rustfmt` and `clippy`

The versions are pinned in `package.json` and `rust-toolchain.toml`. Do not substitute older or newer versions to make a check pass.

### Available commands

Run commands from the repository root after installing the required toolchains and project dependencies.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the Brightdesk-AI Node.js test suite |
| `npm run audit` | Run the read-only ecosystem auditor; requires the approved scoped GitHub credentials |
| `npm run rust:fmt` | Format the Rust workspace |
| `npm run rust:test` | Run Rust workspace tests |
| `npm run rust:build` | Build the Rust workspace in release mode |
| `npm run native:build` | Build the Node-API native module |
| `npm run rust:check` | Run Rust formatting, Clippy, Rust tests, and the native build |
| `npm run collaborate` | Submit a structured collaboration request to configured providers |
| `npm run develop` | Submit a bounded development task and return a proposal |

The collaboration and development commands read one JSON request from standard input. Provider availability, policy checks, and the limitations described above still apply.

Do not run portfolio or recovery operations with broader credentials, personal runners, a personal computer, paid services, or unapproved permissions.

## Automated workflows

The main branch currently defines these GitHub Actions workflows:

| Workflow | Purpose |
| --- | --- |
| `brightdesk-audit.yml` | Owner-controlled unit tests and scheduled/on-demand read-only portfolio inventory |
| `portfolio-rust-validation.yml` | Pinned Rust validation across the Suite and ten application repositories |
| `rust-engine.yml` | Rust, Node-API, and native-required Brightdesk-AI tests |
| `readme-freshness.yml` | Requires a root README update when non-Markdown implementation or configuration files change |
| `qwen-live-smoke.yml` | Explicit local Qwen chat smoke test |
| `qwen-embedding-smoke.yml` | Explicit local Qwen embedding smoke test |

The existing `main` branch still contains older owner-managed runner settings until this PR is approved and merged. This PR proposes GitHub-hosted Ubuntu for the read-only ecosystem audit, portfolio Rust validation, documentation freshness and Rust Node-API checks. It also changes the optional Qwen smoke tests from automatic feature-branch pushes and private self-hosted Mac runners to manual-only GitHub-hosted macOS 26 jobs. Those jobs require the `confirm_paid_macos_runner` input to be explicitly set to true; its default is false because macOS minutes in a private repository can use included compute and incur charges after the allowance. No Qwen job is automatically scheduled or dispatched. Keep the input false unless the account's included usage and cost implications have been reviewed. All repository workflows request read-only GitHub contents permissions; cross-repository access must remain scoped to the approved allowlist.

The README freshness workflow runs on pushes to `main`. Pull-request README freshness is checked by the free public runner in Brightdesk-Assets against the exact private PR head, using a short-lived read-only repository token and redacted public logs. Both checks require the root README when non-Markdown implementation files change; they do not replace human review of factual accuracy, security, or current visual references.

A passing unit-test or documentation job does not imply that the live audit, every portfolio target, a model session, or a customer release has passed.

## Repository layout

| Path | Contents |
| --- | --- |
| `.github/workflows/` | CI, audit, portfolio, documentation, and local-model smoke-test workflows |
| `docs/` | Product vision, architecture, trust boundaries, collaboration, Rust integration, and release requirements |
| `examples/` | Example inputs and usage material |
| `reports/` | Audit and engineering reports |
| `rust/` | Rust workspace and native code-intelligence engine |
| `scripts/` | Auditor, model coordination, development proposals, native build, and adapters |
| `test/` | Node.js regression and policy tests |
| `package.json` | Supported commands and Node.js engine requirement |
| `rust-toolchain.toml` | Approved Rust toolchain pin |
| `SECURITY.md` | Vulnerability reporting and security policy |
| `CODEOWNERS` | Requests owner review for repository changes; branch protection is required to enforce approval |

## Further documentation

- [Product vision](docs/PRODUCT_VISION.md)
- [AutoCraft-informed engineering intelligence](docs/design/AUTOCRAFT_INSPIRED_ENGINEERING_INTELLIGENCE.md)
- [Integration and trust boundaries](docs/INTEGRATION_AND_TRUST_BOUNDARIES.md)
- [Security and autonomy boundaries](docs/SECURITY_AND_AUTONOMY.md)
- [Multi-AI collaboration](docs/MULTI_AI_COLLABORATION.md)
- [Rust model integration](docs/RUST_MODEL_INTEGRATION.md)
- [Brightdesk Suite AI interoperability](docs/BRIGHTDESK_SUITE_AI_INTEROPERABILITY.md)
- [Release, installer, uninstaller, and update requirements](docs/RELEASE_INSTALLER_AND_UPDATE_REQUIREMENTS.md)
- [Security policy](SECURITY.md)

## Documentation maintenance

The root README is the concise, current introduction to this repository. Keep it aligned with the implementation and verified evidence.

Every pull request that changes application code, tests, UI, design assets, screenshots, icons, configuration, dependencies, packaging, or build/release workflows must update both `README.md` and `SECURITY.md` in the same pull request. Describe planned, partial, skipped, or unverified work accurately; never present it as complete.

The documentation freshness workflow checks that both files are included when implementation/configuration files change. Reviewers remain responsible for factual accuracy, security impact, and current visual references.

## Completion standard

Brightdesk AI is complete only when its approved capabilities are implemented, independently tested, safely permissioned, and supported by current evidence. Portfolio coverage, live model operation, safe repair proposals, human-reviewed changes, release preparation, and customer release acceptance are separate milestones.

**Never claim autonomous operation, a successful backup/restore, a passed application release, or a completed platform validation without direct evidence for the exact revision and environment.**

## Project #4 monitor credential boundary

The Project #4 monitor uses two separate credentials for two separate purposes:

- `BRIGHTDESK_ECOSYSTEM_READ` is a short-lived GitHub App installation token restricted to the approved Brightdesk repository allowlist and read-only access to repository contents, issues, and pull requests.
- `BRIGHTDESK_PROJECT_TOKEN` is an owner-managed classic personal access token with only the `project` scope. It reads and, only when explicitly enabled, updates the existing personal Project #4 board. It does not need repository contents, issue, pull-request, administration, or Actions permissions.

For pull-request lifecycle decisions, the monitor verifies that the queried commit SHA equals the PR's current head SHA and reads GitHub's aggregate `StatusCheckRollup` state counts. The App's repository token must have Checks: read and Commit statuses: read in addition to Contents, Issues and Pull Requests: read; these permissions cover only the two aggregate check/status types. It requires the overall rollup to be `SUCCESS`, at least one context, and every check-run and legacy status-context count to be `SUCCESS`. `SKIPPED`, `NEUTRAL`, queued, pending, cancelled, failed, missing, or inconsistent evidence is treated as not passed. It reads aggregate count fields rather than individual CheckRun details.

The write-capable Project token must never be passed to pull-request or feature-branch validation. The public runner checks out the private monitor source on protected `main` before the live Project query can run. Manual dispatch defaults to dry-run. The current daily schedule is 08:07 Australia/Sydney on protected `main`; the first occurrence under this current daily schedule is due on 8 December 2026 and remains unverified. Owner-triggered apply and dry-run commands have both completed successfully on GitHub-hosted runners. No monitor report, private board contents, token, or raw test diagnostics may be uploaded to a public artifact or emitted to public logs.

Latest verified protected-main reconciliation: owner-triggered apply run [#307](https://github.com/conz20/Brightdesk-Assets/actions/runs/47816367124) checked **29 repositories**, **460 open issues and pull requests**, and **83 unlinked branches ahead of their default branches**. It reconciled **620 existing cards**, found **3 missing cards**, and completed **9 Project mutations** with **0 deferred items**, **0 failed operations**, and **0 missing Workstream values**. The immediate follow-up dry-run [#308](https://github.com/conz20/Brightdesk-Assets/actions/runs/47816902333) checked all **29 repositories**, found **623 existing cards**, **0 missing cards**, **0 planned changes**, **0 planned mutations**, **0 deferred items**, **0 failed operations**, and **0 missing Workstream values**. An earlier apply run [#304](https://github.com/conz20/Brightdesk-Assets/actions/runs/47813075701) completed another **38 mutations** with **0 failures**. Priority remains unassigned unless explicit evidence supports a P0/P1/P2 value.

For failed write-enabled runs, the public job summary may include aggregate completed-mutation and failed-operation counts, plus counts grouped into safe operation categories such as card-add and Status-update failures. It must not include item titles, repository names, issue or pull-request numbers, GraphQL response bodies, IDs, or credentials. Detailed diagnostics remain on the ephemeral runner and are never uploaded as artifacts. A failed run may have completed some mutations, so the completed-mutation count must be reported separately and a fresh read must reconcile the board before any retry. The safe public run summary may also show only the approved Workstream and Priority choice labels, so a later mapping can be designed against the board's real options. It must never show the values assigned to individual cards.

## Project #4 branch coverage

The branch inventory is read-only. For each of the 29 installed Brightdesk repositories, the monitor fully paginates the live branch list and all historical pull requests, including closed and merged pull requests. It excludes a branch if that branch ref appears in a pull request from the same repository. It then compares every remaining branch with the repository's default branch and creates a draft Project card only when the branch is ahead and GitHub reports actual changed files. A branch that is identical to, behind, or already represented by the default branch is not added. If any repository's branch or pull-request history is incomplete, the whole reconciliation fails closed before Project changes.

Each branch card links to the source branch and carries a stable hidden marker. If a pull request is later opened from that branch, the monitor matches the existing branch draft card to the pull request by repository and head branch, rather than creating a second card. It never modifies or deletes repository branches. Branch tasks enter Backlog and use the repository's Workstream; Priority remains untouched.

The 7 December 2026 manual inventory found 1,172 branch refs across the portfolio and 98 non-main branches with no matching pull-request record. This is not the number of actionable branch cards: only branches that are still ahead of the default branch and have actual file differences qualify. The exact qualifying count must come from the new protected-main dry run.

The monitor still does not yet collect review threads, standalone commit activity, releases, build artifacts, documentation changes or agent activity. Those remain separate coverage work and must not be reported as complete.

## Project #4 Workstream and Priority handling

The monitor fills a missing **Workstream** from the source repository's approved portfolio role. The mapping covers all 29 Brightdesk repositories and uses only the existing Project #4 choices: Customer products, Suite, Shared foundations, Release and distribution, Quality and security, Help and documentation, and Internal engineering. Existing manually selected Workstream values are preserved.

The monitor does **not** invent a Priority. The current repository label sets use general labels such as `bug`, `enhancement`, and `documentation`; they do not provide explicit `P0`, `P1`, or `P2` values. Existing Priority choices are preserved, and blank Priority values remain blank until an owner-approved source label or other explicit priority evidence is available. The status and Workstream updates share the existing maximum of 50 Project field/card mutations per run.


### Project #4 reopened-issue lifecycle safeguard

The Project #4 monitor recalculates reopened issues from their current repository evidence. A previously merged linked pull request does not force an issue back to **Done** after the issue has been reopened; only a currently closed issue with GitHub's completed state reason is automatically marked Done.


### 7 December 2026 — exact-head auditor and Rust validation

Brightdesk-AI PR #39 exact head `971cfd420107b79399d35c3ad5c1829ba15d2edc` passed public GitHub-hosted validation on Assets run [#47767010147](https://github.com/conz20/Brightdesk-Assets/actions/runs/47767010147). The separate PR #39 checkout passed Rust formatting, Clippy with warnings denied, locked Rust workspace tests, the Linux Node-API addon build, and **262/262 native-required Node tests**. The reopened-issue lifecycle branch at `3fc83dae04e70503899edf3f6c2583a0950b9bba` passed **49/49 focused Project #4 tests** and **213/213 AI Node tests** in that same run. Developer Tools PR #18 passed 251 Node tests; PR #19 passed 254 Node tests and 32 Python tests; PR #21 passed 253 Node tests; AI PR #28 passed 320 Node tests. The overall public runner completed 45 successful steps, 4 skipped and 0 failed. It did not access or mutate Project #4.


### 7 December 2026 — reconciled exact-head public validation

The reconciled PR #39 head `90b388b3a07e00c155edd2adbd2c5085af9d971e` was validated on a free GitHub-hosted Linux runner by Brightdesk-Assets run [#47767736171](https://github.com/conz20/Brightdesk-Assets/actions/runs/47767736171). The PR #39 Rust checkout passed formatting, Clippy with warnings denied, locked workspace tests, the Linux Node-API addon build, and **265/265 native-required Node tests**. In the same run, the separate reopened-issue lifecycle checkout `3fc83dae04e70503899edf3f6c2583a0950b9bba` passed **49/49 focused Project #4 tests** and **213/213 AI Node tests**. Developer Tools PR #18 passed 251 Node tests; PR #19 passed 254 Node tests and 32 Python tests; PR #21 passed 253 Node tests; AI PR #28 passed 320 Node tests. The overall run completed **45 successful steps, 4 skipped, 0 failed**. No Project #4 board token or board query was used by the public validation run.
