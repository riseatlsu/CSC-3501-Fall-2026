# Bitbound: The Binary Knight

A complete untimed, turn-based rescue campaign in an explorable fantasy computer kingdom. This folder is the self-contained browser activity; the optional macOS host is supplied separately in the full project.

## Centralized course repository integration

### Copy and register the activity

1. Copy this whole `games/binary-survival/` folder into the course repository, or extract `bitbound-course.zip` at its root. The package contains only this folder; it does not overwrite the course homepage, configuration, or other activities.
2. Add a link in the course's existing activity catalog to **`games/binary-survival/index.html`**. Keep the existing catalog/manifest format; this module does not require a new registration format.
3. Serve the course through its normal static host. Relative asset URLs support nested deployment prefixes, such as `/course/week-01/games/binary-survival/`, without rewriting paths.
4. Open **`games/binary-survival/tests.html`** on that host to run the included deterministic, memory-only verification. It does not modify student saves.

For a local preview, run `python3 -m http.server 8765` from the course root and open `http://localhost:8765/games/binary-survival/index.html`. The game itself requires no Python, backend, package installation, build step, API keys, account, CDN, or network service beyond serving its files. Use a desktop browser with JavaScript, Canvas 2D, and WebAudio; storage access is needed to retain progress.

| Course catalog field | Value |
| --- | --- |
| Title | Bitbound: The Binary Knight |
| Entry page | `games/binary-survival/index.html` |
| Activity | Single-player, untimed, turn-based educational roguelite |
| Learning objectives | Encode/decode unsigned binary and eight-bit two's complement; assemble IEEE 754 binary32; explain parity's limitations |
| Prerequisites | Basic arithmetic; the game teaches the representations |
| Student instructions | Main menu → How to Play, Help/F1, or Pause → How to Play |
| Assessment | Local score, accuracy, concepts practised, and ending summary; no server-side grade submission |
| Source and credits | Editable HTML/CSS/JavaScript and [asset credits](ASSET_CREDITS.md), all within this folder |

### Link or embed; do not merge scripts into the course page

A normal link is the simplest integration. To keep course navigation visible, use a separate iframe document:

```html
<iframe
  title="Bitbound: The Binary Knight"
  src="games/binary-survival/index.html"
  allow="fullscreen"
  allowfullscreen
  width="1100"
  height="740"
  style="width:100%;min-height:680px;border:0">
</iframe>
<p><a href="games/binary-survival/index.html">Open Bitbound on its own</a></p>
```

Resolve `src` relative to the catalog page, adjusting the prefix if that page is in a different folder. Give the game at least 960×680 CSS pixels for comfortable desktop play; provide the standalone link when the course column is narrower. Keeping the game in its own document isolates its styles, globals, and keyboard handlers from the course interface. Do not inject its scripts/styles directly into the parent page.

Embedded play **does not automatically enter fullscreen**. The student's Fullscreen button or F11 requests it explicitly; the iframe and host Permissions Policy must permit fullscreen. Standalone browser play still requests fullscreen on the first play click. Browser policy can deny the request without preventing play.

The activity needs executable JavaScript. If the course adds iframe sandboxing, it must allow scripts; origin-based storage is also needed for persistent saves. Cross-site privacy restrictions may block embedded storage. A static deployment must serve the HTML and JavaScript rather than sanitize them into a document viewer. The current UI uses inline styles and generated SVG, and `tests.html` has an inline test runner; align the host's CSP with those resources rather than silently blocking them.

### Saves, privacy, and repository boundaries

- Saves remain on the student's device under **`bitbound.save.v1`** and **`bitbound.save.backup.v1`**. No analytics, student identifiers, third-party service requests, or gradebook calls are added.
- Storage is scoped by browser origin, not directory. Multiple copies of Bitbound on the same origin share progress; use separate origins or browser profiles if courses require independent saves. Keep these keys unchanged when upgrading an existing activity so students retain progress.
- When storage is unavailable, the game explains the limitation and remains playable for the session. Clearing site data removes saved progress.
- This is a static course activity, not an LMS/SCORM/xAPI/LTI adapter. Course-specific registration and licensing should follow the destination repository's contribution policy.
- Keep generated apps/ZIPs and local save data out of source control. The optional native `desktop/` host, project-root redirect, and `dist/` outputs are **not required** in the centralized course repository. The unused legacy `thumbnail.png` is excluded from the course package.

## Presentation update

The native app launches fullscreen with compact floating Help, Map, Settings, Fullscreen, and Pause controls instead of the old header/footer bars. The aspect-safe canvas and HUD adapt to small windows and ultrawide displays without cropping exits. F11 or Fullscreen returns to a window. Browser play requests fullscreen after your first play click, subject to browser permissions.

Forged-brass borders, heraldic crimson, parchment-colored headings, and large combat buttons remain. The knight retains its **20% smaller** scale, bright silver armor, crimson cape, and luminous blade. Movement blends smoothly into walking and idle animation. Battle lunges, recoil, healing, and HP changes are staged at impact; defeated enemies dissolve and then disappear completely, including names and health bars. Reduced motion removes movement-heavy effects and shortens playback.

## How to Play menus

The illustrated introduction now leads into the **Start here** instruction page at the outpost. Reopen the field manual with **Help / F1**, the main menu's **How to Play**, or **Pause → How to Play**. Its nine selectable pages cover the first expedition, controls/HUD, combat with hidden enemy moves, worked number examples and partial credit, map navigation, all seven permanent upgrades, all eleven run perks and score combos, parity events, and modes/saves/defeat.

The forge's **How upgrades work** link explains where to buy each upgrade, what survives defeat, and when purchases apply. Its reference table reads the actual equipment descriptions, owned ranks, and next prices; the health preview uses the current balance and purchased vitality rank. Regional tutorials link directly to the number-puzzle instructions. F1 chooses the relevant page when opened from combat, training, the map, settings, or perk selection.

Previous/Next supports reading the guide in order; its topic buttons jump directly to a subject. Long pages scroll independently. Tab/Shift+Tab keeps keyboard focus inside the guide, and its text area supports keyboard scrolling. Escape or the return button restores the previous menu, including its controls and scroll position, or returns to the untouched answer form. Reading never changes turn state, resources, journal unlocks, rewards, or saves.

## Adventure

Begin with the skippable illustrated introduction, then explore the Repair Outpost. Visit the forge, ability station, training grounds, and archivist; interact with the northern portal to start a run.

Each region has an entrance, three required encounters, two repair rooms, a safe checkpoint, a guardian, a treasure branch, a parity event, and an optional encounter. Room roles, exit directions, enemy combinations, optional branches, chest positions, question values, and perk offers vary. The curriculum's order stays deliberate: early conversions precede larger integers; floating-point components precede full spells. Sealed exits and guardian prerequisites prevent skipping required content. Restored rooms remain clear.

**Tab / Map** opens a connected route planner: numbered essential rooms, dashed optional branches, a current-position marker, restored/available/blocked status, the next objective, and its exact exit direction. Select a room to inspect enemies, lessons, rewards, guardian prerequisites, and an exit-by-exit route with the first locked gate explained. This is a connection diagram, not a compass layout; selecting a room never teleports the knight. The outpost has its own station guide. Tab/Shift+Tab navigates map controls; Escape closes it. Learning notes remain available in the expandable journal below the map.

1. **Binary Wilds:** digits, place values, 0–15 introductions, eight-bit conversions, missing bits, addition with carry, unsigned 0–255. Restore the binary bridge and defeat **The Gatekeeper**.
2. **Mirror Marsh:** positive signed integers, independent magnitude/invert/add-one steps, signed decoding, −128 through +127. Balance signed-energy gates and defeat **The Mirror Knight**.
3. **Floating Citadel:** binary fractions, normalization with a movable binary point, bias 127, sign, the implicit leading one, and the 23-bit fraction. Defeat **Nullwyrm** through unsigned, signed, and floating-point phases. A correct full IEEE spell is required to finish the rescue, regardless of weapon strength.

The floating-point campaign draws from **127 exact positive magnitudes**, 1/16 through 127/16, with negative versions in sign and full IEEE challenges. These are finite, nonzero normal values with at most four binary fractional places. Zero, subnormals, infinity, NaN, and rounding are outside the required curriculum. Encoding uses `DataView.setFloat32` as its binary32 reference.

## Question variety

There are **25 question types**. New exercises identify a bit's weight, count active bits, compare unsigned values, compare signed values, add signed integers without overflow, and decode binary fractions into exact decimal values. All six are also available in the training grounds.

Required lessons still appear first. Longer fights then rotate among learned regional topics instead of repeatedly asking the binary alphabet or fixed range questions. New values avoid the last eight prompts of the same type within a bounded, saved 32-question history. Finite single-answer introductory facts are shown when required, not recycled as the ordinary practice rotation.

Backing out of an attack and reopening it preserves that turn's question and hint usage, including after loading a save. A committed turn advances to a fresh problem; Second Chance deliberately retries the original problem. Environmental repairs, corruption events, and training also use recent-question avoidance.

## Turn rules

Enemy moves and upcoming damage are **hidden**. HP and current armor remain visible. Attack, Overclock, and Defend open a question; submission grades it but does not advance combat. **Continue** resolves the player action, then each surviving enemy's committed action, then presents the next turn. Resolution animations show what actually happened, not the next move. Animations never accept duplicate actions.

- Fully correct offensive answers: full damage, no independent miss roll.
- Single conversions: all or nothing, never credit for a nearby number.
- Two's complement: magnitude 25%, inversion 25%, final 50%; a correct final encoding alone earns 100%.
- Full IEEE: sign 20%, exponent 40%, fraction 40%.
- Wrong offensive answers: miss, unless Glancing Blow supplies 20% baseline damage. No direct HP penalty for answering incorrectly.
- Defend: requires a **fully correct** answer to activate 50% damage reduction for that enemy turn; Reinforced Shield improves this to 80%. Partial or wrong answers grant **no Defend reduction**, so enemy attacks hit normally. Other shield perks and Practice protection still apply independently.
- Potion: heal 20 HP, capped at maximum, then enemies act. A potion is not wasted at full HP.
- Overclock: 150% attack power, spending one charge on Continue, not when opening or canceling a question.
- Hint and journal: no turn cost, no damage penalty. Hints use regional charges; repeated hints for the same question are free.

Defend uses the same regional question, hint, explanation, retry, and save/resume flow as Attack. Switching actions before submission cannot reroll the problem. Defense feedback previews the earned reduction rather than attack damage. A correct answer after a hint retains full protection; Second Chance may retry an imperfect answer before enemies act. Defense answers count toward accuracy totals and learning progression, but do not change offensive streaks, spend ability charges, deal damage, trigger offensive perks, or award score/shards. Its protection lasts only for the ensuing enemy turn.

A learning ward can hold the last enemy at 1 HP until the encounter's required concepts have appeared. Guardians require correct answers for their mandatory concepts. Read the ward's feedback rather than assuming extra damage can bypass it.

Gentle starts at **25 HP**, 10 attack, two potions, three regional hints, and two ability charges. Enemies prioritize attacks and disruptive static, with occasional charge setup. Healthy enemies never choose healing or guarding. At **40% HP or lower**, uncharged enemies may recover on every fourth enemy turn, alternating repair and guard opportunities; charged enemies always strike instead. Recovery is limited, not their main behavior.

| Region | Ordinary enemy HP by archetype | Basic attack | Guardian HP |
| --- | --- | --- | --- |
| Binary Wilds | 30 / 36 / 40 | 7 | 70 |
| Mirror Marsh | 36 / 40 / 48 | 8 | 90 |
| Floating Citadel | 44 / 50 / 56 | 10 | 85 / 100 / 115 across Nullwyrm's phases |

Guardians add 2 basic damage. Heavy attacks add 2 damage, plus a stored charge bonus of 2 when charged. Classic adds 10 ordinary HP, 15 guardian/phase HP, and 3 basic damage, and starts with one potion/two hints. Practice uses Gentle's encounters but never drops the knight below 1 HP. There are still no answer timers or random misses. Previously saved enemy plans remain authoritative for their pending turn; subsequent turns use the new rules.

## Progression

Three distinct perk cards appear after each of the first two guardians; choose exactly one. All eleven effects are implemented: Heart Container, Compiler's Edge, Glancing Blow, Second Chance, Oracle's Whisper, Parity Shield, Restore Point, Memory Cache, Chain Lightning, Debug Familiar, and Repair Kit. Oracle applies only to the next region; consumable shields and streak protection expire when spent. Temporary perks end with the run.

At the outpost, seven permanent tracks cost **40 / 80 / 120** shards: Compiler Sword, Firewall Vitality, Reinforced Shield, Debug Lens, Repair Flask, Ability Core, and Memory Familiar. Each sword rank adds **3 attack**; each vitality rank adds **12 maximum HP**. The forge displays the next health increase before purchase. Firewall Vitality uses the existing armor save ID, so previous purchases remain owned.

| Vitality rank | Starting / maximum HP before run perks |
| --- | --- |
| Unupgraded | 25 |
| Rank 1 | 37 |
| Rank 2 | 49 |
| Rank 3 | 61 |

Retire or finish an active run before purchasing. Equipment applies when a new run starts and appears on the knight's sword/armor. Existing saves remain readable and retain their active run's stored equipment values until the next run.

Accuracy streaks award **×1.5 at 3**, **×2 at 5**, and **×3 at 8** fully correct offensive answers. They multiply score, not weapon damage. Defend, potions, hints, journals, and environmental repairs do not break the streak. An imperfect offensive answer resets it unless Memory Cache protects it.

Battle and repair rewards, chests, checkpoints, and victory rewards have stable once-only identifiers. Shards are banked with the run save; defeat and voluntary retirement retain them. Training provides no farmable rewards. A new adventure clears run supplies/perks but keeps equipment, shards, journal unlocks, settings, and best score.

The 1.5× increase applies to **shard gains, not upgrade costs**. Paying sources now award 1.5× their prior reduced payouts, rounded to the nearest whole shard with halves rounded up. Upgrade prices are restored to **40 / 80 / 120**. Existing banked shards and purchased ranks are unchanged; previously collected rewards are not paid again. Harder enemies and hidden moves remain in effect.

| Earning source | Data Shards |
| --- | --- |
| Ordinary encounter, regions 1 / 2 / 3 | 6 / 8 / 9 |
| Guardian, regions 1 / 2 / 3 | 18 / 23 / 27 |
| Environmental repair or exploration corruption event | 5 |
| Treasure chest | 9 |
| Ordinary fully correct offensive answer | 0; score and streak still increase |
| Fully correct full IEEE offensive spell | 2 |
| Correct combat corruption repair | 2; shield unchanged |
| Rescuing Ada, additional victory bonus | 18 |

Three required first-region encounters, two repairs, and a chest bank **37 shards** before the guardian, excluding optional encounters and combat corruption. One extra 5-shard exploration repair or 6-shard encounter then makes a 40-shard first upgrade affordable. All payouts live in `BALANCE.rewards`, with explicit whole-shard regional arrays; the map and How to Play guide display these values.

## Cosmic rays

An exploration event compares a verified backup with a packet containing exactly one flipped bit. Retry without damage or countdown. The reward is granted once.

Combat corruption can occur randomly after the third turn, at most once per encounter. Repair consumes the action: a correct answer grants a temporary shield and shards; a wrong answer restores the backup without a bonus. Keep Fighting preserves the player action but gives surviving enemies 3 temporary armor until their next turn.

The journal explains that even parity detects an odd number of flips, cannot locate the changed bit, and can miss an even number of flips. The verified backup, not parity alone, identifies the repair location.

## Source map

| File | Responsibility |
| --- | --- |
| `questions.js` | Serializable question generation, independent answer evaluator, IEEE encoding, journal |
| `core.js` | Explicit battle states, enemy intentions, equipment, abilities, perks, inventory, progression, validated atomic saves |
| `world.js` | Player movement/collision, room graph and templates, interactables, pixel renderer, battle sprites and effects |
| `game.js` | Menus and contextual How to Play guide, input, dialogue, question controls, feedback, map, animations, ending/restart integration |
| `region-map.js`, `region-map.css` | Connected room schematic, directed routes, gate explanations, room details, and outpost guide |
| `audio.js` | Procedural WebAudio effects and optional ambient score |
| `index.html`, `style.css` | Accessible HTML controls and responsive game presentation |
| `questions.test.js`, `core.test.js`, `tests.html` | Reproducible behavior verification, isolated from real saves |

Balance lives in `core.js`'s `BALANCE` table: starting HP, upgrade bonuses, archetype HP and intentions, mode modifiers, guardian phases, and encounter rewards. Starting supplies, perks, and score tiers live alongside it. Curriculum and room construction live in `World.makeRooms`; educational generation never imports combat logic. Core actions still commit/save once; `game.js` replays independent presentation snapshots and event deltas while input is locked, so animation cannot replay a reward or change the authoritative outcome.

## Verification

The current verification completed **22 education test groups (73,469 assertions)** and **39 gameplay test groups**. Coverage includes correct/partial/wrong answers, question-gated defense, strict bit widths, exact fractions, varied generation, hints, turn order, healing limits, perks, upgrade purchases, legacy saves, duplicate rewards, mandatory concepts, all dragon phases, victory, and defeat. Aggression coverage exercises healthy/wounded archetypes, low-health support gating, charged-strike priority, and frozen saved plans.

In a controlled first encounter with no healing and only incorrect answers, an unupgraded knight was defeated on turn 6 in Gentle and turn 4 in Classic. Practice remained in battle at 1 HP after 15 turns. These are specific smoke scenarios, not a statistical difficulty estimate.

Current UI checks confirmed concealed enemy moves during selection, feedback, and reload. Continuing a saved wrong answer resolved one 7-damage attack. Controlled low-health scenarios visibly resolved a 5-HP enemy repair, a 3-point guard, and an 11-damage charged strike instead of recovery. Earlier animation checks confirmed pre-impact HP staging, disappearing defeated sprites/labels/bars/targets, and capped healing before enemy hits.

The HUD/map were checked at 960×680, 1440×900, and 2560×1080; map selection did not mutate the run, all 11 rooms appeared, and clearing a room updated its status, objective, and exit locks. Keyboard navigation and the outpost guide were exercised. Native smoke reported fullscreen enabled with no large header, and captured the rendered window. Automated play proves functionality, not human completion time.

Instruction-menu smoke checks have exercised all nine pages, automatic outpost onboarding, keyboard scrolling and focus containment, and restoration of pause, forge, settings, tutorial, and map controls. Opening help while typing preserved the answer, focus, run, and save; opening it from feedback did not commit the pending action. Current purchase checks used isolated seeded funds: 39 shards disabled the first vitality purchase; 40 bought rank 1 and left 0. The next price was 80 shards, and reload preserved the purchase. The reward guide was visually checked at 1280×800 with no browser errors.

The exported course ZIP was extracted beneath `/course/week-01/` and exercised without the project-root files. All 22 education and 35 gameplay groups passed from the extracted test page. An embedded session opened instructions, resolved a combat turn, saved, reloaded, and resumed with identical run state; the host's navigation storage remained untouched. All eight runtime asset requests stayed under the nested module path. Starting embedded play left the course page visible, explicit fullscreen worked, and standalone play retained automatic fullscreen.

Defense UI smoke checks exercised the mouse action and keyboard shortcut, hints, action switching without rerolling, frozen feedback, and a full page reload before Continue. Against a controlled 10-damage attack, a correct defense reduced damage to 5; wrong and 60%-credit IEEE answers each took the full 10. Shield/miss events preceded the enemy hit, and the failed final defense reached the normal defeat screen. Regression coverage also verifies rank-3 protection, multiple enemies, one-turn duration, Second Chance, no offensive rewards/perk triggers, duplicate-submit/Continue protection, and old feedback saves without the new defense flag.

Increased-income smoke checks exercised every reward source through a controlled three-region Practice victory, including optional encounters, exploration parity, combat corruption, IEEE bonuses, and the rescue bonus. Actual bank deltas matched the payout table; repeated rewards and reload did not duplicate currency. UI checks collected a 9-shard chest once, displayed that payout on the map, and cleared the first battle for 6 more shards while ordinary correct answers continued awarding only score. Regression coverage verifies accumulated funds across retirement/reload and preserves surplus earnings after purchases. The accelerated campaign used test-only high damage, not a human pacing estimate.
