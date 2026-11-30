"use strict";
(() => {
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const game = new Bitbound.Game();
const keys = new Set();
let screen = 'menu', room = null, outpost = true, question = null, questionContext = '', target = 0, combatAction = 'attack', grade = null, hintText = '', modal = '', animation = null, locked = false, storyIndex = 0, lastTime = 0, lastStep = 0, toastUntil = 0, mistakes = 0, tutorialSeen = new Set();
// Presentation owns deep copies only; the core resolves and saves each turn once.
let stagedRun = null, stagedBattle = null, stagedShards = null;
const snapshot = value => value == null ? null : JSON.parse(JSON.stringify(value));
const world = new World($('world'), {interact: interact, exit: enterRoom});
const names = ['Binary Wilds','Mirror Marsh','Floating Citadel'];
const topics = ['Unsigned binary · 0–255','Eight-bit two’s complement · −128–127','IEEE 754 · single precision'];
const story = [
['THE KINGDOM OF CACHE','For centuries, the Kingdom of Cache lived in harmony. Every bridge, tower, and living creature was held together by the kingdom’s source code.','♜'],
['THE COSMIC STORM','Then the cosmic storm arrived. From the corrupted data emerged Nullwyrm, a colossal dragon who consumed the kingdom’s instructions and imprisoned Princess Ada inside the Floating Citadel.','ϟ'],
['ADA’S FINAL MESSAGE','“The dragon can break our code, but it cannot change what the numbers mean. Learn their language. Restore the kingdom.”','◇'],
['A KNIGHT AWAKENS','At a forgotten repair station, a small knight awakens. His sword flickers. One instruction appears: SAVE THE PRINCESS.','⚔']
];
function illustration(scene) {
  const castle=`<g fill="#426d69" stroke="#93bca3" stroke-width="2"><path d="M140 135V58h22V40h22v18h22v77M325 135V58h22V40h22v18h22v77M206 135V77h119v58"/><path d="M222 77V65h18v12h22V65h18v12h22V65h23"/><path d="M249 135v-30q17-25 34 0v30" fill="#112b34"/><path d="M164 78v22m185-22v22" stroke="#e7cb83" stroke-width="8"/></g>`;
  const princess=`<g transform="translate(273 110)"><path d="M-15 32l5-32h20l17 32" fill="#bab3e1"/><rect x="-9" y="-21" width="19" height="22" rx="7" fill="#e2c69a"/><path d="M-13-19l-2-12 10 5 6-12 6 12 10-5-3 12" fill="#e7cb83"/><path d="M-9-5l-7 19m26-19 12 15" stroke="#e2c69a" stroke-width="4"/></g>`;
  const knightArt=`<g transform="translate(270 83)"><path d="M-21 20l-12 52 45-4-5-52" fill="#ad7253"/><path d="M-17 50v24m28-24v24" stroke="#94b6b0" stroke-width="11"/><path d="M-18 18h36v35h-36z" fill="#b8cbc7"/><path d="M-22-8h43v32h-43z" fill="#a8c2bc"/><path d="M-15 0h30v13h-30z" fill="#17333c"/><path d="M-9 4h5m11 0h5" stroke="#a8f1d9" stroke-width="4"/><path d="M33 39V-6" stroke="#a7f1e1" stroke-width="6"/><path d="M23 32h22" stroke="#e7cb83" stroke-width="5"/><path d="M-36 29l22-4v25l-10 10-14-12z" fill="#beac70" stroke="#e7cb83" stroke-width="2"/></g>`;
  const dragonArt=`<g transform="translate(273 96)" stroke="#8bbeb4" stroke-width="2"><path d="M-20-15l-70-55-75-15 30 32-43 28 55-4 35 31M20-15l70-55 75-15-30 32 43 28-55-4-35 31" fill="#395369"/><path d="M-35-28l53-12 37 46-17 39-61 4-28-29z" fill="#547b83"/><path d="M-22-20l-30-29-45 9-8 31 47 8 21 24" fill="#658d88"/><path d="M-62-43l-5-24-18 28" fill="#e7cb83"/><path d="M-92-29h23" stroke="#f5b57d" stroke-width="7"/><path d="M-12-17h32v48h-32z" fill="#dfb277"/><path d="M32 27l47 12 43-18-7-15" fill="none" stroke-width="9"/><path d="M-25 35l-23 20h34m34-20 23 20H14" fill="#658d88"/></g>`;
  const content=scene===0?castle:scene===1?castle+dragonArt:scene===2?princess+`<path d="M130 55h70m-80 15h90m120-15h70m-60 15h80" stroke="#92d6ba" opacity=".5"/><path d="M235 88h78v70h-78z" fill="none" stroke="#92d6ba" stroke-dasharray="5 5"/>`:scene==='victory'?castle+princess+`<g transform="translate(-76 0)">${knightArt}</g>`:knightArt;
  return `<svg viewBox="0 0 540 165" role="img" aria-label="${scene==='victory'?'Ada and the knight beneath the restored castle':story[scene]?.[0]||'The knight awakens'}"><path d="M0 151h540M20 141h95l15-18h40m350 18H420l-15-18h-30" fill="none" stroke="#527e6f" stroke-width="2"/><g class="illustration-float">${content}</g><g fill="#e7cb83"><rect x="64" y="53" width="3" height="3"/><rect x="458" y="39" width="4" height="4"/><rect x="425" y="86" width="3" height="3"/><rect x="104" y="100" width="3" height="3"/></g></svg>`;
}
function sound(name) { AudioSystem.play(name); }
function toast(text) { $('toast').textContent = text; $('toast').classList.add('visible'); toastUntil = performance.now()+4500; }
function button(label, action, cls='', disabled=false, extra='') { return `<button type="button" class="${cls}" data-action="${action}" ${disabled?'disabled':''} ${extra}>${label}</button>`; }
function setPanel(html) {
  if (screen === 'battle') questionContext = 'battle';
  document.body.classList.toggle('in-battle', !outpost && ['battle','challenge','feedback','resolving'].includes(screen) && questionContext !== 'training');
  $('panel').innerHTML = html;
}
let guideReturn = null;
function guideSections() {
  const b=Bitbound.BALANCE, ranks=game.meta.upgrades;
  const upgradeRows=Bitbound.UPGRADES.map(u=>`<tr><th scope="row">${esc(u.name)}</th><td>${esc(u.description)}<br><small>${['lens','core','familiar'].includes(u.id)?'Rune Workshop · ability station':'Ember Forge · equipment'}</small></td><td>${ranks[u.id]} / ${u.costs.length}</td><td>${u.costs[ranks[u.id]]??'Max'}</td></tr>`).join('');
  const vitality=Bitbound.UPGRADES.find(u=>u.id==='armor');
  return [
    {id:'start',title:'Start here',subtitle:'Your first expedition',body:`
      <p><strong>Your goal:</strong> rescue Princess Ada from Nullwyrm. Travel through the Binary Wilds, Mirror Marsh, and Floating Citadel. Understanding numbers powers your attacks and repairs the kingdom.</p>
      <ol class="guide-steps">
        <li><strong>Choose a mode.</strong> Open Settings before entering the portal. Gentle is forgiving compared with Classic, but a new knight has only ${b.startingHp} HP. Choose Practice if you want to learn without defeat.</li>
        <li><strong>Visit the Repair Outpost.</strong> Begin the adventure and read or skip the story. Move with WASD or arrows; stand near a station and press E.</li>
        <li><strong>Prepare.</strong> The forge sells permanent equipment. The Rune Workshop improves abilities and help. Training lets you practise questions safely.</li>
        <li><strong>Enter the northern portal.</strong> Walk to the glowing Wilds Gate above the central path and press E to start a run.</li>
        <li><strong>Follow the map objective.</strong> Press Tab. Clear encounters, repair systems, find treasure, and heal at a repair station before challenging the guardian.</li>
        <li><strong>Learn, earn, return stronger.</strong> After the first two guardians, choose one perk and enter the next region. Defeat keeps your shards and permanent upgrades; the next run begins in Region One.</li>
      </ol><p class="help"><strong>Nothing is timed.</strong> Questions, explanations, journals, and this guide give you unlimited thinking time. You never need to dodge or press a button quickly.</p>`},
    {id:'controls',title:'Controls & HUD',subtitle:'Move, interact, and read the screen',body:`
      <dl class="guide-controls"><dt>WASD / arrow keys</dt><dd>Move outside combat. Walk through an open room exit to travel.</dd><dt>E</dt><dd>Interact with the nearby character, portal, chest, device, checkpoint, or enemy.</dd><dt>Tab / Map</dt><dd>Open the map and learning journal. Inside menus, Tab and Shift+Tab move keyboard focus instead.</dd><dt>Escape</dt><dd>Close a menu, back out of an uncommitted answer, or pause. Closing this guide returns to the menu or answer you left.</dd><dt>F1 / Help</dt><dd>Reopen this guide at any time outside resolution animations.</dd><dt>F11 / Fullscreen</dt><dd>Toggle fullscreen. Settings also controls sound and reduced motion.</dd><dt>Combat 1–6</dt><dd>1 Attack · 2 Ability · 3 Defend · 4 Potion · 5 Journal · 6 Hint guide. These shortcuts do not run while typing an answer.</dd><dt>Mouse / keyboard focus</dt><dd>Click a target button, or Tab to it and press Space/Enter. Choose an action afterward.</dd><dt>Enter</dt><dd>Submit the answer form or continue from feedback. Read the feedback before confirming.</dd></dl>
      <h4>Read the HUD before committing</h4><ul><li><strong>Knight HP:</strong> current / maximum health. At 0 HP the run ends, except in Practice.</li><li><strong>Data Shards:</strong> your banked permanent-upgrade currency.</li><li><strong>Streak / score:</strong> consecutive fully correct offensive answers and the score multiplier.</li><li><strong>Enemy panels:</strong> current health and armor. Upcoming moves and their damage are hidden.</li><li><strong>Action buttons:</strong> sword damage, remaining ability charges, potions, and hints. Current run perks appear below them.</li></ul>`},
    {id:'combat',title:'Turn-based combat',subtitle:'One decision at a time',body:`
      <ol class="guide-steps"><li><strong>Plan without a move preview.</strong> Enemies prioritize attacks and disruption; their upcoming moves and damage stay hidden. Attack and Heavy strike deal damage, Charge builds power, and Static absorbs part of your next strike. At 40% HP or below, uncharged enemies occasionally Repair to heal or Defend to gain armor instead. Charged enemies strike rather than heal or guard.</li><li><strong>Choose Attack, Ability, or Defend.</strong> Select a living enemy for an offensive action. Ability deals 150% attack power and spends one charge on Continue. Defend protects the knight instead of damaging a target.</li><li><strong>Solve the question.</strong> Hint, Map/Journal, and Help cost no turn. Switching between Attack and Defend before submission keeps the same question and hint usage.</li><li><strong>Submit and read.</strong> Feedback shows the correct reasoning and either your damage preview or the earned defense reduction. Submitting alone does not resolve the turn.</li><li><strong>Choose Continue.</strong> Your action resolves first; surviving enemies then act in order. Animations and results reveal what happened, not their next moves.</li></ol>
      <h4>Defense and recovery</h4><ul><li><strong>Defend:</strong> a fully correct answer activates 50% incoming damage reduction for that enemy turn, improved up to 80% by Reinforced Shield. Partial and incorrect answers grant <strong>no Defend reduction</strong>; enemies hit normally. Independent shield perks and Practice protection still work. Hints do not weaken a correct defense.</li><li><strong>Potion:</strong> restores up to 20 HP, never above maximum, then enemies act. It is not used at full HP. Healing is not a free turn.</li><li><strong>Hint:</strong> open Attack, Ability, or Defend first, then Hint. Uses a regional charge unless a perk makes it free. Reopening the same hint is free.</li><li><strong>Journal / Help:</strong> free reading, no turn or streak cost.</li></ul><p>Defense answers count in your accuracy totals and learning progress, but do not deal damage, spend ability charges, earn score/shards, trigger offensive perks, or change your offensive streak.</p>
      <p class="help">Correct answers never randomly miss. A wrong answer normally misses; it does not directly remove HP. The enemy's normal turn can still hurt you. Enemy armor can reduce damage, and a learning ward can hold the last enemy at 1 HP until required concepts are completed.</p>`},
    {id:'numbers',title:'Answering puzzles',subtitle:'Representation, examples, and partial credit',body:`
      <p>Read the representation and required width in each prompt. An eight-bit answer must contain exactly eight 0s and 1s, including leading zeros. Addition may request nine bits so a carry fits. Decimal answers belong in decimal fields, not binary ones.</p>
      <h4>Binary Wilds · unsigned integers</h4><p>Eight weights, left to right: <strong>128, 64, 32, 16, 8, 4, 2, 1</strong>. Add the weights whose bits are 1. Unsigned eight-bit values range from 0 to 255.</p><pre class="guide-code">13 = 8 + 4 + 1 = 00001101
00000011 + 00000101 = 000001000 (9 bits)</pre><p>Bridge switches show their weights and a running total. Missing-bit repairs ask only for the damaged bit, not the full pattern. A conversion is right or wrong; a numerically close answer does not earn partial credit.</p>
      <h4>Mirror Marsh · eight-bit two's complement</h4><p>The first bit weighs <strong>−128</strong>, not a separate minus sign. The range is −128 through +127. To make a negative number, write its positive magnitude, flip every bit, then add one.</p><pre class="guide-code">+5: 00000101
Flip: 11111010
Add one: 11111011 = −5</pre><p>The Flip and Add one buttons operate on the working bits you entered. Decode a negative pattern by reading it unsigned and subtracting 256: 251 − 256 = −5. Correct magnitude earns 25% credit; correct inversion earns 25%; the final step is worth 50%. <strong>A correct final representation alone earns full credit</strong>, even if you skip the working fields.</p>
      <h4>Floating Citadel · binary32</h4><p>Fractional places weigh 1/2, 1/4, 1/8, 1/16… Normalize to one leading 1, then adjust the exponent. Use the point-moving controls if offered. Store the sign, the exponent plus bias 127, and 23 fraction bits without the implicit leading 1.</p><pre class="guide-code">5.25 = 101.01₂ = 1.0101₂ × 2²
Sign: 0
Exponent: 2 + 127 = 129 = 10000001
Fraction: 01010000000000000000000</pre><p><strong>Pad remaining bits with zeros</strong> fills the rest of the fraction field. Full spells grade sign at 20%, exponent at 40%, fraction at 40%: correct sign and exponent earn 60% damage before armor. Normalization needs both the correct significand and matching exponent. Exact equivalent binary fractions are accepted where requested.</p>
      <p>These lessons use exact finite nonzero normal floats; zero, subnormals, infinity, NaN, and rounding are outside this campaign. After mistakes, read the highlighted parts and explanation; repeated mistakes offer guidance. Training is always available without HP risk.</p>`},
    {id:'explore',title:'Exploration & map',subtitle:'Know where to go and why',body:`
      <p>Press Tab or Map. <strong>You are here</strong> marks your current room. The objective names what to restore next and the exact exit direction to take. Walk to that edge of the room; choosing a map node does not teleport you.</p>
      <ul><li><strong>Numbered rooms:</strong> the main route toward the guardian. The diagram shows connections, not compass positions; follow the written North/South/East/West directions.</li><li><strong>Dashed branches:</strong> optional detours for treasure, extra battles, or a corruption repair.</li><li><strong>Restored:</strong> already completed. Rewards cannot be collected again and cleared battles do not restart.</li><li><strong>Available:</strong> reachable through open exits. <strong>Blocked:</strong> a gate remains; select the room to see the first blocked gate and how to open it.</li><li><strong>Room details:</strong> enemies, lessons, rewards, and exit-by-exit directions from your position.</li></ul>
      <h4>What each room does</h4><ul><li><strong>Combat:</strong> interact with the enemy and defeat the encounter.</li><li><strong>Puzzle:</strong> repair the device by completing every question correctly. Exploration retries have no HP cost.</li><li><strong>Treasure:</strong> interact with the chest for ${b.rewards.chest} shards and one potion.</li><li><strong>Repair station:</strong> restores all missing HP once. Save its healing until you need it.</li><li><strong>Guardian:</strong> requires every non-optional combat and puzzle room to be restored first.</li></ul>
      <p>After the Gatekeeper and Mirror Knight, choose exactly one of three perk cards to continue. Nullwyrm has unsigned, signed, and floating-point phases; required concepts cannot be skipped with high damage. A fully correct IEEE spell must deliver the final blow to rescue Ada.</p>`},
    {id:'upgrades',title:'Permanent upgrades',subtitle:'Turn banked shards into a stronger next run',body:`
      <p>Bank Data Shards from completed battles, repairs, treasure, full IEEE spells, guardians, and corruption rewards. Ordinary correct answers award score but no shards. <strong>Shards and purchased upgrades survive defeat and voluntary retirement.</strong></p>
      <div class="guide-table"><table><caption>Shard rewards · upgrade prices ${vitality.costs.join(' / ')}</caption><thead><tr><th>Source</th><th>Data Shards</th></tr></thead><tbody><tr><td>Battle clear · regions 1 / 2 / 3</td><td>${b.rewards.combat.join(' / ')}</td></tr><tr><td>Guardian · regions 1 / 2 / 3</td><td>${b.rewards.boss.join(' / ')}</td></tr><tr><td>Environmental repair / exploration corruption</td><td>${b.rewards.puzzle}</td></tr><tr><td>Treasure chest</td><td>${b.rewards.chest}</td></tr><tr><td>Ordinary correct offensive answer</td><td>${b.rewards.answer}</td></tr><tr><td>Correct full IEEE offensive spell</td><td>${b.rewards.fullSpell}</td></tr><tr><td>Correct combat corruption repair</td><td>${b.rewards.corruption}</td></tr><tr><td>Rescuing Ada · additional victory bonus</td><td>${b.rewards.victory}</td></tr></tbody></table></div>
      <ol><li>Finish the run, or choose Pause → Abandon run and return to Outpost. Abandoning keeps your shards but ends that rescue attempt.</li><li>Walk to Ember Forge or the Rune Workshop and press E. A suspended active run must be finished or retired before buying.</li><li>Read the effect and price, then select Upgrade. Each track has three ranks, costing ${vitality.costs.join(' / ')} shards.</li><li>Enter the portal for a new run. Purchases do not retroactively change an active run.</li></ol>
      <p class="help"><strong>Your next run:</strong> ${b.startingHp+ranks.armor*b.armorPerRank} maximum HP. You currently have ${game.meta.shards} banked shards. This guide only explains upgrades; it never buys anything.</p>
      <div class="guide-table"><table><caption>Permanent equipment and your current ranks</caption><thead><tr><th>Upgrade</th><th>Effect / where to buy</th><th>Owned</th><th>Next price</th></tr></thead><tbody>${upgradeRows}</tbody></table></div>
      <div class="guide-table"><table><caption>Firewall Vitality health progression</caption><thead><tr><th>Rank</th><th>Maximum HP before run perks</th></tr></thead><tbody>${Array.from({length:vitality.costs.length+1},(_,rank)=>`<tr><td>${rank===0?'Unupgraded':rank}</td><td>${b.startingHp+rank*b.armorPerRank}</td></tr>`).join('')}</tbody></table></div>
      <p><strong>Choosing your first upgrade:</strong> Vitality helps you survive more hits; Sword shortens battles; Shield strengthens fully correct defense against incoming damage. Flask supplies more healing, while Lens and Familiar provide more help. None of these automatically answer questions for you.</p>`},
    {id:'perks',title:'Run perks & combos',subtitle:'Temporary power is different from permanent equipment',body:`
      <p>After each of the first two guardians, read three randomly offered cards and choose <strong>one</strong>. Their effects apply to that run only. They disappear after defeat, abandonment, or a new run; forge upgrades remain.</p>
      <div class="guide-perks">${Bitbound.PERKS.map(p=>`<section><h4>${esc(p.name)}</h4><p>${esc(p.description)}</p></section>`).join('')}</div>
      <p>Limited shields and streak protection are spent when triggered. Oracle lasts only for the next region. Ability and hint charges refill on entering a new region, with permanent bonuses applied. Potions are consumable and do not automatically refill each region.</p>
      <h4>Accuracy streaks reward understanding, not speed</h4><div class="guide-table"><table><thead><tr><th>Fully correct offensive answers in a row</th><th>Score multiplier</th></tr></thead><tbody><tr><td>0–2</td><td>×1</td></tr><tr><td>3–4</td><td>×1.5</td></tr><tr><td>5–7</td><td>×2</td></tr><tr><td>8+</td><td>×3</td></tr></tbody></table></div>
      <p>These multipliers affect score, <strong>not all combat damage</strong>. Partial or wrong offensive answers reset the streak unless Memory Cache protects it. Defending, potions, hints, journal/help reading, and environmental repairs do not break it. Second Chance lets you retry one imperfect answer in a battle before enemies act.</p>`},
    {id:'corruption',title:'Cosmic-ray events',subtitle:'Compare the backup; parity only detects the problem',body:`
      <p>A cosmic ray changes exactly one bit in a live pattern. Compare it with the <strong>verified backup</strong>, count positions from the left starting at 1, then select the changed position.</p><pre class="guide-code">Backup: 10110010
Live:   10100010
Changed position: 4</pre>
      <p>Even parity makes the data's 1 bits plus the stored parity bit add up to an even count. A single flip breaks that rule. <strong>Parity detects an error but cannot locate it.</strong> The trusted backup identifies the changed bit. An even number of flips can escape a simple parity check.</p>
      <ul><li><strong>During exploration:</strong> take unlimited time and retry without damage. The ${b.rewards.puzzle}-shard repair reward is granted once.</li><li><strong>During combat:</strong> an occasional event appears between turns, at most once per battle. Choose Repair device or Keep fighting.</li><li><strong>Repair:</strong> uses your action. A correct answer grants a 10-point shield for the next damaging hit and ${b.rewards.corruption} Data Shard${b.rewards.corruption===1?'':'s'}. A wrong repair restores the backup without a bonus. Either way, enemies then take their normal turn.</li><li><strong>Keep fighting:</strong> keeps your action available, but surviving enemies gain at least 3 armor until their next turn. The penalty is displayed; there is no countdown.</li></ul>`},
    {id:'saving',title:'Modes, saves & defeat',subtitle:'What you keep, what resets, and how to resume',body:`
      <h4>Choose difficulty in Settings before the next run</h4><ul><li><strong>Gentle:</strong> ${b.startingHp} base HP, two starting potions, three regional hints, and two ability charges before permanent upgrades. Forgiving compared with Classic, but upgrades still matter.</li><li><strong>Practice:</strong> combat cannot reduce you below 1 HP. Use it to learn every region without losing the run.</li><li><strong>Classic:</strong> stronger, tougher enemies, one starting potion, and two regional hints. Still entirely turn-based and untimed.</li></ul>
      <h4>Suspend instead of abandoning</h4><p>Choose Pause → <strong>Save and return to menu</strong>, then Continue run later. Actions save at safe turn boundaries; feedback resumes with its question. Unsubmitted typing is not saved. During a resolution animation, wait until the next selection screen before using menus.</p>
      <h4>When you die or abandon a run</h4><p>Keep banked shards, purchased upgrades, learned journal entries, settings, and best score. Lose temporary perks, run progress, and unused run consumables. Return to the outpost, buy upgrades, and begin again in the Binary Wilds. Existing saved runs keep their stored stats until a new run starts.</p>
      <h4>Settings and local storage</h4><p>Volume, reduced motion, and fullscreen are available from Settings. Saves live on this computer; browser and desktop editions have separate save storage. Clearing website/application data deletes saves. Damaged saves use a recovery backup when possible and display an explanation.</p>
      <p class="help">After rescuing Ada, review your score, accuracy, best streak, shards, regions, and concepts. Choose Return to Outpost or New Run to continue playing.</p>`}
  ];
}
function howToPlay(topic) {
  if(locked)return;
  if(modal!=='How to Play') {
    guideReturn={title:modal,nodes:modal?Array.from($('modal').childNodes):null,scroll:$('modal').scrollTop,focus:document.activeElement};
    if(!topic) {
      if(modal.includes('forge')||modal==='The ability station')topic='upgrades';
      else if(modal==='Map & learning journal')topic='explore';
      else if(modal==='Make yourself comfortable'||screen==='ending')topic='saving';
      else if(screen==='perk')topic='perks';
      else if(modal==='The training grounds'||names.includes(modal))topic='numbers';
      else if(['challenge','feedback'].includes(screen))topic=questionContext==='battle'?'combat':questionContext==='corruption'?'corruption':'numbers';
      else if(screen==='battle')topic='combat';
      else topic=screen==='explore'&&!outpost?'explore':'start';
    }
  }
  const sections=guideSections(),index=Math.max(0,sections.findIndex(s=>s.id===topic)),section=sections[index];
  $('toast').classList.remove('visible');toastUntil=0;
  modalShow('How to Play',`<p class="guide-reassurance">Reading is free. Your run, turn, and typed answer stay unchanged. Select a topic; scroll inside long pages.</p><div class="guide-layout"><nav class="guide-topics" aria-label="Guide topics">${sections.map((s,i)=>button(`${i+1}. ${s.title}`,'guide',s.id===section.id?'selected':'',false,`data-topic="${s.id}" aria-pressed="${s.id===section.id}"`)).join('')}</nav><article class="guide-page" aria-labelledby="guide-heading"><p class="eyebrow">GUIDE ${index+1} / ${sections.length}</p><h3 id="guide-heading" tabindex="-1">${section.subtitle}</h3><div class="guide-copy">${section.body}</div><div class="button-row">${index?button('← Previous','guide','',false,`data-topic="${sections[index-1].id}"`):''}${index<sections.length-1?button('Next topic →','guide','primary',false,`data-topic="${sections[index+1].id}"`):''}${button(guideReturn?.title?'Back to previous menu':'Return to game','close-modal')}</div></article></div>`);
  const copy=$('modal').querySelector('.guide-copy');
  copy.tabIndex=0;copy.setAttribute('role','region');copy.setAttribute('aria-label',section.title+' instructions');
  $('modal').scrollTop=0;
  $('guide-heading').focus({preventScroll:true});
}
function modalShow(title, content) {
  if (locked) return;
  keys.clear(); modal = title; $('modal-layer').hidden=false;
  $('modal').innerHTML=`<div class="modal-top"><div><p class="eyebrow">KNIGHT’S TERMINAL</p><h2>${title}</h2></div>${button('×','close-modal','','', 'aria-label="Close menu"')}</div>${content}`;
  $('modal').setAttribute('aria-label',title);
  if (screen === 'ending' && game.run?.status === 'victory') {
    const art = $('modal').querySelector('.story-art');
    if (art) art.innerHTML = illustration('victory');
  }
}
function closeModal() {
  if(modal==='How to Play'&&guideReturn) {
    const previous=guideReturn;guideReturn=null;
    if(previous.title) {
      modal=previous.title;$('modal').replaceChildren(...previous.nodes);
      $('modal').setAttribute('aria-label',modal);$('modal').scrollTop=previous.scroll;
      if(previous.focus?.isConnected)previous.focus.focus({preventScroll:true});
      return;
    }
    modal='';$('modal-layer').hidden=true;
    if(previous.focus?.isConnected)previous.focus.focus({preventScroll:true});
    return;
  }
  modal=''; $('modal-layer').hidden=true;
  if (screen === 'perk' || screen === 'ending') setPanel(`<section class="story"><h2>${screen==='perk'?'Choose your next instruction.':'Your adventure is complete.'}</h2>${button('Return to '+(screen==='perk'?'perk selection':'results'),'continue','primary')}</section>`);
}
function savePosition() { if(game.run && !outpost && screen==='explore') Object.assign(game.run, world.position()); game.save(); }
function setScene() { world.setScene(outpost ? -1 : game.run.region, outpost ? null : room, outpost ? {armorRank:game.meta.upgrades.armor,swordRank:game.meta.upgrades.sword} : game.run); }
function applySettings() { document.body.classList.toggle('motion-off',game.meta.settings.reducedMotion); AudioSystem.setVolume(game.meta.settings.volume); }
function menu() { closeModal(); screen='menu'; outpost=true; room=null; setScene(); hideHUD(); $('location').textContent='KINGDOM OF CACHE'; setPanel(`<section class="menu"><p class="eyebrow">A TURN-BASED ADVENTURE IN CODE</p><h1>Bitbound<small>THE BINARY KNIGHT</small></h1><span class="badge">THINK FREELY. STRIKE TRUE.</span><div class="intro-line"></div><p class="lead">A kingdom worth<br>recompiling.</p><p>Beyond the circuit forests, a dragon guards the source code. Your sword is light. Your strongest weapon is understanding.</p><div class="menu-actions">${button('Begin the adventure <span>→</span>','new','primary') + button('How to Play · read the guide','guide')}${button('Continue run <span>↗</span>','continue','',!game.run)}${button('Training grounds <span>◇</span>','training')}${button('Repair Outpost <span>⌂</span>','outpost','subtle')}${button('Quit game <span>×</span>','quit','subtle')}</div><p class="menu-note">THREE REALMS. ONE PRINCESS. UNLIMITED THINKING TIME.<br>${esc(game.notice || 'Progress saved locally · No account required')}</p></section><aside class="hero-label"><small>YOUR JOURNEY BEGINS HERE</small><strong>The Repair Outpost</strong><small>00 / KINGDOM OF CACHE</small></aside>`); }
function hideHUD() { for(const id of ['hud','chapter','dock','battle-hud']) $(id).hidden=true; }
function intro() { closeModal(); storyIndex=0; showStory(); }
function showStory() { screen='story'; hideHUD(); const s=story[storyIndex]; setPanel(`<section class="story"><div class="story-art">${illustration(storyIndex)}</div><p class="eyebrow">${s[0]} · ${storyIndex+1} / 4</p><p>${s[1]}</p><div class="button-row">${button(storyIndex===3?'Awaken at the outpost →':'Continue →','story-next','primary')}${button('Skip introduction','outpost','subtle')}</div></section>`); sound('corruption'); }
function showOutpost() { const arriving=screen==='story';closeModal(); screen='explore'; outpost=true; room=null; setScene(); setPanel(''); renderHUD(); toast('Welcome, knight. WASD to move · E to interact · F1 for How to Play.');if(arriving)howToPlay('start'); }
function newRun() { closeModal(); game.startRun(game.meta.settings.mode); outpost=false; tutorialSeen=new Set(); room=game.run.rooms.find(r=>r.type==='entrance')||game.run.rooms[0]; game.run.roomId=room.id; enterRoom(room.id); }
function continueRun() { if(!game.run)return; closeModal(); outpost=false; room=game.run.rooms.find(r=>r.id===game.run.roomId)||game.run.rooms[0]; setScene(); world.setPosition(game.run.x||550,game.run.y||480); if(game.run.status==='battle') { screen='battle'; const b=game.run.battle; if(b.state==='feedback'&&b.question) { question=b.question;questionContext='battle';grade=b.feedback;combatAction=grade.defend?'defend':grade.ability?'ability':'attack';showFeedback(); } else showBattle(); } else renderRunState(); }
function enterRoom(id) { if(!game.run||locked)return; const next=game.run.rooms.find(r=>r.id===id); if(!next)return; room=next;game.run.roomId=id;outpost=false;screen='explore';setScene(); const p=world.position();Object.assign(game.run,p);setPanel('');renderHUD();game.save(); if(room.type==='entrance'&&!tutorialSeen.has(game.run.region)) {tutorialSeen.add(game.run.region); showTutorial();} }
function showTutorial() { const r=game.run.region; const copy=[`Every bit is either <b>0</b> or <b>1</b>. Eight switches have weights <b>128, 64, 32, 16, 8, 4, 2, 1</b>. Add the active weights to read the number.<br><br><b>13 = 8 + 4 + 1 = 00001101.</b> Eight unsigned bits hold 0 through 255. In addition, 1 + 1 makes 10: write 0 and carry 1 to the next column.`, `The Inversion Gauntlet is yours. Eight-bit two’s complement spans <b>−128 through +127</b>. The leftmost bit has weight <b>−128</b>, not a separate minus sign.<br><br>To make −5: write +5 as <b>00000101</b>, flip to <b>11111010</b>, add one: <b>11111011</b>. To decode it: 251 unsigned − 256 = −5.`, `After the binary point, weights are <b>½, ¼, ⅛…</b>. Thus 0.75 = 0.11₂.<br><br>For 5.25: <b>101.01₂ = 1.0101₂ × 2²</b>. Store sign <b>0</b>, exponent 2 + 127 = <b>10000001</b>, and fraction <b>0101</b> padded to 23 bits. The leading 1 is implicit, never stored.<br><br>We use exact finite nonzero normal values. No rounding, zero, subnormals, infinity, or NaN.`]; modalShow(names[r],`<p class="eyebrow">SAFE ARRIVAL · ${topics[r]}</p><p>${copy[r]}</p><div class="help">Combat is turn-based. Attack, Ability, and Defend require a problem. A fully correct Defend answer halves incoming damage; partial or wrong answers give no Defend protection. Nothing resolves until Continue. Potions restore 20 HP.</div><div class="button-row">${button('Explore the region →','close-modal','primary')}${button('Try a safe exercise','training') + button('Explain the number puzzles','guide','',false,'data-topic="numbers"')}</div>`); }
function renderHUD() {
  const r=stagedRun||game.run;
  $('location').textContent=outpost?'REPAIR OUTPOST':names[r.region].toUpperCase();
  $('hud').hidden=false;
  $('hud').innerHTML=`${!outpost?`<div class="stat"><small>KNIGHT HP</small><strong>${r.hp} <span class="text-muted">/ ${r.maxHp}</span></strong><div class="hp-track"><i style="width:${r.hp/r.maxHp*100}%"></i></div></div>`:''}<div class="stat"><small>DATA SHARDS</small><strong style="color:var(--gold)">${stagedShards??game.meta.shards}</strong></div>${!outpost?`<div class="stat"><small>STREAK / SCORE</small><strong>${r.streak} <span class="text-muted">· ×${multiplier(r.streak)}</span></strong></div>`:''}`;
  $('chapter').hidden=screen!=='explore';
  $('chapter').innerHTML=`<p class="eyebrow">${outpost?'00 / HOME BASE':`0${r.region+1} / ${topics[r.region]}`}</p><h2>${outpost?'The Repair Outpost':esc(room.name)}</h2><p>${outpost?'Reforge your equipment. Restore your resolve.':r.cleared.includes(room.id)?'SYSTEM RESTORED · Passage is clear.':room.type==='entrance'?'Follow the illuminated paths. Restore each room.':room.type==='safe'?'A quiet place to repair and prepare.':'Explore the room · E to interact'}</p>`;
  $('dock').hidden=screen!=='explore';
  $('battle-hud').hidden=outpost||!['battle','challenge','feedback','resolving'].includes(screen);
}
function multiplier(streak){return streak>=8?3:streak>=5?2:streak>=3?1.5:1;}
function interact(entity) { if(modal||locked||screen!=='explore')return; sound('loot'); if(outpost) { switch(entity.type) {case 'forge':return forge(false);case 'abilities':return forge(true);case 'training':return training();case 'journal':return journal();case 'portal': if(game.run)modalShow('A rescue is already underway',`<p>Continue your suspended adventure, or retire it and begin again. Retiring keeps shards and equipment but removes run perks and supplies.</p><div class="button-row">${button('Continue rescue','continue','primary')}${button('Retire & begin again','restart-confirm','danger')}</div>`);else newRun();return;default:modalShow(entity.name||'Caretaker Byte',`<p>“Welcome back, little knight. There is no clock on understanding. At the forge, every shard brings a stronger tomorrow. Ada is still waiting.”</p><p>Visit the blacksmith for equipment, the ability station for charges and guidance, or the training terminal to practice safely.</p>${button('Thank you','close-modal','primary')}`);return; } }
if(game.run.cleared.includes(room.id))return toast('This room is restored. Its rewards have already been collected.');
switch(room.type) {case 'combat':case 'boss': { game.beginBattle(room); if(game.run.battle){screen='battle';setPanel('');showBattle();}else toast(game.notice||'Restore all required rooms before confronting the guardian.');break;}case 'puzzle':case 'event': openPuzzle();break;case 'treasure': game.openChest(room.id);sound('loot');renderHUD();toast('Memory cache recovered. Data Shards banked.');break;case 'safe':game.checkpoint(room.id);sound('heal');renderHUD();toast('Repair station restored your HP. The checkpoint is saved.');break;default:showTutorial();} }
function showBattle() { screen='battle'; const b=game.run.battle;if(!b)return renderRunState(); renderHUD(); renderEnemies();$('chapter').hidden=true;$('dock').hidden=true;const current=b.enemies.filter(e=>e.hp>0); if(!b.enemies[target]||b.enemies[target].hp<=0)target=b.enemies.findIndex(e=>e.hp>0); const corrupt=b.corruptionPending;setPanel(`<section class="battle-panel"><p class="eyebrow">${room.type==='boss'?'GUARDIAN ENCOUNTER':'TURN-BASED ENCOUNTER'} · TURN ${b.turn+1}</p><h2>${room.type==='boss'&&game.run.region===2?'Nullwyrm':esc(room.name)}</h2>${room.type==='boss'&&game.run.region===2?`<span class="badge">PHASE ${b.phase+1} / 3 · ${['FIREWALL SCALES','CORRUPTED REFLECTION','SOURCE-CODE SEAL'][b.phase]||'SOURCE-CODE SEAL'}</span>`:''}<p>Choose your next instruction. Nothing moves until you commit an action.</p>${corrupt?`<div class="turn-note"><strong>COSMIC RAY DETECTED · ONE BIT HAS CHANGED</strong><p>Repair uses this turn; a correct repair grants a shield. Keep Fighting gives enemies temporary armor.</p><div class="button-row">${button('Repair device','repair-ray','primary')}${button('Keep fighting','ignore-ray')}</div></div>`:`<div class="targets" aria-label="Choose attack target">${b.enemies.map((e,i)=>e.hp>0?button(esc(e.name),'target',i===target?'selected':'',false,`data-target="${i}"`):'').join('')}</div><div class="action-grid">${button('<kbd>1</kbd> Attack<small>Compiler Sword · '+game.run.damage+' base</small>','attack','primary')}${button('<kbd>2</kbd> Ability<small>Overclock spell · '+game.run.charges+' charges</small>','ability','',game.run.charges<=0)}${button('<kbd>3</kbd> Defend<small>Solve to raise your shield</small>','defend')}${button('<kbd>4</kbd> Potion<small>Restore 20 HP · '+game.run.potions+' left</small>','potion','',game.run.potions<=0)}${button('<kbd>5</kbd> Journal<small>Consult without losing a turn</small>','journal')}${button('<kbd>6</kbd> Hint guide<small>'+game.run.hints+' charges · use in a challenge</small>','hint-guide')}</div>`}<div class="turn-note"><strong>ACCURACY ${game.run.streak} · SCORE ×${multiplier(game.run.streak)}</strong><p>Hints never reduce damage. An incorrect answer misses; it does not directly cost HP.</p></div><p class="text-muted">Perks: ${game.run.perks.map(p=>Bitbound.PERKS.find(x=>x.id===p)?.name||p).join(' · ')||'None yet'}</p></section>`); }
function renderEnemies() {
  const b=stagedBattle||game.run?.battle;
  const enemies=(b?.enemies||[]).filter(e=>e.presentationLife?e.presentationLife!=='removed':e.hp>0);
  $('battle-hud').hidden=!enemies.length;
  $('battle-hud').innerHTML=enemies.map(e=>`<div class="enemy-bar"><strong>${esc(e.name)}</strong><span>${e.hp}/${e.maxHp} HP${e.guard?' · '+e.guard+' ARMOR':''}</span><div class="hp-track"><i style="width:${e.hp/e.maxHp*100}%"></i></div><p>${e.hp<=0?'DEFEATED':'NEXT MOVE HIDDEN'}</p></div>`).join('');
}
function openBattleQuestion(action='attack') {
  const battle=game.run?.battle;
  if(battle?.state!=='selection'||battle.corruptionPending)return;
  if(action==='ability'&&game.run.charges<=0)return toast('No ability charges remain. Your sword and shield are always available.');
  combatAction=action;question=game.nextQuestion();questionContext='battle';
  hintText=game.guidance?.(question)||'';game.learn(question.concept);showQuestion();
}
function openPuzzle() { const done=game.run.puzzleProgress?.[room.id]||[];const kind=room.kinds[done.length]||room.kinds[0]||'parity';question=game.nextQuestion(kind);questionContext='puzzle';hintText='';game.learn(question.concept);showQuestion(); }
function showQuestion() { screen='challenge';grade=null;keys.clear();const q=question;let special='';if(q.kind==='parity')special=`<div class="help">COSMIC RAY DETECTED · ONE BIT HAS CHANGED<br>Backup <span class="pattern">${q.backup}</span><br>Live data <span class="pattern">${q.live}</span><br>Stored even-parity bit: ${q.parityBit} · CHECK FAILED</div><div class="bits">${q.live.split('').map((v,i)=>button(`${i+1}<small>${v}</small>`,'pick-bit','',false,`data-index="${i+1}"`)).join('')}</div>`;
if(['encode','encodeSmall'].includes(q.kind)&&questionContext==='puzzle')special=`<div class="bits">${[128,64,32,16,8,4,2,1].map((v,i)=>button(`<small>${v}</small><b>0</b>`,'switch-bit','',false,`data-index="${i}"`)).join('')}</div><p id="running-total">ACTIVE WEIGHTS · 0</p>`;
if(q.kind==='twos'&&questionContext==='puzzle')special=`<div class="help">SIGNED BALANCE GATE<br>Current energy: +${2-q.value} · Required energy: +2<br>Construct the ${q.value} charge to balance the machine.</div>`;
if(q.kind==='fraction')special+=`<div class="help">FRACTION PLATFORM WEIGHTS<br>½ &nbsp; ¼ &nbsp; ⅛ &nbsp; ¹⁄₁₆<br>Each step right is half the previous weight.</div>`;
if(questionContext==='battle'&&combatAction==='defend')special+=`<div class="help">Solve fully correctly to reduce incoming damage by ${50+game.meta.upgrades.shield*10}% this enemy turn. Partial or incorrect: no Defend protection. Nothing resolves until Continue.</div>`;
setPanel(`<section class="battle-panel"><p class="eyebrow">${questionContext==='training'?'SAFE TRAINING':questionContext==='puzzle'?'RESTORE THE SYSTEM':questionContext==='corruption'?'COSMIC-RAY REPAIR':combatAction==='defend'?'FIREWALL DEFENSE':combatAction==='ability'?'OVERCLOCK SPELL':'COMPILER SWORD'} · NO TIME LIMIT</p><h2>${esc(q.title)}</h2><p>${esc(q.prompt)}</p>${special}<form id="answer-form">${q.fields.map(f=>`<label class="field ${f.width>16?'wide':''}"><span>${esc(f.label)}${f.width?' · '+f.width+' BITS':''}</span><input name="${f.key}" aria-label="${esc(f.label)}" autocomplete="off" spellcheck="false" placeholder="${esc(f.placeholder||'Your answer')}" ${f.width?'maxlength="'+Math.max(f.width,30)+'"':''}></label>`).join('')}${q.kind==='twos'?`<div class="button-row">${button('Flip magnitude ↓','flip')}${button('Add one ↓','add-one')}</div>`:''}${q.kind==='normalize'?`<div class="button-row">${button('← Move binary point','point-left')}${button('Move binary point →','point-right')}</div>`:''}${q.fields.some(f=>f.key==='fraction'||q.kind==='fractionField')?button('Pad remaining bits with zeros','pad','subtle'):''}<div id="hint-text" class="help" ${hintText?'':'hidden'}>${esc(hintText)}</div><div class="button-row"><button type="submit" class="primary">${questionContext==='puzzle'?'Check repair':'Submit answer'} ↵</button>${button('Hint','hint')}</div><div class="button-row">${button('Journal','journal','subtle')}${button('← Back','back-question','subtle')}</div></form></section>`); if(!outpost)renderHUD();$('chapter').hidden=true;$('dock').hidden=true; if(questionContext==='training'||questionContext==='puzzle')$('battle-hud').hidden=true; else renderEnemies(); $('answer-form').addEventListener('submit',submitAnswer);$('answer-form').querySelector('input')?.focus(); }
function submitAnswer(e) { e.preventDefault();if(screen!=='challenge'||locked)return;const answers=Object.fromEntries(new FormData($('answer-form'))); if(questionContext==='battle') {grade=game.submit(question,answers,target,combatAction);if(!grade){toast('This action is not available.');return;}}else if(questionContext==='puzzle')grade=game.submitPuzzle(room.id,question,answers);else grade=Education.evaluate(question,answers); if(!grade)return;grade.entered=answers; if(!grade.correct)mistakes++;else mistakes=0;showFeedback(); }
function showFeedback() {
  screen='feedback';
  if (!outpost) renderHUD();
  if (questionContext==='battle'||questionContext==='corruption') renderEnemies();
  const g=grade;
  let body=`<p class="eyebrow">${g.correct?'INSTRUCTION VERIFIED':g.credit>0?'PARTIAL INSTRUCTION':'LET’S DEBUG THIS'}</p><h2>${g.correct?'Code understood.':g.credit>0?'A useful step forward.':'Every mistake is information.'}</h2>`;
  if(questionContext==='battle'&&g.defend) {
    const reduction=g.correct?50+game.meta.upgrades.shield*10:0;
    body+=`<div class="feedback-score">${reduction}% <small>DEFEND DAMAGE REDUCTION</small></div><p class="help">${g.correct?'Shield ready. Continue raises your shield before enemies act. Their moves remain hidden until they resolve.':'Guard failed. A fully correct answer is required; partial or incorrect answers give no Defend reduction. Enemies act on Continue; their moves remain hidden until they resolve.'}</p>`;
  } else if(questionContext==='battle') {
    const armor=game.run.battle.enemies[g.target]?.guard||0;
    body+=`<div class="feedback-score">${Math.max(0,(g.damage||0)-armor)} <small>DAMAGE · ${Math.round(g.credit*100)}% CREDIT</small></div>`;
    if(armor)body+=`<p class="text-muted">${g.damage} earned power − ${armor} enemy armor. Learning wards hold at 1 HP until required concepts are completed.</p>`;
  }
  body+=`<div class="parts">${(g.parts||[]).map(p=>`<div class="${p.correct?'correct':'incorrect'}">${p.correct?'✓':'×'} ${esc(question.fields.find(f=>f.key===p.key)?.label||p.key)}<br>Entered: ${esc(p.entered||'—')}${!p.correct?`<br>Expected: ${esc(p.expected)}`:''}</div>`).join('')}</div><p class="help">${esc(g.explanation||question.explanation)}</p>`;
  if(question.kind==='addition')body+=`<div class="pattern" id="carry-animation">1 + 1 → 10<br><small>write 0 · carry 1 ←</small></div>`;
  if(mistakes>=2)body+=`<p class="help">GUIDED SOLUTION<br>${esc(question.hint)}<br>${esc(question.explanation)}<br>Read one step at a time. You can always practice safely at the outpost.</p>`;
  body+=`<div class="button-row">${button('Continue →','feedback-continue','primary')}${g.canRetry?button('Second Chance · retry','retry'):''}</div><p class="text-muted">${questionContext==='battle'?'The enemy waits while you read. Continue resolves your action, then its hidden move.':'No penalties for thinking. Continue when you are ready.'}</p>`;
  setPanel(`<section class="battle-panel">${body}</section>`);sound(g.correct?'loot':g.credit>0?'shield':'miss');
}
function applyPresentationEvent(event) {
  const r=stagedRun,b=stagedBattle,e=b?.enemies[event.target],source=b?.enemies[event.source];
  if(!r||!b)return;
  // Core event amounts already include guards, learning wards, and Practice protection.
  if(Number.isInteger(event.source)&&source)source.guard=0;
  switch(event.type) {
    case 'attack':case 'partial':case 'chain':case 'miss':
      if(e)e.hp=Math.max(0,e.hp-(event.amount||0));
      break;
    case 'hit':
      r.hp=Math.max(0,r.hp-(event.amount||0));
      if(source)source.charged=0;
      break;
    case 'heal':r.hp=Math.min(r.maxHp,r.hp+(event.amount||0));r.potions=Math.max(0,r.potions-1);break;
    case 'enemyHeal':if(e)e.hp=Math.min(e.maxHp,e.hp+(event.amount||0));break;
    case 'shield':
      if(e)e.guard=3;
      else if(event.amount)b.armor=event.amount;
      break;
    case 'status':if(e)e.guard=2;break;
    case 'charge':if(e)e.charged=2;break;
    case 'loot':case 'victory':stagedShards+=event.amount||0;break;
  }
  renderHUD();renderEnemies();
}
function playPresentationEvent(event) {
  const reduced=game.meta.settings.reducedMotion;
  const duration=reduced?140:event.type==='enemyDefeat'?460:event.type==='phase'?620:['attack','partial','chain','miss','hit'].includes(event.type)?580:380;
  // A phase owns a fresh enemy snapshot; never resurrect the just-defeated object.
  if(event.type==='phase') {
    stagedBattle.phase=event.phase;
    stagedBattle.enemies=snapshot(event.enemies).map(e=>({...e,presentationLife:'alive'}));
    renderEnemies();
  }
  if(event.type==='enemyDefeat'&&stagedBattle.enemies[event.target])stagedBattle.enemies[event.target].presentationLife='dying';
  animation={...event,start:performance.now(),duration,impactAt:.42};
  const current=animation;
  return new Promise(resolve=>{
    let applied=false;
    function tick(time) {
      const progress=Math.min(1,(time-current.start)/duration);
      if(!applied&&progress>=current.impactAt) {
        applied=true;applyPresentationEvent(event);sound(event.type);
      }
      if(progress<1)return requestAnimationFrame(tick);
      if(event.type==='enemyDefeat'&&stagedBattle.enemies[event.target]) {
        stagedBattle.enemies[event.target].presentationLife='removed';
        renderEnemies();
      }
      resolve();
    }
    requestAnimationFrame(tick);
  });
}
async function animateEvents(action) {
  if(locked)return;
  stagedRun=snapshot(game.run);stagedBattle=stagedRun?.battle||null;stagedShards=game.meta.shards;
  if(stagedBattle)for(const enemy of stagedBattle.enemies)enemy.presentationLife=enemy.hp>0?'alive':'removed';
  locked=true;keys.clear();
  try {
    // Capture before invoking the action: the authoritative battle may be cleared by it.
    const events=action();
    if(!Array.isArray(events)||!events.length)return;
    screen='resolving';$('panel').style.pointerEvents='none';
    setPanel(`<section class="battle-panel"><p class="eyebrow">RESOLVING TURN</p><h2 id="resolution-label" aria-live="polite">Executing instruction…</h2><p>Player action → surviving enemies → next turn.</p></section>`);
    renderHUD();renderEnemies();
    for(const event of events) {
      $('resolution-label').textContent=event.text||event.type;
      await playPresentationEvent(event);
    }
  } finally {
    animation=null;stagedRun=null;stagedBattle=null;stagedShards=null;
    locked=false;$('panel').style.pointerEvents='';
    renderRunState();
  }
}
function renderRunState() { if(!game.run)return showOutpost(); switch(game.run.status) {case 'battle':return showBattle();case 'perk':return showPerks();case 'victory':return ending(true);case 'defeat':return ending(false);default:screen='explore';outpost=false;room=game.run.rooms.find(r=>r.id===game.run.roomId)||game.run.rooms[0];setScene();setPanel('');renderHUD();game.save();} }
function feedbackContinue() { if(screen!=='feedback'||locked)return; if(questionContext==='battle')return animateEvents(() => game.continueAnswer());if(questionContext==='corruption')return animateEvents(() => game.repairCorruption(question,grade.entered));if(questionContext==='training'){question=game.nextQuestion(question.kind);hintText='';return showQuestion();}if(questionContext==='puzzle') {if(grade.correct) {sound('heal');if(game.run.cleared.includes(room.id)){screen='explore';setScene();setPanel('');renderHUD();toast('System restored. Passage opened; Data Shards banked once.');}else openPuzzle();}else openPuzzle();} }
function showPerks() {screen='perk';hideHUD();setPanel('');sound('victory');modalShow('A moment to recompile',`<p class="eyebrow">GUARDIAN DEFEATED · SAFE CHECKPOINT</p><p>Choose exactly one gift for this run. Your next region waits beyond the checkpoint.</p><div class="cards">${game.run.offeredPerks.map(id=>{const p=typeof id==='object'?id:Bitbound.PERKS.find(x=>x.id===id);return `<article class="card"><span class="rune">${['◇','ϟ','◈'][game.run.offeredPerks.indexOf(id)]}</span><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p>${button('Choose this perk','perk','primary',false,`data-id="${p.id}"`)}</article>`;}).join('')}</div>`); }
function ending(won) {screen='ending';hideHUD();setPanel('');const r=game.run;sound(won?'victory':'defeat');modalShow(won?'The source code is restored.':'Every knight can recompile.',`<p class="eyebrow">${won?'ADA IS FREE · KINGDOM OF CACHE RESTORED':'REPAIR OUTPOST · YOUR SHARDS ARE SAFE'}</p>${won?'<div class="story-art">♛</div><p class="lead">“You didn’t just defeat the dragon,” Ada says.<br>“You understood its code.”</p><p>Nullwyrm’s corrupted armor breaks. The source-code seal opens, and the kingdom’s circuits glow with life again.</p>':'<p>Your knight returns to the repair station. Collected Data Shards and permanent upgrades remain. Temporary perks and unused run supplies will be cleared when you return.</p>'}<div class="result-grid">${[[r.score,'FINAL SCORE'],[r.correct,'FULLY CORRECT'],[r.partial,'PARTIALLY CORRECT'],[r.wrong,'INCORRECT'],[r.bestStreak,'BEST STREAK'],[r.earned,'SHARDS EARNED'],[r.regionsCompleted,'REGIONS COMPLETED']].map(([v,k])=>`<div><strong>${v}</strong><span>${k}</span></div>`).join('')}</div><p class="text-muted">CONCEPTS PRACTICED: ${r.concepts.map(id=>Education.journal.find(j=>j.id===id)?.title||id).join(' · ')}</p><div class="button-row">${button('Return to Outpost','retire','primary')}${button('New Run','restart-confirm')}</div>`); }
function forge(abilitiesOnly=false) {
  const upgrades=Bitbound.UPGRADES.filter(u=>abilitiesOnly?['core','lens','familiar'].includes(u.id):!['core','lens','familiar'].includes(u.id));
  const nextHp=Bitbound.BALANCE.startingHp+game.meta.upgrades.armor*Bitbound.BALANCE.armorPerRank;
  modalShow(abilitiesOnly?'The ability station':'The permanent forge',`<p>Equipment survives defeat. Purchases take effect on your next adventure.</p><p class="help">Your next run starts with <strong>${nextHp} HP</strong>. Firewall Vitality permanently raises this limit by ${Bitbound.BALANCE.armorPerRank} HP per rank.</p><p class="eyebrow">${game.meta.shards} DATA SHARDS BANKED</p><div class="upgrade-grid">${upgrades.map(u=>{
    const rank=game.meta.upgrades[u.id]||0,cost=u.costs[rank];
    const health=u.id==='armor'&&cost?`<p class="upgrade-preview">${nextHp} → ${nextHp+Bitbound.BALANCE.armorPerRank} maximum HP</p>`:'';
    return `<article class="card"><span class="eyebrow">RANK ${rank} / 3</span><h3>${esc(u.name)}</h3><p>${esc(u.description)}</p>${health}${button(cost?`Upgrade · ${cost} shards`:'Fully upgraded','buy','',!cost||game.meta.shards<cost,`data-id="${u.id}" data-station="${abilitiesOnly?'abilities':'forge'}"`)}</article>`;
  }).join('')}</div><div class="button-row">${button(abilitiesOnly?'Visit equipment forge':'Visit ability station',abilitiesOnly?'forge':'abilities')}${button('How upgrades work','guide','',false,'data-topic="upgrades"') + button('Back to the outpost','close-modal','primary')}</div>`);
}
function journal() {
  if (locked) return;
  $('toast').classList.remove('visible'); toastUntil=0;
  const entries=Education.journal.filter(j=>game.meta.journal.includes(j.id));
  modalShow('Map & learning journal',`<div id="region-map"></div><details class="learning-notes"><summary>Learning journal · ${entries.length} unlocked concepts</summary><p>Reading never consumes a turn. Press Escape to close the map; Tab moves between its controls.</p><div class="journal-grid">${entries.length?entries.map(j=>`<article class="journal-entry"><h3>${esc(j.title)}</h3><p>${esc(j.text)}</p></article>`).join(''):'<p>Explore a region or choose a training exercise to unlock your first notes.</p>'}</div></details>`);
  RegionMap.mount($('region-map'), game.run, outpost ? null : room?.id || game.run?.roomId);
  ($('modal').querySelector('.rm-node[aria-pressed="true"]') || $('modal').querySelector('[data-action="close-modal"]'))?.focus({preventScroll:true});
}
function training() {
  const lessons = [
    ['encodeSmall','Binary switches'], ['decode','Binary → decimal'],
    ['placeValue','Identify a bit’s weight'], ['bitCount','Count active bits'],
    ['unsignedCompare','Compare unsigned numbers'], ['missing','Missing bits'],
    ['addition','Binary addition'], ['twos','Inversion Gauntlet'],
    ['signedDecode','Decode signed numbers'], ['signedCompare','Compare signed numbers'],
    ['signedAdd','Signed addition'], ['fraction','Binary fractions'],
    ['fractionDecode','Read a binary fraction'], ['normalize','Normalization machine'],
    ['exponent','Biased exponent'], ['fractionField','Implicit leading 1'],
    ['ieee','Full IEEE 754 spell'], ['parity','Cosmic-ray repair']
  ];
  modalShow('The training grounds',`<p>Choose any concept. No enemies, no HP loss, no rewards to farm. Fresh values avoid recent questions, so each attempt gives you a new problem.</p><div class="upgrade-grid">${lessons.map(([id,label])=>button(label,'train','',false,`data-id="${id}"`)).join('')}</div>`);
}
function settings() { modalShow('Make yourself comfortable',`<div class="settings-row"><div><h3>Difficulty</h3><p>Applies to the next run. All modes are untimed.</p></div><select id="mode" aria-label="Difficulty">${['gentle','practice','classic'].map(m=>`<option value="${m}" ${game.meta.settings.mode===m?'selected':''}>${m[0].toUpperCase()+m.slice(1)}</option>`).join('')}</select></div><p class="text-muted">Gentle: low enemy damage and plenty of help. Practice: combat cannot end your run. Classic: harder hits and fewer supplies.</p><div class="settings-row"><div><h3>Sound volume</h3><p>Procedural effects · no downloaded audio</p></div><input id="volume" aria-label="Sound volume" type="range" min="0" max="1" step="0.05" value="${game.meta.settings.volume}"></div><div class="settings-row"><div><h3>Reduced motion</h3><p>Quiet ambient effects and shorter battle transitions.</p></div><input id="motion" aria-label="Reduced motion" type="checkbox" ${game.meta.settings.reducedMotion?'checked':''}></div><div class="settings-row"><div><h3>Display</h3><p>Play in a window or fill your screen.</p></div>${button('Toggle fullscreen','fullscreen')}</div><p class="text-muted">WASD / arrows: move · E: interact · Tab: journal · Escape: pause / back<br>Combat: 1–6 actions · click target · Enter: submit / continue. No reflex inputs.</p>`);$('mode').onchange=e=>{game.meta.settings.mode=e.target.value;game.save();};$('volume').oninput=e=>{game.meta.settings.volume=Number(e.target.value);applySettings();game.save();sound('loot');};$('motion').onchange=e=>{game.meta.settings.reducedMotion=e.target.checked;applySettings();game.save();}; }
function pause() {if(locked)return;if(modal)return closeModal();modalShow('Take all the time you need.',`<p>The kingdom will wait. Your answer and the current turn remain unchanged.</p><div class="menu-actions">${button('Resume','close-modal','primary')}${button('How to Play','guide') + button('Learning journal','journal')}${button('Settings','settings')}${button('Save and return to menu','save-menu')}${game.run?button('Abandon run and return to Outpost','abandon','danger'):''}</div>`); }
function hint() { if(questionContext==='battle'||questionContext==='puzzle') {const h=game.hint(question);hintText=h.text||h.message||question.hint;if(!h.ok)toast(hintText);}else hintText=question.hint;const el=$('hint-text');el.hidden=false;el.textContent=hintText; }
function backQuestion() { if(questionContext==='battle'||questionContext==='corruption')showBattle();else if(questionContext==='training'){screen=outpost?'explore':'battle'; if(outpost){setPanel('');renderHUD();}else renderRunState();training();}else{screen='explore';setPanel('');renderHUD();} }
function changePoint(direction) {const f=$('answer-form');const a=f.elements.significand,e=f.elements.exponent;let s=a.value.trim();if(!/^[01]+(\.[01]*)?$/.test(s)){toast('Enter the binary significand first, then move its point.');return;}let pos=s.includes('.')?s.indexOf('.'):s.length;let bits=s.replace('.','');let next=pos+direction;if(next<=0){bits='0'+bits;next=1;}if(next>=bits.length){bits+='0';}a.value=bits.slice(0,next)+'.'+bits.slice(next);e.value=String((Number(e.value)||0)-direction);}
let fullscreenAttempted = false;
function requestBrowserFullscreen() {
  if (document.fullscreenElement || window.webkit?.messageHandlers?.native) return;
  if (!document.documentElement.requestFullscreen) return toast('Use your browser’s fullscreen command to fill the screen.');
  document.documentElement.requestFullscreen().catch(()=>toast('Fullscreen was blocked by the browser. Use the Fullscreen button or your browser’s fullscreen command.'));
}
function toggleFullscreen() {
  fullscreenAttempted = true;
  if(window.webkit?.messageHandlers?.native) window.webkit.messageHandlers.native.postMessage('fullscreen');
  else if(document.fullscreenElement) document.exitFullscreen().catch(()=>toast('Use your browser’s fullscreen command to return to a window.'));
  else requestBrowserFullscreen();
}
function act(action,el) { if(locked)return;switch(action) {case 'new':if(game.run) return modalShow('Start a new adventure?',`<p>This retires the current run. Keep banked shards, journal, and permanent upgrades; lose temporary perks and supplies.</p><div class="button-row">${button('Retire & begin','intro-confirm','primary')}${button('Keep current run','close-modal')}</div>`);return intro();case 'intro-confirm':game.abandon();return intro();case 'story-next':storyIndex++;return storyIndex>=story.length?showOutpost():showStory();case 'outpost':return showOutpost();case 'continue':return continueRun();case 'restart-confirm':game.abandon();return newRun();case 'retire':game.abandon();return showOutpost();case 'close-modal':return closeModal();case 'training':return training();case 'train':closeModal();question=game.nextQuestion(el.dataset.id);questionContext='training';game.learn(question.concept);hintText='';return showQuestion();case 'journal':return journal();case 'settings':return settings();case 'pause':return pause();case 'forge':return forge();case 'abilities':return forge(true);case 'buy':{const result=game.buyUpgrade(el.dataset.id);toast(result.message|| (result.ok?'Upgrade installed for your next run.':'Not enough shards.'));sound('loot');renderHUD();return forge(el.dataset.station==='abilities');}case 'perk':game.choosePerk(el.dataset.id);closeModal();room=game.run.rooms.find(r=>r.type==='entrance')||game.run.rooms[0];return enterRoom(room.id);case 'attack':return openBattleQuestion();case 'ability':return openBattleQuestion('ability');case 'target':target=Number(el.dataset.target);return showBattle();case 'defend':case 'potion':return action==='defend'?openBattleQuestion('defend'):animateEvents(() => game.act(action));case 'hint-guide':return toast('Choose Attack, Ability, or Defend, then Hint. Hints never consume a turn or weaken your action.');case 'hint':return hint();case 'feedback-continue':return feedbackContinue();case 'retry':if(game.retryAnswer()){hintText=question.explanation;return showQuestion();}return;case 'back-question':return backQuestion();case 'repair-ray':question=game.nextQuestion('parity');questionContext='corruption';hintText='';game.learn(question.concept);return showQuestion();case 'ignore-ray':return animateEvents(() => game.ignoreCorruption());case 'pad':{const f=$('answer-form');const input=f.elements.fraction||f.elements.answer; if(!/^[01]{0,23}$/.test(input.value))return toast('Use at most 23 binary digits before padding.'); input.value=input.value.padEnd(23,'0');return;}case 'flip':{const f=$('answer-form');if(!/^[01]{8}$/.test(f.elements.magnitude.value))return toast('Write exactly eight magnitude bits first.');f.elements.inverted.value=f.elements.magnitude.value.replace(/[01]/g,x=>x==='0'?'1':'0');sound('shield');return;}case 'add-one':{const f=$('answer-form');if(!/^[01]{8}$/.test(f.elements.inverted.value))return toast('Write exactly eight inverted bits first.');f.elements.final.value=((parseInt(f.elements.inverted.value,2)+1)&255).toString(2).padStart(8,'0');sound('loot');return;}case 'point-left':return changePoint(-1);case 'point-right':return changePoint(1);case 'pick-bit':$('answer-form').elements.answer.value=el.dataset.index;return;case 'switch-bit':{el.classList.toggle('on');el.querySelector('b').textContent=el.classList.contains('on')?'1':'0';const bits=[...document.querySelectorAll('[data-action="switch-bit"]')].map(b=>b.classList.contains('on')?'1':'0').join('');$('answer-form').elements.answer.value=bits;$('running-total').textContent='ACTIVE WEIGHTS · '+parseInt(bits,2);sound('shield');return;}case 'save-menu':savePosition();return menu();case 'abandon':return modalShow('Return without the princess?',`<p>All collected shards, journal entries, and permanent upgrades stay. Temporary perks and unused consumables are lost. Your next run starts in the Binary Wilds.</p><div class="button-row">${button('Keep exploring','close-modal','primary')}${button('Abandon & return','retire','danger')}</div>`);case 'fullscreen':toggleFullscreen();return;case 'quit':savePosition();if(window.webkit?.messageHandlers?.native)window.webkit.messageHandlers.native.postMessage('quit');else {menu();toast('Progress saved. You can close this browser tab.');}return;}}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  if(el.dataset.action==='guide'){howToPlay(el.dataset.topic);return;}
  if (e.isTrusted && window.self===window.top && !fullscreenAttempted && ['new','continue','outpost','train','restart-confirm'].includes(el.dataset.action)) {
    fullscreenAttempted=true; requestBrowserFullscreen();
  }
  act(el.dataset.action,el);
});
$('journal-button').onclick=()=>journal();
$('settings-button').onclick=()=>settings();
$('pause-button').onclick=()=>pause();
$('brand').onclick=e=>{e.preventDefault();pause();};
window.addEventListener('keydown',e=>{
  const key=e.key.toLowerCase();
  if(e.key==='F11'){e.preventDefault();toggleFullscreen();return;}
  if(e.key==='F1'){e.preventDefault();howToPlay();return;}
  if(locked)return;
  if(e.key==='Escape'){e.preventDefault();if(modal)closeModal();else if(screen==='challenge')backQuestion();else pause();return;}
  if(modal==='How to Play'&&e.key==='Tab') {
    const stops=Array.from($('modal').querySelectorAll('button:not(:disabled),[tabindex="0"]'));
    const first=stops[0],last=stops[stops.length-1],active=document.activeElement;
    if(e.shiftKey&&(active===first||!$('modal').contains(active))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(active===last||!$('modal').contains(active))){e.preventDefault();first.focus();}
  }
  if(modal)return;
  if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
  if(e.key==='Tab'){e.preventDefault();journal();return;}
  if(screen==='explore'){
    if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){e.preventDefault();keys.add(key);}
    if(key==='e'&&!e.repeat)world.interact();
  }else if(screen==='battle'&&/^[1-6]$/.test(key)){
    act(['attack','ability','defend','potion','journal','hint-guide'][Number(key)-1]);
  }else if(screen==='feedback'&&e.key==='Enter'){e.preventDefault();feedbackContinue();}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
window.addEventListener('beforeunload',savePosition);
function frame(time) {
  const dt = Math.min((time-lastTime)/1000||0,0.05);
  lastTime=time;
  const moving=screen==='explore'&&!modal&&!locked;
  world.update(dt,keys,moving);
  const battleView = ['battle','challenge','feedback','resolving'].includes(screen) && !outpost && questionContext!=='training';
  world.draw(time,{battle:battleView?(stagedBattle||game.run?.battle):null,run:outpost?{armorRank:game.meta.upgrades.armor,swordRank:game.meta.upgrades.sword}:(stagedRun||game.run),mode:screen,animation,reducedMotion:game.meta.settings.reducedMotion});
  if(moving) {
    const entity=world.nearby();
    $('dock').innerHTML=`<span><kbd>W A S D</kbd> MOVE</span><strong>${entity?`<kbd>E</kbd> ${esc(entity.name||'Interact')}`:'Follow the illuminated paths'}</strong><span><kbd>TAB</kbd> MAP</span>`;
    if(keys.size&&time-lastStep>350){sound('move');lastStep=time;}
  }
  if(toastUntil&&time>toastUntil){$('toast').classList.remove('visible');toastUntil=0;}
  requestAnimationFrame(frame);
}
window.BitboundUI={game,world,get screen(){return screen;},get question(){return question;},get room(){return room;},get locked(){return locked;},get animation(){return snapshot(animation);},get presentationBattle(){return snapshot(stagedBattle);},get presentationRun(){return snapshot(stagedRun);},newRun,enterRoom,interact,openBattleQuestion,openPuzzle,renderRunState,continueRun,showOutpost};applySettings();menu();requestAnimationFrame(frame);
})();
