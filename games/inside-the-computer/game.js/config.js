/* ==========================================================
   INSIDE THE COMPUTER — central configuration
   Every balancing number lives in this file: timings, deadlines,
   patience, waves & difficulty, workloads, upgrades, Bitsy hints.
   ========================================================== */
'use strict';

/* ---------- seeded randomness (a run's workload is reproducible from its seed) ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rInt = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
const rPick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
function rShuffle(rng, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const CONFIG = {
  /* base hardware timings (seconds, before upgrades & wave scaling) */
  timing: {
    ramFetch: 3.0,     // RAM -> cache over one memory channel (cache MISS)
    cacheLoad: 0.6,    // cache -> registers (cache HIT path)
    writeBack: 0.6,    // ALU result -> cache line -> written back to RAM
    aluScale: 1.8,     // multiplier on every job template's ALU time
    ssdWrite: 2.4,     // one output RAM -> SSD
    doneLinger: 0.35,  // lane shows "done" briefly before freeing
  },
  /* job deadlines: generous enough to survive a cache miss, tight enough to force choices */
  deadline: {
    reaction: 5,        // seconds added for the player to notice & drag a job
    urgentSlack: 3.5,   // urgent jobs: (worst-case time × 1.15) + this
    minimum: 8,
    warnFrac: 0.5,      // ring turns yellow
    urgentFrac: 0.25,   // ring turns red
    relaxedMul: 1.7,    // relaxed/practice mode
  },
  /* the outside user's patience (the only "health bar") */
  patience: {
    start: 100,
    latePenalty: 6,          // one-time hit when a job goes late
    lateDrainPerSec: 0.5,    // per late job still unresolved…
    lateDrainCap: 1.5,       // …but never more than this per second
    backlogDrainPerJob: 0.4, // per ready job above the wave's queue limit, per second
    unsavedGrace: 10,        // finished work may sit unsaved this long…
    unsavedDrainPerSec: 0.5, // …then the user (waiting on "Save") gets annoyed
    onTimeRecover: 1.2,      // small reward per on-time job
    waveRecoverCap: 15,      // max patience regained from jobs within one wave
    betweenWaves: 15,        // breather between waves
    low: 40, critical: 20,   // Bitsy warnings & app "Not responding" look
    relaxedFloor: 15,        // relaxed mode never drops below this
  },
  /* Bitsy hint system */
  bitsy: {
    showTime: 4.6,           // seconds a message stays up
    defaultCooldown: 16,
    idleLaneAfter: 3.5,      // lane idle while jobs wait
    unsavedRemindAfter: 5,
  },
  /* scheduler limits */
  maxRack: 6,
  /* prefetcher only evicts cache entries unused for at least this long (s) */
  prefetchIdle: 5,
};

/* ---------- applications & users ---------- */
const APPS = {
  essay:  { id: 'essay',  name: 'Essay Writer', title: 'Docs — my_essay.txt',     user: 'Maya', userIcon: '🧑‍🎓', role: 'writer', outWord: 'Paragraph', outIcon: '📝', color: '#5aa8ff' },
  pixel:  { id: 'pixel',  name: 'Pixel Art',    title: 'PixelPaint — island.png', user: 'Leo',  userIcon: '🧑‍🎨', role: 'artist', outWord: 'Region',    outIcon: '🖼️', color: '#ff8a5c' },
  export: { id: 'export', name: 'Asset Export', title: 'AssetForge — chest.asset',user: 'Leo',  userIcon: '🧑‍💻', role: 'artist', outWord: 'Segment',   outIcon: '📦', color: '#b48cff' },
};

/* ---------- data the jobs need (always in RAM; cached copies are faster) ---------- */
// color + tag + icon are the SAME everywhere: job card, RAM row, cache slot, packet.
const DATA = {
  font:   { name: 'Font data',      icon: '🔤', tag: 'FONT',    color: '#ffd23f', v: 9,  unit: 'px', opName: 'glyph width' },
  text:   { name: 'Paragraph text', icon: '📄', tag: 'TEXT',    color: '#7ee0ff', v: 12, unit: 'w',  opName: 'words / line' },
  dict:   { name: 'Dictionary',     icon: '📖', tag: 'DICT',    color: '#ff9f6b', v: 3,  unit: '',   opName: 'lookups / word' },
  sunset: { name: 'Sunset palette', icon: '🌅', tag: 'SUNSET',  color: '#ff8a5c', v: 8,  unit: '',   opName: 'colors' },
  ocean:  { name: 'Ocean palette',  icon: '🌊', tag: 'OCEAN',   color: '#4fa3ff', v: 6,  unit: '',   opName: 'colors' },
  brush:  { name: 'Brush shape',    icon: '🖌️', tag: 'BRUSH',   color: '#c792ff', v: 4,  unit: 'px', opName: 'brush px' },
  leaf:   { name: 'Leaf stamp',     icon: '🍃', tag: 'LEAF',    color: '#7dff8a', v: 5,  unit: 'px', opName: 'stamp px' },
  mesh:   { name: 'Mesh data',      icon: '🧊', tag: 'MESH',    color: '#8fe3ff', v: 24, unit: '',   opName: 'vertices' },
  tex:    { name: 'Texture',        icon: '🧱', tag: 'TEXTURE', color: '#ffb86b', v: 16, unit: '',   opName: 'tiles' },
  codec:  { name: 'Codec table',    icon: '🗜️', tag: 'CODEC',   color: '#e0e0e0', v: 4,  unit: ':1', opName: 'ratio' },
  pal:    { name: 'Color palette',  icon: '🎨', tag: 'PALETTE', color: '#ff7ad9', v: 16, unit: '',   opName: 'colors' },
};

// where each kind of data lives in RAM, and how many 64-byte cache lines it spans
// (one cache slot in the game stands for all the lines of one kind of data)
const ADDR = { font: ['0x4000', 32], text: ['0x5000', 48], dict: ['0x6000', 64], sunset: ['0x7000', 16], ocean: ['0x7400', 16], brush: ['0x7800', 8], leaf: ['0x7A00', 8],
  mesh: ['0xA000', 96], tex: ['0xB000', 128], codec: ['0xC000', 24], pal: ['0xC800', 16] };
for (const k in ADDR) { DATA[k].addr = ADDR[k][0]; DATA[k].lines = ADDR[k][1]; }
// real-world speeds shown next to the game's (squished) timings
const REAL = { alu: '~0.3 ns', cache: '~1–40 ns', ram: '~100 ns', ssd: '~20–100 µs' };

/* ---------- job templates (time = base ALU seconds; ALU computes v × k) ----------
   A job stands for a batch of thousands of real instructions; v × k is one sample operation. */
const JOBS = {
  head:  { title: 'Measure heading width', data: 'font', time: 1.6, k: [10, 22], kName: 'chars' },
  cap:   { title: 'Measure caption width', data: 'font', time: 1.4, k: [14, 30], kName: 'chars' },
  wrap:  { title: 'Wrap paragraph lines',  data: 'font', time: 2.2, k: [40, 70], kName: 'chars' },
  kern:  { title: 'Kern title letters',    data: 'font', time: 1.3, k: [6, 14],  kName: 'pairs' },
  words: { title: 'Count paragraph words', data: 'text', time: 1.9, k: [6, 14],  kName: 'lines' },
  find:  { title: "Find & replace 'teh'",  data: 'text', time: 1.6, k: [6, 12],  kName: 'lines' },
  spell: { title: 'Spell-check paragraph', data: 'dict', time: 2.4, k: [60, 140], kName: 'words' },
  syn:   { title: 'Suggest a synonym',     data: 'dict', time: 1.4, k: [4, 9],   kName: 'words' },
  skyFill: { title: 'Fill sky gradient',   data: 'sunset', time: 2.0, k: [40, 64], kName: 'px rows' },
  cloud:   { title: 'Shade clouds',        data: 'sunset', time: 1.6, k: [12, 24], kName: 'px' },
  dither:  { title: 'Dither the horizon',  data: 'ocean',  time: 1.7, k: [16, 32], kName: 'px' },
  sunDisc: { title: 'Paint sun disc',      data: 'sunset', time: 1.5, k: [9, 16],  kName: 'px' },
  rays:    { title: 'Brush sun rays',      data: 'brush',  time: 1.6, k: [6, 12],  kName: 'strokes' },
  sunGlow: { title: 'Add sun glow',        data: 'sunset', time: 1.3, k: [8, 14],  kName: 'px' },
  glint:   { title: 'Add sun glint',       data: 'sunset', time: 1.2, k: [4, 10],  kName: 'px' },
  puff:    { title: 'Paint cloud puffs',   data: 'sunset', time: 1.5, k: [8, 16],  kName: 'px' },
  cloudSh: { title: 'Shade cloud bottoms', data: 'ocean',  time: 1.3, k: [6, 12],  kName: 'px' },
  water:   { title: 'Fill water',          data: 'ocean',  time: 2.1, k: [48, 80], kName: 'px rows' },
  reflect: { title: 'Reflect the sun',     data: 'sunset', time: 1.6, k: [8, 16],  kName: 'px' },
  ripple:  { title: 'Ripple pass',         data: 'ocean',  time: 1.4, k: [10, 20], kName: 'px' },
  waveHi:  { title: 'Wave highlights',     data: 'ocean',  time: 1.6, k: [12, 22], kName: 'px' },
  foam:    { title: 'Brush foam',          data: 'brush',  time: 1.4, k: [6, 12],  kName: 'strokes' },
  trough:  { title: 'Shade wave troughs',  data: 'ocean',  time: 1.4, k: [10, 18], kName: 'px' },
  outline: { title: 'Outline island',      data: 'brush',  time: 1.8, k: [10, 20], kName: 'strokes' },
  sand:    { title: 'Fill sand',           data: 'sunset', time: 1.8, k: [20, 40], kName: 'px' },
  sandSh:  { title: 'Shade sand',          data: 'sunset', time: 1.3, k: [10, 20], kName: 'px' },
  trunk:   { title: 'Draw palm trunk',     data: 'brush',  time: 1.6, k: [6, 10],  kName: 'strokes' },
  bark:    { title: 'Color bark',          data: 'sunset', time: 1.3, k: [6, 12],  kName: 'px' },
  leaves:  { title: 'Stamp palm leaves',   data: 'leaf',   time: 1.6, k: [5, 9],   kName: 'stamps' },
  leafHi:  { title: 'Stamp leaf highlights', data: 'leaf', time: 1.3, k: [4, 8],   kName: 'stamps' },
  leafLine:{ title: 'Outline leaves',      data: 'brush',  time: 1.4, k: [6, 12],  kName: 'strokes' },
  birds:   { title: 'Stamp seagulls',      data: 'brush',  time: 1.3, k: [3, 6],   kName: 'strokes' },
  birdSh:  { title: 'Shade seagulls',      data: 'ocean',  time: 1.2, k: [3, 6],   kName: 'px' },
  compress: { title: 'Compress texture block', data: 'codec', time: 3.6, k: [64, 128], kName: 'KB', long: true },
  bake:     { title: 'Bake lighting',          data: 'mesh',  time: 3.4, k: [40, 90],  kName: 'faces', long: true },
  mip:      { title: 'Generate mipmaps',       data: 'tex',   time: 3.2, k: [4, 8],    kName: 'levels', long: true },
  tweak:    { title: 'Tweak a color',          data: 'pal',   time: 1.1, k: [2, 6],    kName: 'swatches' },
  hue:      { title: 'Adjust hue',             data: 'pal',   time: 1.0, k: [2, 5],    kName: 'swatches' },
  nudge:    { title: 'Nudge a vertex',         data: 'mesh',  time: 1.2, k: [1, 4],    kName: 'verts' },
  seam:     { title: 'Fix texture seam',       data: 'tex',   time: 1.3, k: [1, 3],    kName: 'tiles' },
  header:   { title: 'Write segment header',   data: 'codec', time: 1.0, k: [1, 2],    kName: 'blocks' },
  pack:     { title: 'Pack export manifest',   data: 'codec', time: 1.8, k: [6, 12],   kName: 'files' },
  check:    { title: 'Verify checksum',        data: 'codec', time: 1.4, k: [8, 16],   kName: 'blocks' },
};

/* ---------- burst helpers ---------- */
// spec: 'key' | '!key' (urgent) | ['key', afterIndex]
function mkJobs(rng, specs, urgentChance) {
  return specs.map(s => {
    let key = Array.isArray(s) ? s[0] : s, after = Array.isArray(s) ? s[1] : null, urgent = false;
    if (key[0] === '!') { key = key.slice(1); urgent = true; }
    else if (key[0] === '?') { key = key.slice(1); urgent = rng() < urgentChance; }
    const t = JOBS[key];
    return { key, k: rInt(rng, t.k[0], t.k[1]), after, urgent };
  });
}
function arrivalTimes(rng, n, w) {
  const out = [0]; let quickPrev = true;
  for (let i = 1; i < n; i++) {
    const q = !quickPrev && rng() < w.quickChance;
    out.push(out[i - 1] + (q ? rInt(rng, w.quick[0], w.quick[1]) : rInt(rng, w.gaps[0], w.gaps[1])));
    quickPrev = q;
  }
  if (w.finalRush && n > 2) out[n - 1] = out[n - 2] + rInt(rng, 2, 3);
  return out;
}

/* ---------- workload generators: authored templates + constrained randomness ---------- */
const GENERATORS = {
  essayA(rng, w) { // Wave 1: Font/Text only. First burst = the classic cache example.
    const pool = [
      { ev: 'Maya typed a new section', jobs: ['wrap', 'cap', 'words'] },
      { ev: 'Maya formatted a title', jobs: ['kern', 'words', 'head'] },
      { ev: 'Maya added a figure caption', jobs: ['cap', 'head', 'find'] },
      { ev: 'Maya edited a quote', jobs: ['find', 'words', 'kern'] },
    ];
    const seq = [{ ev: 'Maya pasted a paragraph', jobs: ['head', 'words', 'cap'] }, ...rShuffle(rng, pool).slice(0, w.outputs - 1)];
    return seq.map(b => ({ ...b, jobs: mkJobs(rng, b.jobs, w.urgentChance) }));
  },
  essayB(rng, w) { // Wave 2: Dictionary arrives, urgent spell-checks, 4-job bursts
    const pool = [
      { ev: 'Maya clicked Spell-check', jobs: ['!spell', 'words', 'syn'] },
      { ev: 'Maya fixed a typo', jobs: ['find', '?spell', 'head'] },
      { ev: 'Maya reflowed the page', jobs: ['wrap', 'find', 'kern', 'words'] },
      { ev: 'Maya pasted a long quote', jobs: ['?spell', 'wrap', 'syn', 'words'] },
      { ev: 'Maya restyled a section', jobs: ['head', 'find', '?syn', 'cap'] },
      { ev: 'Maya asked for a synonym', jobs: ['!syn', 'cap', 'kern'] },
    ];
    return rShuffle(rng, pool).slice(0, w.outputs).map(b => ({ ...b, jobs: mkJobs(rng, b.jobs, w.urgentChance) }));
  },
  pixelA(rng, w) { // Wave 3: two palettes + brush compete for a small cache
    const first = rShuffle(rng, [
      { region: 'Sky', ev: 'Leo picked the sunset palette', jobs: [['skyFill', 'dither', 'sunGlow'], ['skyFill', 'sunGlow', 'dither']] },
      { region: 'Sun', ev: 'Leo painted the sun', jobs: [['sunDisc', 'rays', 'sunGlow'], ['sunDisc', '?sunGlow', 'rays']] },
    ]);
    const rest = rShuffle(rng, [
      { region: 'Clouds', ev: 'Leo puffed up the clouds', jobs: [['puff', 'cloudSh', 'cloud'], ['cloud', 'puff', '?cloudSh']] },
      { region: 'Sea', ev: 'Leo switched to the ocean palette', jobs: [['water', 'ripple', 'trough'], ['water', '?trough', 'ripple']] },
      { region: 'Glint', ev: 'Leo reflected the sun on the sea', jobs: [['reflect', 'glint', 'ripple'], ['glint', 'reflect', 'dither']] },
    ]);
    return [...first, ...rest].map(r => ({ ev: r.ev, out: r.region, region: r.region, jobs: mkJobs(rng, rPick(rng, r.jobs), w.urgentChance) }));
  },
  pixelB(rng, w) { // Wave 4: bigger bursts, 4 data types, frequent switches
    const regs = rShuffle(rng, [
      { region: 'Waves', ev: 'Leo added wave highlights', jobs: [['waveHi', 'foam', 'trough', '?ripple'], ['trough', 'waveHi', 'foam']] },
      { region: 'Island', ev: 'Leo switched brushes', jobs: [['outline', 'sand', 'sandSh', '?foam'], ['sand', 'outline', 'sandSh']] },
      { region: 'Trunk', ev: 'Leo drew the palm trunk', jobs: [['trunk', 'bark', '?leafLine'], ['bark', 'trunk', 'outline']] },
      { region: 'Leaves', ev: 'Leo stamped palm leaves', jobs: [['leaves', 'leafHi', 'leafLine', '?bark'], ['leafLine', 'leaves', 'leafHi']] },
      { region: 'Birds', ev: 'Leo added seagulls', jobs: [['birds', '!birdSh', 'foam'], ['birdSh', 'birds', '?glint']] },
    ]);
    return regs.map(r => ({ ev: r.ev, out: r.region, region: r.region, jobs: mkJobs(rng, rPick(rng, r.jobs), w.urgentChance) }));
  },
  exportA(rng, w) { // Wave 5: long ALU jobs + dependent headers
    const segs = ['Outline', 'Base', 'Lid', 'Bands'];
    const longs = rShuffle(rng, ['compress', 'bake', 'mip', rPick(rng, ['compress', 'bake', 'mip'])]);
    const evs = ['Leo started the export', 'Leo nudged the lid', 'Leo recolored the bands', 'Leo tweaked the outline'];
    return segs.map((name, i) => ({ ev: evs[i], out: name, region: name, jobs: mkJobs(rng, [longs[i], rPick(rng, ['tweak', 'hue', 'nudge', 'seam']), ['header', 0]], w.urgentChance) }));
  },
  exportB(rng, w) { // Wave 6: final rush — long jobs, urgent edits, dependent headers, manifest
    const segs = rShuffle(rng, ['Hinges', 'Shine', 'Lock', 'Gold']);
    const quick = ['tweak', 'hue', 'nudge', 'seam'];
    const out = segs.map((name, i) => ({ ev: ['Leo polished the hinges', 'Leo added shine', 'Leo fixed the lock', 'Leo clicked EXPORT ALL'][i], out: name, region: name,
      jobs: mkJobs(rng, [rPick(rng, ['compress', 'bake', 'mip']), rPick(rng, quick), '?' + rPick(rng, quick), ['header', 0]], w.urgentChance) }));
    out.push({ ev: 'Final export manifest queued!', out: 'Manifest', region: 'Manifest', jobs: mkJobs(rng, ['pack', '!check', ['header', 0]], w.urgentChance) });
    return out;
  },
};

/* ---------- the six waves (difficulty ramps; upgrades help, workload grows) ---------- */
const WAVES = [
  { n: 1, app: 'essay',  gen: 'essayA',  name: 'First Draft',       outputs: 4, gaps: [13, 16], quick: [3, 4], quickChance: 0.0,  slack: 2.3, rack: 3, computeScale: 1.0,  fetchScale: 1.0,  queueLimit: 6, urgentChance: 0.0,  startCache: ['font'],
    teach: 'Drag jobs into lanes. ⚡ cached data is fast, 🐢 RAM data is slow. Watch the timer rings and save finished paragraphs.' },
  { n: 2, app: 'essay',  gen: 'essayB',  name: 'Deadline Crunch',   outputs: 4, gaps: [13, 16], quick: [3, 4], quickChance: 0.3,  slack: 1.75, rack: 3, computeScale: 1.1,  fetchScale: 1.0,  queueLimit: 6, urgentChance: 0.3,  startCache: [],
    teach: 'The Dictionary joins the cache fight, and some requests are URGENT. Cached-and-fast or urgent-first? You decide.' },
  { n: 3, app: 'pixel',  gen: 'pixelA',  name: 'Palette Juggling',  outputs: 5, gaps: [12, 15], quick: [3, 4], quickChance: 0.25, slack: 1.65, rack: 4, computeScale: 1.15, fetchScale: 1.1,  queueLimit: 7, urgentChance: 0.2,  startCache: [],
    teach: 'New app! Two palettes and a brush compete for the cache. Group jobs that share data — or finish a region to start saving.' },
  { n: 4, app: 'pixel',  gen: 'pixelB',  name: 'Brush Storm',       outputs: 5, gaps: [12, 15], quick: [3, 4], quickChance: 0.35, slack: 1.55, rack: 4, computeScale: 1.25, fetchScale: 1.15, queueLimit: 7, urgentChance: 0.35, startCache: [],
    teach: 'Bigger bursts and four kinds of data. You won\'t be able to do everything at once — the memory bus is the bottleneck.' },
  { n: 5, app: 'export', gen: 'exportA', name: 'Long Exports',      outputs: 4, gaps: [14, 17], quick: [3, 4], quickChance: 0.25, slack: 1.5,  rack: 4, computeScale: 1.3,  fetchScale: 1.2,  queueLimit: 7, urgentChance: 0.25, startCache: [],
    teach: 'Export jobs take a long time in the ALU, and headers unlock only after their long job. Overlap computing and saving.' },
  { n: 6, app: 'export', gen: 'exportB', name: 'Final Export Rush', outputs: 5, gaps: [11, 14], quick: [3, 4], quickChance: 0.4,  slack: 1.4,  rack: 4, computeScale: 1.4,  fetchScale: 1.25, queueLimit: 8, urgentChance: 0.45, startCache: [], finalRush: true,
    teach: 'Everything at once: long exports, urgent edits, dependent headers and a stream of saves. Use every upgrade you have!' },
];
// app-level display order for the outside window (outputs from both waves of an app)
const APP_OUTPUTS = {
  essay: null, // paragraphs are numbered automatically
  pixel: ['Sky', 'Sun', 'Clouds', 'Sea', 'Glint', 'Waves', 'Island', 'Trunk', 'Leaves', 'Birds'],
  export: ['Outline', 'Base', 'Lid', 'Bands', 'Hinges', 'Shine', 'Lock', 'Gold', 'Manifest'],
};

/* ---------- hardware upgrades (rank-limited, rarity-weighted, some gated by wave/other upgrades) ---------- */
const RARITY = { common: 6, uncommon: 3, rare: 1.3 };
const UPGRADES = [
  { key: 'cache',    name: 'Expanded Cache',      icon: '🧩', rarity: 'common',   max: 3, fixes: 'memory',
    effect: r => `+1 cache slot (${2 + r} total)`, desc: 'Keep more kinds of data close to the CPU, so fewer jobs miss.', why: 'Data kept evicting each other' },
  { key: 'ram',      name: 'Faster RAM',          icon: '🚄', rarity: 'common',   max: 2, fixes: 'memory',
    effect: () => 'RAM fetches −22%', desc: 'Every cache miss gets its data from RAM sooner.', why: 'Lanes waited on RAM' },
  { key: 'alu',      name: 'Overclocked ALU',     icon: '🧮', rarity: 'common',   max: 2, fixes: 'compute',
    effect: () => 'Calculations −22%', desc: 'Once operands are in the registers, the ALU finishes faster.', why: 'Lanes spent most time calculating' },
  { key: 'ssd',      name: 'SSD Accelerator',     icon: '⚡', rarity: 'common',   max: 2, fixes: 'storage',
    effect: () => 'SSD writes −35%', desc: 'Faster NAND programming: finished work becomes persistent sooner.', why: 'Finished work waited for the SSD' },
  { key: 'buffer',   name: 'Write Buffer',        icon: '📥', rarity: 'common',   max: 2, fixes: 'storage',
    effect: r => `Queue ${r} more save${r > 1 ? 's' : ''}`, desc: 'Drop more outputs while the SSD is busy. Queued ≠ saved until written!', why: 'Outputs piled up in RAM' },
  { key: 'sched',    name: 'Expanded Scheduler',  icon: '🗂️', rarity: 'common',   max: 2, fixes: 'scheduling',
    effect: () => '+1 visible job', desc: 'See more ready jobs at once to find cache pairs and urgent work.', why: 'Hard to find good pairs' },
  { key: 'cacheAcc', name: 'Cache Accelerator',   icon: '🏎️', rarity: 'uncommon', max: 1, fixes: 'memory',
    effect: () => 'Hit loads & write-back −65%', desc: 'Lower-latency SRAM ports: cache hits reach the registers almost instantly.', why: 'Many cache hits' },
  { key: 'prefetch', name: 'Prefetch Controller', icon: '🔮', rarity: 'rare',     max: 1, fixes: 'memory', minWave: 3,
    effect: () => 'Idle bus pre-loads data', desc: 'When the memory bus is idle, it fetches data for the oldest waiting request. (Real prefetchers predict from address patterns.) It may evict cached data that hasn\'t been used lately!', why: 'Lanes waited on RAM' },
  { key: 'autosave', name: 'Auto-Save Controller',icon: '💾', rarity: 'uncommon', max: 1, fixes: 'storage', minWave: 2,
    effect: () => 'Finished work saves itself', desc: 'Automatically queues finished outputs to the SSD (still obeys write time & capacity).', why: 'Outputs waited to be saved' },
  { key: 'coalesce', name: 'Write Coalescing',    icon: '🧷', rarity: 'uncommon', max: 1, fixes: 'storage', requires: u => u.buffer > 0 || u.autosave > 0,
    effect: () => 'Queued saves merge', desc: 'Queued outputs are written together in one SSD operation (+30% time per extra output instead of +100%).', why: 'Several saves queued at once' },
  { key: 'channel',  name: 'Extra Memory Channel',icon: '🛣️', rarity: 'rare',     max: 1, fixes: 'memory', minWave: 3,
    effect: () => '2 RAM fetches at once', desc: 'A second memory channel doubles bandwidth: two misses no longer wait for each other.', why: 'Lanes queued for the memory bus' },
  { key: 'lane',     name: 'Extra Execution Unit',icon: '🧠', rarity: 'rare',     max: 1, fixes: 'compute', minWave: 3,
    effect: () => '+1 CPU lane (3 total)', desc: 'A third lane with its own registers & ALU. Still shares the cache and memory bus!', why: 'Lanes were always full' },
];
function baseUpgrades() { return Object.fromEntries(UPGRADES.map(u => [u.key, 0])); }

/* ---------- derived hardware for a wave ---------- */
function computeHardware(ups, wave) {
  return {
    lanes: 2 + (ups.lane || 0),
    cacheSize: 2 + (ups.cache || 0),
    channels: 1 + (ups.channel || 0),
    rack: Math.min(CONFIG.maxRack, wave.rack + (ups.sched || 0)),
    ramMul: Math.pow(0.78, ups.ram || 0),
    aluMul: Math.pow(0.78, ups.alu || 0),
    ssdMul: Math.pow(0.65, ups.ssd || 0),
    loadMul: ups.cacheAcc ? 0.35 : 1,
    bufferCap: ups.buffer || 0,
    prefetch: !!ups.prefetch, autosave: !!ups.autosave, coalesce: !!ups.coalesce,
  };
}

/* ---------- tutorial board (untimed practice) ---------- */
const TUTORIAL_WAVE = { n: 0, app: 'essay', gen: null, name: 'Practice Board', outputs: 0, gaps: [99, 99], quick: [9, 9], quickChance: 0, slack: 3, rack: 3,
  computeScale: 1, fetchScale: 1, queueLimit: 99, urgentChance: 0, startCache: [], tutorial: true, cacheSize: 1 };
