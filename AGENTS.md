# Infernus — Agent Guide

Monorepo for the `@infernus/*` npm packages — Node.js library for scripting [Open Multiplayer](https://open.mp).

## Quick start

```bash
pnpm install              # no --frozen-lockfile needed
pnpm lint                 # oxlint (not eslint)
pnpm format               # oxfmt
tsx scripts/build.ts      # interactive single-package build
tsx scripts/build-all.ts  # build all packages in order
tsx scripts/type-check.ts # all-package type check
pnpm docs:dev             # VitePress dev server
```

## Build

- **Bundler**: [rolldown](https://rolldown.rs) (not rollup).
- Each package entry is `src/main.ts` → outputs `dist/bundle.mjs` (ESM), `dist/bundle.js` (CJS), `dist/bundle.d.ts` (types).
- Building **includes type-checking** first (custom `tsx scripts/type-check.ts` — not `tsc`).
- Build order: `streamer` → `core` → `raknet` → rest (enforced by `build-all.ts`).
- `@infernus/types` and `@infernus/shared` have no `src/main.ts` and are excluded from build.
- `tsx scripts/build.ts <name>` builds one package non-interactively; without the argument it
  prompts. `TARGET` is set per package by that script for rolldown, not by the caller.
- `@infernus/streamer` is `"private": true` (not published).
- Most packages list `@infernus/core` as a **peerDependency**.

## Quality

- **lint**: `pnpm lint` (oxlint, with `tsrs-lint` as the type-aware backend). No eslint.
- **format**: `pnpm format` (oxfmt).
- **type-check**: `tsx scripts/type-check.ts [packageName]`.
- **test**: `pnpm test` (runs `@infernus/cli`'s `node:test` suite; only the CLI has tests).
- Pre-commit hook runs `lint-staged` (lint on `*.{ts,js}`, format on `*.{ts,js,json,yml}`).

### CLI tests

- Live in `packages/cli/test`, one `*.test.ts` per area, imported through `../src/...`.
- The suite runs offline: `test/fixtures/sandbox.ts` starts a GitHub API stand in
  (`startReleaseServer`) that serves releases, the contents API and real zip
  assets, and `INFERNUS_GITHUB_API` points the CLI at it. Point that variable at
  a fixture server instead of mocking the network.
- `test/fixtures/playground.ts` drives the **built** CLI end to end, so run
  `tsx scripts/build.ts cli` before it. It reports `all checks passed` and exits
  non-zero on a failed check. It shares the real `~/.infernus` cache, so a build
  of the same version already on the machine is reused instead of the fixture
  stand in; point `USERPROFILE`/`HOME` at a scratch directory to isolate it.

## Commits

- [Conventional Commits](https://www.conventionalcommits.org/) enforced by `@commitlint/config-conventional`.
- **Scope is required**: `scope-empty: [2, "never"]`.

## Release

`tsx scripts/release.ts` → interactive select → build → bump → dry-run publish. Core release also syncs version to root `package.json`.

## Changelog

- `pnpm changelog:unreleased` — insert/refresh a `## Unreleased` section at the top of `CHANGELOG.md` (idempotent) from commits since the last tag.
- `pnpm changelog` — generate the versioned section; strips any existing `## Unreleased` section first. Runs automatically during core release (via `scripts/changelog.ts`).

## TypeScript

- TypeScript 7.1, `"module": "ESNext"`, `"moduleResolution": "bundler"`, `"strict": true`.
- `scripts/type-check.ts` uses the `typescript/sync` API (the default `typescript`
  export no longer provides the compiler API).
- `tsrs` provides the type-aware lint backend and the `rolldown-plugin-dts` generator.
- Uses `experimentalDecorators` and `emitDecoratorMetadata`.
- Path aliases: `core/*`, `raknet/*`, `filterscript/*`, `shared/*`.
- No per-package `tsconfig.json` — single root config.

## Docs

- VitePress under `docs/`. Dev: `pnpm docs:dev`. Deployed to GitHub Pages on main branch changes to `docs/` or `package.json`.

### JSDoc conventions

No full JSDoc style is used — TypeScript types are the contract. Only two tags are allowed:

- `@throws` — the one thing types can't express. Follow the [JSDoc spec](https://jsdoc.app/tags-throws): `@throws {<ExceptionType>} description`, with the exception type in curly braces. Add it to public methods/functions that can throw, as close to the throwing code as possible (method/function level, not class level):
  - **Method level**: one `@throws` per throwing method, describing the condition (e.g. lifecycle guard "when called before `create()`", range validation, native failure).
  - **Class level**: avoid — a class-level tag should only be used when virtually every method throws for a common reason and method-level tags would be pure noise.
- `@deprecated` — marks deprecated APIs; preserved into `dist/bundle.d.ts`.

Skip `@throws` on private static-class constructors, internal utils (`bus.ts`, `hook.ts`), and throws unreachable by consumers. If the exception class is not exported from the package's `src/main.ts`, describe it in plain text instead of `@link`.

## Structure

- 23 packages under `packages/*`, all `@infernus/*` scope.
- `core/` is the main library (`@infernus/core`).
- `cli/` is a CLI scaffolding tool (`@infernus/cli`, published as the `infernus` binary).
- `.gitignore` blocks `.vscode`, `.npmrc`, `node_modules`, `dist`.
