/* ==========================================================
   INSIDE THE COMPUTER — the outside user's application window
   Essay page · pixel-art island · treasure-chest export preview
   ========================================================== */
'use strict';
const AppWin = (() => {
  const body = () => document.getElementById('aw-body');
  let stage = null, outs = [], cv = null, legend = null;

  /* ---------- pixel pictures: (x,y) -> [region, color] ---------- */
  const SKY = ['#2b1d5a', '#3d2168', '#572873', '#7a2f7a', '#a53a72', '#cf4f66', '#e8685a', '#f58f55', '#f9b862', '#fcd77f', '#fde7a6'];
  const BIRDS = [[4, 6], [5, 5], [6, 6], [8, 4], [9, 3], [10, 4], [15, 7], [16, 6], [17, 7]];
  function island(x, y) {
    if (BIRDS.some(([a, b]) => a === x && b === y)) return ['Birds', '#2a1d3a'];
    const leaves = [[13, 6], [12, 6], [11, 7], [10, 8], [14, 6], [15, 6], [16, 7], [17, 8], [9, 9], [18, 9], [13, 5], [12, 7], [14, 7], [11, 8], [16, 8], [13, 7]];
    if (leaves.some(([a, b]) => a === x && b === y)) return ['Leaves', (x + y) % 3 ? '#3fbf4f' : '#2a8a3a'];
    if (y >= 7 && y <= 15 && (x === 13 || (x === 14 && y > 11))) return ['Trunk', y % 2 ? '#7a4a22' : '#5c3518'];
    const ix = (x - 13) / 10, iy = (y - 17) / 3.2;
    if (y >= 14 && ix * ix + iy * iy <= 1) return ['Island', y >= 17 ? '#c99a52' : '#e8c27a'];
    const dx = x - 30, dy = y - 6;
    if (dx * dx + dy * dy <= 10 && y < 11) return ['Sun', dx * dx + dy * dy <= 4 ? '#fff6b0' : '#ffd23f'];
    const c1 = ((x - 8) / 4) ** 2 + ((y - 3.5) / 1.3) ** 2 <= 1, c2 = ((x - 21) / 3.5) ** 2 + ((y - 2.5) / 1.1) ** 2 <= 1;
    if (c1 || c2) return ['Clouds', (c1 && y >= 4) || (c2 && y >= 3) ? '#f2a8bd' : '#ffe0ea'];
    if (y >= 11) {
      if ((x * 3 + y * 5) % 9 === 0) return ['Waves', '#bfe6ff'];
      if ((x + y * 2) % 11 === 0) return ['Waves', '#7cc3ff'];
      if (y <= 15 && x >= 27 && x <= 33 && (x + y) % 2 === 0 && Math.abs(x - 30) <= 4 - (y - 11) / 2) return ['Glint', y === 11 ? '#ffe08a' : '#ffcf7a'];
      return ['Sea', y < 14 ? '#2f74c0' : y < 17 ? '#235fa6' : '#1a4a88'];
    }
    return ['Sky', SKY[Math.min(SKY.length - 1, y)]];
  }
  function chest(x, y) {
    const inBox = x >= 11 && x <= 28 && y >= 4 && y <= 17;
    if (x >= 15 && x <= 24 && y >= 1 && y <= 3) return ['Gold', (x + y) % 3 ? '#ffd23f' : '#fff3a0'];
    if (!inBox) return [null, null];
    if (x >= 18 && x <= 21 && y >= 8 && y <= 11) return ['Lock', (y === 8 || y === 11 || x === 18 || x === 21) ? '#a87a22' : (x === 19 && y === 10 ? '#1a1a1a' : '#e8c060')];
    if ((x === 12 || x === 13 || x === 26 || x === 27) && y >= 8 && y <= 10) return ['Hinges', y === 9 ? '#aab2bd' : '#5d6570'];
    if (x === 11 || x === 28 || y === 4 || y === 17 || y === 9) return ['Outline', '#2a1608'];
    if (x === 14 || x === 15 || x === 24 || x === 25) return ['Bands', y % 3 === 0 ? '#c9d2dc' : '#8f9aa8'];
    if ((y === 5 || y === 6) && (x === 17 || x === 22 || (y === 5 && (x === 16 || x === 23)))) return ['Shine', '#ffe1b0'];
    if (y < 9) return ['Lid', y === 5 ? '#b06a32' : '#8f5226'];
    return ['Base', y % 3 === 0 ? '#6e3d1c' : '#80481f'];
  }
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) % 1000 / 1000;

  function setup(st, outputs) {
    stage = st; outs = outputs;
    const b = body(); b.innerHTML = ''; b.classList.remove('pic');
    document.getElementById('aw-title').textContent = st.app;
    if (st.id === 'essay') {
      const wrap = document.createElement('div'); wrap.className = 'essay'; wrap.id = 'essay';
      wrap.innerHTML = outputs.map((o, i) => `<div class="ep" data-i="${i}"><div class="h"></div><div class="l"></div><div class="l"></div><div class="l"></div>
        <div class="fill"><div class="ink"><div class="h"></div><div class="l"></div><div class="l"></div><div class="l"></div></div></div><span class="mark"></span><span class="cursor"></span></div>`).join('');
      b.appendChild(wrap);
      cv = null;
    } else {
      b.classList.add('pic');
      cv = document.createElement('canvas'); cv.width = 40; cv.height = 20;
      b.appendChild(cv);
      legend = document.createElement('div'); legend.className = 'pic-legend';
      b.appendChild(legend);
    }
    update();
  }
  function frac(o) { return o.state === 'pending' ? 0 : o.total ? o.done / o.total : 0; }
  function markText(o) {
    return { pending: '', building: `${o.done}/${o.total}`, ready: '● unsaved', queued: '● saving', writing: '● saving', saved: '✓ Saved' }[o.state];
  }
  function update(lag) {
    if (!stage) return;
    body().classList.toggle('lag', !!lag);
    if (stage.id === 'essay') {
      const eps = document.querySelectorAll('#essay .ep');
      let cur = -1; outs.forEach((o, i) => { if (o.state !== 'pending') cur = i; });
      outs.forEach((o, i) => {
        const e = eps[i]; if (!e) return;
        e.className = 'ep ' + (o.state === 'pending' ? '' : 'arrived ') + ({ building: 'building', ready: 'ready', queued: 'ready', writing: 'ready', saved: 'saved' }[o.state] || '') + (i === cur ? ' cur' : '');
        e.querySelector('.ink').style.width = (o.state === 'pending' ? 0 : Math.max(8, frac(o) * 100)) + '%';
        const m = e.querySelector('.mark'); m.textContent = markText(o) || ''; m.style.display = o.state === 'pending' || o.state === 'building' ? 'none' : '';
      });
      document.getElementById('essay')?.classList.toggle('lagging', !!lag);
      return;
    }
    const c = cv.getContext('2d');
    const fn = stage.id === 'pixel' ? island : chest;
    const byName = Object.fromEntries(outs.map(o => [o.region, o]));
    for (let y = 0; y < 20; y++) for (let x = 0; x < 40; x++) {
      const [reg, col] = fn(x, y);
      const o = reg && byName[reg];
      let show = false;
      if (o && o.state !== 'pending') show = o.state !== 'building' || hash(x, y) < frac(o);
      c.fillStyle = show ? col : ((x + y) % 2 ? '#e9e6dc' : '#dcd8cc');
      c.fillRect(x, y, 1, 1);
    }
    legend.innerHTML = '<b style="grid-column:1/-1;font-size:9.5px">✓ saved · ● in RAM</b>' + outs.map(o => {
      const t = { pending: '', building: `${o.done}/${o.total}`, ready: '●', queued: '●', writing: '●', saved: '✓' }[o.state];
      const bgc = o.state === 'saved' ? '#62f08a' : (o.state === 'ready' || o.state === 'queued' || o.state === 'writing') ? '#ffd23f' : o.state === 'building' ? '#bfe0ff' : '#eee';
      return `<span style="background:${bgc};border:2px solid #222;padding:0 4px;opacity:${o.state === 'pending' ? .45 : 1}">${o.region}${t ? ' ' + t : ''}</span>`;
    }).join('');
  }
  function event(text) {
    const b = body(); b.querySelector('.aw-event')?.remove();
    const e = document.createElement('div'); e.className = 'aw-event'; e.textContent = '✎ ' + text; b.appendChild(e);
  }
  function status(level) {
    const s = document.getElementById('aw-status');
    s.className = 'aw-status ' + (level === 'ok' ? '' : level);
    s.textContent = { ok: 'Ready', busy: 'Busy…', stall: 'Not responding' }[level];
  }
  return { setup, update, event, status, island, chest };
})();
