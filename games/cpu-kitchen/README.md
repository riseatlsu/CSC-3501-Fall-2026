# CPU Kitchen: Build the Kitchen

**CSC 3501 Game-Based Learning Project**<br>
**Author:** Luc Doan<br>
**Topic:** The CPU and its components: the datapath and the fetch-decode-execute cycle

▶️ **Play online:** https://riseatlsu.github.io/CSC-3501-Fall-2026/games/cpu-kitchen/ (after this project is added to the gallery)<br>
▶️ **Play offline:** open `index.html` in any modern browser. Nothing needs to be installed.

![An ADD order gets stuck at the Registers because there's no ALU. After adding the ALU and a belt, the order is served.](screenshots/demo.gif)

*An ADD order gets stuck at the Registers (there's no ALU). After adding the 🔥 ALU and one belt, it's served, and ADD is added to the Recipe Book.*

| Title screen | Recipe Book |
|---|---|
| ![Title screen with the Play button and level list](screenshots/menu.png) | ![Recipe Book showing each instruction's path](screenshots/recipe-book.png) |

---

## Overview

A CPU works like a restaurant kitchen. In **CPU Kitchen**, the player is the builder: they buy CPU parts, place them on the kitchen floor, and connect them with conveyor belts (buses). When they press **▶ Open kitchen**, each order (an instruction) travels along the belts through the parts it needs.

If a part or a belt is missing, the order gets stuck exactly there, with a red marker on the problem. The game shows what's wrong instead of telling the player, so they learn which parts each instruction needs and how data moves between them.

| CPU part | Kitchen nickname | Role in the game |
|---|---|---|
| 🔢 Program Counter (PC) | order number | Every order starts here: it points to the next instruction |
| 🥫 Memory (RAM) | pantry | Holds instructions and data. Data trips are slow (10 ⏱) |
| 📌 Instruction Register (IR) | ticket rail | Holds the instruction being executed |
| 👨‍🍳 Control Unit | head chef | Decodes the instruction and sends it down the right path |
| 🥣 Registers | bowls | Fast storage for the numbers being worked on |
| 🔥 ALU | stove | Does the math |
| 🧊 Cache | fridge | A fast copy of recently used memory data (hit = 1 ⏱) |

## Learning objective

> After playing, the player should be able to **identify the main CPU components** (PC, memory, IR, control unit, registers, ALU, cache) and **trace the path that instructions and data take between them** during fetch/decode and during ADD, LOAD, STORE, JUMP, branch (BEQ), and offset-LOAD instructions. They should also be able to **explain how a cache speeds up repeated memory accesses**.

This is measured in the game. A player can only finish a level by building a working datapath for every order. Stars reward building it with no extra parts or belts (within the "chef's par" cost) and getting it right on the first try. Unused parts are flagged with 💤 after each successful run. Level 4 can only be passed by using the cache correctly.

## How to play

Press **▶ Play** on the title screen. It always starts the next level you haven't beaten (and Endless once every level is done). The first time, a short story sets the scene: you're the new manager of a kitchen that opens tonight, every order is a CPU instruction, and every station is a part of a CPU.

**New ideas are taught before the puzzle.** Levels 2–7 each open with a short **"New"** card that explains the level's new idea (the ALU and registers, LOAD/STORE, the cache, JUMP, BEQ, address calculation) without giving away the belts. A **🆕 … · What's new?** button next to the goal reopens it at any time.

1. **Drag a part** from the Parts list onto an empty floor tile (each part has a cost). Or tap the part, then tap a tile.
2. **Drag a placed part** to move it. Its belts come along. Drop it on another part to swap them.
3. **Tap two placed parts** to add a conveyor belt between them (💰1). Tap the same pair again to remove it.
4. Press **▶ Open kitchen** and watch every order travel through your kitchen. Or press **⏭ Step** (or the **S** key) to send **one order at a time**: after each order the game pauses, lights up the path that order took in green, and explains it ("Order 2 of 3: ADD R3, R1, R2 went Control Unit → Registers → ALU → Registers, 6 cycles"). Then choose **⏭ Next order**, **▶ Run the rest**, or **⏹ Stop** to go back and change the kitchen. A stepped run counts as one try, like a normal run.
5. **↶ Undo** (or Ctrl+Z) takes back your last change: a placed, moved, or removed part, a belt, or even Clear.
6. If an order gets stuck, the game shows **where** it stopped, but not what's missing. Players have to work out where that instruction goes next.
   - **💡 Hint** reveals the missing part or belt (the belt shows as a red dashed line). Before the first run, it gives a general tip for the level.
7. **⏩ Fast** speeds up the animation for quick retries. **🔇/🔊** turns the sound effects on or off. They start off, so the game is quiet in a classroom. **❓** shows how to play at any time.

**⏱ Clock cycles** measure how long the orders take: each step along a belt costs 1, reading or writing data in memory costs 10, and a cache hit costs 1. The cycle counter and a key explaining it appear from Level 3 (the first level with memory trips), and slow memory trips show "+10 cycles" as they happen.

Belts end in round **connector plugs**, so you can always tell which two parts a belt joins, even when it passes under another part.

The shop reminds players to *"Buy only what your orders need."* You have a **budget**, so buying everything isn't the smart move: you have to work out which parts the orders actually need.
- The budget is **soft**. You can go over it, but the 💰 counter turns red and you lose the money star, so a player is never locked out.
- After a successful run, any part or belt the orders never used is marked **💤 not used** (and the belt fades), so players can see for themselves what was wasted.

## 📖 Recipe Book

The **Recipe Book** (on the title screen, and the 📖 button during levels) is a one-page reference for every instruction type: fetch & decode, ADD, LOAD, STORE, LOAD with a cache, JUMP, BEQ, and offset LOAD. Each page shows the instruction's path as a chain of parts, with a one-line explanation of why.

Pages start locked 🔒 and unlock as the player beats the level that teaches them, and the results screen announces each new page. By the end, the player has built a summary of the whole learning objective.

During a level it works like notes: it only shows paths from levels already beaten, so it can't give away the current level. It's hidden in **Endless**, which is for practicing the paths from memory (💡 Hint and the summary after each round still help there).

## Levels

| Level | Orders | What it teaches |
|---|---|---|
| 1 · Take the Order | Read ticket #0 | Fetch & decode: PC → Memory → IR → Control Unit |
| 2 · First Dish | `ADD R1, R2, R3` | ALU instructions use Registers → ALU → Registers (no memory) |
| 3 · Pantry Run | `LOAD`, `ADD`, `STORE` | Different instructions take different paths: LOAD is memory → register, STORE is register → memory |
| 4 · Rush Hour | 3 × `LOAD R?, [10]`, in 30 clock cycles or less | Without a cache it takes 42 cycles. With the cache, only the first LOAD is a miss: 26 cycles. The ALU is a decoy |
| 5 · Full Menu | `LOAD`, `ADD`, `STORE`, `JUMP`, in 40 clock cycles or less | JUMP changes the Program Counter, so the whole datapath comes together |
| 6 · If This, Then That | `ADD`, `BEQ R1, R2, 0`, `BEQ R2, R2, 0` | Branches: the ALU compares two registers, and its answer changes the Program Counter (ALU → PC). One BEQ jumps, one doesn't |
| 7 · Smart Pantry | `LOAD R1, 8(R3)`, `ADD`, `STORE` | Address calculation: the ALU adds base + offset before memory is read (ALU → Memory), the real MIPS way of reading `array[i]` |

## 🍽️ Endless Service (replay mode)

The 7 levels are the guided introduction. **Endless Service** is for players who want to keep practicing:

- **New menu every round.** Each round generates a random menu of orders that gets harder over time:
  - first single ADDs;
  - then LOAD and STORE;
  - then JUMP;
  - from round 7, branches (BEQ) and offset LOADs too;
  - then "rush" rounds where several LOADs read the same address, and only a cache beats the time limit;
  - later, longer menus and tighter budgets.
- **Fresh floor every round.** The floor clears each round, so every menu is a new "which parts and paths does *this* need?" puzzle.
- **Budget and time limit.** The game works out the cheapest correct kitchen for each menu (by tracing every order's route) and sets the budget a little above it. The slack shrinks as rounds go on. Time limits are set so the intended kitchen always fits.
- **Between rounds:** a summary shows the path each type of order took through your kitchen, to reinforce the datapath.
- **3 lives ❤️❤️❤️.** Pressing ▶ before a Program Counter is placed just reminds you to build first, without costing a life.
  - Getting stuck or missing the time limit costs a life, and you retry the same round.
  - Finishing over budget costs a life, but you move on.
  - A **perfect round** (first try, at the chef's price) earns a life back.
- **Score.** Your best number of rounds served is saved and shown on the menu.
- **Rules up front.** The first time Endless starts, a short card explains the hearts: what loses a life, how to win one back, and when the kitchen closes. Clicking the hearts (or ❓) shows it again.

The generator was tested by producing 300 random rounds and checking that every one is solvable within its budget and time limit.

## Simplifications (stated honestly)

- **Plain LOAD addresses:** `LOAD R1, [10]` uses a fixed address for simplicity. Level 7's `LOAD R1, 8(R3)` shows the real MIPS way, where the ALU calculates the address.
- **Branch targets:** in a real MIPS CPU, a separate adder calculates the branch target. Here, the ALU's comparison result goes straight to the Program Counter.

- **Fetch costs:** fetching an instruction costs 1 ⏱ per step. Only data trips to memory are slow (10 ⏱), so the cache's effect is easy to see.
- **Cache:** the cache only holds data that was LOADed. STORE writes straight to memory.
- **Belts:** belts are undirected. In a real CPU, buses and control lines carry signals in specific directions.
- **One instruction at a time:** the game runs instructions one at a time (no pipelining).

## Technical details

- Pure **HTML5 + CSS + vanilla JavaScript**. No frameworks, build step, or installation.
- **Files:**
  ```
  cpu-kitchen/
  ├── index.html        page structure (loads the scripts below, in order)
  ├── style.css         kitchen look, animations, phone/tablet layout
  ├── thumbnail.png     800 × 450 gallery image
  ├── README.md
  ├── screenshots/      demo GIF and screenshots used in this README
  └── js/
      ├── data.js       CPU parts + prices, instructions, the 7 levels, Recipe Book pages
      ├── helpers.js    shared utilities, saving settings, sound effects
      ├── board.js      the floor: placing/moving parts, belts, undo, drag & drop, drawing
      ├── kitchen.js    "Open kitchen": order routes, checking, animation, results, story, Recipe Book
      ├── endless.js    Endless Service: random menus, budgets, lives
      └── main.js       title screen, ▶ Play, button wiring, test hook
  ```
  Each file starts with a comment explaining its job, so it's easy to find, explain, or change any part of the game.
- Works offline. The Google Fonts link is optional and falls back to system fonts.
- Drag and drop uses Pointer Events, so it works with a mouse and with touch. Tapping works as an alternative everywhere.
- Works on desktop, tablet, and phone. On small screens the parts become a swipeable strip above the floor. Respects `prefers-reduced-motion`.
- Stars and settings (fast mode, sound) are saved in `localStorage`. If storage is unavailable, the game still works.
- Sound effects are generated with the Web Audio API, so there are no audio files to load.
- **Testing:** opening `index.html?autotest` exposes `window.__kitchen` helpers. These were used to:
  - check that every level can be solved within its budget, at the chef's par cost;
  - play several Endless rounds, lose all lives, and reach game over;
  - check that missing parts, missing belts, and a cache-less Level 4 fail with the right message.

## Testing & iteration

I designed, playtested, and rebuilt this game several times, based on what I found while playing each version.

### Version 1: "Fetch! Decode! Execute!" (step-by-step)
The first version guided each instruction through fetch → decode → execute → memory → write-back. The player answered a prompt at every step.

| Feedback from playtesting | What I changed |
|---|---|
| "Too complicated at first: too many components and too much to read" | Added a spotlight on the part to click, showed only the parts each level uses, a guided first instruction, shorter prompts, and one-question decoding |
| "Kitchen words like stove, bowl, and jump are hard to understand" | Switched to real CPU terms first (ALU, Registers, Program Counter), with kitchen nicknames as small notes |
| "It feels like just following instructions" | Tried a write-your-own-program mode |
| Overall: still too much reading, too complicated, quiz-like, no action | **Rebuilt the game from scratch** as a hands-on puzzle (Version 2) |

### Version 2: "Build the Kitchen" (this game)
Players build the CPU datapath themselves, and the game *shows* what's wrong instead of telling them.

| Playtest finding | Fix |
|---|---|
| Error messages named the missing part, so players could fix things without thinking | Messages now only say *where* an order is stuck. 💡 Hint reveals the answer |
| Watching the animation again on every retry was slow | ⏩ Fast mode |
| A belt passing under another part looked connected to it | Round connector plugs at each belt's ends |
| A player bought an unneeded part, ran out of money, and got stuck with no way forward | Soft budget (you can go over, but lose the money star), plus 💤 "not used" markers after each run |
| Bug: leaving for the menu mid-run popped up a "Level complete" window | Fixed |
| Endless: pressing ▶ on an empty floor cost a life; the stuck message during fetch was misleading; on phones, orders were hidden below the floor | All fixed |
| Tapping only (no dragging) felt clunky | Added drag & drop (mouse and touch) |
| The empty grid looked like a spreadsheet | Kitchen floor, counter spots, wall with an order window, empty-floor hint, 3 × 3 layout |
| Mistakes were tedious to fix by hand | ↶ Undo |
| Players wanted a reason to keep playing | 🍽️ Endless Service mode |
| Next to the other games in the gallery, the menu looked like a web page, not a game | New title screen with a big ▶ Play button that continues where you left off, and an animated mini kitchen |
| The paths were only shown once, after each level | 📖 Recipe Book: every instruction's path in one place, unlocked level by level |
| The game started with no context | A short story intro before Level 1 |
| A first-time playthrough found that new ideas (cache, JUMP, BEQ, address math) were only explained *after* solving a level | A **"New" card** before each of Levels 2–7 explains the idea first, and a **🆕 What's new?** button reopens it |
| The Cache was in the shop on Levels 2–3, before it had been explained or was useful | The Cache first appears in the shop on Level 4, the level that introduces it |
| The cycle counter showed on Levels 1–2, before cycles were explained | The counter now appears on Level 3, together with the cycle key |
| Players had to leave a level to look up a path they'd already learned | 📖 Recipe Book button during levels (hidden in Endless, which tests memory) |
| All orders ran in one go, which was too fast to follow on longer menus | **⏭ Step mode**: one order at a time, with the path lit up and explained after each order |
| Long tips were squeezed next to the buttons and cut off on 768-pixel-tall laptop screens | The message now has its own full-width line above the buttons |
| Endless didn't explain the hearts until you lost one | An Endless rules card before Round 1 (and on ❓ or clicking the hearts) |
| Dragging a part selected its text, so the next drag grabbed the text | Text on the board and shop can't be selected while dragging |

### Automated testing
Using the `?autotest` hook, automated browser tests (Playwright/Chromium) were run after every change:
- **Levels:** every level is solved at the chef's par cost, by script and by real clicks and drags.
- **Failure cases:** missing parts, missing belts, a cache-less Level 4, and over-budget builds each fail with the right message.
- **Endless:** 300 randomly generated rounds were checked to be solvable within budget and time. Several rounds were played through, then all lives were lost on purpose to reach game over.
- **Interaction:** drag and drop (mouse and simulated touch), Undo, and leaving mid-run.
- **Layout:** a phone-size screen (no sideways scrolling).
- **Deployment:** the game was served from a local web server in a GitHub Pages-style subfolder (`/CSC-3501-Fall-2026/games/cpu-kitchen/`) to confirm every file loads.

## Development

- **Design:** based on the assignment's "Build Your Own CPU" example and its datapath example (*"construct the path taken by different instructions through processor components"*), played as a puzzle. See **Testing & iteration** above for how the design evolved.
- **Content sources:** CSC 3501 lecture slides (CPU, Memory & Storage) and Patterson & Hennessy, *Computer Organization and Design*.
- **Solo project:** built by one person.
- **Use of generative AI (as allowed by the course policy):**
  - **My part:** I chose the topic and the kitchen theme, made the design decisions (including scrapping the first version and rebuilding it as a puzzle), playtested every version, and decided what to change at each step (see **Testing & iteration**).
  - **AI's part:** I used Claude, an AI assistant, to brainstorm ideas, write code, run the automated tests, and draft this README.
  - **Responsibility:** as the course policy says, I am responsible for the accuracy of the content. The simplifications are listed openly above.
