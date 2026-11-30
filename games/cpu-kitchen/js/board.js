/* =========================================================
   board.js
   The kitchen floor: level setup, placing / moving /
   removing parts, belts, undo, drag & drop, and drawing
   everything (parts, belts with connector plugs, orders).
   ========================================================= */
'use strict';

/* ---------- State ---------- */
let G = null;            // current level state
let progress = load('cpuKitchenBuild', {});

const newCpu = () => ({ pc: 0, regs: [0, 0, 5, 2], mem: { 10: 4, 11: 0, 12: 6 }, cache: new Set() });

function startLevel(i) {
  setupBoard(LEVELS[i], `Level ${i + 1} · ${LEVELS[i].title}`, i);
  setMsg(i === 0 ? '👉 Drag a part onto the floor (or tap a part, then a tile).'
    : 'Build your kitchen, then press ▶ Open kitchen.' + (LEVELS[i].orders.length > 1 ? ' <i>Tip: ⏭ Step sends one order at a time.</i>' : ''));
  if (i !== 0) {
    // Levels 2-7: explain the new idea BEFORE the puzzle (first visit only; the 🆕 chip reopens it).
    const seen = load('cpuKitchenIntroSeen', []);
    if (LEVELS[i].intro && !seen.includes(i)) showIntro(i);
    return;
  }
  const how = () => { if (!load('cpuKitchenHowSeen', false)) showHow(); };
  if (!load('cpuKitchenStorySeen', false)) showStory(how); else how();
}

/* Set up an empty kitchen floor for a level (or an Endless round). */
function setupBoard(lv, title, i, mode) {
  G = { i, lv, mode: mode || 'levels', tiles: Array(FLOOR_TILES).fill(null), belts: new Set(), selPart: null, selStation: null, running: false, attempts: 0, time: 0, idle: new Set(), idleBelts: new Set(), history: [] };
  showScreen('game');
  $('livesStat').classList.toggle('hidden', G.mode !== 'endless');
  // The Recipe Book is a reference in the levels only. Endless is for practicing from memory.
  $('btnBook').classList.toggle('hidden', G.mode === 'endless');
  $('lvlName').textContent = title;
  $('goal').innerHTML = lv.goal + (lv.intro && mode !== 'endless' ? ` <button class="new-chip" id="newChip" title="Show this level's new idea again">🆕 ${lv.intro.tag} · What's new?</button>` : '');
  if ($('newChip')) $('newChip').onclick = () => showIntro(i);
  $('budget').textContent = lv.budget;
  $('limit').textContent = lv.limit ? ` / ${lv.limit}` : '';
  // The cycle counter appears with the cycle key: from Level 3 (the first memory trips) and in Endless.
  $('timeStat').classList.toggle('hidden', G.mode !== 'endless' && i < 2);
  // The clock-cycle key appears from Level 3 (the first level with memory trips) and in every Endless round.
  $('costNote').innerHTML = (G.mode === 'endless' || i >= 2) ? `<b>⏱ Clock cycles</b>: how long your orders take
    <div class="cost-row"><span>Each step along a belt</span><b>1</b></div>
    <div class="cost-row"><span>🥫 Reading or writing data in memory (RAM)</span><b>${MEM_TRIP} 🐢</b></div>
    <div class="cost-row"><span>🧊 Cache hit</span><b>1 ⚡</b></div>` : '';
  $('btnRun').disabled = false;
  $('tokens').innerHTML = '';
  renderToggles();
  buildFloor();
  render();
}

function showScreen(name) {
  $('menu').classList.toggle('hidden', name !== 'menu');
  $('game').classList.toggle('hidden', name !== 'game');
  window.scrollTo(0, 0);
}

/* ---------- Build actions ---------- */
function where(type) { return G.tiles.indexOf(type); }
function has(type) { return where(type) >= 0; }
function spent() { return G.tiles.reduce((s, t) => s + (t ? PARTS[t].price : 0), 0) + G.belts.size * BELT_PRICE; }
function left() { return G.lv.budget - spent(); }

function onPart(type) {
  if (G.running || dragJustEnded) return;
  G.selStation = null;
  if (has(type)) { setMsg(`${P(type)} is already on the floor.`); return; }
  G.selPart = G.selPart === type ? null : type;
  setMsg(G.selPart ? `Now tap an empty floor tile for ${P(type)}.` : '');
  render();
}

/* Put a part from the shop on an empty tile (used by both tapping and dragging). */
function placeAt(idx, type) {
  saveForUndo();
  G.tiles[idx] = type;
  sound('place');
  G.selPart = null; G.selStation = null;
  buildChanged();
  if (left() < 0) overBudgetMsg();
  else setMsg(G.belts.size === 0 && G.i === 0 ? '👉 Placed! Now tap two parts on the floor to connect them with a belt.' : `${P(type)} placed.`, 'good');
  render();
}

/* Move a placed part to another tile. Belts belong to the part, so they follow it. Dropping on another part swaps them. */
function moveStation(from, to) {
  if (from === to) return;
  saveForUndo();
  const a = G.tiles[from], b = G.tiles[to];
  G.tiles[to] = a; G.tiles[from] = b || null;
  G.selPart = null; G.selStation = null;
  sound('place');
  setMsg(b ? `Swapped ${P(a)} and ${P(b)}.` : `${P(a)} moved. Its belts came along.`);
  render();
}

function onTile(idx) {
  if (G.running || dragJustEnded) return;
  const t = G.tiles[idx];
  if (!t) {
    if (!G.selPart) { setMsg('Drag a part onto the floor, or tap a part and then a tile.'); return; }
    placeAt(idx, G.selPart);
    return;
  }
  if (G.selPart) { setMsg('That tile is taken. Pick an empty one.'); return; }
  if (!G.selStation) { G.selStation = t; setMsg(`Tap another part to connect it to ${P(t)} with a belt.`); render(); return; }
  if (G.selStation === t) { G.selStation = null; setMsg(''); render(); return; }
  const k = beltKey(G.selStation, t);
  saveForUndo();
  if (G.belts.has(k)) { G.belts.delete(k); setMsg(`Belt removed: ${PARTS[G.selStation].emoji} ↔ ${PARTS[t].emoji}`); }
  else {
    G.belts.add(k); sound('belt');
    if (left() < 0) overBudgetMsg();
    else setMsg(`Belt added: ${PARTS[G.selStation].emoji} ${PARTS[G.selStation].name} ↔ ${PARTS[t].emoji} ${PARTS[t].name}`, 'good');
  }
  buildChanged();
  G.selStation = null;
  render();
}

function removeStation(idx) {
  if (G.running) return;
  const t = G.tiles[idx];
  saveForUndo();
  G.tiles[idx] = null;
  [...G.belts].forEach(k => { if (k.split('-').includes(t)) G.belts.delete(k); });
  if (G.selStation === t) G.selStation = null;
  buildChanged();
  setMsg(`${P(t)} removed. 💰${PARTS[t].price} back.`);
  render();
}

/* Over budget is allowed (you just lose the money star), so a player can always run the kitchen and find out what is unused. */
function overBudgetMsg() {
  setMsg(`💸 Over budget! Does every part on your floor get used by these orders? Open the kitchen to find out. Unused parts get a 💤.`, 'bad');
}
function buildChanged() { G.idle = new Set(); G.idleBelts = new Set(); }


/* ---------- Undo: remember the floor before every change ---------- */
function saveForUndo() {
  G.history.push({ tiles: G.tiles.slice(), belts: [...G.belts] });
  if (G.history.length > 50) G.history.shift();
}
function undo() {
  if (!G || G.running || !G.history.length) return;
  const last = G.history.pop();
  G.tiles = last.tiles; G.belts = new Set(last.belts);
  G.selPart = null; G.selStation = null;
  buildChanged();
  setMsg('↶ Undone.');
  render();
}

/* ---------- Drag & drop (mouse and touch, via pointer events) ---------- */
let drag = null, dragJustEnded = false;
function tileAt(x, y) { const el = document.elementFromPoint(x, y); return el ? el.closest('.tile') : null; }
function onDragStart(e, kind, type, from) {
  if (!G || G.running || e.button > 0) return;
  clearSelection();
  drag = { kind, type, from, x0: e.clientX, y0: e.clientY, started: false, id: e.pointerId };
}
function clearSelection() { const sel = window.getSelection && window.getSelection(); if (sel && sel.rangeCount) sel.removeAllRanges(); }
// While a part is being dragged, the browser must not start selecting text.
document.addEventListener('selectstart', e => { if (drag) e.preventDefault(); });
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.started) {
    if (Math.hypot(dx, dy) < 8) return;
    drag.started = true;
    const p = PARTS[drag.type], g = document.createElement('div');
    g.className = 'drag-ghost'; g.innerHTML = `<span>${p.emoji}</span>${p.name}`;
    document.body.appendChild(g); drag.ghost = g;
    $('floor').classList.add('dragging');
    if (drag.kind === 'station') $('tile' + drag.from).classList.add('lifting');
    G.selPart = null; G.selStation = null;
  }
  e.preventDefault();
  drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
  document.querySelectorAll('.tile.drop').forEach(t => t.classList.remove('drop'));
  const t = tileAt(e.clientX, e.clientY);
  if (t) t.classList.add('drop');
});
function endDrag(e, cancelled) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const d = drag; drag = null;
  if (!d.started) return;            // it was a tap: the normal click handlers take over
  d.ghost.remove();
  $('floor').classList.remove('dragging');
  document.querySelectorAll('.tile.drop, .tile.lifting').forEach(t => t.classList.remove('drop', 'lifting'));
  dragJustEnded = true; setTimeout(() => { dragJustEnded = false; }, 0);
  if (cancelled || !G || G.running) return;
  const t = tileAt(e.clientX, e.clientY);
  if (!t) { if (d.kind === 'part') setMsg('Drop the part on a floor tile.'); render(); return; }
  const idx = Number(t.id.slice(4));
  if (d.kind === 'part') {
    if (G.tiles[idx]) { setMsg('That tile is taken. Drop it on an empty one.'); render(); return; }
    placeAt(idx, d.type);
  } else moveStation(d.from, idx);
}
document.addEventListener('pointerup', e => endDrag(e, false));
document.addEventListener('pointercancel', e => endDrag(e, true));

/* ---------- Rendering ---------- */
function buildFloor() {
  const f = $('floor');
  f.innerHTML = '';
  for (let i = 0; i < FLOOR_TILES; i++) {
    const b = document.createElement('div');
    b.className = 'tile'; b.id = 'tile' + i; b.tabIndex = 0; b.setAttribute('role', 'button');
    b.addEventListener('click', (e) => { if (e.target.closest('.st-x')) return; onTile(i); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTile(i); } });
    f.appendChild(b);
  }
}

function render() {
  const lv = G.lv;
  // palette
  $('palette').innerHTML = lv.parts.map(t => {
    const p = PARTS[t], placed = has(t);
    return `<button class="part${G.selPart === t ? ' sel' : ''}" data-t="${t}"${placed ? ' disabled' : ''} aria-label="${p.name}, costs ${p.price}">
      <span class="pe">${p.emoji}</span><span><span class="pn">${p.name}</span><br><span class="pr">${p.role}</span></span>
      <span class="pp">${placed ? '✓' : '💰' + p.price}</span></button>`;
  }).join('');
  $('palette').querySelectorAll('.part').forEach(b => {
    b.onclick = () => onPart(b.dataset.t);
    b.onpointerdown = (e) => { if (!b.disabled) onDragStart(e, 'part', b.dataset.t); };
  });
  // tiles
  G.tiles.forEach((t, i) => {
    const el = $('tile' + i);
    el.className = 'tile' + (t ? ' has' : '') + (t && G.selStation === t ? ' sel' : '') + (!t && G.selPart ? ' ready' : '');
    if (t) {
      const p = PARTS[t];
      el.innerHTML = `<div class="station"><span class="st-emoji">${p.emoji}</span><span class="st-name">${p.name}</span><span class="st-nick">${p.nick}</span>${G.idle.has(t) ? '<span class="idle-badge">💤 not used</span>' : ''}<button class="st-x" aria-label="Remove ${p.name}" title="Remove">✕</button></div>`;
      el.querySelector('.st-x').onclick = () => removeStation(i);
      el.querySelector('.station').onpointerdown = (e) => { if (!e.target.closest('.st-x')) onDragStart(e, 'station', t, i); };
      el.setAttribute('aria-label', `${p.name} on tile ${i + 1}`);
    } else {
      el.innerHTML = '<span class="plus">+</span>';
      el.setAttribute('aria-label', `Empty tile ${i + 1}`);
    }
  });
  // money / time
  $('floorHint').classList.toggle('gone', G.tiles.some(Boolean));
  $('btnUndo').disabled = G.running || !G.history.length;
  renderRunButtons();
  $('money').textContent = spent();
  $('money').parentElement.classList.toggle('over', spent() > lv.budget);
  $('time').textContent = G.time;
  drawBelts();
  renderOrders();
}

function center(type) {
  const wrap = $('floorWrap').getBoundingClientRect(), r = $('tile' + where(type)).getBoundingClientRect();
  return { x: r.left - wrap.left + r.width / 2, y: r.top - wrap.top + r.height / 2 };
}
/* Where a belt leaves a station card: walk from the card's center toward the other end until we hit its edge. */
function edgePoint(type, toward) {
  const c = center(type), card = $('tile' + where(type)).querySelector('.station').getBoundingClientRect();
  const dx = toward.x - c.x, dy = toward.y - c.y;
  const t = Math.min(dx ? (card.width / 2) / Math.abs(dx) : Infinity, dy ? (card.height / 2) / Math.abs(dy) : Infinity, 1);
  return { x: c.x + dx * t, y: c.y + dy * t };
}
function drawBelts(bad) {
  let lines = '', plugs = '';
  const add = (a, b, cls) => {
    const p = center(a), q = center(b), e1 = edgePoint(a, q), e2 = edgePoint(b, p);
    if (cls === 'bad') lines += `<line class="bad" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`;
    else lines += `<g class="${cls}"><line class="base" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/><line class="top" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/></g>`;
    plugs += `<circle class="${cls === 'bad' ? 'plug bad' : 'plug'}" cx="${e1.x}" cy="${e1.y}" r="7"/><circle class="${cls === 'bad' ? 'plug bad' : 'plug'}" cx="${e2.x}" cy="${e2.y}" r="7"/>`;
  };
  G.belts.forEach(k => { const [a, b] = k.split('-'); if (has(a) && has(b)) add(a, b, G.hiBelts && G.hiBelts.has(k) ? 'hi' : G.idleBelts.has(k) ? 'idle' : ''); });
  if (bad && has(bad[0]) && has(bad[1])) add(bad[0], bad[1], 'bad');
  $('belts').innerHTML = lines;
  $('plugs').innerHTML = plugs;
}
const beltObserver = new ResizeObserver(() => { if (G && !$('game').classList.contains('hidden')) drawBelts(); });
beltObserver.observe($('floorWrap'));

function renderOrders(state) {
  $('orderList').innerHTML = G.lv.orders.map((o, i) => {
    const s = state ? state[i] : '';
    const icon = s === 'done' ? '✅' : s === 'failed' ? '❌' : s === 'now' ? '🍳' : s === 'next' ? '⏭' : '🎫';
    return `<div class="order ${s}"><span class="oi">${icon}</span><code>${fmt(o)}</code><span class="om">${meaning(o)}</span></div>`;
  }).join('');
}

function setMsg(text, kind) { const m = $('msg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.innerHTML = text || ''; }
