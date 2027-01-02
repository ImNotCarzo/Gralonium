# Resource benchmarks

Offline comparison against `064e2ed` on Windows, Node 24.23.0, using the same installed discord.js. Each time is the median of five measured runs after one warm-up. A GC is requested before starting each timed run. Memory is additional JavaScript heap retained after GC, **not** process RSS or a bot's total RAM. Results vary with hardware and load.

| Workload | Baseline | Optimized |
| --- | ---: | ---: |
| Import after discord.js | 4,053 KiB | 1,042 KiB |
| 100,000 unrelated messages, static `!` prefix | 26.35 ms | 7.87 ms |
| Contexts created by those messages | 100,000 | 0 |
| Insert 5,000 active user cooldowns (60 s) | 143.37 ms | 2.97 ms |
| Full collection sweeps during those inserts | 4,500 | 6 |
| 10,000 slash dispatches targeting the last of 100 commands | 22.01 ms | 5.08 ms |
| 100 command payload builds (40 groups × 20 subcommands) | 36.35 ms | 15.04 ms |
| 10 paginators of 100,000 items each, five per page | 19,001 KiB | 7,873 KiB |

Run `npm ci` and `npm run bench` in the repository. To compare a second checkout with its own dependencies installed, build both and run `node --expose-gc scripts/benchmark.cjs <path-to-other-checkout>/lib/main.js` in a fresh process. Keep the same Node and discord.js versions. Do not use these numbers as CI thresholds: high concurrency, network delays and Discord caching are outside this test.

The tarball contains four more internal modules with declarations and maps. On this build it grew from 175,756 to 178,908 bytes compressed, but shrank from 970,328 to 925,842 bytes unpacked (not counting dependencies). Gralonium no longer directly installs its own version of Shapeshift. discord.js is still required as a peer.
