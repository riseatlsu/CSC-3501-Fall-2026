# Overclocked: CPU Builder

> An idle learning game for computer organization. Complete short challenges to assemble a 3D CPU and advance from early microprocessor designs to modern multi-core systems.

**Course:** CSC 3501, Fall 2026  
**Topic:** Computer Organization and Design: building a CPU (control unit, ALU, registers, clock, decoder, pipeline, caches, FPU, multi-core)

---

## Learning objectives

After playing, the player should be able to:

1. Identify pipeline hazards (RAW data, load-use, structural, and control) and decide whether the right fix is normal execution, forwarding, a stall, or a flush.
2. Map memory addresses to sets in a set-associative cache, decide hit or miss, and pick the correct block to replace under LRU.
3. Explain how adding or upgrading a CPU part (and choosing RISC vs. CISC) changes program run time, using the performance equation **Time = IC × CPI × cycle time**.
4. Describe how serial bottlenecks limit multi-core speedup under Amdahl's law.

---

## How to play

How the game aligns with the course

Overclocked follows the educational goals of the project: the player has to reason about the concept to make progress, and every challenge gives feedback. Quiz questions are not placed between unrelated rounds; the mini game itself is the reasoning task.

Course concept	Where it appears	What the player does	Feedback
Pipeline hazards (RAW, load-use, structural, control)	Hazard Lab (Stage 2)	Chooses Run Normal, Forward, Stall 1 Cycle or Flush for each hazard	Immediate result; the Tutor shows side-by-side comparisons when the same mistake repeats
Cache organization and replacement	Cache Keeper and Memory Sorter (Stage 4)	Maps addresses to sets, decides hit or miss, picks the block to replace (LRU); places data in the right memory level from its size and use	Hit and miss results, score and stars
Performance equation: Time = IC × CPI × cycle time	Speed Tests	Upgrades the weak part of each real workload, chooses RISC or CISC, and can turn on Overclock	A target time, a before and after comparison, and a breakdown of where the time goes
Instruction datapath	Instruction Lab and the 3D chip	Picks ADD, LW or BEQ and watches the path through the CPU parts	The path lights up on the chip
Multi-core and Amdahl's law	Core Scheduler (Stage 5)	Dispatches tasks to idle cores while serial sections wait for all cores	A live Amdahl speedup readout shows how serial work limits the gain
Hardware diagnosis	Faults	Reads the symptom and clicks the failing component	Explains why the correct part is correct and why the other parts are not

**Reviewers:** `MENU → SETTINGS → Showcase / Grading Mode` unlocks all 5 stages so you can play any stage in any order. `Full unlock` (also in Settings) is for demos and testing only: it installs every part at max level and cannot be undone except with **Reset game**, so use a fresh browser window if you want to keep your own progress.

### Mini games

| Part | What the player does |
|---|---|
| Control unit | Route each instruction to the unit that does the work |
| ALU | Flip lamps to match the result, including unsigned carry and signed overflow (`V`) flags |
| Registers | Load the needed variables into registers before time runs out |
| Clock | Latch the units together by hitting `TICK` inside the green setup window |
| Decoder | Decode bits into an instruction, or encode bits to match a key |
| Pipeline | Choose Run Normal, Forward, Stall 1 Cycle, or Flush for each hazard |
| L1 cache | Map addresses to sets and replace the right block on a miss (LRU) |
| L2 cache | Decide placement from data size and access frequency |
| FPU | Encode a decimal into an 8-bit floating-point format |
| Multi-core | Dispatch work to idle cores while serial sections limit the speedup (Amdahl's law) |

---

## How the game aligns with the course

Overclocked follows the educational goals of the project: the player has to reason about the concept to make progress, and every challenge gives feedback. Quiz questions are not placed between unrelated rounds; the mini game itself is the reasoning task.

| Course concept | Where it appears | What the player does | Feedback |
|---|---|---|---|
| Pipeline hazards (RAW, load-use, structural, control) | Hazard Lab (Stage 2) | Chooses Run Normal, Forward, Stall 1 Cycle or Flush for each hazard | Immediate result; the Tutor shows side-by-side comparisons when the same mistake repeats |
| Cache organization and replacement | Cache Keeper and Memory Sorter (Stage 4) | Maps addresses to sets, decides hit or miss, picks the block to replace (LRU); places data in the right memory level from its size and use | Hit and miss results, score and stars |
| Performance equation: Time = IC × CPI × cycle time | Speed Tests | Upgrades the weak part of each real workload, chooses RISC or CISC, and can turn on Overclock | A target time, a before and after comparison, and a breakdown of where the time goes |
| Instruction datapath | Instruction Lab and the 3D chip | Picks ADD, LW or BEQ and watches the path through the CPU parts | The path lights up on the chip |
| Multi-core and Amdahl's law | Core Scheduler (Stage 5) | Dispatches tasks to idle cores while serial sections wait for all cores | A live Amdahl speedup readout shows how serial work limits the gain |
| Hardware diagnosis | Faults | Reads the symptom and clicks the failing component | Explains why the correct part is correct and why the other parts are not |

**Feedback and progression**

- A mini game is passed with at least 70% accuracy, which unlocks and mounts that part on the 3D chip.
- Upgrading a part needs stars from its mini game, and Compute pays for the upgrade. Compute alone cannot skip the learning.
- Five stages follow the build order, from bare silicon to a modern multi-core chip.
- The Tutor tracks repeated mistakes (for example confusing the ALU with the control unit, or forwarding with a load-use stall) and gives a per-stage mastery summary.

---

## Architecture

The game is plain HTML, CSS and JavaScript. `index.html` loads the script files in a fixed order, and `main.js` loads last to start everything.

- **Content:** `content.js` holds the data: parts, stages, tags, hardware faults, common confusions, CPU eras and the tutor's Q&A.
- **State and performance model:** `core.js` holds the game state and the performance model (the iron law, `Time = IC × CPI × cycle time`) and the instruction tracer. `main.js` handles saving and loading, the income and fault timers, and startup.
- **Engine:** `engine.js` runs every mini game the same way (timer, stars, the 70% accuracy gate, the stage hub), so a mini game file only describes its own rules.
- **Mini games:** one file per mini game in `js/games/`.
- **Interface:** `ui.js` (menu and panels), `chip.js` (the isometric SVG chip, install animation and fault diagnosis), `bot.js` (Tutor hints, confusion comparisons, tutor Q&A), `theater.js` (Tutor badge, mastery donut charts, stage briefing and debrief), `benchmark.js` (Speed Tests), `welcome.js` (welcome screen and CPU evolution finale) and `feedback.js` (feedback form).

More detail is in `ARCHITECTURE.md`.

---

## Development and testing

Overclocked is built with plain HTML, CSS and JavaScript, with no framework and nothing to install. The isometric 3D chip is drawn with SVG, and progress is saved in the browser.

We built it in iterations. An early prototype was merged with the team's interface work into one modular version. Teammates then played it and gave feedback, which led to intro screens before each mini game, a clearer Speed Tests panel, a labeled instruction picker, and a decluttered sidebar. Changes went through pull requests, and scoring settings (time, star thresholds, penalties) were compared between versions to make sure they were not changed by accident.

For testing we played every stage in a fresh browser window and used Showcase mode to reach any stage quickly.

---

## How to run

No installation is needed. Play it from the course game gallery once it is published (https://riseatlsu.github.io/CSC-3501-Fall-2026/), or open `index.html` in a modern browser.

If a browser blocks local scripts, run `python3 -m http.server` in this folder and open `http://localhost:8000/`.

---

## Project structure

| Path | What it is |
|---|---|
| `index.html` | Entry point |
| `style.css` | Styles |
| `js/` | Game code: `content.js`, `core.js`, `engine.js`, `ui.js`, `chip.js`, `bot.js`, `benchmark.js`, `welcome.js`, `feedback.js`, `theater.js`, `main.js` |
| `js/games/` | One file per mini game |
| `ARCHITECTURE.md` | Notes on how the code is organized |
| `thumbnail.png` | Gallery thumbnail (800 x 450) |
| `README.md` | This file |




## Team and contributions

> Each member fills in their own row. Please write facts only (what you built, which files or modules).

| Member      | Contributions |
|-------------|---|
| Gary Ye | ChipBot tutor, stage briefing and mastery donut charts, initial welcome screen, hardware fault diagnosis, Speed Tests benchmarks, end-of-game feedback form, carry and signed overflow flags in the ALU mini game (*Bit Flip*), the Part Demo, the initial README, and merging team modules into the integrated build. |
| Evan Folse | Took the full app and Stages 1-5 and refined the UI for a cleaner look. Reworked the Stage 1, 3, and 4 mini games so they play more clearly and feel better. Added the timing bar for the clicker. Polished the Tutor, Speed Testing, and Instruction Lab UI after Gary built the core functionality. Replaced the early flat 2D CPU with the more animated chip view. |
| Jacob       |Idle clicker game concept and the name *Overclocked*, initial demo, and designed the stage mini games that replaced the earlier question-based format. Fixed and simplified the Stage 5 mini games (FPU and Core Scheduler).  |
| Bruce Brown |Hazard lab minigame in stage 2, players manage pipeline and deal with hazards. Clock sync in stage 2 where players manage different instructions, minor bug fixing|

## AI use

We utilized multiple different AIs in order to program, troubleshoot, and better understand concepts when turning them into mini games. Some of the AI platforms used are Cursor, ChatGPT, Claude, and Gemini.

