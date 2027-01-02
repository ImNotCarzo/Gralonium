// Offline: run against the built package, or pass another compiled entry as argv[2].
const assert = require('node:assert/strict');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { Collection } = require('discord.js');

if (!global.gc) throw new Error('Run with node --expose-gc');
global.gc();
const baseline = process.memoryUsage().heapUsed;
const { Gralonium, GraloniumUtils: { Utils }, CommandBuilder, GroupBuilder, Cooldowns, Bucket, V2Paginator } =
  require(path.resolve(process.argv[2] || 'lib/main.js'));
global.gc();
console.log(process.version, 'heap delta after discord.js (KiB):', Math.round((process.memoryUsage().heapUsed - baseline) / 1024));

async function measure(label, run) {
  const times = [];
  await run();
  for (let i = 0; i < 5; i++) {
    global.gc();
    const start = performance.now();
    await run();
    times.push(performance.now() - start);
  }
  console.log(label, 'median (ms):', times.sort((a, b) => a - b)[2].toFixed(2));
}

async function main() {
  const bot = new Gralonium({ intents: [], prefix: '!', bindProcessHandlers: false, guildOnly: false });
  let contexts = 0;
  const original = bot.getContext.bind(bot);
  bot.getContext = data => { contexts++; return original(data); };
  const message = { author: { bot: false }, content: 'Some non-command text. '.repeat(40) };
  await measure('100000 unrelated messages', async () => {
    contexts = 0;
    for (let i = 0; i < 100000; i++) await Utils.handleMessage(bot, message);
  });
  console.log('contexts:', contexts);

  let sweeps = 0;
  await measure('5000 active cooldowns', async () => {
    const cooldowns = new Cooldowns(bot);
    const sweep = cooldowns.store.sweep.bind(cooldowns.store);
    sweeps = 0;
    cooldowns.store.sweep = now => { sweeps++; return sweep(now); };
    for (let i = 0; i < 5000; i++) await cooldowns.setCooldownSource('ping', String(i), Bucket.User, 60000);
    assert.equal(cooldowns.track.size, 5000);
  });
  console.log('full sweeps:', sweeps);

  let executions = 0;
  const command = name => ({ data: new CommandBuilder({ name }), code: async () => { executions++; } });
  const commands = bot.loader.commands.normal = new Collection();
  for (let i = 0; i < 100; i++) commands.set(`cmd${i}`, command(`cmd${i}`));
  const slash = { isChatInputCommand: () => true, options: { getSubcommand: () => null }, commandName: 'cmd99' };
  await measure('10000 slash calls, last of 100', async () => {
    executions = 0;
    for (let i = 0; i < 10000; i++) await Utils.handleInteraction(bot, slash);
    assert.equal(executions, 10000);
  });

  commands.clear();
  const groups = bot.loader.commands.group = new Collection();
  for (let i = 0; i < 40; i++) {
    const data = new GroupBuilder({ name: `group${i}` });
    for (let j = 0; j < 20; j++) data.addCommand(command(`sub${j}`));
    groups.set(data.name, { data });
  }
  await measure('100 payload builds, 40 groups x 20 commands', async () => {
    for (let i = 0; i < 100; i++) {
      const payload = await bot.loader.buildApplicationCommands();
      assert.equal(payload.length, 40);
      assert.equal(payload[39].options.length, 20);
    }
  });
  const items = Array.from({ length: 100000 }, (_, i) => i);
  global.gc();
  const before = process.memoryUsage().heapUsed;
  const pagers = Array.from({ length: 10 }, () => new V2Paginator({ items, perPage: 5 }));
  global.gc();
  console.log('10 paginators, 100000 items each, extra heap (KiB):', Math.round((process.memoryUsage().heapUsed - before) / 1024));
  assert.equal(pagers[9].totalPages, 20000);
  await bot.destroy();
}
main().catch(error => { console.error(error); process.exitCode = 1; });
