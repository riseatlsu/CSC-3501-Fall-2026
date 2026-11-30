# Boolean Battles

**Authors:** Gavin Morris, Caiden Bordelon



**Topic:** Boolean Logic Gates

## Learning Objective

After playing, the player should be able to evaluate the output of the seven basic logic gates (AND, OR, NOT, NAND, NOR, XOR, XNOR) from their circuit symbols and input values, quickly and accurately.

## Educational Purpose

Reading any digital circuit starts with knowing what each gate outputs. Boolean Battles drills those truth tables under a shrinking timer, so players go from working each answer out to recognizing it on sight. Every answer reveals the correct output, and the game-over screen reports accuracy so players can track their progress. After a mistake, the game names the gate and states its rule, and the game-over screen breaks down accuracy for each gate, so players can see which gates they still need to practice.

## Description

Boolean Battles is a survival arcade game. Each round shows a logic gate symbol, its inputs A and B (only A for NOT), and an unknown output Y. Pick the correct output before the timer runs out. The timer gets shorter as you go, so you have to know the truth tables by heart.

## How to Play

1. Press **Play**.
2. Identify the gate from its symbol, then choose the output Y: click or tap **0** or **1**, or press **G** (or 0) for 0 and **H** (or 1) for 1. The gate's name is revealed after you answer.
3. You start with 100 HP. A wrong answer or a timeout costs 10 HP. The game ends at 0 HP.
4. Each correct answer is worth 100 points times your multiplier.
5. A streak of 3 gives 2x points and +25 HP. A streak of 5 gives 5x points and another +25 HP. A miss resets the streak.
6. You get 10 seconds per question at first. The limit drops by 1 second every 2 questions, down to 2 seconds.
7. Your best score, best streak, and most questions survived are saved in your browser.

**How to Play** on the main menu includes the full truth table for every gate.

## Development

Boolean Battles is written in plain HTML, CSS, and JavaScript with no libraries or build step.

- `index.html` contains the three screens: main menu, game, and game over.
- `game.js` contains the game logic: the gate functions, random questions (never the same gate twice in a row), the timer, scoring and streaks, and saving best results in the browser's localStorage.
- `style.css` contains the layout and colors.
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

Generative AI was used to help find bugs and review code. The team checked and applied every change.

## Technologies

- HTML (`index.html`), CSS (`style.css`), and plain JavaScript (`game.js`)
- PNG and JPG images for the logic gate symbols (`images/`)
- No libraries, build step, or network access

To run it, open `index.html` in any browser.

## References

- Course lectures on Boolean algebra and logic design (CSC 3501).
- D. A. Patterson and J. L. Hennessy, *Computer Organization and Design*, appendix "The Basics of Logic Design."
