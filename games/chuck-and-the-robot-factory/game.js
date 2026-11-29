// Connect the approved C-operator lessons to observable machine-state changes.
// These values simulate each correctly evaluated C statement; no arbitrary JS evaluation is used.
const HARDWARE_LINKS = [
    'Arithmetic operators model the calculations a processor ALU performs on integer values. Watch the resulting numbers drive factory mechanisms.',
    'Assignment updates stored program state. The factory console shows a value changing after an assignment statement.',
    'Counters are common in machine control loops. Increment and decrement let Chuck update a stored count one step at a time.',
    'Comparison results become 1 (true) or 0 (false) in C. These results can control which branch or factory circuit is activated.',
    'Logical operators combine 0/1 signals like AND, OR, and NOT gates, connecting C conditions to digital logic.'
];
const ICONS = { battery: '⚡', gear: '⚙', key: '🗝' };
const ITEM_NAMES = { battery: 'Power Cell', gear: 'Gear Part', key: 'Exit Key' };
const STORAGE_KEY = 'chuck-factory-unlocked-v1';
const PROGRESS_KEY = 'chuck-factory-progress-v2';
const OPERATOR_MEANINGS = {
  '+': 'adds values',
  '-': 'subtracts the right value',
  '*': 'multiplies values',
  '/': 'divides the left value by the right',
  '+=': 'adds to the variable and stores the result',
  '-=': 'subtracts from the variable and stores the result',
  '*=': 'multiplies the variable and stores the result',
  '/=': 'divides the variable and stores the result',
  '++': 'increases a variable by one',
  '--': 'decreases a variable by one',
  '==': 'compares values for equality',
  '!=': 'compares whether values differ',
  '=': 'assigns a value instead of comparing',
  '>': 'tests strict greater-than',
  '>=': 'tests greater-than or equal-to',
  '<=': 'tests less-than or equal-to',
  '&&': 'requires both conditions to be true',
  '||': 'requires at least one condition to be true',
  '!': 'reverses a truth value'
};
const canvas = document.querySelector('#factoryCanvas');
const ctx = canvas.getContext('2d');
const overlay = document.querySelector('#overlay');
const modal = document.querySelector('#modal');
const toastEl = document.querySelector('#toast');
const nav = document.querySelector('#levelNav');
const W = 13, H = 9, T = 70;
let levelIndex = 0, collected = new Set(), player = { x: 1, y: 1, vx: 1, vy: 1 };
let challenge = null, chosen = null, tutorOnline = false, submitting = false;
let lockedByModal = false, unlocked = 1, toastTimeout, lastMachineResult = null;
// Keep compatibility with older saves that only recorded the highest unlocked sector.
try {
    unlocked = Math.max(1, Math.min(LEVELS.length, Number(localStorage.getItem(STORAGE_KEY)) || 1));
}
catch { }
let completedLevels = new Set();
let savedItems = {};
let completedItems = {};
let currentLevelId = LEVELS[Math.max(0, unlocked - 1)].id;
let replayLevelId = null;
let savedLayouts = {}; // Persist each level's maze and item positions.
let savedQuestionVersions = {}; // Keep values from already collected items.
let lastQuestionCodes = {}; // Avoid repeating the previous numeric problem on refresh.
function validItemIds(l, ids) {
    if (!Array.isArray(ids))
        return [];
    const allowed = new Set(l.items.map(item => item.id));
    return [...new Set(ids.filter(id => allowed.has(id)))];
}
function restoreProgress() {
    let data = null;
    try {
        data = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
    }
    catch (error) {
        console.warn('Invalid saved game; using legacy progress.', error);
    }
    if (data && typeof data === 'object' && Array.isArray(data.completedLevels)) {
        savedLayouts = data.layouts && typeof data.layouts === 'object' && !Array.isArray(data.layouts)
            ? data.layouts : {};
        savedQuestionVersions = data.questionVersions && typeof data.questionVersions === 'object'
            ? data.questionVersions : {};
        lastQuestionCodes = data.lastQuestionCodes && typeof data.lastQuestionCodes === 'object'
            ? data.lastQuestionCodes : {};
        completedLevels = new Set(data.completedLevels.filter(id => LEVELS.some(l => l.id === id)));
        for (const l of LEVELS) {
            const key = String(l.id);
            savedItems[key] = validItemIds(l, data.savedItems?.[key]);
            if (completedLevels.has(l.id)) {
                // A completed sector retains its full recovery record even during replay.
                completedItems[key] = validItemIds(l, data.completedItems?.[key]);
                if (!completedItems[key].length)
                    completedItems[key] = l.items.map(item => item.id);
            }
        }
        if (LEVELS.some(l => l.id === data.currentLevelId)) {
            currentLevelId = data.currentLevelId;
        }
        if (LEVELS.some(l => l.id === data.replayLevelId) && completedLevels.has(data.replayLevelId)) {
            replayLevelId = data.replayLevelId;
        }
        const savedUnlocked = Number(data.unlocked);
        if (Number.isInteger(savedUnlocked)) {
            unlocked = Math.max(unlocked, Math.min(LEVELS.length, Math.max(1, savedUnlocked)));
        }
        for (const l of LEVELS) {
            if (completedLevels.has(l.id))
                unlocked = Math.max(unlocked, Math.min(LEVELS.length, l.id + 1));
        }
    }
    else {
        // Prior releases used 'unlocked' as an implicit record of earlier completed levels.
        for (let i = 0; i < unlocked - 1; i++) {
            completedLevels.add(LEVELS[i].id);
            completedItems[LEVELS[i].id] = LEVELS[i].items.map(item => item.id);
        }
    }
    if (!LEVELS.some((l, i) => l.id === currentLevelId && i < unlocked)) {
        currentLevelId = LEVELS[Math.max(0, unlocked - 1)].id;
    }
}
function saveProgress() {
    try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify({
            unlocked,
            currentLevelId,
            replayLevelId,
            completedLevels: [...completedLevels],
            savedItems,
            completedItems,
            layouts: savedLayouts,
            questionVersions: savedQuestionVersions,
            lastQuestionCodes
        }));
        localStorage.setItem(STORAGE_KEY, String(unlocked));
    }
    catch (error) {
        console.warn('Could not save game progress.', error);
    }
}
restoreProgress();
function esc(value) { return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function level() { return LEVELS[levelIndex]; }
// Change values for unanswered questions on refresh, entry and replay.
// Previously solved items keep their own values for accurate machine history.
function refreshQuestions(l) {
    const previous = savedQuestionVersions[l.id] || {};
    const recovered = new Set(savedItems[l.id] || []);
    l.items = l.items.map(item => {
        const before = previous[item.id];
        if (recovered.has(item.id) && ChuckQuestions.validSnapshot(before)) {
            return { ...item, ...before };
        }
        let fresh;
        for (let attempt = 0; attempt < 30; attempt++) {
            fresh = ChuckQuestions.variant(item);
            if (fresh.code !== lastQuestionCodes[item.id])
                break;
        }
        previous[item.id] = ChuckQuestions.snapshot(fresh);
        lastQuestionCodes[item.id] = fresh.code;
        return fresh;
    });
    savedQuestionVersions[l.id] = previous;
}
// Collectible requirements are defined by each level, not a hardcoded number.
function requiredItems() { return level().items.length; }
function allItemsCollected() { return collected.size >= requiredItems(); }
function totalChallenges() { return LEVELS.reduce((total, l) => total + l.items.length, 0); }
function itemCountLabel(count) { return `${count} item${count === 1 ? '' : 's'}`; }
function show(html) { ChuckControls.reset(); modal.innerHTML = html; overlay.hidden = false; lockedByModal = true; }
function hide() { overlay.hidden = true; lockedByModal = false; modal.innerHTML = ''; }
function toast(message) { toastEl.textContent = message; toastEl.classList.add('visible'); clearTimeout(toastTimeout); toastTimeout = setTimeout(() => toastEl.classList.remove('visible'), 2500); }
function pad(n) { return String(n).padStart(2, '0'); }
function beginLevel(idx, replay = false) {
    if (idx < 0 || idx >= LEVELS.length || idx + 1 > unlocked)
        return;
    levelIndex = idx;
    const l = level();
    ensureLevelLayout(l, replay);
    currentLevelId = l.id;
    const complete = completedLevels.has(l.id);
    if (replay) {
        // A replay starts from zero, but completion history stays untouched.
        replayLevelId = l.id;
        savedItems[l.id] = [];
        collected = new Set();
    }
    else if (complete && replayLevelId !== l.id) {
        // Show earned items when revisiting a completed sector.
        collected = new Set(validItemIds(l, completedItems[l.id]));
    }
    else {
        // Restore interrupted first playthroughs and interrupted replays.
        collected = new Set(validItemIds(l, savedItems[l.id]));
    }
    refreshQuestions(l);
    lastMachineResult = null;
    const lastRecovered = [...l.items].reverse().find(item => collected.has(item.id));
    if (lastRecovered) {
        const effect = [`C result: ${lastRecovered.outcome}`, lastRecovered.teach];
        lastMachineResult = {
            expression: lastRecovered.code.replace('?', lastRecovered.correct),
            value: effect[0], description: effect[1]
        };
    }
    player = { x: 1, y: 1, vx: 1, vy: 1 };
    chosen = null;
    challenge = null;
    submitting = false;
    saveProgress();
    updateUI();
    if (complete && !replay && replayLevelId !== l.id)
        showCompletedLevel();
    else
        showLesson();
}
const EXPLANATION_MIN = 18, EXPLANATION_MAX = 900;
function validateExplanation(value) {
    const reason = value.trim().replace(/\s+/g, ' ');
    if (!reason)
        return 'Enter an explanation of the operator and its result.';
    if (value.length > EXPLANATION_MAX)
        return 'Keep your explanation within 900 characters.';
    if (reason.length < EXPLANATION_MIN)
        return 'Use at least 18 characters to explain the operation and its result.';
    return '';
}
function feedbackResult(ok, title, message) { const box = document.querySelector('#feedback'); box.classList.remove('hide'); box.classList.toggle('good', ok); document.querySelector('#feedbackTitle').textContent = title; document.querySelector('#feedbackBody').textContent = message; }
// Allow one small spelling mistake in longer operation keywords only.
const SPELLING_FORMS = {
    add: ['addition'], multipl: ['multiply', 'multiplies', 'multiplication'],
    multip: ['multiply', 'multiplies', 'multiplication'], divid: ['divide', 'divides', 'dividing'],
    subtract: ['subtract', 'subtracts', 'subtraction'], increment: ['increment', 'increments'],
    decrement: ['decrement', 'decrements'], compar: ['compare', 'compares', 'comparison'],
    assign: ['assign', 'assigns', 'assignment'], increase: ['increase', 'increases'],
    decrease: ['decrease', 'decreases'], prefix: ['prefix'], postfix: ['postfix'],
    negat: ['negate', 'negation']
};
function oneSpellingEdit(a, b) {
    if (a === b)
        return true;
    if (Math.abs(a.length - b.length) > 1)
        return false;
    if (a.length === b.length) {
        const mismatches = [];
        for (let i = 0; i < a.length; i++)
            if (a[i] !== b[i])
                mismatches.push(i);
        if (mismatches.length === 1)
            return true;
        if (mismatches.length !== 2)
            return false;
        const [i, j] = mismatches;
        return j === i + 1 && a[i] === b[j] && a[j] === b[i];
    }
    const [longer, shorter] = a.length > b.length ? [a, b] : [b, a];
    for (let i = 0; i < longer.length; i++)
        if (longer.slice(0, i) + longer.slice(i + 1) === shorter)
            return true;
    return false;
}
function matchesPracticeTerm(low, words, term) {
    if (low.includes(term))
        return true;
    const forms = SPELLING_FORMS[term] || [];
    return forms.some(form => words.some(word => word.length >= 5 && oneSpellingEdit(word, form)));
}
function localJudge(item, reason) {
    const validation = validateExplanation(reason);
    if (validation)
        return { correct: false, feedback: validation };
    const low = reason.toLowerCase().replace(/\s+/g, ' ').trim();
    if (low.split(/\s+/).length < 5) {
        return {
            correct: false,
            feedback: 'Explain what this operator does AND what happens to the values. Write at least one complete sentence.'
        };
    }
    const words = low.match(/[a-z]+/g) || [];
    const hits = item.terms.filter(term => matchesPracticeTerm(low, words, term));
    const hasMechanism = hits.some(term => !/^\d+$/.test(term));
    if (!hasMechanism) {
        return {
            correct: false,
            feedback: `Good operator choice. Now describe the actual operation, not just the final answer. Hint: ${item.teach}`
        };
    }
    if (hits.length < 2 && !/because|which|result|becomes|giving|gives|equals|equal to|makes|produces|returns|changes|evaluates|updates|means|so that/.test(low)) {
        return {
            correct: false,
            feedback: `Tell Chuck what value or condition results from this operator. Hint: ${item.teach}`
        };
    }
    return {
        correct: true,
        feedback: `That's a reasonable explanation for this practice check. ${item.teach}`
    };
}
async function checkAnswer() {
    if (!challenge || submitting)
        return;
    const rawReason = document.querySelector('#why').value;
    const reason = rawReason.trim().replace(/\s+/g, ' ');
    if (!chosen) {
        feedbackResult(false, 'PICK AN OPERATOR', 'Choose the missing C operator first.');
        return;
    }
    if (chosen !== challenge.correct) {
        feedbackResult(false, 'NOT QUITE', `The ${chosen} operator ${OPERATOR_MEANINGS[chosen] || 'does not match the task'}. Re-read the required operation and choose the one that accomplishes it.`);
        return;
    }
    const predicted = document.querySelector('#predictedValue').value.trim();
    if (!/^-?\d{1,10}$/.test(predicted)) {
        feedbackResult(false, 'PREDICT THE RESULT', 'Before collecting the part, enter a whole number with up to 10 digits and an optional minus sign.');
        return;
    }
    if (Number(predicted) !== Number(challenge.outcome)) {
        feedbackResult(false, 'RECHECK THE C RESULT', `You selected the right operator, but the output is not ${predicted}. Walk through the operands and the operator again. Hint: ${challenge.teach}`);
        return;
    }
    const validation = validateExplanation(rawReason);
    if (validation) {
        feedbackResult(false, 'CHECK YOUR EXPLANATION', validation);
        return;
    }
    submitting = true;
    const submit = document.querySelector('#submitAnswer');
    submit.disabled = true;
    submit.textContent = tutorOnline ? 'ASKING AI TUTOR…' : 'CHECKING EXPLANATION…';
    let result;
    if (tutorOnline) {
        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 12000);
            const response = await fetch('/api/grade', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ levelId: level().id, challengeId: challenge.id, operator: chosen, explanation: reason }), signal: controller.signal });
            clearTimeout(timeout);
            if (!response.ok)
                throw new Error(`AI unavailable (${response.status})`);
            result = await response.json();
            if (typeof result.correct !== 'boolean' || typeof result.feedback !== 'string')
                throw new Error('Invalid AI response');
        }
        catch {
            result = localJudge(challenge, reason);
            result.feedback += ' (AI temporarily unavailable; this was checked using the offline practice rules.)';
        }
    }
    else
        result = localJudge(challenge, reason);
    feedbackResult(result.correct, result.correct ? '✓ GOOD REASONING' : 'RETRY THE EXPLANATION', result.feedback);
    if (result.correct) {
        document.querySelector('#submitAnswer').classList.add('hide');
        document.querySelector('#collectItem').classList.remove('hide');
        document.querySelector('#cancelChallenge').classList.add('hide');
        document.querySelector('#why').disabled = true;
        document.querySelector('#predictedValue').disabled = true;
        document.querySelectorAll('[data-operator]').forEach(btn => btn.disabled = true);
        const runtime = document.querySelector('#runtimePreview');
        runtime.classList.remove('hide');
        document.querySelector('#completedCode').textContent = challenge.code.replace('?', challenge.correct);
        document.querySelector('#runtimeExplanation').textContent = `C result: ${challenge.outcome}. ${challenge.teach} This result enables the item recovery mechanism.`;
    }
    else {
        submit.disabled = false;
        submit.textContent = 'RECHECK ANSWER →';
    }
    submitting = false;
}
function collectItem() {
  if (!challenge || collected.has(challenge.id)) return;
  const name = challenge.title;
  lastMachineResult = {
    expression: challenge.code.replace('?', challenge.correct),
    value: `C result: ${challenge.outcome}`,
    description: challenge.teach
  };
  collected.add(challenge.id);
  savedItems[level().id] = [...collected];
  saveProgress();
  challenge = null;
  hide();
  updateUI();
  toast(`${name} collected! ${collected.size}/${requiredItems()} parts recovered.`);
  if (allItemsCollected()) {
    setTimeout(() => toast('EXIT UNLOCKED — head to the orange gate!'), 700);
  }
}

function tryMove(dx, dy) {
  if (lockedByModal) return;
  const nx = player.x + dx;
  const ny = player.y + dy;
  const line = level().map[ny];
  if (!line || line[nx] === '#' || line[nx] === undefined) return;

  if (nx === 11 && ny === 7) {
    if (!allItemsCollected()) {
      const missing = requiredItems() - collected.size;
      toast(`EXIT LOCKED — find ${itemCountLabel(missing)} more.`);
      return;
    }
    player.x = nx;
    player.y = ny;
    completeLevel();
    return;
  }

  player.x = nx;
  player.y = ny;
  const item = level().items.find(p =>
    p.x === nx && p.y === ny && !collected.has(p.id)
  );
  if (item) showChallenge(item);
}

function completeLevel() {
  const l = level();
  completedLevels.add(l.id);
  completedItems[l.id] = [...collected];
  savedItems[l.id] = [...collected];
  if (replayLevelId === l.id) replayLevelId = null;
  unlocked = Math.max(unlocked, Math.min(l.id + 1, LEVELS.length));
  saveProgress();
  updateNav();

  if (levelIndex === LEVELS.length - 1) {
    show(`
      <div class="modal-brow">TRAINING COMPLETE / ALL SYSTEMS ONLINE</div>
      <div class="award">🏆</div>
      <h2>Chuck is officially a C operator pro.</h2>
      <p>You collected all ${totalChallenges()} factory parts and practiced arithmetic,
         assignment, increment/decrement, comparison, and logical operators.</p>
      <div class="lesson-note">${esc(l.recap)}</div>
      <div class="score-list">
        <div class="score-row"><span>SECTORS COMPLETED</span>
          <strong>${LEVELS.length} / ${LEVELS.length}</strong></div>
        <div class="score-row"><span>CHALLENGES MASTERED</span>
          <strong>${totalChallenges()} / ${totalChallenges()}</strong></div>
        <div class="score-row"><span>EXIT STATUS</span>
          <strong>FACTORY CLEARED ✓</strong></div>
      </div>
      <div class="modal-actions">
        <button id="replay" class="primary-button" type="button">
          REPLAY FROM SECTOR 01 →
        </button>
      </div>
    `);
    document.querySelector('#replay').addEventListener('click', () => beginLevel(0, true));
    return;
  }

  show(`
    <div class="modal-brow">✓ SECTOR ${pad(l.id)} CLEARED</div>
    <div class="award">${l.id === 1 ? '🔧' : l.id === 2 ? '🔋' : l.id === 3 ? '⚙️' : '🛠️'}</div>
    <h2>Nice work, operator!</h2>
    <p>${esc(l.recap)}</p>
    <div class="score-list">
      <div class="score-row"><span>PARTS RECOVERED</span>
        <strong>${requiredItems()} / ${requiredItems()}</strong></div>
      <div class="score-row"><span>NEW SKILL</span><strong>${esc(l.skill)}</strong></div>
      <div class="score-row"><span>NEXT SECTOR</span>
        <strong>${esc(LEVELS[levelIndex + 1].label)}</strong></div>
    </div>
    <div class="modal-actions">
      <button id="nextLevel" class="primary-button" type="button">NEXT SECTOR →</button>
    </div>
  `);
  document.querySelector('#nextLevel').addEventListener('click', () => beginLevel(levelIndex + 1));
}

function initEvents() {
    ChuckControls.init();
    document.querySelector('#helpButton').addEventListener('click', () => { if (challenge)
        return; showLesson(); });
    document.querySelector('#resetButton').addEventListener('click', () => {
        if (confirm('Reset all saved level progress and restart at Sector 01?')) {
            unlocked = 1;
            completedLevels.clear();
            savedItems = {};
            completedItems = {};
            savedLayouts = {};
            savedQuestionVersions = {};
            lastQuestionCodes = {};
            replayLevelId = null;
            currentLevelId = LEVELS[0].id;
            try {
                localStorage.removeItem(STORAGE_KEY);
                localStorage.removeItem(PROGRESS_KEY);
            }
            catch { }
            beginLevel(0);
        }
    });
}
async function checkTutorConnection() { if (location.protocol === 'file:')
    return; try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 2500);
    const res = await fetch('/api/status', { signal: controller.signal });
    clearTimeout(tid);
    const data = await res.json();
    tutorOnline = !!data.aiEnabled;
    const badge = document.querySelector('#tutorMode');
    badge.textContent = tutorOnline ? '● LIVE AI TUTOR' : '● PRACTICE CHECKER';
    badge.classList.toggle('live', tutorOnline);
}
catch {
    tutorOnline = false;
} }
initEvents();
const resumeIndex = LEVELS.findIndex(l => l.id === currentLevelId);
beginLevel(resumeIndex >= 0 && resumeIndex < unlocked ? resumeIndex : Math.max(0, unlocked - 1));
checkTutorConnection();
requestAnimationFrame(draw);
