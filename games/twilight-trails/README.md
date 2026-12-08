# Twilight Trails

## Grade focused test build

This isolated copy keeps the five-chapter trail and strengthens the learning loop and capstone:

- A successful run explains each selected instruction, shows the register and memory values it changed, reports cache hits and misses, and connects instruction order to dependencies.
- An incorrect run waits for the map animation, then points to the first unmet instruction and explains its role.
- Each stage awards up to three stars: clearing it, meeting its cycle target, and solving it on the first try. Hints do not reduce the score. Stage stars appear on the trail map and contribute to the chapter and overall score.
- Completing a chapter adds its themed relic to the collection. Five chapters lead to five relics and the CPU capstone.
- Chapter finales offer a results review by category: final register values, memory/cache state, condition flags, and the chapter’s pipeline timing chart. Each review adds a chapter-specific principle recap; each stage’s pipeline result includes the visual cycle trace and an explanation of what its values and timing demonstrate. The Chapter 5 finale can review those results across all five chapters.
- Every stage begins with a prediction challenge. Completing the predictions unlocks that stage’s instruction choices; the debrief explains missed predictions.
- Prediction questions progress from individual instruction effects to cache timing, pipeline dependencies, branches, and a combined capstone.
- The final CPU capstone combines cache-backed loads, independent work, arithmetic, a memory store, comparison, and a conditional branch.

Open `index.html` from this folder to play this isolated version. Its saved progress uses a test5-specific browser storage key, separate from the main game, `test4`, and other test folders.

Twilight Trails is a five-chapter browser game about how a CPU processes instructions and data. Each chapter has five stages. Solve challenges by selecting suggested assembly instructions, run your sequence, and watch the CPU datapath respond in a misty Pacific Northwest night.

## Learning objective

After completing the game, players should be able to trace short instruction sequences through registers, the ALU, memory, and cache; predict data movement and arithmetic results; distinguish cache hits from misses; explain how dependencies affect pipeline timing; and predict conditional branch outcomes. They demonstrate this by answering predictions, completing CPU routes, and interpreting the traces.

## How to play

1. Open `index.html` in a modern browser. No installation or build step is needed.
2. Complete each chapter’s five stages to unlock the next, progressing through all five chapters.
3. Answer the prediction questions before building the route. Completing the predictions unlocks the instruction choices. Repair stages show a faulty sequence as a read-only reference.
4. Select **Run code** or press **⌘/Ctrl + Enter**. Watch instructions move through the five-stage pipeline; registers and memory update as the run proceeds. Use the timing chart to inspect or replay cycles.
5. At each chapter’s finish, continue to the next chapter, choose an unlocked chapter, or restart the current chapter. Chapter 5 ends with a congratulations screen. Progress is saved in browser local storage.

**Need a hint?** gives a comparable example. After four incorrect runs, it shows a more specific hint. **Clear** resets your choices without running them.

## The chapters

1. **CPU Basics:** CPU instruction cycle, registers, and ALU operations.
2. **Moving Data:** registers, memory addresses, loads, stores, and stored values.
3. **Memory Speed:** cache hits and misses, repeated access, and spatial and temporal locality.
4. **Pipeline Challenges:** instruction overlap, forwarding, branch flushes, load-use hazards, and scheduling.
5. **CPU Capstone:** trace values through registers, memory, cache, the ALU, and a pipelined instruction sequence.

The prediction challenges reinforce these game concepts directly: instruction roles and ALU results (Chapter 1); loads, stores, and addresses (Chapter 2); cache blocks, hits, misses, and reuse (Chapter 3); overlap, data dependencies, scheduling, and branch behavior (Chapter 4); and an integrated trace across those concepts (Chapter 5).

## Chapter themes

Every chapter stays at twilight, with its own season and a constellation that draws its topic:

1. Spring blossoms, with a CPU chip constellation.
2. Summer fireflies, with data moving between two stores.
3. Autumn leaves and pumpkins, with stacked cache and memory levels.
4. Winter snow, with staggered pipeline stages.
5. A summit night with trail lanterns, a flag, and a capstone star.

Each chapter also swaps two or three trail landmarks for symbols that match its topic. The rest of the trail stays the same, so the map keeps its look. A "Map key" line in the mission card explains the current symbols.

| Chapter | Landmarks | Robot outfit |
| --- | --- | --- |
| 1. CPU Basics | Register shelf (decode), ALU stone (execute) | Yellow raincoat and flower crown |
| 2. Moving Data | Parcel cart (execute), drawer cabinet with addresses (memory) | Sun hat, shades, and floral shirt |
| 3. Memory Speed | HIT / MISS signpost (fetch), L1 / L2 / RAM tiers (memory) | Flannel, scarf, and beret |
| 4. Pipeline Challenges | Stall gate (decode), staggered sleds (execute) | Parka, beanie, scarf, and mittens |
| 5. CPU Capstone | ALU stone, cache tiers, and a signal beacon (writeback) | Graduation gown and cap |

## Development

- The interface keeps the current goal and instruction choices in view, with lesson context, scoring details, and story tucked into expandable panels. Players choose from on-screen instructions; repair stages show the faulty sequence for reference. Route bonuses, free typing, and run comparison are omitted for a simpler flow. The map tracks collected stars and relics; chapter finishes award a relic. The desktop layout gives the map more width and enlarges the trail robot; small screens keep a stacked layout.
- Chapter landmarks are SVG symbols defined in `index.html` and shown by chapter with `updateLandmarks()` in `app.js`. Robot outfits are the `.attire-1` to `.attire-5` groups, shown by `body[data-chapter]` in `styles.css`.
- Built with HTML, CSS, and vanilla JavaScript. This folder's `index.html` is the game entry point.
- No external JavaScript libraries, server, or build process.
- The pipeline animation replays a fixed reference trace for each stage (see `traces` in `app.js`). The run debrief analyzes the selected instruction sequence separately. It models MOV, LOAD, STORE, ADD, SUB, CMP, BEQ, BNE, BGT, and NOP for teaching feedback, using the stage's sample starting state.
- Cycle counts remain estimates based on the stage reference and instruction count. The cache debrief uses a simplified 8-byte block model. The game is an instructional model, not a complete ISA emulator.
- The pipeline traces are teaching visualizations rather than a hardware simulator. They illustrate cache delay, load-use stalls, independent instruction scheduling, result forwarding, and branch flushing using the game’s simplified stage model.
- The playground checks required instruction patterns for each mission and reports the corresponding simplified CPU behavior. The post-run explanation helps connect the selected instructions to the modeled register, memory, cache, and dependency effects.
- Per-chapter stage progress and unlocked chapters are saved in browser local storage.
- `thumbnail.png` is 800 × 450 pixels.

## Living map and stage landmarks

- **Per-stage landmarks.** All 25 stages choose five landmarks, one for each station (IF, ID, EX, MEM, WB), from a library of 23 animated symbols. For example, Forward a value uses an instruction scroll, a register shelf, a forwarding bridge, the memory lake and the cabin; Flush a branch uses a branch signpost, a stall gate and a wrong-path sign. The mapping lives in `stageLandmarks` in `app.js`; the symbols are in `<defs>` in `index.html`. The map key under the scene is built from the same data.
- **Ambient life.** Twinkling stars, drifting aurora, a pulsing moon, rolling mist, cabin smoke, campfire embers, lake ripples, a swinging lantern, spring butterflies and an idling robot. Each landmark also has its own motion (turning gears, sliding drawers, falling sand and so on).
- **Run and result motion.** The robot tinkers while a run is in progress and leaves a spark trail. A cleared stage brings a cheering robot, landmark hops, fireworks, confetti on 3 stars, and sky lanterns on a chapter finish. A wrong answer brings an "oops" shake, dust puffs and landmark shivers.
- **Interface touches.** The Run button glows once every step is chosen, and a cleared stop pops on the route.
- `prefers-reduced-motion` turns all of this off, and the particle effects are skipped.
