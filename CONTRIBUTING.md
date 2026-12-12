# Contributing to Brightdesk-AI

Thank you for helping improve Brightdesk-AI. This file is the dedicated contribution guide linked from the repository's root README.

Brightdesk-AI is Brightdesk's **private engineering and development tool**. It supports read-only portfolio inspection, bounded code intelligence, optional AI collaboration, testing, and structured development proposals. It is not a customer product, and it must never become a required runtime dependency for the Brightdesk Suite or any of the ten customer applications.

This guide applies **only to the Brightdesk-AI repository**. It does not authorise changes to other Brightdesk repositories, Project #4, credentials, repository settings, releases, or customer software. Any separately authorised cross-repository inspection or automation must use the exact approved 29-repository Brightdesk allowlist; unrelated repositories and non-Brightdesk projects are out of scope.

## What you can contribute

- **Portfolio inspection:** improve read-only repository discovery, inventory accuracy, evidence collection, and clear reporting of incomplete access or missing files.
- **Code intelligence:** improve bounded Rust/Node-API analysis, provider-supplied vector handling, and the JavaScript fallback while keeping inputs and outputs within documented limits.
- **AI collaboration:** improve optional provider adapters, request validation, safe error handling, and transparent reporting when a provider is unavailable. Model output must remain advisory.
- **Development proposals:** improve task intake, evidence-backed recommendations, and reviewable change proposals. A proposal is not permission to apply a change.
- **Tests and reliability:** add regression tests, improve deterministic checks, and make failures easier to understand without exposing private source or credentials.
- **Documentation and security:** keep the README, architecture documents, setup instructions, and `SECURITY.md` aligned with the actual implementation and its trust boundaries.

## Before you start

1. Read [AGENTS.md](AGENTS.md), [SECURITY.md](SECURITY.md), and the relevant design documents.
2. Check the current implementation and open pull requests so that you do not duplicate work or describe a proposal as an active feature.
3. Keep the change focused. Explain the problem, intended behaviour, affected files, and any security or permission implications.
4. Follow more specific repository instructions if they differ from this overview.

## Contribution process

1. **Create a dedicated branch.** Do not commit directly to `main`.
2. **Make a focused change.** Avoid unrelated cleanup or broad changes that make review harder.
3. **Add or update tests.** Cover changed behaviour and relevant failure cases.
4. **Run the relevant checks.** Report the exact commit SHA, commands, and results. Clearly identify checks that were skipped, unavailable, partial, pending, or failed.
5. **Update documentation.** Update `README.md` when capabilities, commands, setup, limitations, or verification status change. Update `SECURITY.md` in the same pull request whenever security behaviour, permissions, credentials, data handling, or trust boundaries change.
6. **Open a pull request to `main`.** Explain the change, why it is needed, how it was tested, and any remaining limitations.
7. **Wait for owner review.** Do not merge or carry out privileged actions without the repository owner's approval.

## Pull request checklist

- [ ] The change follows `AGENTS.md` and preserves Brightdesk-AI's private, engineering-only role.
- [ ] The scope is focused and does not introduce a customer-facing product or runtime dependency.
- [ ] Relevant tests and checks have been run against the exact proposed commit.
- [ ] Results distinguish passed checks from skipped, pending, unavailable, partial, or failed checks.
- [ ] `README.md` and, where applicable, `SECURITY.md` are updated.
- [ ] No secrets, private source, customer content, or sensitive diagnostics are included in logs, artifacts, or public discussion.
- [ ] New permissions, external services, data flows, and cross-repository write behaviour are clearly identified.

## Security, access, and approval boundaries

- Cross-repository inspection is **read-only by default** and must use the approved repository allowlist.
- Do not add broad personal access tokens, generic credential fallbacks, or wider permissions as a convenience.
- Do not send private source, customer content, credentials, or sensitive logs to external providers or public artifacts.
- AI-generated results and development proposals are advisory. They do not authorise code changes, merges, releases, or board updates.
- Changes to credentials, GitHub permissions, repository settings, workflow triggers, runner configuration, or Project #4 write behaviour require explicit owner approval.
- Do not make changes to other Brightdesk repositories as part of a Brightdesk-AI contribution unless the owner has separately authorised the exact task and scope.
- Brightdesk-AI must not become a customer application runtime dependency or introduce customer accounts, telemetry, advertising, cloud synchronisation, or customer-document uploads.

## What a good contribution looks like

A good contribution is small enough to review, has a clear reason, includes reproducible test evidence, updates the right documentation, and preserves the security and product boundaries above. Be honest about limitations; never describe planned, partial, skipped, or unverified work as complete.

For the current portfolio role, implementation status, and verification evidence, see the [Brightdesk-AI README](README.md).