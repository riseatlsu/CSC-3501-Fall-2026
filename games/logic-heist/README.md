# Logic Heist

A browser puzzle game for CSC 3501 (Computer Organization and Design, LSU). You break into a secure facility by building the circuits that control its locks, starting from a single transistor and ending with a 4-bit ripple-carry adder and an ALU adder/subtractor core.

![Logic Heist thumbnail](thumbnail.png)

## How to play

Open `index.html` from a web server (GitHub Pages works; opening the file directly from disk does not). The game runs in any current desktop browser with WebGL2. Nothing is installed and nothing is sent to a server: progress is saved in the browser's local storage.

Each mission is one locked security device:

1. Read the briefing from CIPHER, the narrator, who explains what the device needs.
2. Drag parts from the palette into the empty sockets on the prewired circuit board.
3. Flip the input switches to watch the live output. The board tells you when an output is `INCOMPLETE`, `FLOATING` or `SHORT` instead of a real `0` or `1`.
4. Press **Verify**. The device unlocks only if the circuit is correct for every input combination, not just the one on screen.
5. Stuck? The **Hint** button gives three levels of help: the concept, the structure, then the first failing row.

A gate you build and verify becomes a reusable chip in later missions, so the adder at the end really is made of the transistors you placed at the start.

## Missions

| # | Mission | What you build |
|---|---|---|
| 1 | Power Panel | nMOS and pMOS switches |
| 2 | Inverter Relay | CMOS NOT |
| 3 | Keycard Reader | CMOS NAND |
| 4 | Pressure Plate | CMOS NOR |
| 5 | Security Door | AND from NAND + NOT |
| 6 | Guard System | OR from NOR + NOT |
| 7 | Parity Lock | XOR from earlier gates |
| 8 | Access Door | (A AND B) OR C |
| 9 | Alarm Bypass | Two outputs at once: AND and XOR |
| 10 | Black-Box Lock | Majority vote from a truth table only |
| 11 | Electronic Safe | Half adder |
| 12 | Vault Controller | Full adder from two half adders |
| 13 | Final Vault | 4-bit ripple-carry adder |
| 14 | CIPHER Core | 4-bit adder/subtractor ALU |

## Educational purpose

Logic Heist follows the same bottom-up path as the course: transistor switch, CMOS gate, combined gates, half and full adder, multi-bit adder, and arithmetic logic unit. A student who finishes it has practiced:

- when nMOS and pMOS transistors conduct, and why CMOS gates pair a pull-up network with a pull-down network
- building NOT, NAND and NOR from transistors, then AND, OR and XOR from those gates
- turning a truth table into a circuit and checking it against all 2^n rows
- circuits with several inputs and several outputs
- how sum and carry logic work, how full adders chain into a ripple-carry adder, and how two's complement arithmetic turns an adder into a subtractor

Floating outputs and shorts are treated as errors and named on the failing row, so the game also teaches why a valid gate must always drive its output to exactly one of `0` or `1`.

## Development

- **Engine:** Godot 4.7.2 (standard build), GDScript only, Compatibility renderer.
- **Web export:** single-threaded WebGL2 build from a size-optimized custom export template. The whole game directory is about 24.2 MB, under the 35 MB limit.
- **Simulation:** circuits are evaluated electrically from a netlist, so any arrangement that produces the right truth table passes; the game never checks for one fixed answer.
- **Testing:** headless unit and integration tests run in GitHub Actions on every pull request, and the same workflow fails the build if the web export goes over budget.
- **Source:** https://github.com/scotty2hottyy/Logic-Heist (private course repository).

## Contributors

| Full Name | GitHub Username |
|---|---|
| Scott Sonnier | scotty2hottyy |
| Ethan King | WizardOfWorms |
| Oghenetega Gbejewoh | isometrc |
| Keaton Hodgson | Zyph3rKeaton |
| Pablo Benitez Alvarez | pabloalvarezsv1-dev |

## Credits

Built by the Logic Heist team for CSC 3501, Fall 2026.

- Narrator (CIPHER) and device artwork: team member WizardOfWorms (Ethan King)
- Sound effect "Small electric glitch": Mixkit Sound Effects Free License
- Music "Sublight – Fast Enough" by Tim Kulig: Pixabay Content License
- CIPHER's ending voice: generated with Piper TTS (`en_US-ryan-high`); voice model data is CC BY-NC-SA 4.0
- All other sounds are generated in code

Full asset and license details are in `docs/CREDITS.md` in the source repository.
