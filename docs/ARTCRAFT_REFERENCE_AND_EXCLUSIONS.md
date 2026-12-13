# External creative-software source review

**Source snapshot:** `storytold/artcraft`, tag `artcraft-v0.41.1`, commit `07ebde1454d4bc99f0d9add90618fb4d871f6b1d`.

## Brightdesk-AI boundary

Brightdesk-AI remains private engineering infrastructure. It is not a customer-facing AI feature, a customer product, or a runtime dependency for Suite or any of the ten desktop applications. This evaluation does not authorise ArtCraft provider integrations, hosted generation endpoints, customer-content uploads, account/session handling or any new AI runtime dependency.

## Source observations

The reviewed source is a creative IDE focused on image, video, 3D and related media workflows. The tagged tree contains one frontend application under `frontend/apps/artcraft`; linked companion applications mentioned in the upstream README are not part of this repository tag and have not been treated as transferred source.

The repository also contains a large hosted-service integration layer, including:
- generated API clients and service response schemas under `crates/api_clients/`;
- provider routing and generation request builders under `crates/api_clients/artcraft/artcraft_router/`;
- session and service-wire code under `artcraft-native/src/backend/`;
- hosted job submission, polling and worker logic under provider job modules;
- remote media links and thumbnail/cache paths.

These are documented for exclusion, not adoption. The source review selected only local, framework-neutral utility ideas where a clear Brightdesk owner exists.

## Reuse already routed elsewhere

- Shared physical-key matching, binding formatting and local playback coordination belong to Brightdesk-Common-Libs; the Brightdesk adaptations and MIT attribution are recorded there.
- The general command/undo/redo and grouped-command pattern is in review for Brightdesk-Common-Libs PR #24. It is not yet on `main` and no product adoption is claimed.
- Aspect-fit dimension planning is in review for Brightdesk-Engine PR #25. It is not yet on `main`; image decoding and resizing are not part of that change.
- Archivo, Geist Mono and Inter files are already in Brightdesk-Fonts. The Inter binary was verified byte-for-byte against the source file; the exact source OFL notice is retained separately.

## Explicit exclusions

Do not import ArtCraft branding, wordmarks, logos, provider marks, external generation services, authentication/session cookies, cost estimates, billing, job queues that poll remote services, CDN media caches, remote URLs, telemetry, or third-party artwork/audio unless an individual licence and Brightdesk use case are separately cleared.

The upstream NOTICE explicitly identifies some bundled audio, meme/likeness, skybox and motion assets as outside its general code licence. Those files are not approved for Brightdesk use.

## Review rule

Brightdesk-AI may help inspect and route candidate source code, but it must not silently bulk-copy an upstream repository. Every proposed transfer must identify its exact source path and commit, exact destination repository/path, applicable licence, compatibility evidence, tests and status. Uninspected files remain unverified.