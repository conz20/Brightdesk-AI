# Brightdesk-AI

Brightdesk-AI is the private development and maintenance control plane for the Brightdesk ecosystem. It is not a customer application and must never be included in customer installers, app packages, update feeds, or telemetry.

## Fixed product scope

Brightdesk is limited to ten applications: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

Brightdesk-suite is the shared-suite repository, not an additional application. Do not create the four remaining application repositories until the owner has created or explicitly approved them.

## Current implementation status

The corrected read-only repository auditor is merged into `main`. Its six unit tests passed under Node.js 24.22.2 through the isolated validation workflow in Brightdesk-Pages.

A read-only GitHub inspection also verified metadata, package manifests, and root-directory listings for the seven existing suite/application repositories. See [the verified ecosystem audit](docs/ECOSYSTEM_REPOSITORY_AUDIT_2026-11-03.md).

The four remaining application repository lookups returned HTTP 404. Treat them as not found/not accessible; do not create them automatically.

## What is and is not verified

The auditor inventories approved repository metadata and root entries. It does not inspect full source trees or prove that application features, tests, builds, installers, uninstallers, upgrades, or releases work.

The direct private-repository GitHub Actions job has been failing before runner assignment. The successful isolated public-runner job proves the six unit tests pass on Node.js 24.22.2; it does not prove the private scheduled inventory workflow has run or produced an artifact.

## Safety

The first stage is read-only. It cannot write to application repositories, create repair branches, merge changes, publish releases, or change repository settings. The AI source, prompts, private reports, and credentials remain private. Customer-facing applications must work independently of Brightdesk-AI.

The workflow uses read-only permissions and pinned GitHub Actions. Cross-repository access is optional and must use a dedicated, narrowly scoped GitHub App installation token. Do not add a broad personal access token.

## Availability

Scheduled workflows are best-effort, not an always-on service. GitHub may delay, limit, or fail jobs. A continuously running worker requires separately approved hosting and operating costs.
