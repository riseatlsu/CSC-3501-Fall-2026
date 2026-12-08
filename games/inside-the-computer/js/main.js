/* ==========================================================
   INSIDE THE COMPUTER — run flow, menus, wave transitions,
   upgrade picks, victory/failure screens, settings, guide.
   ========================================================== */
'use strict';

/* ---------- prefs (localStorage; safe if blocked) ---------- */
function loadPrefs() { const d = { motion: true, relaxed: false, hints: true, best: null, tutorialDone: false }; try { return Object.assign(d, JSON.parse(localStorage.getItem('itc2.prefs') || '{}')); } catch (e) { return d; } }
function savePrefs(p) { try { localStorage.setItem('itc2.prefs', JSON.stringify(p)); } catch (e) {} }

/* ---------- screens & modal ---------- */
function showScreen(n) { $$('.screen').forEach(s => s.classList.toggle('active', s.id === 'screen-' + n)); }
function showModal({ title, html, buttons = [], mood = null, bad = false, wide = false, cls = '' }) {
  const c = $('#modal-card');
  c.className = 'modal-card panel ' + (wide ? 'wide ' : '') + cls;
  c.innerHTML = `${mood ? '<div class="m-row"><canvas class="bitsy m-bitsy" width="16" height="16"></canvas><div style="flex:1;min-width:0">' : ''}<h2 class="${bad ? 'bad' : ''}">${title}</h2>${html}${mood ? '</div></div>' : ''}
    <div class="m-btns">${buttons.map((b, i) => `<button class="pbtn ${b.cls || ''}" data-i="${i}">${b.label}</button>`).join('')}</div>`;
  if (mood) Bitsy.mount(c.querySelector('.m-bitsy'), mood).talk(1500);
  c.querySelectorAll('.m-btns .pbtn').forEach(b => b.addEventListener('click', () => { Sound.sfx('click'); buttons[+b.dataset.i].action(); }));
  $('#modal').classList.add('on');
  return c;
}
function hideModal() { $('#modal').classList.remove('on'); }
const modalOpen = () => $('#modal').classList.contains('on');
const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

const CONTROLS = `<ul class="controls">
  <li><b>Drag a job card</b> into a free CPU <b>lane</b> (or click the card, then the lane). Fetching, loading, calculating and writing back happen automatically.</li>
  <li><b style="color:#62f08a">⚡ CACHED</b> data loads in a blink. <b style="color:#5aa8ff">🐢 IN RAM</b> means a slow trip over the memory bus.</li>
  <li>Each card's <b>timer ring</b> shows how long the user will wait. <b>Late</b> jobs cost patience until they're done.</li>
  <li>Finished work waits in <b>RAM</b> (bottom-right). <b>Drag it onto the SSD</b> to save it — the wave ends when everything is saved.</li>
  <li>Keep <b>patience</b> above zero. Too many waiting jobs, late jobs or unsaved work all frustrate the user.</li>
</ul>`;

/* ================= RUN ================= */
const Run = {
  s: null,
  new(seed) {
    this.s = { seed: seed ?? ((Math.random() * 1e9) | 0), wave: 0, ups: baseUpgrades(), patience: CONFIG.patience.start, results: [], taken: [], lastOffer: '', appSaved: { essay: [], pixel: [], export: [] }, workloads: {} };
    Dock.reset();
    this.beginWave(0);
  },
  rng(n) { return mulberry32(this.s.seed * 7919 + n * 104729); },
  workload(i) {
    if (this.s.workloads[i]) return this.s.workloads[i];
    const W = WAVES[i], rng = this.rng(i);
    const bursts = GENERATORS[W.gen](rng, W);
    const at = arrivalTimes(rng, bursts.length, W);
    // essay paragraphs are numbered across both essay waves
    const offset = W.app === 'essay' ? WAVES.slice(0, i).filter(w => w.app === 'essay').reduce((a, w) => a + w.outputs, 0) : 0;
    bursts.forEach((b, k) => { b.at = at[k]; if (!b.out) { b.out = `Paragraph ${offset + k + 1}`; b.region = b.out; } });
    return (this.s.workloads[i] = bursts);
  },
  stubs(names, state) { return names.map(n => ({ name: n, region: n, state, done: state === 'saved' ? 1 : 0, total: 1, jobs: [] })); },
  beginWave(i) {
    const S = this.s; S.wave = i;
    const W = WAVES[i], A = APPS[W.app], bursts = this.workload(i);
    const prior = this.stubs(S.appSaved[W.app], 'saved');
    const next = WAVES[i + 1] && WAVES[i + 1].app === W.app ? this.stubs(this.workload(i + 1).map(b => b.out), 'pending') : [];
    showScreen('game');
    Engine.start(W, bursts, S.ups, { paused: true, patience: S.patience, relaxed: loadPrefs().relaxed, prior, future: next });
    Sound.music('menu');
    const newApp = i === 0 || WAVES[i - 1].app !== W.app;
    const jobs = bursts.reduce((a, b) => a + b.jobs.length, 0), urgent = bursts.reduce((a, b) => a + b.jobs.filter(j => j.urgent).length, 0);
    const just = S.taken[S.taken.length - 1];
    showModal({
      mood: newApp ? 'excited' : 'happy', cls: newApp ? 'newapp' : '',
      title: newApp ? `${A.userIcon} NEW APP: ${A.name.toUpperCase()}` : `WAVE ${W.n}: ${W.name.toUpperCase()}`,
      html: `${newApp ? `<div class="wave-tag">WAVE ${W.n}/${WAVES.length} · ${W.name}</div>` : ''}
        <p>${W.teach}</p>
        <div class="wave-facts"><span>${A.outIcon} Save <b>${W.outputs}</b> ${A.outWord.toLowerCase()}s</span><span>🧾 ${jobs} jobs${urgent ? ` (${urgent} urgent)` : ''}</span><span>🙂 ${A.user}'s patience <b>${Math.round(S.patience)}%</b></span></div>
        ${just ? `<div class="installed">🔧 Installed: <b>${UPGRADES.find(u => u.key === just).icon} ${UPGRADES.find(u => u.key === just).name}</b></div>` : ''}
        ${i === 0 ? CONTROLS : ''}`,
      buttons: [{ label: '▶ START WAVE', cls: 'primary', action: () => { hideModal(); Engine.paused = false; Engine.drawTraces(); Sound.music('game'); Sound.sfx('burst');
        if (just) flashUpgrade(just);
        if (i === 0) Dock.say(`Hi, I'm <b>Bitsy</b>! ${A.user} is writing an essay. Drag jobs into the lanes — I'll help!`, { key: 'hello', once: true, mood: 'excited' }); } }],
    });
  },
  onComplete(sum) {
    const S = this.s, W = WAVES[S.wave];
    S.results[S.wave] = sum;
    S.appSaved[W.app].push(...sum.savedNames);
    S.patience = Math.min(100, sum.patience + CONFIG.patience.betweenWaves);
    Sound.music('off'); Sound.sfx('clear'); FX.confetti();
    if (S.wave === WAVES.length - 1) return this.victory();
    const bn = bottleneck(sum), offer = this.offer(S.wave + 1, bn);
    const c = showModal({
      mood: 'excited', wide: true,
      title: `WAVE ${W.n} CLEAR!`,
      html: `<div class="wave-stats">
          <div><small>JOBS</small><b>${sum.jobs}</b></div><div><small>LATE</small><b class="${sum.late ? 'badnum' : ''}">${sum.late}</b></div>
          <div><small>CACHE HITS</small><b>${Math.round(sum.hitRate * 100)}%</b></div><div><small>PATIENCE</small><b>${Math.round(sum.patience)}%</b></div>
          <div class="bn"><small>BIGGEST BOTTLENECK</small><b>${bn.icon} ${bn.label}</b><em>${bn.detail}</em></div></div>
        <p class="pick-title">Nice work! Pick one hardware upgrade for the next wave:</p>
        <div class="cards">${offer.map(u => cardHTML(u, S.ups[u.key] || 0, u.fixes === bn.key)).join('')}</div>
        <div class="next-up">Next: <b>Wave ${WAVES[S.wave + 1].n} · ${APPS[WAVES[S.wave + 1].app].name}: ${WAVES[S.wave + 1].name}</b> — ${A_short(WAVES[S.wave + 1])}</div>`,
      buttons: [],
    });
    c.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.pick;
      S.ups[k] = (S.ups[k] || 0) + 1; S.taken.push(k);
      Sound.sfx('upgrade'); hideModal();
      this.beginWave(S.wave + 1);
    }));
  },
  offer(nextIdx, bn) {
    const S = this.s, n = WAVES[nextIdx].n, rng = this.rng(500 + nextIdx);
    const elig = UPGRADES.filter(u => (S.ups[u.key] || 0) < u.max && (!u.minWave || n >= u.minWave) && (!u.requires || u.requires(S.ups)));
    let pick = [];
    for (let attempt = 0; attempt < 6; attempt++) {
      const pool = elig.slice(); pick = [];
      while (pick.length < 3 && pool.length) {
        const tot = pool.reduce((a, u) => a + RARITY[u.rarity], 0); let r = rng() * tot;
        const k = pool.findIndex(u => (r -= RARITY[u.rarity]) <= 0);
        pick.push(pool.splice(k < 0 ? 0 : k, 1)[0]);
      }
      const sig = pick.map(u => u.key).sort().join();
      if (sig !== S.lastOffer) { S.lastOffer = sig; break; }
    }
    return pick;
  },
  totals() {
    const R = this.s.results.filter(Boolean), sum = k => R.reduce((a, r) => a + (r[k] || 0), 0);
    const hits = sum('hits'), misses = sum('misses');
    return { time: sum('time'), jobs: sum('jobs'), late: sum('late'), hits, misses, rate: hits / Math.max(1, hits + misses), evictions: sum('evictions'), fetchWait: sum('fetchWait'),
      busWait: sum('busWait'), compute: sum('compute'), ssdWait: sum('ssdWait'), idle: sum('idleWithWork'), saved: sum('saved'), prefetches: sum('prefetches'), reuses: sum('reuses') };
  },
  upgradeChips() { const S = this.s; return S.taken.length ? `<div class="upg-list">${[...new Set(S.taken)].map(k => { const u = UPGRADES.find(x => x.key === k); return `<span>${u.icon} ${u.name}${S.ups[k] > 1 ? ' ×' + S.ups[k] : ''}</span>`; }).join('')}</div>` : '<p class="dim">No upgrades installed.</p>'; },
  victory() {
    const S = this.s, t = this.totals();
    const p = loadPrefs(); const best = !p.best || t.time < p.best.time; if (best) { p.best = { time: t.time, rate: t.rate }; savePrefs(p); }
    showModal({
      mood: 'excited', wide: true,
      title: '🏆 ALL WORK SAVED — YOU WIN!',
      html: `<p>Maya's essay, Leo's island and the treasure-chest export are all safely on the SSD. ${best ? '⭐ New best run!' : ''}</p>
        <div class="statgrid">
          <div><small>RUN TIME</small><b>${mmss(t.time)}</b></div><div><small>WAVES</small><b>6/6</b></div><div><small>OUTPUTS SAVED</small><b>${t.saved}</b></div><div><small>JOBS</small><b>${t.jobs}</b></div>
          <div><small>LATE JOBS</small><b>${t.late}</b></div><div><small>CACHE HIT RATE</small><b>${Math.round(t.rate * 100)}%</b></div><div><small>RAM FETCHES</small><b>${t.misses}</b></div><div><small>EVICTIONS</small><b>${t.evictions}</b></div>
          <div><small>WAITING ON MEMORY</small><b>${t.fetchWait.toFixed(0)}s</b></div><div><small>FINAL PATIENCE</small><b>${Math.round(S.results[5].patience)}%</b></div></div>
        <p><b>Your hardware build:</b></p>${this.upgradeChips()}
        <div class="insight">${insights(t).join('<br>')}</div>`,
      buttons: [{ label: 'Main menu', cls: 'ghost', action: () => toMenu() }, { label: '▶ NEW RUN', cls: 'primary', action: () => { hideModal(); Run.new(); } }],
    });
  },
  onFail(sum) {
    const S = this.s, W = WAVES[S.wave], A = APPS[W.app];
    S.results[S.wave] = sum;
    const t = this.totals();
    Sound.music('off'); Sound.sfx('stall');
    const L = sum.lost, causes = [['Jobs going late', L.late + L.lateDrain], ['Too many waiting requests', L.backlog], ['Finished work left unsaved', L.unsaved]].filter(c => c[1] > 0.5).sort((a, b) => b[1] - a[1]);
    const savedAll = Object.values(S.appSaved).reduce((a, x) => a + x.length, 0) + sum.saved;
    showModal({
      mood: 'disappointed', bad: true, wide: true,
      title: `${A.userIcon} ${A.user.toUpperCase()} GAVE UP ON US!`,
      html: `<p>"This computer is way too slow!" — ${A.user} is shopping for a new ${W.app === 'essay' ? 'laptop' : 'workstation'}. You reached <b>Wave ${W.n}: ${W.name}</b>.</p>
        <div class="statgrid">
          <div><small>WAVES CLEARED</small><b>${S.wave}/6</b></div><div><small>OUTPUTS SAVED</small><b>${savedAll}</b></div><div><small>JOBS DONE</small><b>${t.jobs}</b></div><div><small>CACHE HIT RATE</small><b>${Math.round(t.rate * 100)}%</b></div></div>
        <div class="saved-split"><div class="ok"><small>✓ SAFE ON THE SSD (this wave)</small>${sum.savedNames.join(', ') || '—'}</div>
          <div class="warn"><small>● FINISHED BUT NOT SAVED</small>${sum.finishedUnsaved.join(', ') || '—'}</div>
          <div class="no"><small>✗ UNFINISHED</small>${sum.unfinished.join(', ') || '—'}</div></div>
        <p><b>Why ${A.user} lost patience:</b> ${causes.map(c => `${c[0]} (−${Math.round(c[1])})`).join(' · ') || 'a slow start'}</p>
        ${this.upgradeChips()}
        <div class="insight">${insights(t, sum).join('<br>')}</div>`,
      buttons: [{ label: 'Main menu', cls: 'ghost', action: () => toMenu() }, { label: '▶ NEW RUN', cls: 'primary', action: () => { hideModal(); Run.new(); } }],
    });
  },
};
function A_short(w) { return { essay: 'more text, more data types, urgent requests', pixel: 'palettes and brushes competing for the cache', export: 'long calculations, dependent jobs, many saves' }[w.app]; }
Engine.on('complete', s => { if (!Engine.tutorial) Run.onComplete(s); });
Engine.on('fail', s => { if (!Engine.tutorial) Run.onFail(s); });

function cardHTML(u, rank, fits) {
  return `<button class="ucard r-${u.rarity}" data-pick="${u.key}">
    ${fits ? '<span class="rec">FIXES YOUR BOTTLENECK</span>' : ''}
    <span class="rar">${u.rarity.toUpperCase()}${u.max > 1 ? ` · rank ${rank + 1}/${u.max}` : ''}</span>
    <span class="ui">${u.icon}</span><h4>${u.name}</h4><span class="ue">${u.effect(rank + 1)}</span><p>${u.desc}</p>
    <span class="uw">Helps: ${{ memory: '🐢 memory waits', compute: '🧮 calculation time', storage: '💾 saving', scheduling: '🗂️ scheduling' }[u.fixes]}</span></button>`;
}
function bottleneck(s) {
  const sc = { memory: s.fetchWait, compute: s.compute * 0.75, storage: s.ssdWait * 0.7, scheduling: s.idleWithWork * 1.1 };
  const key = Object.keys(sc).sort((a, b) => sc[b] - sc[a])[0];
  const info = {
    memory: { icon: '🐢', label: 'MEMORY', detail: `Lanes waited ${s.fetchWait.toFixed(0)}s for RAM (${s.misses} misses${s.busWait > 1 ? `, ${s.busWait.toFixed(0)}s queued for the bus` : ''})` },
    compute: { icon: '🧮', label: 'COMPUTE', detail: `ALUs were busy ${s.compute.toFixed(0)}s` },
    storage: { icon: '💾', label: 'STORAGE', detail: `Finished work sat unsaved for ${s.ssdWait.toFixed(0)}s` },
    scheduling: { icon: '🗂️', label: 'SCHEDULING', detail: `Lanes sat idle ${s.idleWithWork.toFixed(0)}s while jobs waited` },
  };
  return { key, ...info[key] };
}
function insights(t, fail) {
  const out = [];
  if (t.fetchWait > t.compute * 0.6 && t.fetchWait > 15) out.push(`🐢 Your CPU spent <b>${t.fetchWait.toFixed(0)}s</b> waiting for RAM${t.busWait > 5 ? ` (${t.busWait.toFixed(0)}s of it stuck behind the other lane on the memory bus)` : ''}. Reusing cached data, Faster RAM or an extra memory channel would help.`);
  if (t.ssdWait > 25) out.push(`💾 Finished work sat in volatile RAM for <b>${t.ssdWait.toFixed(0)}s</b> before being saved. A faster SSD, a write buffer or auto-save could help.`);
  if (t.late >= 3 && t.rate > 0.55) out.push(`⏰ You got great cache reuse (${Math.round(t.rate * 100)}% hits) but <b>${t.late}</b> jobs went late. Sometimes the urgent job beats the efficient one!`);
  else if (t.late >= 3) out.push(`⏰ <b>${t.late}</b> jobs went late. Watch for red timer rings and start urgent jobs first.`);
  if (t.idle > 20) out.push(`🗂️ Lanes sat idle for <b>${t.idle.toFixed(0)}s</b> while jobs were waiting. Keeping every lane busy is the easiest speed-up there is.`);
  if (t.rate >= 0.6 && out.length < 2) out.push(`⚡ Great locality: <b>${Math.round(t.rate * 100)}%</b> of loads were cache hits. That's temporal locality at work — reusing recently used data.`);
  if (fail && !out.length) out.push(t.jobs < 4 ? `🗂️ Jobs piled up before the lanes got going. Start a job the moment a lane is free — an idle computer frustrates users fastest.` : `⏰ The workload outpaced the hardware. Prioritize red timer rings, keep both lanes busy, and pick upgrades that fix your biggest bottleneck.`);
  if (!out.length) out.push(`🧠 Balanced run! Memory waits (${t.fetchWait.toFixed(0)}s) and calculation time (${t.compute.toFixed(0)}s) were both under control.`);
  return out.slice(0, 2);
}
function flashUpgrade(k) {
  const target = { cache: '#cache', ram: '#ram', alu: '#alu', ssd: '#ssd', buffer: '#ssd', sched: '#jobs-zone', cacheAcc: '#cache', prefetch: '#ram', autosave: '#ssd', coalesce: '#ssd', channel: '#ram', lane: '#lanes' }[k];
  const el = $(target); if (!el) return;
  el.classList.remove('upgraded'); void el.offsetWidth; el.classList.add('upgraded');
  const u = UPGRADES.find(x => x.key === k);
  Engine.float(el, `🔧 ${u.name} installed`, 'save');
  setTimeout(() => el.classList.remove('upgraded'), 2600);
}
function toMenu() {
  Engine.stop(); hideModal();
  if (Tutorial.active) Tutorial.exit(true);
  showScreen('menu'); Sound.music('menu'); refreshMenu();
}
function refreshMenu() {
  const p = loadPrefs();
  $('#menu-best').textContent = p.best ? `Best run: ${mmss(p.best.time)} · ${Math.round(p.best.rate * 100)}% cache hits` : '';
}

/* ---------- pause & help ---------- */
function pause(help) {
  if (!Engine.running || Engine.done || modalOpen()) return;
  Engine.paused = true; Engine.cancelDrag();
  Sound.music('off');
  showModal({
    title: help ? 'QUICK HELP' : 'PAUSED',
    html: `${CONTROLS}<p class="why"><b>Why it works:</b> the ALU can only calculate on values in its <b>registers</b>. Registers load from the small, fast <b>cache</b>. If the data isn't cached it must first cross the <b>memory bus</b> from <b>RAM</b> — slow, shared by every lane, and it may evict other cached data. Results go back to RAM, which is volatile until you save to the <b>SSD</b>.</p>`,
    buttons: [
      ...(Tutorial.active ? [] : [{ label: 'Quit run', cls: 'ghost', action: () => toMenu() }]),
      { label: '▶ RESUME', cls: 'primary', action: () => { hideModal(); Engine.paused = false; Sound.music('game'); } },
    ],
  });
}

/* ---------- hardware guide ---------- */
const GUIDE = [
  ['🏔 THE MEMORY HIERARCHY', `<table><tr><th>Level</th><th>Real speed</th><th>Real size</th><th>In game</th><th>Keeps data w/o power?</th></tr>
    <tr><td>Registers</td><td>&lt; 1 ns</td><td>bytes</td><td>holds the operands</td><td class="n">No</td></tr>
    <tr><td>Cache (SRAM)</td><td>~1 ns (L1) – ~40 ns (L3)</td><td>KB – tens of MB</td><td>${CONFIG.timing.cacheLoad}s hit</td><td class="n">No</td></tr>
    <tr><td>RAM (DRAM)</td><td>~60–100 ns</td><td>GB</td><td>${CONFIG.timing.ramFetch}s+ fetch</td><td class="n">No</td></tr>
    <tr><td>SSD (flash)</td><td>~20–100 µs (writes often slower)</td><td>100s of GB – TB</td><td>${CONFIG.timing.ssdWrite}s write</td><td class="y">Yes</td></tr></table>
    <p>Faster memory is smaller and costs more per byte, so computers stack levels: a little very fast memory near the CPU, lots of slower memory farther away. <small>ns = nanosecond (a billionth of a second), µs = microsecond (a millionth).</small></p>`],
  ['⏱ WHY THE GAME\'S CLOCK IS SQUISHED', `<p>In a real computer the gaps are <b>huge</b>: RAM is roughly <b>100× slower</b> than a top-level (L1) cache hit, and an SSD write is roughly <b>1,000× slower</b> than RAM. If the game used the true ratios, a cache hit would take 1 second, a RAM fetch almost <b>2 minutes</b>, and saving to the SSD more than <b>a day</b>!</p>
    <p>So the game <b>squishes the gaps</b> to stay playable. The <b>order</b> is correct (hit &lt; miss &lt; save) and the lesson is the same — misses really hurt — but the size of each gap is much smaller than in real life.</p>`],
  ['🧮 WHAT A "JOB" IS', `<p>One job card stands for a <b>batch of thousands of real instructions</b> — for example, measuring every letter in a heading. The math shown in the ALU (like <b>9px × 14</b>) is one sample operation from that batch.</p>
    <p>A single real ALU operation takes about <b>0.3 ns</b>, hundreds of times faster than one trip to RAM. That is why real CPUs spend so much time <b>waiting for memory</b> (engineers call it the <b>memory wall</b>) and why caches matter so much.</p>`],
  ['⚡ CACHE HITS & MISSES', `<p>The CPU always checks the cache first. A <b>hit</b> means the data is already there — fast. A <b>miss</b> means it must be fetched from RAM — slow. Running jobs that need the <b>same data</b> close together turns misses into hits; reusing recently used data is called <b>temporal locality</b>. Misses aren't mistakes: the first use of any data has to miss.</p>`],
  ['🧱 ADDRESSES, CACHE LINES & SPATIAL LOCALITY', `<p>Memory is a giant numbered list of bytes; each number is an <b>address</b> (like <b>0x4000</b>). The cache doesn't copy single bytes — it copies small chunks called <b>cache lines</b>, usually <b>64 bytes</b> each.</p>
    <p>In the game, each cache slot stands for <b>all the cache lines of one kind of data</b> (e.g. Font data at 0x4000+). Because a whole line arrives at once, data stored <b>next to</b> what you just used is already cached too — that's <b>spatial locality</b>, and it's why reading data in order is fast.</p>`],
  ['🔁 CAPACITY & EVICTION (LRU)', `<p>When the cache is full, new data replaces something old. Our cache throws out the <b>Least Recently Used</b> (LRU) data; real CPUs use cheaper approximations of LRU. Switch between too many kinds of data and they keep evicting each other ("thrashing").</p>
    <p>A real top-level cache holds about 32–48 KB (hundreds of lines). The game's 2–4 slots are a <b>zoomed-in</b> model so you can watch every eviction.</p>`],
  ['📦 REGISTERS, ALUs & CORES', `<p>The <b>ALU</b> (Arithmetic Logic Unit) does the math, but only on values in <b>registers</b> — tiny storage cells inside the CPU. Each lane is like one <b>CPU core's</b> execution unit, with its own register and ALU, so lanes work in <b>parallel</b>.</p>
    <p>Real cores also have their own small private caches (L1, L2) and <b>share</b> one bigger cache (L3). The game's single cache acts like that <b>shared L3</b> — which is why one lane's miss can evict data another lane wanted.</p>`],
  ['✍️ WHERE RESULTS GO (WRITE-BACK)', `<p>Real CPUs write a result into the <b>cache first</b> and copy it to RAM <b>later</b>, when that cache line is evicted or needed elsewhere. This is called a <b>write-back</b> cache, and it saves lots of slow RAM trips. Before data is saved to the SSD, any changed lines are flushed to RAM.</p>
    <p>The game shows each result going <b>cache → RAM</b> right away so you can watch your outputs being built.</p>`],
  ['🛣️ MEMORY BUS & BANDWIDTH', `<p>Every miss travels from RAM over a shared memory bus. When two lanes miss at the same time, they compete for it — <b>resource contention</b>. If every lane is waiting on memory, adding more lanes doesn't help: memory is the <b>bottleneck</b>. An extra channel adds <b>bandwidth</b>.</p>
    <p>Real memory controllers juggle dozens of requests at once; the game's "one fetch per channel" exaggerates the traffic jam so you can see it. Real <b>prefetchers</b> spot patterns in addresses (like "every 64 bytes") and fetch ahead; ours predicts from the waiting jobs.</p>`],
  ['🧠 WHY ACTIVE WORK LIVES IN RAM', `<p>RAM holds everything programs are working on and feeds the cache. It's <b>volatile</b>: each DRAM bit is a tiny electric charge that leaks away, so it must be refreshed constantly and is lost without power. Unsaved work lives here.</p>`],
  ['💾 THE SSD & SAVING', `<p>An SSD stores bits as charge trapped in NAND flash cells — it keeps data with the power off. Writes take time, so work is only <b>saved</b> when its write <b>finishes</b>. A <b>write buffer</b> queues saves (queued ≠ saved!), and <b>write coalescing</b> merges queued saves into one operation.</p>
    <p>A real save goes RAM → the operating system's file cache → the SSD's own controller → flash, and is truly safe only after it's flushed. The game skips the middle steps.</p>`],
  ['⏰ DEADLINES & PATIENCE', `<p>Real computers have no "patience meter", but users do! Responsiveness — finishing requests before people get annoyed — is what performance is ultimately for.</p>`],
  ['🎮 NOT IN THIS GAME (YET)', `<ul><li><b>Virtual memory</b> &amp; paging (and the TLB, a cache for address translations).</li><li>Separate L1/L2/L3 caches on screen — we show one shared cache.</li><li>Pipelining and out-of-order execution inside each core.</li><li>In real computers the hardware and operating system schedule everything automatically, billions of times per second — you're playing a very slow scheduler!</li></ul>`],
];
const TIPS = ['Pair jobs whose badge says ⚡ CACHED.', 'A red timer ring beats a cache hit… usually.', 'Save while the ALUs are busy — the SSD works in parallel.', 'Two jobs needing the same uncached data share one fetch.', 'A third lane is useless if every lane waits for the memory bus!', 'Cards marked ★ FINISHES complete an output you can save.'];

/* ---------- boot ---------- */
function init() {
  const chip = $('#menu-chip'); let ct = 0; FX.drawChip(chip, 0); setInterval(() => FX.drawChip(chip, ++ct), 400);
  const mb = Bitsy.mount($('#menu-bitsy'), 'happy');
  Dock.init();
  $('#guide-body').innerHTML = GUIDE.map(([h, b]) => `<article class="panel gcard"><h3>${h}</h3>${b}</article>`).join('');
  let ti = 0; setInterval(() => { if (!$('#screen-menu').classList.contains('active')) return; ti = (ti + 1) % TIPS.length; $('#menu-tip').textContent = TIPS[ti]; mb.talk(900); }, 6000);
  const first = () => { Sound.init(); Sound.music($('#screen-menu').classList.contains('active') ? 'menu' : 'game'); window.removeEventListener('pointerdown', first); };
  window.addEventListener('pointerdown', first);
  $('#btn-start').addEventListener('click', () => { Sound.init(); Sound.sfx('click'); Run.new(); });
  $('#btn-tutorial').addEventListener('click', () => { Sound.init(); Sound.sfx('click'); Tutorial.start(); });
  $$('[data-nav]').forEach(b => b.addEventListener('click', () => { Sound.sfx('click'); showScreen(b.dataset.nav); }));
  // settings
  const p = loadPrefs();
  const applyMotion = v => { FX.motion = v; document.body.classList.toggle('reduce-motion', !v); };
  applyMotion(p.motion); Dock.hints = p.hints;
  $('#set-music').value = Sound.settings.music; $('#set-sfx').value = Sound.settings.sfx;
  $('#set-motion').checked = p.motion; $('#set-relaxed').checked = p.relaxed; $('#set-hints').checked = p.hints;
  $('#set-music').addEventListener('input', e => Sound.setMusic(+e.target.value));
  $('#set-sfx').addEventListener('input', e => Sound.setSfx(+e.target.value));
  $('#set-sfx').addEventListener('change', () => Sound.sfx('writeDone'));
  $('#set-motion').addEventListener('change', e => { const q = loadPrefs(); q.motion = e.target.checked; savePrefs(q); applyMotion(q.motion); });
  $('#set-hints').addEventListener('change', e => { const q = loadPrefs(); q.hints = e.target.checked; savePrefs(q); Dock.hints = q.hints; });
  $('#set-relaxed').addEventListener('change', e => { const q = loadPrefs(); q.relaxed = e.target.checked; savePrefs(q); });
  // HUD
  $('#btn-pause').addEventListener('click', () => pause(false));
  $('#btn-help').addEventListener('click', () => pause(true));
  const mute = $('#btn-mute'); const sync = () => mute.textContent = Sound.settings.muted ? '×' : '♪'; sync();
  mute.addEventListener('click', () => { Sound.toggleMute(); sync(); });
  window.addEventListener('keydown', e => {
    if (!$('#screen-game').classList.contains('active')) return;
    if (e.key === 'Escape') { if (modalOpen() && Engine.paused && /PAUSED|QUICK HELP/.test($('#modal-card h2')?.textContent || '')) { hideModal(); Engine.paused = false; Sound.music('game'); } else pause(false); }
    if (e.key === 'h' || e.key === 'H' || e.key === '?') pause(true);
    if (e.key === 'm' || e.key === 'M') { Sound.toggleMute(); sync(); }
  });
  window.addEventListener('blur', () => { if ($('#screen-game').classList.contains('active') && !Tutorial.active) pause(false); });
  refreshMenu();
}
init();
