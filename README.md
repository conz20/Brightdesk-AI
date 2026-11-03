# Brightdesk-AI

Brightdesk-AI is the private development and maintenance control plane for the Brightdesk ecosystem. It is not a customer application and must never be included in customer installers, app packages, update feeds, or telemetry.

## Fixed product scope

Brightdesk is limited to ten applications: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do, and Workspace.

Brightdesk-suite is the shared suite repository, not an additional application. Do not create the four remaining application repositories until the owner has created or explicitly approved them.

## Current implementation status

The corrected read-only repository inventory is in draft PR #6. It includes six unit tests and a scheduled/manual GitHub Actions workflow. It is not active on main until the PR is reviewed and merged, and the workflow has not yet passed on GitHub Actions.

The inventory distinguishes inaccessible repositories, partial content access, and repositories that have not been created. It does not inspect full source trees or prove that application features, builds, installers, uninstallers, upgrades, or releases work.

## Safety

The first stage cannot write to application repositories, create repair branches, merge changes, publish releases, or change repository settings. The AI source, prompts, private reports, and credentials remain private. Customer-facing applications must work independently of Brightdesk-AI.

The workflow uses read-only permissions and pinned GitHub Actions. Cross-repository access is optional and must use a dedicated, narrowly scoped GitHub App installation token. Do not add a broad personal access token.

## Availability

Scheduled workflows are best-effort, not an always-on service. GitHub may delay, limit, or fail jobs. A continuously running worker requires separately approved hosting and operating costs.
