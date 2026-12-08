# Pathforge — Datapath & Control Signal Builder (x86)

**Author:** Wajid Zahid  
**Course:** CSC 3501 — Computer Organization and Design  
**Topic:** Single-cycle processor datapath and control signals for a simplified **x86-style** instruction subset, inspired by *Computer Organization and Design*.

## Learning Objective

After playing, the player should be able to trace how x86 `add`, load (`mov reg, [mem]`), store (`mov [mem], reg`), `cmp` and `je` instructions flow through the datapath (PC, instruction memory, register file, displacement, ALU, data memory, flags and multiplexers) and set `RegWrite`, `ALUSrc`, `ALUOp`, `MemRead`, `MemWrite`, `MemtoReg`, `FlagsWrite` and `Branch` so the instruction executes correctly with no unintended register, memory or flag writes.

*Measurable:* in the final round the player must configure all 8 signals for an instruction with no tips, and the game checks both the signal values and the resulting machine state (registers, memory, ZF flag and next PC).

## How Gameplay Teaches (no trivia pop-ups)

The control signals are the gameplay. Each round shows one instruction; the player toggles signals and the game **simulates the datapath from those exact signals** (`js/sim.js`):

- The diagram updates live: green wires show the paths in use, multiplexers select the matching input, and wires are labelled with live values (register reads, displacement, ALU result, ZF, memory data, write-back, jump).
- **Check Answer** compares the resulting registers, memory, ZF flag and next PC with the correct behaviour. Failures explain *why*, for example: RegWrite=1 on a store overwrites a register, ALUSrc=0 on a load routes a register instead of the displacement, or a `cmp` without FlagsWrite leaves ZF unchanged so the following `je` cannot work. Wires affected by wrong signals turn red.
- Rounds 6–7 start **misconfigured**, so the player diagnoses bugs instead of building from scratch.

## What makes this x86 (and not MIPS)

- The **first operand is also the destination** (`add eax, ecx` means EAX = EAX + ECX), so there is no `RegDst` switch.
- Loads and stores are both `mov`, with memory operands written `[ebx+4]` (base register + displacement).
- Decisions take **two steps**: `cmp` subtracts and sets the **ZF flag** (`FlagsWrite`), then `je` jumps if ZF = 1 (`Branch`).
- `add`, `sub` and `cmp` update flags; `mov` and `je` do not.
- Instructions have **different lengths** (2–3 bytes here), so the next PC is `PC + length`, or `PC + length + offset` when a jump is taken (400 + 2 + 12 = 414).

## Rounds

| Round | Instruction | Idea |
|---|---|---|
| 1 | `add eax, ecx` | two registers in, answer back into the first register, flags updated (guided) |
| 2 | `mov eax, [ebx+4]` | address = base + displacement, read memory, write register |
| 3 | `mov [ebx+8], edx` | address calculation, write memory, no register or flag change |
| 4 | `cmp eax, ecx` | ALU subtracts, only the ZF flag changes |
| 5 | `je +12` | Branch AND ZF decides the jump; target = PC + length + offset |
| 6–7 | bug hunts | broken load and store settings to diagnose and fix |
| 8 | `sub eax, ecx` | all 8 signals free, no tips |

Each round is worth 100 points, minus 20 per wrong answer (minimum 20); the maximum score is 800.

## Bonus: Signal Invaders (arcade spin-off)

`arcade/index.html` is a retro Space Invaders spin-off that practises the same x86 control signals. Instructions (`add`, `mov` load, `mov` store, `cmp`, `je`) fall from the top; the player flips the 8 control signals and fires. Correct signals destroy the instruction; wrong signals corrupt a register and the game explains why in plain language. It opens with a short story and a guided `add` tutorial, and has a beginner glossary.

- **Modes (chosen first):** Novice (very slow, mistakes cost nothing, the wrong switches glow), Intermediate, Ace and Fronchetti (fastest, with flashing and shaking visuals). The wording gets simpler in Novice and more technical in Ace and Fronchetti. A wrong answer or a breach sends the invaders back to the top. Novice and Intermediate also show a “light up N boxes” tip, explain why the switches are the answer the first time each instruction type is solved (building from add to load, store, cmp and je), and show a one-line recap afterwards.
- **Settings:** five themes (Arcade, Game Boy, Sketch Paper, N64 3D, PS2 Chrome), four fonts, sound and music volume, CRT lines.
- **Controls:** keys 1–8 flip signals, Space fires, P pauses, M toggles music, Esc closes Settings.
- Open it from the **Arcade spin-off** link on the Pathforge page, or at `/games/pathforge/arcade/`.

## How to Play / Controls

1. Read the instruction and goal at the top (locked 🔒 signals are pre-set for early rounds).
2. Click a signal tile to toggle it (`ALUOp` switches between add and subtract).
3. Watch the diagram and the **What your settings do** box.
4. Click **Check Answer** (or press Enter). **Hint** points at one wrong signal and is free; **Reset** restores the round.
5. Use **Next Round** to continue, or the round dots to revisit completed rounds. **How to play** reopens the instructions (Esc closes them).

## Run Locally

No installation or build step is needed. From this folder:

```bash
python3 -m http.server 8000
```

Open <http://localhost:8000>. All paths are relative, so the game also works from a subdirectory such as `/CSC-3501-Fall-2026/games/pathforge/`.

## Technologies

HTML5, CSS and vanilla JavaScript (inline SVG for the datapath). No libraries or images. The optional arcade spin-off loads Google Fonts (with system-font fallbacks) and makes its music with the browser’s Web Audio API.

## Technical Simplifications

- This is a **teaching model**, not a real x86 core: real x86 processors are microcoded and pipelined, while this game shows a simplified single-cycle datapath for a small subset.
- Subset: `add`, `sub`, `cmp`, `mov` (load and store with base + displacement) and `je`. No stack, `call`/`ret`, scaled indexes or other flags (only ZF is modelled).
- 4 registers (EAX, EBX, ECX, EDX) holding small integers; memory is byte-addressed with word values.
- `ALUOp` has two states: add and subtract.
- A memory bus that is not driven reads as 0.
- Don't-care signals (`MemtoReg` for store, `cmp` and `je`; `ALUSrc` and `ALUOp` for `je`) accept either value, and locked tiles show “doesn’t matter”.

## Files

```text
pathforge/
├── index.html
├── README.md
├── thumbnail.png
├── arcade/index.html        (Signal Invaders arcade spin-off)
├── css/styles.css
└── js/ levels.js · sim.js · datapath.js · game.js
```

## References

D. A. Patterson and J. L. Hennessy, *Computer Organization and Design* — the chapter on the processor (single-cycle datapath and control). The instruction forms follow the x86 (Intel syntax) subset described above.
