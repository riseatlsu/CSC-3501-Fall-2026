/* =========================================================
   main.js
   The start menu, button wiring, and the test hook.
   Loaded last, after all the other game files.
   ========================================================= */
'use strict';

/* ---------- Menu ---------- */
function goMenu() { showScreen('menu'); renderMenu(); }
function renderMenu() {
  progress = load('cpuKitchenBuild', progress);
  $('levelList').innerHTML = LEVELS.map((lv, i) => {
    const p = progress[i], st = p ? '⭐'.repeat(p.stars) + '☆'.repeat(3 - p.stars) : '☆☆☆';
    return `<button class="level-card" data-i="${i}"><div class="num">Level ${i + 1}</div><div class="t">${lv.title}</div><div class="d">${lv.short}</div><div class="stars">${st}</div></button>`;
  }).join('');
  $('levelList').querySelectorAll('.level-card').forEach(b => b.onclick = () => startLevel(Number(b.dataset.i)));
  // ▶ Play: the first level not beaten yet, or Endless once every level is done.
  const next = LEVELS.findIndex((_, i) => !progress[i]);
  $('btnPlay').textContent = next === 0 ? '▶ Play' : next > 0 ? `▶ Continue: Level ${next + 1}` : '▶ Play Endless';
  $('btnPlay').onclick = () => (next >= 0 ? startLevel(next) : startEndless());
  $('btnRecipes').textContent = `📖 Recipe Book ${RECIPES.filter(recipeUnlocked).length}/${RECIPES.length}`;
  const best = load('cpuKitchenEndlessBest', 0);
  $('endlessCard').innerHTML = `<div class="num">Endless</div><div class="t">🍽️ Endless Service</div><div class="d">Random menus that keep getting harder. A fresh floor every round, 3 lives.</div><div class="stars">${best ? `🏆 Best: ${best} round${best === 1 ? '' : 's'}` : (LEVELS.every((_, i) => progress[i]) ? '✅ Levels done. Ready for service!' : 'Tip: play the levels first.')}</div>`;
}

$('btnRun').onclick = openKitchen;
$('btnStep').onclick = stepKitchen;
$('btnStop').onclick = stopKitchen;
$('btnHint').onclick = () => {
  if (!G) return;
  const f = G.lastFail;
  if (f) {
    setMsg(`💡 From ${P(f.at)}, ${f.fetching ? 'every ticket (while being fetched and decoded)' : aOrder({ op: f.op })} goes next to <b>${P(f.to)}</b>. ` +
      (f.missing ? `Your kitchen doesn't have one yet.` : `Add a belt between them (red line).`));
    if (!f.missing) drawBelts([f.at, f.to]);
  } else setMsg('💡 ' + G.lv.hint);
};
$('btnFast').onclick = () => { fast = !fast; save('cpuKitchenFast', fast); renderToggles(); };
$('btnSound').onclick = () => { soundOn = !soundOn; save('cpuKitchenSound', soundOn); renderToggles(); if (soundOn) sound('step'); };
$('btnHelp').onclick = () => (G && G.mode === 'endless' ? showEndlessRules() : showHow());
$('livesStat').onclick = () => { if (G && !G.running) showEndlessRules(); };
$('btnUndo').onclick = undo;
$('btnReset').onclick = () => { if (!G || G.running) return; if (G.tiles.some(Boolean)) saveForUndo(); G.tiles.fill(null); G.belts.clear(); buildChanged(); G.selPart = G.selStation = null; setMsg('Floor cleared.'); render(); };
$('btnHow').onclick = showHow;
$('btnRecipes').onclick = showRecipes;
$('btnBook').onclick = () => { if (G && G.mode !== 'endless') showRecipes(); };
$('endlessCard').onclick = startEndless;
$('btnMenu').onclick = () => { G = null; $('tokens').innerHTML = ''; closeModal(); goMenu(); };
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && G && !$('game').classList.contains('hidden')) { e.preventDefault(); undo(); }
});
// S = ⏭ Step (only on the game screen, with no window open)
document.addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 's' || e.ctrlKey || e.metaKey || e.altKey || !G) return;
  if ($('game').classList.contains('hidden') || !$('modal').classList.contains('hidden')) return;
  e.preventDefault(); stepKitchen();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (G) { G.selPart = G.selStation = null; if (!$('game').classList.contains('hidden')) render(); } } });
renderMenu();

/* ---------- Test hook (only with ?autotest in the URL) ---------- */
if (location.search.includes('autotest')) {
  window.__kitchen = {
    start: startLevel,
    build(parts, belts) { parts.forEach((t, i) => { G.tiles[i] = t; }); belts.forEach(([a, b]) => G.belts.add(beltKey(a, b))); render(); },
    run: runKitchen,
    step: stepKitchen,
    stop: stopKitchen,
    open: openKitchen,
    endless: startEndless,
    round: (r) => makeRound(r),
    plan: (orders, c) => { const p = planFor(orders, c); return { parts: [...p.parts], belts: [...p.belts].map(k => k.split('-')), time: p.time, cost: p.cost }; },
    lv: () => G.lv,
    E: () => E,
    state: () => ({ spent: spent(), time: G.time, running: G.running, paused: !!G.paused, attempts: G.attempts, msg: $('msg').textContent, modal: !$('modal').classList.contains('hidden') }),
  };
}
