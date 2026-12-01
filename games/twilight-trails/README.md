# Twilight Trails

Twilight Trails is a three-chapter browser game about CPU foundations, memory and storage, and pipeline performance. Each chapter has five stages. Solve challenges by selecting suggested assembly instructions, run your sequence, and watch the CPU datapath respond in a misty Pacific Northwest night.

## Learning objective

After completing the game, players should be able to explain the instruction cycle and ALU operations, read and update memory by address, recognize cache reuse, and describe pipeline overlap, forwarding, branch flushes, and hazard scheduling.

## How to play

1. Open `index.html` in a modern browser. No installation or build step is needed.
2. Complete the five stages in Chapter 1 to unlock Chapter 2, then complete Chapter 2 to unlock Chapter 3.
3. Read the task and choose one suggested instruction for each step. You can also open the editor to type your own code.
4. Select **Run code** or press **⌘/Ctrl + Enter**. Watch instructions move through the five-stage pipeline; registers and memory update as the run proceeds. Use the timing chart to inspect or replay cycles.
5. At each chapter’s finish, continue to the next chapter, choose an unlocked chapter, or restart the current chapter. Chapter 3 ends with a congratulations screen. Progress is saved in browser local storage.

**Reveal an example** shows the current stage's complete solution. **Clear** resets your choices without running them.

## The chapters

1. **CPU Foundations:** instruction cycle, registers and ALU, moving data, cache basics, and conditional branches.
2. **Memory & Storage:** addresses, memory reads and writes, neighboring words, cache locality, and updating stored values.
3. **Pipeline & Performance:** load-use hazards, overlapping work, forwarding, branch flushes, and scheduling around data delays.

## Development

- Built with HTML, CSS, and vanilla JavaScript. The game entry point is `games/twilight-trails/index.html` in the course gallery repository.
- No external JavaScript libraries, server, or build process.
- The pipeline animation replays a fixed trace for each stage's required sequence (see `traces` in `app.js`). It assumes data forwarding, resolves branches in EX, and shows an illustrative two-cycle cache miss penalty.
- The playground checks required instruction patterns for each mission and reports the corresponding simplified CPU behavior. It is an instructional model, not a complete ISA emulator.
- Per-chapter stage progress and unlocked chapters are saved in browser local storage.
- `thumbnail.png` is 800 × 450 pixels.
