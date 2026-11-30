/* =========================================================
   endless.js · 🍽️ ENDLESS SERVICE
   Random menus that get harder each round. The floor clears
   every round, so each menu is a fresh "what does THIS need?"
   puzzle. Budgets are computed from the cheapest kitchen.
   ========================================================= */
'use strict';

const ALL_PARTS = ['PC', 'MEM', 'IR', 'CU', 'REG', 'ALU', 'CACHE'];
let E = null;   // endless run: { round, lives }
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rReg = () => 1 + Math.floor(Math.random() * 3);

/* Cheapest kitchen for a menu: follow every order's route and collect the parts, belts and time it needs. */
function planFor(orders, useCache) {
  const parts = new Set(['PC']), belts = new Set(), cpu = newCpu();
  let time = 0;
  orders.forEach(o => {
    let at = 'PC';
    routeFor(o, cpu, useCache).forEach(s => { parts.add(s.to); belts.add(beltKey(at, s.to)); time += s.cost; at = s.to; });
  });
  const cost = [...parts].reduce((n, t) => n + PARTS[t].price, 0) + belts.size * BELT_PRICE;
  return { parts, belts, time, cost };
}

function makeOrder(op) {
  switch (op) {
    case 'ADD': return O.add(rReg(), rReg(), rReg());
    case 'LOAD': return O.load(rReg(), pick([10, 12]));
    case 'STORE': return O.store(rReg(), 11);
    case 'BEQ': return O.beq(rReg(), rReg(), 0);
    case 'LOADO': return O.loadOff(rReg(), pick([8, 10]), rReg());
    default: return O.jump(0);
  }
}

function makeRound(r) {
  let orders, cacheRound = false;
  if (r >= 4 && (r % 3 === 1 || Math.random() < 0.3)) {
    // Repeated LOADs of one address: the cache is the way to beat the clock.
    cacheRound = true;
    const addr = pick([10, 12]), n = r >= 7 ? 3 : 2;
    orders = Array.from({ length: n }, () => O.load(rReg(), addr));
    if (r >= 6) orders.splice(1, 0, makeOrder(pick(['ADD', 'STORE'])));
  } else {
    const types = r === 1 ? ['ADD'] : r === 2 ? ['ADD', 'LOAD'] : r === 3 ? ['ADD', 'LOAD', 'STORE'] : r <= 6 ? ['ADD', 'LOAD', 'STORE', 'JUMP']
      : ['ADD', 'LOAD', 'STORE', 'JUMP', 'BEQ', 'LOADO'];   // branches and address math join from round 7
    const n = r === 1 ? 1 : r <= 3 ? 2 + (r === 3 && Math.random() < 0.5 ? 1 : 0) : Math.min(5, 3 + (r >= 8 ? 1 : 0) + (r >= 11 ? 1 : 0));
    let ops;
    do { ops = Array.from({ length: n }, () => pick(types)); } while (n > 1 && new Set(ops).size < 2);
    const jumps = ops.filter(o => o === 'JUMP').length;
    ops = ops.filter(o => o !== 'JUMP');
    if (jumps) {                            // at most one JUMP, always last; extra JUMPs become other orders
      for (let k = 1; k < jumps; k++) ops.push(pick(['ADD', 'LOAD', 'STORE']));
      ops.push('JUMP');
    }
    orders = ops.map(makeOrder);
  }
  const plain = planFor(orders, false);
  const hasLoad = orders.some(o => o.op === 'LOAD' || o.op === 'LOADO');
  const cached = hasLoad ? planFor(orders, true) : null;
  let par = plain.cost, limit = null;
  if (cacheRound && cached && cached.time < plain.time) { limit = cached.time + 2; par = cached.cost; }
  else if (r >= 6 && Math.random() < 0.5) limit = plain.time + 2;
  const slack = r <= 3 ? 3 : r <= 6 ? 2 : r <= 9 ? 1 : 0;
  return {
    title: `Round ${r}`, orders, par, budget: par + slack, limit, parts: ALL_PARTS,
    goal: `Round ${r}: serve this menu${limit ? ` in <b>${limit} cycles or less</b>` : ''} within budget.`,
    hint: cacheRound ? 'Several orders LOAD the same address. A 🧊 Cache could make the repeats fast.' :
      'Every order starts 🔢 PC → 🥫 Memory → 📌 IR → 👨‍🍳 Control Unit. Then trace each order: does it need the ALU? Memory? Both?',
  };
}

function hearts() { return '❤️'.repeat(Math.max(E.lives, 0)) + '🖤'.repeat(3 - Math.max(E.lives, 0)); }
function renderLives() { $('livesStat').textContent = hearts(); $('livesStat').title = `${Math.max(E.lives, 0)} of 3 lives. Click for the rules.`; }

function startEndless() {
  E = { round: 1, lives: 3 }; playRound();
  if (!load('cpuKitchenEndlessSeen', false)) showEndlessRules();
}
function playRound() {
  setupBoard(makeRound(E.round), `🍽️ Endless · Round ${E.round}`, -1, 'endless');
  renderLives();
  setMsg(E.round === 1 ? 'New menu! Build a kitchen that serves every order, then press ▶ Open kitchen.' : 'Fresh floor, new menu. What does THIS menu need?');
}

function endlessLoseLife() {
  E.lives -= 1; renderLives(); bumpLives();
  if (E.lives <= 0) { setTimeout(() => gameOver(E.round - 1), 900); return; }
  $('msg').innerHTML += ` <b>❤️ −1.</b> Fix your kitchen and try again.`;
}
function bumpLives() { const el = $('livesStat'); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }

function endlessCleared() {
  const cost = spent(), lv = G.lv;
  let lifeNote = '';
  if (cost > lv.budget) { E.lives -= 1; lifeNote = `<div>💸 Over budget (💰${cost} / ${lv.budget}): ❤️ −1</div>`; bumpLives(); }
  else if (G.attempts === 1 && cost <= lv.par && E.lives < 3) { E.lives += 1; lifeNote = `<div>✨ Perfect round (first try, chef's price): ❤️ +1</div>`; }
  renderLives();
  const cleared = E.round;
  if (cleared > load('cpuKitchenEndlessBest', 0)) save('cpuKitchenEndlessBest', cleared);
  G.running = false;
  if (E.lives <= 0) { gameOver(cleared); return; }
  const SHORT = { PC: 'PC', MEM: 'Memory', IR: 'IR', CU: 'Control Unit', REG: 'Registers', ALU: 'ALU', CACHE: 'Cache' };
  const name = (t) => `${PARTS[t].emoji} ${SHORT[t]}`;
  const seen = new Set();
  const pathRows = G.paths.filter(({ o }) => { const k = o.op; if (seen.has(k)) return false; seen.add(k); return true; })
    .map(({ o, stops }) => `<div class="path-row"><b>${o.op === 'LOADO' ? `LOAD ${o.off}(R${o.base})` : o.op}</b> ${['CU', ...stops.slice(3)].map(name).join(' → ')}</div>`).join('');
  openModal(`<div class="kicker">Round ${cleared} served! 🍽️</div><h3>On to round ${cleared + 1}</h3>
    <div class="result-list">
      <div>💰 Spent ${cost} (budget ${lv.budget}, chef's price ${lv.par})</div>
      ${lv.limit ? `<div>⏱ ${G.time} / ${lv.limit} cycles</div>` : ''}
      ${G.idle.size ? `<div>💤 Never used: ${[...G.idle].map(t => P(t)).join(', ')}</div>` : ''}
      ${lifeNote}
      <div>${hearts()}</div>
    </div>
    <div class="learn"><b>Every order:</b> ${['PC', 'MEM', 'IR', 'CU'].map(name).join(' → ')}<br><b>Then:</b>${pathRows}</div>
    <div class="card-actions"><button class="btn secondary" id="eMenu">Menu</button><button class="btn go" id="eNext">Next round →</button></div>`);
  $('eMenu').onclick = () => { closeModal(); G = null; goMenu(); };
  $('eNext').onclick = () => { closeModal(); E.round += 1; playRound(); };
}

function gameOver(served) {
  if (!G) return;
  const prevBest = load('cpuKitchenEndlessBest', 0), best = Math.max(prevBest, served);
  save('cpuKitchenEndlessBest', best);
  sound('fail');
  openModal(`<div class="kicker">Kitchen closed 🧹</div><h3>Out of lives!</h3>
    <p style="text-align:center;font-size:20px">You served <b>${served}</b> round${served === 1 ? '' : 's'}${served > 0 && served >= best && served > prevBest ? ' 🏆 New best!' : ''}</p>
    <p style="text-align:center">Best ever: <b>${best}</b> round${best === 1 ? '' : 's'}</p>
    <div class="learn">Tip: every order starts with fetch & decode. Then ADD needs the ALU, LOAD and STORE need memory, JUMP needs a belt back to the Program Counter, and repeated LOADs love a cache.</div>
    <div class="card-actions"><button class="btn secondary" id="goMenu">Menu</button><button class="btn go" id="goAgain">↻ Play again</button></div>`);
  $('goMenu').onclick = () => { closeModal(); G = null; goMenu(); };
  $('goAgain').onclick = () => { closeModal(); startEndless(); };
}
