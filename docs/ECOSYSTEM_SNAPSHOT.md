# Brightdesk ecosystem snapshot

Observed through the connected GitHub account on 2026-11-03. This is a repository inventory, not a claim that the applications are release-ready.

| Repository | Visibility | Default branch | Status |
|---|---|---|---|
| Brightdesk-AI | Private | main | Private agent foundation |
| Brightdesk-suite | Private | main | Suite repository exists |
| Brightdesk-Pages | Public | main | App repository exists |
| Brightdesk-Sheets | Private | main | App repository exists |
| Brightdesk-Decks | Private | main | App repository exists |
| Brightdesk-Notes | Private | main | App repository exists |
| Brightdesk-Database | Private | main | App repository exists |
| Brightdesk-Forms | Private | main | App repository exists |
| Brightdesk-Lists | Not found | — | Not created/visible yet |
| Brightdesk-Planner | Not found | — | Not created/visible yet |
| Brightdesk-To-Do | Not found | — | Not created/visible yet |
| Brightdesk-Workspace | Not found | — | Not created/visible yet |

The repository root listings for the eight existing repositories were readable by the connected GitHub integration during this inspection. This integration access is separate from the credentials available to GitHub Actions workflows. The public Pages repository and the private repositories are all visible to the connected integration; this does not automatically provide runner credentials to the private agent.

All seven existing app/suite package manifests inspected report Node.js 24.22.2 and version 0.1.0. The repositories contain Electron build scripts and test scripts, but this metadata alone does not prove that builds, installers, application features, or cross-platform runtime behaviour pass.

The existing application repositories contain similarly named project files and broad build/test scripts. A later audit must compare their actual source trees, package manifests, lockfiles, test coverage, app identity, and release workflows before declaring them independent, complete, or ready for release.

## Current AI runtime status

The repository auditor is proposed in PR #3. It is not merged or active on the default branch. Its first GitHub Actions pull-request run failed before any job steps started; the run had no assigned runner. The exact failure message still needs to be inspected in GitHub Actions.

The current auditor requires a repository secret named `BRIGHTDESK_ECOSYSTEM_READ` to inspect private repositories from a GitHub Actions runner. The connected GitHub integration can currently read the existing repositories, but its credentials are not automatically available to GitHub Actions.

## Next audit requirements

1. Resolve GitHub Actions runner availability and get the unit-test job to start.
2. Validate the auditor in GitHub Actions and review the generated inventory report.
3. Set up a dedicated GitHub App with least-privilege installation access; use a read-only token for inventory before enabling any write capability.
4. Compare actual source trees, workflows, dependency health, licences, tests, and release checks across all existing repositories.
5. Keep repair work on isolated branches and use draft pull requests. No self-merging or automatic production releases.
