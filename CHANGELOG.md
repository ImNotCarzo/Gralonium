# Changelog

All notable changes to Gralonium are documented in this file.

## [Unreleased]

- Removed the duplicate Shapeshift runtime dependency and unnecessary CommonJS interop wrappers. Permission validation retains bitfield conversion and list copying; invalid inputs now raise `TypeError`.
- Reduced per-message work, cache scans, slash lookup cost and V2 pagination allocations. Preserved quoted arguments and literal `#ER_BREAK_LINE#` text.
- Failed member, role and channel fetches return `null`, not an error object. Explicit IDs take priority over numeric display names, and mentions only request the specified target kind for mentionable parameters.
- Amortized cooldown cleanup and serialized competing claims within a client. Shared the Discord REST manager, capped guild sync concurrency and cleaned up login and view listeners. Overlapping logins on the same client are rejected. Reconnecting during error dispatch cannot repeat the error, and overflow retries cannot overwrite a replacement view.
- Split loader discovery, application command serialization, prefix and interaction routing into dedicated modules. Validate before replacing active registrations and queue overlapping reloads. Support direct CommonJS and default ESM command exports.
- Removed four circular runtime dependencies. V2 section buttons now accept the same tuple format as rows, and the TypeScript signature for confirmation prompts includes object options.
- Tests now rebuild `lib/`. Added offline `npm run bench` and regression tests for lifecycle, routing, cooldowns, pagination and reloads.

## [0.7.0] - 2026-10-08

### Added

- TypeScript source tree in `src/`, compiled to `lib/` with `.d.ts` declarations and source maps; builds fail if `src/` is missing.
- Real `autoSync` implementation in `Gralonium`: when `autoSync: true`, calls `sync()` once on `clientReady` and reports failures through `frameworkError`.
- `syncGuildIDs` option on `Gralonium` to scope automatic sync to guilds.
- ESM module loading in `Loader` (`.mjs`), with cache-busting query reloads via dynamic `import()`.
- Injectable cooldown storage: `CooldownStore` interface, `MemoryCooldownStore` default implementation, and `cooldownStore` / `cooldownSweepThreshold` options on `Gralonium` (and `store` / `sweepThreshold` on `Cooldowns`).
- Locale-aware labels in `HelpCommand`: `labels` accepts a flat label map (backwards compatible), a map keyed by locale (`{ en: {...}, es: {...} }`), or a resolver function `(locale) => labels`. `defaultLocale` option and `labelsFor(ctx)` / `resolveLocale(ctx)` helpers added. Labels fall back to English defaults when no translation exists.
- Coverage tooling: `@vitest/coverage-v8`, `vitest.config.mjs`, and `npm run test:coverage`.
- New test suites: `client`, `loader`, `utils-params`, `errors`, `cooldowns`, `help`, and `plugins` (existing 42 tests kept intact).
- Repository metadata: MIT `LICENSE`, `.gitignore`, GitHub Actions CI workflow testing Node 18/20/22/24, package `description`, `keywords`, and `homepage`.

### Changed

- `HelpCommand` V2 mode now renders localized labels consistently with embed mode, including the subcommands label on group cards; `doEmbed()` respects `options.color` (`?? "Blurple"`) instead of forcing blurple.
- `Loader` tracks loaded directories and module signatures deterministically (no random ID for `EventBuilder` duplicate signatures): loading an already-loaded directory throws unless `reload: true`, and reloading only replaces modules from that directory. `sync()` builds payloads in parallel.
- `Utils` parses references safely: strict ID (`/^\d{15,25}$/`), user (`<@!?\d+>`), role (`<@&\d+>`), and channel (`<#\d+>`) patterns; exact-name matches take priority; empty queries no longer match every entry and invalid IDs no longer trigger fetches.
- `ComponentsV2Builder` internals split into `src/classes/builders/components/` submodules (`state`, `types`, `text-utils`, `serializer`, `interactions`, `blocks`) as a thin facade; public API unchanged.
- `Errors`: every error class sets `this.name` to its class name.
- `package.json` metadata and scripts refreshed; `src/` included in project and generated `lib/` ships declarations and source maps.

### Removed

- Runtime support for loading `.ts` / `.mts` module files (compile to JavaScript first).
- Dev/runtime dependencies `tslib` (helpers are now emitted inline), `tsc-alias`, and `rimraf` (replaced by a Node `fs.rmSync` clean script).

### Fixed

- `autoSync: true` no longer silently does nothing; application commands are synced on ready.
- `HelpCommand` V2 command list honors `hiddenCommands` (including group names) and `filterCommand`; `hiddenCommands` now also hides groups by group name.
- `HelpCommand` V2 group cards display the localized subcommands heading and content.
- Duplicate module loading is detected deterministically and reloads no longer require restarting the client.

### Breaking Changes

- Loader ignores `.ts` and `.mts` files; only `.js`, `.cjs`, and `.mjs` are loaded.
- Loading a directory a second time without `reload: true` throws.
- Duplicate module signatures (e.g., two commands with the same name) throw on load.
- `Utils` reference/ID parsing rejects malformed IDs and empty queries instead of falling back to loose matching.
- `autoSync: true` now performs a real `sync()` call on `clientReady`.

## [0.6.1] - Previous release

- Initial released version as published on npm (`gralonium@0.6.1`).
