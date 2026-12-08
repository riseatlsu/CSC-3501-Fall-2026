# Boolean Battles

**Authors:** Gavin Morris, Caiden Bordelon

**Topic:** Boolean Logic Gates

## Learning Objective

After playing, the player should be able to evaluate the output of the seven basic logic gates (AND, OR, NOT, NAND, NOR, XOR, XNOR) from their circuit symbols, identify a gate from its truth table, and trace the output of a two-gate circuit, quickly and accurately.

## Educational Purpose

Reading any digital circuit starts with knowing what each gate outputs. Boolean Battles builds that skill in three levels. First, players find the output of a single gate from its symbol. Next, they work backwards: given a full truth table, they pick the gate that makes it. Finally, they trace small circuits where one gate's output feeds the next, the way real logic is built. A shrinking timer pushes players from working each answer out to recognizing it on sight. After every mistake, the game names the gates and explains the answer, and the game-over screen breaks down accuracy for each gate and each kind of round, so players can see what they still need to practice.

## Description

Boolean Battles is a full-screen arcade space shooter. Your ship faces waves of enemy bugs, and the only way to fire is to answer logic questions correctly. Each round shows logic gate symbols, with their names hidden, on a panel in the middle of the battlefield. Every right answer sends your laser into an enemy; every miss lets an enemy dive at your ship and costs HP. Streaks power up your ship with double and triple lasers. The timer gets shorter as you go, and new kinds of rounds unlock as you survive longer.

## How to Play

1. Press **Play**.
2. Read the round and answer before the timer runs out:
   - **Level 1, Basic Gates** (100 points): one gate and its inputs. Choose the output Y.
   - **Level 2, Name That Gate** (150 points, from question 9): a full truth table. Pick the gate that makes it from four symbols.
   - **Level 3, Circuits** (200 points, from question 17): Gate 1 turns A and B into X, then Gate 2 turns X and C into Y. Choose Y.
3. Answer 0 or 1 by clicking or tapping, or press **G** (or 0) for 0 and **H** (or 1) for 1. Pick a gate by clicking it or pressing **1** to **4**.
4. You start with 100 HP. A wrong answer or a timeout lets an enemy dive at your ship and costs 10 HP. The game ends at 0 HP, or when you press **End**.
5. Points are multiplied by your streak: 3 in a row gives 2x points, +25 HP and a double laser, and 5 in a row gives 5x points, another +25 HP and a triple laser. A miss resets the streak.
6. You get 10 seconds per question at first, dropping 1 second every 2 questions down to 2 seconds. Name That Gate rounds get 3 extra seconds, and Circuits rounds get 5.
7. Your best score, best streak, most questions survived, and highest level are saved in your browser.

**How to Play** on the main menu explains the levels and includes the full truth table for every gate.

## Development

Boolean Battles is written in plain HTML, CSS, and JavaScript with no libraries or build step.

- `index.html` contains the screens: title screen, How to Play, the full-screen battle, and game over.
- `game.js` contains the game logic: the gate functions, the three levels and their kinds of rounds (single gates, name-the-gate truth tables, and two-gate circuits), the timer, scoring and streaks, the space battle (the player's ship, enemy waves, lasers, explosions and diving attacks drawn on a canvas), the scrolling star field, and saving best results in the browser's localStorage.
- `style.css` contains the neon arcade look and animations: the heads-up display, the glass question panel, glowing 0/1 indicator lights, the fire buttons, level banners, and the accuracy bar charts. It recolors the gate pictures into glowing line art on the dark background.
- `images/` contains the gate symbol pictures.

### Contributions

**Gavin Morris**
- Game logic in `game.js`: the gate functions and random question generator
- Timer and difficulty curve (10 seconds down to 2)
- Scoring, HP, streaks, and multipliers

**Caiden Bordelon**
- Page layout and screens in `index.html` and styling in `style.css`
- Gate symbol images
- How to Play screen with the truth table
- Game-over stats and saved best scores

**Together**
- Game concept and learning objective
- Testing and bug fixing
- README, thumbnail, and course submission

Generative AI was used to help find bugs, review code, and build the levels and graphics update. The team checked and applied every change.

## Technologies

- HTML (`index.html`), CSS (`style.css`), and plain JavaScript (`game.js`)
- PNG and JPG images for the logic gate symbols (`images/`)
- Inline SVG for the player's ship and the enemies, and HTML canvas for the star field and battle effects
- The Orbitron font from Google Fonts for headings and the HUD (the game falls back to a system font offline)
- No libraries or build step

To run it, open `index.html` in any browser.

## References

- Course lectures on Boolean algebra and logic design (CSC 3501).
- D. A. Patterson and J. L. Hennessy, *Computer Organization and Design*, appendix "The Basics of Logic Design."
