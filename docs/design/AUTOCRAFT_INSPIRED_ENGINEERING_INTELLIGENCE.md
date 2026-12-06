# AutoCraft-informed engineering intelligence

**Status:** Proposed Brightdesk-AI architecture; documentation only.  
**Assessment date:** 3 December 2026 (Australia/Sydney).  
**External reference inspected:** `storytold/autocraft`, default branch `main`, commit `2260dd1059190ad4b95806204b4bcc0f0c6fec22`.  
**Brightdesk base inspected:** `conz20/Brightdesk-AI` `main` at `cceb593a7f76cfeb3d90498688867c2a0d2131ad`.

## Decision

Build a Brightdesk-owned engineering-intelligence layer inside **Brightdesk-AI**. Learn from AutoCraft's backlog mirror, classification, priority, similarity, resumable work journal, explicit state model, and central write gate. Do **not** install, fork, vendor, or make AutoCraft a runtime dependency.

This is an extension of Brightdesk-AI's existing private engineering control plane, not a new customer product, public service, or separate agent platform. The ten-product Brightdesk catalogue and all existing repository roles remain unchanged.

The first implementation must be read-only. Any later source proposal or GitHub mutation is a separately gated capability, not an automatic consequence of triage.

## Why this is the right fit

Brightdesk-AI already contains important foundations:

- `scripts/audit.mjs` and its audit helpers provide read-only repository inventory and test-coverage inspection.
- `scripts/develop.mjs` accepts a bounded allowlist of repository-relative source paths, blocks protected paths and symlinks, caps source context, and returns a model-generated proposal. It does not change files or execute commands.
- `scripts/collaborate.mjs` and the collaboration runtime provide provider-neutral, opt-in model collaboration with provenance and policy checks.
- The Rust Node-API engine provides bounded source processing, vector normalization, cosine similarity, and stable ranking. It does not generate semantic embeddings or call models.
- Existing security, portfolio-boundary, evidence-verification, and release-readiness rules already define the necessary trust boundaries.

The missing capability is an evidence-backed portfolio work index that connects repository facts to a sensible order of work and preserves progress without taking authority away from the owner.

## AutoCraft findings

The inspected AutoCraft revision describes a pipeline that syncs GitHub issues and pull requests, classifies and prioritises them, proposes duplicate groups, tracks work through durable states, runs bounded work sessions, checks changes through a central GitHub-write gate, and asks a maintainer when a decision is required.

Its useful engineering ideas are:

1. A single normalised record for each issue or pull request.
2. One explicit state and a visible next action for every tracked work item.
3. Classification and priority as separate, explainable decisions.
4. Duplicate detection as evidence for a human, not an automatic close operation.
5. Durable checkpoints so interrupted work can resume safely.
6. A single audited boundary for any future repository write.
7. Fresh live-state checks immediately before acting on an older mirrored record.

The inspected AutoCraft package declares `MIT OR Apache-2.0`; a separate `LICENSE-brand.txt` excludes the ArtCraft marks. This proposal copies no source code, assets, prompts, UI, or branding. If code reuse is ever considered, the exact files, all transitive dependencies, notices, licence obligations, and excluded assets must be reviewed independently before copying anything.

## Brightdesk design

### 1. Repository scope and source of truth

- Read the current owner-approved Brightdesk repository inventory and repository-specific instructions. Do not maintain a second manually edited repository allowlist inside this feature.
- Work only on repositories already approved for the relevant read operation.
- Distinguish the 28 working-source repositories from Brightdesk-Archives, which is recovery infrastructure and is not an ordinary development backlog.
- Preserve roles: Brightdesk-AI is internal tooling; the Suite is shared desktop infrastructure; exactly ten applications are customer products; Wiki, Services, Resource-Delivery, Type-Preview, Printing, Voice, Assets, Fonts, and Archives retain their existing roles.
- GitHub remains the source of truth for issues, pull requests, commits, reviews, labels, and checks. The intelligence layer is a derived index, never a replacement for GitHub or Project #4.
- A missing, inaccessible, archived, renamed, or partially read repository must be reported as incomplete. Never silently omit it or count it as clean.

### 2. Read-only work-item mirror

A work item should have a stable identity based on repository owner/name, item kind, and GitHub number/node ID. Capture only fields needed to plan work:

- repository identity and role;
- issue or pull-request kind, number, URL, title, state, labels, milestone, author, and timestamps;
- PR head/base refs and SHAs, changed-file count, review decision, and check summary where available;
- linked issue/PR relationships and explicit closing references;
- source revision, fetch time, completeness, and any API error/rate-limit state.

Do not store credentials, workflow secrets, customer documents, or unnecessary full source snapshots. Private issue and PR content stays within approved private Brightdesk execution boundaries. Process only the minimum text required for local classification and similarity; store hashes and derived features where possible. Do not publish private titles, bodies, diffs, embeddings, or diagnostic excerpts in public logs or artifacts.

Start with bounded, read-only GitHub API polling using the existing approved Reader identity and existing permission scopes. Do not add webhook permissions, OAuth sign-in, a new GitHub App, broader token scopes, or a continuously running server as part of this proposal.

Use pagination, rate-limit awareness, checkpoints, idempotent upserts, backoff, and explicit partial-result reporting. A sync run is complete only when every required page and repository has been accounted for.

### 3. Classification

Use a stable, versioned set of work types such as:

- bug;
- feature;
- documentation;
- test and verification;
- refactor and maintenance;
- security;
- release and packaging;
- infrastructure;
- needs-owner-decision;
- unknown.

Keep independent flags for security-sensitive, release-blocking, dependency-blocked, duplicate-candidate, and owner-decision-required work.

Classification must be advisory. Preserve human-authored labels and decisions. A model cannot downgrade a security concern, invent a verified root cause, or silently overwrite a maintainer's classification. Unknown or conflicting evidence stays unknown and is surfaced for review.

### 4. Explainable priority

Use a documented, deterministic baseline before optional model assistance. Rank work using observable evidence such as:

- security impact and potential data loss;
- customer release or installation blockers;
- failing required checks and blocked dependencies;
- regression severity and affected product breadth;
- age and time waiting for an external dependency;
- whether the item blocks another already-approved task.

Use an understandable P0–P4 scale, with the reason and source evidence shown beside every assigned level. Do not use popularity, comments, reactions, or model confidence as a substitute for impact. Do not let model output be the only basis for a priority.

A priority change must record the previous value, new value, ruleset version, evidence snapshot, timestamp, and whether a person confirmed it.

### 5. Duplicate and relationship detection

Generate candidates using exact normalised-title/body fingerprints and the existing Rust vector-similarity/ranking capability. Semantic candidates may use the existing opt-in local embedding provider only when that provider is available, locally executing, explicitly enabled, and validated for the current platform.

- Keep exact duplicates, probable duplicates, related work, superseding work, and dependency links distinct.
- Show why two items were grouped and let a person confirm or reject the relationship.
- Never auto-close an issue, mark a PR duplicate, remove a label, or discard an item because of similarity.
- Do not assume similarly named work in different product repositories is the same defect.
- Keep the lexical/evidence-based path usable when local embedding inference is unavailable.
- Do not send private issue text or PR diffs to Gemini or any other remote model. Existing remote collaboration is public-data-only; private source remains local unless the owner approves a separate data-handling decision.

### 6. Work states and resumability

Use a small, documented state machine:

| State | Meaning |
| --- | --- |
| Discovered | Read from GitHub, not yet triaged |
| Triaged | Type and evidence-backed priority recorded |
| Ready | Dependencies and scope are sufficiently clear |
| In progress | A person or explicitly approved task is working |
| Blocked | Waiting for a named external event or dependency |
| Needs owner decision | One clearly stated decision is required |
| Proposal ready | A bounded change or review proposal exists |
| Verification pending | Required exact-head checks have not completed |
| Verified | Required checks passed on the exact recorded revision |
| Done | The owner-confirmed completion condition is met |
| Closed upstream | GitHub reports the issue/PR closed or merged; retain its history |

Every blocked or waiting record must name what event will wake it. A restart must not create duplicate work or lose the last durable checkpoint. State transitions must be validated and idempotent. Keep source status and Brightdesk workflow status as separate fields.

Storage choice is deliberately deferred to a small implementation ADR. Reuse an existing approved store if one is present; otherwise compare Node's built-in capabilities with a minimal local-only journal. Do not import AutoCraft's Kysely/PostgreSQL stack, introduce a hosted database, or add a dependency merely to mirror its implementation.

### 7. AI assistance and execution boundary

- Deterministic code owns repository scope, permission checks, state transitions, limits, provenance, and acceptance rules.
- Models may suggest summaries, classifications, risk explanations, review findings, and next actions. Their outputs are untrusted proposals.
- Use local models for private source and private issue text only after platform-specific execution has been verified. The current local Qwen and embedding adapters are opt-in; their live availability must not be assumed.
- Gemini's existing adapter is for public data only. No private Brightdesk source, private issue body, private report, customer text, credential, or secret may be sent to it.
- Keep the current bounded development contract: exact approved source paths, source-size limits, protected-path exclusions, integrity checks, and proposal output. Do not grant model sessions shell access, repository credentials, workflow credentials, or unrestricted network access.
- A task must have an explicit scope, permitted files, allowed checks, timeout/resource limits, input hash, and stop conditions.

### 8. GitHub write boundary

No GitHub writes are part of the initial implementation. The first release of engineering intelligence is read-only.

Any later write capability must be separately designed and reviewed. If approved, it must:

- use one central write module and one auditable policy gate;
- require explicit owner approval for the exact repository, item, operation, and source revision;
- use the narrowest short-lived repository-scoped credential available;
- re-read live item state and head SHA immediately before a write;
- refuse stale approvals, unexpected head changes, protected-path changes, missing checks, incomplete inventory, or a scope mismatch;
- create an isolated branch and draft PR only where specifically authorised;
- record who authorised it, what was attempted, the exact refs/SHAs, result, and audit correlation ID;
- never merge the agent's own PR, self-approve, modify branch protection, change repository permissions/secrets, publish releases, or write to Project #4 without a separate explicit owner approval.

There is no AutoCraft-style automatic merge rule in Brightdesk. Green checks are necessary evidence, not authority to merge.

### 9. Reporting and dashboard

Start with a private, machine-readable report and a concise Markdown summary that can be inspected in Brightdesk-AI. Include:

- inventory coverage and inaccessible repositories;
- totals by repository, product/role, type, priority, and state;
- top blockers with evidence and dependencies;
- duplicate candidates with confidence and reasons;
- stale or waiting work and the event that will unblock it;
- exact source SHAs, fetch timestamps, model/provider provenance, and verification status.

Do not build a separate hosted dashboard, public status page, Discord bot, OAuth login, or customer-facing UI in the first phase. A visual interface can be considered only after the underlying model is tested and its private-data boundary is proven.

## Rollout and exit criteria

### Phase 0 — architecture and threat model

- [x] Inspect AutoCraft's current README, manifest, licence notices, pipeline, mirror, repository tracking, runner, workspace, and GitHub write gate.
- [x] Compare the inspected design with Brightdesk-AI's README, agent instructions, security policy, trust-boundary docs, collaboration contract, Rust contract, and current open PRs.
- [x] Record the adopt/adapt/reject decision in this document.
- [ ] Owner review this proposed architecture before implementation.

### Phase 1 — read-only inventory and mirror

- [ ] Use only the approved repository inventory and current Reader permissions.
- [ ] Prove complete pagination and clear handling of inaccessible/renamed repositories, secondary limits, retries, and interrupted runs.
- [ ] Build idempotent item records with source timestamps and SHA provenance.
- [ ] Demonstrate that a repeated sync produces no duplicate items or false status changes.
- [ ] Keep all Project #4 access and writes out of scope.

### Phase 2 — deterministic intelligence

- [ ] Add unit-tested classification and transparent P0–P4 scoring.
- [ ] Add exact/lexical duplicate candidates and relationships.
- [ ] Add optional local vector candidates with bounded dimensions and candidate counts.
- [ ] Demonstrate stable output when no model or embedding provider is available.
- [ ] Confirm human decisions and GitHub labels are never overwritten.

### Phase 3 — durable work ledger

- [ ] Select and document the local storage design before adding dependencies.
- [ ] Enforce valid state transitions, idempotency, and durable checkpoints.
- [ ] Test restart, partial sync, interrupted classification, repeated events, and stale snapshots.
- [ ] Ensure private data is not written to public logs, workflow artifacts, or external providers.

### Phase 4 — bounded AI proposals

- [ ] Connect triage output to the existing collaboration/development contracts without bypassing their data-class controls.
- [ ] Test prompt-injection resistance using synthetic malicious issue text and repository files.
- [ ] Keep code changes as proposals; require explicit approval before creating any branch or PR.
- [ ] Keep all agent self-merge, self-approval, release, permissions, and Project #4 operations disabled.

### Phase 5 — qualification

- [ ] Run Node.js tests on the exact branch head.
- [ ] Run Rust formatting, Clippy, Rust workspace tests, native build, and native-required tests where source code changes require them.
- [ ] Validate the approved local-model path on each platform before claiming it is portable.
- [ ] Run a complete read-only portfolio test and report every repository as passed, failed, partial, skipped, or unavailable.
- [ ] Verify privacy, audit, rate-limit, retry, and recovery behaviour.
- [ ] Update README and SECURITY when implementation, test, UI, asset, configuration, dependency, packaging, or workflow files change.

## Explicit non-goals

This work does not:

- create an eleventh Brightdesk product or change the ten-product catalogue;
- install AutoCraft or make it a Brightdesk dependency;
- copy AutoCraft code, prompts, UI, trademarks, brand assets, or product identity;
- add Claude CLI, paid APIs, hosted AI, subscriptions, paid runners, or metered services;
- add GitHub OAuth, customer sign-in, Discord, telemetry, analytics, or customer-content uploads;
- create a continuously running server or require the owner's MacBook to remain online;
- broaden GitHub App permissions, expose private repository data, or use public logs for private diagnostics;
- automatically close duplicates, assign work as done, merge PRs, publish releases, or modify Project #4;
- change any customer application, installer, update feed, or runtime dependency.

## Reference

- AutoCraft repository: https://github.com/storytold/autocraft
- Inspected AutoCraft commit: https://github.com/storytold/autocraft/commit/2260dd1059190ad4b95806204b4bcc0f0c6fec22
- AutoCraft README: https://github.com/storytold/autocraft/blob/main/README.md
- AutoCraft pipeline design: https://github.com/storytold/autocraft/blob/main/docs/pipeline.md
- AutoCraft operations guide: https://github.com/storytold/autocraft/blob/main/docs/operations.md
- Brightdesk-AI current instructions: `AGENTS.md`
- Brightdesk-AI trust boundary: `docs/INTEGRATION_AND_TRUST_BOUNDARIES.md`
- Brightdesk-AI security/autonomy: `docs/SECURITY_AND_AUTONOMY.md`
- Brightdesk-AI collaboration: `docs/MULTI_AI_COLLABORATION.md`
- Brightdesk-AI Rust contract: `docs/RUST_MODEL_INTEGRATION.md`
