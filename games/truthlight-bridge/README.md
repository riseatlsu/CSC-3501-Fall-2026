# Truthlight Bridge

**Authors:** Luis Varela, Armand Woods, Cameron Guirdy, George Matthew Morales, Isaac Magdaleno  
**Topic:** Logic gates, truth tables and digital circuits

## Learning Objective

Players learn to read and build truth tables, use AND, OR, NOT, XOR, NAND and NOR gates, simplify logic with De Morgan's laws, and design real circuits from class (half and full adders, a ripple-carry adder, a comparator and an SR latch) by turning truth tables into working light bridges.

## Description

You wake up in a cave under LSU with a lantern and no way out. Every gap in the cave is crossed by a bridge of light, and each bridge only lights up when the circuit you build matches its truth table. Clear Chapter 1, then choose at the fork: climb **up** toward PFT, or follow the "professor" **down** into the deeper tunnels and find out who he really is.

Each level teaches one idea, and later levels build on earlier ones:

| Path | Level | Concept |
|---|---|---|
| Chapter 1 | First Light | AND gate |
| | Drip Hollow | NOT gate |
| | The Old Workings | OR gate, reading a truth table |
| | Starcrack | De Morgan's law |
| Up | The Crystal Veins | XOR |
| | The Overlook | NAND is universal |
| | The Chimney | NOR is universal |
| | The Root Hall | Majority vote (3 inputs) |
| | The Steam Tunnels | Parity |
| | Daybreak | Equality check (4 inputs) |
| Down | Twin Spans | Half adder |
| | The Tampered Gate | Comparator, troubleshooting a broken circuit |
| | Minecart Math | Full adder |
| | The Latch Gate | SR latch (memory) |
| | The Long Corridor | 2-bit ripple-carry adder |
| | The Substitute | Boss: three rounds that mix everything above |
| Side jobs | Rosa's Sensors, Old Pell's Cart Lock, Vex's Scale | Exactly-two, enable logic, 3-way comparator |

The game has two endings (one per save), 24 unlockable rewards and an original soundtrack with a different song for each deep level.

## How to Play

1. Read the **Objective** and the truth table in the panel beside the board.
2. Tap a gate in **Your pack** to place it on the board.
3. Wire it by dragging from one connector to another (or tap one, then the other).
4. Tap the input stones' switches to test your circuit. Lit wires carry a 1.
5. Wire the last gate to the **BRIDGE**, then press **Cast the bridge**. If every row of the table is right, every plank lights and you cross.
6. Stuck? Press **Hint** up to three times. Hint 1 highlights what matters in the table, Hint 2 shows which gates to use, and Hint 3 places the answer's gates and shows dashed wires for you to trace.

## Controls

- **Mouse or touch:** everything in the puzzles.
- **Fork room:** A/D or arrow keys to walk, W/S or up/down to climb, E or Space to interact (on-screen buttons on phones).
- **Enter / Space:** continue dialogue.
- **Delete / Backspace:** remove the selected gate or wire.
- **Esc:** pause menu.

Progress saves automatically in the browser.

## Technologies

- HTML5, CSS and JavaScript (no libraries or frameworks)
- Canvas 2D for all game graphics
- Web Audio API for the music and sound effects, synthesized live in the browser

Everything is in one `index.html` file with no external downloads, so it works offline and on GitHub Pages.

## Files

```text
truthlight-bridge/
├── index.html
├── thumbnail.png
└── README.md
```

## Credits

- All art, music and sound effects are original to this project. No outside images or audio are used.
- Fonts: [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans) and [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand), both under the SIL Open Font License, embedded in the page.
- Made for CSC 3501 (Computer Organization and Design) at LSU, Fall 2026.
