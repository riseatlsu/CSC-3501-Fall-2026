# Bit Cycler

A tycoon + rhythm game where every beat is one CPU clock cycle. You are the processor's control unit: route each instruction to the right unit on the beat, wait out data hazards, guess branches, and earn money from contracts to buy the hardware that does those jobs for you, from a single-cycle CPU to a pipelined one with forwarding, branch predictors, a cache, and a superscalar CPU that starts two instructions at once.

Made for CSC 3501 (Computer Organization), Fall 2026.

## How to play

The game opens on a dark screen: press any key to switch the computer on. It boots from your save, then shows the main menu as the computer's own disk.

**The goal: pay the lease.** Smallware's computers are leased, and the lease is paid every Friday when you log off: $350 the first week, then half again each week ($525, $788, $1,181, $1,772, $2,658). Whatever you can't pay is added to the next Friday. After the sixth Friday the game ends: congratulations if Smallware paid it all, and the computers carried out if it didn't. The calendar marks every payment, and the board shows the next one beside the date.

**Earning it.** Take contracts from the board. Each one is a program you play as a song: notes fall to a line, one beat per clock cycle, and each note is an instruction. Finish, get paid, and spend it in the shop on a faster CPU, so bigger contracts come within reach. A mistake never ends a song: the CPU just loses a cycle, and the results show what it cost.

**Playing a song**
| Key | What it does |
| --- | --- |
| `D` / `F` / `J` | Route the instruction on the line to its unit: ALU (math and logic), MEM (loads and stores), BRANCH |
| `Space` | Stall for a cycle, when the instruction needs a value still being computed (pipelined CPUs) |
| `J` / `K` | Branch prediction (tier 4 and up): guess the branch not taken / taken |
| Two lanes at once | Superscalar (tier 7): two instructions that can start together fall side by side from the top, a chord: press both lanes to start them as a pair. They can pair when each needs a different unit, the second doesn't need the first's result, and a branch comes second; one key is never wrong, just slower, and a chord on two that can't pair throws both away |
| `G` / `H` | Clock down / up 10% (above 100% needs the overclocking upgrade, and heats the chip) |
| `Q` (or `Esc`) | Pause menu: resume, restart, or go to the board, the calendar, the shop, the settings or the main menu |

Each song opens with a short count-in naming its music and the loop's key registers (`NEXT`, `END`). The music follows you: it moves on only when the CPU gets work done, so a stall makes it wait, a missed beat makes it skip, and a wrong guess stops it like a tape. After every song you watch its replay (`←` / `→` speed, `Space` pause, click anything to learn what it is), then the results: on time or late, the pay, the time the whole job took at your pace, and where the cycles went (CPI). Press `T` and TICK explains the numbers: what each lost cycle was, time per instruction, and how your CPU compares with the ones it improves on.

**Menus.** Arrows choose, `Enter` opens, `Q` (or `Esc`) goes back (on the board, the calendar and in the shop it opens the pause menu), `M` turns the computer's hum on or off. On the main menu: CONTINUE, NEWGAME, PRACTICE (your CPU, with notes that wait for you), SAVES (three slots, export and import), BRIEFS (every lesson TICK gives, to play again, and TICK's welcome), SETTINGS, README.TXT and CREDITS.TXT, SHUTDOWN. On the board: `L` logs off for the day, `C` opens the calendar, `S` opens the shop. In the shop: `Enter` buys, `B` goes back to the board.

**Settings.** The difficulty, how fast songs go: RELAXED (80%, with wider timing), EASY (100%), MEDIUM (115%, where you start) or HARD (150%); the pay is the same at every one, and practice always plays relaxed. Then the tutorial (how much TICK explains: full, short or off), START OVER (erases every save and brings back TICK's first tutorial), REDUCED MOTION (things jump into place instead of moving, and nothing bobs or pulses), audio calibration (line the light up with the click), volume, the hum, CRT effects and dark mode for the 90s desktop.

**A deep pipeline, if you want it.** Once you can guess branches on the 32-bit chip, the shop sells a deep pipeline: ten shorter stages, so the clock runs 1.5x faster, but a wrong guess throws away 4 cycles of work instead of 1. Switch it on or off in the shop whenever you like: it pays off if you (or your predictor) guess well. At the very top clock it gains nothing, as real chips found. (Stylized: real deep pipelines lost 10-20 cycles per wrong guess.)

**The workday.** Each day is 8 hours of your CPU's time, from 9:00 to 5:00. Every job uses up its time (at the pace you played it), and is due a few hours after you take it; a job your CPU couldn't finish before 5:00 waits until tomorrow (LATER). Jobs are sized to your CPU: easy, fair and stretch (tight: a sloppy run is late). Offers last a day or two. Choosing or hovering over a job shows on the workday bar how long it would take and when it would be done. Press `L` to log off: the day's timecard, then a new morning with new jobs. Finishing late pays half. Jobs come from five computer companies, each with its logo on the job sheet.

**Status and the inbox.** You work at SMALLWARE, a small start-up that runs jobs for the five companies; your computer is one of its terminals. Every job you finish on time builds Smallware's name, and its STATUS (UNKNOWN, LOCAL, TRUSTED, RESPECTED, FAMOUS) shows under your money on the board. A bigger name means better pay, and late jobs hurt it. Press `E` on the board for the inbox: Smallware's welcome and orientation, notes from the founder as your status grows, and thanks from each company as you do more work for it.

The calendar (`C`) shows the month from November 1: what each day earned (pick one for its timecard), today, and the days offers end.

**Eras.** Your computer's look follows its CPU chip. Each wider chip you buy in the shop moves it into the next era: a green CRT (8-bit), DOS (16-bit), a 90s desktop (32-bit) and a modern terminal (64-bit).

**Wider data.** A wider chip also takes jobs on wider numbers: 16-bit, 32-bit and 64-bit data (2, 4 and 8 bytes each), and they pay more. The program is the same loop, loading and storing a whole number at a time (`lh`, `lw`, `ld`; `sh`, `sw`, `sd`), and the registers and memory show the numbers. Wider numbers take more memory, so they fill the cache faster: with 32-bit data, every number takes a whole 4-byte cache block. (Approximate: the 64-bit registers are exact up to 2^53, far past any number the game uses.)

**Bigger caches.** In this game a block of memory can go in any line of a cache, and when the cache is full the line used longest ago makes room, so a miss is either a block's FIRST USE or a cache TOO SMALL to keep it. (Simplified: real L1 caches are seldom built that way, since every line would have to be checked at once; they use sets instead.) Once you own a cache level, the shop sells its **size steps**, two for each level, one at a time. Each step doubles the level's blocks, so it holds twice as much and each trip brings back more of the data next to what was asked for: fewer misses of both kinds. The L1 goes from 16 to 32 to 64 bytes, but a bigger L1 block takes longer to send from RAM: 66 ns, then 76, instead of 61. A bigger L2 or L3 block costs nothing extra. (Approximate: the 5 ns to send each extra 4 bytes is a round figure; the textbook's point is that a bigger block costs more per miss.)

**Jobs that fit your hardware.** Once you've bought parts, most new contracts on the board are ones your parts make faster, your newest part most often, so you see it at work job after job. Some are written for it: after SUPERSCALAR, companies send loops unrolled to handle two numbers a pass, so more instructions can start in pairs. The job sheet says what the part saves on that job, for example "YOUR SUPERSCALAR: 29% FASTER ON THIS JOB".

**More levels.** With the 32-bit chip the shop sells an **L2 cache** behind the L1: 128 bytes (up to 512 with its size steps), enough for a whole 32-bit job's data. When the L1 misses, the L2 is checked next, and if it has the data it answers in 6 ns instead of RAM's 66. With the 64-bit chip comes an **L3**: 256 bytes (up to 1,024), room for a whole 64-bit job, answering in 18 ns. Each level is bigger and slower than the one above it, and every miss checks them in turn, so a trip all the way to RAM gets a little longer with each level (78 ns with all three). You don't press anything for them: the song shows which level answered and makes you wait as long as it took, and the results show where your loads were found and their **average memory access time** (AMAT: a hit's time plus each miss's share of its trip down). (Approximate: real L2 and L3 caches are thousands of times bigger, and their times vary; the textbook's example L2 takes 5 ns. A lower level's bigger block is assumed to arrive behind the bytes the CPU asked for, so it adds no time.)

**TICK teaches as you go.** TICK, the robot who lives in the computer, welcomes you on the main menu, shows you around the contract board and walks you through your first job (a bakery's till) instruction by instruction, and teaches each new part of the CPU on the real screen the first time it comes up, pointing at it and holding up pictures; then a practice, where notes wait for you and TICK explains each new idea once, as it comes up (after the first practice, a wrong key gets a word from him in the corner, and you play on), then the real thing. Press `Enter` to see the rest of what TICK is saying, and `Enter` again to go on. With the full or short tutorial, TICK also walks you through your first day: the workday, the job grades, logging off and the timecard, and the calendar. When you take your first job, he asks how much to explain: the full tutorial (every instruction up close), a short one (each new part), or none. Every lesson is in BRIEFS on the main menu, whatever you choose. On the board, the job sheet shows the chosen contract: at the top, the company's logo, its name and the job; in the middle, what it pays (at your status's rate), how long your CPU would take and when it's due; along the bottom, the details: the loop you'll play, its notes, and the memory it uses.

## Educational purpose and learning objectives

**Learning objective.** After playing, the player should understand a pipelined CPU's control decisions: determine which unit of the microprocessor each instruction must be routed to, when it has to wait for a value that isn't ready yet, and which way a branch is likely to go, and explain how each decision changes the CPI.

**How the game measures it.** The player *is* the control unit, so each of those decisions is a call they make on the beat, and the game counts every one: routing (the right unit or not, from tier 1), hazards (stalling when a value isn't ready, and only then, from tier 2) and branches (each guess, from tier 4). Missed and off-beat presses are timing, not understanding, so they don't count. Each job's results card shows its right calls ("RIGHT CALLS: ROUTE 60/60  HAZARD 4/5  BRANCH 12/14"), and REPORT.TXT on the main menu shows the share of right calls of each kind over all jobs and the last five, and charts each kind job by job, so a player's improvement shows. Press `T` on the results card and TICK explains how the job's calls and lost cycles add up to its CPI.

### Concepts covered

Each idea is something the player does or feels in a song, not a question asked between songs. The chapter numbers are from Patterson & Hennessy, *Computer Organization and Design* (RISC-V edition).

| Concept | Where you meet it in the game |
| --- | --- |
| **Instruction classes and the datapath** (Ch. 2, 4.1-4.4) | Tier 1: every note is a RISC-V-style instruction (`add`, `addi`, `lb` / `lw` / `ld`, `sb` / `sw` / `sd`, `beq`, `bne`), and you route it to the unit that runs it: the ALU, memory, or the branch unit. A wrong unit costs a cycle |
| **CPU performance** (Ch. 1.6) | Every job sheet works out *CPU time = instructions x CPI x clock period* for your CPU, and the results show where the cycles went. Faster clocks, fewer stalls and better guesses each lower one factor |
| **Pipelining** (Ch. 4.5-4.6) | From tier 2 the note highway is a five-stage pipeline (IF, ID, EX, MEM, WB): notes fall through the stages, and *n* instructions take *n* + 4 cycles when nothing stalls |
| **Data hazards and stalls** (Ch. 4.7) | A note that needs a value still being computed must wait: you press `Space` to stall. Without forwarding, an instruction right after the one it depends on needs 2 stalls, one two back needs 1, and three back needs none (the register file writes in the first half of a cycle and reads in the second). An unneeded stall wastes a cycle |
| **Forwarding** (Ch. 4.7) | Tier 3's forwarding unit removes the ALU stalls; only a load used by the very next instruction still needs one stall (the load-use hazard) |
| **Control hazards and branch prediction** (Ch. 4.8) | Branches are decided in ID, so the instruction fetched behind a taken branch is flushed (1 cycle). From tier 4 you guess each branch (`J` / `K`); tiers 5 and 6 add 1-bit and 2-bit predictors, which you can see guess (and override), and the 2-bit one misses less on a loop inside a loop |
| **Deeper pipelines** (Ch. 4.8, 4.10) | The deep pipeline raises the clock but makes each wrong guess cost more, so it only pays off when guesses are good |
| **Multiple issue** (Ch. 4.10) | Tier 7, superscalar: two instructions that need different units and don't depend on each other fall side by side, and you start them together as a chord |
| **The power wall** (Ch. 1.7) | Clocking the chip up heats it; past its limit it overheats and wears. The faster clock is real, but so is the heat |
| **The memory wall and caches** (Ch. 5.1-5.4, 5.8) | RAM takes about 60 ns at any clock, so at a faster clock a load waits more cycles and the song freezes for it. An L1 cache, then an L2 and L3, keep recent data close; the song names the level that answered, misses are a block's first use or a cache too small, and the results give the average memory access time (AMAT) |
| **Word size and data width** (Ch. 2) | Each wider chip (8 to 64-bit) takes jobs on wider numbers loaded with `lh` / `lw` / `ld`, which fill a cache faster |

### What's simplified

Every figure the game teaches from is labeled where it appears; in short:

- **The 8- and 16-bit CPUs are simplified teaching CPUs** that use the same RISC-V-style instructions as the 32- and 64-bit ones; real 8- and 16-bit chips had their own instruction sets. The 64-bit registers are exact up to 2^53, far past any number the game uses.
- **Stylized, not measured:** the song's tempo for each clock speed, heat, wear and the overheat limits, the deep pipeline's 1.5x clock and 4-cycle wrong guess (real deep pipelines lost 10-20 cycles), and prices and pay.
- **Caches:** every cache in the game is fully associative with least-recently-used replacement (real L1 caches use sets), and they are thousands of times smaller than real ones so a job can fill them. Their times (60 ns RAM, 5 ns more per extra 4 bytes of an L1 block, 5 ns for an L2 lookup, 12 ns for an L3) are round figures in the textbook's range. Stores go through a write buffer and never wait.
- **Superscalar pairing** follows early chips like the Intel i960CA (one instruction per unit); the textbook's two-issue CPU is stricter (one ALU-or-branch instruction with one load-or-store).

## How it was developed

**Process.** The team kept its own repository, separate from the course repository, and worked in short sessions: each added one playable piece (a tier, a lesson, a screen), was checked, then logged in `CHANGELOG.md` with the reason for every design decision. We started from the question "what decisions does a CPU's control unit make?", built the single-cycle CPU and the five-stage pipeline simulator first, and only then the rhythm game around them, so the mechanics come from the hardware rather than the other way round. Early playtests reshaped the game: a separate pipeline diagram was too far from the notes, so the note highway itself became the pipeline; slide-style lessons were skipped, so every lesson became TICK pointing at the real screen, followed by a practice where notes wait for you.

**Technology.** Phaser 3.90 for drawing and input, TypeScript compiled with the plain `tsc` compiler (no bundler, so the compiled JavaScript runs as-is on GitHub Pages), and the browser's Web Audio API for every sound and all the music, made in code. The shop's 3D chip and the main menu's title use a small 3D renderer of our own instead of a 3D library. Nothing needs installing to play.

**Checking the computer science.** The CPU model (`src/sim/`) is separate from the drawing code, so it runs in Node and is checked by about 290 automated tests: stall counts, forwarding, flushes and cycle counts against hand-worked examples from the textbook's five-stage pipeline, both predictors, the caches' hits and misses, and the answers of thousands of generated programs. Screens were checked by driving the game in a headless browser and looking at screenshots in all four eras.

**Generative AI.** As the course allows, we used an AI coding assistant (Claude) for much of the programming, debugging and drafting of text. The team chose the concept, the mechanics and every design decision (each is recorded with its reason in the changelog), and checked the technical content against the textbook and the tests above.

## Credits

- **Made by:** Stewart Greathouse, Javin Vezinat, Ishaan Acharya, Phuc Dinh, Dimani Richardson and Z3k.
- **Engine:** [Phaser 3.90](https://phaser.io) (MIT License).
- **Fonts** (`assets/fonts/`, see its `CREDITS.txt`): [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) by the JetBrains Mono Project Authors (SIL Open Font License 1.1); IBM BIOS, IBM VGA 9x16 and IBM XGA 7x15 from [The Ultimate Oldschool PC Font Pack](https://int10h.org/oldschool-pc-fonts/) by VileR (CC BY-SA 4.0, used unmodified).
- **Sounds:** the keyboard keys are cut from ["Typing on a keyboard"](https://freesound.org/s/489424/) by SamsterBirdies on Freesound (CC0; see `assets/sounds/CREDITS.txt`). Every other sound and all the music are made in code with the Web Audio API.
