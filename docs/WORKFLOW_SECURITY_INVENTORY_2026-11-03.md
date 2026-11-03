# Brightdesk GitHub Actions workflow inventory

**Initial inspection:** 2026-11-03  
**Scope:** The seven existing suite/application repositories: Brightdesk-suite, Brightdesk-Pages, Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, and Brightdesk-Forms.  
**Method:** Read-only GitHub Contents API reads of the `.github/workflows/` directory and each listed workflow file on its `main` branch. No workflow was executed or changed during this inspection.

## Inventory summary

| Repository | Workflow files | Immutable action references | Mutable action references | Notes |
|---|---:|---:|---:|---|
| Brightdesk-suite | 7 | 0 | 26 | All seven files use major-version action tags such as `@v4` or `@v2`. |
| Brightdesk-Pages | 4 | All | 0 | Includes private AI validation and read-only private maintenance controller workflows. |
| Brightdesk-Sheets | 1 | All | 0 | Product installer workflow. |
| Brightdesk-Decks | 1 | All | 0 | Product installer workflow. |
| Brightdesk-Notes | 1 | All | 0 | Product installer workflow. |
| Brightdesk-Database | 1 | All | 0 | Product installer workflow. |
| Brightdesk-Forms | 1 | All | 0 | Product installer workflow. |
| **Total** | **16** | **All references outside Suite** | **26 in Suite** | Static inventory only. |

Every inspected workflow contains an explicit permissions declaration. No `pull_request_target` trigger was found in the 16 files.

## Findings

### WF-01 — Pin Brightdesk-suite Actions to immutable commit SHAs

**Priority:** Medium, configuration hardening.

At the time of the initial inspection, all 26 external action references in the seven Brightdesk-suite workflow files used mutable major-version tags. This included:

- `actions/checkout@v4`
- `actions/setup-node@v4`
- `actions/upload-artifact@v4`
- `actions/download-artifact@v4`
- `softprops/action-gh-release@v2`

The other nine workflow files across Brightdesk-Pages and the five individual application repositories already pin their action references to 40-character commit SHAs.

Recommended immutable refs, resolved from the corresponding upstream major-version Git references on 3 November 2026 and already used by the Brightdesk-Pages workflows:

| Action | Version | Commit SHA |
|---|---|---|
| actions/checkout | v4 | `11d5960a326750d5838078e36cf38b85af677262` |
| actions/setup-node | v4 | `49933ea5288caeca8642d1e84afbd3f7d6820020` |
| actions/upload-artifact | v4 | `ea165f8d65b6e75b540449e92b4886f43607fa02` |
| actions/download-artifact | v4 | `d3f86a106a0bac45b974a628896c90dbdf5c8093` |
| softprops/action-gh-release | v2 | `3bb12739c298aeb8a4eeaf626c5b8d85266b0e65` |

Pinning these exact version commits improves reproducibility and reduces exposure to a mutable tag being moved. It does not replace reviewing upstream action changes or keeping dependencies updated.

**Remediation status:** Completed in [Brightdesk-suite PR #29](https://github.com/connormolloy12/Brightdesk-suite/pull/29), merged as commit `61be8535b7d2222de4b483f3843fc02de6cfccf7`. Re-reading all seven Suite workflow files from `main` confirmed that all 26 references are now pinned to 40-character SHAs and no mutable action references remain. Issue #28 is closed.

### WF-02 — Keep write permissions narrow in generated-file workflows

**Priority:** Low, least-privilege improvement.

At the initial inspection, Brightdesk-suite `.github/workflows/generate-lockfile.yml` and `.github/workflows/generate-third-party-notices.yml` each declared `contents: write` at workflow scope. Each had one job, and that job needed to commit the generated lockfile or notice file. No pull-request trigger was configured for either workflow.

The current behavior was narrowed in [Brightdesk-suite PR #29](https://github.com/connormolloy12/Brightdesk-suite/pull/29): both workflows now use workflow-level `contents: read` and job-level `contents: write` only on the job that commits the generated file. The existing path filters were preserved.

### WF-03 — Release publishing gates are present

**Status:** Positive control observed.

The inspected installer workflows separate build/verification from the publish job:

- Brightdesk-suite `build-release.yml` publishes only on `workflow_dispatch` when `publish_release == true`.
- Brightdesk-Pages `desktop-installers.yml` uses a separate publish job gated by the manual `publish_release` input.
- The Sheets, Decks, Notes, Database, and Forms installer workflows gate publishing on a manual dispatch with both `publish_release == true` and `build_installers == true`.

The write permission is scoped to the publish job rather than granted to all build jobs in these workflows. No automatic release publication was identified in the inspected YAML.

### WF-04 — Private maintenance credentials remain read-only

**Status:** Positive control observed.

The Brightdesk-Pages private maintenance controller declares `contents: read` and creates short-lived GitHub App installation tokens for one private repository at a time, requesting `permission-contents: read`. Its workflow does not request repository content write permission.

The dedicated Brightdesk-AI validation workflows also use short-lived, repository-scoped read-only tokens. The private test checkout is mounted read-only inside a network-disabled container, and raw private test output is withheld from public workflow logs and artifacts.

## Workflow files inspected

**Brightdesk-suite**
- `.github/workflows/build-release.yml`
- `.github/workflows/generate-lockfile.yml`
- `.github/workflows/generate-third-party-notices.yml`
- `.github/workflows/integration-ci.yml`
- `.github/workflows/lists-ci.yml`
- `.github/workflows/security-audit.yml`
- `.github/workflows/todo-ci.yml`

**Brightdesk-Pages**
- `.github/workflows/brightdesk-ai-test-coverage-validation.yml`
- `.github/workflows/brightdesk-ai-validation.yml`
- `.github/workflows/brightdesk-private-maintenance.yml`
- `.github/workflows/desktop-installers.yml`

**Brightdesk-Sheets, Brightdesk-Decks, Brightdesk-Notes, Brightdesk-Database, Brightdesk-Forms**
- Each contains `.github/workflows/product-installers.yml`.

## Limits and next actions

This is a static configuration inventory, not a complete security audit. It does not validate action source code, parse every YAML expression with a formal workflow parser, inspect organization-level rulesets, verify branch protection, or prove that the workflows behave as configured at runtime.

Next actions:

1. Restore private Suite runner allocation and re-run the changed workflow jobs. The post-merge attempts for lockfile generation, notices generation, security audit, and installer preparation all returned `runner_id: 0` with zero steps; see [issue #23](https://github.com/connormolloy12/Brightdesk-suite/issues/23).
2. Diagnose the Suite Linux `npm test` failure from public maintenance run [41608485072](https://github.com/connormolloy12/Brightdesk-Pages/actions/runs/41608485072), tracked in [issue #27](https://github.com/connormolloy12/Brightdesk-suite/issues/27), and rerun the private maintenance checks after a confirmed fix.
3. Verify the non-publishing Windows, macOS, and Linux candidate build matrix in a separate manual or scheduled run. The first trusted-push run skipped the Pages matrix, and the Suite installer job never reached a runner.
4. Keep installation, first-launch, upgrade, uninstall, accessibility, and release checks separate from source-build evidence.

No application source, workflow file, credential, repository setting, installer, or release was changed by this inventory.
