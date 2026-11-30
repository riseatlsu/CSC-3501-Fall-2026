/* ==========================================================
   INSIDE THE COMPUTER — simulation + board rendering

   Pipeline (automatic once a job is in a lane):
     find data ─hit─▶ cache→registers ─▶ ALU ─▶ result→RAM
               └miss▶ RAM→cache over a memory channel (shared, may queue)
   Every job has a deadline ring that starts when it becomes READY
   (prerequisites done) and keeps running until its result is in RAM.
   Late jobs & congestion cost the outside user's PATIENCE (the only health bar).
   ========================================================== */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = s => s.toFixed(1) + 's';
const LANES = ['A', 'B', 'C'];
const T = CONFIG.timing;

function ringHTML(cls = '') {
  return `<span class="ring ${cls}"><svg viewBox="0 0 36 36"><circle class="rb" cx="18" cy="18" r="14" pathLength="100"/><circle class="rf" cx="18" cy="18" r="14" pathLength="100"/></svg><b></b></span>`;
}
function setRing(el, j, frozen) {
  if (!el || !j || !j.timing) { if (el) { el.className = 'ring locked'; el.querySelector('b').textContent = '🔒'; } return; }
  const f = clamp(j.left / j.total, 0, 1);
  const st = j.late ? 'late' : f <= CONFIG.deadline.urgentFrac ? 'urgent' : f <= CONFIG.deadline.warnFrac ? 'warn' : 'ok';
  el.className = 'ring ' + st;
  el.querySelector('.rf').style.strokeDashoffset = j.late ? 0 : 100 * (1 - f);
  el.querySelector('b').textContent = frozen ? '∞' : j.late ? 'LATE' : Math.ceil(j.left);
}

const Engine = {
  L: {},
  on(e, f) { (this.L[e] ||= []).push(f); return f; },
  off(e, f) { this.L[e] = (this.L[e] || []).filter(x => x !== f); },
  once(e, f) { const w = d => { this.off(e, w); f(d); }; return this.on(e, w); },
  emit(e, d) { (this.L[e] || []).slice().forEach(f => { try { f(d); } catch (err) { console.error(err); } }); },

  running: false, paused: false, epoch: 0, loopStarted: false,

  /* ================= setup ================= */
  start(wave, bursts, ups, opts = {}) {
    this.stop();
    this.epoch++;
    this.wave = wave; this.app = APPS[wave.app]; this.ups = { ...ups };
    this.wl = bursts.map(b => ({ ...b }));
    this.tutorial = !!wave.tutorial; this.relaxed = !!opts.relaxed;
    this.timersFrozen = this.tutorial;
    this.hw = computeHardware(ups, wave);
    if (wave.cacheSize) this.hw.cacheSize = wave.cacheSize;
    this.patience = opts.patience ?? CONFIG.patience.start;
    this.priorOutputs = opts.prior || []; this.futureOutputs = opts.future || [];
    this.t = 0; this.bi = 0; this.ids = 0;
    this.jobs = []; this.waitQ = [];
    this.rack = Array(this.hw.rack).fill(null);
    this.outputs = this.wl.map((b, i) => this.mkOutput(b, i));
    this.lanes = Array.from({ length: this.hw.lanes }, (_, i) => ({ i, job: null, phase: 'idle', t: 0, dur: 0, hist: [], reg: null, fetch: null, idleT: 0 }));
    this.cache = Array.from({ length: this.hw.cacheSize }, (_, i) => ({ data: wave.startCache[i] || null, last: -1, uses: 0, reserved: null }));
    this.bus = { active: [], q: [] };
    this.ssd = { cur: null, q: [] };
    this.stats = { jobs: 0, late: 0, hits: 0, misses: 0, reuses: 0, evictions: 0, prefetches: 0, fetchWait: 0, busWait: 0, compute: 0, idleWithWork: 0, ssdWait: 0, writes: 0, peakQueue: 0,
      lost: { late: 0, lateDrain: 0, backlog: 0, unsaved: 0 }, recovered: 0, firstPair: [] };
    this.done = false; this.sel = null; this.trigT = 0; this.transfers = [];
    $('#packets').innerHTML = '';
    $$('#traces .route').forEach(r => r.remove());
    this.buildBoard();
    this.running = true; this.paused = !!opts.paused;
    if (!this.loopStarted) {
      this.loopStarted = true; this.initInput();
      let last = performance.now();
      const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; this.tick(dt); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      window.addEventListener('resize', () => this.drawTraces());
    }
    requestAnimationFrame(() => this.drawTraces());
    setTimeout(() => this.drawTraces(), 450);
  },
  tick(dt) { if (this.running && !this.paused) this.update(dt); if (this.running) this.renderFrame(); },
  mkOutput(b, i) { return { id: 'o' + i + '_' + this.epoch, idx: i, name: b.out, region: b.region || b.out, total: b.jobs.length, done: 0, state: 'pending', jobs: [], readyAt: 0, reminded: false }; },
  stop() {
    this.running = false; this.cancelDrag?.();
    (this.transfers || []).forEach(x => { x.el.remove(); x.route.remove(); });
    this.transfers = [];
  },

  /* ================= board construction ================= */
  buildBoard() {
    const w = this.wave, a = this.app, hw = this.hw;
    $('#hud-wave').textContent = this.tutorial ? 'TUTORIAL' : `WAVE ${w.n}/${WAVES.length}`;
    $('#hud-app').textContent = this.tutorial ? 'Practice Board' : `${a.name} · ${w.name}`;
    $('#pat-face').textContent = a.userIcon; $('#pat-name').textContent = a.user.toUpperCase() + "'S PATIENCE";
    $('#prog-word').textContent = a.outWord.toUpperCase() + 'S SAVED';
    $('#rack').innerHTML = this.rack.map((_, i) => `<div class="slot empty" data-slot="${i}"></div>`).join('');
    // CPU: one register + ALU unit + lane per execution unit
    $('#cpu').style.setProperty('--lanes', hw.lanes);
    $('#alu-units').innerHTML = this.lanes.map(l => `<div class="alu-unit" id="alu-${l.i}" data-drop="alu"><span class="alu-name">ALU ${l.i}</span><span class="alu-op" id="alu-op-${l.i}">idle</span></div>`).join('');
    $('#regs').innerHTML = this.lanes.map(l => `<div class="reg" id="reg-${l.i}" data-drop="reg"><span class="rname">REG ${LANES[l.i]}</span><span class="rval">—</span></div>`).join('');
    $('#lanes').innerHTML = this.lanes.map(l => `<div class="lane" id="lane-${l.i}" data-drop="lane" data-lane="${l.i}"></div>`).join('');
    this.lanes.forEach(l => this.renderLane(l, true));
    // memory
    this.renderCache();
    $('#ram-data').innerHTML = [...new Set(this.wl.flatMap(b => b.jobs.map(j => JOBS[j.key].data)).concat(this.tutorial ? ['font', 'text'] : []))]
      .map(d => `<div class="rd" data-d="${d}" style="--dc:${DATA[d].color}" title="${DATA[d].name} lives in RAM starting at address ${DATA[d].addr} (${DATA[d].lines} cache lines of 64 bytes). A cache miss copies those lines into the cache over the memory bus."><span class="ri">${DATA[d].icon}</span><span class="rn">${DATA[d].tag}</span><span class="ra">${DATA[d].addr}</span></div>`).join('');
    $('#ram .mspeed').innerHTML = `fetch ${(T.ramFetch * w.fetchScale * hw.ramMul).toFixed(1)}s${hw.channels > 1 ? ' ×2 ch' : ''} <span class="real">real ${REAL.ram}</span>`;
    $('#cache .mspeed').innerHTML = `hit ${(T.cacheLoad * hw.loadMul).toFixed(2)}s <span class="real">real ${REAL.cache}</span>`;
    $('#ram-work').innerHTML = '';
    $('#ssd-nand').innerHTML = this.outputs.map(() => '<i></i>').join('');
    $('#ssd-info').innerHTML = `write ${(T.ssdWrite * hw.ssdMul).toFixed(1)}s · queue ${hw.bufferCap}${hw.autosave ? ' · AUTO' : ''}${hw.coalesce ? ' · MERGE' : ''} <span class="real">real ${REAL.ssd} — ~1000× slower than RAM</span>`;
    this.renderSSD();
    $('#prog-segs').innerHTML = this.outputs.map(() => '<div class="seg"><i></i></div>').join('');
    $('#queue-meter').innerHTML = Array.from({ length: w.queueLimit + 3 }, (_, i) => `<i class="${i === w.queueLimit - 1 ? 'limit' : ''}"></i>`).join('');
    $('#queue-box').style.display = this.tutorial ? 'none' : '';
    $('#hud-pat').style.visibility = this.tutorial ? 'hidden' : '';
    $('#burst-note').textContent = '';
    $('#board').classList.toggle('three-lanes', hw.lanes > 2);
    AppWin.setup({ id: a.id, app: a.title }, [...this.priorOutputs, ...this.outputs, ...this.futureOutputs]);
    AppWin.status('ok');
    this.renderWaiting(); this.renderHUD();
  },

  /* ================= simulation ================= */
  update(dt) {
    const hw = this.hw;
    this.t += dt;
    while (this.bi < this.wl.length && this.wl[this.bi].at <= this.t) this.arrive(this.bi++);
    for (const f of this.bus.active.slice()) { f.t += dt; if (f.t >= f.dur) this.finishFetch(f); }
    this.pumpBus();
    const ready = this.backlog();
    for (const l of this.lanes) {
      if (l.phase === 'idle') { if (ready > 0) { l.idleT += dt; this.stats.idleWithWork += dt; } else l.idleT = 0; continue; }
      l.idleT = 0; l.t += dt;
      if (l.phase === 'bus') this.stats.busWait += dt;
      if (l.phase === 'bus' || l.phase === 'fetch' || l.phase === 'share') this.stats.fetchWait += dt;
      if (l.phase === 'compute') this.stats.compute += dt;
      if ((l.phase === 'load' || l.phase === 'compute' || l.phase === 'store') && l.t >= l.dur) {
        if (l.phase === 'load') this.enterCompute(l); else if (l.phase === 'compute') this.enterStore(l); else this.finishJob(l);
      } else if (l.phase === 'done' && l.t >= T.doneLinger) this.laneIdle(l);
    }
    const w = this.ssd.cur;
    if (w) { w.t += dt; if (w.t >= w.dur) this.finishWrite(); }
    if (hw.autosave) this.autoSave();
    this.stats.ssdWait += dt * this.outputs.filter(o => o.state === 'ready' || o.state === 'queued').length;
    this.stats.peakQueue = Math.max(this.stats.peakQueue, ready);
    // deadlines
    if (!this.timersFrozen) for (const j of this.jobs) {
      if (!j.timing || j.state === 'done') continue;
      j.left -= dt;
      if (j.left <= 0 && !j.late) this.goLate(j);
    }
    if (!this.tutorial) this.updatePatience(dt, ready);
    this.trigT -= dt;
    if (this.trigT <= 0) { this.trigT = 0.3; this.triggers(ready); }
  },
  backlog() { return this.jobs.filter(j => (j.state === 'waiting' || j.state === 'rack') && (!j.after || j.after.state === 'done')).length; },
  readyJobs() { return this.jobs.filter(j => (j.state === 'waiting' || j.state === 'rack') && j.timing); },

  arrive(i) {
    const b = this.wl[i], out = this.outputs[i];
    out.state = 'building';
    const made = b.jobs.map(spec => {
      const tpl = JOBS[spec.key];
      const j = { id: ++this.ids, key: spec.key, tpl, title: tpl.title, data: tpl.data, k: spec.k, out, after: null, urgent: !!spec.urgent, long: !!tpl.long,
        time: +(tpl.time * T.aluScale * this.wave.computeScale).toFixed(2), state: 'waiting', timing: false, late: false, warned: false };
      out.jobs.push(j); this.jobs.push(j); return j;
    });
    b.jobs.forEach((spec, k) => { if (spec.after !== null && spec.after !== undefined) made[k].after = made[spec.after]; });
    made.forEach(j => { if (!j.after) this.markReady(j); });
    this.waitQ.push(...made);
    this.fillRack();
    AppWin.event(b.ev); AppWin.update();
    const note = $('#burst-note'); note.textContent = `✎ ${b.ev} → +${made.length} jobs`; note.classList.remove('show'); void note.offsetWidth; note.classList.add('show');
    Sound.sfx('burst');
    this.renderOutputs(); this.renderHUD();
    if (made.some(j => j.urgent)) Dock.say(`🚨 An <b>urgent</b> request just arrived — look for the short timer ring!`, { key: 'urgentArrive', prio: 1, once: true, mood: 'thinking' });
    this.emit('burst', { burst: b, out });
  },
  spawnBurst(b) { // tutorial / scripted
    b.at = this.t; this.wl.push(b);
    this.outputs.push(this.mkOutput(b, this.outputs.length));
    $('#prog-segs').innerHTML = this.outputs.map(() => '<div class="seg"><i></i></div>').join('');
    $('#ssd-nand').innerHTML = this.outputs.map(o => `<i class="${o.state === 'saved' ? 'on' : ''}"></i>`).join('');
    AppWin.setup({ id: this.app.id, app: this.app.title }, [...this.priorOutputs, ...this.outputs, ...this.futureOutputs]);
    this.arrive(this.bi++);
  },
  deadlineFor(j) {
    const D = CONFIG.deadline, w = this.wave;
    const worst = T.ramFetch * w.fetchScale + T.cacheLoad + j.time + T.writeBack; // unupgraded cache-miss time
    let dl = j.urgent ? worst * 1.15 + D.urgentSlack : worst * w.slack + D.reaction;
    dl = Math.max(D.minimum, dl);
    if (this.relaxed) dl *= D.relaxedMul;
    return Math.round(dl * 2) / 2;
  },
  markReady(j) { if (j.timing) return; j.timing = true; j.total = j.left = this.deadlineFor(j); },

  fillRack() {
    for (let i = 0; i < this.rack.length; i++) {
      if (this.rack[i]) continue;
      // first-in, first-out (locked jobs wait). Spotting urgent work is the player's job!
      const cand = this.waitQ.filter(j => !j.after || j.after.state === 'done');
      if (!cand.length) break;
      const j = cand[0];
      this.waitQ.splice(this.waitQ.indexOf(j), 1);
      j.state = 'rack'; this.rack[i] = j;
      this.renderTile(i);
    }
    this.renderWaiting();
  },

  assign(job, li) {
    const lane = this.lanes[li];
    if (!job || job.state !== 'rack' || !lane) return;
    if (lane.phase === 'done') this.laneIdle(lane); // the "done ✓" flash is cosmetic — accept new work immediately
    if (lane.phase !== 'idle') return this.mistake('This execution lane is already processing a job. Use a free lane.', $(`#lane-${li}`));
    const slot = this.rack.indexOf(job);
    this.rack[slot] = null;
    const sEl = $(`#rack .slot[data-slot="${slot}"]`); sEl.innerHTML = ''; sEl.classList.add('empty');
    job.state = 'lane'; job.lane = li;
    Object.assign(lane, { job, phase: 'idle', t: 0, dur: 0, hist: [], fetch: null, how: null });
    if (this.stats.firstPair.length < 2) this.stats.firstPair.push(job.key);
    Sound.sfx('snap');
    const le = $(`#lane-${li}`); le.classList.remove('flash'); void le.offsetWidth; le.classList.add('flash');
    this.fillRack();
    this.request(lane);
    this.renderLane(lane, true);
    this.renderHUD();
    this.emit('start', { job, lane: li });
  },

  /* ---------- memory system ---------- */
  inflight(d) { return this.bus.active.find(f => f.data === d) || this.bus.q.find(f => f.data === d); },
  request(lane) {
    const d = lane.job.data;
    const slot = this.cache.find(c => c.data === d);
    if (slot) return this.loadFromCache(lane, slot, 'hit');
    const f0 = this.inflight(d);
    if (f0) {
      const active = this.bus.active.includes(f0);
      f0.lanes.push(lane); lane.fetch = f0;
      lane.phase = active ? 'share' : 'bus'; lane.t = 0;
      lane.hist.push({ type: active ? 'fetch' : 'bus', dur: active ? f0.dur - f0.t : null, t0: this.t });
      this.float($(`#lane-${lane.i}`), f0.prefetch ? `🔮 prefetch already bringing ${DATA[d].tag}` : `${DATA[d].tag} already on its way`, 'info');
      Dock.say(f0.prefetch ? 'The <b>prefetcher</b> already started fetching that data — less waiting!' : 'Two jobs need the same data — they <b>share one RAM fetch</b>!', { key: f0.prefetch ? 'prefetchHelp' : 'share', once: true, mood: 'excited' });
      return;
    }
    this.stats.misses++;
    const f = { data: d, lanes: [lane], t: 0, dur: T.ramFetch * this.wave.fetchScale * this.hw.ramMul };
    lane.fetch = f; lane.t = 0;
    Sound.sfx('miss');
    this.float($(`#lane-${lane.i}`), `MISS · ${DATA[d].tag} must come from RAM`, 'miss');
    Dock.say(`Cache <b>miss</b>! ${DATA[d].icon} ${DATA[d].name} isn't cached, so it has to travel from RAM. That's slow.`, { key: 'firstMiss', once: true, mood: 'thinking' });
    if (this.bus.active.length < this.hw.channels) this.startFetch(f);
    else {
      this.bus.q.push(f); lane.phase = 'bus'; lane.hist.push({ type: 'bus', dur: null, t0: this.t });
      this.float($(`#lane-${lane.i}`), 'Memory bus busy — waiting', 'info');
      Dock.say(`Both lanes need RAM, but there's only ${this.hw.channels === 1 ? 'one memory channel' : 'so much bandwidth'}. <b>Lane ${LANES[lane.i]} has to wait!</b>`, { key: 'contention', prio: 1, cooldown: 30, mood: 'worried' });
    }
  },
  pumpBus() {
    while (this.bus.active.length < this.hw.channels && this.bus.q.length) this.startFetch(this.bus.q.shift());
    if (this.hw.prefetch && this.bus.active.length < this.hw.channels && !this.bus.q.length && !this.bus.active.some(f => f.prefetch)) {
      // a real prefetcher predicts from the request stream: it looks at the OLDEST waiting request,
      // and only replaces cache entries that haven't been used for a while
      const cands = this.readyJobs().filter(j => !this.cache.some(c => c.data === j.data) && !this.inflight(j.data)).sort((a, b) => a.id - b.id);
      const j = cands[0]; if (!j) return;
      const vi = this.victimIndex(j.data); if (vi < 0) return;
      const v = this.cache[vi];
      if (v.data && this.t - v.last < CONFIG.prefetchIdle) return;
      this.startFetch({ data: j.data, lanes: [], t: 0, dur: T.ramFetch * this.wave.fetchScale * this.hw.ramMul, prefetch: true });
      this.stats.prefetches++;
      Dock.say(`🔮 The prefetcher is loading ${DATA[j.data].icon} ${DATA[j.data].tag} before anyone asks — the bus was idle!`, { key: 'prefetch', once: true, mood: 'excited' });
    }
  },
  victimIndex(data) {
    let idx = this.cache.findIndex(c => c.data === data && !c.reserved);
    if (idx < 0) idx = this.cache.findIndex(c => !c.data && !c.reserved);
    if (idx < 0) { let best = Infinity; this.cache.forEach((c, i) => { if (!c.reserved && c.last < best) { best = c.last; idx = i; } }); }
    return idx;
  },
  startFetch(f) {
    this.bus.active.push(f); f.t = 0;
    f.slot = this.victimIndex(f.data);
    if (f.slot >= 0) this.cache[f.slot].reserved = f;
    f.lanes.forEach((l, k) => {
      const h = l.hist[l.hist.length - 1]; if (h && h.type === 'bus') h.dur = this.t - h.t0;
      l.phase = k === 0 ? 'fetch' : 'share'; l.t = 0;
      l.hist.push({ type: 'fetch', dur: f.dur, t0: this.t });
    });
    const row = $(`#ram-data .rd[data-d="${f.data}"]`); row?.classList.add('active');
    const ep = this.epoch;
    this.transfer(row || $('#ram'), $(`#cache-slots .cslot[data-i="${f.slot}"]`) || $('#cache'), `${f.prefetch ? '🔮' : DATA[f.data].icon} ${DATA[f.data].tag}`, f.prefetch ? 'pre' : 'miss',
      () => (ep === this.epoch && this.bus.active.includes(f)) ? f.t / f.dur : 1, DATA[f.data].color);
    this.renderCache(); this.renderTiles();
  },
  finishFetch(f) {
    this.bus.active.splice(this.bus.active.indexOf(f), 1);
    if (!this.bus.active.some(x => x.data === f.data)) $(`#ram-data .rd[data-d="${f.data}"]`)?.classList.remove('active');
    const slot = this.cache[f.slot >= 0 ? f.slot : this.victimIndex(f.data)];
    if (slot.data && slot.data !== f.data) {
      this.stats.evictions++;
      this.float($(`#cache-slots .cslot[data-i="${this.cache.indexOf(slot)}"]`), `${DATA[slot.data].tag} evicted`, 'warn');
      Sound.sfx('evict');
      Dock.say(`${DATA[slot.data].icon} ${DATA[slot.data].tag} was <b>evicted</b> to make room — the cache replaces the least-recently-used data.`, { key: 'evict', once: true, mood: 'thinking' });
      this.emit('evict', { data: slot.data, by: f.data });
    }
    slot.data = f.data; slot.last = this.t; slot.uses = 0; slot.reserved = null; slot.fresh = true; slot.pre = !!f.prefetch;
    Sound.sfx('fetched');
    this.renderCache();
    f.lanes.forEach((l, k) => { if (l.fetch === f && l.job) { l.fetch = null; this.loadFromCache(l, slot, k === 0 && !f.prefetch ? 'fill' : 'share'); } });
    this.emit('fetched', f);
    this.pumpBus();
    this.renderTiles();
  },
  loadFromCache(lane, slot, how) {
    slot.last = this.t; slot.uses++;
    if (how !== 'fill') this.stats.hits++;
    if (how === 'share') this.stats.reuses++;
    lane.phase = 'load'; lane.t = 0; lane.dur = T.cacheLoad * this.hw.loadMul; lane.how = how;
    lane.hist.push({ type: 'load', dur: lane.dur, t0: this.t });
    const idx = this.cache.indexOf(slot), cEl = $(`#cache-slots .cslot[data-i="${idx}"]`);
    if (how !== 'fill' && cEl) { cEl.classList.remove('hit'); void cEl.offsetWidth; cEl.classList.add('hit'); }
    const ep = this.epoch, job = lane.job, d = DATA[job.data];
    this.transfer(cEl || $('#cache'), $(`#reg-${lane.i}`), `${d.icon} ${d.v}${d.unit}`, 'hit', () => (ep === this.epoch && lane.job === job && lane.phase === 'load') ? lane.t / lane.dur : 1, d.color);
    if (how === 'hit' || how === 'share') {
      const reused = slot.uses > 1 || how === 'share';
      Sound.sfx(reused ? 'reuse' : 'hit');
      this.float($(`#lane-${lane.i}`), reused ? `⚡ ${d.tag} reused!` : `⚡ HIT · ${d.tag} in cache`, 'hit');
      Dock.say(`That data is <b>already in cache</b>! We skipped a ${T.ramFetch}s RAM fetch. ⚡`, { key: 'firstHit', once: true, mood: 'excited' });
      FX.burstEl($(`#reg-${lane.i}`), '#62f08a', 8, 0.5);
    }
    this.renderReg(lane.i);
    this.emit('load', { lane, how });
  },
  enterCompute(l) {
    const d = DATA[l.job.data];
    l.reg = { data: l.job.data, v: d.v };
    l.phase = 'compute'; l.t = 0; l.dur = l.job.time * this.hw.aluMul;
    l.hist.push({ type: 'compute', dur: l.dur, t0: this.t });
    this.renderReg(l.i);
    $(`#alu-${l.i}`).classList.add('on');
    $(`#alu-op-${l.i}`).textContent = `${d.v}${d.unit} × ${l.job.k}`;
    Sound.sfx('compute');
    this.renderLane(l, true);
    this.emit('compute', l);
  },
  enterStore(l) {
    const j = l.job, d = DATA[j.data];
    j.result = d.v * j.k;
    l.phase = 'store'; l.t = 0; l.dur = T.writeBack * this.hw.loadMul;
    l.hist.push({ type: 'store', dur: l.dur, t0: this.t });
    $(`#alu-${l.i}`).classList.remove('on');
    $(`#alu-op-${l.i}`).textContent = `= ${j.result}`;
    // write-back: the result goes into the cache line first, then the cache writes it back to RAM
    const ep = this.epoch, frac = () => (ep === this.epoch && l.job === j && l.phase === 'store') ? l.t / l.dur : 1;
    const cEl = $(`#cache-slots .cslot[data-i="${this.cache.findIndex(c => c.data === j.data)}"]`) || $('#cache');
    this.transfer($(`#reg-${l.i}`), cEl, `= ${j.result}`, 'store', () => Math.min(1, frac() * 2), '#62f08a');
    this.transfer(cEl, $(`#ram-work .out[data-id="${j.out.id}"]`) || $('#tray'), `= ${j.result}`, 'store', () => { const f = frac(); return f >= 1 ? 1 : (f - 0.5) * 2; }, '#62f08a');
    this.renderLane(l, true);
  },
  finishJob(l) {
    const j = l.job, out = j.out;
    j.state = 'done';
    out.done++; this.stats.jobs++;
    if (j.late) this.stats.lateDone = (this.stats.lateDone || 0) + 1;
    else if (!this.tutorial) this.addPatience(CONFIG.patience.onTimeRecover, true);
    l.phase = 'done'; l.t = 0;
    $(`#alu-op-${l.i}`).textContent = 'idle';
    Sound.sfx('jobDone');
    FX.burstEl($(`#lane-${l.i}`), '#ffb347', 10, 0.6);
    // dependents become ready (their timers start now)
    this.jobs.forEach(x => { if (x.after === j) this.markReady(x); });
    if (out.done >= out.total) {
      out.state = 'ready'; out.readyAt = this.t;
      Sound.sfx('outputReady');
      this.emit('outputReady', out);
    }
    this.fillRack();
    this.renderOutputs(); this.renderLane(l, true); this.renderHUD(); AppWin.update();
    this.emit('jobDone', j);
  },
  laneIdle(l) {
    l.job = null; l.phase = 'idle'; l.t = 0; l.hist = []; l.idleT = 0;
    this.renderLane(l, true); this.renderReg(l.i);
    this.emit('laneIdle', l);
  },
  goLate(j) {
    j.late = true; j.left = 0; this.stats.late++;
    if (!this.tutorial) this.addPatience(-CONFIG.patience.latePenalty, false, 'late');
    Sound.sfx('warn');
    Dock.say(`⏰ "${j.title}" is <b>LATE</b>! ${this.app.user} is losing patience.`, { key: 'late', prio: 2, cooldown: 6, mood: 'worried' });
    this.renderTiles();
    this.emit('late', j);
  },

  /* ---------- saving to the SSD ---------- */
  saveOutput(out, auto) {
    if (out.state !== 'ready') return false;
    if (!this.ssd.cur) { this.startWrite([out], auto); return true; }
    if (this.ssd.q.length < this.hw.bufferCap) {
      this.ssd.q.push(out); out.state = 'queued'; out.auto = !!auto;
      Sound.sfx('snap');
      if (auto) this.float($(`#ssd`), `AUTO-SAVE queued ${out.name}`, 'info');
      this.renderOutputs(); this.renderSSD(); AppWin.update();
      return true;
    }
    if (!auto) this.mistake(this.hw.bufferCap ? 'The SSD and its write buffer are full. Wait for the current write to finish.' : 'The SSD is still writing. Wait for it to finish — a <b>Write Buffer</b> upgrade lets you queue saves.', $('#ssd'));
    return false;
  },
  startWrite(list, auto) {
    if (this.hw.coalesce && this.ssd.q.length) { list = list.concat(this.ssd.q); this.ssd.q = []; }
    const n = list.length;
    const dur = T.ssdWrite * this.hw.ssdMul * (1 + (n - 1) * (this.hw.coalesce ? 0.3 : 1));
    list.forEach(o => o.state = 'writing');
    this.ssd.cur = { outs: list, t: 0, dur };
    Sound.sfx('writeStart');
    if (auto) this.float($('#ssd'), `💾 AUTO-SAVE: ${list.map(o => o.name).join(', ')}`, 'info');
    if (n > 1) this.float($('#ssd'), `🧷 ${n} saves merged into one write`, 'info');
    const w = this.ssd.cur, ep = this.epoch;
    list.forEach((o, k) => setTimeout(() => this.transfer($(`#ram-work .out[data-id="${o.id}"]`) || $('#tray'), $('#ssd-cur'), `${this.app.outIcon} ${o.name}`, 'save', () => (ep === this.epoch && this.ssd.cur === w) ? w.t / w.dur : 1, '#ffb347'), k * 120));
    this.renderOutputs(); this.renderSSD(); AppWin.update(); this.renderHUD();
    this.emit('writeStart', list);
  },
  finishWrite() {
    const outs = this.ssd.cur.outs; this.ssd.cur = null;
    outs.forEach(o => o.state = 'saved'); this.stats.writes += outs.length;
    Sound.sfx('writeDone');
    FX.burstEl($('#ssd'), '#62f08a', 22, 0.9);
    this.float($('#ssd-cur'), `✓ ${outs.map(o => o.name).join(' + ')} saved`, 'save');
    if (this.ssd.q.length) { const nx = this.ssd.q.shift(); this.startWrite([nx], nx.auto); }
    this.renderOutputs(); this.renderSSD(); AppWin.update(); this.renderHUD();
    outs.forEach(o => this.emit('saved', o));
    if (!this.tutorial && this.bi >= this.wl.length && this.outputs.every(o => o.state === 'saved')) this.complete();
  },
  autoSave() {
    for (const o of this.outputs) {
      if (o.state !== 'ready') continue;
      if (!this.ssd.cur || this.ssd.q.length < this.hw.bufferCap) this.saveOutput(o, true); else break;
    }
  },

  /* ---------- patience ---------- */
  addPatience(v, recover, cause) {
    if (recover) { const room = CONFIG.patience.waveRecoverCap - this.stats.recovered; v = Math.max(0, Math.min(v, room)); this.stats.recovered += v; }
    else if (cause) this.stats.lost[cause] += -v;
    this.patience = clamp(this.patience + v, 0, 100);
    if (this.relaxed) this.patience = Math.max(this.patience, CONFIG.patience.relaxedFloor);
  },
  updatePatience(dt, ready) {
    const P = CONFIG.patience;
    const lateOpen = this.jobs.filter(j => j.late && j.state !== 'done').length;
    if (lateOpen) this.addPatience(-Math.min(P.lateDrainCap, lateOpen * P.lateDrainPerSec) * dt, false, 'lateDrain');
    const over = Math.max(0, ready - this.wave.queueLimit);
    if (over) this.addPatience(-over * P.backlogDrainPerJob * dt, false, 'backlog');
    const waiting = this.outputs.filter(o => o.state === 'ready' && this.t - o.readyAt > P.unsavedGrace).length;
    if (waiting) this.addPatience(-waiting * P.unsavedDrainPerSec * dt, false, 'unsaved');
    if (this.patience <= 0 && !this.relaxed) this.fail();
  },

  /* ---------- Bitsy & app reactions ---------- */
  triggers(ready) {
    const P = CONFIG.patience, B = CONFIG.bitsy, user = this.app.user;
    const mood = this.patience > 65 ? 'happy' : this.patience > P.low ? 'neutral' : this.patience > P.critical ? 'worried' : 'panicked';
    Dock.setIdleMood(this.tutorial ? 'happy' : mood);
    if (!this.tutorial) {
      if (this.patience <= P.critical) Dock.say(`😡 ${user} is about to give up on us! Clear late jobs first!`, { key: 'crit', prio: 3, cooldown: 14, mood: 'panicked' });
      else if (this.patience <= P.low) Dock.say(`${user} is getting frustrated. We need to catch up!`, { key: 'low', prio: 2, cooldown: 20, mood: 'worried' });
      if (ready > this.wave.queueLimit) Dock.say(`The request queue is over its limit — ${user}'s app is lagging. Keep both lanes busy!`, { key: 'queue', prio: 2, cooldown: 15, mood: 'worried' });
    }
    if (!this.timersFrozen) for (const j of this.readyJobs()) {
      if (!j.warned && !j.late && j.left / j.total <= CONFIG.deadline.urgentFrac) {
        j.warned = true;
        Dock.say(`⏰ "${j.title}" is about to be late!`, { key: 'urgent', prio: 2, cooldown: 7, mood: 'worried' });
      }
    }
    for (const o of this.outputs) {
      if (o.state === 'ready' && !o.reminded && this.t - o.readyAt > B.unsavedRemindAfter) {
        o.reminded = true;
        Dock.say(`💾 Don't forget to save <b>${o.name}</b>! Drag it from RAM to the SSD.`, { key: 'unsaved', prio: 2, cooldown: 10, mood: 'thinking' });
      }
    }
    const idle = this.lanes.find(l => l.phase === 'idle' && l.idleT > B.idleLaneAfter);
    if (idle && ready > 0) Dock.say(`Lane ${LANES[idle.i]} is idle while jobs are waiting — give it something to do!`, { key: 'idle', prio: 1, cooldown: 16, mood: 'thinking' });
    const lag = !this.tutorial && (this.jobs.some(j => j.late && j.state !== 'done') || ready > this.wave.queueLimit || this.patience < P.low);
    AppWin.update(lag);
    AppWin.status(this.tutorial ? 'ok' : this.patience < P.critical ? 'stall' : lag ? 'busy' : 'ok');
  },

  /* ---------- end states ---------- */
  complete() { if (this.done) return; this.done = true; this.running = false; this.emit('complete', this.summary()); },
  fail() { if (this.done) return; this.done = true; this.running = false; this.cancelDrag(); AppWin.status('stall'); this.emit('fail', this.summary()); },
  summary() {
    const s = this.stats;
    return { ...s, lost: { ...s.lost }, time: this.t, patience: this.patience,
      saved: this.outputs.filter(o => o.state === 'saved').length, total: this.outputs.length,
      finishedUnsaved: this.outputs.filter(o => ['ready', 'queued', 'writing'].includes(o.state)).map(o => o.name),
      unfinished: this.outputs.filter(o => o.state === 'building' || o.state === 'pending').map(o => o.name),
      savedNames: this.outputs.filter(o => o.state === 'saved').map(o => o.name),
      hitRate: (s.hits + s.misses) ? s.hits / (s.hits + s.misses) : 0 };
  },

  /* ================= rendering ================= */
  renderTile(i) {
    const j = this.rack[i]; const s = $(`#rack .slot[data-slot="${i}"]`); if (!s) return;
    if (!j) { s.innerHTML = ''; s.classList.add('empty'); return; }
    s.classList.remove('empty');
    const d = DATA[j.data];
    const est = (T.cacheLoad * this.hw.loadMul + j.time * this.hw.aluMul + T.writeBack * this.hw.loadMul);
    const tip = `${j.title}\nA batch of thousands of instructions. Sample ALU operation: ${d.v}${d.unit} × ${j.k} ${j.tpl.kName}\nNeeds: ${d.name} (RAM address ${d.addr}, ${d.lines} cache lines)\nIf cached: ~${est.toFixed(1)}s · If missed: ~${(est + T.ramFetch * this.wave.fetchScale * this.hw.ramMul).toFixed(1)}s\nPart of: ${j.out.name}`;
    s.innerHTML = `<div class="tile" data-drag="job" data-id="${j.id}" title="${tip}"><span class="grip"></span>
      <div class="t-top"><div class="t-title">${j.urgent ? '<span class="urg">URGENT</span> ' : ''}${j.title}</div>${ringHTML()}</div>
      <div class="t-data"><span class="dchip" style="--dc:${d.color}">${d.icon} ${d.tag}</span><span class="where"></span></div>
      <div class="t-foot"><span class="t-out"></span><span class="t-fin">★ FINISHES</span><span class="t-time">🧮 ${(j.time * this.hw.aluMul).toFixed(1)}s${j.long ? ' LONG' : ''}</span></div></div>`;
    this.renderTiles();
  },
  whereOf(data) {
    if (this.cache.some(c => c.data === data)) return ['hit', '⚡ CACHED'];
    if (this.inflight(data)) return ['coming', '⇢ ARRIVING'];
    return ['miss', '🐢 IN RAM'];
  },
  renderTiles() {
    this.rack.forEach((j, i) => {
      if (!j) return;
      const el = $(`#rack .slot[data-slot="${i}"] .tile`); if (!el) return;
      const [cls, txt] = this.whereOf(j.data);
      const w = el.querySelector('.where'); if (w.textContent !== txt) { w.className = 'where ' + cls; w.textContent = txt; }
      setRing(el.querySelector('.ring'), j, this.timersFrozen);
      const f = j.timing ? j.left / j.total : 1;
      el.classList.toggle('late', j.late);
      el.classList.toggle('urgent', !j.late && j.timing && f <= CONFIG.deadline.urgentFrac);
      const o = j.out, others = o.jobs.filter(x => x !== j && x.state !== 'done' && x.state !== 'lane');
      const outT = `→ ${o.name.replace('Paragraph ', '¶')} ${o.done}/${o.total}`;
      const oe = el.querySelector('.t-out'); if (oe.textContent !== outT) oe.textContent = outT;
      el.classList.toggle('finishes', others.length === 0);
    });
  },
  renderWaiting() {
    const n = this.waitQ.length, locked = this.waitQ.filter(j => j.after && j.after.state !== 'done').length;
    const w = $('#waiting');
    w.classList.toggle('zero', n === 0);
    w.innerHTML = `<span class="stack"></span><b>+${n}</b> waiting${locked ? ` <small>(🔒 ${locked} locked until another job finishes)</small>` : ''}`;
  },
  renderLane(l, full) {
    const el = $(`#lane-${l.i}`); if (!el) return;
    el.classList.toggle('busy', l.phase !== 'idle');
    const STEPS = '<ol class="steps"><li>① Find data</li><li>② Load registers</li><li>③ ALU calculates</li><li>④ Result → cache → RAM</li></ol>';
    if (full) {
      if (!l.job) {
        el.innerHTML = `<div class="lane-head">LANE ${LANES[l.i]} <span class="lane-state open">AVAILABLE</span></div><div class="lane-empty">Drop a job here</div><div class="lane-phase"></div>${STEPS}`;
        return;
      }
      const d = DATA[l.job.data];
      el.innerHTML = `<div class="lane-head">LANE ${LANES[l.i]} <span class="lane-state"></span>${ringHTML('mini')}</div>
        <div class="lane-socket"><div class="tile mini ${l.phase === 'done' ? 'done' : ''}"><div class="t-title">${l.job.title}</div>
        <div class="t-data"><span class="dchip" style="--dc:${d.color}">${d.icon} ${d.tag}</span></div></div></div>
        <div class="lane-phase"></div><div class="timeline"></div><div class="tl-legend"><span></span><span></span></div>${STEPS}`;
    }
    if (!l.job) return;
    setRing(el.querySelector('.ring'), l.job, this.timersFrozen);
    const order = { bus: 0, fetch: 0, share: 0, load: 1, compute: 2, store: 3, done: 4 };
    const cur = order[l.phase] ?? -1;
    const missed = l.hist.some(h => h.type === 'fetch' || h.type === 'bus');
    const lbl = [cur === 0 ? '① Not cached → fetch from RAM' : missed ? '① MISS → fetched from RAM' : '① HIT → found in cache', '② Load registers', '③ ALU calculates', '④ Result → cache → RAM'];
    el.querySelectorAll('.steps li').forEach((li, k) => {
      const cls = (k < cur || cur === 4 ? 'ok' : k === cur ? 'now' : '') + (k === 0 && missed ? ' miss' : '');
      if (li.className !== cls) li.className = cls;
      const t = (k < cur || cur === 4 ? '✓ ' : '') + lbl[k];
      if (li.textContent !== t) li.textContent = t;
    });
    const stEl = el.querySelector('.lane-state'), ph = el.querySelector('.lane-phase');
    const d = DATA[l.job.data];
    const labels = { bus: 'WAITING FOR BUS', fetch: 'FETCHING', share: 'FETCHING', load: 'LOADING REGS', compute: 'CALCULATING', store: 'WRITING BACK', done: 'DONE ✓' };
    const sc = 'lane-state ' + (l.phase === 'share' ? 'fetch' : l.phase);
    if (stEl.className !== sc) { stEl.className = sc; stEl.textContent = labels[l.phase] || ''; }
    let txt = '';
    if (l.phase === 'bus') txt = `⏳ Waiting for the memory bus…`;
    else if (l.phase === 'fetch' || l.phase === 'share') { const f = l.fetch; txt = `🐢 ${d.tag}: RAM → cache <span class="num">${fmt(f ? Math.max(0, f.dur - f.t) : 0)}</span>${l.phase === 'share' ? ' (shared)' : ''}`; }
    else if (l.phase === 'load') txt = `⚡ cache → register ${LANES[l.i]}`;
    else if (l.phase === 'compute') txt = `🧮 <span class="num">${d.v}${d.unit} × ${l.job.k}</span> ${l.job.tpl.kName} · <span class="num">${fmt(Math.max(0, l.dur - l.t))}</span>`;
    else if (l.phase === 'store') txt = `↩ result <span class="num">${l.job.result}</span> → cache, then written back to RAM`;
    else if (l.phase === 'done') txt = `✓ <span class="num">= ${l.job.result}</span> written back to RAM`;
    if (ph.innerHTML !== txt) ph.innerHTML = txt;
    const tl = el.querySelector('.timeline'); if (!tl) return;
    const SCALE = 100 / 10;
    if (tl.children.length !== l.hist.length) tl.innerHTML = l.hist.map(h => `<i class="${h.type}"><b></b></i>`).join('');
    let total = 0;
    l.hist.forEach((h, k) => {
      const node = tl.children[k];
      const live = k === l.hist.length - 1 && l.phase !== 'done';
      const dur = h.dur ?? (this.t - h.t0);
      node.style.width = clamp(dur * SCALE, 2, 100) + '%';
      node.firstChild.style.width = (live ? clamp((this.t - h.t0) / Math.max(dur, 0.001), 0, 1) : 1) * 100 + '%';
      total += dur;
    });
    const fetchT = l.hist.filter(h => h.type === 'fetch' || h.type === 'bus').reduce((a, h) => a + (h.dur ?? (this.t - h.t0)), 0);
    const leg = el.querySelector('.tl-legend');
    leg.children[0].textContent = fetchT ? `memory ${fmt(fetchT)}` : 'cache hit';
    leg.children[1].textContent = `total ${fmt(total)}`;
  },
  renderReg(i) {
    const l = this.lanes[i], el = $(`#reg-${i}`); if (!el) return;
    const r = l.reg;
    el.querySelector('.rval').textContent = r ? `${DATA[r.data].icon} ${r.v}${DATA[r.data].unit}` : '—';
    el.classList.toggle('on', l.phase === 'compute' || l.phase === 'load');
    el.classList.toggle('hit', l.phase === 'load' && l.how !== 'fill');
    el.classList.toggle('stale', !l.job);
  },
  renderCache() {
    const box = $('#cache-slots');
    const used = this.cache.filter(c => c.data);
    const lru = this.cache.length > 1 && used.length === this.cache.length ? this.cache.indexOf(used.slice().sort((a, b) => a.last - b.last)[0]) : -1;
    box.innerHTML = this.cache.map((c, i) => c.data
      ? `<div class="cslot full ${c.fresh ? 'new' : ''} ${c.reserved ? 'res' : ''}" data-i="${i}" data-drop="cache" style="--dc:${DATA[c.data].color}" title="Copies of ${DATA[c.data].name}: the ${DATA[c.data].lines} cache lines starting at RAM address ${DATA[c.data].addr}.${i === lru ? ' Least recently used: it will be evicted next.' : ''}">${i === lru ? '<span class="lru">LRU</span>' : ''}${c.pre ? '<span class="pre">🔮</span>' : ''}<span class="ci">${DATA[c.data].icon}</span><span class="cn">${DATA[c.data].tag}</span><span class="ca">${DATA[c.data].addr} · ${DATA[c.data].lines} lines</span></div>`
      : `<div class="cslot ${c.reserved ? 'res' : ''}" data-i="${i}" data-drop="cache"><span class="cn">${c.reserved ? 'incoming…' : 'empty'}</span></div>`).join('');
    this.cache.forEach(c => c.fresh = false);
    $('#cache-rate').textContent = (this.stats.hits + this.stats.misses) ? `hit rate ${Math.round(100 * this.stats.hits / (this.stats.hits + this.stats.misses))}%` : 'hit rate —';
    this.renderTiles();
  },
  renderOutputs() {
    const box = $('#ram-work');
    const vis = this.outputs.filter(o => o.state !== 'pending' && o.state !== 'saved');
    $$('.out', box).forEach(e => { if (!vis.some(o => o.id === e.dataset.id) && !e.classList.contains('gone')) { e.classList.add('gone'); setTimeout(() => e.remove(), 500); } });
    vis.forEach(o => {
      let e = box.querySelector(`.out[data-id="${o.id}"]`);
      if (!e) { e = document.createElement('div'); e.className = 'out'; e.dataset.id = o.id; box.appendChild(e); }
      const cls = 'out ' + o.state + (this.sel && this.sel.id === o.id ? ' sel' : '');
      if (e.className !== cls && !e.classList.contains('gone')) e.className = cls;
      if (o.state === 'ready') e.dataset.drag = 'out'; else delete e.dataset.drag;
      e.title = { building: 'Still being computed — its jobs write their results here in RAM.', ready: 'Finished but only in volatile RAM. Drag it to the SSD to save it!', queued: 'Queued in the write buffer — NOT saved yet.', writing: 'Being written to the SSD…' }[o.state] || '';
      e.innerHTML = `${o.state === 'ready' ? '<span class="handle"></span>' : ''}<span class="on">${this.app.outIcon} ${o.name}</span><span class="op">${o.jobs.length ? o.jobs.map(j => `<i class="${j.state === 'done' ? 'd' : ''}"></i>`).join('') : Array(o.total).fill('<i></i>').join('')}</span><span class="ost">${{ building: 'computing…', ready: '⇩ DRAG TO SSD', queued: 'IN QUEUE', writing: 'WRITING…' }[o.state]}</span>`;
    });
    $('#tray').classList.toggle('has-ready', vis.some(o => o.state === 'ready'));
    this.renderSSD();
  },
  renderSSD() {
    const c = this.ssd.cur, cur = $('#ssd-cur');
    cur.classList.toggle('busy', !!c);
    if (c) { const nm = c.outs.map(o => o.name).join(' + '); if (!cur.querySelector('.wbar')) cur.innerHTML = `<span class="wname"></span><span class="wbar"></span>`; cur.querySelector('.wname').textContent = `Writing ${nm}…`; }
    else cur.innerHTML = '<span>drop finished work here</span>';
    $('#ssd-q').innerHTML = this.hw.bufferCap ? `queue: ${this.ssd.q.map(o => o.name).join(', ') || 'empty'} (${this.ssd.q.length}/${this.hw.bufferCap})` : 'no write buffer';
    $$('#ssd-nand i').forEach((n, i) => n.classList.toggle('on', this.outputs[i]?.state === 'saved'));
  },
  renderHUD() {
    const segs = $$('#prog-segs .seg');
    this.outputs.forEach((o, i) => {
      const s = segs[i]; if (!s) return;
      const c = 'seg ' + ({ ready: 'ready', queued: 'ready', writing: 'writing', saved: 'saved' }[o.state] || '');
      if (s.className !== c) s.className = c;
      s.firstChild.style.width = (o.total ? 100 * o.done / o.total : 0) + '%';
    });
    $('#prog-label').textContent = `${this.outputs.filter(o => o.state === 'saved').length} / ${this.outputs.length}`;
    const p = Math.round(this.patience), P = CONFIG.patience;
    $('#pat-fill').style.width = this.patience + '%';
    $('#pat-val').textContent = p + '%';
    const hp = $('#hud-pat'); hp.classList.toggle('low', p <= P.low && p > P.critical); hp.classList.toggle('crit', p <= P.critical);
    const bl = this.backlog(), lim = this.wave.queueLimit;
    $('#queue-label').textContent = `${bl} ready · limit ${lim}`;
    $$('#queue-meter i').forEach((b, i) => { b.classList.toggle('on', i < bl && i < lim); b.classList.toggle('over', i < bl && i >= lim); });
    $('#queue-box').classList.toggle('over', bl > lim);
  },
  renderFrame() {
    this.lanes.forEach(l => { if (l.job) this.renderLane(l, false); });
    this.renderTiles();
    if (this.ssd.cur) { const bar = $('#ssd-cur .wbar'); if (bar) bar.style.width = (100 * this.ssd.cur.t / this.ssd.cur.dur) + '%'; }
    this.renderHUD();
    this.updateTransfers();
  },

  /* ================= transfers: packets riding lit routes ================= */
  boardPt(el, side) {
    const B = $('#board').getBoundingClientRect(), r = el.getBoundingClientRect();
    const x = { l: r.left, r: r.right, c: r.left + r.width / 2 }[side[0]] - B.left;
    const y = { t: r.top, b: r.bottom, c: r.top + r.height / 2 }[side[1]] - B.top;
    return [x, y];
  },
  routeBetween(a, b) {
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    let p1, p2;
    if (rb.right < ra.left + 8) { p1 = this.boardPt(a, 'lc'); p2 = this.boardPt(b, 'rc'); const mx = Math.round((p1[0] + p2[0]) / 2); return [p1, [mx, p1[1]], [mx, p2[1]], p2]; }
    if (rb.left > ra.right - 8) { p1 = this.boardPt(a, 'rc'); p2 = this.boardPt(b, 'lc'); const mx = Math.round((p1[0] + p2[0]) / 2); return [p1, [mx, p1[1]], [mx, p2[1]], p2]; }
    const down = rb.top > ra.bottom - 4;
    p1 = this.boardPt(a, down ? 'cb' : 'ct'); p2 = this.boardPt(b, down ? 'ct' : 'cb'); const my = Math.round((p1[1] + p2[1]) / 2);
    return [p1, [p1[0], my], [p2[0], my], p2];
  },
  transfer(from, to, label, cls, prog, color) {
    if (!from || !to || !from.offsetParent) return;
    const pts = this.routeBetween(from, to);
    const route = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    route.setAttribute('points', pts.map(p => p.join(',')).join(' '));
    route.setAttribute('class', 'route ' + cls);
    if (color) route.style.stroke = color;
    $('#traces').appendChild(route);
    const el = document.createElement('div'); el.className = 'packet ' + cls; el.textContent = label;
    if (color) el.style.setProperty('--dc', color);
    $('#packets').appendChild(el);
    const lens = []; let L = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); lens.push(l); L += l; }
    const tr = { el, route, pts, lens, L, prog };
    this.transfers.push(tr); this.placeTransfer(tr, 0);
    if (prog() < 0) { el.style.visibility = 'hidden'; route.style.visibility = 'hidden'; }
  },
  placeTransfer(tr, p) {
    let d = p * tr.L, i = 0;
    while (i < tr.lens.length - 1 && d > tr.lens[i]) { d -= tr.lens[i]; i++; }
    const a = tr.pts[i], b = tr.pts[i + 1], f = tr.lens[i] ? clamp(d / tr.lens[i], 0, 1) : 1;
    tr.el.style.left = (a[0] + (b[0] - a[0]) * f) + 'px'; tr.el.style.top = (a[1] + (b[1] - a[1]) * f) + 'px';
  },
  updateTransfers() {
    for (let k = this.transfers.length - 1; k >= 0; k--) {
      const tr = this.transfers[k], p = tr.prog();
      if (p >= 1) { tr.el.remove(); tr.route.remove(); this.transfers.splice(k, 1); continue; }
      const wait = p < 0; // second hop of a multi-hop transfer hasn't started yet
      tr.el.style.visibility = wait ? 'hidden' : ''; tr.route.style.visibility = wait ? 'hidden' : '';
      this.placeTransfer(tr, clamp(p, 0, 1));
    }
  },
  drawTraces() {
    if (!$('#board').offsetParent) return;
    const svg = $('#traces'), B = $('#board').getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${B.width} ${B.height}`);
    svg.querySelectorAll('.static').forEach(e => e.remove());
    const add = (pts, label) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'static');
      const pl = pts.map(p => p.join(',')).join(' ');
      g.innerHTML = `<polyline class="trace" points="${pl}"/><polyline class="trace-core" points="${pl}"/>` +
        [pts[0], pts[pts.length - 1]].map(p => `<rect class="pad" x="${p[0] - 5}" y="${p[1] - 5}" width="10" height="10"/>`).join('') +
        (label ? `<text class="trace-label" x="${pts[1][0] + 4}" y="${Math.max(pts[1][1], pts[2][1]) + 12}">${label}</text>` : '');
      svg.insertBefore(g, svg.firstChild);
    };
    add(this.routeBetween($('#ram'), $('#cache')), '');
    add(this.routeBetween($('#cache'), $('#regs')), '');
    add(this.routeBetween($('#tray'), $('#ssd')), '');
    add(this.routeBetween($('#jobs-zone'), $('#lanes')), '');
  },

  /* ================= feedback ================= */
  float(el, text, cls) {
    if (!el || !el.offsetParent) return;
    const B = $('#board').getBoundingClientRect(), r = el.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'float ' + cls; d.textContent = text;
    d.style.left = (r.left + r.width / 2 - B.left) + 'px'; d.style.top = (r.top - B.top + 6) + 'px';
    $('#packets').appendChild(d); setTimeout(() => d.remove(), 1450);
  },
  mistake(msg, el) {
    Dock.say('🚫 ' + msg, { key: 'err:' + msg, prio: 3, cooldown: 2, mood: 'thinking', time: 4.5 });
    if (el) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }
    return false;
  },

  /* ================= input: drag & click-to-select ================= */
  initInput() {
    const board = $('#board');
    board.addEventListener('pointerdown', e => {
      if (!this.running || this.paused || e.button !== 0) return;
      this.pd = { src: e.target.closest('[data-drag]'), x: e.clientX, y: e.clientY, target: e.target, drag: false };
    });
    window.addEventListener('pointermove', e => {
      const pd = this.pd; if (!pd) return;
      if (!pd.drag) { if (!pd.src || Math.hypot(e.clientX - pd.x, e.clientY - pd.y) < 6) return; this.beginDrag(pd, e); }
      this.moveDrag(e);
    });
    window.addEventListener('pointerup', e => { const pd = this.pd; if (!pd) return; this.pd = null; if (pd.drag) this.endDrag(e); else this.tap(pd.target); });
    window.addEventListener('pointercancel', () => this.cancelDrag());
  },
  itemOf(el) {
    if (el.dataset.drag === 'job') return { type: 'job', id: +el.dataset.id, obj: this.jobs.find(j => j.id === +el.dataset.id), el };
    if (el.dataset.drag === 'out') return { type: 'out', id: el.dataset.id, obj: this.outputs.find(o => o.id === el.dataset.id), el };
    return null;
  },
  hints(type, on) {
    $$('.drop-ok').forEach(x => x.classList.remove('drop-ok'));
    if (!on) return;
    if (type === 'job') this.lanes.forEach(l => { if (l.phase === 'idle' || l.phase === 'done') $(`#lane-${l.i}`)?.classList.add('drop-ok'); });
    if (type === 'out') $('#ssd').classList.add('drop-ok');
  },
  beginDrag(pd, e) {
    const it = this.itemOf(pd.src); if (!it || !it.obj) { this.pd = null; return; }
    pd.drag = true; pd.it = it; this.clearSel();
    const r = pd.src.getBoundingClientRect();
    const g = pd.src.cloneNode(true); g.classList.add('dragging'); g.classList.remove('sel'); g.removeAttribute('title');
    if (it.type === 'out') g.classList.add('tile');
    g.style.width = r.width + 'px';
    document.body.appendChild(g);
    pd.g = g; pd.ox = e.clientX - r.left; pd.oy = e.clientY - r.top;
    pd.src.classList.add('lifted');
    this.hints(it.type, true);
    Sound.sfx('pick');
    this.dragging = pd;
  },
  moveDrag(e) {
    const pd = this.dragging; if (!pd) return;
    pd.g.style.transform = `translate(${e.clientX - pd.ox}px,${e.clientY - pd.oy}px) rotate(-2deg)`;
    const t = this.dropAt(e.clientX, e.clientY);
    if (t !== pd.hover) { pd.hover?.classList.remove('drop-hover', 'drop-bad'); pd.hover = t; if (t) t.classList.add(this.compatible(pd.it, t) ? 'drop-hover' : 'drop-bad'); }
  },
  compatible(it, t) { const k = t.dataset.drop; return (it.type === 'job' && k === 'lane' && ['idle', 'done'].includes(this.lanes[+t.dataset.lane]?.phase)) || (it.type === 'out' && k === 'ssd'); },
  dropAt(x, y) { return document.elementFromPoint(x, y)?.closest('[data-drop]') || null; },
  endDrag(e) {
    const pd = this.dragging; this.dragging = null; if (!pd) return;
    pd.g.remove(); pd.src.classList.remove('lifted'); pd.hover?.classList.remove('drop-hover', 'drop-bad'); this.hints(null, false);
    const t = this.dropAt(e.clientX, e.clientY);
    if (t) this.drop(pd.it, t);
  },
  cancelDrag() {
    const pd = this.dragging; this.dragging = null; this.pd = null;
    if (pd) { pd.g?.remove(); pd.src?.classList.remove('lifted'); pd.hover?.classList.remove('drop-hover', 'drop-bad'); }
    this.hints(null, false);
  },
  tap(target) {
    const src = target.closest('[data-drag]'), dst = target.closest('[data-drop]');
    if (this.sel && dst) { const s = this.sel; this.clearSel(); this.drop(s, dst); return; }
    if (src) {
      const it = this.itemOf(src);
      if (this.sel && this.sel.el === src) { this.clearSel(); return; }
      this.clearSel(); this.sel = it; src.classList.add('sel'); this.hints(it.type, true); Sound.sfx('pick');
      return;
    }
    this.clearSel();
  },
  clearSel() { if (this.sel) this.sel.el.classList.remove('sel'); this.sel = null; this.hints(null, false); },
  drop(it, t) {
    if (!this.running || this.paused || !it.obj) return;
    if (this.dropFilter && !this.dropFilter(it, t)) return;
    const k = t.dataset.drop;
    if (it.type === 'job') {
      if (k === 'lane') return this.assign(it.obj, +t.dataset.lane);
      if (k === 'ssd') return this.mistake('This job needs to be processed before its output can be saved. Drop it into a CPU lane.', $('#ssd'));
      if (k === 'alu' || k === 'reg') return this.mistake('The ALU only works on operands already loaded into <b>registers</b>. Drop the job into a <b>lane</b> — the CPU loads the registers for you.', t);
      if (k === 'cache') return this.mistake('You can\'t fill the cache by hand — it fills itself when a lane needs data that isn\'t cached (a miss).', t);
    }
    if (it.type === 'out') {
      if (k === 'ssd') return this.saveOutput(it.obj);
      if (k === 'lane' || k === 'alu' || k === 'reg') return this.mistake('Saving a file doesn\'t need another calculation. The I/O system copies finished data from RAM to the <b>SSD</b>.', t);
      if (k === 'cache') return this.mistake('The cache is volatile, just like RAM. Only the <b>SSD</b> keeps work when the power is off.', t);
    }
  },
};
