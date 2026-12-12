# Accessibility policy

Brightdesk-AI's interfaces, documentation, and engineering outputs should be understandable and usable by people with different access needs.

## Requirements

- Use semantic headings, descriptive link text, and meaningful labels.
- Ensure interactive controls are keyboard accessible and have visible focus.
- Do not communicate status, errors, or meaning through colour alone.
- Provide text alternatives for informative images and diagrams.
- Use readable contrast, typography, spacing, and plain language.
- Respect reduced-motion preferences where motion is present.
- Keep tables understandable and avoid using layout tables for ordinary prose.
- Make errors actionable and identify the affected task without exposing secrets or private data.

## Documentation

Use concise wording, explain unfamiliar terms, keep heading levels in order, and make links identify their destination. Do not rely on screenshots as the only explanation of a workflow.

## Review

Accessibility checks should be included when a change affects UI, interaction, diagrams, or documentation. Record checks that were skipped or could not be completed as unverified; do not claim conformance without evidence.

## egui work

Any egui experiment or integration must follow the same requirements. Accessibility support must be assessed against the actual widgets and interaction patterns used; do not assume that a framework capability automatically makes the application accessible.

## Scope

This policy applies to Brightdesk-AI itself. It does not make Brightdesk-AI a customer product or create a runtime dependency for customer applications.

**Maintained by Brightdesk.**
