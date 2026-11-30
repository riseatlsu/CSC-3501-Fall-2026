# Overclocked: File Structure

All game code lives in this folder. Open `index.html` to play. The game is plain HTML, CSS and JavaScript, with no build step.

## Core files

| File | What it does |
|---|---|
| `index.html` | Page skeleton, the `<script src>` tags (loaded in a fixed order, `main.js` last) and the modals |
| `style.css` | Layout (100dvh), collapsible MENU, timing bar, left dock (Tutor, Speed Testing, Instruction Lab) |
| `js/content.js` | Data: PARTS, STAGES, TAGS, FAULTS, CONFUSIONS, CHIP_ERAS, CHAT_QA |
| `js/core.js` | Game state, the iron law `cpuMetrics()`, CHIP_ERAS helpers, timing bar and the ADD / LW / BEQ tracer |
| `js/engine.js` | Mini game engine: timer, stars, 70% accuracy gate, stage hub |
| `js/main.js` | Save and load, income and fault timers, timing loop, startup |

## Interface files

| File | What it does |
|---|---|
| `js/ui.js` | Collapsible MENU: STAGES, UPGRADES, PARTS LAB, PROGRESS, SETTINGS |
| `js/chip.js` | Isometric 3D chip (SVG), install animation, dismissible fault diagnosis |
| `js/bot.js` | Tutor: hints, confusion comparisons, Q&A drawer, part demos |
| `js/theater.js` | Tutor badge, mastery donut charts, stage briefing and debrief |
| `js/benchmark.js` | Speed Tests: 3 client benchmark missions (Time = IC × CPI × T, before and after, ISA trade-off) |
| `js/welcome.js` | Welcome screen and the 5-stage CPU evolution finale |
| `js/feedback.js` | Player feedback form (saved in localStorage) |

## Mini games (`js/games/`)

| File | Stage and game |
|---|---|
| `cu.js` | Stage 1 · Dispatcher (ALU vs REG vs MEM) |
| `alu.js` | Stage 1 · Bit Flip (4-bit logic, unsigned carry-out, signed V flag from Lv2) |
| `regs.js` | Stage 1 · Keep It Close (register pre-loading) |
| `clock.js` | Stage 2 · Clock Sync (setup window) |
| `pipe.js` | Stage 2 · Hazard Lab (procedural 2/3-instruction forwarding, load-use, structural, flush) |
| `decoder.js` | Stage 3 · Crack the Opcode (6-bit encode and decode) |
| `l1.js` | Stage 4 · Cache Keeper (2/3-way set-associative mapping, trace LRU) |
| `l2.js` | Stage 4 · Memory Sorter (size and frequency hierarchy, no spoilers) |
| `fpu.js` | Stage 5 · IEEE-754 Builder (8-bit S\|EEEE\|MMM minifloat) |
| `cores.js` | Stage 5 · Core Scheduler (multi-core dispatch with live Amdahl speedup) |
