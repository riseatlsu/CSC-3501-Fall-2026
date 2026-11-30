# Hacker Highway

HTML5 digital logic racing game developed for **CSC 3501 (Computer Organization and Design)** at Louisiana State University (LSU).

## Educational Purpose

Hacker Highway connects foundational digital logic hardware directly to gameplay on a five-lane highway drive from Baton Rouge to LSU. Each lane places a logic-controlled signal barrier (`GATE 0`) ahead of the player's LSU car: solving **13 hands-on hardware and truth-table challenges** (live 1-input and 2-input logic-gate circuits, interactive Half-Adders, Full-Adders, a 2-Bit Ripple-Carry Adder, an XNOR truth table, and a 6-bit bitwise XOR rack) alongside Boolean algebra challenges flips the barrier signal green (`GATE 1`) so your car can overtake rival traffic and advance.

## Learning Objective

After completing the game, the player should be able to determine outputs for basic and inverted logic gates (AND, OR, NOT, XOR, XNOR, NAND, NOR), complete and interpret 2-input and bitwise truth tables, apply Boolean algebra and De Morgan's Law, and compute Sum and Carry-out bits for binary half-adders, full-adders, and 2-bit ripple-carry adders.

## How to Play

1. Click **Start Game** to launch Lane 1 (Very Easy) with 3 lives.
2. Each lane draws 2 questions from its 4-question pool and guarantees at least one interactive hardware or truth-table challenge per lane:
   - **Interactive Logic Circuits (AND, OR, NOT, XNOR, NAND, NOR):** Toggle gate input switches to energize wires, then click **Confirm** to verify your Boolean equation and open `GATE 1`.
   - **Interactive Binary Adders (Half, Full, 2-Bit Ripple Adder):** Inspect energized binary input wires (`A`, `B`, `Cin`), set the output latches (`Sum`, `Carry-out`, `S0`, `S1`, `Cout`), and click **Confirm** to unlock the barrier.
   - **Interactive Truth Tables & Bitwise XOR Rack:** Click `?` cells to compute every missing output bit (`0` or `1`), then click **Submit**.
   - **Boolean & Concept Checks:** Click an answer card or press `A`–`D` / `1`–`4` on your keyboard.
3. Opening `GATE 1` boosts your LSU car past rival traffic (`BAMA`, `UF`, `A&M`); wrong answers trigger a barrier rejection (`GATE 0`), cost one life, and load a fresh question in the same lane.
4. Clear all 5 lanes to reach LSU and view your Mastery Summary. Out of lives? You get one **Redemption** challenge per run to earn a life back and keep driving.
5. Use the **Sound** LED toggle in the header to mute or unmute audio (and click the cars or Victory Tiger emblem for bonus SFX).
6. Each challenge runs on a 45-second timer, tracks consecutive correct answer streaks (`STREAK xN` and Best Streak), and includes a **Show Hint** toggle for concept reminders.

## Topics Covered

- **Lane 1 (Very Easy):** Interactive `AND` and `NOT` gate circuits, interactive Half-Adder (`0 + 1`), AND gate evaluation
- **Lane 2 (Easy):** Interactive 6-bit bitwise `XOR` rack, interactive `OR` gate circuit, interactive Half-Adder (`1 + 1`), OR truth-table identification
- **Lane 3 (Medium):** Interactive `XNOR` truth table, interactive Full-Adder (`1 + 0 + 1`), interactive `XNOR` gate circuit, Boolean evaluation
- **Lane 4 (Hard):** De Morgan's Law, interactive Full-Adder (`1 + 1 + 1`), interactive `NAND` gate circuit, negated Boolean expressions
- **Lane 5 (Very Hard):** Interactive 2-Bit Ripple-Carry Adder (`11 + 11`), interactive `NOR` gate circuit, combined Boolean logic, full-adder `Cout` formula
- **Redemption:** 7-bit binary-to-decimal addition

## Development & Architecture

Built cleanly with pure HTML5, CSS3, vanilla JavaScript, inline SVGs, and HTML5 Web Audio—zero external frameworks, build steps, or third-party runtime packages are required, and all asset paths are relative for direct GitHub Pages deployment inside `/games/hacker-highway/`.

```text
Hacker-Highway/
├── index.html          # Entry point, rules, learning objective, semantic layout
├── style.css           # LSU arcade UI theme, signal barrier & highway animations
├── thumbnail.png       # 800x450 gallery thumbnail
├── README.md           # Project overview, learning objectives, architecture
├── js/
│   ├── audio.js        # AudioManager: fade clamping, mute state, music & SFX registry
│   ├── cars.js         # Inline SVG LSU Formula car, rival cars, and LSU Tiger emblem
│   ├── questions.js    # 5-lane digital logic question bank (20 questions + Redemption)
│   └── game.js         # State machine, gate/adder SVG renderers, barrier & input handling
└── assets/audio/
    ├── music/          # Menu, 5 distinct lane tracks, victory, defeat (.mp3)
    └── sfx/            # Engine start, clicks, honk, boing, crash, transition, roar, etc. (.mp3)
```

## Running Locally

Open `index.html` directly in any modern browser, or serve the repository over HTTP:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Team

- Aditya Baisakh
- Logan Allsup
- John Ramirez
- Ryan Negrin
- Bryce Sloan
