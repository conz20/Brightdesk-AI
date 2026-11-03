# Brightdesk-AI

Brightdesk-AI is the private development and maintenance control plane for the Brightdesk ecosystem. It is not a customer application and must never be included in customer installers, app packages, update feeds, or telemetry.

## Fixed product scope

Brightdesk is limited to ten applications: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

Brightdesk-suite is the shared-suite repository, not an additional application. Do not create the four remaining application repositories until the owner has created or explicitly approved them.

## Current implementation status

The read-only Brightdesk-AI auditor is merged into `main`. It currently:

- Checks repository metadata, visibility, default branch, root entries, and approved application scope.
- Reads package manifests without executing application code.
- Reports declared package version, Node.js engine, lockfile presence, test/preflight/licence/lock-verification scripts, platform build and verification targets, and whether the release script may publish.
- Compares discovered test filenames with the package's declared test command, including automatic discovery, explicitly selected files, omitted files, and incomplete or unknown inventories.
- Preserves inaccessible and partial results instead of treating missing evidence as a pass.

The current `main` revision is `7c00831645d9c741d1b55bc202081214add7ce38`. The auditor's 17 unit tests passed under Node.js 24.22.2 in the isolated Brightdesk-Pages validation workflow on the feature commit merged into this revision. The test container used a read-only source mount, no network, dropped capabilities, no-new-privileges, and resource limits.

A read-only inspection verified metadata, package manifests, and root-directory listings for the seven existing suite/application repositories. See [the verified ecosystem audit](docs/ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md).

The four remaining application repository lookups returned HTTP 404. Treat them as not found/not accessible; do not create them automatically.

## What is and is not verified

The auditor inventories declarations and test-file selection. It does not execute application test scripts and therefore does not prove that application tests pass.

The manifest inventory reports declared build and verification commands. It does not prove that those commands succeed or that Windows, macOS, or Linux installers work.

The separate public Brightdesk-Pages maintenance controller can run read-only checks against the six existing private application/suite repositories and can build non-publishing candidate packages. Its GitHub App integration uses the `BRIGHTDESK_APP_ID` Actions variable and `BRIGHTDESK_APP_PRIVATE_KEY` Actions secret in Brightdesk-Pages, then mints a short-lived per-repository token with Contents: Read-only permission. The owner has completed the repository Actions-settings step; successful private-project access still needs to be confirmed by a completed workflow run.

The Brightdesk-AI validation workflows in Brightdesk-Pages were found to reference older auditor commits. Their pins are being updated to the current `main` revision. Do not claim the latest revision has passed that workflow until its post-merge run is successful.

No application feature, full source review, dependency audit, accessibility audit, actual app test run, installer installation, first launch, upgrade, uninstall, rollback, or public release is proven by the read-only auditor.

## Safety

Brightdesk-AI is private. Its source, prompts, private reports, credentials, and internal instructions must never appear in public app repositories, installers, update feeds, customer telemetry, or release artifacts.

The auditor is read-only. It cannot write to application repositories, create repair branches, open or merge repair pull requests, publish releases, or change repository settings. Any future repair capability must be isolated, separately permissioned, tested, and reviewed. The owner retains approval of merges, releases, permissions, and repository changes.

Use a dedicated GitHub App and short-lived, least-privilege tokens. Do not introduce a broad personal access token. The public Brightdesk-Pages controller must not publish private source, raw private logs, or private build artifacts.

Customer-facing applications must work independently of Brightdesk-AI. No customer should need an AI account, subscription, model provider, private AI service, or Brightdesk-AI credential to use Brightdesk.

## Availability

Scheduled workflows are best-effort, not an always-on service. GitHub may delay, limit, or fail jobs. A continuously running worker requires separately approved hosting and operating costs.

The public maintenance controller runs on GitHub-hosted runners and is intended to avoid relying on the failing private-repository runner path. It still needs successful workflow evidence after its credentials are configured. No paid AI API, paid AI key, paid runner, or paid overage is part of the current design.

## Next development stage

Stage 3 is the quality and research engine. Its next work is to inspect each existing repository's CI workflows and security controls, compare declared test coverage with actual workflow execution, review dependency and licence evidence, and record platform build results. Detailed scope and acceptance criteria are in [the Stage 3 quality-engine plan](docs/STAGE_3_QUALITY_ENGINE_PLAN.md).

The current sequence and completion gates are maintained in [the implementation roadmap](docs/IMPLEMENTATION_ROADMAP.md).
