/* ==========================================================
   INSIDE THE COMPUTER — procedural audio (Web Audio, no files)
   Crisp & tactile SFX; the strongest sounds are saved for
   meaningful moments (output saved, stage clear).
   ========================================================== */
'use strict';
const Sound = (() => {
  let ctx = null, master, musicBus, sfxBus, echo, noiseBuf;
  const st = { music: 0.35, sfx: 0.75, muted: false };
  try { Object.assign(st, JSON.parse(localStorage.getItem('itc.audio') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('itc.audio', JSON.stringify(st)); } catch (e) {} };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    master = ctx.createGain(); master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); sfxBus = ctx.createGain(); musicBus.connect(master); sfxBus.connect(master);
    echo = ctx.createGain(); const d = ctx.createDelay(1); d.delayTime.value = 0.43; const fb = ctx.createGain(); fb.gain.value = 0.28;
    echo.connect(musicBus); echo.connect(d); d.connect(fb); fb.connect(d); const wet = ctx.createGain(); wet.gain.value = 0.35; d.connect(wet); wet.connect(musicBus);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    vol();
    if (want !== 'off') music(want);
  }
  function vol() {
    if (!ctx) return; const m = st.muted ? 0 : 1, t = ctx.currentTime;
    musicBus.gain.setTargetAtTime(st.music * m * 0.5, t, 0.05);
    sfxBus.gain.setTargetAtTime(st.sfx * m, t, 0.05);
  }
  function osc({ type = 'square', f = 440, f2 = 0, t = 0, dur = 0.1, vol = 0.1, a = 0.003, dest = null, lp = 0 }) {
    if (!ctx) return;
    const now = ctx.currentTime + Math.max(0, t);
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, now);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + a); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    let n = o; if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
    n.connect(g); g.connect(dest || sfxBus); o.start(now); o.stop(now + dur + 0.05);
  }
  function noise({ t = 0, dur = 0.05, vol = 0.2, type = 'highpass', f = 3000, q = 1, dest = null }) {
    if (!ctx) return;
    const now = ctx.currentTime + Math.max(0, t);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s.connect(fl); fl.connect(g); g.connect(dest || sfxBus); s.start(now, Math.random() * 0.5); s.stop(now + dur + 0.02);
  }
  const SFX = {
    pick() { noise({ dur: 0.025, vol: 0.35, type: 'bandpass', f: 2600, q: 2 }); osc({ type: 'square', f: 1400, dur: 0.02, vol: 0.04 }); },
    snap() { noise({ dur: 0.04, vol: 0.45, type: 'bandpass', f: 1500, q: 1.5 }); osc({ type: 'triangle', f: 220, f2: 110, dur: 0.08, vol: 0.25 }); noise({ t: 0.03, dur: 0.02, vol: 0.2, type: 'highpass', f: 5000 }); },
    hit() { osc({ type: 'square', f: 1760, dur: 0.04, vol: 0.07, lp: 6000 }); osc({ type: 'square', f: 2640, t: 0.04, dur: 0.05, vol: 0.05, lp: 6000 }); },
    reuse() { osc({ type: 'square', f: 1760, dur: 0.04, vol: 0.06 }); osc({ type: 'square', f: 2349, t: 0.05, dur: 0.04, vol: 0.06 }); osc({ type: 'square', f: 3136, t: 0.1, dur: 0.07, vol: 0.05 }); },
    miss() { osc({ type: 'triangle', f: 180, f2: 140, dur: 0.18, vol: 0.12 }); noise({ dur: 0.12, vol: 0.05, type: 'lowpass', f: 600 }); },
    fetched() { osc({ type: 'triangle', f: 660, dur: 0.06, vol: 0.08 }); },
    evict() { noise({ dur: 0.18, vol: 0.07, type: 'bandpass', f: 900, q: 3 }); },
    compute() { osc({ type: 'square', f: 523, dur: 0.03, vol: 0.03, lp: 3000 }); },
    jobDone() { osc({ type: 'triangle', f: 988, dur: 0.07, vol: 0.09 }); osc({ type: 'triangle', f: 1319, t: 0.06, dur: 0.1, vol: 0.08 }); },
    outputReady() { [784, 988, 1175].forEach((f, i) => osc({ type: 'square', f, t: i * 0.06, dur: 0.1, vol: 0.06, lp: 4000 })); },
    writeStart() { noise({ dur: 0.3, vol: 0.06, type: 'bandpass', f: 1800, q: 4 }); },
    writeDone() { // two-part mechanical: clack ... clunk + small chime
      noise({ dur: 0.03, vol: 0.5, type: 'bandpass', f: 3000, q: 2 }); osc({ type: 'square', f: 300, f2: 200, dur: 0.05, vol: 0.12, lp: 2000 });
      noise({ t: 0.12, dur: 0.06, vol: 0.5, type: 'bandpass', f: 900, q: 1.5 }); osc({ type: 'triangle', t: 0.12, f: 130, f2: 70, dur: 0.14, vol: 0.3 });
      osc({ type: 'triangle', f: 1568, t: 0.26, dur: 0.25, vol: 0.07 }); osc({ type: 'triangle', f: 2093, t: 0.32, dur: 0.3, vol: 0.05 });
    },
    burst() { osc({ type: 'sine', f: 880, dur: 0.12, vol: 0.08 }); osc({ type: 'sine', f: 1320, t: 0.09, dur: 0.16, vol: 0.06 }); },
    error() { osc({ type: 'square', f: 140, dur: 0.12, vol: 0.09, lp: 900 }); osc({ type: 'square', f: 110, t: 0.08, dur: 0.12, vol: 0.08, lp: 800 }); },
    warn() { osc({ type: 'square', f: 660, dur: 0.12, vol: 0.06, lp: 2500 }); osc({ type: 'square', f: 494, t: 0.15, dur: 0.16, vol: 0.06, lp: 2500 }); },
    tick() { osc({ type: 'square', f: 1000, dur: 0.025, vol: 0.035, lp: 3000 }); },
    stall() { osc({ type: 'sawtooth', f: 400, f2: 40, dur: 1.1, vol: 0.18, lp: 1500 }); noise({ dur: 0.4, vol: 0.12, type: 'lowpass', f: 500 }); },
    clear() { [523, 659, 784, 1047, 1319].forEach((f, i) => osc({ type: 'square', f, t: i * 0.09, dur: 0.18, vol: 0.07, lp: 4500 })); [262, 330, 392].forEach(f => osc({ type: 'triangle', f, t: 0.45, dur: 1.0, vol: 0.08 })); },
    upgrade() { [659, 988, 1319].forEach((f, i) => osc({ type: 'triangle', f, t: i * 0.07, dur: 0.2, vol: 0.1 })); },
    click() { noise({ dur: 0.015, vol: 0.2, type: 'bandpass', f: 3500, q: 2 }); },
    talk() { osc({ type: 'square', f: 600 + Math.random() * 300, dur: 0.025, vol: 0.018, lp: 2000 }); },
  };
  function sfx(n) { if (!ctx || st.muted) return; try { SFX[n] && SFX[n](); } catch (e) {} }

  /* ---- gentle chiptune loop (low volume, no constant beeping) ---- */
  const BPM = 92, STEP = 60 / BPM / 4;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const PROG = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]]; // Dm Bb C A
  let mode = 'off', want = 'off', step = 0, nextT = 0, timer = null;
  function music(m) {
    want = m; if (!ctx) return; mode = m;
    if (m === 'off') { if (timer) { clearInterval(timer); timer = null; } return; }
    if (!timer) { step = 0; nextT = ctx.currentTime + 0.05; timer = setInterval(sched, 25); }
  }
  function sched() {
    if (nextT < ctx.currentTime - 0.5) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.12) { play(step, nextT - ctx.currentTime); nextT += STEP; step = (step + 1) % 128; }
  }
  function play(s, t) {
    const bar = Math.floor(s / 16) % 4, pos = s % 16, ch = PROG[bar], M = musicBus;
    if (pos % 4 === 0) osc({ type: 'triangle', f: mtof(ch[0] - 12), t, dur: STEP * 3.5, vol: 0.13, dest: M });
    const arp = [ch[1], ch[2], ch[3], ch[2] + 12];
    if (pos % 2 === 0 || mode === 'tense') osc({ type: 'square', f: mtof(arp[(pos / 2 | 0) % 4] + (mode === 'menu' ? 0 : 12)), t, dur: STEP * 0.7, vol: 0.025, lp: 2200, dest: echo });
    if (mode !== 'menu') {
      if (pos === 0 || pos === 8 || (mode === 'tense' && pos === 12)) osc({ type: 'sine', f: 120, f2: 45, t, dur: 0.18, vol: 0.28, dest: M });
      if (pos === 4 || pos === 12) noise({ t, dur: 0.06, vol: 0.06, type: 'bandpass', f: 2200, dest: M });
      if (pos % 2 === 1 && mode === 'tense') noise({ t, dur: 0.02, vol: 0.03, type: 'highpass', f: 8000, dest: M });
    }
    if (pos === 0 && s % 32 === 0) ch.slice(1).forEach(n => osc({ type: 'triangle', f: mtof(n), t, dur: STEP * 14, vol: 0.018, a: 0.3, dest: M }));
  }
  document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });
  return {
    init, sfx, music, get settings() { return st; },
    setMusic(v) { st.music = v; vol(); save(); }, setSfx(v) { st.sfx = v; vol(); save(); },
    toggleMute() { st.muted = !st.muted; vol(); save(); return st.muted; },
  };
})();
