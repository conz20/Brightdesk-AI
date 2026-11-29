# Brightdesk coding language inventory

Verified against the recursive Git trees of the current `main` branches on 7 November 2026. This is a source-presence inventory, not a build or quality-pass claim.

![Brightdesk engineering language coverage](brightdesk-language-coverage.svg)

The chart counts repositories containing tracked source files, not code volume. It covers the Suite, all ten products and the separate private Brightdesk-AI engineering repository. The scan excluded generated `node_modules`, Rust `target`, `dist`, `release` and `coverage` directories. No language count is a claim that a toolchain, build or test passed.

| Language | Repositories detected | What it supports |
|---|---:|---|
| JavaScript | 12 of 12 | Electron runtime, product modules, services, tests and engineering tools |
| Shell | 12 of 12 | macOS/Linux development, build and validation scripts |
| HTML | 11 of 12 | Desktop interface structure |
| CSS | 11 of 12 | Desktop styling and design systems |
| PowerShell | 11 of 12 | Windows setup, build and validation scripts |
| Rust | 6 of 12 | Suite/native engine, Lists, Planner, To Do, Workspace and Brightdesk-AI |
| TypeScript | 1 of 12 | Suite source/configuration |


## Programming and interface languages

| Language | Where detected | Purpose |
|---|---|---|
| JavaScript | Brightdesk-suite, all ten product repositories, Brightdesk-AI | Electron desktop runtime, product features, services, tooling and tests |
| Rust | Brightdesk-suite, Lists, Planner, To Do, Workspace, Brightdesk-AI | Native engines and Rust-backed engineering components |
| TypeScript | Brightdesk-suite | Typed source/configuration within the Suite tree |
| HTML | Brightdesk-suite and all ten product repositories | Desktop interface structure |
| CSS | Brightdesk-suite and all ten product repositories | Interface styling and design system |
| Shell (sh) | Brightdesk-suite and all ten product repositories; Brightdesk-AI | Unix/macOS/Linux setup, build and validation scripts |
| PowerShell | Brightdesk-suite and all ten product repositories | Windows setup, build and validation scripts |

## Configuration and documentation formats

These are important repository formats, but are not counted as programming languages:

- **YAML** — GitHub Actions workflows and configuration.
- **JSON** — package manifests, lockfiles and application/tool configuration.
- **Markdown** — README files, engineering standards and documentation.

## Repository coverage

- **Brightdesk-suite:** JavaScript, TypeScript, Rust, HTML, CSS, shell, PowerShell, YAML, JSON and Markdown are present in the recursive tree.
- **Pages, Sheets, Decks, Notes, Database and Forms:** JavaScript, HTML, CSS, shell, PowerShell, YAML, JSON and Markdown are present.
- **Lists, Planner, To Do and Workspace:** JavaScript, Rust, HTML, CSS, shell, PowerShell, YAML, JSON and Markdown are present.
- **Brightdesk-AI:** JavaScript/ES modules, Rust, shell, YAML, JSON and Markdown are present. It is private engineering tooling, not a customer product.

## Maintenance requirements

1. Keep JavaScript and Rust in the shared engineering standards and portfolio checks. Do not omit Rust just because a particular product does not currently contain a Rust crate.
2. Keep TypeScript represented where the Suite source uses it; do not claim every product uses TypeScript.
3. Detect language use from current tracked source files, not from a hard-coded assumption that every repository uses every language.
4. For each repository, inspect its actual manifests, toolchain pins, workflows and build scripts before running commands.
5. Run each repository's own focused tests and full test suite. Build native Rust/Node-API components where configured.
6. Record missing toolchains, missing source, missing tests, unsupported platform targets and failed builds as blockers. File presence alone is never a passing build result.
7. Re-scan the repositories as code evolves and update this inventory when the evidence changes.

## Scope

The customer portfolio is Brightdesk Office Suite plus exactly ten products: Pages, Sheets, Decks, Notes, Database, Forms, Lists, Planner, To Do and Workspace. Brightdesk-AI remains a separate private engineering repository and is not included in customer installers or releases.


## Automatic audit detection

Brightdesk-AI's read-only auditor now reads the default-branch recursive Git tree for each of the eleven customer repositories. It counts detected source languages and supporting formats from tracked file extensions, records representative paths, and marks truncated or inaccessible trees as partial or unavailable. Generated folders such as `node_modules`, `target`, `dist`, `release` and `coverage` are excluded.

The detector supports JavaScript, TypeScript, Rust, Python, Go, Java, Kotlin, Swift, Objective-C, C, C++, C#, F#, Ruby, PHP, Dart, Lua, R, Scala, Perl, Elixir, Erlang, Haskell, Julia, Groovy, SQL, HTML, CSS, Shell and PowerShell. It separately identifies JSON, YAML, TOML, XML, Markdown, SVG, INI and text formats. A detected extension is evidence of tracked source presence only; it is not a build, runtime-use or test-pass claim.
