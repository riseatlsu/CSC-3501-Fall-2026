/* =========================================================
   kitchen.js
   "Open kitchen": works out the route each order takes
   through the CPU (fetch → decode → its own path), checks
   it against the player's parts and belts, animates it,
   and reports success, where it got stuck, or "too slow".
   Also: level results, the finale, and the modal dialogs.
   ========================================================= */
'use strict';

/* ---------- Running the kitchen ---------- */
/* Build the route an order takes, updating a tiny CPU state as it goes. */
/* A LOAD's memory trip, starting from `from` (the Control Unit for a plain LOAD, the ALU for an offset LOAD).
   With a cache wired up, it checks the cache first and only goes to memory on a miss. */
function loadSteps(from, addr, rd, cpu, viaCache) {
  const v = cpu.mem[addr] ?? 0;
  let steps;
  if (viaCache) {
    steps = cpu.cache.has(addr)
      ? [{ to: 'CACHE', label: `[${addr}]? HIT ⚡`, cost: 1 }, { to: 'REG', label: `R${rd} = ${v}`, cost: 1 }]
      : [{ to: 'CACHE', label: `[${addr}]? miss`, cost: 1 }, { to: 'MEM', label: `🐢 [${addr}] = ${v}`, cost: MEM_TRIP },
         { to: 'CACHE', label: `copy of [${addr}]`, cost: 1 }, { to: 'REG', label: `R${rd} = ${v}`, cost: 1 }];
    cpu.cache.add(addr);
  } else {
    steps = [{ to: 'MEM', label: `🐢 [${addr}] = ${v}`, cost: MEM_TRIP }, { to: 'REG', label: `R${rd} = ${v}`, cost: 1 }];
  }
  cpu.regs[rd] = v;
  return steps;
}

/* cache: which parts have a belt to the Cache, e.g. { CU: true, ALU: false }. (true/false means both.) */
function routeFor(o, cpu, cache) {
  const via = typeof cache === 'object' ? cache : { CU: !!cache, ALU: !!cache };
  const steps = [
    { to: 'MEM', label: `🎫 ticket #${cpu.pc}`, cost: 1 },
    { to: 'IR', label: `🎫 ${o.op === 'FETCH' ? 'ticket' : o.op === 'LOADO' ? 'LOAD' : o.op}`, cost: 1 },
    { to: 'CU', label: '📖 decode', cost: 1 },
  ];
  cpu.pc += 1;
  switch (o.op) {
    case 'ADD': {
      const a = cpu.regs[o.rs], b = cpu.regs[o.rt];
      steps.push({ to: 'REG', label: `R${o.rs}=${a}, R${o.rt}=${b}`, cost: 1 },
        { to: 'ALU', label: `${a} + ${b} = ${a + b}`, cost: 1 },
        { to: 'REG', label: `R${o.rd} = ${a + b}`, cost: 1 });
      cpu.regs[o.rd] = a + b; break;
    }
    case 'LOAD':
      steps.push(...loadSteps('CU', o.addr, o.rd, cpu, via.CU)); break;
    case 'LOADO': {
      const b = cpu.regs[o.base], addr = b + o.off;
      steps.push({ to: 'REG', label: `R${o.base} = ${b}`, cost: 1 }, { to: 'ALU', label: `${b} + ${o.off} = address ${addr}`, cost: 1 },
        ...loadSteps('ALU', addr, o.rd, cpu, via.ALU));
      break;
    }
    case 'BEQ': {
      const a = cpu.regs[o.rs], b = cpu.regs[o.rt], eq = a === b;
      steps.push({ to: 'REG', label: `R${o.rs}=${a}, R${o.rt}=${b}`, cost: 1 },
        { to: 'ALU', label: `${a} = ${b}? ${eq ? 'YES' : 'no'}`, cost: 1 },
        { to: 'PC', label: eq ? `jump: next = #${o.t}` : `no jump: next = #${cpu.pc}`, cost: 1 });
      if (eq) cpu.pc = o.t;
      break;
    }
    case 'STORE': {
      const v = cpu.regs[o.rs];
      steps.push({ to: 'REG', label: `R${o.rs} = ${v}`, cost: 1 }, { to: 'MEM', label: `🐢 [${o.addr}] = ${v}`, cost: MEM_TRIP });
      cpu.mem[o.addr] = v; break;
    }
    case 'JUMP':
      steps.push({ to: 'PC', label: `next = #${o.t}`, cost: 1 });
      cpu.pc = o.t; break;
  }
  return steps;
}

function popAt(type, text, bad) {
  const c = center(type), el = document.createElement('div');
  el.className = 'pop' + (bad ? ' bad' : '');
  el.style.left = c.x + 'px'; el.style.top = (c.y - 34) + 'px';
  el.textContent = text;
  $('tokens').appendChild(el);
  setTimeout(() => el.remove(), bad ? 3000 : 1500);
}
function visit(type, cls) { const el = $('tile' + where(type)); el.classList.remove('visit', 'fail'); void el.offsetWidth; el.classList.add(cls || 'visit'); }

const T = (ms) => (reduceMotion ? Math.min(ms, 150) : fast ? Math.round(ms * 0.3) : ms);

/* ---------- Step mode: one order at a time ----------
   ⏭ Step starts a run that pauses after each order with a recap of its path.
   While paused: ⏭ Step = next order, ▶ Run the rest = finish without pausing, ⏹ Stop = cancel.
   A stepped run counts as ONE try, exactly like pressing ▶ Open kitchen. */
function resumeRun(how) { const go = G && G.waitStep; if (!go) return false; G.waitStep = null; go(how); return true; }
function stepKitchen() { if (!G) return; if (resumeRun('step')) return; if (!G.running) runKitchen(true); }
function openKitchen() { if (!G) return; if (resumeRun('run')) return; runKitchen(); }
function stopKitchen() { resumeRun('stop'); }
function renderRunButtons() {
  if (!G) return;
  const busy = G.running && !G.paused;
  $('btnRun').disabled = busy;
  $('btnStep').disabled = busy;
  $('btnRun').textContent = G.paused ? '▶ Run the rest' : '▶ Open kitchen';
  $('btnStep').textContent = G.paused ? '⏭ Next order' : '⏭ Step';
  $('btnStop').classList.toggle('hidden', !G.paused);
  $('btnReset').classList.toggle('hidden', !!G.paused);
}

async function runKitchen(step) {
  if (G.running) return;
  step = step === true;   // the ▶ button passes a click event, which must not count as Step
  G.selPart = null; G.selStation = null; G.lastFail = null;
  if (!has('PC')) {
    setMsg(`🏗️ Build your kitchen first! Every order starts at the ${P('PC')}.`, 'bad');
    render(); return;
  }
  G.running = true; G.stepMode = step; G.paused = false; G.attempts += 1; G.time = 0; G.paths = [];
  sound('start');
  render();
  renderRunButtons();
  setMsg(step ? '⏭ Step mode: watch one order at a time.' : '🍳 Kitchen open! Watch the orders travel along your belts.');
  const cpu = newCpu();
  const useCache = { CU: has('CACHE') && G.belts.has(beltKey('CU', 'CACHE')), ALU: has('CACHE') && G.belts.has(beltKey('ALU', 'CACHE')) };
  const state = G.lv.orders.map(() => '');
  const run = G;
  let failed = null, stopped = false;
  const n = G.lv.orders.length;
  const used = new Set(['PC']), usedBelts = new Set();
  buildChanged();

  for (let i = 0; i < G.lv.orders.length && !failed; i++) {
    state[i] = 'now'; renderOrders(state);
    const o = G.lv.orders[i], steps = routeFor(o, cpu, useCache), t0 = G.time;
    G.paths.push({ o, stops: steps.map(x => x.to) });
    const tok = document.createElement('div');
    tok.className = 'token'; tok.textContent = '🎫 ' + fmt(o);
    let at = 'PC', c = center('PC');
    tok.style.left = c.x + 'px'; tok.style.top = c.y + 'px'; tok.style.transitionDuration = '0ms';
    $('tokens').appendChild(tok);
    visit('PC'); popAt('PC', `next = #${cpu.pc - 1}`);
    await sleep(T(600));
    for (const [si, s] of steps.entries()) {
      const fetching = si < 3;   // the first 3 hops are fetch & decode, the same for every order
      if (G !== run) return;
      if (!has(s.to) || !G.belts.has(beltKey(at, s.to))) {
        failed = { msg: fetching
          ? `Stuck at ${P(at)} while <b>fetching</b> the ticket. Every order is fetched and decoded the same way. Where does a ticket go next?`
          : `Stuck at ${P(at)}! <b>${fmt(o)}</b> can't reach its next stop. Where does ${aOrder(o)} need to go after this?`, at };
        G.lastFail = { at, to: s.to, missing: !has(s.to), op: o.op, fetching };
        break;
      }
      const d = center(s.to), dur = T(s.cost >= MEM_TRIP ? 1300 : 480);
      tok.style.transitionDuration = dur + 'ms';
      tok.style.left = d.x + 'px'; tok.style.top = d.y + 'px';
      await sleep(dur);
      if (G !== run) return;
      usedBelts.add(beltKey(at, s.to)); used.add(s.to);
      at = s.to; G.time += s.cost; $('time').textContent = G.time;
      visit(at); popAt(at, s.label + (s.cost >= MEM_TRIP ? ` · +${s.cost} cycles` : '')); sound(s.cost >= MEM_TRIP ? 'slow' : 'step');
      await sleep(T(380));
    }
    tok.remove();
    state[i] = failed ? 'failed' : 'done'; renderOrders(state);
    if (!failed) sound('serve');
    // Step mode: pause after each order (except the last) and recap the path it just took.
    if (!failed && G.stepMode && i < n - 1) {
      const route = [P('CU'), ...steps.slice(3).map(x => P(x.to))].join(' → ');
      setMsg(`✅ Order ${i + 1} of ${n}: <b>${fmt(o)}</b> went ${route} (${G.time - t0} cycles). Press <b>⏭ Next order</b>, or <b>▶ Run the rest</b> to finish.`, 'good');
      // Light up this order's own path (after decode) on the floor, and mark the next order "up next".
      G.hiBelts = new Set(); steps.slice(3).reduce((a, x) => { G.hiBelts.add(beltKey(a, x.to)); return x.to; }, 'CU');
      drawBelts(); state[i + 1] = 'next'; renderOrders(state);
      G.paused = true; renderRunButtons();
      const how = await new Promise(res => { G.waitStep = res; });
      if (G !== run) return;
      G.paused = false; G.hiBelts = null; drawBelts(); state[i + 1] = ''; renderOrders(state); renderRunButtons();
      if (how === 'stop') { stopped = true; break; }
      if (how === 'run') G.stepMode = false;
      setMsg(G.stepMode ? `⏭ Order ${i + 2} of ${n}…` : '🍳 Running the rest of the orders…');
    }
  }
  if (G !== run) return;
  if (stopped) {
    $('tokens').innerHTML = ''; renderOrders(G.lv.orders.map(() => ''));
    G.running = false; G.paused = false; G.time = 0; $('time').textContent = 0;
    setMsg('⏹ Stopped. Change your kitchen, then press ⏭ Step or ▶ Open kitchen.');
    render(); renderRunButtons(); return;
  }
  if (G !== run) return;
  if (!failed) {
    G.idle = new Set(G.tiles.filter(t => t && !used.has(t)));
    G.idleBelts = new Set([...G.belts].filter(k => !usedBelts.has(k)));
    render();
  }
  if (failed) {
    if (failed.at) { visit(failed.at, 'fail'); popAt(failed.at, '❌ stuck here!', true); }
    sound('fail');
    setMsg('🔥 ' + failed.msg + (G.lastFail ? ' <i>Stuck? Press 💡 Hint.</i>' : ''), 'bad');
    if (G.mode === 'endless') endlessLoseLife();
  } else if (G.lv.limit && G.time > G.lv.limit) {
    $('time').parentElement.classList.add('over');
    sound('fail');
    setMsg(`🐢 All orders served, but it took ${G.time} cycles. The goal is ${G.lv.limit} cycles or less. Trips to memory are slow (10 cycles each)!${G.idle.size ? ' 💤 Some parts were never used, too.' : ''}`, 'bad');
    if (G.mode === 'endless') endlessLoseLife();
  } else {
    setMsg('🍽️ All orders served!' + (G.idle.size ? ' 💤 Some parts were never used.' : ''), 'good');
    await sleep(T(400));
    if (G !== run) return;
    sound('win');
    if (G.mode === 'endless') endlessCleared(); else levelDone();
  }
  if (G !== run) return;
  G.running = false; G.paused = false;
  renderRunButtons();
  $('btnUndo').disabled = !G.history.length;
  setTimeout(() => { if (G === run && !G.running) { $('time').parentElement.classList.remove('over'); } }, 3000);
}

function levelDone() {
  const lv = G.lv, cost = spent();
  const stars = 1 + (cost <= lv.par ? 1 : 0) + (G.attempts === 1 ? 1 : 0);
  const prev = progress[G.i];
  if (!prev || stars > prev.stars) { progress[G.i] = { stars }; save('cpuKitchenBuild', progress); }
  const newRecipes = prev ? [] : RECIPES.filter(r => r.level === G.i).map(r => r.name);
  const hasNext = G.i < LEVELS.length - 1;
  openModal(`<div class="kicker">Orders served! 🍽️</div><h3>${lv.title}</h3>
    <div class="result-stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    <div class="result-list">
      <div>⭐ Every order served${lv.limit ? ` in ${G.time} cycles` : ''}</div>
      <div>${cost <= lv.par ? '⭐' : '☆'} Spent 💰${cost}${cost > lv.budget ? ` (over the 💰${lv.budget} budget)` : ''}${cost <= lv.par ? '' : `: the chef's kitchen costs only 💰${lv.par}`}</div>
      ${G.idle.size || G.idleBelts.size ? `<div>💤 Never used: ${[...G.idle].map(t => P(t)).join(', ')}${G.idle.size && G.idleBelts.size ? ' and ' : ''}${G.idleBelts.size ? `${G.idleBelts.size} belt${G.idleBelts.size > 1 ? 's' : ''}` : ''}</div>` : ''}
      <div>${G.attempts === 1 ? '⭐' : '☆'} ${G.attempts === 1 ? 'Worked on the first try' : `Took ${G.attempts} tries`}</div>
    </div>
    <div class="learn">${lv.learn}<div class="path">${lv.path}</div></div>
    ${newRecipes.length ? `<div class="new-recipe">📖 New in your Recipe Book: <b>${newRecipes.join(' & ')}</b></div>` : ''}
    <div class="card-actions"><button class="btn secondary" id="dStay">Stay here</button>
    ${hasNext ? '<button class="btn go" id="dNext">Next level →</button>' : '<button class="btn go" id="dDone">🏆 Finish</button>'}</div>`);
  $('dStay').onclick = closeModal;
  if (hasNext) $('dNext').onclick = () => { closeModal(); startLevel(G.i + 1); };
  else $('dDone').onclick = () => { closeModal(); showFinale(); };
}

function showFinale() {
  const total = LEVELS.reduce((s, _, i) => s + ((progress[i] && progress[i].stars) || 0), 0);
  openModal(`<div class="kicker">Master builder</div><h3>🏆 You built a CPU!</h3>
    <p>You earned <b>${total} / ${LEVELS.length * 3}</b> stars.</p>
    <div class="learn"><b>Your kitchen is a real CPU datapath:</b>
      <div class="path">🔢 PC → 🥫 Memory → 📌 IR → 👨‍🍳 Control Unit</div>
      <div class="path">🥣 Registers ⇄ 🔥 ALU · 🥫 Memory ⇄ 🧊 Cache ⇄ 🥣 Registers</div>
      <div class="path">🔥 ALU → 🔢 PC (branches) · 🔥 ALU → 🥫 Memory (address math)</div></div>
    <div class="card-actions"><button class="btn go" id="fMenu">Back to menu</button></div>`);
  $('fMenu').onclick = () => { closeModal(); goMenu(); };
}

/* ---------- Modals ---------- */
function openModal(html) { $('modalCard').classList.remove('wide'); $('modalCard').innerHTML = html; $('modal').classList.remove('hidden'); const b = $('modalCard').querySelector('.btn.go, .btn'); if (b) b.focus({ preventScroll: true }); $('modalCard').scrollTop = 0; }
function closeModal() { $('modal').classList.add('hidden'); $('modalCard').classList.remove('wide'); }
function showHow() {
  save('cpuKitchenHowSeen', true);
  openModal(`<div class="kicker">How to play</div><h3>Build a CPU kitchen</h3>
    <div class="how"><div><b>🛒</b>Drag a part onto the floor<br><small>(or tap it, then a tile)</small></div><div><b>✋</b>Drag a placed part to move it</div><div><b>🟫</b>Tap two parts to add a belt</div><div><b>▶️</b>Open the kitchen!</div></div>
    <p>Orders travel along your belts. If a part or belt is missing, the order gets stuck, and you'll see exactly where.</p>
    <p>Want to watch closely? <b>⏭ Step</b> sends one order at a time and explains the path it took.</p>
    <div class="card-actions"><button class="btn go" id="hGo">Let's build!</button></div>`);
  $('hGo').onclick = closeModal;
}

/* ---------- "New today" card: the level's new idea, shown before the puzzle ---------- */
function showIntro(i) {
  const it = LEVELS[i].intro; if (!it) return;
  const seen = load('cpuKitchenIntroSeen', []);
  if (!seen.includes(i)) { seen.push(i); save('cpuKitchenIntroSeen', seen); }
  openModal(`<div class="kicker">Level ${i + 1} · ${LEVELS[i].title}</div><h3>${it.title}</h3>
    <div class="intro-text">${it.text}</div>
    <div class="intro-goal"><span class="goal-tag">GOAL</span> ${LEVELS[i].goal}</div>
    <p class="intro-reopen">You can reopen this card from the <b>🆕 ${it.tag} · What's new?</b> button next to the goal.</p>
    <div class="card-actions"><button class="btn go" id="iGo">Let's build! →</button></div>`);
  $('iGo').onclick = closeModal;
}

/* ---------- Endless rules: how the hearts work ---------- */
function showEndlessRules(then) {
  save('cpuKitchenEndlessSeen', true);
  openModal(`<div class="kicker">🍽️ Endless Service</div><h3>Random menus that get harder</h3>
    <p>Every round brings a new menu and a fresh, empty floor. Build a kitchen that serves it, then press ▶ Open kitchen.</p>
    <div class="rules">
      <div class="rule"><span>❤️❤️❤️</span><div>You start with <b>3 lives</b>.</div></div>
      <div class="rule"><span>💔</span><div>You <b>lose a life</b> when an order gets <b>stuck</b>, when a rush round goes over its <b>cycle limit</b>, or when you serve a round <b>over budget</b>.</div></div>
      <div class="rule"><span>✨</span><div>Serve a round on the <b>first try</b> at the <b>chef's price</b> (the cheapest kitchen) to <b>win a life back</b>, up to 3.</div></div>
      <div class="rule"><span>🖤</span><div>At 0 lives the kitchen closes. Your best score is how many rounds you served.</div></div>
    </div>
    <div class="card-actions"><button class="btn go" id="eGo">${then ? 'Start Round 1 →' : 'Got it'}</button></div>`);
  $('eGo').onclick = () => { closeModal(); if (then) then(); };
}

/* ---------- Story intro (shown once, before Level 1) ---------- */
function showStory(then) {
  save('cpuKitchenStorySeen', true);
  openModal(`<div class="kicker">Welcome, new kitchen manager</div><h3>🍳 The CPU Kitchen needs you!</h3>
    <div class="story-art" aria-hidden="true">🔢 🥫 📌 👨‍🍳 🥣 🔥</div>
    <p>The restaurant opens tonight, but the kitchen is <b>empty</b>, and orders are already coming in.</p>
    <p>Every <b>order</b> is a CPU instruction. Every <b>station</b> is a part of a CPU. Build the kitchen, connect the stations with belts, and get dinner service running!</p>
    <div class="card-actions"><button class="btn go" id="sGo">Let's build! →</button></div>`);
  $('sGo').onclick = () => { closeModal(); if (then) then(); };
}

/* ---------- Recipe Book: every instruction's path, unlocked by beating levels ---------- */
function recipeUnlocked(r) { return !!progress[r.level]; }
function recipePath(r) {
  const chips = r.path.map(t => `<span class="rchip">${PARTS[t].emoji} ${t === 'MEM' ? 'Memory' : t === 'CU' ? 'Control Unit' : t === 'REG' ? 'Registers' : t === 'CACHE' ? 'Cache' : t}</span>`);
  if (r.miss) chips.splice(2, 0, `<span class="rchip miss">miss? 🥫 Memory</span>`);
  return chips.join('<span class="rarrow">→</span>');
}
function showRecipes() {
  const got = RECIPES.filter(recipeUnlocked).length;
  openModal(`<div class="kicker">Recipe Book · ${got} / ${RECIPES.length} unlocked</div><h3>📖 Every instruction's path</h3>
    <p class="rb-intro">Each instruction type takes its own path through the CPU. Beat levels to unlock more.</p>
    <div class="recipes">${RECIPES.map(r => recipeUnlocked(r)
      ? `<div class="recipe"><div class="rname">${r.name} <code>${r.ex}</code></div><div class="rpath">${recipePath(r)}</div><div class="rwhy">${r.why}</div></div>`
      : `<div class="recipe locked"><div class="rname">🔒 ${r.name}</div><div class="rwhy">Beat Level ${r.level + 1} (${LEVELS[r.level].title}) to unlock.</div></div>`).join('')}</div>
    <div class="card-actions"><button class="btn go" id="rClose">Close</button></div>`);
  $('modalCard').classList.add('wide');
  $('rClose').onclick = closeModal;
}
