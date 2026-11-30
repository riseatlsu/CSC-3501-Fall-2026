// Boolean Battles: pick the output of a logic gate before time runs out.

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

// Load every picture up front so none shows up late on a 2-second timer.
for (const name of GATE_NAMES) {
  new Image().src = GATE_IMAGES[name];
}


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

// Player stats (reset at the start of every game)
let hp, highestHp, score, streak, bestStreak, bestMultiplier;
let questionNumber, correctCount, wrongCount, timeoutCount, gateStats;

// The current question
let gate, inputA, inputB, correctAnswer;

// Game mode: 'menu', 'playing', 'paused', 'waiting' (between questions) or 'over'
let mode = 'menu';

// Timer
let timeLimit, endTime, timeLeft, timerId, nextQuestionId;

function el(id) {
  return document.getElementById(id);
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
  gateStats = {};
  for (const name of GATE_NAMES) gateStats[name] = { right: 0, total: 0 };
  gate = null;
  showScreen('game');
  nextQuestion();
}

function nextQuestion() {
  // Pick a random gate, but never the same one twice in a row.
  let newGate = gate;
  while (newGate === gate) {
    newGate = GATE_NAMES[Math.floor(Math.random() * GATE_NAMES.length)];
  }
  gate = newGate;

  inputA = Math.round(Math.random());
  inputB = gate === 'NOT' ? null : Math.round(Math.random()); // NOT only has input A
  correctAnswer = GATES[gate](inputA, inputB);

  el('gateName').textContent = '?';
  el('picture').src = GATE_IMAGES[gate];
  el('picture').alt = 'Logic gate symbol';
  if (gate === 'NOT') {
    el('inputs').innerHTML = `<tr><th>A</th><th>Y</th></tr><tr><td>${inputA}</td><td id="y">?</td></tr>`;
  } else {
    el('inputs').innerHTML = `<tr><th>A</th><th>B</th><th>Y</th></tr><tr><td>${inputA}</td><td>${inputB}</td><td id="y">?</td></tr>`;
  }
  el('message').textContent = '';
  updateStats();

  timeLimit = secondsFor(questionNumber) * 1000;
  timeLeft = timeLimit;
  mode = 'paused';
  if (!document.hidden) resumeTimer();
}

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
  el('time').textContent = Math.ceil(msLeft / 1000);
  el('timeBar').style.width = (msLeft / timeLimit) * 100 + '%';
  el('timeBar').style.background = msLeft <= 2000 ? '#d9534f' : '#5b3df5';
}

// choice is 0 or 1, or null when time ran out.
function checkAnswer(choice) {
  if (mode !== 'playing') return; // ignore extra clicks and key presses
  mode = 'waiting';
  clearInterval(timerId);

  const timedOut = choice === null || performance.now() >= endTime;
  const correct = !timedOut && choice === correctAnswer;
  let message;

  gateStats[gate].total++;
  if (correct) {
    gateStats[gate].right++;
    streak++;
    correctCount++;
    const points = 100 * getMultiplier();
    score += points;
    message = `Correct! +${points}`;
    if (streak === 3) {
      hp += 25;
      message += ' | 3 STREAK! DOUBLE POINTS! +25 HP';
    }
    if (streak === 5) {
      hp += 25;
      message += ' | 5 STREAK! 5X POINTS! +25 HP';
    }
    bestStreak = Math.max(bestStreak, streak);
    bestMultiplier = Math.max(bestMultiplier, getMultiplier());
  } else {
    hp = Math.max(0, hp - 10);
    streak = 0;
    if (timedOut) {
      timeoutCount++;
      message = `TIME'S UP! It was ${gate}, so Y = ${correctAnswer}. ${GATE_RULES[gate]} -10 HP`;
    } else {
      wrongCount++;
      message = `Wrong! It was ${gate}, so Y = ${correctAnswer}. ${GATE_RULES[gate]} -10 HP`;
    }
  }

  questionNumber++;
  highestHp = Math.max(highestHp, hp);
  el('gateName').textContent = gate;
  el('y').textContent = correctAnswer;
  el('message').textContent = message;
  updateStats();

  // Correct answers move on quickly; mistakes stay up long enough to read the rule.
  if (hp > 0) {
    nextQuestionId = setTimeout(nextQuestion, correct ? 600 : 2500);
  } else {
    nextQuestionId = setTimeout(showGameOver, 2500);
  }
}

function updateStats() {
  el('hp').textContent = hp;
  el('hpBar').style.width = (hp / highestHp) * 100 + '%'; // bar grows past 100 HP
  el('score').textContent = score;
  el('multiplier').textContent = getMultiplier();
  el('streak').textContent = streak;
}

// Best results are saved in the browser.
function loadBest() {
  try {
    return JSON.parse(localStorage.getItem('booleanBattles')) || { score: 0, streak: 0, questions: 0 };
  } catch {
    return { score: 0, streak: 0, questions: 0 };
  }
}

function showGameOver() {
  mode = 'over';
  const oldBest = loadBest();
  const best = {
    score: Math.max(oldBest.score, score),
    streak: Math.max(oldBest.streak, bestStreak),
    questions: Math.max(oldBest.questions, questionNumber),
  };
  try {
    localStorage.setItem('booleanBattles', JSON.stringify(best));
  } catch {}

  el('newHighScore').hidden = score <= oldBest.score;
  const rows = [
    ['Final score', score],
    ['Questions attempted', questionNumber],
    ['Correct', correctCount],
    ['Incorrect', wrongCount],
    ['Timeouts', timeoutCount],
    ['Accuracy', Math.round((correctCount / questionNumber) * 100) + '%'],
    ['Longest streak', bestStreak],
    ['Highest multiplier', bestMultiplier + 'x'],
    ['Fastest timer reached', secondsFor(questionNumber - 1) + ' seconds'],
    ['Best score ever', best.score],
    ['Best streak ever', best.streak],
    ['Most questions survived', best.questions],
  ];

  for (const name of GATE_NAMES) {
    const s = gateStats[name];
    if (s.total > 0) rows.push([name + ' correct', `${s.right} / ${s.total}`]);
  }

  el('results').innerHTML = rows.map((row) => `<tr><td>${row[0]}</td><td>${row[1]}</td></tr>`).join('');
  showScreen('over');
}

function showMenu() {
  clearInterval(timerId);
  clearTimeout(nextQuestionId);
  mode = 'menu';
  const best = loadBest();
  el('best').textContent = `Best score: ${best.score} | Best streak: ${best.streak} | Most questions: ${best.questions}`;
  showScreen('menu');
}

// Buttons
el('playButton').onclick = startGame;
el('playAgainButton').onclick = startGame;
el('menuButton').onclick = showMenu;
el('howButton').onclick = () => {
  el('how').hidden = !el('how').hidden;
};
el('zeroButton').onclick = () => checkAnswer(0);
el('oneButton').onclick = () => checkAnswer(1);

// Keyboard: G or 0 answers 0, H or 1 answers 1 (G is left of H, like the buttons).
document.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === 'g' || key === '0') checkAnswer(0);
  if (key === 'h' || key === '1') checkAnswer(1);
});

// Pause the timer while the player is on another tab.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseTimer();
  else resumeTimer();
});

showMenu();