
const LANES = window.LANES || [];
const REDEMPTION = window.REDEMPTION || {};
const MAX_LIVES = 3;
const QUESTIONS_PER_LANE = 2;
const QUESTION_SECONDS = 45;
let S;
const previewCar = typeof document.querySelector === "function" ? document.querySelector("#screen .preview-car") : null;
if (previewCar && typeof LSU_CAR === "string") previewCar.innerHTML = LSU_CAR;
const START_HTML = document.getElementById("screen") ?
    document.getElementById("screen").innerHTML : "";
const shuffle = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };

let onStartScreen = true;
let honkTimer = null;
let questionTimer = null;

function clearQuestionTimer() {
    if (questionTimer !== null) {
        clearInterval(questionTimer);
        questionTimer = null;
    }
}

function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
}

function updateTimerUI() {
    const el = document.getElementById("q-timer");
    if (!el || !S) return;
    el.textContent = `${S.timeLeft}s`;
    el.classList.toggle("warn", S.timeLeft <= 15 && S.timeLeft > 7);
    el.classList.toggle("urgent", S.timeLeft <= 7);
}

function startQuestionTimer() {
    clearQuestionTimer();
    S.timeLeft = QUESTION_SECONDS;
    updateTimerUI();
    questionTimer = setInterval(() => {
        if (!S || S.locked) {
            clearQuestionTimer();
            return;
        }
        S.timeLeft--;
        S.totalSeconds++;
        updateTimerUI();
        if (S.timeLeft <= 0) {
            clearQuestionTimer();
            S.locked = true;
            document.querySelectorAll(".opt, .tog, .switch, #sub").forEach(el => {
                el.disabled = true;
            });
            resolve(false, true);
        }
    }, 1000);
}

function playSfx(name, options) {
    if (!window.AudioManager) return null;
    try {
        return window.AudioManager.playSFX(name, options);
    } catch (e) {
        return null;
    }
}

function clearHonkTimer() {
    if (honkTimer !== null) {
        clearTimeout(honkTimer);
        honkTimer = null;
    }
}

function syncMuteButton() {
    if (!window.AudioManager) return;
    const muted = window.AudioManager.isMuted();
    const btn = document.getElementById("mute-btn");
    if (btn) {
        btn.textContent = muted ? "Sound: OFF" : "Sound: ON";
        btn.classList.toggle("muted", muted);
    }
}

function unlockMenuAudio(e) {
    if (!onStartScreen) {
        detachMenuUnlock();
        return;
    }
    if (e && e.target && typeof e.target.closest === "function") {
        if (e.target.closest("#start-btn") || e.target.closest("#mute-btn")) return;
    }
    detachMenuUnlock();
    if (window.AudioManager && !window.AudioManager.isMuted() && !window.AudioManager.getCurrentTrack()) {
        window.AudioManager.playMusic("menu");
    }
}

function attachMenuUnlock() {
    document.addEventListener("pointerdown", unlockMenuAudio, { capture: true });
    document.addEventListener("keydown", unlockMenuAudio, { capture: true });
}

function detachMenuUnlock() {
    document.removeEventListener("pointerdown", unlockMenuAudio, { capture: true });
    document.removeEventListener("keydown", unlockMenuAudio, { capture: true });
}

function triggerPop(el, cls) {
    if (!el || !el.classList) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
}

function honkHorn(el) {
    playSfx("honk");
    triggerPop(el, "honk-pop");
}

function roarTiger(el) {
    playSfx("tigerRoar");
    triggerPop(el, "roar-pop");
}

function statCards(items) {
    return `<div class="stat-grid">${items.map(s => `<div class="stat-card"><span>${s.label}</span><b>${s.value}</b></div>`).join("")}</div>`;
}

function handleMcqKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (onStartScreen || !S || S.locked || !S.cur || S.cur.t !== "mc" || !Array.isArray(S.cur.order)) return;
    const key = String(e.key || "").toUpperCase();
    const idx = key >= "1" && key <= "4" ? Number(key) - 1 : ["A", "B", "C", "D"].indexOf(key);
    if (idx >= 0 && idx < S.cur.order.length) {
        if (typeof e.preventDefault === "function") e.preventDefault();
        pick(idx);
    }
}

function startRace() {
    onStartScreen = false;
    detachMenuUnlock();
    clearHonkTimer();
    playSfx("engineStart");
    showQuestion(false);
}

function nextQuestion() {
    playSfx("buttonClick");
    showQuestion(false);
}

function startRedemption() {
    playSfx("buttonClick");
    showQuestion(true);
}

function goGameOver() {
    playSfx("buttonClick");
    showGameOver();
}

function newGame() {
    const count = LANES[0] ? LANES[0].qs.length : 1;
    const firstQ = Math.floor(Math.random() * count);
    S = {
        lane: 0,
        qi: firstQ,
        laneCleared: 0,
        lives: MAX_LIVES,
        usedRedemption: false,
        mistakes: 0,
        correct: 0,
        locked: false,
        solvedInLane: [],
        attemptedInLane: [firstQ],
        timeLeft: QUESTION_SECONDS,
        totalSeconds: 0,
        streak: 0,
        bestStreak: 0
    };
}

function isInteractiveQ(laneIdx, qIdx) {
    const q = LANES[laneIdx] && LANES[laneIdx].qs[qIdx];
    return Boolean(q && (q.t === "circuit" || q.t === "fill" || q.t === "adder"));
}

function pickNextInLane(excludeCurrent) {
    const count = LANES[S.lane].qs.length;
    const all = Array.from({ length: count }, (_, i) => i);
    let pool = all.filter(i => !S.attemptedInLane.includes(i) && !S.solvedInLane.includes(i));
    if (!pool.length) {
        S.attemptedInLane = excludeCurrent ? [...S.solvedInLane, S.qi] : [...S.solvedInLane];
        pool = all.filter(i => !S.solvedInLane.includes(i) && (!excludeCurrent || i !== S.qi));
    }
    if (S.laneCleared === QUESTIONS_PER_LANE - 1 && !S.solvedInLane.some(i => isInteractiveQ(S.lane, i))) {
        const interactivePool = pool.filter(i => isInteractiveQ(S.lane, i));
        if (interactivePool.length) {
            pool = interactivePool;
        } else {
            const fallbackInteractive = all.filter(i => !S.solvedInLane.includes(i) && isInteractiveQ(S.lane, i) && (!excludeCurrent || i !== S.qi));
            if (fallbackInteractive.length) pool = fallbackInteractive;
        }
    }
    const next = pool[Math.floor(Math.random() * pool.length)];
    S.attemptedInLane.push(next);
    return next;
}

const GATE_EXPR = {
    AND: "A · B",
    OR: "A + B",
    NOT: "A'",
    XNOR: "(A ⊕ B)'",
    NAND: "(A · B)'",
    NOR: "(A + B)'"
};

function gateOutput(g, a, b) {
    if (g === "AND") return a & b;
    if (g === "OR") return a | b;
    if (g === "NOT") return Number(!a);
    if (g === "XNOR") return Number(a === b);
    if (g === "NAND") return Number(!(a & b));
    if (g === "NOR") return Number(!(a | b));
    return 0;
}

function drawCircuit(revealed = false) {
    const q = S.cur;
    const isNot = q.gate === "NOT";
    const a = S.inputs[0];
    const b = S.inputs[1] ?? 0;
    const wireA = a ? "#fdd023" : "#5d7aa8";
    const wireB = b ? "#fdd023" : "#5d7aa8";
    const out = gateOutput(q.gate, a, b);
    const isMatch = out === q.target;
    const outColor = revealed ? (isMatch ? "#2ee59d" : "#ff4d63") : "#9dc6ff";
    const outLabel = revealed ? String(out) : "?";
    const outCls = revealed ? (isMatch ? " good" : " bad") : "";
    const expr = GATE_EXPR[q.gate] ? `${GATE_EXPR[q.gate]} = ` : "";
    const outMsg = revealed ? `Output: ${expr}${out} (Target: ${q.target})` : "Press Confirm to check your circuit.";
    const lockAttr = S.locked ? "disabled" : "";
    const el = document.getElementById("circuit");
    if (!el) return;

    if (isNot) {
        el.innerHTML = `<div class="note">Click switch A to set its input signal. Target output: <b>${q.target}</b>.</div>
        <div class="switches"><button class="switch ${a ? 'on' : ''}" onclick="toggleInput(0)" ${lockAttr}>A = ${a}</button></div>
        <svg viewBox="0 0 360 160" role="img" aria-label="NOT logic gate">
        <path d="M48 80 H118" fill="none" stroke="${wireA}" stroke-width="4"/>
        <circle cx="48" cy="80" r="4" fill="${wireA}"/>
        <path d="M118 42 L192 80 L118 118 Z" fill="#28466f" stroke="#9dc6ff" stroke-width="3"/>
        <circle cx="200" cy="80" r="7" fill="#0c142b" stroke="#9dc6ff" stroke-width="3"/>
        <path d="M207 80 H305" stroke="${outColor}" stroke-width="5"/>
        <text x="15" y="86" fill="${a ? '#fdd023' : '#d8e2f5'}" font-family="Share Tech Mono, monospace" font-size="20">${a}</text>
        <text x="148" y="85" fill="white" font-family="Share Tech Mono, monospace" font-size="14" text-anchor="middle">NOT</text>
        <circle cx="315" cy="80" r="20" fill="${outColor}"/><text x="315" y="87" fill="#071321" font-family="Share Tech Mono, monospace" font-size="22" font-weight="bold" text-anchor="middle">${outLabel}</text>
        </svg><div class="output${outCls}">${outMsg}</div>`;
        return;
    }

    const isAnd = q.gate === "AND" || q.gate === "NAND";
    const gate = isAnd ? '<path d="M112 35 H147 A45 45 0 0 1 147 125 H112 Z"/>' : '<path d="M112 35 Q143 35 188 80 Q143 125 112 125 Q137 80 112 35 Z"/>';
    const bubble = ["NAND", "NOR", "XNOR"].includes(q.gate) ? '<circle cx="198" cy="80" r="6" fill="#0c142b" stroke="#9dc6ff" stroke-width="3"/>' : '';
    el.innerHTML = `<div class="note">Click the switches to set inputs A and B. Target output: <b>${q.target}</b>.</div>
    <div class="switches"><button class="switch ${a ? 'on' : ''}" onclick="toggleInput(0)" ${lockAttr}>A = ${a}</button><button class="switch ${b ? 'on' : ''}" onclick="toggleInput(1)" ${lockAttr}>B = ${b}</button></div>
    <svg viewBox="0 0 360 160" role="img" aria-label="${q.gate} logic gate">
    <path d="M48 56 H112" fill="none" stroke="${wireA}" stroke-width="4"/>
    <path d="M48 104 H112" fill="none" stroke="${wireB}" stroke-width="4"/>
    <circle cx="48" cy="56" r="4" fill="${wireA}"/><circle cx="48" cy="104" r="4" fill="${wireB}"/>
    <g fill="#28466f" stroke="#9dc6ff" stroke-width="3">${gate}</g>${bubble}
    <path d="M${bubble ? 204 : 193} 80 H305" stroke="${outColor}" stroke-width="5"/>
    <text x="15" y="61" fill="${a ? '#fdd023' : '#d8e2f5'}" font-family="Share Tech Mono, monospace" font-size="20">${a}</text><text x="15" y="109" fill="${b ? '#fdd023' : '#d8e2f5'}" font-family="Share Tech Mono, monospace" font-size="20">${b}</text>
    <text x="149" y="86" fill="white" font-family="Share Tech Mono, monospace" font-size="15" text-anchor="middle">${q.gate}</text>
    <circle cx="315" cy="80" r="20" fill="${outColor}"/><text x="315" y="87" fill="#071321" font-family="Share Tech Mono, monospace" font-size="22" font-weight="bold" text-anchor="middle">${outLabel}</text>
    </svg><div class="output${outCls}">${outMsg}</div>`;
}

function drawAdder(revealed = false) {
    const q = S.cur;
    const vals = S.adderOut || q.ans.map(() => null);
    const lockAttr = S.locked ? "disabled" : "";
    const el = document.getElementById("circuit");
    if (!el) return;

    const inKeys = Object.keys(q.inputs);
    const inYs = inKeys.length === 2 ? [58, 118] : [44, 88, 132];
    const outYs = vals.length === 2 ? [58, 118] : [44, 88, 132];
    const icTitle = q.kind === "half" ? "HALF ADDER" : q.kind === "full" ? "FULL ADDER" : "2-BIT ADDER";
    const icSub = q.kind === "half" ? "Sum = A^B | C = A*B" : q.kind === "full" ? "A + B + Cin" : "HA (B0) -> FA (B1)";

    const inSvg = inKeys.map((k, idx) => {
        const val = q.inputs[k];
        const active = String(val).includes("1");
        const wColor = active ? "#fdd023" : "#5d7aa8";
        const y = inYs[idx];
        return `<text x="14" y="${y + 5}" fill="${active ? '#fdd023' : '#d8e2f5'}" font-family="Share Tech Mono, monospace" font-size="14">${k} = ${val}</text>
        <path d="M84 ${y} H122" fill="none" stroke="${wColor}" stroke-width="4"/>
        <circle cx="84" cy="${y}" r="4" fill="${wColor}"/>`;
    }).join("");

    const outSvg = q.labels.map((label, idx) => {
        const v = vals[idx];
        const good = v === q.ans[idx];
        const y = outYs[idx];
        const wireColor = revealed ? (good ? "#2ee59d" : "#ff4d63") : (v === 1 ? "#fdd023" : "#9dc6ff");
        const fillColor = revealed ? (good ? "#2ee59d" : "#ff4d63") : (v === null ? "#9dc6ff" : "#fdd023");
        const txt = v === null ? "?" : String(v);
        const shortLbl = label.split(" ")[0];
        return `<path d="M254 ${y} H294" fill="none" stroke="${wireColor}" stroke-width="4"/>
        <circle cx="308" cy="${y}" r="16" fill="${fillColor}"/>
        <text x="308" y="${y + 6}" fill="#071321" font-family="Share Tech Mono, monospace" font-size="18" font-weight="bold" text-anchor="middle">${txt}</text>
        <text x="331" y="${y + 5}" fill="#d8e2f5" font-family="Share Tech Mono, monospace" font-size="13">${shortLbl}</text>`;
    }).join("");

    const btns = q.labels.map((label, idx) => {
        const v = vals[idx];
        let cls = "switch latch";
        if (revealed) {
            cls += v === q.ans[idx] ? " right" : " wrong";
        } else if (v !== null) {
            cls += " on";
        }
        return `<button class="${cls}" onclick="toggleAdderBit(${idx})" ${lockAttr}>${label} = ${v === null ? "?" : v}</button>`;
    }).join("");

    const allOk = vals.every((v, i) => v === q.ans[i]);
    const outCls = revealed ? (allOk ? " good" : " bad") : "";
    const outMsg = revealed
        ? `Expected: ${q.labels.map((l, i) => `${l.split(" ")[0]} = ${q.ans[i]}`).join(", ")}`
        : "Set each output latch to 0 or 1, then press Confirm.";

    el.innerHTML = `<div class="note">Click each output latch to set its binary value, then press Confirm to unlock GATE 1.</div>
    <div class="switches">${btns}</div>
    <svg viewBox="0 0 385 175" role="img" aria-label="${icTitle} binary adder schematic">
    ${inSvg}
    <rect x="122" y="24" width="132" height="128" rx="8" fill="#28466f" stroke="#9dc6ff" stroke-width="3"/>
    <text x="188" y="82" fill="white" font-family="Share Tech Mono, monospace" font-size="15" font-weight="bold" text-anchor="middle">${icTitle}</text>
    <text x="188" y="104" fill="#fdd023" font-family="Share Tech Mono, monospace" font-size="11" text-anchor="middle">${icSub}</text>
    ${outSvg}
    </svg><div class="output${outCls}">${outMsg}</div>`;
}

function toggleAdderBit(i) {
    if (S.locked || !S.adderOut) return;
    playSfx("buttonClick");
    S.adderOut[i] = S.adderOut[i] === null ? 1 : 1 - S.adderOut[i];
    drawAdder(false);
    const sub = document.getElementById("sub");
    if (sub) sub.disabled = S.adderOut.some(v => v === null);
    const fb = document.getElementById("fb");
    if (fb) fb.innerHTML = "";
}

function submitAdder() {
    if (S.locked || !S.adderOut) return;
    const q = S.cur;
    S.locked = true;
    const sub = document.getElementById("sub");
    if (sub) sub.disabled = true;
    const ok = S.adderOut.every((v, i) => v === q.ans[i]);
    drawAdder(true);
    resolve(ok);
}

function toggleInput(i) {
    if (S.locked) return;
    playSfx("buttonClick");
    S.inputs[i] = 1 - S.inputs[i];
    drawCircuit();
    const fb = document.getElementById("fb");
    if (fb) fb.innerHTML = "";
}

function submitCircuit() {
    if (S.locked) return;
    const q = S.cur;
    S.locked = true;
    const sub = document.getElementById("sub");
    if (sub) sub.disabled = true;
    const ok = gateOutput(q.gate, ...S.inputs) === q.target;
    drawCircuit(true);
    resolve(ok);
}

function cycle(btn) {
    if (S.locked) return;
    playSfx("buttonClick");
    btn.textContent = btn.textContent === "1" ? "0" : "1";
    btn.classList.add("set");
    const sub = document.getElementById("sub");
    if (sub) sub.disabled = ![...document.querySelectorAll(".tog")].every(b => b.textContent !== "?");
}

function submitFill() {
    if (S.locked) return;
    S.locked = true;
    const q = S.cur, togs = [...document.querySelectorAll(".tog")];
    let ok = true;
    togs.forEach((b, i) => {
        b.disabled = true;
        const good = Number(b.textContent) === q.ans[i];
        b.classList.add(good ? "right" : "wrong");
        if (!good) ok = false;
    });
    const sub = document.getElementById("sub");
    if (sub) sub.disabled = true;
    resolve(ok);
}

function pick(i) {
    if (S.locked) return;
    S.locked = true;
    const q = S.cur, btns = document.querySelectorAll(".opt");
    const ok = q.order[i].ok;
    btns.forEach((b, j) => {
        b.disabled = true;
        if (q.order[j].ok) b.classList.add("right");
    });
    if (!ok) btns[i].classList.add("wrong");
    resolve(ok);
}

function hud(redeem) {
    const lane = LANES[S.lane];
    const tiers = ["Very Easy", "Easy", "Medium", "Hard", "Very Hard"];
    const steps = LANES.map((item, i) => {
        const cls = i < S.lane ? "done" : i === S.lane ? "active" : "";
        return `<div class="lane-step ${cls}"><span>L${i + 1}</span><small>${tiers[i]}</small></div>`;
    }).join("");
    const pips = Array.from({ length: QUESTIONS_PER_LANE }, (_, i) => {
        const cls = i < S.laneCleared ? "done" : i === S.laneCleared && !redeem ? "cur" : "";
        return `<span class="q-pip ${cls}"></span>`;
    }).join("");
    const streakBadge = S.streak >= 2 ? `<span class="streak-pill">STREAK x${S.streak}</span>` : "";
    const carLeft = S.laneCleared === 0 ? 10 : 46;
    const obstacles = [34, 57, 77]
        .map((x, j) => ({ x, j }))
        .filter(o => o.x > carLeft + 16)
        .map(o => `<div class="traffic" style="left:${o.x}%" title="${RIVALS[o.j].name} - Click to honk" onclick="honkHorn(this)">${rivalCar(RIVALS[o.j])}</div>`)
        .join("");
    const barrier = `<div class="road-barrier" style="left:${carLeft + 18}%" aria-label="Logic-controlled highway barrier"><span class="barrier-light"></span><span class="barrier-arm"></span><span class="barrier-tag">GATE 0</span></div>`;
    const road = `<div class="road active focused lane-${S.lane + 1}"><span class="road-label">Lane ${S.lane + 1} - ${tiers[S.lane]}</span>${obstacles}${barrier}<div class="car" style="left:${carLeft}%" title="LSU Car - Click to honk" onclick="honkHorn(this)">${LSU_CAR}</div><span class="flag" aria-label="Finish"></span></div>`;
    return `<div class="panel"><div class="hud"><div>${lane.name}</div><div class="q-progress"><span>Lane ${S.lane + 1}/${LANES.length} · Q ${Math.min(S.laneCleared + 1, QUESTIONS_PER_LANE)}/${QUESTIONS_PER_LANE}</span><span class="q-pips" aria-hidden="true">${pips}</span>${streakBadge}<span class="timer-pill" id="q-timer">${S.timeLeft ?? QUESTION_SECONDS}s</span></div><div class="traffic-status ${S.lives === 1 ? 'danger' : ''}"><span>Lives: ${S.lives}/3</span><div class="traffic-signal"><span class="bulb red ${S.lives === 1 ? 'on' : ''}"></span><span class="bulb yellow ${S.lives === 2 ? 'on' : ''}"></span><span class="bulb green ${S.lives === 3 ? 'on' : ''}"></span></div></div></div><div class="lane-strip">${steps}</div><div class="highway">${road}</div></div>`;
}

function getQuestionHint(q) {
    if (!q) return "";
    if (q.t === "circuit") {
        const gateHints = {
            AND: "An AND gate outputs 1 only when both inputs are 1.",
            OR: "An OR gate outputs 1 whenever at least one input is 1.",
            NOT: "A NOT gate inverts its input: 1 becomes 0 and 0 becomes 1.",
            XNOR: "An XNOR gate outputs 1 when both inputs are equal.",
            NAND: "A NAND gate is inverted AND: it outputs 0 only when both inputs are 1.",
            NOR: "A NOR gate is inverted OR: it outputs 1 only when both inputs are 0."
        };
        return gateHints[q.gate] || "Toggle the switches and check how the gate evaluates them.";
    }
    if (q.t === "adder") {
        if (q.kind === "half") return "Half-Adder: Sum = A XOR B, and Carry-out = A AND B.";
        if (q.kind === "full") return "Full-Adder: Sum is 1 when an odd number of inputs are 1; Carry-out is 1 when at least two inputs are 1.";
        return "Add from right (Bit 0) to left (Bit 1), passing the carry from the half-adder into the full-adder.";
    }
    if (q.t === "fill") {
        return "Check each blank row or bit column individually before submitting.";
    }
    if (S.redeem) {
        return "Convert each binary 1-bit using powers of two (64, 32, 16, 8, 4, 2, 1), then sum A and B.";
    }
    return "Evaluate parentheses and inversions (') first, then AND before OR.";
}
 
function toggleHint() {
    const box = document.getElementById("hint-box");
    const btn = document.getElementById("hint-btn");
    if (!box || !btn) return;
    playSfx("buttonClick");
    const open = box.hidden;
    box.hidden = !open;
    btn.textContent = open ? "Hide Hint" : "Show Hint";
}
 
function showQuestion(redeem = false) {
    if (!S) newGame();
    onStartScreen = false;
    detachMenuUnlock();
    clearHonkTimer();
    clearQuestionTimer();
    S.locked = false;
    const lane = LANES[S.lane];
    const q = redeem ? REDEMPTION : lane.qs[S.qi];
    S.cur = q; S.redeem = redeem;
    let body = `<div class="diff">${redeem ? "REDEMPTION" : lane.sub}</div><div class="q">${q.q}</div>`;
    body += `<div class="hint-row"><button type="button" class="hint-btn" id="hint-btn" onclick="toggleHint()">Show Hint</button><div class="hint-box" id="hint-box" hidden>${getQuestionHint(q)}</div></div>`;
    if (q.table) {
        body += `<div class="tt-wrap"><table class="tt"><tr>${q.table.h.map(h => `<th>${h}</th>`).join("")}</tr>` +
            q.table.r.map((row, ri) => `<tr>${row.map((c, ci) => c === "?" ? `<td><button class="tog" data-r="${ri}" data-c="${ci}" onclick="cycle(this)">?</button></td>` : `<td>${c}</td>`).join("")}</tr>`).join("") + `</table></div>`;
    }
    if (q.t === "circuit") {
        S.inputs = q.initial.slice();
        body += `<div class="circuit" id="circuit"></div><div class="center"><button class="btn" id="sub" onclick="submitCircuit()">Confirm</button></div>`;
    } else if (q.t === "adder") {
        S.adderOut = q.ans.map(() => null);
        body += `<div class="circuit" id="circuit"></div><div class="center"><button class="btn" id="sub" onclick="submitAdder()" disabled>Confirm</button></div>`;
    } else if (q.t === "mc") {
        q.order = shuffle(q.o.map((txt, i) => ({ txt, ok: i === q.a })));
        body += q.order.map((o, i) => `<button class="opt" onclick="pick(${i})"><b>${"ABCD"[i]}.</b> ${o.txt}</button>`).join("");
    } else {
        body += `<div class="center"><button class="btn" id="sub" onclick="submitFill()" disabled>Submit</button></div>`;
    }
    const screen = document.getElementById("screen");
    if (screen) screen.innerHTML = `<div id="hud-wrap">${hud(redeem)}</div><div class="panel ${redeem ? 'redeem' : ''}">${body}<div id="fb" aria-live="polite"></div></div>`;
    if (q.t === "circuit") drawCircuit();
    else if (q.t === "adder") drawAdder(false);
    if (window.AudioManager) {
        if (redeem) {
            window.AudioManager.stopMusic(150);
            window.AudioManager.stopAllSFX();
        } else {
            window.AudioManager.playMusic("lane" + (S.lane + 1));
        }
    }
    startQuestionTimer();
    if (typeof window.scrollTo === "function") window.scrollTo(0, 0);
}

function resolve(ok, timedOut = false) {
        clearQuestionTimer();
    const q = S.cur, fb = document.getElementById("fb");
    if (ok) {
        S.correct++;
        S.streak++;
        if (S.streak > S.bestStreak) S.bestStreak = S.streak;
        if (S.redeem) {
            playSfx("redemption");
            if (fb) fb.innerHTML = `<div class="fb good"><b>Redemption passed!</b> ${q.why}</div><div class="center" style="margin-top:12px"><button class="btn" onclick="advance()">Return to Lane</button></div>`;
            return;
        }
        playSfx("correct");
        S.laneCleared++;
        S.solvedInLane.push(S.qi);
        const doneLane = S.laneCleared >= QUESTIONS_PER_LANE;
        const barrier = document.querySelector(".road.active .road-barrier");
        if (barrier) {
            barrier.classList.add("open");
            const tag = barrier.querySelector ? barrier.querySelector(".barrier-tag") : null;
            if (tag) tag.textContent = "GATE 1";
        }
        const car = document.querySelector(".road.active .car");
        if (car) {
            car.style.left = doneLane ? "82%" : "46%";
            car.classList.add("boost");
        }
        const nextLabel = !doneLane ? "Next Question" : S.lane + 1 >= LANES.length ? "Finish Race" : "Next Lane";
        if (fb) fb.innerHTML = `<div class="fb good"><b>Correct!</b> ${q.why}</div><div class="center" style="margin-top:12px"><button class="btn" onclick="advance()">${nextLabel}</button></div>`;
        return;
    }
    S.mistakes++;
    S.streak = 0;
    if (S.redeem) {
        playSfx("lifeLost");
         if (fb) fb.innerHTML = `<div class="fb bad"><b>${timedOut ? "Time's up — redemption failed." : "Redemption failed."}</b> ${q.why}</div><div class="center" style="margin-top:12px"><button class="btn" onclick="goGameOver()">Continue</button></div>`;
        return;
    }
    playSfx(q.t === "circuit" || q.t === "adder" ? "collision" : q.t === "fill" ? "boing" : "incorrect");
    S.lives--;
    const hw = document.getElementById("hud-wrap");
    if (hw) hw.innerHTML = hud(false);
    const car = document.querySelector(".road.active .car");
    if (car) car.classList.add("hit");
    const barrier = document.querySelector(".road.active .road-barrier");
    if (barrier) barrier.classList.add("deny");
    S.qi = pickNextInLane(true);
    if (S.lives <= 0) {
        if (S.usedRedemption) {
            honkTimer = setTimeout(() => playSfx("lifeLost"), 260);
        }
        if (fb) fb.innerHTML = `<div class="fb bad"><b>${timedOut ? "Time's up — out of lives!" : "Out of lives!"}</b> ${q.why}</div><div class="center" style="margin-top:12px"><button class="btn" onclick="afterZero()">Continue</button></div>`;
    } else {
        if (S.lives === 1) {
            honkTimer = setTimeout(() => playSfx("honk"), 320);
        }
         if (fb) fb.innerHTML = `<div class="fb bad"><b>${timedOut ? "Time's up (-1 life)." : "Incorrect (-1 life)."}</b> ${q.why}</div><div class="center" style="margin-top:12px"><button class="btn" onclick="nextQuestion()">Next Question</button></div>`;
    }
}

function advance() {
    clearHonkTimer();
    clearQuestionTimer();
    if (S.redeem) {
        if (window.AudioManager) window.AudioManager.stopAllSFX();
        playSfx("buttonClick");
        S.lives = 1;
        S.redeem = false;
        showQuestion();
        return;
    }
    if (S.laneCleared < QUESTIONS_PER_LANE) {
        playSfx("buttonClick");
        S.qi = pickNextInLane(true);
        showQuestion();
        return;
    }
    const clearedLane = S.lane + 1;
    S.lane++;
    if (S.lane >= LANES.length) {
        playSfx("buttonClick");
        showWin();
        return;
    }
    S.laneCleared = 0;
    S.solvedInLane = [];
    const nextQ = Math.floor(Math.random() * LANES[S.lane].qs.length);
    S.qi = nextQ;
    S.attemptedInLane = [nextQ];
    playSfx("transition");
    const screen = document.getElementById("screen");
    if (screen) screen.innerHTML = hud() + `<div class="panel cleared center"><div class="checkpoint-tag">CHECKPOINT</div><h2>Lane ${clearedLane} Cleared!</h2><p>Next up: <b>${LANES[S.lane].name}</b></p><button class="btn" onclick="nextQuestion()">Continue</button></div>`;
}

function afterZero() {
    clearHonkTimer();
    clearQuestionTimer();
    playSfx("buttonClick");
    if (S.usedRedemption) { showGameOver(); return; }
    S.usedRedemption = true;
    if (window.AudioManager) window.AudioManager.stopMusic(200);
    playSfx("lifeLost");
    const screen = document.getElementById("screen");
    if (screen) screen.innerHTML = hud(true) + `<div class="panel redeem center"><h2>No Lives Remaining</h2><p>Answer the redemption question correctly to earn one life back.</p><button class="btn" onclick="startRedemption()">Take Redemption Question</button></div>`;
}

function showWin() {
    onStartScreen = false;
    detachMenuUnlock();
    clearHonkTimer();
    clearQuestionTimer();
    S.lane = LANES.length - 1;
    const screen = document.getElementById("screen");
    if (!screen) return;
    const total = S.correct + S.mistakes;
    const acc = total ? Math.round((S.correct / total) * 100) : 100;
    const stats = [
        { label: "Correct", value: S.correct },
        { label: "Incorrect", value: S.mistakes },
        { label: "Accuracy", value: acc + "%" },
        { label: "Time", value: formatTime(S.totalSeconds || 0) },
        { label: "Best Streak", value: S.bestStreak }
    ];
    if (S.usedRedemption) stats.push({ label: "Redemption", value: "Passed" });
    const mastered = ["Logic Gates", "Truth Tables", "XNOR Circuits", "De Morgan & Adders", "Combined Logic"]
        .map(topic => `<span class="mastered-pill">${topic}</span>`).join("");
    screen.innerHTML = `<div class="panel victory center"><div class="win-badge" id="win-graphic" title="Click to roar" onclick="roarTiger(this)">${LSU_TIGER}</div><h2>You Made It!</h2><p class="win-msg">Congratulations, you survived Baton Rouge traffic and made it to LSU!</p>${statCards(stats)}<div class="mastered-wrap"><span class="mastered-label">Concepts Mastered</span><div class="mastered-strip">${mastered}</div></div><button class="btn" onclick="showStart()">Play Again</button></div>`;
    if (window.AudioManager) {
        window.AudioManager.stopAllSFX();
        window.AudioManager.playMusic("victory", { loop: false });
    }
    playSfx("tigerRoar", { volume: 0.9 });
}

function showGameOver() {
    onStartScreen = false;
    detachMenuUnlock();
    clearHonkTimer();
    clearQuestionTimer();
    const screen = document.getElementById("screen");
    if (!screen) return;
    const reached = `${Math.min(S.lane + 1, LANES.length)}/${LANES.length}`;
    const stats = [
        { label: "Correct", value: S.correct },
        { label: "Incorrect", value: S.mistakes },
        { label: "Lane Reached", value: reached },
        { label: "Time", value: formatTime(S.totalSeconds || 0) },
        { label: "Best Streak", value: S.bestStreak }
    ];
    screen.innerHTML = `<div class="panel gameover center"><div class="gameover-tag">OUT OF LIVES</div><h2>Game Over</h2><p>You ran out of lives on <b>${LANES[Math.min(S.lane, LANES.length - 1)].name}</b>.</p>${statCards(stats)}<button class="btn" onclick="showStart()">Play Again</button></div>`;
    if (window.AudioManager) {
        window.AudioManager.stopAllSFX();
        window.AudioManager.playMusic("defeat", { loop: false });
    }
}

function showStart() {
    clearHonkTimer();
    clearQuestionTimer();
    if (window.AudioManager) window.AudioManager.stopAllSFX();
    playSfx("buttonClick");
    newGame();
    onStartScreen = true;
    const screen = document.getElementById("screen");
    if (screen && START_HTML) {
        screen.innerHTML = START_HTML;
    } else {
        showQuestion();
    }
    if (window.AudioManager) window.AudioManager.playMusic("menu");
}

function toggleSound() {
    if (!window.AudioManager) return;
    const muted = window.AudioManager.toggleMute();
    syncMuteButton();
    if (!muted) {
        playSfx("buttonClick");
        if (onStartScreen && !window.AudioManager.getCurrentTrack()) {
            window.AudioManager.playMusic("menu");
        }
    }
}

window.toggleSound = toggleSound;
window.showQuestion = showQuestion;
window.startGame = showStart;
window.startRace = startRace;
window.nextQuestion = nextQuestion;
window.startRedemption = startRedemption;
window.goGameOver = goGameOver;
window.honkHorn = honkHorn;
window.roarTiger = roarTiger;
window.toggleAdderBit = toggleAdderBit;
window.submitAdder = submitAdder;
window.toggleHint = toggleHint;
newGame();
syncMuteButton();
attachMenuUnlock();
document.addEventListener("keydown", handleMcqKey);
