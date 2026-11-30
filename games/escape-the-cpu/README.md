# Escape the CPU

Escape the CPU is a pixel-art educational runner for CSC3501. Guide a boy through a computer, avoid hazards, and answer questions about how processors work to escape the bug chasing him.

**Authors:** Reese Foret, Destiny Rotich, Serenity Scott, Mikayla Ashley, and Ellie Bendich.

## Play

Open `index.html` in a modern browser. The game includes Phaser locally, so playing does not require an internet connection, installation, or a build step.

Choose **New Game** to start the story. New Game resets saved progress, including levels, stars, coins, outfits, scores, and achievements. Choose **Continue Game** to return to a saved story. Progress is stored in the current browser's local storage; clearing browser data removes it.

Work through six levels: CPU, Control Unit, Registers, ALU, Cache, and Clock. Each begins with a lesson and ends with a question-based boss fight. Defeating the boss unlocks the next level. The running portions last 40, 70, 100, 130, 160, and 190 seconds respectively; boss fights do not count toward that time. Earn up to three stars per level based on mistakes and deaths.

**Learning objective:** Given a sequence of memory block requests and the state of a two-line direct-mapped cache, predict whether each access is a hit or miss and identify the line that will be filled or replaced. In the Cache level, use the displayed lines and the rule `block number modulo 2` to predict five accesses. Each prediction updates the cache and explains the outcome; at least four correct predictions open the sector. The sequence illustrates both reuse and conflicts between blocks mapped to the same line.

## Controls

- **Run:** Press Space, Up, or W, or tap to jump. Hold to jump again on landing.
- **Pause:** Press P. The game also pauses when the window loses focus.
- **Map:** Use the arrow keys or WASD to walk, then Enter or Space at a component to enter. On touch screens, use the on-screen walking and enter buttons.
- **Dialogue:** Click text to reveal it immediately.
- **Back to map:** Use the button during a level and confirm to leave. Re-entering starts that level again.

## More ways to play

- **Review:** Practice questions from all levels or revisit missed questions. Every 10 correct answers earns a coin; progress carries across batches.
- **Shop:** Spend coins on outfits, some with special abilities. Equip an owned outfit at no additional cost.
- **Skip question:** Spend one coin to skip an unanswered question during a level or boss fight.
- **Free Play:** Run an endless course without quizzes or bosses and try to beat your separate distance record.
- **Achievements:** Track milestones earned while playing.

## Development and tests

The game uses JavaScript, HTML, CSS, and Phaser 4.2.1. Phaser's browser distribution and license are included in `vendor/`. The game loop and physics are in `game.js`; questions are in `questions.js`, and the review and achievement systems are in `review.js` and `achievements.js`.

With Node.js installed, run the automated tests:

```sh
npm install
npm test
```

For the Playwright browser tests, install the dependencies and run:

```sh
npm run test:browser
```

The browser tests use Google Chrome by default. Set `PLAYWRIGHT_CHANNEL=msedge` to use Microsoft Edge. Audio should also be checked manually with sound enabled.

## Course gallery submission

Place the self-contained game files in `games/escape-the-cpu/` in the course repository, excluding development dependencies and generated test output. Append the entry in `gallery-entry.yml` to the course repository's `_data/games.yml`, preserving other entries. The included PNG thumbnail is 800 × 450 pixels. Submit the changes through a pull request to the course repository.
