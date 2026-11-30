# G.R.E.G. — A Breath of Brass

**Lead creator and developer: Jon Antoon**

A story-driven educational adventure for **CSC 3501 — Computer Organization and Design, Fall 2026**. Repair the crashed spacecraft **KESTREL** with G.R.E.G., a floating maintenance robot, by building digital circuits, interpreting binary data, constructing arithmetic and memory systems, and programming the flight computer.

[Play the course-gallery version](https://riseatlsu.github.io/CSC-3501-Fall-2026/games/greg-a-breath-of-brass/) · [Course gallery](https://riseatlsu.github.io/CSC-3501-Fall-2026/)

The course link becomes available after this submission is merged and GitHub Pages finishes publishing.

## Team and contributions

**Jon Antoon — Lead creator and developer.** Directed and developed the game through this project's ChatGPT/Codex-assisted workflow, including game and educational design, programming, artwork and audio integration, iteration, testing, and release preparation.

Project team:

- **Jon Antoon**
- DJ Thompson
- Dwight Fowler
- Thadeuz Tibbs
- Eli Doerr

Individual contributions for the other team members were not supplied; no additional roles are attributed here.

## Educational objectives

**Binary signals → Logic gates → Arithmetic → Two's complement → Memory → Assembly-style programming**

Players learn to:

- Interpret binary signals and unsigned and signed binary numbers using positional weights.
- Build and test NOT, AND, OR, NAND, NOR, and XOR behavior using real circuit evaluation and truth tables.
- Recreate familiar functions with NAND gates and repair a scrubber using equivalent Boolean logic.
- Understand sum and carry, connect Full Adders into a four-bit ripple-carry chain, and reuse arithmetic hardware for subtraction.
- Form a negative four-bit number by manually inverting its bits and adding one.
- Select sufficient register storage and observe truncation when too few bits are available.
- Construct and explore a positive-edge-triggered D flip-flop: DATA can change while Q retains its value; a rising CLOCK edge captures DATA.
- Use MOV, ADD, and SUB with registers to see how processor instructions control storage and the ALU.

## Story and game overview

KESTREL has crashed on the Moon. Its systems are damaged, and G.R.E.G. needs the engineer's help to restore the ship and escape. Exploration, conversations, short tutorials, and hands-on circuit repairs build on one another.

The normal campaign travels through the Engine Room, Maintenance Corridor, Life-Support Garden, NAND Workshop, Listening Gallery, Environmental Test Bay, Computation Lab, Memory Core, and Flight Deck. An emergency scrubber failure introduces an additional maintenance repair. The final section combines clocked memory with a block-based assembly programming challenge, then unlocks the physical LAUNCH control and cinematic ending.

Archived activities and development previews are not required to finish the game. Remaining puzzle identifiers are preserved rather than renumbered.

## Controls and how to play

1. Select **NEW VOYAGE** to begin, or **CONTINUE** to resume this browser's campaign.
2. Click the floor to walk. A/D or Left/Right selects the previous/next navigation stop; brass edge chevrons offer the same navigation.
3. Click machinery, doors, component supplies, or G.R.E.G. to approach and interact. Complete the current objective and collect the required parts.
4. In a circuit editor, click or drag a permitted component from the toolbox onto the board. Drag component bodies to reposition them.
5. Drag from an output terminal to an input terminal to create a real wire. One source can branch to multiple inputs. Terminal shapes distinguish single-bit signals and four-bit buses.
6. Click physical input switches to toggle them; output indicators are read-only. Use **TRUTH TABLE** to inspect actual versus expected behavior.
7. **TEST & ENGAGE** verifies the construction. **ENGAGE SYSTEM & EXIT** commits a passing repair when its requirements are met; testing alone does not complete it.
8. **HINT** provides an explanation, placement guidance, wiring guides, and live troubleshooting. Yellow guides are references, not real circuit connections. Requested hints affect eligible no-hints bonuses; the automatically provided DFF blueprint is treated separately.
9. Drag a removable gate into the board's trash can, select it and click trash, or double-click the gate to remove it and its connected wires. **CLEAR PANEL** restores the panel's editable starting state.
10. In the Flight Computer, drag or click operation/register blocks into instruction slots and type numeric operands. **STEP** executes one instruction; **TEST & ENGAGE** runs and validates the program.

P01 requires manually testing both input states. The DFF activity requires manual DATA changes and CLOCK pulses.

| Control | Action |
| --- | --- |
| Mouse/touch | Walk, interact, toggle switches, place parts and connect terminals |
| A / D or Left / Right | Previous / next navigation stop |
| I | Inventory / satchel |
| M | Mute / unmute |
| Escape | Close/cancel the current interface, or open Pause |
| Tab, Enter / Space | Focus and activate supported controls and terminals |
| Delete / Backspace | Remove a selected removable gate or wire, or disconnect a focused terminal |
| Mouse wheel or + / − | Zoom the circuit board |
| Alt-drag or middle-drag | Pan the circuit board |
| 0 | Fit the circuit board |

Pause provides settings, main-menu navigation, and the cosmetic shop/closet. Audio settings include Master Volume, Sound Effects Volume, Music/Ambience Volume, and Mute. Reduced motion and fullscreen are available. Desktop landscape play is recommended; fullscreen is not required.

## Running the game

The complete, readable browser runtime is in this directory. No npm install, build step, application server, CDN, or account is needed.

- **Online:** open the course-gallery game link above in a current browser.
- **Local:** serve the repository with any static HTTP server. For example, from the repository root:

~~~powershell
python -m http.server 8080
~~~

Then open `http://localhost:8080/games/greg-a-breath-of-brass/`.

Serve over HTTP(S), not by double-clicking `index.html` with a `file://` URL. Native modules and fetched assets require a web origin. The class gallery uses its existing Jekyll configuration and `/CSC-3501-Fall-2026` base path; the game uses relative resource paths and does not require `.nojekyll`.

## Saving and audio

Progress saves automatically to browser local storage, including repairs, circuits, inventory, blueprints, credits, cosmetics, room position, tutorials, and the ending. Continue in the same browser profile and origin. Clearing site data or using another browser/device does not transfer saves; there is no cloud account.

Audio begins after a player interaction to comply with browser autoplay restrictions. Original exploration, emergency, and ending music is included; sound effects and room ambience use Web Audio. Volume and mute settings persist. Browser storage and Web Locks protect the campaign's physical inventory against conflicting simultaneous tabs.

This is the normal public campaign package. Developer Mode and developer-only preview endpoints are excluded; no development dependencies are needed.

## Technologies and source organization

- HTML5, CSS, and native JavaScript ES modules.
- Canvas 2D and SVG for rooms, characters, equipment, circuits, and animation.
- Web Audio API for sound effects, ambience, and music playback.
- Local Storage and Web Locks for persistence and single-writer protection.

`index.html` launches the game; `js/` contains the readable runtime source; the CSS files provide presentation; `assets/` contains the artwork, manifest, data, and music. Runtime JavaScript is unminified and included directly. Development tools, tests, source-control history, caches, and dependencies are not part of this game directory.

## Asset, AI, and third-party attribution

- Game direction and development: **Jon Antoon**, using OpenAI ChatGPT/Codex as an AI-assisted development tool. The project team is listed above.
- Project-specific illustrated SVG assets and code-rendered environments, characters, gates, equipment, and effects are included from the game's existing artwork. The gallery thumbnail is an actual game scene composed with existing artwork and a title treatment.
- The original temporary exploration, emergency, and ending soundtrack consists of project-generated, sample-free electronic synthesizer loops. Sound effects and ambience are generated by the game's Web Audio code. No downloaded commercial soundtrack or recorded sound library is used.
- The included raster title illustration is retained from the project. Its source files do not record a separate external author or license; no unsupported attribution or license is asserted.
- The runtime includes no third-party JavaScript framework, external font download, or CDN dependency. Playwright and local development tools were used for verification and are not distributed as runtime libraries.

No license granting reuse of the complete game is added or implied by this submission.
