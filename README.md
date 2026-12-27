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

## Features (`v0.6.1`)

- **Unified Slash + Prefix pipeline:** Write commands once using `CommandBuilder`, `GroupBuilder`, `ParamsBuilder`, and `Context` (`ctx`), with localization support and automatic context menu sync.
- **Modular file-based `Loader`:** Recursively loads commands, events (`EventBuilder`), dynamic interaction matchers (`InteractionBuilder`), and stateless `V2PersistentRouter` modules.
- **Built-in `Plugins`, `Cooldowns`, and `HelpCommand`:** Permission gates, guards, bucketed cooldowns (`Bucket.Member`, `User`, `Guild`, `Channel`), optional V2 help command, and centralized `frameworkError` events.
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

- Always provide `intents` and `prefix` in `new Gralonium({ ... })`.
- Prefix parsing resolves routing first and then parses args from raw message content, preserving quotes and spacing.
- Legacy utilities (`Paginator`, `Confirmator` from `gralonium/experiments`) require `.setMessage(sentMessage)` before `.start()`. For new UIs, prefer `V2Paginator` or `ComponentsV2Builder.confirm()`.
- `Context#send()` blocks autocomplete replies, accepts `ComponentsV2Builder` instances directly, and supports optional bounded retry on `429` responses via `retryOnRateLimit: true`.
- When sending `OverflowMenu` (`type: 25/26`), wrap sends with `V2Adaptive.send(ctx, builder)` to fall back transparently when native support is unavailable.

More details: [Exports y Migración](https://redbot.me/gralonium#exports).

---

## License & Disclaimer

Released under the [MIT License](https://opensource.org/licenses/MIT). Not affiliated with Discord or discord.js.
