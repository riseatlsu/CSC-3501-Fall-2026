# Core Breach: GPU Warp Auto-Battler

Inspired by classic lane-defense games, **Core Breach** is an HTML5 Canvas auto-battler and strategy game that teaches core GPU architecture and Computer Organization concepts through real-time resource management, parallel execution, and permanent hardware configuration.

## Creators
- Ford Carver-Dews
- Alex Nguyen
- Kenny Nguyen
- Johnnie Ellis II
- Zavier Lamotte

---

## Educational Purpose

**Primary Topic:** GPU Architecture, Memory Bandwidth, Image Resolution, Parallel Processing, and Thermal Management.

### Learning Objectives
After completing **Core Breach**, players will be able to:
1. Explain how **image resolution** (Wireframe through 8K) increases pixel count and GPU processing complexity.
2. Identify **memory bandwidth bottlenecks** (bus saturation and stalls) and apply architectural trade-offs—wider memory buses, lossless compression, and **memory coalescing**—to sustain throughput.
3. Differentiate specialized GPU hardware roles (general-purpose scalar cores, high-throughput shader pipelines, VRAM buffers, rasterization/area units, and precision ray-tracing cores) and match them to workload patterns.
4. Evaluate system-level hardware trade-offs across **Compute Power**, **Memory Bandwidth**, and **Cooling Performance** when configuring a GPU and mitigating **thermal throttling** or **cryptojacking** workloads.

### In-Game Instructional Design
- **Contextual GPU Concept Cards:** First-time popups pause simulation and connect active gameplay events to real hardware concepts (**Image Resolution**, **Memory Bandwidth**, and **Cryptojacking**), stored via `kd_gpu_concepts_v1`.
- **KERNEL-piOS Architecture Manual:** An in-game reference terminal accessible from menus or mid-run, featuring live animated unit sprites, progressive unlock states, and side-by-side *In-Game vs. Real GPU* breakdowns.
- **Explicit Abstraction Boundaries:** The manual and Hardware Lab clearly distinguish real hardware behavior (FLOPS as throughput, memory bandwidth as transfer rate, thermal throttling) from gameplay abstractions (clickable cryptocurrency drops, lane-marching cores, and the Integrated Graphics emergency sweep).

---

## How to Play

Open `index.html` in any modern web browser—no installation or build step is required.

### Controls
| Input | Action |
|---|---|
| `1`–`5` or Click Lane | Select active memory bus channel |
| `Space` or **Dispatch** | Manually deploy the selected core into the active channel |
| `A` or **AUTO** | Toggle Auto-Dispatch (automatically sends Scalar Cores when FLOPS and bandwidth permit) |
| Click / Tap `◈` Token | Collect dropped Cryptocurrency before it expires |
| `P` or `Esc` | Pause mid-run, or open the Contextual Menu from Campaign / Hardware Lab |
| **Guide** | Open the KERNEL-piOS Architecture Manual (`↑`/`↓` or click to browse, `Esc` to exit) |
| **Settings** / **Audio** | Configure Master, Music, and SFX volume sliders or toggle Mute All |

### Core Gameplay Loop
1. **Defend the CPU Socket:** Prevent incoming Render Tasks and bosses from breaching the left motherboard socket (100% integrity; visual damage states update at `>60%`, `31–60%`, and `≤30%` HP).
2. **Manage Two Economies:**
   - **FLOPS (Mission-Local):** Earned passively (`+5` every 3s) and by stripping Render Task resolution layers (`+5` per layer). Spent during a run on core deployments and System Upgrades.
   - **Cryptocurrency (`◈`, Permanent):** Dropped by defeated campaign workloads and bosses. Click or tap tokens before they vanish (a 3-second grace period after the final wave lets you collect remaining drops). Persists between missions for permanent **Hardware Lab** upgrades.
3. **Avoid Memory Bus Stalls:** Every deployment adds to the **VRAM Bandwidth** meter. Reaching 100% triggers a **Memory Bus Stall**, halting all deployment until bandwidth recovers to 25%.
4. **Use Coalesced Bus Sync:** Each Auto-Dispatch opens a 1.0-second cyan sync window on that channel (`Dispatch Now [Space]`), cutting manual deployment bandwidth cost by **50%**.
5. **Manage Heat (Levels 8–10):** Deploying heavier cores adds wattage to **Die Heat**. Hitting 100% causes **Thermal Throttling** (`-30%` attack rate and `-50%` auto-dispatch rate) until heat cools to 45%.

---

## Game Systems & Architecture

### Campaign Progression
Core Breach features **10 missions across 2 sectors** (*System Perimeter*: Levels 1–5; *Core Network*: Levels 6–10), with escalating active bus channels (1 → 3 → 5), workload complexity (`1.00x–1.45x`), and campaign difficulty tiers (`1.0x`, `1.2x`, `1.4x` HP; `1.0x`, `1.1x`, `1.2x` contact damage).
- **Level 5 Sector Boss — Legacy Processor (1,500 HP):** Crawls between active lanes and queues mixed ground/air workloads. Drops `◈ 50` on defeat.
- **Level 10 Final Boss — Cryptojacker (15,000 HP):** A 3-phase stationary rogue mining rig spanning every active channel (phase thresholds at 66% and 33% HP). Cycles through *Botnet Batch* summons, *Hash Hammer* lane slams, *Rig Drops*, counterable *Thermal Spike* (block with **VRAM Bulwark**) and *Memory Leak* (block with **Raster Bomber**) orbs, and *Overheat* windows (`2x` damage taken). Drops `◈ 100` on defeat.

### Deployable Cores
| Core | Role | Unlock | FLOPS | BW | Heat | HP / DMG / Range |
|---|---|---|---:|---:|---:|---|
| **Scalar Core** | Balanced (Auto default) | Starting | 15 | 12 | 5 W | 85 HP · 24 DMG · 28px |
| **Rapid Core** | Rapid Fire | Clear Lv. 1 | 20 | 16 | 8 W | 75 HP · 10 DMG · 65px |
| **VRAM Bulwark** | Lane Tank / Orb Blocker | Clear Lv. 2 | 20 | 24 | 8 W | 650 HP · 8 DMG · 30px |
| **Raster Bomber** | Splash Artillery / Orb Blocker | Clear Lv. 3 | 25 | 28 | 16 W | 100 HP · 95 DMG (48px splash) · 145px |
| **Ray Core** | Precision Long-Range | Clear Lv. 4 | 25 | 32 | 20 W | 70 HP · 200 DMG · 300px |

### Render Task Resolution Ladder
Render Tasks step visually and mechanically down six animated resolution layers: **8K (480 HP) → 4K (300 HP) → 2K (180 HP) → 1080p (108 HP) → 720p (54 HP) → WIREFRAME (18 HP) → PROCESSED**. Each stripped layer pays `+5 FLOPS` (overkill preserves multi-layer rewards), and a balanced quota bag prevents all-8K spawn clustering.

### Run-Local System Upgrades
Purchased per mission with FLOPS (3 levels each; reset between runs):

| Upgrade | Unlock | Costs (Lv. 1 / 2 / 3) | Effect per Level |
|---|---|---|---|
| **VRAM Bus Width** | Starting | 100 / 175 / 275 | +25 / +50 / +75 max BW |
| **Memory Compression** | Clear Lv. 1 | 100 / 175 / 275 | -10% / -20% / -30% deployment BW |
| **Warp Scheduler** | Clear Lv. 3 | 100 / 175 / 275 | +10% / +20% / +30% auto-dispatch rate |
| **Compute Optimization** | Clear Lv. 4 | 100 / 175 / 275 | -10% / -20% / -30% deployment FLOPS |
| **Core Overclock** | Clear Lv. 5 | 100 / 175 / 275 | +8% / +16% / +24% attack rate |
| **Thermal Management** | Clear Lv. 7 | 160 / 248 / 384 | +35 W heat cap, +0.09/tick cooling, instant -25 W vent |

### Hardware Lab (GPU Shop System)
Unlocks permanently after clearing **Level 1** (accessible directly from the Campaign Map facility or the Contextual Menu):
- **Free Starter GPU:** Clearing Level 1 grants a one-time free choice of one Generation 1 GPU before advancing to Level 2.
- **9 Permanent GPUs (3 Generations × 3 Architectures):** Players spend permanent Cryptocurrency (`◈`) to buy, inspect (with side-by-side stat comparisons against their installed card), and equip GPUs that apply persistent mission-start multipliers to **Compute Power** (friendly damage), **Memory Bandwidth** (max capacity and base recovery), and **Cooling Performance** (base heat dissipation from Level 8 onward). The equipped GPU is mounted visually on the motherboard HUD.
  - **Gen 1 — Entry Level** (*Lv. 1 clear, `◈ 30`*): `Vector G1` (+5% Compute), `Buffer M1` (+5% BW), `Fusion E1` (+2.5% Compute / +2.5% BW / +5% Cooling)
  - **Gen 2 — Performance** (*Lv. 3 clear, `◈ 250`*): `Vector G2` (+15% Compute), `Buffer M2` (+20% BW), `Fusion E2` (+7.5% Compute / +10% BW / +15% Cooling)
  - **Gen 3 — Advanced** (*Lv. 7 clear, `◈ 650`*): `Vector G3` (+30% Compute / +5% BW), `Buffer M3` (+5% Compute / +35% BW / +5% Cooling), `Fusion E3` (+15% Compute / +15% BW / +30% Cooling)
- **Onboard Safeguard — Integrated Graphics (`◈ 75`):** Unlocks after Level 1. Automatically triggers an emergency lane sweep when a regular workload breaches the CPU socket (one charge per active lane, restored every mission; deals 5% max HP on boss contact).

---

## Development

### Tech Stack & Architecture
- **Frontend:** Vanilla HTML5 Canvas (`board`, HUD art, and Guide/Reward sprite previews), CSS3 Grid/Flexbox responsive layout, and modular JavaScript (`game.js`) with zero external runtime dependencies.
- **Audio:** Pooled `HTMLAudioElement` SFX bank + Web Audio API fallback synthesizer, sequential Guide bootup-to-looping-drone ambience, and a persistent Master/Music/SFX audio mixer (`kd_audio_settings_v1`).
- **Assets:** Custom 6-frame pixel sprite sheets for all 5 cores, 6 Render Task resolution tiers, 2 bosses (`HoverBoss.png`, `SpiderBoss.png`), 3 CPU socket damage states, and procedural top-down SVG GPU cards for the Hardware Lab.
- **Persistence:** Client-side `localStorage` with schema validation and safe session-only fallbacks (`kd_campaign_progress_v1`, `kd_campaign_units_v1`, `kd_hardware_progress_v1`, `kd_gpu_concepts_v1`, `kd_audio_settings_v1`, `kd_best_wave`).

### File Structure
```text
core-breach/
├── index.html          # Main entry point, HUD, modals, Hardware Lab, and Guide
├── style.css           # CRT/PCB theme, responsive layout, and animations
├── game.js             # Fixed-tick simulation, rendering, campaign, audio, and Hardware Lab
├── thumbnail.png       # 800x450 gallery thumbnail
├── README.md           # Project documentation
├── assets/
│   ├── audio/          # Guide, Level, UI, and Unit OGG/WAV sound effects
│   ├── board/          # CPU socket damage-state artwork
│   ├── enemies/        # 6-frame Render Task resolution walk sheets
│   └── sprites/        # 6-frame unit and boss sprite sheets
└── tests/
    ├── campaign-combat.test.cjs
    └── browser-layout.cjs