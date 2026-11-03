# Release, installer, uninstaller, and update requirements

These requirements apply to the Brightdesk suite and all ten approved applications. Brightdesk AI is a private GitHub-side development and maintenance system. It is never bundled with customer applications or installers and is never required at runtime.

## Required release outcome

For every proposed Brightdesk version, the private AI maintenance system must prepare and verify a complete, internally consistent release for Windows, macOS, and Linux. A release is not ready merely because application source code builds.

The release candidate must include:
- The correct application and suite version numbers, consistently applied to manifests, packages, metadata, release notes, and update feeds.
- Separate, correctly named and versioned platform downloads: Windows installer, macOS DMG and/or ZIP as supported, and Linux AppImage and DEB as supported by the project.
- The matching uninstall capability for each supported installation method. Where the platform installer generates or registers the uninstaller, verify that it is present, correctly versioned, discoverable through the operating system's normal app-management interface, and removes the intended Brightdesk files without deleting user documents or unrelated data.
- Upgrade and uninstall tests from the previous supported version, plus clean-install tests. Confirm that upgrades preserve user documents and settings, and that uninstalling the app does not silently remove user-created documents.
- Update metadata/feed entries that point to the correct platform-specific artifacts, with valid version, release notes, download location, and integrity information (checksums and signatures where configured).
- Release notes, known issues, compatibility information, and a clear update prompt.
- Evidence from automated tests and build jobs for every supported platform. A skipped, unavailable, or unverified platform is a release blocker, not a pass.

## Update experience for customers

- The applications operate independently of Brightdesk AI. No AI runtime, AI account, AI subscription, AI service, private prompt, or private maintenance credential is included in customer builds.
- The application may check the approved Brightdesk update feed using the configured update policy.
- When an update is available, the customer is informed and can review the version and release notes.
- Even when automatic update checking is enabled, downloading and installing must wait for the customer's explicit confirmation. Automatic checking or prompting must never silently install an update.
- Download the artifact for the customer's operating system and architecture, verify its integrity/authenticity, and install using the supported platform mechanism.
- Handle interrupted downloads, failed verification, insufficient disk space, installation failures, and restart requirements safely. Keep the existing working version usable when an update fails where the platform permits.
- Never overwrite or delete customer documents as part of an application update or uninstall.

## Private AI release responsibilities

The private AI system should:
1. Monitor all approved Brightdesk repositories and their dependency/security/test status.
2. Propose and implement changes on controlled branches, with tests and reviewable pull requests.
3. Keep version numbers, build configuration, installer metadata, uninstaller behavior, update feeds, checksums/signatures, and release notes in sync.
4. Build all supported platform artifacts from the approved source revision.
5. Run clean-install, in-place-upgrade, launch/smoke, update-detection, update-download/verification, and uninstall tests where the required platform runners are available.
6. Verify that the final artifacts and update metadata all refer to the same release version and source revision.
7. Produce a release-readiness report listing each platform/artifact, test result, checksum/signature status, and any outstanding blocker.
8. Prepare the GitHub release and customer update announcement so that an approved release can be published without last-minute manual repair.
9. After publication, verify that the published assets and update feed are reachable and correctly advertise the release; report failures and prepare a repair.

## Release gates and permissions

- The AI may continuously inspect, test, develop, build, and prepare release candidates within its granted repository permissions.
- The AI must not mark a release as ready if any required platform build, installer/uninstaller check, upgrade test, update-feed check, or integrity check is missing or failed.
- The AI must not bypass failing tests, conceal skipped checks, fabricate platform validation, or publish a partial release as complete.
- Publishing a public release, changing customer-facing update policy, or making a release available for automatic update prompts requires the owner's explicit approval unless a separate, narrowly scoped release authorization is later configured.
- The AI must never grant itself additional permissions, alter its own security boundaries, expose private AI materials, or put private AI components or credentials into customer artifacts.
- Keep release credentials separate from read-only repository credentials and grant only the minimum permissions required for an explicitly approved publishing step.

## Meaning of "ready to go"

A release is ready only when all required platform artifacts exist, are correctly versioned, have passed their applicable tests, have verified update metadata and integrity information, and have a completed readiness report. Any missing platform runner or unavailable test environment must be shown as an unresolved blocker. "Ready" means the owner can approve publication without needing the AI to discover and fix missing installers, uninstallers, or release metadata at the last minute.
