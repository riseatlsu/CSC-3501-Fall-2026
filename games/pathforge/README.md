# Pathforge — Datapath & Control Signal Builder

**Author:** Wajid Zahid  
**Course:** CSC 3501 — Computer Organization and Design  
**Topic:** Single-cycle processor datapath and control signals, inspired by Patterson & Hennessy, *Computer Organization and Design*.

## Learning Objective

After playing, the player should be able to trace how R-type, load (`lw`), store (`sw`) and branch (`beq`) instructions flow through the datapath (PC, instruction memory, register file, sign-extended immediate, ALU, data memory and multiplexers) and set `RegDst`, `RegWrite`, `ALUSrc`, `ALUOp`, `MemRead`, `MemWrite`, `MemtoReg` and `Branch` (PCSrc = Branch AND Zero) so the instruction executes correctly with no unintended register or memory writes.

*Measurable:* in the final round the player must configure all 8 signals for an instruction with no tips, and the game checks both the signal values and the resulting machine state.

## How Gameplay Teaches (no trivia pop-ups)

The control signals are the gameplay. Each round shows one instruction; the player toggles signals and the game **simulates the datapath from those exact signals** (`js/sim.js`):

- The diagram updates live: green wires show the paths in use, multiplexers select the matching input, and wires are labelled with live values (register reads, immediate, ALU result, Zero, memory data, write-back, PCSrc).
- **Check Answer** compares the resulting registers, memory and next PC with the correct behaviour. Failures explain *why* — for example, MemWrite=1 on an ALU instruction corrupts memory, ALUSrc=0 on `lw` routes a register instead of the offset, or Branch=1 lets a Zero flag redirect the PC. Wires affected by wrong signals turn red.
- Rounds 5–7 start **misconfigured**, so the player diagnoses bugs instead of building from scratch.

## Rounds

| Round | Instruction | Idea |
|---|---|---|
| 1 | `add` | R-type: two registers in, result to `rd` (guided, some signals pre-set) |
| 2 | `lw` | address = base + offset, read memory, write `rt` |
| 3 | `sw` | address calculation, write memory, no register change |
| 4 | `beq` | ALU subtracts, Zero AND Branch = PCSrc, target = PC + 4 + imm×4 |
| 5–7 | bug hunts | broken `lw`, `sw` and `beq` settings to diagnose and fix |
| 8 | `sub` | all 8 signals free, no tips |

Each round is worth 100 points, minus 20 per wrong answer (minimum 20); the maximum score is 800.

## Bonus: Signal Invaders (arcade spin-off)

`arcade/index.html` is a retro Space Invaders spin-off that practises the same control signals. Instructions (`add`, `lw`, `sw`, `beq`) fall from the top; the player flips the 8 control signals and fires. Correct signals destroy the instruction; wrong signals corrupt a register and the game explains why in plain language. It opens with a short story and a guided `add` tutorial, and has a beginner glossary.

- **Modes (chosen first):** Novice (very slow, mistakes cost nothing, the wrong switches glow), Intermediate, Ace and Fronchetti (fastest, with flashing and shaking visuals). The wording gets simpler in Novice and more technical in Ace and Fronchetti. A wrong answer or a breach sends the invaders back to the top. Novice and Intermediate also show a “light up N boxes” tip, explain why the switches are the answer the first time each instruction type is solved (building from add to load, store and branch), and show a one-line recap afterwards.
- **Settings:** five themes (Arcade, Game Boy, Sketch Paper, N64 3D, PS2 Chrome), four fonts, sound and music volume, CRT lines.
- **Controls:** keys 1–8 flip signals, Space fires, P pauses, M toggles music, Esc closes Settings.
- Open it from the **Arcade spin-off** link on the Pathforge page, or at `/games/pathforge/arcade/`.

## How to Play / Controls

1. Read the instruction and goal at the top (locked 🔒 signals are pre-set for early rounds).
2. Click a signal tile to toggle it (`ALUOp` cycles 00 → 01 → 10: add, subtract, use funct).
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

- Single-cycle design, one instruction per round; 7 registers; no jumps.
- The diagram is a schematic: the main control unit, ALU control, PC+4 adder and shift-left-2 block are not drawn separately (branch handling is one box).
- `ALUOp` is a 3-state input: 00 add, 01 subtract, 10 use the instruction's funct field.
- A memory bus that is not driven reads as 0.
- `imm` on `beq` is in words, so the target is PC + 4 + imm×4 bytes (400 + 4 + 12 = 416).
- `RegDst` and `MemtoReg` are don't-care for `sw` and `beq`; either value is accepted and the locked tile shows "doesn't matter".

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

D. A. Patterson and J. L. Hennessy, *Computer Organization and Design* — the chapter on the processor (single-cycle datapath and control).
