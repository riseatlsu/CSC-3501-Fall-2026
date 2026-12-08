/* ==========================================================
   INSIDE THE COMPUTER — Bitsy, the pixel mascot
   - Bitsy.draw(canvas, mood): 16×16 sprite
     moods: happy · neutral · thinking · excited · worried · panicked · disappointed · sleepy
   - Bitsy.mount(canvas, mood): draw + blink + talk animation
   - Dock: the in-game speech panel with priorities, cooldowns and
     first-time-only tips. It never blocks input or needs dismissing.
   ========================================================== */
'use strict';
const Bitsy = (() => {
  const COL = { k: '#161b2e', w: '#e3e9ff', g: '#9aa6d6', s: '#0b1638', c: '#3df5ff', p: '#ff7ad9', y: '#ffd23f', b: '#5aa8ff', z: '#9b6bff', r: '#ff5d5d', G: '#62f08a' };
  const frame = [
    '.......yy.......', '.......kk.......', '..kkkkkkkkkkkk..', '.kwwwwwwwwwwwwk.', '.kwkkkkkkkkkkwk.',
    '.kwk________kwk.', '.kwk________kwk.', '.kwk________kwk.', '.kwk________kwk.', '.kwk________kwk.', '.kwk________kwk.',
    '.kwkkkkkkkkkkwk.', '.kwwwwwwwwwwGwk.', '..kkkkkkkkkkkk..', '......kggk......', '....kkkkkkkk....',
  ];
  // the 8×6 "screen face" (rows 5..10, cols 4..11)
  const FACES = {
    happy:        ['ssssssss', 'sccsscc s', 'sccssccs', 'pssssssp', 'scsssscs', 'ssccccss'],
    neutral:      ['ssssssss', 'sccssccs', 'sccssccs', 'pssssssp', 'ssssssss', 'ssccccss'],
    thinking:     ['ssssssss', 'ssccsscc', 'ssssssss', 'ssssssss', 'ssssssss', 'sssssccs'],
    excited:      ['ssssssss', 'cscssccs'.replace('cscs', 'scsc'), 'cscsscsc', 'pssssssp', 'sccccccs', 'ssccccss'],
    worried:      ['scsssscs', 'sccssccs', 'sccssccs', 'ssssssss', 'ssccccss', 'scsssscs'],
    panicked:     ['ssssssss', 'ccsssscc', 'ccsssscc', 'ssssssss', 'sccccccs', 'scscscss'],
    disappointed: ['ssssssss', 'ssssssss', 'sccssccs', 'ssssssss', 'ssccccss', 'scsssscs'],
    sleepy:       ['ssssssss', 'ssssssss', 'sccssccs', 'ssssssss', 'ssssssss', 'sssccsss'],
    talk:         ['ssssssss', 'sccssccs', 'sccssccs', 'pssssssp', 'sssccsss', 'sssccsss'],
    blink:        ['ssssssss', 'ssssssss', 'sccssccs', 'pssssssp', 'scsssscs', 'ssccccss'],
  };
  const fix = s => (s.replace(/\s/g, '') + 'ssssssss').slice(0, 8);
  function draw(cv, mood = 'happy', over = null) {
    if (!cv) return;
    const c = cv.getContext('2d'); c.clearRect(0, 0, 16, 16);
    const face = (FACES[over || mood] || FACES.happy).map(fix);
    const rows = frame.map((r, y) => (y >= 5 && y <= 10) ? r.replace('________', face[y - 5]) : r);
    rows.forEach((row, y) => [...row].forEach((ch, x) => { const col = COL[ch]; if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); } }));
    if (mood === 'panicked') { c.fillStyle = COL.b; c.fillRect(14, 4, 1, 2); c.fillRect(13, 6, 1, 1); }
    if (mood === 'sleepy') { c.fillStyle = COL.z; c.fillRect(13, 0, 2, 1); c.fillRect(14, 1, 1, 1); c.fillRect(13, 2, 2, 1); }
    if (mood === 'thinking') { c.fillStyle = COL.y; c.fillRect(14, 1, 1, 1); c.fillRect(15, 0, 1, 1); }
    if (mood === 'excited') { c.fillStyle = COL.y; c.fillRect(0, 2, 1, 1); c.fillRect(15, 3, 1, 1); c.fillRect(1, 0, 1, 1); }
  }
  // animated mount: blinking + optional talking for a few seconds
  const mounts = new Map();
  function mount(cv, mood = 'happy') {
    if (!cv) return;
    let m = mounts.get(cv);
    if (!m) {
      m = { mood, talkUntil: 0 };
      mounts.set(cv, m);
      m.blink = setInterval(() => { if (m.mood === 'sleepy' || performance.now() < m.talkUntil) return; draw(cv, m.mood, 'blink'); setTimeout(() => draw(cv, m.mood), 130); }, 3200 + Math.random() * 1800);
      m.talk = setInterval(() => { if (performance.now() < m.talkUntil) { m.open = !m.open; draw(cv, m.mood, m.open ? 'talk' : null); } }, 140);
    }
    m.mood = mood; draw(cv, mood);
    return { mood: v => { m.mood = v; draw(cv, v); }, talk: (ms = 1200) => { m.talkUntil = performance.now() + ms; } };
  }
  return { draw, mount, moods: Object.keys(FACES) };
})();

/* ---------- the in-game dock ---------- */
const Dock = (() => {
  let sprite = null, cur = null, hideT = 0, idleMood = 'happy';
  const lastSaid = {}, seen = new Set();
  let hintsOn = true;
  function init() {
    sprite = Bitsy.mount(document.getElementById('dock-bitsy'), 'happy');
    clear();
  }
  function reset() { for (const k in lastSaid) delete lastSaid[k]; seen.clear(); cur = null; clear(); }
  function clear() { const t = document.getElementById('dock-text'); if (t) { t.innerHTML = defaultText(); t.className = 'dock-text idle'; } document.getElementById('dock')?.classList.remove('warn', 'crit'); }
  function defaultText() { return idleMood === 'happy' ? 'Everything is running smoothly!' : idleMood === 'neutral' ? 'Keep the lanes busy…' : idleMood === 'worried' ? 'We\'re falling behind…' : 'Hurry — the user is about to give up!'; }
  /**
   * say(text, {key, prio 1-3, mood, cooldown, once})
   * prio 3 = critical warning / invalid action, 2 = warning / reminder, 1 = tip
   */
  function say(text, o = {}) {
    const prio = o.prio ?? 1, key = o.key || text;
    const now = performance.now() / 1000;
    if (prio < 2 && !hintsOn) return false;
    if (o.once && seen.has(key)) return false;
    if (lastSaid[key] && now - lastSaid[key] < (o.cooldown ?? CONFIG.bitsy.defaultCooldown)) return false;
    if (cur && now < cur.until && cur.prio > prio) return false;
    lastSaid[key] = now; if (o.once) seen.add(key);
    cur = { prio, until: now + (o.time ?? CONFIG.bitsy.showTime) };
    const t = document.getElementById('dock-text'); if (!t) return true;
    t.innerHTML = text; t.className = 'dock-text show p' + prio;
    const d = document.getElementById('dock'); d.classList.toggle('warn', prio === 2); d.classList.toggle('crit', prio === 3);
    sprite?.mood(o.mood || (prio === 3 ? 'panicked' : prio === 2 ? 'worried' : 'excited'));
    sprite?.talk(Math.min(2200, 400 + text.length * 25));
    if (prio >= 2) Sound.sfx(prio === 3 ? 'error' : 'tick');
    clearTimeout(hideT);
    hideT = setTimeout(() => { cur = null; sprite?.mood(idleMood); clear(); }, (o.time ?? CONFIG.bitsy.showTime) * 1000);
    return true;
  }
  function setIdleMood(m) { if (m === idleMood) return; idleMood = m; if (!cur) { sprite?.mood(m); clear(); } }
  return { init, reset, say, setIdleMood, set hints(v) { hintsOn = v; }, get hints() { return hintsOn; } };
})();
