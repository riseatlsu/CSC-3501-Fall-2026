# CPU Cycle Shop

A browser-based educational repair-shop game developed for LSU's CSC 3501 Computer Organization and Design Game-Based Learning Project.

[Play CPU Cycle Shop](https://jakobe6625.github.io/csc3501-cpu-cycle-sprint/)

## Development Team

- Jakobe Humphrey
- Keith Mayle
- Chase Cangelosi
- Michael Brennan

## Educational purpose

Players act as computer repair technicians, diagnosing customer complaints and applying Computer Organization concepts to solve technical problems under time pressure.

**Learning objective:** After playing, students should be able to identify the Computer Organization concept behind a customer-reported problem, select an appropriate repair, and verify the result. Accuracy by topic and missed-question explanations provide measurable feedback on their understanding.

## How to play

1. Select **Start Week** to clock in on Monday.
2. Read the customer ticket and diagnose the underlying technical issue.
3. Complete three topic-specific repair steps. A correct diagnosis adds time; incorrect answers can reduce time, satisfaction, and pay.
4. Close the ticket to collect earnings. Accuracy, shift rates, and remaining time affect payouts.
5. Monitor the order rail as customers arrive. Waiting customers lose patience, which can reduce satisfaction.
6. Earn power-ups through consecutive correct answers and use them strategically.
7. Clock out after the day's tickets and review your performance. Continue through Saturday to see the full week's results.

The objective is to complete the workweek with strong earnings, accuracy, and customer satisfaction.

## Weekly progression

Each new week contains six randomly assigned shifts from Monday through Saturday. Players cannot choose their shift, and future workloads stay hidden until the corresponding day begins. Each week contains all five shift types plus an additional steady, busy, or rush shift.

| Shift | Tickets | Initial time per ticket | Correct diagnosis bonus | Base pay multiplier |
| --- | ---: | ---: | ---: | ---: |
| Slow | 3–4 | 58 seconds | +8 seconds | 0.90× |
| Steady | 4–5 | 52 seconds | +7 seconds | 1.00× |
| Busy | 5–6 | 46 seconds | +6 seconds | 1.10× |
| Rush | 6–7 | 39 seconds | +5 seconds | 1.25× |
| Overtime | 4–6 | 36 seconds | +4 seconds | 1.75× |

Busier shifts introduce more time pressure, faster customer arrivals, tougher penalties, and a greater share of advanced tickets. Earnings and unused power-ups carry across days; customer satisfaction and the current streak reset each day.

## Course topics

The game contains 38 customer tickets covering 14 topics, with three repair questions per ticket in addition to diagnosis.

### Main pool — 20 tickets

- Pointers and memory addressing
- Two's complement and signed integers
- IEEE 754 floating point
- Boolean logic and circuits
- Branching and control flow
- x86 registers
- Fetch-decode-execute cycle
- Clock speed and CPU performance

### Advanced pool — 18 tickets

- Endianness
- Multithreading and race conditions
- GPU and parallelism
- Memory hierarchy and cache
- Pipelining and hazards
- Instruction set architecture (ISA), RISC vs. CISC

## Power-ups and feedback

Consecutive correct answers unlock the following power-ups:

| Streak | Power-up | Effect |
| ---: | --- | --- |
| 2 | Time Boost | Adds 10 seconds to the ticket clock |
| 3 | 50/50 Hint | Eliminates incorrect choices when enough remain |
| 4 | Repair Shield | Automatically protects against the next wrong-answer penalty |
| 5 | Double Pay | Doubles the current ticket's payout when activated |

The game randomizes tickets and answer order, provides immediate explanations, tracks earnings and customer satisfaction, and pauses the ticket timer during answer feedback. Daily and weekly reviews show accuracy, topic performance, and explanations for missed questions.

## Development

The project was developed collaboratively using HTML5, CSS, and vanilla JavaScript. Development work included the repair-shop gameplay, randomized weekly progression, question bank expansion, customer queue, power-ups, interface design, and testing. Generative AI was used to assist development, consistent with the assignment guidelines.

## Project structure

- `index.html` — game entry point and interface
- `css/style.css` — responsive visual design
- `js/game.js` — weekly scheduling, timers, customer queue, diagnosis, repairs, power-ups, payouts, and rendering
- `js/jobs.js` — topic definitions, customer scenarios, questions, answers, and explanations
- `scripts/check-jobs.mjs` — question-bank validation
- `package.json` — development check command

## Running locally

No installation or build is required to play the deployed game. For local development, serve the repository using an HTTP server (for example, `python -m http.server 8000`) and open `http://localhost:8000` in a modern browser. Serving over HTTP is necessary for JavaScript module imports.

Developers with Node.js installed can run `npm run check` to validate the question bank.

## Deployment

The game is hosted on GitHub Pages and uses relative paths for its runtime files so it can be placed in a self-contained directory in the CSC 3501 course gallery.
