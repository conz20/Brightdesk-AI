# Brightdesk portfolio implementation-readiness snapshot

**Checked:** 19 November 2026  
**Owner:** `conz20`  
**Scope:** selected high-impact open pull requests across the ten products and shared engineering repositories  
**Method:** live GitHub PR metadata, base/head comparison, exact-head Actions run records, current check/job status and selected failed job logs  
**Mutation boundary:** read-only inspection; no PR was merged, branch changed, repository visibility changed, or CI run re-triggered

## Executive result

The 27 repositories have substantive tracked content, but significant implementation work is still sitting on feature branches. “Open” or GitHub “mergeable” does not mean implementation-ready.

The strongest current candidates are:

- **Brightdesk-Printing PR #2:** current exact-head GitHub Actions passed, including the universal macOS helper build and Node.js tests. It is still not ready to merge because the PR explicitly requires CircleCI Windows native build/smoke and Linux CUPS validation; no CircleCI check was returned for the current head.
- **Brightdesk-Common-Libs PR #5:** exact-head Node.js 24.22.2 quality run passed with 24 tests and no skips. It remains draft and unmerged because it is a shared compatibility adapter, not a product integration; each product still needs its own vendored adapter/native module/runtime wiring and platform checks.

Other large feature PRs have outstanding verification failures, cancellations or pending jobs.

## Selected PR status

| Repository / PR | Branch commits ahead of main | State | Exact-head verification | Readiness finding |
| --- | ---: | --- | --- | --- |
| Brightdesk-Printing #2 | 215 | Open, non-draft, mergeable | GitHub Actions passed: run 43664306749; one check, “Node.js and macOS native tests,” success | Hold: no CircleCI result for Windows native build/smoke or Linux CUPS |
| Brightdesk-Common-Libs #5 | 16 | Open, draft, mergeable | Run 43392397182 success; Node.js 24.22.2; 24 passed, 0 failed, 0 skipped | Foundation only; no customer product runtime integration yet |
| Brightdesk-Engine #8 | 1 | Open, draft, mergeable | Run 43572198389 cancelled | Not CI-verified |
| Brightdesk-Voice #30 | 59 | Open, draft, mergeable | Run 44473804794 pending on exact head `f1e7e42421d4b197988dfabddc0e7b63f95eeafa`; one pending job, no test steps started | Blocked: no Rust build/test/Clippy evidence, Cargo.lock not regenerated; microphone adapter tests are written but not run |
| Brightdesk-Sheets #35 | 251 | Open, draft, mergeable | Run 43633407239 failed on exact head; 369 tests: 344 passed, 21 failed, 4 skipped | Not ready: failures include XLSX import/export and round trips, table/range validation, selection after filtering, undo/redo and worksheet shortcut tests |
| Brightdesk-Pages #63 | 140 | Open, draft, mergeable | Run 43633057355 failed on exact head; 305 tests: 299 passed, 2 failed, 4 skipped | Not ready: two assertions in `tests/pages-outline-styles.test.js` disagree with current paragraph-style/ribbon declarations; inspect code and test intent before fixing |
| Brightdesk-Decks #34 | 350 | Open, draft, mergeable | Two current-head Actions records returned as cancelled | Not verified: feature tests and running Electron visual review are still outstanding |
| Brightdesk-suite #116 | 24 | Open, non-draft, mergeable | Four exact-head checks created on `8db1af6901b42a6fc20c757108d9dc164db2b7d2`; three queued and Suite CI pending | Not verified: Suite self-hosted runner remains unavailable; current-head screenshots are not captured/reviewed |
| Brightdesk-AI #33 | 131 | Open, non-draft, mergeable | Four exact-head checks on `f839b0aff227c7fb1f1954bab5eefc233c5df00a`; three queued and ecosystem audit pending | Audit report committed; checks not yet complete. Portfolio Rust matrix is gated by missing dedicated GitHub App credentials |

“Commits ahead” is the GitHub base/main comparison at the time checked. A large count is not itself a measure of code quality or readiness.

## Verified test failure details

### Brightdesk-Sheets PR #35

The exact-head workflow completed dependency-lock verification, `npm ci`, and the package licence check successfully. The `npm test` step failed:

- 369 tests total; 344 passed, 21 failed, 4 skipped.
- Failures span worksheet XLSX import/export and round-trip behaviour, named table validation/styles, identifier precision/text preservation, formula export, selection restoration, undo/redo, keyboard shortcuts and table-range rejection.
- Installer and release jobs were skipped because the test job failed; no installer result is claimed.

These failures require code/test investigation on the feature branch; this PR should remain draft and unmerged.

### Brightdesk-Pages PR #63

The exact-head workflow completed checkout and dependency installation. The `npm test` step failed:

- 305 tests total; 299 passed, 2 failed, 4 skipped.
- `Pages Home ribbon exposes real paragraph style commands` expected a literal Title style object in `src/app.js`.
- `Pages Design ribbon offers selectable local style sets and watermark controls` expected an exact tab-list literal in `src/app.js`.
- Installer and release jobs were skipped; no installer result is claimed.

The failing assertions may be stale source-shape checks or may expose wiring regressions. Inspect the actual implementation and intended user behaviour before changing either the tests or code.

## Cross-repository blockers and dependencies

1. **Dedicated GitHub App for Brightdesk-AI cross-repository Actions:** PR #33's portfolio Rust validation fails closed until the owner configures the dedicated App client ID and private key as documented in `docs/ECOSYSTEM_AUDIT_APP_SETUP.md`. Never paste the private key into ChatGPT, source, PRs or logs; do not substitute a broad personal access token.
2. **Printing platform coverage:** GitHub Actions verifies macOS and hardware-free Node.js coverage only. CircleCI Free must execute native Windows compile/smoke and Linux CUPS discovery checks before PR #2 can be accepted.
3. **Voice toolchain:** PR #30 requires approved Rust 1.99.1 and Cargo to regenerate Cargo.lock and run formatting, compilation, tests and Clippy. A pending workflow with no job steps is not verification.
4. **Suite runner and screenshot evidence:** PR #116 needs its private Mac runner available; current-head automated captures and visual inspection remain outstanding.
5. **Shared spelling integration:** Common-Libs PR #5 depends on Engine native module packaging and subsequent product-by-product adoption. A green adapter test does not mean the ten products are migrated.

## Audit priority order

1. Resolve external CI prerequisites that block meaningful verification: GitHub App configuration, CircleCI repository connection and the private Mac runner availability.
2. Repair the failing Sheets and Pages exact-head test suites before requesting further review.
3. Resume Rust validation for Engine and Voice with the approved toolchain; do not fabricate a Cargo lockfile or claim unrun tests.
4. Continue Decks real test execution and visual verification.
5. Integrate shared Common-Libs spelling support one product at a time with exact pinned provenance and Unicode/platform regression tests.
6. Keep every change on its review branch until exact-head evidence passes; only then consider an explicitly scoped merge to `main`.

## Limits

This snapshot is not a full review of every open PR in the 27-repository portfolio. It prioritises the largest or most cross-cutting current implementation branches and the known release/verification blockers. A complete PR-by-PR review still needs to inspect the remaining open PRs, dependencies, workflows and current heads.

No merge, release, visibility change, permission change, credential change or external CI configuration change was performed.
