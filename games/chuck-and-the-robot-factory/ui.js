'use strict';

// Navigation, learning modals, and mission panels.
function updateNav() {
    nav.innerHTML = LEVELS.map((l, i) => {
        const complete = completedLevels.has(l.id);
        const locked = i + 1 > unlocked;
        return `<button type="button" class="level-link ${i === levelIndex ? 'active' : ''} ${complete ? 'complete' : ''}"
      data-level="${i}" ${locked ? 'disabled title="Finish the previous level to unlock"' : ''}>
      <span class="level-num">${complete ? '✓' : pad(l.id)}</span>
      <span class="level-info"><strong>${esc(l.label)}</strong><small>${esc(l.short)}</small></span>
      ${locked ? '<span class="level-lock">⌁</span>' : ''}
    </button>`;
    }).join('');
    nav.querySelectorAll('[data-level]').forEach(button => button.addEventListener('click', () => beginLevel(Number(button.dataset.level))));
}
function buildGroupedItemChecklist(items) {
    const groups = new Map();
    for (const item of items) {
        if (!groups.has(item.type)) {
            groups.set(item.type, {
                collected: 0,
                total: 0
            });
        }
        const group = groups.get(item.type);
        group.total++;
        if (collected.has(item.id)) {
            group.collected++;
        }
    }
    return [...groups.entries()].map(([type, counts]) => `
    <div class="check-item ${counts.collected === counts.total ? 'done' : ''}">
      <span class="item-icon">${ICONS[type] || '◆'}</span>
      <strong>${esc(ITEM_NAMES[type] || type)}</strong>
      <span class="check-state">
        ${counts.collected}/${counts.total}
      </span>
    </div>
  `).join('');
}
function updateUI() {
    const l = level();
    // Level information
    document.querySelector('#crumbLevel').textContent =
        'SECTOR ' + pad(l.id);
    document.querySelector('#chapter').textContent =
        `MODULE ${pad(l.id)} — ${l.short}`;
    document.querySelector('#levelHeading').textContent = l.label;
    document.querySelector('#levelDesc').textContent = l.subtitle;
    document.querySelector('#levelCount').textContent = pad(l.id);
    document.querySelector('#skillLabel').textContent = l.skill;
    // Dynamic collectible requirements
    document.querySelector('#statusLabel').textContent =
        allItemsCollected() ? 'EXIT UNLOCKED' : 'COLLECTING PARTS';
    document.querySelector('#missionText').textContent =
        allItemsCollected()
            ? 'All parts recovered! Guide Chuck to the glowing exit in the lower-right area.'
            : `Explore the factory, solve ${requiredItems()} C operator challenge${requiredItems() === 1 ? '' : 's'}, and recover the required parts.`;
    // Overall item progress
    document.querySelector('#progressText').textContent =
        `${collected.size} / ${requiredItems()}`;
    document.querySelector('#progressFill').style.width =
        (requiredItems() ? collected.size / requiredItems() * 100 : 100) + '%';
    // Group collectibles by item type
    document.querySelector('#itemChecklist').innerHTML =
        buildGroupedItemChecklist(l.items);
    // Player instructions
    document.querySelector('#fieldNote').textContent =
        allItemsCollected()
            ? 'The exit is now active. Walk Chuck onto the EXIT tile to finish the level.'
            : 'Use WASD or arrow keys to move Chuck. Step onto a glowing part to begin its C challenge.';
    // Factory machine status
    document.querySelector('#machineExpression').textContent =
        lastMachineResult
            ? lastMachineResult.expression
            : 'No expression executed yet';
    document.querySelector('#machineResult').textContent =
        lastMachineResult
            ? lastMachineResult.value
            : 'Awaiting first item';
    document.querySelector('#machineDescription').textContent =
        lastMachineResult
            ? lastMachineResult.description
            : 'Solve a C challenge to change the factory state.';
    updateNav();
}
function showCompletedLevel() {
    const l = level();
    const recovered = completedItems[l.id] || l.items.map(item => item.id);
    const grouped = new Map();
    for (const item of l.items.filter(item => recovered.includes(item.id))) {
        grouped.set(item.type, (grouped.get(item.type) || 0) + 1);
    }
    const recoveredText = [...grouped.entries()]
        .map(([type, count]) => `${count} × ${ITEM_NAMES[type] || type}`).join(', ') || 'No items recorded';
    const acquiredSkills = LEVELS.filter(entry => completedLevels.has(entry.id))
        .map(entry => entry.skill).join(' • ');
    show(`<div class="modal-brow">✓ SECTOR ${pad(l.id)} / PREVIOUSLY COMPLETED</div>
    <div class="award">🏆</div><h2>Sector Cleared</h2>
    <p>You have already mastered <strong>${esc(l.skill)}</strong>. Your progress is saved.</p>
    <div class="score-list">
      <div class="score-row"><span>PARTS RECOVERED</span><strong>${recovered.length} / ${l.items.length}</strong></div>
      <div class="score-row"><span>ITEMS</span><strong>${esc(recoveredText)}</strong></div>
      <div class="score-row"><span>SKILL ACQUIRED</span><strong>${esc(l.skill)}</strong></div>
    </div>
    <div class="lesson-note"><strong>YOUR ACQUIRED SKILLS</strong><p>${esc(acquiredSkills)}</p></div>
    <p>${esc(l.recap)}</p>
    <div class="modal-actions">
      <button id="replayCompleted" class="secondary-button" type="button">REPLAY THIS SECTOR →</button>
      ${levelIndex + 1 < LEVELS.length && levelIndex + 2 <= unlocked
        ? '<button id="continueCompleted" class="primary-button" type="button">CONTINUE TO NEXT SECTOR →</button>' : ''}
    </div>`);
    document.querySelector('#replayCompleted').addEventListener('click', () => beginLevel(levelIndex, true));
    const continueButton = document.querySelector('#continueCompleted');
    if (levelIndex + 1 < LEVELS.length && levelIndex + 2 <= unlocked) {
        continueButton.addEventListener('click', () => beginLevel(levelIndex + 1));
    }
}

function showLesson() {
  const l = level();
  show(`
    <div class="modal-brow">✦ NEW SKILL ACQUIRED — SECTOR ${pad(l.id)}</div>
    <span class="lesson-label">CHUCK TRAINING / ${esc(l.short)}</span>
    <h2>${esc(l.skill)}</h2>
    <p>${esc(l.lesson)}</p>
    <div class="operator-tags">
      ${l.operatorTags.map(t => `<span>${esc(t)}</span>`).join('')}
    </div>
    <div class="code-card">
      <div class="code-label">C PROGRAMMING EXAMPLE</div>
      <pre>${esc(l.example)}</pre>
    </div>
    <div class="lesson-note">${esc(l.caution)}</div>
    <div class="hardware-link">
      <strong>FACTORY / HARDWARE CONNECTION</strong>
      <div>${esc(HARDWARE_LINKS[levelIndex])}</div>
    </div>
    <div class="modal-actions">
      <button class="primary-button" id="startLevel" type="button">LET'S EXPLORE →</button>
    </div>
  `);

  document.querySelector('#startLevel').addEventListener('click', () => {
    hide();
    toast(`Chuck learned ${l.skill}! Find the glowing parts.`);
  });
}

function showChallenge(item) {
  challenge = item;
  chosen = null;
  submitting = false;

  show(`
    <div class="modal-brow">ITEM DISCOVERED — ${esc(level().short)} TEST</div>
    <h2>Earn your ${esc(item.title)}.</h2>
    <p>Choose the missing operator, then explain <strong>why it works in C</strong>.
       Chuck only earns this part after a correct answer.</p>
    <div class="challenge-item">
      <div class="big-item-icon">${ICONS[item.type]}</div>
      <div>
        <strong>${esc(item.title)}</strong>
        <small>CHALLENGE ${level().items.indexOf(item) + 1} OF ${requiredItems()}</small>
      </div>
    </div>
    <p class="modal-question">${esc(item.prompt)}</p>
    <div class="code-card">
      <div class="code-label">FILL IN THE QUESTION MARK (?)</div>
      <pre>${esc(item.code)}</pre>
    </div>
    <div class="field-label">01 / CHOOSE THE OPERATOR</div>
    <div class="operator-choices" id="choices">
      ${item.options.map(option => `
        <button type="button" class="operator-choice" data-operator="${esc(option)}">
          ${esc(option)}
        </button>
      `).join('')}
    </div>
    <label class="field-label" for="predictedValue">02 / PREDICT THE C RESULT</label>
    <div class="value-predict">
      <input id="predictedValue" type="text" maxlength="11" inputmode="text"
             autocomplete="off" spellcheck="false" placeholder="e.g. 7"
             aria-describedby="predictHint">
      <span id="predictHint">Enter the integer result (up to 10 digits, with an optional minus sign).</span>
    </div>
    <label class="field-label" for="why">03 / EXPLAIN YOUR REASONING</label>
    <textarea class="answer-area" id="why" maxlength="900" required
              aria-describedby="whyHint"
              placeholder="For example: This operator ... because ..."></textarea>
    <div id="whyHint" class="tutor-caption">
      Explain the operation and its result (18–900 characters).
      <span id="whyCount">0 / 900</span>
    </div>
    <div id="feedback" class="feedback hide" role="status" aria-live="polite">
      <strong id="feedbackTitle"></strong>
      <p id="feedbackBody"></p>
    </div>
    <div id="runtimePreview" class="runtime-preview hide" role="status">
      <strong>✓ C EXPRESSION APPLIED TO THE FACTORY</strong>
      <pre id="completedCode"></pre>
      <p id="runtimeExplanation"></p>
    </div>
    <div class="tutor-caption" id="tutorCaption">
      ${tutorOnline ? 'LIVE AI TUTOR EVALUATES EXPLANATIONS'
        : 'OFFLINE PRACTICE CHECKER — KEYWORD HEURISTICS, NOT AI'}
    </div>
    <div class="modal-actions">
      <button class="secondary-button" type="button" id="cancelChallenge">BACK TO MAP</button>
      <button class="primary-button" type="button" id="submitAnswer">CHECK ANSWER →</button>
      <button class="primary-button hide" type="button" id="collectItem">
        COLLECT ${ICONS[item.type]} →
      </button>
    </div>
  `);

  document.querySelectorAll('[data-operator]').forEach(button => {
    button.addEventListener('click', () => {
      chosen = button.dataset.operator;
      document.querySelectorAll('.operator-choice').forEach(candidate => {
        candidate.classList.toggle('selected', candidate.dataset.operator === chosen);
      });
    });
  });

  document.querySelector('#why').addEventListener('input', event => {
    document.querySelector('#whyCount').textContent =
      `${event.target.value.length} / ${EXPLANATION_MAX}`;
  });
  document.querySelector('#cancelChallenge').addEventListener('click', () => {
    challenge = null;
    hide();
    toast('Step onto that part again to retry.');
  });
  document.querySelector('#submitAnswer').addEventListener('click', checkAnswer);
  document.querySelector('#collectItem').addEventListener('click', collectItem);
}
