/* ==========================================================
   INSIDE THE COMPUTER — pixel visuals
   - low-res motherboard background with faint signal pulses
   - square pixel particles
   - Bitsy mascot + menu chip sprites
   ========================================================== */
'use strict';
const FX = (() => {
  const P = 4; // size of one "pixel" in screen px
  const bg = document.getElementById('bg'), b = bg.getContext('2d');
  const fx = document.getElementById('fx'), f = fx.getContext('2d');
  let W, H, traces = [], pulses = [], stat, parts = [], motion = true;

  function build() {
    W = Math.max(1, Math.ceil(innerWidth / P)); H = Math.max(1, Math.ceil(innerHeight / P)); // never 0 (hidden/minimized window)
    bg.width = W; bg.height = H;
    fx.width = innerWidth; fx.height = innerHeight;
    stat = document.createElement('canvas'); stat.width = W; stat.height = H;
    const s = stat.getContext('2d');
    s.fillStyle = '#081c17'; s.fillRect(0, 0, W, H);
    // subtle board texture
    for (let i = 0; i < W * H / 40; i++) { s.fillStyle = Math.random() < 0.5 ? '#0a201b' : '#071a15'; s.fillRect(Math.random() * W | 0, Math.random() * H | 0, 1, 1); }
    traces = [];
    const n = Math.round(W * H / 260);
    for (let i = 0; i < n; i++) {
      let x = Math.random() * W | 0, y = Math.random() * H | 0;
      const pts = [[x, y]];
      let dir = Math.random() * 4 | 0;
      const segs = 2 + (Math.random() * 3 | 0);
      for (let k = 0; k < segs; k++) {
        const len = 4 + (Math.random() * 18 | 0);
        for (let j = 0; j < len; j++) {
          if (dir === 0) x++; else if (dir === 1) y++; else if (dir === 2) x--; else y--;
          if (k % 2 === 1 && j < 3) { if (dir % 2 === 0) y += (Math.random() < .5 ? 1 : -1) * 0; }
          pts.push([x, y]);
        }
        dir = (dir + (Math.random() < 0.5 ? 1 : 3)) % 4;
      }
      traces.push(pts);
      s.fillStyle = '#0e2f26';
      for (const [px, py] of pts) s.fillRect(px, py, 1, 1);
      s.fillStyle = '#4a3a16';
      for (const p of [pts[0], pts[pts.length - 1]]) s.fillRect(p[0] - 1, p[1] - 1, 3, 3);
      s.fillStyle = '#081c17';
      for (const p of [pts[0], pts[pts.length - 1]]) s.fillRect(p[0], p[1], 1, 1);
    }
    pulses = Array.from({ length: Math.min(26, traces.length) }, newPulse);
  }
  const newPulse = () => ({ tr: traces[Math.random() * traces.length | 0], i: 0, v: 8 + Math.random() * 14, d: 0, wait: Math.random() * 6 });

  /* ---------- particles (screen space) ---------- */
  function burst(x, y, color = '#62f08a', n = 16, spd = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (60 + Math.random() * 160) * spd;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.5 + Math.random() * 0.5, c: color, s: 4 + (Math.random() * 2 | 0) * 2 });
    }
  }
  function burstEl(el, color, n, spd) { if (!el) return; const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, color, n, spd); }
  function confetti() {
    const cs = ['#ffd23f', '#62f08a', '#5aa8ff', '#ff7ad9', '#ffb347'];
    for (let i = 0; i < 140; i++) parts.push({ x: Math.random() * innerWidth, y: -10 - Math.random() * 200, vx: (Math.random() - .5) * 60, vy: 60 + Math.random() * 120, life: 3 + Math.random() * 2, c: cs[i % 5], s: 8, g: 20 });
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    b.drawImage(stat, 0, 0);
    if (motion) for (const p of pulses) {
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.d += p.v * dt;
      const i = p.d | 0;
      if (i >= p.tr.length) { Object.assign(p, newPulse()); continue; }
      for (let k = 0; k < 3; k++) { const q = p.tr[i - k]; if (!q) break; b.fillStyle = k === 0 ? '#6ee6ad' : k === 1 ? '#289469' : '#185a43'; b.fillRect(q[0], q[1], 1, 1); }
    }
    f.clearRect(0, 0, fx.width, fx.height);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.vy += (p.g ?? 380) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      f.fillStyle = p.c; f.globalAlpha = Math.min(1, p.life * 3);
      f.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.s, p.s);
    }
    f.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  /* ---------- sprites ---------- */
  const BITSY = [
    '.......yy.......',
    '.......kk.......',
    '..kkkkkkkkkkkk..',
    '.kwwwwwwwwwwwwk.',
    '.kwkkkkkkkkkkwk.',
    '.kwksssssssskwk.',
    '.kwksccssccskwk.',
    '.kwksccssccskwk.',
    '.kwkpsssssspkwk.',
    '.kwkscsssscskwk.',
    '.kwkssccccsskwk.',
    '.kwkkkkkkkkkkwk.',
    '.kwwwwwwwwwwcwk.',
    '..kkkkkkkkkkkk..',
    '......kggk......',
    '....kkkkkkkk....',
  ];
  const BITSY_COL = { k: '#161b2e', w: '#e3e9ff', g: '#9aa6d6', s: '#0b1638', c: '#3df5ff', p: '#ff7ad9', y: '#ffd23f' };
  function drawBitsy(cv, mood) {
    const c = cv.getContext('2d'); c.clearRect(0, 0, 16, 16);
    cv.dataset.mood = mood || '';
    const rows = BITSY.slice();
    if (mood === 'sad') { rows[9] = '.kwkssccccsskwk.'; rows[10] = '.kwkscsssscskwk.'; }
    if (mood === 'wow') { rows[9] = '.kwk' + 'sssccsss' + 'kwk.'; rows[10] = '.kwk' + 'sssccsss' + 'kwk.'; }
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const col = BITSY_COL[ch];
      if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
    }));
  }
  function blinkLoop(cv) {
    setInterval(() => {
      const c = cv.getContext('2d');
      c.fillStyle = BITSY_COL.s; c.fillRect(5, 6, 6, 2); c.fillStyle = BITSY_COL.c; c.fillRect(5, 7, 2, 1); c.fillRect(9, 7, 2, 1);
      setTimeout(() => drawBitsy(cv, cv.dataset.mood), 140);
    }, 3800 + Math.random() * 1500);
  }
  function drawChip(cv, tt = 0) {
    const c = cv.getContext('2d'); const S = cv.width / 24;
    c.clearRect(0, 0, cv.width, cv.height);
    const px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x * S, y * S, w * S, h * S); };
    for (let i = 5; i < 19; i += 2) { px(i, 1, 1, 3, '#e8b84a'); px(i, 20, 1, 3, '#e8b84a'); px(1, i, 3, 1, '#e8b84a'); px(20, i, 3, 1, '#e8b84a'); }
    px(3, 3, 18, 18, '#08100d'); px(4, 4, 16, 16, '#2b313f'); px(4, 4, 16, 1, '#454e63'); px(4, 4, 1, 16, '#3a4255');
    px(8, 8, 8, 8, '#08100d');
    const glow = ['#185a43', '#289469', '#62f08a', '#2fae7c'][Math.floor(tt) % 4];
    px(9, 9, 6, 6, glow); px(10, 10, 4, 4, '#081c17'); px(11, 11, 2, 2, '#ffd23f');
    px(5, 17, 2, 2, '#e8b84a');
  }

  window.addEventListener('resize', build);
  build(); requestAnimationFrame(frame);
  return { burst, burstEl, confetti, drawBitsy, blinkLoop, drawChip, set motion(v) { motion = v; } };
})();
