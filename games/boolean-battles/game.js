// Boolean Battles: an arcade space battle where every shot is a logic question.

// ---------- Gates ----------

// What each gate outputs for inputs a and b (each 0 or 1).
const GATES = {
  AND: (a, b) => a & b,
  OR: (a, b) => a | b,
  NOT: (a) => 1 - a,
  NAND: (a, b) => 1 - (a & b),
  NOR: (a, b) => 1 - (a | b),
  XOR: (a, b) => a ^ b,
  XNOR: (a, b) => 1 - (a ^ b),
};
const GATE_NAMES = Object.keys(GATES);
const TWO_INPUT_GATES = GATE_NAMES.filter((name) => name !== 'NOT');

// Picture of each gate's symbol, in the images folder.
const GATE_IMAGES = {
  AND: 'images/AND.png',
  OR: 'images/OR.png',
  NOT: 'images/NOT.png',
  NAND: 'images/NAND.png',
  NOR: 'images/NOR.png',
  XOR: 'images/XOR.jpg',
  XNOR: 'images/XNOR.jpg',
};

// The rule for each gate, shown after a wrong answer or a timeout.
const GATE_RULES = {
  AND: 'AND is 1 only when both inputs are 1.',
  OR: 'OR is 1 when at least one input is 1.',
  NOT: 'NOT flips its input.',
  NAND: 'NAND is 0 only when both inputs are 1.',
  NOR: 'NOR is 1 only when both inputs are 0.',
  XOR: 'XOR is 1 when the inputs are different.',
  XNOR: 'XNOR is 1 when the inputs are the same.',
};

// Load every picture up front so none shows up late on a short timer.
for (const name of GATE_NAMES) {
  new Image().src = GATE_IMAGES[name];
}

// ---------- Levels and kinds of rounds ----------

// A level starts once this many questions have been answered. Each level adds a new kind of round.
const LEVELS = [
  { start: 0, name: 'Basic Gates', intro: 'Find the output of one gate.', kinds: ['output'] },
  { start: 8, name: 'Name That Gate', intro: 'Read a truth table and pick its gate.', kinds: ['output', 'name', 'name'] },
  { start: 16, name: 'Circuits', intro: 'Two gates in a row: find X, then Y.', kinds: ['output', 'name', 'circuit', 'circuit'] },
];

// Each kind of round: the question shown, a short label, base points and extra seconds to think.
const ROUND_KINDS = {
  output: { question: 'What is Y?', label: 'What is Y?', points: 100, extraSeconds: 0 },
  name: { question: 'Which gate makes this table?', label: 'Name that gate', points: 150, extraSeconds: 3 },
  circuit: { question: 'Trace the circuit: what is Y?', label: 'Circuits', points: 200, extraSeconds: 5 },
};

// ---------- Art ----------

// The player's ship. Each copy gets its own id prefix so its colour gradients don't clash.
function shipSvg(id) {
  return `<svg viewBox="0 0 64 64" width="64" height="64">
    <defs>
      <linearGradient id="${id}-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#a9a2dd"/></linearGradient>
      <linearGradient id="${id}-wing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d6cff"/><stop offset="1" stop-color="#2d2470"/></linearGradient>
      <linearGradient id="${id}-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8fdff"/><stop offset="1" stop-color="#1491b8"/></linearGradient>
      <linearGradient id="${id}-flame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="0.45" stop-color="#ffb020"/><stop offset="1" stop-color="#ff4d00" stop-opacity="0"/></linearGradient>
    </defs>
    <path class="flame" d="M27 50 L32 64 L37 50 Z" fill="url(#${id}-flame)"/>
    <path d="M24 30 L4 46 L4 52 L24 46 Z" fill="url(#${id}-wing)" stroke="#a99cff" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M40 30 L60 46 L60 52 L40 46 Z" fill="url(#${id}-wing)" stroke="#a99cff" stroke-width="1.5" stroke-linejoin="round"/>
    <rect x="2.5" y="35" width="4" height="15" rx="1.5" fill="#e8e6fa"/>
    <rect x="57.5" y="35" width="4" height="15" rx="1.5" fill="#e8e6fa"/>
    <path d="M26 40 L19 53 L26 50 Z M38 40 L45 53 L38 50 Z" fill="#ff4f7b"/>
    <path d="M32 2 L39 24 L40 46 L36 52 L28 52 L24 46 L25 24 Z" fill="url(#${id}-body)" stroke="#4b3f9f" stroke-width="1.5" stroke-linejoin="round"/>
    <ellipse cx="32" cy="24" rx="4" ry="8.5" fill="url(#${id}-glass)" stroke="#2b2170" stroke-width="1.2"/>
    <path d="M30.4 18.5 Q31 16.5 32.6 16.4" stroke="#ffffff" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  </svg>`;
}

// One enemy "bit bug" with flapping wings.
const ENEMY_SVG = `<svg viewBox="0 0 40 32" width="40" height="32">
  <path class="wing-l" d="M14 15 L2 6 L5 21 Z" fill="#ffb3c7" opacity="0.85"/>
  <path class="wing-r" d="M26 15 L38 6 L35 21 Z" fill="#ffb3c7" opacity="0.85"/>
  <path d="M12 8 L9 2 M28 8 L31 2" stroke="#ff8aa8" stroke-width="2" stroke-linecap="round"/>
  <path d="M8 17 C8 6 32 6 32 17 L33 25 L27 23 L24 30 L20 25 L16 30 L13 23 L7 25 Z" fill="#ff4f7b" stroke="#7a1030" stroke-width="1.5" stroke-linejoin="round"/>
  <circle cx="15" cy="15" r="3.6" fill="#ffffff"/><circle cx="25" cy="15" r="3.6" fill="#ffffff"/>
  <circle cx="15.8" cy="15.8" r="1.7" fill="#14112b"/><circle cx="25.8" cy="15.8" r="1.7" fill="#14112b"/>
</svg>`;

const ENEMY_SPARKS = ['#ff4f7b', '#ffd54a', '#ffffff', '#ff9f1c'];
const SHIP_SPARKS = ['#ffffff', '#9d8cff', '#5ff3ff', '#ffd54a'];
const HIT_SPARKS = ['#ff5a5f', '#ffb020', '#ffffff'];

// ---------- Game state ----------

// Player stats (reset at the start of every game)
let hp, highestHp, score, streak, bestStreak, bestMultiplier;
let questionNumber, correctCount, wrongCount, timeoutCount;
let gateStats, kindStats, level, wave;

// The current question, and the last gate shown (never the same gate twice in a row)
let round = null;
let lastGate = null;

// Game mode: 'menu', 'playing', 'paused', 'waiting' (between questions) or 'over'
let mode = 'menu';

// Timer
let timeLimit, endTime, timeLeft, timerId, nextQuestionId;

// Players who turn off motion get a calmer game: no moving stars, lasers or explosions.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Small helpers ----------

function el(id) {
  return document.getElementById(id);
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function randomBit() {
  return Math.round(Math.random());
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Pick a gate from the list, but never the same one as last time.
function pickGate(pool) {
  let name;
  do {
    name = randomItem(pool);
  } while (name === lastGate);
  lastGate = name;
  return name;
}

function showScreen(name) {
  el('menu').hidden = name !== 'menu';
  el('game').hidden = name !== 'game';
  el('over').hidden = name !== 'over';
}

// Seconds for question n (counting from 0): 10, 10, 9, 9, 8, 8 ... never below 2.
function secondsFor(n) {
  return Math.max(2, 10 - Math.floor(n / 2));
}

// Points multiplier: 2x at a streak of 3, 5x at a streak of 5.
function getMultiplier() {
  if (streak >= 5) return 5;
  if (streak >= 3) return 2;
  return 1;
}

// Which level the player is on after n answered questions.
function levelFor(n) {
  let index = 0;
  LEVELS.forEach((lv, i) => {
    if (n >= lv.start) index = i;
  });
  return index;
}

// ---------- Star field ----------

let starSpeed = 1;

// Size a canvas for sharp drawing on high-resolution screens.
function sizeCanvas(canvas, width, height) {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function startStars() {
  const canvas = el('stars');
  let ctx;
  let stars = [];
  let width;
  let height;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    ctx = sizeCanvas(canvas, width, height);
    const count = Math.round((width * height) / 3200);
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: Math.random(), // 0 = far away and slow, 1 = close and fast
    }));
  }

  function draw(move) {
    ctx.clearRect(0, 0, width, height);
    for (const star of stars) {
      if (move) {
        star.y += (0.25 + star.z * 2) * starSpeed;
        if (star.y > height) {
          star.y = -4;
          star.x = Math.random() * width;
        }
      }
      const size = 0.6 + star.z * 1.6;
      const stretch = starSpeed > 2 ? starSpeed * star.z * 3 : 1; // warp streaks
      ctx.globalAlpha = 0.3 + star.z * 0.7;
      ctx.fillStyle = star.z > 0.93 ? '#ffd98a' : star.z > 0.8 ? '#a8f6ff' : '#ffffff';
      ctx.fillRect(star.x, star.y, size, size * Math.max(1, stretch));
    }
    ctx.globalAlpha = 1;
  }

  resize();
  window.addEventListener('resize', () => {
    resize();
    draw(false);
  });
  if (reduceMotion) {
    draw(false);
    return;
  }
  (function loop() {
    draw(true);
    requestAnimationFrame(loop);
  })();
}

// ---------- Battle effects (lasers, explosions, score pops) ----------

const fx = { ctx: null, width: 0, height: 0, beams: [], rings: [], particles: [], texts: [] };

function resizeFx() {
  const box = el('playfield').getBoundingClientRect();
  fx.width = box.width;
  fx.height = box.height;
  fx.ctx = sizeCanvas(el('fx'), box.width, box.height);
}

// Middle of an element, measured inside the playfield.
function centerOf(node) {
  const field = el('playfield').getBoundingClientRect();
  const box = node.getBoundingClientRect();
  return {
    x: box.left + box.width / 2 - field.left,
    y: box.top + box.height / 2 - field.top,
    top: box.top - field.top,
  };
}

function addBeam(x1, y1, x2, y2, color) {
  fx.beams.push({ x1, y1, x2, y2, color, life: 1 });
}

function explode(x, y, colors, count, power) {
  if (reduceMotion) return;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.3 + Math.random()) * power;
    fx.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: 0.012 + Math.random() * 0.025,
      size: 1.5 + Math.random() * 2.5,
      color: randomItem(colors),
    });
  }
  fx.rings.push({ x, y, radius: 4, life: 1, color: colors[0] });
}

function floatText(x, y, text, color, size = 20) {
  fx.texts.push({ x, y, text, color, size, life: 1 });
}

function drawFx() {
  const ctx = fx.ctx;
  if (ctx) {
    ctx.clearRect(0, 0, fx.width, fx.height);
    ctx.globalCompositeOperation = 'lighter';

    fx.beams = fx.beams.filter((beam) => (beam.life -= 0.06) > 0);
    for (const beam of fx.beams) {
      ctx.globalAlpha = beam.life;
      ctx.shadowBlur = 18;
      ctx.shadowColor = beam.color;
      ctx.strokeStyle = beam.color;
      ctx.lineWidth = 3 + beam.life * 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    fx.rings = fx.rings.filter((ring) => (ring.life -= 0.045) > 0);
    for (const ring of fx.rings) {
      ring.radius += 3.2;
      ctx.globalAlpha = ring.life;
      ctx.shadowBlur = 14;
      ctx.shadowColor = ring.color;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    fx.particles = fx.particles.filter((p) => (p.life -= p.decay) > 0);
    for (const p of fx.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.965;
      p.vy = p.vy * 0.965 + 0.04;
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
    fx.texts = fx.texts.filter((t) => (t.life -= 0.018) > 0);
    for (const t of fx.texts) {
      t.y -= 0.7;
      ctx.globalAlpha = Math.min(1, t.life * 2);
      ctx.font = `800 ${t.size}px Orbitron, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.shadowBlur = 12;
      ctx.shadowColor = t.color;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
  requestAnimationFrame(drawFx);
}

function shakeScreen() {
  const game = el('game');
  game.classList.remove('shake');
  void game.offsetWidth; // restart the animation
  game.classList.add('shake');
  setTimeout(() => game.classList.remove('shake'), 450);
}

// ---------- The battle ----------

function enemyColumns() {
  return window.innerWidth < 560 ? 6 : 8;
}

// Send in a fresh wave: two rows of enemies, a new colour each wave.
function newWave() {
  wave++;
  const cols = enemyColumns();
  const formation = el('formation');
  formation.style.setProperty('--cols', cols);
  formation.style.setProperty('--hue', `${((wave - 1) * 50) % 360}deg`);
  let html = '';
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < cols; col++) {
      const i = row * cols + col;
      html += `<div class="enemy${row === 0 ? ' boss' : ''}" style="--i:${i}"><div class="enemy-body">${ENEMY_SVG}</div></div>`;
    }
  }
  formation.innerHTML = html;
  updateStats();
}

// Enemies that can be shot right now.
function aliveEnemies() {
  return [...document.querySelectorAll('.enemy:not(.dead):not(.diving)')];
}

function waveCleared() {
  if (document.querySelector('.enemy:not(.dead)')) return;
  floatText(fx.width / 2, fx.height * 0.3, 'WAVE CLEARED!', '#5ff3ff', 26);
  setTimeout(newWave, 500);
}

// Put the ship back in the middle and fly it in.
function resetShip() {
  const ship = el('ship');
  ship.className = 'ship';
  ship.style.left = `${el('lane').clientWidth / 2}px`;
  if (!reduceMotion) {
    ship.animate(
      [
        { transform: 'translateY(140px)', opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 },
      ],
      { duration: 800, easing: 'cubic-bezier(.2,.8,.3,1.1)' }
    );
  }
}

// Slide the ship sideways, tilting it the way it moves.
function moveShipTo(x) {
  const ship = el('ship');
  const current = parseFloat(ship.style.left) || el('lane').clientWidth / 2;
  ship.classList.remove('bank-l', 'bank-r');
  if (Math.abs(x - current) > 4) ship.classList.add(x < current ? 'bank-l' : 'bank-r');
  ship.style.left = `${x}px`;
  setTimeout(() => ship.classList.remove('bank-l', 'bank-r'), 260);
}

// Right answer: the ship lines up under an enemy and blasts it.
function shipFires(points) {
  const targets = aliveEnemies();
  if (!targets.length) return;
  const target = randomItem(targets);
  const laneLeft = el('lane').getBoundingClientRect().left - el('playfield').getBoundingClientRect().left;
  const shipX = centerOf(target).x; // where the ship will stop, right under its target
  moveShipTo(shipX - laneLeft);

  setTimeout(() => {
    const noseY = centerOf(el('ship')).y - el('ship').offsetHeight / 2 + 4;
    const goal = centerOf(target); // the formation sways, so measure again
    const offsets = streak >= 5 ? [-16, 0, 16] : streak >= 3 ? [-12, 12] : [0];
    for (const offset of offsets) addBeam(shipX + offset, noseY, goal.x + offset * 0.3, goal.y, '#5ff3ff');
    target.classList.add('dead');
    explode(goal.x, goal.y, ENEMY_SPARKS, streak >= 5 ? 48 : 32, streak >= 3 ? 5 : 4);
    floatText(goal.x, goal.y - 12, `+${points}`, '#ffc940');
    setTimeout(waveCleared, 600);
  }, 180);
}

// Miss or timeout: the enemy nearest the ship dives at it, then flies back into formation.
function enemyAttacks(destroyed) {
  const ship = el('ship');
  const shipPos = centerOf(ship);

  const hitShip = () => {
    explode(shipPos.x, shipPos.y, destroyed ? SHIP_SPARKS : HIT_SPARKS, destroyed ? 110 : 26, destroyed ? 8 : 3.5);
    floatText(shipPos.x, shipPos.y - 44, '−10 HP', '#ff5a5f');
    shakeScreen();
    if (destroyed) {
      ship.classList.add('dead');
    } else {
      ship.classList.remove('hit');
      void ship.offsetWidth; // restart the animation
      ship.classList.add('hit');
      setTimeout(() => ship.classList.remove('hit'), 650);
    }
  };

  const attackers = aliveEnemies();
  if (!attackers.length || reduceMotion) {
    hitShip();
    return;
  }
  const attacker = attackers.reduce((best, enemy) =>
    Math.abs(centerOf(enemy).x - shipPos.x) < Math.abs(centerOf(best).x - shipPos.x) ? enemy : best
  );
  const from = centerOf(attacker);
  const dx = shipPos.x - from.x;
  const dy = shipPos.y - from.y;
  const swing = dx > 0 ? -70 : 70;
  attacker.classList.add('diving');

  const dive = attacker.animate(
    [
      { transform: 'translate(0, 0) rotate(0deg)' },
      { transform: `translate(${swing}px, ${dy * 0.3}px) rotate(160deg)`, offset: 0.35 },
      { transform: `translate(${dx}px, ${dy}px) rotate(360deg)` },
    ],
    { duration: 700, easing: 'ease-in' }
  );
  dive.onfinish = () => {
    hitShip();
    const back = attacker.animate(
      [
        { transform: 'translate(0, -180px)', opacity: 0 },
        { transform: 'translate(0, 0)', opacity: 1 },
      ],
      { duration: 650, easing: 'ease-out' }
    );
    back.onfinish = () => attacker.classList.remove('diving');
  };
}

// ---------- Starting and building rounds ----------

function startGame() {
  clearInterval(timerId);
  clearTimeout(nextQuestionId);
  hp = 100;
  highestHp = 100;
  score = 0;
  streak = 0;
  bestStreak = 0;
  bestMultiplier = 1;
  questionNumber = 0;
  correctCount = 0;
  wrongCount = 0;
  timeoutCount = 0;
  level = 0;
  wave = 0;
  lastGate = null;
  gateStats = {};
  for (const name of GATE_NAMES) gateStats[name] = { right: 0, total: 0 };
  kindStats = {};
  for (const kind of Object.keys(ROUND_KINDS)) kindStats[kind] = { right: 0, total: 0 };

  el('board').innerHTML = '';
  el('message').textContent = '';
  el('roundType').textContent = '';
  el('gateName').textContent = '';
  el('time').textContent = '';
  el('timeBar').style.width = '100%';
  el('binaryAnswers').hidden = false;
  el('choiceAnswers').hidden = true;
  fx.beams = [];
  fx.particles = [];
  fx.rings = [];
  fx.texts = [];

  showScreen('game');
  resizeFx();
  newWave();
  resetShip();
  updateStats();
  showLevelBanner(level, nextQuestion);
}

// Big "LEVEL 2" banner with a burst of warp speed, then carry on.
function showLevelBanner(index, then) {
  mode = 'waiting';
  const lv = LEVELS[index];
  el('levelBanner').innerHTML =
    `<span class="lb-level">LEVEL ${index + 1}</span>` +
    `<span class="lb-name">${lv.name}</span>` +
    `<span class="lb-intro">${lv.intro}</span>`;
  el('levelBanner').hidden = false;
  updateStats();
  starSpeed = 7;
  setTimeout(() => (starSpeed = 1), 1300);
  nextQuestionId = setTimeout(() => {
    el('levelBanner').hidden = true;
    then();
  }, 1900);
}

// Make a new question of the given kind.
function makeRound(kind) {
  if (kind === 'name') {
    const gate = pickGate(TWO_INPUT_GATES);
    const others = shuffle(TWO_INPUT_GATES.filter((name) => name !== gate)).slice(0, 3);
    const choices = shuffle([gate, ...others]);
    return { kind, gate, choices, answer: choices.indexOf(gate) };
  }
  if (kind === 'circuit') {
    const g1 = pickGate(TWO_INPUT_GATES);
    const g2 = randomItem(TWO_INPUT_GATES);
    const a = randomBit();
    const b = randomBit();
    const c = randomBit();
    const x = GATES[g1](a, b);
    return { kind, gate: g1, g1, g2, a, b, c, x, answer: GATES[g2](x, c) };
  }
  const gate = pickGate(GATE_NAMES);
  const a = randomBit();
  const b = gate === 'NOT' ? null : randomBit(); // NOT only has input A
  return { kind, gate, a, b, answer: GATES[gate](a, b) };
}

function nextQuestion() {
  const kind = randomItem(LEVELS[level].kinds);
  round = makeRound(kind);
  drawRound();
  el('message').textContent = '';
  el('message').className = '';
  updateStats();

  timeLimit = (secondsFor(questionNumber) + ROUND_KINDS[kind].extraSeconds) * 1000;
  timeLeft = timeLimit;
  mode = 'paused';
  if (!document.hidden) resumeTimer();
}

// ---------- Drawing a round ----------

// A light for one bit: lit for 1, dark for 0, dashed with "?" when unknown.
function led(label, value, id) {
  const state = value === null ? 'unknown' : value ? 'on' : 'off';
  const idAttr = id ? ` id="${id}"` : '';
  return `<div class="led ${state}"${idAttr}><span class="led-light">${value === null ? '?' : value}</span><span class="led-label">${label}</span></div>`;
}

function gateFigure(name, caption) {
  const text = caption ? `<figcaption>${caption}</figcaption>` : '';
  return `<figure class="gate"><img src="${GATE_IMAGES[name]}" alt="Logic gate symbol">${text}</figure>`;
}

function drawRound() {
  const r = round;
  el('card').classList.remove('good', 'bad');
  el('roundType').textContent = ROUND_KINDS[r.kind].question;
  el('gateName').textContent = '?';

  if (r.kind === 'output') {
    const inputs = r.b === null ? led('A', r.a) : led('A', r.a) + led('B', r.b);
    el('board').innerHTML =
      `<div class="single"><div class="led-col">${inputs}</div>${gateFigure(r.gate)}` +
      `<div class="led-col">${led('Y', null, 'ledY')}</div></div>`;
  } else if (r.kind === 'name') {
    const rows = [[0, 0], [0, 1], [1, 0], [1, 1]]
      .map(([a, b]) => `<tr><td>${a}</td><td>${b}</td><td class="y-cell">${GATES[r.gate](a, b)}</td></tr>`)
      .join('');
    el('board').innerHTML = `<table class="truth"><tr><th>A</th><th>B</th><th>Y</th></tr>${rows}</table>`;
  } else {
    el('board').innerHTML =
      `<div class="circuit">` +
      `<div class="led-col">${led('A', r.a)}${led('B', r.b)}</div>` +
      gateFigure(r.g1, 'Gate 1') +
      `<div class="led-col">${led('X', null, 'ledX')}${led('C', r.c)}</div>` +
      gateFigure(r.g2, 'Gate 2') +
      `<div class="led-col">${led('Y', null, 'ledY')}</div>` +
      `</div>` +
      `<p class="circuit-note">X = Gate 1 (A, B) &nbsp;·&nbsp; Y = Gate 2 (X, C)</p>`;
  }

  // Name-the-gate rounds answer with gate pictures; the others with 0 and 1.
  const isName = r.kind === 'name';
  el('binaryAnswers').hidden = isName;
  el('choiceAnswers').hidden = !isName;
  el('choiceAnswers').innerHTML = isName
    ? r.choices
        .map(
          (name, i) =>
            `<button class="choice" data-index="${i}"><span class="choice-key">${i + 1}</span>` +
            `<img src="${GATE_IMAGES[name]}" alt="Gate option ${i + 1}">` +
            `<span class="choice-name" hidden>${name}</span></button>`
        )
        .join('')
    : '';
}

// Light up a hidden light once the answer is known.
function setLed(id, value) {
  const node = el(id);
  if (!node) return;
  node.className = `led ${value ? 'on' : 'off'} revealed`;
  node.querySelector('.led-light').textContent = value;
}

// After an answer: show gate names, the hidden values and which choice was right.
function reveal(r, choice) {
  if (r.kind === 'circuit') {
    el('gateName').textContent = `${r.g1} → ${r.g2}`;
    setLed('ledX', r.x);
  } else {
    el('gateName').textContent = r.gate;
  }
  setLed('ledY', r.answer);

  if (r.kind === 'name') {
    document.querySelectorAll('.choice').forEach((button, i) => {
      button.querySelector('.choice-name').hidden = false;
      if (i === r.answer) button.classList.add('right');
      else if (i === choice) button.classList.add('wrong');
    });
  }
}

// Why the answer is what it is, shown after a mistake.
function explain(r) {
  if (r.kind === 'output') return `It was ${r.gate}, so Y = ${r.answer}. ${GATE_RULES[r.gate]}`;
  if (r.kind === 'name') return `That table is ${r.gate}. ${GATE_RULES[r.gate]}`;
  return `Gate 1 is ${r.g1}, so X = ${r.x}. Gate 2 is ${r.g2}, so Y = ${r.answer}.`;
}

// Green glow or red shake on the question panel.
function flashCard(kind) {
  const card = el('card');
  card.classList.remove('good', 'bad');
  void card.offsetWidth; // restart the animation
  card.classList.add(kind);
}

function updateStats() {
  el('hp').textContent = hp;
  const hpBar = el('hpBar');
  hpBar.style.width = (hp / highestHp) * 100 + '%'; // bar grows past 100 HP
  const hpColor = hp > 60 ? '#3ddc84' : hp > 30 ? '#ffc940' : '#ff5a5f';
  hpBar.style.background = hpColor;
  hpBar.style.boxShadow = `0 0 10px ${hpColor}`;
  el('score').textContent = score;
  el('streak').textContent = streak;
  el('multiplier').textContent = '×' + getMultiplier();
  el('multiplier').classList.toggle('hot', getMultiplier() > 1);
  el('level').textContent = level + 1;
  el('wave').textContent = wave;
  el('ship').classList.toggle('power', streak >= 3); // the ship glows on a streak
  document.querySelectorAll('#pips span').forEach((pip, i) => {
    pip.classList.toggle('lit', i < Math.min(streak, 5));
  });
}

// ---------- Timer ----------

function resumeTimer() {
  if (mode !== 'paused') return;
  mode = 'playing';
  endTime = performance.now() + timeLeft;
  timerId = setInterval(updateTimer, 50);
  updateTimer();
}

function pauseTimer() {
  if (mode !== 'playing') return;
  mode = 'paused';
  clearInterval(timerId);
  timeLeft = endTime - performance.now();
}

function updateTimer() {
  const msLeft = endTime - performance.now();
  if (msLeft <= 0) {
    checkAnswer(null); // time ran out
    return;
  }
  const urgent = msLeft <= 2000;
  el('time').textContent = Math.ceil(msLeft / 1000);
  el('timeBar').style.width = (msLeft / timeLimit) * 100 + '%';
  el('timeBar').classList.toggle('urgent', urgent);
  el('time').classList.toggle('urgent', urgent);
}

// ---------- Answering ----------

// choice is 0 or 1 (or a choice number for name-the-gate rounds), or null when time ran out.
function checkAnswer(choice) {
  if (mode !== 'playing') return; // ignore extra clicks and key presses
  mode = 'waiting';
  clearInterval(timerId);
  el('timeBar').classList.remove('urgent');
  el('time').classList.remove('urgent');

  const r = round;
  const timedOut = choice === null || performance.now() >= endTime;
  const correct = !timedOut && choice === r.answer;
  let message;

  kindStats[r.kind].total++;
  if (r.kind !== 'circuit') gateStats[r.gate].total++;

  if (correct) {
    kindStats[r.kind].right++;
    if (r.kind !== 'circuit') gateStats[r.gate].right++;
    streak++;
    correctCount++;
    const points = ROUND_KINDS[r.kind].points * getMultiplier();
    score += points;
    message = `Correct! +${points}`;
    if (streak === 3) {
      hp += 25;
      message += ' · 3 STREAK! 2× POINTS, +25 HP';
    }
    if (streak === 5) {
      hp += 25;
      message += ' · 5 STREAK! 5× POINTS, +25 HP';
    }
    bestStreak = Math.max(bestStreak, streak);
    bestMultiplier = Math.max(bestMultiplier, getMultiplier());
    shipFires(points);
  } else {
    hp = Math.max(0, hp - 10);
    streak = 0;
    if (timedOut) timeoutCount++;
    else wrongCount++;
    message = `${timedOut ? "TIME'S UP!" : 'Wrong!'} ${explain(r)} −10 HP`;
    enemyAttacks(hp <= 0);
  }

  questionNumber++;
  highestHp = Math.max(highestHp, hp);
  reveal(r, choice);
  el('message').textContent = message;
  el('message').className = correct ? 'good' : 'bad';
  flashCard(correct ? 'good' : 'bad');
  updateStats();

  if (hp <= 0) {
    nextQuestionId = setTimeout(showGameOver, 2600);
    return;
  }

  // Quick after a right answer; long enough to read the explanation after a miss.
  const pause = correct ? 800 : 2800;
  const newLevel = levelFor(questionNumber);
  if (newLevel > level) {
    level = newLevel;
    nextQuestionId = setTimeout(() => showLevelBanner(level, nextQuestion), pause);
  } else {
    nextQuestionId = setTimeout(nextQuestion, pause);
  }
}

// ---------- Game over and menu ----------

// Best results are saved in the browser.
function loadBest() {
  const empty = { score: 0, streak: 0, questions: 0, level: 1 };
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem('booleanBattles')) };
  } catch {
    return empty;
  }
}

// One row of the accuracy chart.
function accuracyRow(label, stats, image) {
  const percent = stats.total ? Math.round((stats.right / stats.total) * 100) : 0;
  const value = stats.total ? `${stats.right}/${stats.total}` : '–';
  const picture = image ? `<img src="${image}" alt="">` : '';
  return (
    `<div class="acc-row${image ? '' : ' no-img'}">${picture}<span class="acc-label">${label}</span>` +
    `<div class="acc-track"><div class="acc-fill" style="width:${percent}%"></div></div>` +
    `<span class="acc-value">${value}</span></div>`
  );
}

function showGameOver() {
  clearInterval(timerId);
  clearTimeout(nextQuestionId);
  el('levelBanner').hidden = true;
  mode = 'over';

  const oldBest = loadBest();
  const best = {
    score: Math.max(oldBest.score, score),
    streak: Math.max(oldBest.streak, bestStreak),
    questions: Math.max(oldBest.questions, questionNumber),
    level: Math.max(oldBest.level, level + 1),
  };
  try {
    localStorage.setItem('booleanBattles', JSON.stringify(best));
  } catch {}

  el('newHighScore').hidden = score <= oldBest.score;
  el('finalScore').textContent = score;
  const accuracy = questionNumber ? Math.round((correctCount / questionNumber) * 100) + '%' : '-';
  const rows = [
    ['Level reached', `${level + 1}: ${LEVELS[level].name}`],
    ['Waves faced', wave],
    ['Questions attempted', questionNumber],
    ['Correct', correctCount],
    ['Incorrect', wrongCount],
    ['Timeouts', timeoutCount],
    ['Accuracy', accuracy],
    ['Longest streak', bestStreak],
    ['Highest multiplier', bestMultiplier + '×'],
    ['Fastest timer reached', secondsFor(Math.max(0, questionNumber - 1)) + ' seconds'],
    ['Best score ever', best.score],
    ['Best streak ever', best.streak],
    ['Most questions survived', best.questions],
  ];
  el('results').innerHTML = rows.map((row) => `<tr><td>${row[0]}</td><td>${row[1]}</td></tr>`).join('');
  el('kindBars').innerHTML = Object.keys(ROUND_KINDS)
    .map((kind) => accuracyRow(ROUND_KINDS[kind].label, kindStats[kind]))
    .join('');
  el('gateBars').innerHTML = GATE_NAMES.map((name) => accuracyRow(name, gateStats[name], GATE_IMAGES[name])).join('');
  showScreen('over');
}

// Ends the run early and shows the results.
function endGame() {
  if (mode === 'menu' || mode === 'over') return;
  showGameOver();
}

function showMenu() {
  clearInterval(timerId);
  clearTimeout(nextQuestionId);
  mode = 'menu';
  const best = loadBest();
  el('best').innerHTML = [
    ['High score', best.score],
    ['Best streak', best.streak],
    ['Most questions', best.questions],
    ['Highest level', best.level],
  ]
    .map(([label, value]) => `<div><b>${value}</b><span>${label}</span></div>`)
    .join('');
  showScreen('menu');
}

function openHow() {
  el('how').hidden = false;
  el('closeHow').focus();
}

function closeHow() {
  el('how').hidden = true;
}

// ---------- Controls ----------

el('playButton').onclick = startGame;
el('playAgainButton').onclick = startGame;
el('menuButton').onclick = showMenu;
el('howButton').onclick = openHow;
el('closeHow').onclick = closeHow;
el('how').onclick = (event) => {
  if (event.target === el('how')) closeHow(); // click outside the card
};
el('zeroButton').onclick = () => checkAnswer(0);
el('oneButton').onclick = () => checkAnswer(1);
el('endButton').onclick = endGame;
el('choiceAnswers').onclick = (event) => {
  const button = event.target.closest('.choice');
  if (button) checkAnswer(Number(button.dataset.index));
};

// Keyboard: G or 0 answers 0, H or 1 answers 1; 1 to 4 pick a gate in name-the-gate rounds.
// Holding a key down does not answer twice.
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeHow();
  if (event.repeat || mode !== 'playing') return;
  const key = event.key.toLowerCase();
  if (round.kind === 'name') {
    if (['1', '2', '3', '4'].includes(key)) checkAnswer(Number(key) - 1);
    return;
  }
  if (key === 'g' || key === '0') checkAnswer(0);
  if (key === 'h' || key === '1') checkAnswer(1);
});

// Pause the timer while the player is on another tab.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseTimer();
  else resumeTimer();
});

// Keep the effects layer and the ship lined up when the window changes size.
window.addEventListener('resize', () => {
  if (el('game').hidden) return;
  resizeFx();
  const ship = el('ship');
  const laneWidth = el('lane').clientWidth;
  if (parseFloat(ship.style.left) > laneWidth) ship.style.left = `${laneWidth / 2}px`;
});

el('ship').innerHTML = shipSvg('player');
el('menuShip').innerHTML = shipSvg('menu');
startStars();
drawFx();
showMenu();
