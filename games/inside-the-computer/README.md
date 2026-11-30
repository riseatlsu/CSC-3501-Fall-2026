# Inside the Computer 🖥️⚡

**Schedule the jobs. Reuse the cache. Beat the clock. Save the work.**

You *are* a computer's hardware. Outside, Maya is writing an essay and Leo is painting pixel art and exporting a game asset, and everything they do creates **jobs** for you. Drag jobs into the CPU's **execution lanes**. The hardware then automatically finds the data (⚡ cache hit or 🐢 RAM fetch over the memory bus), loads the **registers**, runs the **ALU** and writes the result back to **RAM**. Every job has a **deadline ring**, every late job costs the user's **patience**, and finished work only counts once you've **saved it to the SSD**. Survive **6 short waves**, choose a **hardware upgrade** after each one, and build a different computer every run.

This is the combined version of our two prototypes. It uses **Inside the Computer** as the base (pixel art, automatic memory pipeline, cache, memory bus, apps, upgrades) and adds **RAM Rush**'s per-job countdowns, user patience, reactive Bitsy mascot and contextual explanations for wrong moves.

![thumbnail](thumbnail.png)

## Topic
Memory hierarchy & the datapath: registers, ALUs, cache hits/misses, capacity & LRU eviction, temporal locality, memory bus bandwidth & contention, parallel execution, bottlenecks, volatile RAM vs. non-volatile SSD, and I/O (saving).

## Learning objectives (measurable)
After a run, players should be able to:
1. **Explain why cached data saves time**: a cache hit reaches the registers in ~0.6 s, while a miss must cross the memory bus from RAM (~3 s+) and may **evict** other data. (Measured in game: hit rate, RAM fetches and evictions per wave.)
2. **Describe what registers and ALUs do**: an ALU only calculates on operands held in registers, so every job loads registers, computes, then writes back.
3. **Identify a bottleneck**: tell apart waiting on memory, calculation time, saving and scheduling, and pick an upgrade that fixes the right one (the wave summary names your biggest bottleneck).
4. **Explain volatile vs. non-volatile storage**: finished work sits in RAM until its SSD write *finishes*. A queued write is not a saved one.

## How to play
| Do this | What it represents |
|---|---|
| Drag a **job card** into a free **lane** (or click card → click lane) | Scheduling work onto an execution unit |
| Read the card: data chip (🔤 FONT), **⚡ CACHED / 🐢 IN RAM / ⇢ ARRIVING**, **timer ring**, ★ FINISHES | Data needed, where it is, deadline, completes an output |
| Watch the lane: ① find data → ② load registers → ③ ALU → ④ result → RAM | The automatic load / execute / write-back pipeline |
| Drag a finished output (bottom-right, raised card with a handle) onto the **SSD** | I/O: copying RAM data to persistent storage |
| Keep **patience** above 0 | Responsiveness is what performance is *for* |

**Patience** (the only health bar) drains when jobs go **late** (a one-time hit plus a slow drain until they're done), when the **request queue** is over its limit (the app lags), and when finished work is left **unsaved** too long. On-time jobs restore a little (capped per wave), and each cleared wave restores some. At 0 the user gives up and the run ends. **Relaxed mode** (Settings) gives longer timers and a patience floor for demos and instructors.

**Bitsy** lives in a dock under the job queue. Bitsy reacts to cache hits, misses, evictions, bus contention, urgent and late jobs, idle lanes, unsaved work and low patience. Messages are prioritized (warnings beat tips), on cooldowns, and teaching tips appear only the first time. Wrong drops (a job onto the SSD or ALU, a file onto a lane) are rejected with a short explanation. Keys: `?`/`H` help · `Esc` pause · `M` mute.

## Run structure (6 waves, ~8–10 minutes)
| Wave | App | Focus |
|---|---|---|
| 1 First Draft | Essay | Scheduling, hits vs misses, deadlines, saving (forgiving) |
| 2 Deadline Crunch | Essay | Dictionary joins (cache pressure), **urgent** requests |
| 3 Palette Juggling | Pixel art | New app: palettes & brush compete for cache |
| 4 Brush Storm | Pixel art | Bigger bursts, 4 data types, memory bus contention |
| 5 Long Exports | Asset export | Long ALU jobs, **dependent** header jobs (🔒) |
| 6 Final Export Rush | Asset export | Everything at once: long jobs, urgent edits, dependencies, a save stream |

Each wave scales up ALU and fetch work (bigger documents, images, assets) and tightens deadlines, so upgrades help without trivializing the end. Workloads come from **authored burst templates with seeded, constrained randomness**: every run differs (job order, data, deadlines, urgent requests, bursts) but stays fair.

## Hardware upgrades (pick 1 of 3 after waves 1–5)
Rarity-weighted random offers (never a repeat of the same trio, no maxed upgrades). Cards that fix your measured bottleneck are tagged **FIXES YOUR BOTTLENECK**.

| Upgrade | Rarity | Effect | Bottleneck |
|---|---|---|---|
| Expanded Cache | common ×3 | +1 cache slot | memory |
| Faster RAM | common ×2 | RAM fetch −22% | memory |
| Overclocked ALU | common ×2 | ALU time −22% | compute |
| SSD Accelerator | common ×2 | SSD writes −35% | storage |
| Write Buffer | common ×2 | queue 1 more save | storage |
| Expanded Scheduler | common ×2 | +1 visible job | scheduling |
| Cache Accelerator | uncommon | hit loads & write-back −65% | memory |
| Auto-Save Controller | uncommon (wave 2+) | finished work queues itself for the SSD | storage |
| Write Coalescing | uncommon (needs buffer/auto-save) | queued saves merge into one write | storage |
| Prefetch Controller | rare (wave 3+) | idle bus pre-loads data for the oldest waiting request; may evict | memory |
| Extra Memory Channel | rare (wave 3+) | two RAM fetches at once (bandwidth) | memory |
| Extra Execution Unit | rare (wave 3+) | third lane, still shares the cache & memory bus | compute |

## Technical accuracy (also in the in-game Hardware Guide)
What the game models correctly: the order of the memory hierarchy, hits vs. misses, temporal locality, LRU eviction, the ALU only working on registers, shared memory bandwidth and contention, miss merging, volatile RAM/cache vs. non-volatile SSD, and "queued ≠ saved".

Where it deliberately simplifies, and how the game tells the player:

| Real hardware | In the game | How it's disclosed |
|---|---|---|
| L1 hit ~1 ns, RAM ~100 ns (~100×), SSD write ~20–100 µs (~1000× RAM), one ALU op ~0.3 ns | Gaps are **squished**: hit 0.6 s, fetch 3 s+, save 2.4 s | "real ~…" labels on the cache, RAM and SSD panels; tutorial step 7; guide card "Why the game's clock is squished" (with the true ratios) |
| An ALU op is far faster than a RAM access (the "memory wall") | A **job** is a batch of thousands of instructions, so it takes seconds; the ALU shows one sample op | Card tooltips, tutorial step 5, guide card "What a job is" |
| Caches hold 64-byte **cache lines** by **address**; spatial locality | Each slot stands for all the lines of one kind of data | RAM rows & cache slots show the **address** and **line count**; guide card on addresses, lines & spatial locality |
| Private L1/L2 per core + shared L3 | Lanes ≈ cores sharing **one** cache (acts like L3) | Cache label "shared by all lanes"; guide card on cores & cache levels |
| **Write-back** caches update RAM later | Result goes **register → cache → RAM** (shown right away) | Lane step ④, write-back animation, guide card |
| Memory controllers keep many requests in flight; prefetchers use address patterns | One fetch per channel; prefetcher predicts from waiting jobs | Guide card on the memory bus; prefetch upgrade text |
| Save path: RAM → OS file cache → SSD controller → flash, safe after a flush | RAM → SSD | Guide card on the SSD |

Not modeled: virtual memory/paging, the TLB, separate cache levels on screen, pipelining and out-of-order execution. Patience ending a run means the user abandons the computer, not a power failure: the failure screen separates **saved**, **finished-but-unsaved** and **unfinished** work, and doesn't claim RAM was erased.

## Balancing & playtesting
All tunable values live in **`js/config.js`**: timings, deadline formula, patience penalties and recovery, Bitsy cooldowns, the six wave definitions (arrival gaps, burst chance, deadline slack, compute and fetch scaling, queue limit, urgency), workload generators, and upgrade effects, ranks, rarity and eligibility.

Automated playtests (bots acting every 2.5–8 s at human-like speed, same seeds):

| Player type | Result |
|---|---|
| **Careless** (acts every 8 s) | Loses during wave 1 (~85 s) |
| **Naive** (always takes the first card), 3.2 s/action | Clears waves 1–5, **loses in the final wave** |
| **Deadline-first**, 3.2 s/action | Wins with ~12% patience (few cache hits in some waves) |
| **Cache-first**, 3.2 s/action | Wins with ~38% patience (more late jobs in some waves) |
| **Balanced** (urgency + cache + finishing outputs), 3.2 s/action | Wins with ~59% patience. Late jobs per wave: 0,1,1,2,4,5 (the final wave is the hardest) |
| **Forgets to save** (20 s delay) | ~15 patience lost per wave to unsaved work. Bitsy reminds after 5 s |

A successful run is about 7 minutes of wave time, roughly 8–10 minutes with transitions and upgrade picks. The tutorial takes about 2–3 minutes.

## Files
```
inside-the-computer/
├── index.html      screens & board
├── style.css       pixel motherboard theme (+ combined-game section at the end)
├── thumbnail.png   800×450 gallery image
├── README.md
└── js/
    ├── config.js    ALL balancing: timings, deadlines, patience, waves, workloads, upgrades
    ├── engine.js    simulation (lanes, cache/LRU, memory channels, prefetch, SSD queue,
    │                coalescing, auto-save, deadlines, patience) + rendering + drag/drop
    ├── bitsy.js     pixel mascot (8 moods) + in-game dock with priorities & cooldowns
    ├── main.js      run flow: waves, upgrade offers, bottleneck analysis, victory/failure, settings, guide
    ├── tutorial.js  15-step interactive tutorial
    ├── appwin.js    outside user's app (essay page, pixel island, chest export)
    ├── audio.js     Web Audio chiptune + tactile SFX
    └── fx.js        PCB background, particles, menu chip
```

## Gallery entry (`_data/games.yml`)
```yaml
- title: "Inside the Computer"
  authors: ["Matthew Mendoza", "Chase Vipperman", "Sarah Stenhouse", "Kauai Cooper", "Donovan Tessier", "Denis Garay"]
  topic: "Memory hierarchy & datapath: registers, ALUs, cache, memory bus, RAM, SSD"
  description: "Run a computer's hardware for a writer and an artist: schedule jobs into CPU lanes, reuse cached data, beat each job's deadline to keep the user patient, save finished work to the SSD, and upgrade your hardware across six escalating waves."
  learning_objective: "After playing, the player can explain why reusing cached data avoids slow RAM fetches, what registers and ALUs do in a calculation, how memory bandwidth and computation create different bottlenecks, and why work is only safe once its SSD write completes."
  game_url: "games/inside-the-computer/index.html"
  thumbnail: "games/inside-the-computer/thumbnail.png"
```

## Credits & AI use
Designed by Matthew Mendoza, Chase Vipperman, Sarah Stenhouse, Kauai Cooper, Donovan Tessier, and Denis Garay for CSC 3501. It combines our earlier prototypes *Inside the Computer* and *RAM Rush*. Generative AI (Claude) helped implement the code, art and text from the team's design brief.