# Gralonium

Modular framework built on **discord.js v14** for unified **Slash + Prefix** commands, file-based loading, permissions, cooldowns, and a complete **Discord Components V2** toolkit.

> **Documentation & Guides**
>
> - **Official Guide & API Docs (ES/EN):** https://redbot.me/gralonium
> - **LLM Reference (`llms.txt`):** https://redbot.me/gralonium/llms.txt
> - **npm:** https://www.npmjs.com/package/gralonium

Looking for full tutorials, options tables, Components V2 layouts, or migration guides? **Start with the [Official Guide](https://redbot.me/gralonium).**

---

## Install

```bash
npm install gralonium discord.js
```

**Requirements:**
- Node.js `>= 18.0.0`
- `discord.js` `^14.0.0` (`>= 14.29.0` recommended for native `Collapsible`, `OverflowMenu`, and V2 Modal builders)

See [Instalación y requisitos](https://redbot.me/gralonium#instalacion) for setup details.

---

## Features (`v0.7.0`)

- **Unified Slash + Prefix pipeline:** Write commands once using `CommandBuilder`, `GroupBuilder`, `ParamsBuilder`, and `Context` (`ctx`), with localization support and automatic context menu sync.
- **Real `autoSync`:** When `autoSync: true`, the client syncs application commands once on `clientReady`; pass `syncGuildIDs` to scope sync to specific guilds instead of global commands.
- **Modular file-based `Loader`:** Recursively loads `.js`, `.cjs`, and ESM `.mjs` modules — commands, events (`EventBuilder`), dynamic interaction matchers (`InteractionBuilder`), and stateless `V2PersistentRouter` modules. Directories are tracked per load path: loading an already-loaded directory fails unless `reload: true` is passed, and reloads only replace modules from that directory. TypeScript source files (`.ts`/`.mts`) are not loaded at runtime.
- **Built-in `Plugins`, `Cooldowns`, and `HelpCommand`:** Permission gates, guards, bucketed cooldowns (`Bucket.Member`, `User`, `Guild`, `Channel`) with a pluggable `CooldownStore` (`MemoryCooldownStore` by default, or pass `cooldownStore` / `cooldownSweepThreshold` to `Gralonium`), localized help labels per locale (classic embed and V2 modes), and centralized `frameworkError` events.
- **Safer utilities and errors:** `Utils` parses IDs and mentions with strict patterns (`/^\d{15,25}$/`, `<@!?\d+>`, `<@&\d+>`, `<#\d+>`), prefers exact name matches, and no longer sends fetches for empty queries or malformed IDs. Every `Errors` subclass sets `this.name`.
- **Complete Discord Components V2 suite:**
  - `ComponentsV2Builder`, `V2Text`, and ready-to-use templates (`card`, `imageView`, `list`, `confirm`).
  - `Collapsible`, `OverflowMenu` (`type: 25/26`) with automatic `V2Adaptive` fallback, and `V2ModalBuilder`.
  - Stateful `V2View` and `V2Paginator`, stateless `V2PersistentRouter`, and static `lintComponents`.
- **Resilient runtime:** Optional debug logging, bounded rate-limit retries in `Context#send()`, and safe handling for deferred/ephemeral V2 responses.

---

## Quick Start

```js
const path = require("node:path");
const { Gralonium, GatewayIntentBits, Partials } = require("gralonium");

const client = new Gralonium({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
  prefix: ".",
  autoSync: true,
  // syncGuildIDs: ["123456789012345678"], // optional: sync to these guilds only
  // cooldownStore: new MemoryCooldownStore(), // optional: custom CooldownStore
  // cooldownSweepThreshold: 500,             // optional: sweep expired entries at this size
  bindProcessHandlers: true,
  retryOnRateLimit: true,
});

client.on("frameworkError", (err, ctx) => {
  console.error("[FrameworkError]", ctx?.command?.data?.name, err);
});

(async () => {
  await client.load(path.join(__dirname, "commands"));
  await client.load(path.join(__dirname, "events"));
  await client.login(process.env.TOKEN);
})();
```

Example command (`commands/ping.js`) returning a Components V2 card:

```js
const { CommandBuilder, ComponentsV2Builder } = require("gralonium");

module.exports = {
  data: new CommandBuilder({
    name: "ping",
    description: "Shows bot latency",
    aliases: ["p"],
  }),
  async code(ctx) {
    const card = ComponentsV2Builder.card({
      color: "success",
      title: "### Pong!",
      fields: [["WebSocket", `\`${ctx.bot.ws.ping}ms\``]],
    });

    await ctx.send(card);
  },
};
```

See the full step-by-step walkthrough in **[Tu primer bot completo](https://redbot.me/gralonium#primer-bot)**.

---

## Key client options (`v0.7`)

Await `client.login(token)` before retrying. A second login on the same client while the first is pending rejects without changing the active listeners.

| Option | Type | Notes |
| --- | --- | --- |
| `intents` | `GatewayIntentBits[]` | Required by discord.js. |
| `prefix` | `string \| string[] \| (ctx) => string \| string[]` | Required framework prefix(es). |
| `autoSync` | `boolean` | When `true`, runs `sync()` once on `clientReady`; errors go to `frameworkError`. |
| `syncGuildIDs` | `Snowflake[]` | Guild IDs used by `autoSync` / `sync(guildIDs)`; omit for global sync. |
| `cooldownStore` | `CooldownStore` | Injectable cooldown backend; defaults to in-memory `MemoryCooldownStore`. |
| `cooldownSweepThreshold` | `number` | Start automatic cleanup at this size (default `500`). Above it, sweep on growth or the next write after one second. Expiration is always enforced on read. |
| `helpCommand` / `helpCommandOptions` | `typeof HelpCommand` / `HelpCommandOptions` | Enables the built-in help command; labels accept a flat map, locale map, or resolver. |
| `guildOnly` | `boolean` | Defaults to `true`. |
| `bindProcessHandlers` | `boolean` | Defaults to `true`; binds `uncaughtException`/`unhandledRejection` to `frameworkError`. |
| `retryOnRateLimit` | `boolean` | Enables bounded retries for `429` responses in `Context#send()`. |
| `debug` | `boolean` | Emits debug details through the `debug` event. |
| `defaultLocale` / `localizeCommand` | `string` / `CommandLocalizer` | Localization for application command payloads. |

---

## Loader modules and ESM (`.mjs`)

The `Loader` recursively scans the directory passed to `client.load(dir)` and loads only `.js`, `.cjs`, and `.mjs` files. `.ts`, `.mts`, `.d.ts`, and `.json` files are ignored at runtime — compile TypeScript to JavaScript before loading.

- **CommonJS** supports `module.exports = { data: new CommandBuilder(...), code: async (ctx) => {} }` as in Quick Start, or `exports.data = { data: new CommandBuilder(...), code: async (ctx) => {} }` (including arrays).
- **ESM** modules use `export const data = { data: new CommandBuilder(...), code: async (ctx) => {} }` and are imported with dynamic `import()`. During `reload: true`, a cache-busting query re-imports the file.
- Call `await client.load(dir, true)` to reload. Overlapping loads run in order. Import, validation and duplicate errors leave the previous registrations in place. Keep module initialization free of side effects: the loader cannot undo user code. Node retains unique ESM imports, so prefer a process restart over continuous `.mjs` reloads.
- Duplicate module signatures (e.g. two files registering the same command name) throw `Duplicate module detected for …`.
- Plain event modules exporting `{ name, once?, code }` are normalized into `EventBuilder`-style events.

---

## Guide Index

Jump straight to any section in the [official documentation](https://redbot.me/gralonium):

| Topic | Link |
| --- | --- |
| Installation & requirements | https://redbot.me/gralonium#instalacion |
| Project structure & `Loader` | https://redbot.me/gralonium#estructura |
| Complete first bot guide | https://redbot.me/gralonium#primer-bot |
| `Gralonium` client options | https://redbot.me/gralonium#cliente |
| Unified `Context` (`ctx`) | https://redbot.me/gralonium#contexto |
| `CommandBuilder` | https://redbot.me/gralonium#command-builder |
| `GroupBuilder` | https://redbot.me/gralonium#group-builder |
| `ParamsBuilder` | https://redbot.me/gralonium#params-builder |
| `EventBuilder` | https://redbot.me/gralonium#event-builder |
| `InteractionBuilder` | https://redbot.me/gralonium#interaction-builder |
| `Plugins` & `Cooldowns` | https://redbot.me/gralonium#plugins-cooldowns |
| `ComponentsV2Builder` & `V2Text` | https://redbot.me/gralonium#v2-builder |
| `OverflowMenu` & `V2Adaptive` | https://redbot.me/gralonium#v2-overflow |
| `V2View` & `V2Paginator` | https://redbot.me/gralonium#v2-view |
| `V2PersistentRouter` & Linter | https://redbot.me/gralonium#v2-router |
| Exports & Migration | https://redbot.me/gralonium#exports |

---

## Migration Notes & Breaking Changes

### Upgrading from 0.6.x to 0.7.0

- **Runtime module files:** The `Loader` only loads `.js`, `.cjs`, and `.mjs` files. `.ts`/`.mts` files are no longer executed at runtime; compile TypeScript to JavaScript first.
- **Loader directory tracking:** Loading the same directory twice without `reload: true` now throws. Pass `reload: true` to reload a directory (only that directory's modules are replaced).
- **Duplicate module detection:** Modules are identified by stable signatures (command/group/event/interaction names, router namespaces, or file path for events) instead of random IDs, so duplicates are rejected deterministically.
- **`autoSync`:** Previously a no-op flag; now it actually calls `sync()` on `clientReady`. Use `syncGuildIDs` to sync to specific guilds.
- **`HelpCommand` labels:** `labels` still accepts a flat label object, and now also accepts a locale map (`{ en: {...}, es: {...} }`) or a resolver function `(locale) => labels`. `doEmbed()` now honors `options.color` instead of forcing blurple. V2 group cards render the `subcommands` label.
- **`Utils` parsing:** ID and mention parsing is strict; malformed or empty inputs return `null`/no match instead of attempting a lookup. Name matching prefers exact matches.
- **`Errors`:** All error classes now set `name` to their class name.
- **Cooldowns:** The default in-memory storage is now `MemoryCooldownStore`, exposed as `cooldownStore` option on `Gralonium`; `Cooldowns#track` stays available as a Map-like collection for the default store.
- **ComponentsV2Builder:** Internals were split into `lib/classes/builders/components/*` submodules; the public API and exports are unchanged.
- **Build output:** `lib/` is compiled from `src/` with TypeScript declarations and source maps; `tslib` is no longer a runtime dependency.

### General notes

- Always provide `intents` and `prefix` in `new Gralonium({ ... })`.
- Prefix parsing resolves routing first and then parses args from raw message content, preserving quotes and spacing.
- Legacy utilities (`Paginator`, `Confirmator` from `gralonium/experiments`) require `.setMessage(sentMessage)` before `.start()`. For new UIs, prefer `V2Paginator` or `ComponentsV2Builder.confirm()`.
- `Context#send()` blocks autocomplete replies, accepts `ComponentsV2Builder` instances directly, and supports optional bounded retry on `429` responses via `retryOnRateLimit: true`.
- When sending `OverflowMenu` (`type: 25/26`), wrap sends with `V2Adaptive.send(ctx, builder)` to fall back transparently when native support is unavailable.

More details: [Exports y Migración](https://redbot.me/gralonium#exports).

## Resource management

- Use static prefixes when possible. Messages without a matching route skip context allocation unless a dynamic prefix or restrictions require one.
- Command and plugin cooldowns serialize same-key claims per client. Use a shared backend with atomic operations if you need cross-process coordination; the framework does not provide distributed locking.
- Guild sync shares `client.rest`, deduplicates IDs and sends up to four requests at once per call. On failure it stops scheduling new requests and waits for active ones. An empty ID list still means global sync.
- `V2Paginator` snapshots the list once and slices the current page on render. Reattaching a `V2View` retires the old collector. Use `stop()` for early teardown and `await client.destroy()` on shutdown.

---

## Development

```bash
npm run build         # compile src/ -> lib/ (JS + .d.ts + source maps)
npm test              # rebuild and run the Vitest suite
npm run bench         # offline workloads, heap deltas and median timings
npm run test:coverage # run tests with V8 coverage and thresholds
npm run typecheck     # type-check without emitting
```

Source lives in `src/`; `lib/` is generated and must not be edited by hand. `src/classes/loader/` handles discovery and registration payloads, `src/classes/routing/` handles prefix and interaction lookup, and `Utils` runs the shared command pipeline. See `CHANGELOG.md` for release history.

---

## License & Disclaimer

Released under the [MIT License](https://opensource.org/licenses/MIT). Not affiliated with Discord or discord.js.
