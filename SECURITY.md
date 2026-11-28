# Brightdesk Security Policy

**Repository:** Brightdesk-AI  
**Classification:** Private internal engineering tooling  
**Access model:** Owner-only; no collaborator, bot, deploy key or external integration access without explicit owner approval.

## Supported versions

This repository is internal engineering tooling, not a customer product. Security fixes are assessed against the default `main` branch and the exact affected commit. Any separately deployed internal component must record its supported version and patch status in its own release record.

## Reporting a vulnerability

Do not publish vulnerability details, exploit steps, credentials, private data or unreleased security information in public issues, pull requests, discussions or commits.

- Keep reports within the existing owner-approved private channel.
- Do not copy private source, prompts, models, datasets, build output or sensitive diagnostic material to an unapproved external service.
- Use synthetic examples. Never attach personal information, customer files, credentials, tokens, signing keys or recovery codes.
- Do not assume a `SECURITY.md` file enables GitHub private vulnerability reporting; the feature must be enabled separately in repository settings.

No bug bounty or fixed response-time commitment is offered.

## Scope and data handling

This policy covers source code, model and tool integrations, prompts, datasets, dependencies, build and release workflows, secrets, repository configuration and any internal services.

Brightdesk customer products must remain local-first. Internal engineering tooling must not introduce unapproved customer-content uploads, telemetry, advertising, analytics or remote processing into a customer product.

## Response and handling

- Treat reports as confidential and restrict access to the project owner.
- Preserve only the minimum non-sensitive evidence needed to investigate.
- Revoke or rotate any credential that may have been exposed; removing it from a later commit is not sufficient.
- Review affected dependencies, workflows, model/tool boundaries and release artifacts where applicable.
- Record the affected component, fix commit and verification without retaining unnecessary sensitive material.
- Coordinate any disclosure only after the issue and fix have been assessed.

## Repository access

A report, issue, pull request, fork or contribution does not grant repository access. Brightdesk-AI remains private and owner-only. Do not add collaborators, bots, deploy keys, external applications or tokens without explicit owner approval for the exact access required.

## Release and provenance

Internal builds must be traceable to a source commit and reviewed dependency set. Keep signing keys, access credentials and recovery codes outside Git. A checksum is not a digital signature; do not claim authenticity verification unless the relevant signed artifact and verification process have been tested.
