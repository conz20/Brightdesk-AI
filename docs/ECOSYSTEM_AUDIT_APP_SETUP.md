# Read-only GitHub App setup for the Brightdesk ecosystem audit

**Status:** The dedicated GitHub App configuration is not yet verified. The latest exact-head portfolio preflight confirmed that both `BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID` and `BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY` resolve to empty values in the repository Actions workflow context. The preflight stopped before token creation, repository checkout, or source validation. The private key's validity and the App installation permissions remain untested. The connected GitHub integration's installation listing does not identify an App by name and is not proof of the dedicated audit App's setup. The cross-repository audit must remain unverified until the dedicated App can mint a token and complete a successful live inventory.

## Purpose and permission boundary

The scheduled/manual ecosystem audit and the portfolio-validation workflow need read access to 26 private Brightdesk repositories. The portfolio workflow defines eight token-minting steps: one inside the 11-project product matrix and seven shared-repository jobs. Each matrix execution mints a separate short-lived token; each standalone shared-repository job mints its own token. Brightdesk-AI itself remains on the workflow-scoped `GITHUB_TOKEN`.

Create a dedicated GitHub App for this audit. Configure only:

- **Repository permission: Contents — Read-only**
- **Metadata — Read-only** (GitHub's required repository metadata permission)

Do not grant Contents write, Issues, Pull requests, Workflows, Administration, Actions, secrets, or other permissions. The installation must be limited to the following exact 26 repositories; do not select all repositories.

## Exact installation repository list

1. `Brightdesk-suite`
2. `Brightdesk-Pages`
3. `Brightdesk-Sheets`
4. `Brightdesk-Decks`
5. `Brightdesk-Notes`
6. `Brightdesk-Database`
7. `Brightdesk-Forms`
8. `Brightdesk-Lists`
9. `Brightdesk-Planner`
10. `Brightdesk-To-Do`
11. `Brightdesk-Workspace`
12. `Brightdesk-Design-System`
13. `Brightdesk-Fonts`
14. `Brightdesk-Localization`
15. `Brightdesk-Engine`
16. `Brightdesk-Common-Libs`
17. `Brightdesk-Common-Actions`
18. `Brightdesk-Developer-Tools`
19. `Brightdesk-Extensions`
20. `Brightdesk-Wiki`
21. `Brightdesk-Release-Tools`
22. `Brightdesk-Services`
23. `Brightdesk-Type-Preview`
24. `Brightdesk-Assets`
25. `Brightdesk-Printing`
26. `Brightdesk-Voice`

**Brightdesk-AI is deliberately excluded.** Its own repository requests are made with the workflow-scoped `GITHUB_TOKEN`, which already has `contents: read` for the current repository.

## Owner setup steps

1. Under the `conz20` GitHub account, create a dedicated GitHub App for the Brightdesk ecosystem audit.
2. Set repository permissions to **Contents: Read-only**. Leave every other permission at **No access** unless GitHub marks Metadata read as required/default.
3. Install the App on only the 26 repositories listed above. Do not select all repositories.
4. Generate an App private key. Treat the downloaded key as a secret: do not paste it into ChatGPT, an issue, a pull request, a log, or a repository file.
5. In the private `conz20/Brightdesk-AI` repository, open **Settings → Secrets and variables → Actions**:
   - Add `BRIGHTDESK_ECOSYSTEM_APP_CLIENT_ID` with the App's Client ID under either **Variables** or **Secrets**. The workflows accept either location; use the exact name.
   - Add the repository secret `BRIGHTDESK_ECOSYSTEM_APP_PRIVATE_KEY` with the complete private-key PEM contents.
6. Verify the App installation still covers exactly the 26 listed repositories and that its only repository permission is Contents: Read-only.

## Token lifecycle

Both workflows use the pinned `actions/create-github-app-token` action to exchange the App identity for short-lived installation tokens at job runtime. The scheduled audit creates one token for its read-only scan; the portfolio-validation workflow creates one token per product-matrix execution and per standalone shared-repository job, including Voice so private preflight requests and checkouts use the same least-privilege scope. Every request is restricted again to the same 26 repository names and to Contents: Read. The action revokes each token in its post-job cleanup by default; no token is committed, cached, or printed.

The auditor keeps two credentials separate:

- `GITHUB_TOKEN`: workflow-scoped read-only access to Brightdesk-AI itself.
- `BRIGHTDESK_ECOSYSTEM_READ`: the legacy cross-repository credential. It remains untouched, but these workflows no longer reference it.

The workflow does not fall back to a broad personal access token. If either App configuration value is missing, token creation fails and the audit does not proceed as if the inventory were complete. The Client ID may be stored as a repository variable or a repository secret; the private key must remain a secret.

## Existing secret and acceptance

The old repository secret `BRIGHTDESK_ECOSYSTEM_READ` is not deleted or changed by this work. Keep it untouched until the new workflow has passed a fresh exact-head audit and verified every repository. After that, the owner may remove the obsolete secret through GitHub Settings. This PR does not change repository settings, create/install the App, add secrets, or alter credentials.

A successful unit-test run validates the workflow contract; it does **not** prove that the App is installed or that live repository access works. The live audit is the acceptance test and must report all 27 repositories, with Brightdesk-AI checked through `GITHUB_TOKEN` and the other 26 through the App token.
