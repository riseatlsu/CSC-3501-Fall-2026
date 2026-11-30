/* =========================================================
   helpers.js
   Small shared utilities (DOM lookup, saving to
   localStorage), plus the Fast-mode and sound settings.
   Sound effects are synthesized with the Web Audio API,
   so no audio files are needed.
   ========================================================= */
'use strict';

/* ---------- Helpers ---------- */
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* no storage */ } }
function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
const beltKey = (a, b) => [a, b].sort().join('-');
const P = (t) => `${PARTS[t].emoji} ${PARTS[t].name}`;

/* ---------- Settings: fast mode + sound ---------- */
let fast = load('cpuKitchenFast', false);
let soundOn = load('cpuKitchenSound', false);
function renderToggles() {
  $('btnFast').textContent = fast ? '⏩ Fast: on' : '⏩ Fast: off';
  $('btnFast').classList.toggle('on', fast);
  $('btnSound').textContent = soundOn ? '🔊' : '🔇';
  $('btnSound').setAttribute('aria-label', soundOn ? 'Sound on' : 'Sound off');
}
let audioCtx = null;
function sound(kind) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { step: [[660, .05]], slow: [[220, .18]], serve: [[784, .08], [1047, .12]], fail: [[200, .12], [150, .2]],
      win: [[523, .1], [659, .1], [784, .1], [1047, .25]], place: [[520, .06]], belt: [[880, .04]], start: [[440, .06], [660, .08]] }[kind] || [];
    let t = audioCtx.currentTime;
    notes.forEach(([f, d]) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = kind === 'fail' || kind === 'slow' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + d + .02); t += d * .9;
    });
  } catch (e) { /* no audio */ }
}
