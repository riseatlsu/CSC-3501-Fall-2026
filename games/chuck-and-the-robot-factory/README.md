# Chuck and the Robot Factory

**Chuck and the Robot Factory** is a self-contained HTML5 educational game that teaches C programming operators through exploration and interactive factory challenges. Guide Chuck through five procedurally generated factory sectors, solve operator problems to recover machine parts, and unlock each sector's exit.

The **core game works offline** in a modern desktop browser. It requires no account, installation, API key, or paid service.

## Play the game

1. Open `index.html` in a modern desktop browser (Chrome, Firefox, Safari, or Edge).
2. Read the sector's mini-lesson and choose **LET'S EXPLORE**.
3. Move Chuck using **WASD** or the **arrow keys**. You can tap or hold a key to move.
4. Walk onto a glowing machine part, select the missing C operator, **predict the C result**, and explain your reasoning in your own words.
5. Recover every required part and walk to the highlighted exit to unlock the next sector.

Use the **?** button to review the current lesson. Use the **↻** button to reset *all* saved progress (after confirmation).

**Controls:** Keyboard only. The game does not include on-screen directional buttons; a desktop/laptop keyboard is recommended. The layout adapts to narrower screens, but movement still requires keyboard input.

For a reliable local browser origin, you can also serve the project from the repository root:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/games/chuck-and-the-robot-factory/`.

## Five-sector learning progression

| Sector | Area | C concepts practiced | Challenges |
| --- | --- | --- | ---: |
| 1 | The Assembly Line | Arithmetic: `+`, `-`, `*`, `/`, `%` | 5 |
| 2 | Power Management | Assignment: `=`, `+=`, `-=`, `*=`, `/=`, `%=` | 6 |
| 3 | The Counter Room | Increment/decrement: `++`, `--`, prefix and postfix | 7 |
| 4 | Quality Control | Comparison: `==`, `!=`, `>`, `<`, `>=`, `<=` | 6 |
| 5 | The Final Gate | Logical: `&&`, `\|\|`, `!` | 6 |
| **Total** | | | **30** |

Every operator challenge involves *doing* something in the factory: correct C answers recover parts, update the on-screen machine-state readout, and ultimately unlock the exit. The game includes introductory examples, explanations of mistakes, and sector recaps.

## Randomization, saving, and replay

- **Procedural mazes:** Entering a sector for the first time generates a connected maze; explicitly replaying a completed sector generates a new one. Refreshing preserves the current maze. All required parts and the exit remain reachable.
- **Randomized collectibles:** Machine parts spawn on separate reachable floor tiles; they never overlap Chuck's starting tile or the exit.
- **Randomized question values:** The challenge objectives remain tied to their C operators, but numerical values, expected results, and accompanying explanations vary. Unsolved questions get new values on reload; already collected items keep the values used to solve them.
- **Saved progress:** Browser `localStorage` remembers unlocked and completed sectors, collected items, acquired-skills history, and the current maze and item positions. Progress is specific to the browser profile and website origin, not synced across devices.
- **Replay:** Completed sectors can be replayed with new mazes and collectible positions without erasing completion achievements. A full reset is also available.

There is no separate infinite mode: **sector replay and progress reset provide repeatable practice**.

## Offline explanation feedback

The game checks the chosen operator and predicted numerical result deterministically, then evaluates the student's written reasoning using a **rule-based offline practice heuristic**. It checks for relevant concepts, minimum explanation length, reasoning indicators, and some minor spelling errors.

**This offline feedback is not AI** and is not a comprehensive semantic understanding system. It may accept weak explanations or reject correct paraphrases. The lesson hints and C result checks remain available without an internet connection.

## Source files

The game is implemented with HTML, CSS, and vanilla JavaScript. No frontend framework, bundler, or package installation is required.

| File | Purpose |
| --- | --- |
| `index.html` | Game page and semantic markup |
| `styles.css` | Responsive factory-inspired styling |
| `levels.js` | Five sectors and the authored operator challenges |
| `questions.js` | Generated numerical variants and question snapshots |
| `maze.js` | Randomized maze generation, valid item placement, and saved layouts |
| `controls.js` | Keyboard movement, held-key timing, and input state |
| `renderer.js` | Canvas rendering and Chuck's movement animation |
| `ui.js` | Navigation, lessons, challenges, and status panels |
| `game.js` | Core state, progression, persistence, and answer verification |
| `thumbnail.png` | Course gallery thumbnail |
| `server.mjs` / `challenges.json` | Legacy optional AI-backend files; see note below |

## Deployment and legacy backend files

**Recommended course deployment:** Serve the game's files as static assets at `games/chuck-and-the-robot-factory/`. The full gameplay and offline feedback function without a backend. GitHub Pages can host these static files.

The directory retains **legacy, optional** `server.mjs` and `challenges.json` files from an earlier experiment with AI grading. They are **not used for the tested static release**. They do not serve the current modular frontend or represent all 30 randomized questions correctly. No AI service is part of the released gameplay; never put an API key in frontend files or the repository.

On a static host, requests to `/api/status` can return 404; the frontend continues with the **PRACTICE CHECKER**. No live AI service is needed for the assignment's core gameplay.

## Testing and scope

The game is designed for modern desktop browsers and has been playtested for sector progression, keyboard movement, operator challenges, maze generation, collection and replay, and saved progress. The final submission should still be checked from its deployed URL for missing assets and browser console errors.

Known limitations: the explanation checker is heuristic rather than a semantic evaluator; there are no cloud saves or student accounts; mobile/touch movement controls are not provided. Legacy backend files are unsupported for the current release.

**Course project:** CSC 3501 — Computer Organization and Design.
