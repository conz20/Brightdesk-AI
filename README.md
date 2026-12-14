# Brightdesk AI

> **Last reviewed: Monday, 14 December 2026.** This README describes the current `main` branch baseline, the 29-repository portfolio, Brightdesk-AI's contribution map, and separately identified open proposals. Verification claims are tied to the revision and evidence stated below.

Brightdesk AI is Brightdesk's **private engineering and development control plane**. It provides read-only portfolio inspection, bounded code analysis, optional model collaboration, Rust-based code intelligence, and structured development proposals.

**Repository guides:** [README](README.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

It is an internal engineering tool. It is **not a customer product**, is not bundled with Brightdesk applications, and is never required for a customer application to install, launch, update, or operate.

<p align="center">
  <img src="docs/brightdesk-portfolio-architecture.svg" alt="Brightdesk portfolio architecture reviewed 14 December 2026: one desktop Suite, ten customer applications, fourteen shared engineering repositories, two supporting repositories, one private Brightdesk-AI engineering repository, and one separate recovery repository. Brightdesk-AI contributes portfolio evidence, code intelligence and owner-reviewed proposals." width="100%">
</p>

> [!IMPORTANT]
> Brightdesk AI must remain separate from customer software. It does not provide customer accounts, customer-facing AI services, cloud synchronisation, telemetry, advertising, or a runtime dependency for the Suite.

## Brightdesk portfolio

The approved portfolio scope and the auditor's repository allowlist contain **29 repositories**: 28 working repositories plus the separate private Brightdesk-Archives recovery repository. The live owner-metadata comparison on **14 December 2026** confirms **14 public and 15 private repositories overall**; the 28 working repositories are split **14 public and 14 private**. All 29 use `main` as their default branch, and none is archived. This is a metadata inventory check, not a claim that every repository's source files or open work have been fully audited. The ten customer applications are Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace. A dated owner inventory on **1 December 2026** recorded 373 open pull requests; that is a historical snapshot, not a current PR count.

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

For product UI and design work, follow the [Brightdesk visual and interaction standard](https://github.com/conz20/Brightdesk-suite/blob/main/docs/BRIGHTDESK_VISUAL_STANDARD.md). Brightdesk branding, icons, fonts, and assets must remain original.

For local product media and background-work ownership, use the Suite's [architecture baseline](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/LOCAL_MEDIA_AND_BACKGROUND_WORK.md) and [repository hand-off map](https://github.com/conz20/Brightdesk-suite/blob/main/docs/architecture/REPOSITORY_HANDOFF_MAP.md). Brightdesk-AI remains an internal engineering tool, not a product runtime dependency.

## Brightdesk-AI development history

This is the dated record of how Brightdesk-AI was built and changed. It is arranged from the latest update at the top to the earliest recoverable record at the bottom. Each entry describes what was known or verified at that date; older repository counts, test results, and limitations are historical snapshots and must not be mistaken for today's status.

**History date basis:** Australia/Sydney dates. The earliest README version currently recoverable from the repository's Git history is present in the **3 November 2026** commit [`64b98c2`](https://github.com/conz20/Brightdesk-AI/commit/64b98c2056c5d982e13c998224f43d3235bdf906). This is the earliest surviving README snapshot found, not a claim that no earlier private draft ever existed.

### 12 December 2026 — exact portfolio scope and 10-minute Project #4 monitor

Brightdesk-AI PR [#76](https://github.com/conz20/Brightdesk-AI/pull/76) merged to `main` as [`5734cf5`](https://github.com/conz20/Brightdesk-AI/commit/5734cf542412467d7435cfca56c18052fdb91cfc). Both repository-selection paths now use the exact approved 29-repository allowlist and fail closed if a repository is missing, duplicated, or outside the approved list. Its focused tests passed on GitHub-hosted Ubuntu in [Brightdesk-Assets run #48793912696](https://github.com/conz20/Brightdesk-Assets/actions/runs/48793912696).

Brightdesk-Assets PR [#66](https://github.com/conz20/Brightdesk-Assets/pull/66) merged on 11 December as [`5f38648`](https://github.com/conz20/Brightdesk-Assets/commit/5f38648c01447a41400c8b3fa26122f49bdb7f25). It changed the existing Project #4 monitor from one daily scan to one full reconciliation every **10 minutes** (`*/10 * * * *`) on GitHub-hosted Ubuntu. It does not create a second board or a second monitor. The post-merge protected-main verification, [run #48756029348, attempt 2](https://github.com/conz20/Brightdesk-Assets/actions/runs/48756029348), was a successful dry-run: all **29 repositories** were checked, with **0 failed operations** and **0 completed board mutations**; 18 changes were planned and 86 items deferred. This confirms the exact inventory and safe dry-run path, not that the scheduled cycle has completed or that any board card was changed.

The optional event-notification route is separate from the 10-minute full scan. Brightdesk-Assets PR [#69](https://github.com/conz20/Brightdesk-Assets/pull/69) and Brightdesk-AI PR [#77](https://github.com/conz20/Brightdesk-AI/pull/77) remain draft/unmerged. The owner-side dispatch secret and end-to-end event delivery have not been verified; the existing 10-minute scan does not depend on that route. The related Brightdesk-AI PR [#79](https://github.com/conz20/Brightdesk-AI/pull/79) is an open wording-only proposal to describe deferred work as waiting for the next monitoring cycle.

This documentation refresh is [Brightdesk-AI PR #71](https://github.com/conz20/Brightdesk-AI/pull/71). It updates the README, contribution guide and security policy only; it does not change source code, workflows, credentials, permissions, Project #4, releases or Archive contents.

### 10 December 2026 — README, contribution, security and current-state review

This review checks the root README against Brightdesk-AI main at [f178bae](https://github.com/conz20/Brightdesk-AI/commit/f178bae049c9a209f616c82b57d80dfebecfa24b), the root [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), [AGENTS.md](AGENTS.md), package/toolchain manifests, and workflows currently committed to main.

The verified manifests now pin Node.js **26.14.0** and Rust **1.100.1**. Several committed workflows still use Node.js **24.22.2**, Rust **1.99.1**, and self-hosted macOS runners; these are current implementation gaps, not silently accepted alternatives. The README freshness job and scheduled ecosystem audit also have recent runner-allocation/queued results, so neither a current documentation-check pass nor a completed live portfolio audit is claimed.

PR [#66](https://github.com/conz20/Brightdesk-AI/pull/66) merged on 10 December and brought the exact-mergeability gate into main. PR [#70](https://github.com/conz20/Brightdesk-AI/pull/70) also merged the architecture/README refresh. The root contribution guide and security policy are separate files linked from this README.

The open drafts are not active main features: PRs [#39](https://github.com/conz20/Brightdesk-AI/pull/39), [#40](https://github.com/conz20/Brightdesk-AI/pull/40), [#41](https://github.com/conz20/Brightdesk-AI/pull/41), [#64](https://github.com/conz20/Brightdesk-AI/pull/64), [#67](https://github.com/conz20/Brightdesk-AI/pull/67), and the older contributor-guidance draft [#37](https://github.com/conz20/Brightdesk-AI/pull/37). Their individual status and limitations are recorded in the current implementation section below.

**Scope of this README review:** documentation only. It does not change application code, the audit or Project #4 workflow, credentials, repository permissions, branch rules, or board contents.

### 8 December 2026 — Project #4 pull-request review readiness

The Project #4 monitor now requires GitHub GraphQL mergeability to be exactly `MERGEABLE` before an open, non-draft pull request with passing exact-head checks can enter In review. A conflicting pull request, an `UNKNOWN` mergeability result, or missing/null mergeability remains In progress. This closes the classification gap found in Suite PR #94 without treating green checks alone as review readiness.

PR [#66](https://github.com/conz20/Brightdesk-AI/pull/66) merged to main on **10 December 2026**. The merged monitor now requires mergeability to be exactly MERGEABLE, a real pull-request diff, and successful checks on the exact current head before an open non-draft pull request can enter **In review**. CONFLICTING, UNKNOWN, missing mergeability, stale heads, or incomplete/unsuccessful check evidence stay out of In review. The merge did not itself write to Project #4 or publish a release.

### 7 December 2026 — Project #4 live monitor, token preflight and write safety

Brightdesk-AI PR [#51](https://github.com/conz20/Brightdesk-AI/pull/51) merged to `main` on 6 December at 19:34 UTC (merge commit [`e5d51ce`](https://github.com/conz20/Brightdesk-AI/commit/e5d51cebc641046c9b01b760583a125dd0deb060)). It emits the existing redacted aggregate monitor summary to normal Actions job logs when `PROJECT4_SAFE_PUBLIC_LOGS=true`.

Brightdesk-AI PR [#52](https://github.com/conz20/Brightdesk-AI/pull/52) merged to `main` on 6 December at 20:15 UTC (merge commit [`fbee0b9`](https://github.com/conz20/Brightdesk-AI/commit/fbee0b9759e33dacc81fe5eba6a1798da0be4b3f)). Before any write-enabled run, the monitor now checks the configured owner's identity and the classic PAT's `X-OAuth-Scopes` through a read-only `GET /user`. It reports only safe yes/no capabilities. A write-enabled run is blocked before board access or mutation unless the configured owner is confirmed and the credential is a classic PAT with the required `project` scope. The board token's intended least-privilege configuration is `project` only; it is separate from the repository App token and is never used to read repository content. The token itself, raw scope header and account identity are never printed.

The Assets public GitHub-hosted runner validated exact PR #52 head [`d05f752`](https://github.com/conz20/Brightdesk-AI/commit/d05f7520aa8ff51c4fce6c28e681970c7bcfeddc) in [run 47696322400](https://github.com/conz20/Brightdesk-Assets/actions/runs/47696322400): **25 focused Project #4 monitor tests passed**, **189 full Brightdesk-AI Node tests passed**, README freshness passed, and the wider workflow completed with **41 successful steps, 4 skipped, 0 failed**. This feature-branch validation did not receive the Project-board token and did not read or change Project #4.

Brightdesk-Assets PR [#39](https://github.com/conz20/Brightdesk-Assets/pull/39) merged to `main` on 6 December at 19:33 UTC (merge commit [`bcee235`](https://github.com/conz20/Brightdesk-Assets/commit/bcee235a745e846851cc55a068af1816b79170d5)). At that point, the Assets workflow used one daily **08:07 Australia/Sydney** scan. That historical schedule was superseded on 11 December when Brightdesk-Assets PR #66 merged and changed the same monitor to a full reconciliation every 10 minutes; the current schedule and verification are recorded below.

The latest main-branch owner-triggered dry-run [47696505330](https://github.com/conz20/Brightdesk-Assets/actions/runs/47696505330) confirmed the current secret's capabilities without exposing its value:
- Credential type: **classic PAT**.
- `project` scope: **present**.
- `repo` scope: **missing**.

That run checked **29 repositories**, **429 open issues and pull requests**, and **393 existing Project cards**. It found **209 missing cards**, planned **25 changes** within the 50-mutation cap, deferred **372** items, and identified **261 missing Workstream/Priority values**. It completed **0 mutations** and had **0 failed operations**, as expected for a dry-run.

The earlier main-branch write attempt [47692460110](https://github.com/conz20/Brightdesk-Assets/actions/runs/47692460110) completed **0 mutations** and recorded **25 rejected card-add operations**. The earlier failure did not expose its raw API response, so the exact underlying cause remains unverified. The monitor was subsequently changed to create Project draft-reference cards using the Project-scoped credential, with the separate read-only App token continuing to read private repository work. The board token therefore does not need `repo` scope.

GitHub's [Projects API guide](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects) documents the `project` scope for queries and mutations. For new work items, this monitor now uses GitHub's `addProjectV2DraftIssue` mutation to create a draft card with the source issue/PR title and direct link, instead of linking the private repository item through `addProjectV2ItemById`. The separate GitHub App token continues to read repository work items and exact-head checks with read-only permissions. This avoids the broader classic PAT `repo` scope. User-owned Projects still require a classic PAT; GitHub App tokens and fine-grained PATs cannot access this user-owned board. The draft cards are references to the source work, not GitHub-linked issue/PR cards. The board query also checks every item's type and fails closed if GitHub reports `REDACTED` or withholds source details, preventing the fallback from creating duplicates when a private card cannot be identified. **No permission expansion has been made.**
### 3 December 2026 — AutoCraft-informed engineering intelligence proposal

A read-only assessment of [storytold/AutoCraft](https://github.com/storytold/autocraft) was completed against its inspected `main` commit `2260dd1059190ad4b95806204b4bcc0f0c6fec22` and the Brightdesk-AI architecture on `main` commit `cceb593a7f76cfeb3d90498688867c2a0d2131ad`. The decision is to develop selected concepts independently inside Brightdesk-AI: a read-only work-item index, explainable classification and priority, duplicate candidates, explicit resumable states, and evidence-backed reporting.

The architecture and rollout proposal is in [AutoCraft-informed engineering intelligence](docs/design/AUTOCRAFT_INSPIRED_ENGINEERING_INTELLIGENCE.md). This is **design documentation only**, not an implemented feature. No AutoCraft source, dependencies, brand assets, hosted services, credentials, GitHub permissions, customer application code, or Project #4 operations were added or changed. The first implementation phase must remain read-only; future writes require separate task-specific owner approval and a central audit gate.

### 7 December 2026 — Project #4 automatic lifecycle and scheduled discovery

The Project #4 lifecycle extension is being developed in [Brightdesk-AI PR #57](https://github.com/conz20/Brightdesk-AI/pull/57). It builds on the then-current daily monitor rather than creating another schedule or another board. Every scheduled run checks the full 29-repository Brightdesk inventory, even when no repository has changed since the previous run. It discovers open issues and pull requests, reads closed history so existing cards can be completed, fully inventories repository branches, and compares unlinked branches with their default branches. Only new open work and genuine unlinked branches with changed files are added; stable source markers prevent duplicate cards. Closed historical items are used only to update existing cards, not to create new historical cards.

All five Status values are calculated automatically from repository evidence:

- **Backlog:** an open issue has no recorded acceptance criteria and no evidence that work has started.
- **Ready:** an issue contains a non-empty Acceptance Criteria or Definition of Done section and has no active development evidence.
- **In progress:** an issue is assigned, has a matching active branch, or is linked to active development; draft pull requests, incomplete checks, and unlinked branches with real changes also stay here.
- **In review:** a non-draft pull request has a real diff and every check on its exact current head succeeds. A linked issue follows the pull request's status.
- **Done:** an issue is closed with GitHub's completed reason. A merged pull request does not automatically move either its PR card or its linked issue to Done; the owner must verify acceptance and release evidence before completing the work item. Reopened work is recalculated from current evidence.

The monitor updates existing cards as well as adding new ones. It does not rely on the owner manually moving cards between columns. The existing 50-mutation limit remains in place; any excess work is safely deferred to the next monitoring cycle. Blank Workstream values are filled from the approved repository map. Priority values and repository contents are not changed by this lifecycle update.

### 7 December 2026 — prefer active pull requests when matching branch cards

The closed-history query extension exposed an edge case in the branch-to-pull-request card matcher: a historical closed pull request could be encountered after an active pull request from the same branch and replace it in the lookup map. The monitor could then treat the active pull request as a missing card even though its existing branch draft card was already tracking that work.

The matcher now explicitly prefers an open pull request over any closed pull request for the same repository and branch. When more than one pull request closes the same issue, the linked issue follows an active open pull request before considering a historical merged pull request. Existing historical records remain available for completion tracking, and the monitor still uses stable source markers to avoid creating duplicate cards.

Regression tests cover an active and historical closed pull request sharing a branch, as well as linked issues with both merged historical work and newer active work. This change is being independently validated on a GitHub-hosted runner and does not itself write to Project #4.

### 7 December 2026 — bounded Project #4 history queries and diagnostics

After the automatic lifecycle was merged, the first main-branch reconciliation failed closed during repository issue/PR inventory. It stopped before any Project #4 board mutation; the previously verified 503-card board remained unchanged. The cause was an extra closing brace in the closed-issue GraphQL query.

The follow-up fix separates open and closed issue/PR inventory into four paginated GraphQL connections. Open issues retain their description and assignee evidence; closed issues return only the fields needed to determine completion. Open pull requests retain exact-head check rollups, while closed pull requests return only merge, branch and linked-issue information. Linked-issue lookups are bounded to the first 20 referenced issues per pull request. The monitor continues to read closed source history only to update existing cards; it never creates cards for historical closed work.

The focused regression tests now verify that all four query definitions have balanced GraphQL braces and parentheses, that closed pull-request history does not request expensive check-rollup data, and that safe error categories distinguish issue and pull-request inventory failures without exposing private repository names or raw API diagnostics. The corrected revision is being revalidated on the GitHub-hosted runner before another main-branch reconciliation.

### 3 December 2026 — Project #4 monitor safeguards and current verification

Brightdesk-AI PR #45 adds a private, read-only-source / owner-board reconciliation engine for the existing personal Brightdesk Portfolio Project #4. The monitor discovers the installed Brightdesk repository set, checks that every repository's open issue and pull-request inventory is readable, verifies the exact Project #4 identity and its five approved Status options, and refuses to reconcile if any source inventory is incomplete.

The monitor separates the short-lived repository-read token from the owner-created Project token and limits each run to 50 planned board mutations. Its Actions run summary publishes aggregate counts and safe operator-facing error categories only. When `PROJECT4_SAFE_PUBLIC_LOGS=true`, the same redacted summary is also printed to the normal workflow job log. Card names, issue/PR numbers, board contents, credentials, raw API responses and detailed diagnostics remain excluded from public logs. It can add draft Project cards for open issues, pull requests and verified unlinked branches with a real diff ahead of the repository default branch. It fills only blank Workstream values using the approved 29-repository mapping. Existing manual Workstream, Priority and Status values—including **Ready**—are preserved. An open issue without a Status starts in Backlog; a pull request needs a real diff and passing checks on its exact current head before it can enter In review. The monitor requires the aggregate rollup to be `SUCCESS` and every reported check-run and legacy status-context count to be `SUCCESS`; skipped, neutral, queued, pending, cancelled, failed, missing, or inconsistent check evidence is not a pass. Closed issues and merged pull requests are never automatically marked Done; the owner must verify acceptance and release evidence.

The older monitor revision `6215423f591bf6493c8be938d172727204faf32d` passed its focused 14-test suite in [Assets runner run 46920113380](https://github.com/conz20/Brightdesk-Assets/actions/runs/46920113380). That evidence does not certify the current PR #45 head: the monitor has since been tightened to inspect per-state aggregate counts and reject skipped or neutral contexts. At the time of the 3 December snapshot, the latest monitor revision still required exact-head public-runner validation; the subsequent 7 December PR #51 validation evidence is recorded above. The public runner performs the private README freshness check and full Brightdesk-AI Node suite using the repository-pinned Node.js 24.22.2 runtime. Native Rust/Node-API workflows are path-filtered and run only when native engine files change. No live Project #4 connection or board read/write is claimed.

No Project #4 read/write reconciliation, status mutation, scheduled run, Safe designation, backup or restore is claimed from this branch validation. At the time of this 3 December snapshot, the monitor was still awaiting its first live dry-run and the recommendation was to keep it main-branch-only until that check and owner review were complete. This was an earlier rollout instruction: the later daily 08:07 Australia/Sydney workflow was configured on main at that point. That schedule was superseded on 11 December by the every-10-minute reconciliation in Brightdesk-Assets PR #66; see the 12 December update and current implementation section below. No Archive backup or restore is implied by the Project #4 workflow.

### 2 December 2026 — current position and latest recorded checks

The Brightdesk Private Agent Reader installation was configured for the 29 approved repositories. The owner-managed Actions secrets `BRIGHTDESK_GITHUB_APP_CLIENT_ID` and `BRIGHTDESK_GITHUB_APP_PRIVATE_KEY` were configured, and short-lived installation-token creation succeeded in the ecosystem-audit and portfolio workflows. The workflows requested **Contents: read** with explicit repository allowlists. The App's Issues permission was reduced to **Read-only**; no broader permission was added. The old stored `BRIGHTDESK_ECOSYSTEM_READ` secret was not used by the current token workflows.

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

Brightdesk-AI is private engineering tooling for the Brightdesk portfolio. It provides bounded code analysis, read-only repository evidence, optional model collaboration, and a controlled Project #4 monitor module. It is not a customer product, does not ship inside customer applications, and must never become a customer runtime dependency.

### Read-only ecosystem auditor

The auditor in scripts/audit.mjs and scripts/audit-core.mjs inspects the configured 29-repository portfolio.

It can:
- Read repository identity, visibility, default branches, and immutable commit/tree snapshots.
- Inventory manifests, declared scripts, source files, languages, and discovered test files.
- Compare discovered tests with declared test commands and report evidence gaps.
- Perform bounded static evidence triage for dependencies, installers, build configuration, runtime entry points, and selected design or policy references.
- Classify repositories that need manual review instead of guessing which commands to run.
- Report inaccessible, partial, incomplete, truncated, and rate-limited results separately.
- Report Archive manifest/reference coverage without treating it as a completed backup.

The auditor is **read-only**. It does not execute customer application test suites, edit other repositories, change permissions or visibility, create branches, merge pull requests, or publish releases. Static inspection is not a security certification or proof that an application works.

### Rust code-intelligence engine

The Rust workspace provides bounded source processing and embedding-vector operations through a Node-API bridge.

- Rust processes bounded source inputs and normalises/ranks vectors supplied by a separate embedding provider.
- The Rust engine does not generate semantic embeddings or call chat models itself.
- A JavaScript fallback remains available.
- Native qualification requires Rust formatting, Clippy and tests, the Node-API build, and native-required JavaScript tests on the exact revision being assessed.

### Optional model collaboration

The collaboration runtime in scripts/collaboration-runtime.mjs coordinates explicitly configured providers.

- Local Qwen chat and embedding adapters use loopback endpoints and require explicit enablement.
- The optional Gemini adapter is disabled by default and restricted to public data; it requires its own API key and explicit free-tier confirmation.
- Metered providers are blocked under the zero-spend policy.
- Chat and embeddings are separate capabilities with separate provider contracts.

Provider code or passing unit tests does not prove that a model server is running or a live collaboration session has succeeded. Do not report a provider as operational without current runtime evidence.

### Bounded development proposals

The development interface in scripts/develop.mjs accepts a structured task and an explicit list of one to five repository-relative source paths.

- Each source file is limited to 12 KB and the total source context to 16 KB.
- Credentials, protected paths, symlinks, generated directories, and paths outside the repository are rejected.
- The output is an untrusted proposal for independent review.

The current development interface does **not** write source files, execute commands, create branches or pull requests, merge changes, or publish releases. A proposal is not an applied repair.

### Project #4 monitor module

The monitor in scripts/project-board-monitor.mjs supports the existing owner-controlled Project #4 process. The invoking workflow is maintained in Brightdesk-Assets and runs a full reconciliation every 10 minutes; it is not scheduled by this repository.

- It reads approved repository, issue, pull-request, branch, and aggregate check evidence.
- It supports stable draft-reference cards for source work and unlinked branches, and bounded updates to the existing Project's approved fields.
- A pull request can enter **In review** only with a real diff, exact current-head check evidence that is fully successful, and GitHub mergeability exactly MERGEABLE.
- Unknown or conflicting mergeability, stale heads, and incomplete/unsuccessful check evidence remain **In progress**.
- An issue moves automatically to **Done** only when GitHub reports it closed with the completed reason. A merged pull request alone does not complete its card or linked issue; reopened issues are recalculated from current evidence.
- Priority is not invented from generic labels, and owner-selected values outside the approved automation are preserved.

The monitor's source code being present on main does not prove that a scheduled run occurred or that a particular card changed. The latest verified post-merge dry-run is listed below; it is not a scheduled-run success or evidence of board mutations.

## Contributing

This section describes what Brightdesk-AI contributes to other Brightdesk work. The separate [CONTRIBUTING.md](CONTRIBUTING.md) file is the full guide for contributing to this repository.

Brightdesk-AI contributes engineering evidence and decision support. It helps identify changes, gaps, and work needing review; it is not an automatic write agent for the other repositories.

### What Brightdesk-AI contributes to

| Portfolio area | Contribution | Current boundary |
| --- | --- | --- |
| Brightdesk Suite and the ten customer applications | Read-only repository snapshots, manifests, scripts, test-file discovery, build/configuration evidence, and reviewable gap reports. | It does not edit product source, merge product pull requests, publish releases, or become a customer runtime dependency. |
| Shared engineering and supporting repositories | Evidence-based inspection of shared foundations and specialist support repositories. | Inspection is read-only; repository ownership and the ten-product boundary are preserved. |
| Project #4 portfolio board | The monitor supplies repository/PR lifecycle and branch evidence to the separately orchestrated Brightdesk-Assets workflow. | Board operations use a separate owner-managed Project credential and existing bounded field/card rules. Activity collectors in [PR #64](https://github.com/conz20/Brightdesk-AI/pull/64) are not active on main; their Actions-read permission gate remains unresolved. |
| Brightdesk-Archives | Report manifest and source-reference coverage gaps for recovery review. | Manifest or reference evidence is not a verified backup. Archives currently reports that no complete mirror, verified backup, Safe checkpoint, or restore has been achieved. |
| Brightdesk-AI engineering | Bounded Rust/Node-API analysis, provider-supplied vector processing, JavaScript fallback, optional collaboration, and structured development proposals. | Model output and proposals are advisory. They do not authorise changes to another repository, board writes, merges, or releases. |

### How to contribute to this repository

The detailed instructions and checklist are in [CONTRIBUTING.md](CONTRIBUTING.md). The required process is:

1. Read [AGENTS.md](AGENTS.md), [SECURITY.md](SECURITY.md), relevant design documents, and the current implementation.
2. Check existing work and open pull requests, then make a focused change on a dedicated branch. Do not commit directly to main.
3. Keep cross-repository inspection read-only unless the owner separately authorises the exact write task and repositories.
4. Add or update tests and run relevant checks against the exact proposed commit.
5. Update README.md when capabilities, commands, setup, limitations, or verification status change. Update SECURITY.md in the same pull request when security behaviour, permissions, credentials, data handling, or trust boundaries change.
6. Report passed, failed, skipped, queued, unavailable, partial, and unverified checks accurately.
7. Open a pull request to main and wait for owner review. Do not merge or perform privileged actions without explicit approval.

## Security and access boundaries

The full policy is in [SECURITY.md](SECURITY.md). The summary below reflects the policy and workflows inspected for this review.

- Brightdesk-AI is a private, owner-controlled engineering repository. It must not be bundled with customer products or receive customer documents/content.
- Repository workflows declare read-only GITHUB_TOKEN permissions. Cross-repository source reads use a short-lived GitHub App installation token and the approved repository allowlist.
- For Project #4 lifecycle decisions, the repository App token also needs read-only **Checks: read** and **Commit statuses: read** to read aggregate exact-head check rollups. It does not need board-write permission.
- The owner-managed BRIGHTDESK_PROJECT_TOKEN is a separate classic personal access token for the user-owned Project only, with the project scope. It is not used for repository reads, source checkout, tests, or feature-branch validation.
- The portfolio App installation does **not** currently grant Actions: read across the 29 repositories. That is why the workflow-run/artifact activity collector in PR #64 remains blocked; no zero-artifact result may be inferred.
- Public workflow output is limited to safe aggregate diagnostics. Private source, work-item titles, repository names, issue/PR identifiers, token values, raw API responses, and sensitive logs must not be written to public artifacts or logs.
- Never send private source, customer content, credentials, or sensitive reports to an external provider without explicit approval. AI output remains advisory.
- Vulnerability reports must use GitHub's private reporting feature only when enabled, or the repository's existing owner-approved private channel. Never post exploit details publicly. Use synthetic examples and never attach customer files, personal data, credentials, signing keys, private logs, or recordings.
- Do not broaden permissions or token scopes to get around a failed check. Owner approval is required before changing credentials, permissions, repository settings, runner configuration, Project #4 write behaviour, merging, publishing, or releasing.
- CODEOWNERS requests owner review but does not itself enforce approval. The branch endpoint reported protected:false for main during this review; detailed branch-protection/ruleset settings were not accessible to this GitHub integration. This README therefore does not claim that GitHub-enforced branch protection is active.

See [SECURITY.md](SECURITY.md), [AGENTS.md](AGENTS.md), and [Integration and Trust Boundaries](docs/INTEGRATION_AND_TRUST_BOUNDARIES.md).

## Current implementation and verification status

**Reviewed:** Saturday, 12 December 2026 (Australia/Sydney).  
**Default-branch baseline inspected:** [`5734cf5`](https://github.com/conz20/Brightdesk-AI/commit/5734cf542412467d7435cfca56c18052fdb91cfc).  
**Overall status:** in development. Brightdesk-AI is private internal engineering infrastructure, not a customer product or a release-ready application.

### Current main baseline

| Component | Value committed in main | Source |
| --- | --- | --- |
| Node.js engine requirement | **26.14.0** | [package.json](package.json) |
| Rust toolchain | **1.100.1**, with rustfmt and clippy | [rust-toolchain.toml](rust-toolchain.toml) |
| Customer products supported | **10**, fixed portfolio scope | [AGENTS.md](AGENTS.md) |
| Portfolio auditor allowlist | **Exactly 29 repositories** | [scripts/audit-core.mjs](scripts/audit-core.mjs) and merged PR [#76](https://github.com/conz20/Brightdesk-AI/pull/76) |

The 29-repository scope is 28 working repositories plus the separate Brightdesk-Archives recovery repository. The exact allowlist is now implemented in both repository-selection paths. The monitor refuses to continue when any approved repository is missing, duplicated, or replaced by an unapproved repository. The exact-head focused tests passed in [Brightdesk-Assets run #48793912696](https://github.com/conz20/Brightdesk-Assets/actions/runs/48793912696). The post-merge protected-main dry-run [#48756029348, attempt 2](https://github.com/conz20/Brightdesk-Assets/actions/runs/48756029348) checked all 29 repositories, with zero failed operations and zero Project mutations. It planned 18 changes and deferred 86. It was a dry-run, not a board write or proof of a completed scheduled cycle.

### Current branch and review controls

main is the repository's default branch. GitHub's branch metadata returned **protected: false** during the 10 December review. The detailed branch-protection endpoint and repository rulesets were not accessible through the installed GitHub integration, so their full state is **not verified**. CODEOWNERS routes review requests but does not enforce approval by itself. Follow AGENTS.md: use a dedicated branch and pull request, do not commit directly to main, and obtain owner approval before merge or privileged actions.

### Current workflow and validation evidence

- The Node.js and Rust manifests pin **26.14.0** and **1.100.1**. Several committed Brightdesk-AI workflows still install Node.js **24.22.2** and Rust **1.99.1** and still use self-hosted macOS runners. Those are implementation gaps, not accepted alternatives.
- `brightdesk-audit.yml` has two self-hosted jobs, uses Node.js 24.22.2, retains the obsolete manual-dispatch actor check for `connormolloy12`, and has a `17 7 UTC` schedule. The latest previously inspected main-branch audit attempt, [run #48421319229](https://github.com/conz20/Brightdesk-AI/actions/runs/48421319229), was queued without a runner or executed steps. A fresh complete live audit of all 29 repositories is not claimed.
- `portfolio-rust-validation.yml` and `rust-engine.yml` still use self-hosted macOS ARM64, Node.js 24.22.2 and Rust 1.99.1. The portfolio workflow also retains the obsolete actor filter.
- `qwen-live-smoke.yml` and `qwen-embedding-smoke.yml` still use self-hosted macOS ARM64 runners. They are local-model smoke workflows, not always-on model services.
- `readme-freshness.yml` uses GitHub-hosted `ubuntu-latest` on pushes to main. It checks that README.md is included when a push contains non-Markdown implementation/configuration changes; it does not prove factual accuracy and does not enforce a SECURITY.md update for every code change. The last observed main push run, [#48530461334](https://github.com/conz20/Brightdesk-AI/actions/runs/48530461334), failed before runner allocation (runner ID 0; zero steps). The check did not execute.
- The commit-associated workflow lookup for the current README branch returned a cancelled ecosystem-audit run with no jobs. No exact-head README-freshness or Node/Rust test pass is claimed for this documentation PR. No Node.js or Rust tests were run as part of the documentation-only change.

The committed Brightdesk-AI workflows are **not GitHub-hosted-only**. The runner/runtime migration remains proposed; see the open pull requests below.

### Project #4 current operation

The monitor implementation is in Brightdesk-AI. The single invoking workflow is in Brightdesk-Assets and is now scheduled on protected `main` for a full reconciliation every **10 minutes** (`*/10 * * * *`) using GitHub-hosted Ubuntu. This is the existing Project #4 board and monitor, not a second board or an additional schedule. The full scan checks the exact approved 29-repository scope and uses the existing bounded mutation and separate-credential safeguards.

The scheduled path is configured to apply the bounded reconciliation after the source-read and Project-token preflights pass. Push-triggered runs remain dry-run. Manual dispatch defaults to dry-run; a one-off manual write requires the owner to select `apply=true` on main. The latest verified post-merge run cited above was a push-triggered dry-run, not a scheduled execution, and it completed zero mutations. No post-merge scheduled run or specific board-change count is claimed in this review.

The optional event-driven path is not active end-to-end. Brightdesk-Assets PR [#69](https://github.com/conz20/Brightdesk-Assets/pull/69) and Brightdesk-AI PR [#77](https://github.com/conz20/Brightdesk-AI/pull/77) remain draft/unmerged. The owner-managed `BRIGHTDESK_PROJECT4_DISPATCH_TOKEN` has not been created or verified in this review, and source event delivery has not been confirmed. This does not block the existing 10-minute full scan.

### Open proposals — not active on main

| Pull request | Current status and proposed work | What is not yet accepted |
| --- | --- | --- |
| [PR #39](https://github.com/conz20/Brightdesk-AI/pull/39) | Open and draft; current branch is non-mergeable. Main review point for auditor retry safeguards, hosted validation and toolchain/workflow alignment. | Earlier exact-revision tests and read preflights do not establish a current complete 29-repository audit. The current source audit remains incomplete/unverified. |
| [PR #40](https://github.com/conz20/Brightdesk-AI/pull/40) | Open and draft; non-mergeable. Proposes a separate six-hour monitor. | It conflicts with the single existing 10-minute monitor and is not the active schedule. Do not use it as authority for Project #4 operation. |
| [PR #41](https://github.com/conz20/Brightdesk-AI/pull/41) | Open and draft; non-mergeable. Proposes newer toolchains and GitHub-hosted CI. | Its workflow changes are stale/superseded for routine AI CI; nothing from this PR is active on main. |
| [PR #64](https://github.com/conz20/Brightdesk-AI/pull/64) | Open and draft; non-mergeable. Proposes read-only activity collectors. | The portfolio App lacks Actions: read; workflow-run/artifact collection remains unavailable and the collectors are not active on main. |
| [PR #67](https://github.com/conz20/Brightdesk-AI/pull/67) | Open and draft; stacked on the earlier mergeability work. Proposes native Project links for confirmed-public source items. | Live native-add acceptance is not proven. It is not active on main. |
| [PR #72](https://github.com/conz20/Brightdesk-AI/pull/72) | Open and draft; non-mergeable. Proposes filling only missing Priority values from explicit source markers, with conservative P2 fallback. | Tests have been added but no exact-head GitHub-hosted pass is recorded. No Priority backfill from this proposal is active on main. |
| [PR #73](https://github.com/conz20/Brightdesk-AI/pull/73) | Open and draft. Earlier Project #4 event-forwarder implementation. | Not active; the later [PR #77](https://github.com/conz20/Brightdesk-AI/pull/77) is the current AI-side event-forwarder proposal. Do not activate both branches. |
| [PR #74](https://github.com/conz20/Brightdesk-AI/pull/74) | Open, not draft, and non-mergeable. Proposes exact-scope enforcement and cleanup of existing out-of-scope Project cards. | The exact 29-repository selection and fail-closed inventory checks are already on main through PR #76. The additional card-cleanup portion remains unaccepted and the branch needs reconciliation before review. |
| [PR #75](https://github.com/conz20/Brightdesk-AI/pull/75) | Open and not draft; proposes exact Brightdesk-only repository boundaries across automation and instructions. | Owner review is still required; the change is not merged or active on main. |
| [PR #77](https://github.com/conz20/Brightdesk-AI/pull/77) | Open and draft; proposes the current AI-side event sender for the Assets receiver. | It depends on the central Assets event action in PR #69 being merged, its action pin being updated, and the owner-configured dispatch secret. End-to-end delivery is not active. |
| [PR #78](https://github.com/conz20/Brightdesk-AI/pull/78) | Open and draft; proposes internal cross-repository release-integrity guidance. | Documentation/skill changes remain unmerged and are not an active implementation. |
| [PR #79](https://github.com/conz20/Brightdesk-AI/pull/79) | Open, not draft, and reported mergeable; wording-only change to describe deferred items as waiting for the next monitoring cycle. | It has not merged. It does not implement or change the 10-minute schedule. |
| [PR #37](https://github.com/conz20/Brightdesk-AI/pull/37) | Older open draft contributor-guidance branch; non-mergeable. | The root [CONTRIBUTING.md](CONTRIBUTING.md) is the current guide. Do not follow the stale branch's examples. |

PR [#66](https://github.com/conz20/Brightdesk-AI/pull/66) in Brightdesk-AI merged on 10 December and supplies the current exact-mergeability gate. PR [#70](https://github.com/conz20/Brightdesk-AI/pull/70) merged the previous README/architecture refresh. Brightdesk-AI PR [#76](https://github.com/conz20/Brightdesk-AI/pull/76) merged the exact 29-repository allowlist on 11 December. A merged pull request is part of history; its former draft state must not be repeated as current.

### Archive recovery status

Brightdesk-Archives remains a separate recovery repository, not a working source repository. Its current [README](https://github.com/conz20/Brightdesk-Archives/blob/main/README.md) says the verified backup state is **not yet verified**; no complete mirror or successful backup/restore is established. Brightdesk-AI may report manifest and source-reference coverage, but must not claim an Archive backup or restore succeeded without exact integrity and read-back evidence.

### Completion standard

Portfolio inspection, Rust code intelligence, optional model collaboration, development proposals, Project #4 visibility, Archive recovery, and customer release acceptance are separate milestones. Brightdesk-AI is complete only when each approved capability has its own implementation, exact-revision tests, permission review, and operational evidence.

**Never claim autonomous operation, a complete portfolio audit, a successful backup/restore, a passed application release, or a completed platform validation without direct evidence for the exact revision and environment.**

## Development setup

### Required toolchains

Install the versions pinned by the repository manifests:

- Node.js **26.14.0**
- Rust **1.100.1**, with rustfmt and clippy

Sources: [package.json](package.json) and [rust-toolchain.toml](rust-toolchain.toml). Several current Actions workflows still install Node.js 24.22.2 and Rust 1.99.1; this workflow/manifests mismatch is listed above and is not resolved.

### Available commands

Run from the repository root after installing the required toolchains.

| Command | Purpose |
| --- | --- |
| npm test | Run the Brightdesk-AI Node.js test suite |
| npm run audit | Run the read-only ecosystem auditor; requires the approved scoped GitHub App credentials |
| npm run rust:fmt | Format the Rust workspace |
| npm run rust:test | Run Rust workspace tests |
| npm run rust:build | Build the Rust workspace in release mode |
| npm run native:build | Build the Node-API native module |
| npm run rust:check | Run Rust formatting, Clippy, Rust tests, and the native build |
| npm run collaborate | Submit a structured collaboration request to configured providers |
| npm run develop | Submit a bounded development task and return a proposal |

The collaboration and development commands read one JSON request from standard input. Provider availability, data policies, zero-spend checks, and the limitations above still apply. The development command returns a proposal; it does not apply source changes.

Do not use broader credentials, personal runners, a personal computer, paid services, or unapproved permissions for portfolio or recovery operations.

## Automated workflows

These are the workflow files actually present on Brightdesk-AI main at the time of review.

| Workflow | Purpose | Committed configuration and current caveat |
| --- | --- | --- |
| brightdesk-audit.yml | Unit tests and scheduled/on-demand read-only portfolio audit. | Two jobs use self-hosted; the workflow uses Node.js 24.22.2. Manual-dispatch conditions still check the obsolete actor connormolloy12, not conz20. The schedule is 17 7 UTC. The latest observed scheduled run remained queued without a runner. |
| portfolio-rust-validation.yml | Rust validation for the Suite and ten applications. | Uses self-hosted macOS ARM64, Node.js 24.22.2, Rust 1.99.1, and an obsolete connormolloy12 actor filter. |
| rust-engine.yml | Rust formatting, Clippy, workspace tests, native Node-API build, and native-required Node tests. | Uses self-hosted macOS ARM64, Node.js 24.22.2, and Rust 1.99.1. |
| qwen-live-smoke.yml | Local Qwen chat smoke test. | Uses a self-hosted macOS ARM64 runner. It is a smoke workflow, not an always-on model service. |
| qwen-embedding-smoke.yml | Local Qwen embedding smoke test. | Uses a self-hosted macOS ARM64 runner. It is a smoke workflow, not an always-on embedding service. |
| readme-freshness.yml | Requires a root README update when a push includes non-Markdown implementation/configuration changes. | Uses GitHub-hosted ubuntu-latest on pushes to main. It checks README inclusion, not factual accuracy, and does not require SECURITY.md for every change. The latest observed run failed before runner allocation and executed no check steps. |

The committed Brightdesk-AI workflows are **not GitHub-hosted-only**. The current workflow files still reference self-hosted Mac runners, older runtime versions, and an obsolete actor name. PR #39 is the current review point for the routine hosted-runner/audit changes; PR #41 is a stale, superseded draft. Neither is merged.

The workflow-level GITHUB_TOKEN permissions are read-only in the inspected files. The separate cross-repository GitHub App installation token is also read-only; the Project-board PAT is a separate owner-managed credential used only by the Assets Project #4 monitor workflow.

A passing unit-test or documentation job does not imply that the live audit, every portfolio target, a model session, a Project #4 reconciliation, an Archive backup, or a customer release has passed.

## Repository layout

| Path | Contents |
| --- | --- |
| .github/workflows/ | CI, audit, portfolio, documentation, and local-model smoke-test workflows |
| .agents/ | Repository agent guidance and shared engineering skill references |
| docs/ | Product vision, architecture, trust boundaries, collaboration, Rust integration, and release requirements |
| examples/ | Example inputs and usage material |
| reports/ | Audit and engineering reports |
| rust/ | Rust workspace and native code-intelligence engine |
| scripts/ | Auditor, monitor, model coordination, development proposals, native build, and adapters |
| test/ | Node.js regression and policy tests |
| AGENTS.md | Brightdesk-wide engineering, privacy, review, and toolchain instructions |
| CONTRIBUTING.md | Repository-specific contribution process and pull-request checklist |
| SECURITY.md | Vulnerability reporting, credentials, data handling, and security policy |
| CODEOWNERS | Requests owner review; does not enforce approval without branch-protection/ruleset settings |
| package.json | Node.js engine requirement and supported commands |
| rust-toolchain.toml | Rust toolchain pin |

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

The root README is the current introduction to Brightdesk-AI. Keep its capabilities, supported commands, toolchain requirements, security summary, contribution map, workflow details, limitations, and verification statements aligned with committed implementation.

- Update README.md when features, behaviour, commands, setup, dependencies, limitations, platform support, or verification status changes.
- The private readme-freshness.yml workflow checks that README.md is included when a push to main contains non-Markdown implementation/configuration files. It does not check whether statements are true, does not require SECURITY.md to change for every code change, and does not replace owner review.
- Update SECURITY.md in the same pull request when permissions, credentials, security behaviour, data handling, vulnerability reporting, or trust boundaries change.
- Keep CONTRIBUTING.md aligned with the actual repository review and test process.
- Mark proposals, historical snapshots, skipped checks, queued jobs, runner failures, partial audits, and unverified work clearly. Never present them as complete.

All changes must follow AGENTS.md and use a dedicated branch and pull request; do not commit directly to main.

## Completion standard

Brightdesk AI is complete only when its approved capabilities are implemented, independently tested, safely permissioned, and supported by current evidence. Portfolio coverage, live model operation, safe repair proposals, human-reviewed changes, release preparation, and customer release acceptance are separate milestones.

**Never claim autonomous operation, a successful backup/restore, a passed application release, or a completed platform validation without direct evidence for the exact revision and environment.**

## Project #4 monitor credential boundary

The Project #4 monitor source is in Brightdesk-AI; the scheduled workflow that invokes it is maintained in Brightdesk-Assets. The workflow uses two separate credentials:

- BRIGHTDESK_ECOSYSTEM_READ is a short-lived GitHub App installation token restricted to the approved 29-repository allowlist. The current Assets workflow requests read-only Contents, Issues, Pull requests, Checks, and Commit statuses permissions. It reads repository work and aggregate exact-head check evidence; it cannot write to Project #4.
- BRIGHTDESK_PROJECT_TOKEN is a separate owner-managed classic personal access token for the user-owned Project #4 board. Its intended least-privilege scope is project only. It is never used for repository contents, issues, pull requests, source checkout, tests, or untrusted pull-request code.

The monitor checks the configured owner's identity and the Project token's classic-token scope header before attempting a write. It reports only safe yes/no capabilities and does not print the token or raw scope header. The repository App token and Project token must never be combined or passed to untrusted code.

For pull-request lifecycle decisions, the monitor verifies the current PR head SHA and reads GitHub's aggregate StatusCheckRollup counts. It requires the queried SHA to equal the PR's current head, the overall rollup to be SUCCESS, at least one context, and every check-run and legacy status-context count to be SUCCESS. Skipped, neutral, queued, pending, cancelled, failed, missing, stale, or inconsistent evidence is not a pass.

The monitor must fail closed if the approved repository inventory, issue/PR inventory, Project identity, source details, or exact approved Status choices cannot be completely read. Dry-run performs no GraphQL mutations. Write-enabled runs are bounded to the existing Project #4 board and approved fields, with a maximum of 50 card/field mutations per run. The monitor preserves manually selected values outside its approved automation. An issue can move automatically to Done only when GitHub reports it closed with the completed reason; merging a pull request alone never completes its PR card or linked issue.

The monitor uses Project draft cards for source references where required, and stable source markers to match existing cards on later runs. The activity collectors in PR #64 are separate and remain unavailable for workflow-run/artifact data until the installed portfolio App is granted Actions: read through an owner-approved permission change.

The invoking Brightdesk-Assets workflow runs on GitHub-hosted ubuntu-latest. Its current schedule is one full reconciliation every **10 minutes** (`*/10 * * * *`) on protected main; the scheduled path is configured to apply the bounded reconciliation after source-read and Project-token preflights succeed. Push-triggered runs remain dry-run. Manual dispatch defaults to dry-run; an owner must explicitly select apply=true on main for a one-off manual write. The optional event-forwarding route is separate and is not active end-to-end while Assets PR #69, AI PR #77 and the owner-managed dispatch secret remain outstanding.

The latest verified post-merge protected-main dry-run, [Brightdesk-Assets run #48756029348, attempt 2](https://github.com/conz20/Brightdesk-Assets/actions/runs/48756029348), checked 29 repositories with zero failed operations and zero Project mutations; 18 changes were planned and 86 deferred. It was a push-triggered dry-run, not a scheduled execution. No post-merge scheduled-run success or specific board-change count is claimed.

The earlier 8 December main-push dry-run [run #47976010475](https://github.com/conz20/Brightdesk-Assets/actions/runs/47976010475) covered 29 repositories, 495 open issues and pull requests, and 628 existing cards; it identified 47 missing cards, proposed 17 changes / 49 operations, deferred 31, and reported zero failed operations and zero mutations. These are historical dry-run figures, not a live board count.

For failed write-enabled runs, public diagnostics may show only aggregate completed-mutation and failed-operation counts and safe operation categories. They must not reveal work-item titles, repository names, issue/PR numbers, GraphQL response bodies, IDs, or credentials. Detailed diagnostics remain on the ephemeral runner and are never uploaded as artifacts. A failed job may have completed some mutations, so a fresh board read is required before any retry.

## Project #4 branch coverage

The branch inventory is read-only. For each of the 29 installed Brightdesk repositories, the monitor fully paginates the live branch list and all historical pull requests, including closed and merged pull requests. It excludes a branch if that branch ref appears in a pull request from the same repository. It then compares every remaining branch with the repository's default branch and creates a draft Project card only when the branch is ahead and GitHub reports actual changed files. A branch that is identical to, behind, or already represented by the default branch is not added. If any repository's branch or pull-request history is incomplete, the whole reconciliation fails closed before Project changes.

Each branch card links to the source branch and carries a stable hidden marker. If a pull request is later opened from that branch, the monitor matches the existing branch draft card to the pull request by repository and head branch, rather than creating a second card. It never modifies or deletes repository branches. Branch tasks enter Backlog and use the repository's Workstream; Priority remains untouched.

The 7 December 2026 manual inventory found 1,172 branch refs across the portfolio and 98 non-main branches with no matching pull-request record. This is not the number of actionable branch cards: only branches that are still ahead of the default branch and have actual file differences qualify. The exact qualifying count must come from a current successful monitor run; do not reuse this historical inventory count as a current actionable-card total.

Read-only collection of review threads, default-branch commit activity, release/tag metadata, workflow and artifact metadata, documentation changes and bot/agent activity is proposed in [PR #64](https://github.com/conz20/Brightdesk-AI/pull/64). Its recorded Node test groups passed, but the final Actions-read permission gate failed and workflow-run/artifact collection was skipped. This work is not active on `main` and must not be reported as complete.

## Project #4 Workstream and Priority handling

The monitor fills a missing **Workstream** from the source repository's approved portfolio role. The mapping covers all 29 Brightdesk repositories and uses only the existing Project #4 choices: Customer products, Suite, Shared foundations, Release and distribution, Quality and security, Help and documentation, and Internal engineering. Existing manually selected Workstream values are preserved.

The monitor does **not** invent a Priority. The current repository label sets use general labels such as `bug`, `enhancement`, and `documentation`; they do not provide explicit `P0`, `P1`, or `P2` values. Existing Priority choices are preserved, and blank Priority values remain blank until an owner-approved source label or other explicit priority evidence is available. The status and Workstream updates share the existing maximum of 50 Project field/card mutations per run.


### Project #4 reopened-issue lifecycle safeguard

The Project #4 monitor recalculates reopened issues from their current repository evidence. A previously merged linked pull request does not force an issue back to **Done** after the issue has been reopened; only a currently closed issue with GitHub's completed state reason is automatically marked Done.
