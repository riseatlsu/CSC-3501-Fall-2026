/* ==========================================================
   INSIDE THE COMPUTER — hands-on tutorial (~2–3 minutes)
   One concept per step, only the relevant parts highlighted.
   The board is frozen while you read; timers stay off until
   they're introduced; you can't fail.
   ========================================================== */
'use strict';
const Tutorial = (() => {
  let i = 0, active = false, raf = 0, typer = 0, cancelWait = null, sprite = null, typing = false;
  const handles = [], custom = {};
  const J = (key, k, after = null) => ({ key, k, after, urgent: false });

  const steps = [
    { target: '#appwin', pos: 'bl', text: `Hi, I'm <b>Bitsy</b>! 👋 This is <b>Maya</b>, writing an essay on her computer. The computer is… <b>you</b>! Everything she does creates <b>jobs</b> for the hardware.` },
    { target: '#jobs-zone', pos: 'br', enter() { Engine.spawnBurst({ ev: 'Maya pasted a paragraph', out: 'Paragraph 1', jobs: [J('head', 14), J('cap', 20, 0), J('words', 9), J('kern', 8)] }); },
      text: `These are <b>ready jobs</b>. Each card shows the <b>data it needs</b> (🔤 FONT), <b>where that data is</b> (🐢 IN RAM or ⚡ CACHED) and a <b>timer ring</b>. 🔒 locked jobs unlock when another finishes.` },
    { target: ['#rack .slot[data-slot="0"]', '#lane-0'], pos: 'br', wait: 'startHead', done: () => jobState('head') !== 'rack', text: `Let's measure the heading. The CPU does the rest automatically once a job is in a lane.`, task: '👉 Drag "Measure heading width" into Lane A.' },
    { target: ['#ram', '#cache', '#lane-0'], pos: 'tl', wait: 'fetched', observe: true, after: '✓ The FONT data has arrived in the cache! Press <b>Next</b> when you\'re ready.', done: () => Engine.stats.misses > 0 && !Engine.bus.active.length, text: `The font isn't in the cache — a <b>cache miss</b>. Watch it travel from its <b>address</b> in RAM (0x4000) over the <b>memory bus</b> into the cache, in small chunks called <b>cache lines</b>. That's the slow part.`, task: '👀 Watch the FONT packet.' },
    { target: ['#regs', '#alu', '#lane-0'], pos: 'br', wait: 'headDone', observe: true, after: '✓ Calculated, stored in the cache, and written back to RAM! Press <b>Next</b> when you\'re ready.', done: () => jobState('head') === 'done', text: `Now the data is loaded into a <b>register</b>. The <b>ALU</b> can only calculate on register values. (One job = a batch of <b>thousands</b> of instructions; the ALU shows one sample.) The result goes into the <b>cache</b>, then is <b>written back</b> to RAM.`, task: '👀 Watch the register, the ALU, then the write-back.' },
    { target: ['#rack', '#cache'], pos: 'bc', wait: 'capDone', done: () => jobState('cap') === 'done', text: `The <b>caption</b> job just unlocked. It needs the <b>same font</b>, which is <b>still in the cache</b>. See its ⚡ CACHED badge?`, task: '👉 Run the caption job.' },
    { target: ['#lane-0', '#lane-1'], pos: 'tc', text: () => `Hear that quick tick? A <b>cache hit</b>: cache → registers took <b>${CONFIG.timing.cacheLoad}s</b> instead of a <b>${CONFIG.timing.ramFetch}s</b> RAM fetch. In a real computer the gap is even bigger: about <b>1 ns vs. 100 ns</b>! (The game squishes the gaps so you can play.)` },
    { target: ['#jobs-zone', '#lanes'], pos: 'br', wait: 'p1ready', done: () => Engine.outputs[0] && Engine.outputs[0].state !== 'building', text: `There are <b>two lanes</b> — like two CPU <b>cores</b>, each with its own registers & ALU, working in <b>parallel</b>. But they <b>share</b> one cache, and our tiny practice cache holds just <b>one</b> kind of data…`, task: '👉 Put the two remaining jobs into BOTH lanes.' },
    { target: '#lanes', pos: 'tc', text: () => Engine.stats.evictions ? `Did you see it? Fetching 📄 TEXT <b>evicted</b> 🔤 FONT, because the cache was full. Bigger caches evict less — that's an upgrade you can buy!` : `Both lanes worked at the same time. In real waves, many jobs compete for the same cache, so <b>evictions</b> happen — bigger caches help.` },
    { target: '#rack', pos: 'br', enter() { Engine.timersFrozen = false; Engine.spawnBurst({ ev: 'Maya typed more', out: 'Paragraph 2', jobs: [J('find', 8), J('wrap', 50)] }); },
      text: `In real waves the <b>timer rings count down</b>: green → yellow → <b>red</b> → <b>LATE</b>. The clock keeps running while a job waits for memory or calculates. Late jobs still count, but they annoy the user.` },
    { target: '#hud-pat', pos: 'bc', enter() { $('#hud-pat').style.visibility = 'visible'; }, text: `This is <b>Maya's patience</b>. Late jobs, too many waiting requests and unsaved work drain it; finishing jobs on time gives a little back. If it hits zero, she gives up on us!` },
    { target: ['#tray', '#appwin'], pos: 'tl', text: `<b>Paragraph 1</b> is finished! It sits in <b>RAM</b>, where active work lives — but RAM is <b>volatile</b>: it forgets everything without power. Maya sees it as "● unsaved".` },
    { target: ['#tray', '#ssd'], pos: 'tl', wait: 'p1saved', done: () => Engine.outputs[0]?.state === 'saved', text: `Saving copies finished data from RAM to the <b>SSD</b>, which keeps it even with the power off. It only counts once the write finishes. (Real SSDs are about <b>1,000× slower</b> than RAM!)`, task: '👉 Drag Paragraph 1 onto the SSD.' },
    { hidden: true, wait: 'picked', enter() { demoUpgrade(); }, text: '' },
    { pos: 'center', mood: 'excited', next: 'Finish ✔', text: `You're ready! 🎉 A run is <b>6 short waves</b> across 3 apps, with an upgrade after each. Balance <b>urgent</b> jobs, <b>cached</b> jobs and <b>finishing outputs</b> — and keep everyone patient! Curious how real hardware differs? Check the <b>Hardware Guide</b> in the menu.` },
  ];

  function demoUpgrade() {
    const pick = ['cache', 'ram', 'alu'].map(k => UPGRADES.find(u => u.key === k));
    const c = showModal({ mood: 'excited', wide: true, title: 'HARDWARE UPGRADES', html: `<p>After every wave you pick <b>one of three</b> upgrades, and it stays for the whole run. Each one fixes a different <b>bottleneck</b>. Pick one to try it:</p><div class="cards">${pick.map(u => cardHTML(u, 0, u.key === 'cache')).join('')}</div>`, buttons: [] });
    c.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => { Sound.sfx('upgrade'); hideModal(); mem.picked = b.dataset.pick; fire('picked'); }));
  }
  const mem = {};
  const jobState = k => Engine.jobs.find(j => j.key === k && j.out.name === 'Paragraph 1')?.state;
  function start() {
    active = true; i = 0;
    showScreen('game');
    Engine.start(TUTORIAL_WAVE, [], baseUpgrades(), { relaxed: true });
    Dock.reset();
    $('#hud-pat').style.visibility = 'hidden';
    Sound.music('game');
    handles.push(['jobDone', Engine.on('jobDone', j => { if (j.key === 'head') fire('headDone'); if (j.key === 'cap') fire('capDone'); })]);
    handles.push(['outputReady', Engine.on('outputReady', o => { if (o.name === 'Paragraph 1') fire('p1ready'); })]);
    handles.push(['saved', Engine.on('saved', o => { if (o.name === 'Paragraph 1') fire('p1saved'); })]);
    handles.push(['start', Engine.on('start', ({ job }) => { if (job.key === 'head') fire('startHead'); })]);
    handles.push(['fetched', Engine.on('fetched', () => fire('fetched'))]);
    sprite = Bitsy.mount($('#tut-bitsy'), 'happy');
    $('#tut').classList.add('on');
    show(); track();
  }
  function fire(e) { (custom[e] || []).slice().forEach(f => f()); }
  function waitFor(evt, fn) { const w = () => { custom[evt] = custom[evt].filter(x => x !== w); fn(); }; (custom[evt] ||= []).push(w); return () => { custom[evt] = (custom[evt] || []).filter(x => x !== w); }; }
  function show() {
    const s = steps[i];
    cancelWait?.(); cancelWait = null;
    $('#tut-box').style.visibility = s.hidden ? 'hidden' : 'visible';
    $('#tut-spot').style.visibility = s.hidden ? 'hidden' : 'visible';
    $('#tut-count').textContent = `${i + 1}/${steps.length}`;
    if (s.enter) s.enter();
    sprite.mood(s.mood || 'happy');
    type(typeof s.text === 'function' ? s.text() : s.text);
    const task = $('#tut-task'); task.textContent = s.task || ''; task.classList.toggle('show', !!s.task); task.classList.remove('done');
    const nb = $('#tut-next'); nb.style.display = s.wait ? 'none' : ''; nb.textContent = s.next || 'Next ▶';
    // freeze the board while reading; run it while the player acts / watches
    Engine.paused = !s.wait;
    $('#board').style.pointerEvents = s.wait ? '' : 'none';
    s.held = false;
    if (s.wait) {
      const proceed = () => {
        if (!(active && steps[i] === s)) return;
        if (s.observe) hold(s); // "watch" steps stop and wait for the player
        else afterRead(() => { if (active && steps[i] === s) next(); });
      };
      cancelWait = waitFor(s.wait, proceed);
      if (s.done && s.done()) setTimeout(() => fire(s.wait), 400); // condition already met (e.g. the player was quick)
    }
    place();
  }
  // freeze the board after a "watch" step's action finishes, and let the player continue at their own pace
  function hold(s) {
    s.held = true;
    Engine.paused = true;
    $('#board').style.pointerEvents = 'none';
    const task = $('#tut-task'); task.innerHTML = s.after || '✓ Done! Press <b>Next</b> when you\'re ready.'; task.classList.add('show', 'done');
    const nb = $('#tut-next'); nb.style.display = ''; nb.textContent = 'Next ▶';
    Sound.sfx('jobDone');
  }
  // auto-advance only after Bitsy has finished typing, plus a moment to read
  function afterRead(fn) { const check = () => typing ? setTimeout(check, 200) : setTimeout(fn, 1400); check(); }
  function rect(sel) {
    const list = Array.isArray(sel) ? sel : [sel];
    let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
    list.forEach(q => { const e = $(q); if (!e || !e.offsetParent) return; const k = e.getBoundingClientRect(); l = Math.min(l, k.left); t = Math.min(t, k.top); r = Math.max(r, k.right); b = Math.max(b, k.bottom); });
    return l > r ? null : { l: l - 6, t: t - 6, w: r - l + 12, h: b - t + 12 };
  }
  function place() {
    const s = steps[i]; if (!s) return;
    const sp = $('#tut-spot'), r = s.target ? rect(s.target) : null;
    if (r) { sp.classList.remove('none'); Object.assign(sp.style, { left: r.l + 'px', top: r.t + 'px', width: r.w + 'px', height: r.h + 'px' }); } else sp.classList.add('none');
    sp.classList.toggle('wait', !!s.wait && !s.held);
    const b = $('#tut-box'), W = innerWidth, H = innerHeight, bw = b.offsetWidth, bh = b.offsetHeight;
    const pos = { bl: [16, H - bh - 16], br: [W - bw - 16, H - bh - 16], bc: [(W - bw) / 2, H - bh - 16], tl: [16, 74], tc: [(W - bw) / 2, 74], center: [(W - bw) / 2, (H - bh) / 2] }[s.pos || 'center'];
    b.style.left = pos[0] + 'px'; b.style.top = pos[1] + 'px';
  }
  function track() { cancelAnimationFrame(raf); const f = () => { if (!active) return; place(); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
  function type(html) {
    clearInterval(typer);
    const el = $('#tut-text'); el.innerHTML = html;
    const nodes = []; const walk = n => n.childNodes.forEach(c => c.nodeType === 3 ? nodes.push([c, c.textContent]) : walk(c)); walk(el);
    nodes.forEach(([n]) => n.textContent = '');
    let k = 0, c = 0;
    typing = true;
    sprite.talk(Math.min(3000, html.length * 14));
    typer = setInterval(() => {
      for (let s = 0; s < 3; s++) {
        if (k >= nodes.length) { clearInterval(typer); typing = false; return; }
        const [n, full] = nodes[k]; n.textContent = full.slice(0, ++c);
        if (c >= full.length) { k++; c = 0; }
      }
      if (Math.random() < 0.25) Sound.sfx('talk');
    }, 16);
    el.onclick = () => { clearInterval(typer); typing = false; el.innerHTML = html; };
  }
  function next() { Sound.sfx('click'); i++; if (i >= steps.length) return finish(); show(); }
  function finish() {
    const p = loadPrefs(); p.tutorialDone = true; savePrefs(p);
    exit(true);
    showModal({ mood: 'excited', title: 'TUTORIAL COMPLETE! 🎓', html: '<p>You know the whole loop: <b>schedule</b> jobs, reuse the <b>cache</b>, beat the <b>timers</b>, keep the user <b>patient</b>, and <b>save</b> to the SSD.</p>',
      buttons: [{ label: 'Main menu', cls: 'ghost', action: () => toMenu() }, { label: '▶ START A RUN', cls: 'primary', action: () => { hideModal(); Run.new(); } }] });
    Engine.stop();
  }
  function exit(silent) {
    if (!active) return;
    active = false; cancelWait?.(); cancelWait = null;
    handles.splice(0).forEach(([e, h]) => Engine.off(e, h));
    for (const k in custom) delete custom[k];
    clearInterval(typer); cancelAnimationFrame(raf);
    $('#tut').classList.remove('on'); $('#board').style.pointerEvents = '';
    $('#hud-pat').style.visibility = '';
    if (!silent) toMenu();
  }
  $('#tut-next').addEventListener('click', next);
  $('#tut-skip').addEventListener('click', () => exit());
  window.addEventListener('keydown', e => { if (active && e.key === 'Enter' && (!steps[i].wait || steps[i].held)) next(); });
  return { start, exit, get active() { return active; } };
})();
