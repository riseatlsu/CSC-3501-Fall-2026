// Dependency-free behavioral checks against the actual game closure, with DOM/canvas stubs.
// Run: node --test --test-isolation=none tests/campaign-combat.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'game.js'), 'utf8');

// Existing coverage explicitly opts into the recoverable stationary build.
function boot(store = new Map(), education = false, seed = 1, stationary = true) {
  if (!education && !store.has("kd_gpu_concepts_v1")) store.set("kd_gpu_concepts_v1", JSON.stringify({version:1,viewed:["resolution","memory-bandwidth"]}));
  const elements = new Map();
  const context2d = new Proxy({}, { get: (object, key) => object[key] ?? (() => {}), set: (object, key, value) => (object[key] = value, true) });
  class Element {
    constructor() {
      this.children = []; this.parts = {}; this.attributes = {}; this.events = {};
      this.style = {}; this.dataset = {}; this.hidden = false;
      const classes = new Set();
      this.classList = {
        add(...names) { names.forEach(name => classes.add(name)); },
        remove(...names) { names.forEach(name => classes.delete(name)); },
        contains(name) { return classes.has(name); },
        toggle(name, force = !classes.has(name)) { if (force) classes.add(name); else classes.delete(name); return force; }
      };
    }
    set innerHTML(value) { this.html = value; this.children = []; }
    get innerHTML() { return this.html; }
    setAttribute(key, value) { this.attributes[key] = value; }
    getAttribute(key) { return this.attributes[key] ?? null; }
    removeAttribute(key) { delete this.attributes[key]; }
    addEventListener(key, callback) { this.events[key] = callback; }
    appendChild(child) { this.children.push(child); child.parent = this; }
    remove() { if(this.parent) this.parent.children = this.parent.children.filter(child => child !== this); }
    replaceChildren() { this.children = []; }
    querySelector(selector) {
      if (selector.startsWith('[data-level-id')) return this.children.find(child => String(child.dataset.levelId) === selector.match(/"(.*?)"/)[1]);
      if (selector === '.hardware-action' || selector === '.hardware-inspect') return this.children.find(child => child.className?.split(' ').includes(selector.slice(1)));
      return this.parts[selector] ??= new Element();
    }
    cloneNode() { return new Element(); }
    focus() { document.activeElement = this; }
    click() { if (!this.disabled) { this.events.click?.({ target: this }); this.onclick?.({ target: this }); } }
    getContext() { return context2d; }
    getBoundingClientRect() { return this.rect || { top: 0, width: 960, height: 440 }; }
  }
  const lanes = Array.from({ length: 5 }, (_, i) => { const el = new Element(); el.dataset.lane = String(i); return el; });
  // Model the guide elements used by navigation, focus and scroll restoration.
  const guideTabs = ['overview', 'cores', 'upgrades', 'memory', 'workloads', 'thermals'];
  const guideNav = guideTabs.map(id => { const node = new Element(); node.dataset.guideTab = id; return node; });
  const guidePanes = guideTabs.map(id => { const node = new Element(); node.dataset.guidePane = id; return node; });
  const guideReader = new Element();
  const document = {
    getElementById(id) { if (!elements.has(id)) elements.set(id, new Element()); return elements.get(id); },
    querySelectorAll(selector) {
      return ({ '.lane-btn': lanes, '.guide-nav-item': guideNav, '.guide-pane': guidePanes })[selector] || [];
    },
    querySelector(selector) {
      if (selector === '.guide-reader') return guideReader;
      if (selector === '.guide-nav-item.active') return guideNav.find(node => node.classList.contains('active')) || null;
      return this.querySelectorAll(selector)[0] || null;
    },
    createElement() { return new Element(); }, addEventListener() {}
  };
  const el = id => document.getElementById(id);
  el('board').width = 960; el('board').height = 440;
  el('campaign-node-template').content = { firstElementChild: new Element() };
  const window = { location: { search: '' }, addEventListener(key, callback) { this[key] = callback; } };
  const seededMath = Object.create(Math);
  seededMath.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  let clockMs = 0;
  let timerId = 0; const timers = new Map();
  const audioPlays = [];
  class TestAudio {
    constructor(src) { this.src=src; this.volume=1; this.currentTime=0; this.paused=true; }
    addEventListener() {}
    pause() { this.paused=true; }
    play() { this.paused=false; audioPlays.push({src:this.src,volume:this.volume}); return Promise.resolve(); }
  }
  const sandbox = { Image: class { constructor(){this.complete=false;} }, Audio: TestAudio, Math: seededMath, document, window, URLSearchParams, performance: { now: () => clockMs }, requestAnimationFrame() {},
    setTimeout(callback, delay) { timers.set(++timerId, { callback, due: clockMs + delay }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    localStorage: { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) } };
  vm.createContext(sandbox);
  const hooks = `globalThis.api = {
    cpuSocketArtState, drawCpuSocketHud,
    cpuArtTest(hp,ready){socketHp=hp;for(const image of Object.values(CPU_SOCKET_ART))Object.assign(image,{complete:ready,naturalWidth:ready?208:0,naturalHeight:ready?880:0});return drawCpuSocketHud();},
    enemySpriteTest(id,ready=true){const entry=RENDER_TASK_SPRITES[id];Object.assign(entry.img,{complete:ready,naturalWidth:600,naturalHeight:80});guideSpriteBounds.set(entry.img,{left:10,right:90,top:10,bottom:70,cropped:true});return entry.img.src;},
    spriteFrame(value){frame=value;},
    drawRewardUnitSprite,
    rewardFrame(value){rewardAnimFrame=value;return drawRewardUnitSprite();},
    previewImage(id,ready=true){const image=fighterSprites[id];Object.assign(image,{complete:ready,naturalWidth:600,naturalHeight:80});guideSpriteBounds.set(image,{left:10,right:90,top:10,bottom:70,cropped:true});return image.src;},
    cryptoDropValue, spawnCryptoToken, collectCryptoToken, rewardCryptoDestruction, cryptoWarning,
    purchaseGpu, gpuPurchaseError, openGpuPurchase, closeGpuPurchase, confirmGpuPurchase,
    addWorkload, activateSafeguard, safeguardContact,
    sockets:()=>({items:installationSockets,preview:installationPreview,placement:!!stationaryPlacement}),
    stationaryTypesForMission, installationSocketAt, canvasSimulationPoint, reserveInstallationSocket, releaseInstallationSocket, beginStationaryPlacement, placeStationaryInSocket,
    socketPreview(value){installationPreview=value;}, clearSocketSelection(){stationaryPlacement=null;},
    previewSocket(index){canvas.rect={left:0,top:0,width:960,height:440};const s=installationSockets[index];cryptoPointer=s?{x:s.x+s.width/2,y:s.y+s.height/2}:null;updateManualCostCards();},
    ig: () => ({owned:missionIntegratedGraphics, safeguards, deferred:deferredSpawns, speed:IG_SPEED}),
    cryptoTokenGeometry, cryptoTokenAt, clearCryptoEffects,
    canAffordCrypto, cryptoPurchaseDebit, createBossWorkload,
    crypto: () => ({tokens: cryptoTokens, collected: missionCryptoCollected, ticks: collectionTicks}),
    cryptoRoll(value) { Math.random = () => value; },
    finishCollection() { for(let i=0;i<180 && state === 'collection';i++)update(); },
    setEquippedGpu,
    navigation: () => ({campaignSector, selectedCampaignLevelId, hardwareReturn, menuReturnContext}),
    campaignDisplayStatus, starterProgressionBlocked,
    missionHardware: () => missionHardware, recalculateMissionPerformance, effectiveFriendlyDamage, dealFriendlyDamage,
    openStarterSelection, selectStarterGpu, confirmStarterSelection, launchCampaignLevel,
    starterCards: () => [...starterCards.values()],
    openSettings, closeSettings, audio:()=>({...audioSettings}), updatePassiveFlops, showMenu, setMuted, showCampaign, openHardwareLab, closeHardwareLab, inspectGpu, closeGpuInspection, formatGpuBonus, gpuArtwork, battlefieldHardwareArtwork, hardwareCardState,
    labCards: () => [...hardwareCards.values()],
    getGpuCatalog, getGpuById, isGpuGenerationAvailable, isGpuAvailable, isGpuOwned, getEquippedGpu,
    getHardwareProgress, isStarterSelectionPending, claimStarterGpu, loadHardwareProgress,
    saveHardwareProgress, createDefaultHardwareProgress, integratedGraphicsPrice: INTEGRATED_GRAPHICS_PRICE,
    hardwareStatus: () => ({ available: hardwareStorageAvailable, protected: hardwareSaveProtected }),
    getUnlockedSystemUpgrades, availableSystemUpgrades,
    requestDevReset, confirmDevReset, cancelDevReset, updateWorkloadContact,
    dev(value) { campaignDev = value; },
    educationSeen() { Object.keys(GPU_CONCEPTS).forEach(id=>viewedConcepts.add(id)); },
    closeConcept, queueConcept, resetViewedConcepts, replayCampaignLevel, pacing, concepts: GPU_CONCEPTS,
    getUnlockedCampaignUnits, completeCampaignLevel, continueUnitReward, triggerVictory,
    campaignWorkloadDifficulty, createWorkload, getWorkloadLayer, damageWorkload, drawRenderTask, resolutionWeights, selectResolutions,
    setWave(value) { wave = value; },
    waveClock(value) { waveTimer = value; },
    soloCombat() { spawnTimer = -1000000; waveSpawningDone = true; },
    dispatchSquad, spawnEnemyWave, spawnBoss, selectLane, getActiveLaneIndices,
    applySplashDamage, attackCampaignUnit, pauseGame, resumeGame, returnToCampaign, openGuide, closeGuide, triggerGameOver,
    purchaseSystemUpgrade, effectiveBandwidthCost, effectiveFlopsCost, effectiveAttackRate, updateHud,
    upgradeDefinitions: SYSTEM_UPGRADES,
    runtime(values) { if (values.heat !== undefined) heatCurrent = values.heat; if (values.throttled !== undefined) thermalThrottled = values.throttled; if (values.coalesced === false) laneCoalesceTimer.fill(0); if (values.bandwidth !== undefined) bwCurrent = values.bandwidth; if (values.stalled !== undefined) bwStalled = values.stalled; if (values.coalesced) laneCoalesceTimer[activeLane] = 60; },
    update, draw, configs: LEVEL_CONFIGS, missions: campaignLevels, getDeployableCampaignUnits,
    start(id) { activeCampaignLevelId = id; startRun(); muted = true; },
    select(id) { selectedCampaignUnitId = id; },
    funds(value) { flops = value; bwCurrent = 0; bwStalled = false; },
    offline(lane) { activeLane = lane; },
    battlefield(list, squads = []) { enemies = list; fighters = squads; waveTimer = 0; spawnTimer = 0; },
    endWaves() { waveSpawningDone = true; },
    get: () => ({ bossHazards, heatCurrent, heatMax, heatCooling, thermalThrottled, autoDispatchEnabled, wave, waveTimer, frame, spawnTimer, activeCampaignLevelId, activeConcept, waveSpawningDone, particles, floaters, levels: { ...runUpgradeLevels }, bwMax, bwRecovery, spawnInterval, bwStalled, state, socketHp, activeLane, fighters, enemies, projectiles, flops, bwCurrent, laneCached,
      laneCoalesceTimer, campaignProgress, selectedCampaignUnitId })
  };`;
  vm.runInContext((stationary ? source.replace('const ENABLE_STATIONARY_UNITS = false;', 'const ENABLE_STATIONARY_UNITS = true;') : source).replace(/\}\)\(\);\s*$/, hooks + '\n})();'), sandbox);
  return { audioPlays, api: sandbox.api, el, store, lanes, window, document, advance(ms, tick = true) { clockMs += ms; for (const [id, timer] of timers) if (timer.due <= clockMs) { timers.delete(id); timer.callback(); } if (tick) sandbox.api.updatePassiveFlops(); } };
}
const ids = api => Array.from(api.getUnlockedCampaignUnits(), unit => unit.id);
const ticks = (api, count) => { for (let i = 0; i < count; i++) api.update(); };

function cryptojackerEncounter() {
  const game = unlocked();
  for (let level = 8; level <= 9; level++) game.api.completeCampaignLevel(level);
  game.api.start(10); game.api.battlefield([]); game.api.funds(0);
  game.api.soloCombat(); game.api.spawnBoss(10);
  // Exercise the real first-encounter overlay instead of bypassing education.
  game.api.update();
  assert.equal(game.api.get().state, 'concept');
  assert.equal(game.api.get().activeConcept, 'cryptojacking');
  game.api.closeConcept();
  return { ...game, boss: game.api.get().enemies.find(e => e.colossus) };
}

function enteredCryptojacker() {
  const game = cryptojackerEncounter();
  ticks(game.api, 150);
  assert.equal(game.boss.entering, false);
  return game;
}

test('guide mock preserves active tabs, accessibility state, focus and scroll reset', () => {
  const { api, document, window } = boot();
  api.openGuide('menu');
  const nav = document.querySelectorAll('.guide-nav-item');
  const reader = document.querySelector('.guide-reader');
  assert.equal(document.activeElement, nav[0]);
  assert.equal(nav[0].getAttribute('aria-current'), 'page');
  reader.scrollTop = 120;
  window.keydown({ key: 'ArrowDown', preventDefault() {} });
  assert.equal(document.activeElement, nav[1]);
  assert.equal(nav[0].getAttribute('aria-current'), null);
  assert.equal(nav[1].getAttribute('aria-current'), 'page');
  assert.equal(reader.scrollTop, 0);
  assert.deepEqual(document.querySelectorAll('.guide-pane').map(p => p.classList.contains('active')),
    [false, true, false, false, false, false]);
});

test('Cryptojacker entry protects one shared HP pool across all active lane hitboxes', () => {
  const { api, boss } = cryptojackerEncounter();
  const hitboxes = api.get().enemies;
  assert.equal(boss.hp, 15000);
  assert.equal(hitboxes.length, 5);
  assert.equal(hitboxes.filter(e => e.isBoss).length, 1);
  assert.deepEqual(Array.from(hitboxes, e => e.lane).sort(), [0, 1, 2, 3, 4]);
  hitboxes.forEach(e => api.damageWorkload(e, 100));
  assert.equal(boss.hp, 15000);
  ticks(api, 149);
  assert.equal(boss.entering, true);
  assert.equal(boss.abilityCount, 0);
  api.update();
  assert.equal(boss.entering, false);
  assert.equal(boss.x, 640);
  hitboxes.forEach(e => api.damageWorkload(e, 100));
  assert.equal(boss.hp, 14500);
  assert.ok(hitboxes.every(e => e.hp === 14500));
  ticks(api, 30);
  assert.equal(boss.x, 640);
});

test('Cryptojacker phase thresholds change actual ability timing and layered summon counts', () => {
  for (const [hp, phase, interval, resolutions] of [
    [15000, 1, 260, ['720p', '1080p', '720p']],
    [9900, 2, 210, ['720p', '1080p', '2K', '720p']],
    [4950, 3, 170, ['1080p', '2K', '4K', '1080p', '2K']]
  ]) {
    const { api, boss } = enteredCryptojacker();
    api.damageWorkload(boss, 15000 - hp);
    ticks(api, interval - 1);
    assert.equal(boss.lastPhase, phase);
    assert.equal(boss.abilityCount, 0);
    assert.equal(api.get().enemies.length, 5);
    api.update();
    assert.equal(boss.abilityCount, 1);
    const tasks = api.get().enemies.filter(e => e.workloadId);
    assert.deepEqual(Array.from(tasks, e => e.startingResolution), resolutions);
    assert.ok(tasks.every(e => e.kind === 'ground' && e.complexity === 1.45 * 1.4 && e.hp === e.maxHp && e.dmg === 12 * 1.2));
    const expectedReward = tasks.reduce((sum, e) => sum + e.resolutionLayers.length * 5, 0);
    tasks.forEach(e => api.damageWorkload(e, 10000));
    assert.equal(api.get().flops, expectedReward);
  }
  const { api, boss } = enteredCryptojacker();
  api.damageWorkload(boss, 5099); api.update(); assert.equal(boss.lastPhase, 1);
  api.damageWorkload(boss, 1); api.update(); assert.equal(boss.lastPhase, 2);
  api.damageWorkload(boss, 4949); api.update(); assert.equal(boss.lastPhase, 2);
  api.damageWorkload(boss, 1); api.update(); assert.equal(boss.lastPhase, 3);
});

test('Cryptojacker fourth ability exposes its core, doubles damage and suspends attacks until expiry', () => {
  const { api, boss } = enteredCryptojacker();
  ticks(api, 260 * 4);
  assert.equal(boss.abilityCount, 4);
  assert.equal(boss.exposedUntil - api.get().frame, 240);
  const hp = boss.hp;
  api.damageWorkload(api.get().enemies.find(e => e.bossPart), 100);
  assert.equal(boss.hp, hp - 200);
  ticks(api, 239);
  assert.equal(boss.abilityCount, 4);
  assert.equal(boss.abilityTimer, 0);
  api.update();
  assert.equal(boss.abilityTimer, 1);
  api.damageWorkload(boss, 100);
  assert.equal(boss.hp, hp - 300);
  ticks(api, 259);
  assert.equal(boss.abilityCount, 5);
  assert.equal(api.get().bossHazards.filter(h => h.type === 'drop').length, 1);
});

// Fixed, inert cores isolate collision rules from movement and attack scheduling.
function hazardCore(lane, x, unitId = 'scalar-core', hp = 85) {
  return { lane, x, y: lane * 88 + 44, unitId, hp, maxHp: hp, tier: -1,
    dmg: 0, speed: 0, range: 0, rate: 100000, cd: 0, divergedPhase: 0 };
}

test('Cryptojacker slam telegraphs before crushing only forward cores in the affected lanes', () => {
  for (const [hp, expectedLanes] of [[15000, 1], [4950, 2]]) {
    const { api, boss } = enteredCryptojacker(); boss.hp = hp;
    boss.abilityCount = 1; boss.abilityTimer = (hp === 15000 ? 260 : 170) - 1;
    api.update();
    const slams = api.get().bossHazards.filter(h => h.type === 'slam');
    assert.equal(slams.length, expectedLanes);
    assert.equal(new Set(slams.map(h => h.lane)).size, expectedLanes);
    const lane = slams[0].lane;
    const safeLane = [0,1,2,3,4].find(l => !slams.some(h => h.lane === l));
    const hit = hazardCore(lane, 400), behind = hazardCore(lane, 359), other = hazardCore(safeLane, 400);
    api.get().fighters.push(hit, behind, other);
    ticks(api, slams[0].timer - 1);
    assert.equal(hit.hp, 85);
    api.update();
    assert.equal(hit.hp, 0); assert.equal(behind.hp, 85); assert.equal(other.hp, 85);
  }
});

test('Cryptojacker Rig Drop telegraphs, crushes locally and creates a phase-appropriate workload', () => {
  for (const [hp, resolution, interval] of [[15000, '4K', 260], [4950, '8K', 170]]) {
    const { api, boss } = enteredCryptojacker(); boss.hp = hp;
    boss.abilityCount = 4; boss.abilityTimer = interval - 1;
    api.update();
    const drop = api.get().bossHazards.find(h => h.type === 'drop');
    assert.ok(drop); assert.equal(drop.resolution, resolution);
    const hit = hazardCore(drop.lane, drop.x), outside = hazardCore(drop.lane, drop.x + 40);
    api.get().fighters.push(hit, outside);
    ticks(api, drop.timer - 1);
    assert.equal(hit.hp, 85); assert.equal(api.get().enemies.filter(e => e.workloadId).length, 0);
    api.update();
    assert.equal(hit.hp, 0); assert.equal(outside.hp, 85);
    const tasks = api.get().enemies.filter(e => e.workloadId);
    assert.equal(tasks.length, 1); assert.equal(tasks[0].startingResolution, resolution);
    assert.equal(tasks[0].lane, drop.lane); assert.equal(tasks[0].complexity, 1.45 * 1.4);
  }
});

test('both Cryptojacker orb types crush wrong cores, accept their counter and damage the socket on breach', () => {
  const seen = new Set();
  for (let run = 0; run < 12 && seen.size < 2; run++) {
    const { api, boss } = enteredCryptojacker();
    // Consume deterministic random draws so both actual generated orb types are exercised.
    for (let i = 0; i < run; i++) api.selectResolutions(3);
    boss.abilityCount = 2; boss.abilityTimer = 259; api.update();
    const orb = api.get().bossHazards.find(h => h.type === 'orb');
    assert.ok(orb); seen.add(orb.kind);
    const wrong = hazardCore(orb.lane, orb.x);
    api.get().fighters.push(wrong); api.update();
    assert.equal(wrong.hp, 0); assert.ok(api.get().bossHazards.includes(orb));
    const counterId = orb.kind === 'thermal-spike' ? 'vram-bulwark' : 'raster-bomber';
    const counter = hazardCore(orb.lane, orb.x, counterId, 100);
    api.get().fighters.push(counter); api.update();
    assert.equal(counter.hp, 60); assert.ok(!api.get().bossHazards.includes(orb));
    boss.abilityCount = 2; boss.abilityTimer = 259; api.update();
    const breach = api.get().bossHazards.find(h => h.type === 'orb'); breach.x = 95;
    api.update(); assert.equal(api.get().socketHp, 85);
  }
  assert.deepEqual([...seen].sort(), ['memory-leak', 'thermal-spike']);
});

test('real friendly targeting damages Cryptojacker from every lane; defeat pays once and persists completion', () => {
  const { api, boss, store } = enteredCryptojacker();
  api.funds(1000);
  for (let lane = 0; lane < 5; lane++) {
    api.selectLane(lane); assert.equal(api.dispatchSquad(true), true);
    const fighter = api.get().fighters.at(-1); fighter.x = boss.x - 20;
  }
  ticks(api, 28); assert.equal(boss.hp, 15000 - 5 * 24);
  boss.abilityCount = 1; boss.abilityTimer = 259; api.update();
  assert.ok(api.get().bossHazards.length);
  const before = api.get().flops;
  api.damageWorkload(api.get().enemies.find(e => e.bossPart), 100000);
  api.update();
  assert.equal(api.get().state, 'collection'); api.finishCollection();
  if (api.get().state === 'reward') api.continueUnitReward(); // Newly reconciled Level 8 Turret reward.
  assert.equal(api.get().state, 'victory'); assert.equal(api.get().enemies.length, 0);
  assert.equal(api.get().bossHazards.length, 0); assert.equal(api.get().flops, before + 500);
  ticks(api, 10); assert.equal(api.get().flops, before + 500);
  assert.ok(boot(store).api.get().campaignProgress.completedLevels.includes(10));
  assert.equal(api.claimStarterGpu('vector_g1'),true); api.replayCampaignLevel();
  assert.equal(api.get().state, 'play'); assert.equal(api.get().bossHazards.length, 0);
  assert.ok(!api.get().enemies.some(e => e.isBoss || e.bossPart));
});
const enemy = (x, lane = 2, y = 220) => ({ x, y, lane, hp: 1000, maxHp: 1000, dmg: 0, speed: 0, reward: 0, kind: 'ground' });
function unlocked() {
  const game = boot();
  for (let id = 1; id <= 7; id++) game.api.completeCampaignLevel(id);
  return boot(game.store);
}

test('first-clear ownership, save reload, replay and catalog cards', () => {
  const game = boot(); const { api, el, store } = game;
  const expected = ['scalar-core', 'rapid-core', 'vram-bulwark', 'raster-bomber', 'ray-core'];
  assert.deepEqual(ids(api), expected.slice(0, 1));
  for (let level = 1; level <= 4; level++) {
    api.start(level);
    assert.equal(el('tier-cards').children.length, level);
    api.triggerVictory(); assert.equal(api.get().state, 'reward');
    api.continueUnitReward(); if(level!==2) { assert.equal(api.get().state, 'reward'); api.continueUnitReward(); } assert.equal(api.get().state, 'victory');
    assert.deepEqual(ids(api), expected.slice(0, level + 1));
    api.completeCampaignLevel(level);
    assert.equal(ids(api).length, level + 1);
  }
  assert.deepEqual(ids(boot(store).api), expected);
  api.start(1); assert.equal(el('tier-cards').children.length, 1);
  api.start(5); assert.equal(el('tier-cards').children.length, 5);
  el('tier-cards').children[3].click(); assert.equal(api.get().selectedCampaignUnitId, 'raster-bomber');
});

test('resized HiDPI canvas retains world geometry, click lanes, effects and overlays', () => {
  const { api, el, window } = unlocked(); api.start(5);
  const board = el('board');
  // Desktop/laptop presentation rectangles, including the new shallow board.
  for (const [width, height] of [[960, 440], [1240, 340], [1800, 500]]) {
    board.rect = { top: 90, width, height };
    for (const dpr of [1, 2]) {
      window.devicePixelRatio = dpr; api.draw();
      assert.equal(board.width, Math.round(width * dpr));
      assert.equal(board.height, Math.round(height * dpr));
      for (let lane = 0; lane < 5; lane++) {
        board.events.click({ clientY: 90 + (lane + 0.5) * height / 5 });
        assert.equal(api.get().activeLane, lane);
      }
    }
  }
  api.selectLane(2); api.select('raster-bomber'); api.funds(500); api.dispatchSquad(true);
  const fighter = api.get().fighters[0]; assert.equal(fighter.y, 220);
  const target = enemy(250); api.battlefield([target], [fighter]);
  api.attackCampaignUnit(fighter, [target], 1); api.draw();
  assert.ok(api.get().projectiles.some(p => p.explosion && p.y1 === 220));
  api.attackCampaignUnit({ ...fighter, unitId: 'ray-core' }, [target], 1); api.draw();
  assert.ok(api.get().projectiles.some(p => p.precision && p.y0 === 220 && p.y1 === 220));
  api.pauseGame(); assert.equal(el('pause').hidden, false);
  api.openGuide('paused'); assert.equal(el('modal').hidden, false);
  api.closeGuide(); assert.equal(api.get().state, 'paused');
  api.resumeGame(); api.triggerGameOver(); assert.equal(el('modal').hidden, false);
  api.returnToCampaign(); assert.equal(el('campaign').hidden, false);
});

test('replays use historical rosters without deleting permanent ownership', () => {
  const { api, el, store } = unlocked();
  const owned = ids(api);
  const savedUnits = store.get('kd_campaign_units_v1');
  for (let level = 1; level <= 5; level++) {
    api.start(level);
    assert.deepEqual(Array.from(api.getDeployableCampaignUnits(), unit => unit.id), owned.slice(0, level));
    assert.equal(el('tier-cards').children.length, level);
    for (const futureUnit of owned.slice(level)) {
      api.select(futureUnit); api.funds(500);
      assert.equal(api.dispatchSquad(true), false);
      assert.equal(api.get().flops, 500);
      assert.equal(api.get().bwCurrent, 0);
    }
    api.select(owned[0]); api.funds(500);
    assert.equal(api.dispatchSquad(false), true);
    assert.equal(api.get().fighters.at(-1).unitId, 'scalar-core');
  }
  assert.deepEqual(ids(api), owned);
  assert.equal(store.get('kd_campaign_units_v1'), savedUnits);
  assert.deepEqual(ids(boot(store).api), owned);
  api.start(6); assert.equal(el('tier-cards').children.length, 5);
});

test('mission permissions cannot grant unowned units; special restrictions also guard auto', () => {
  const fresh = boot(); fresh.api.start(5);
  assert.deepEqual(Array.from(fresh.api.getDeployableCampaignUnits(), unit => unit.id), ['scalar-core']);
  assert.equal(fresh.el('tier-cards').children.length, 1);
  const { api, el } = unlocked();
  api.missions.find(level => level.id === 5).availableUnits = ['rapid-core'];
  api.start(5); assert.equal(el('tier-cards').children.length, 1);
  api.funds(500); assert.equal(api.dispatchSquad(false), false);
  api.battlefield([]); for (let i = 0; i < 175; i++) api.update();
  assert.equal(api.get().fighters.length, 0);
  api.select('rapid-core'); assert.equal(api.dispatchSquad(true), true);
  api.select('scalar-core'); assert.equal(api.dispatchSquad(true), false);
  api.start(null); assert.equal(el('tier-cards').children.length, 4);
  assert.equal(api.dispatchSquad(true), true);
});

test('1 / 3 / 5 centered channels guard keyboard, clicks, dispatch and spawns', () => {
  const { api, lanes, window, el } = boot();
  for (const [level, active] of [[1, [2]], [2, [1,2,3]], [3, [0,1,2,3,4]], [null, [0,1,2,3,4]]]) {
    api.start(level); assert.deepEqual(Array.from(api.getActiveLaneIndices()), active);
    assert.equal(api.get().activeLane, 2);
    for (let lane = 0; lane < 5; lane++) {
      assert.equal(lanes[lane].disabled, !active.includes(lane));
      api.selectLane(2);
      window.keydown({ key: String(lane + 1), target: {}, preventDefault() {} });
      assert.equal(api.get().activeLane, active.includes(lane) ? lane : 2);
      api.selectLane(2);
      el('board').events.click({ clientY: lane * 88 + 44 });
      assert.equal(api.get().activeLane, active.includes(lane) ? lane : 2);
      if (!active.includes(lane)) { api.offline(lane); assert.equal(api.dispatchSquad(true), false); }
    }
    api.selectLane(2);
    for (let i = 0; i < 100; i++) api.spawnEnemyWave();
    assert.ok(api.get().enemies.every(e => active.includes(e.lane)));
    assert.equal(api.get().laneCached.length, 5); assert.equal(api.get().laneCoalesceTimer.length, 5);
    api.draw();
  }
});

test('manual ownership/cost checks; auto always Scalar, including actual scheduler', () => {
  const fresh = boot(); fresh.api.start(1); fresh.api.select('ray-core');
  assert.equal(fresh.api.dispatchSquad(true), false);
  const { api } = unlocked(); api.start(5); api.select('ray-core'); api.funds(500);
  assert.equal(api.dispatchSquad(true), true);
  assert.equal(api.get().fighters[0].unitId, 'ray-core'); assert.equal(api.get().flops, 475); assert.equal(api.get().bwCurrent, 32);
  assert.equal(api.dispatchSquad(false), true);
  assert.equal(api.get().fighters[1].unitId, 'scalar-core'); assert.equal(api.get().flops, 460);
  api.funds(0); assert.equal(api.dispatchSquad(true), false); assert.equal(api.get().bwCurrent, 0);
  api.battlefield([]); for (let i = 0; i < 175; i++) api.update();
  assert.equal(api.get().fighters.length, 0); assert.equal(api.get().flops, 0);
  api.funds(15); api.update(); assert.equal(api.get().fighters[0].unitId, 'scalar-core'); assert.equal(api.get().flops,0);
  api.pauseGame(); assert.equal(api.dispatchSquad(true), false); api.resumeGame();
  api.returnToCampaign(); assert.equal(api.get().state, 'campaign');
});

test('combat stats and actual cooldown behavior distinguish the five units', () => {
  const { api } = unlocked(); const units = api.getUnlockedCampaignUnits().filter(u=>!u.stationary);
  const scalar = units[0], rapid = units[1], tank = units[2], bomber = units[3], ray = units[4];
  assert.ok(rapid.dmg < scalar.dmg && rapid.rate < scalar.rate / 2);
  assert.ok(tank.hp > scalar.hp * 7 && tank.dmg < scalar.dmg && tank.rate > scalar.rate);
  assert.ok(bomber.rate > scalar.rate * 3);
  assert.ok(ray.dmg > scalar.dmg * 8 && ray.rate > scalar.rate * 4 && ray.range > scalar.range * 5);
  for (const unit of units) {
    api.start(5); api.select(unit.id); api.funds(500); api.dispatchSquad(true);
    const fighter = api.get().fighters[0]; const target = enemy(fighter.x + 20);
    api.battlefield([target], [fighter]);
    for (let i = 0; i < unit.rate - 1; i++) api.update();
    assert.equal(target.hp, 1000);
    api.update(); assert.equal(target.hp, 1000 - unit.dmg);
    assert.equal(fighter.hp, unit.hp);
    api.draw();
  }
});

test('bomber splash hits nearby same-lane targets, ray prioritizes socket threat', () => {
  const { api } = unlocked(); api.start(5);
  const a = enemy(300), near = enemy(330), far = enemy(360), otherLane = enemy(300, 1, 200);
  api.battlefield([a, near, far, otherLane]);
  api.attackCampaignUnit({ unitId: 'raster-bomber', dmg: 95, x: 200, y: 220 }, [a], 1);
  assert.equal(a.hp, 905); assert.equal(near.hp, 905); assert.equal(far.hp, 1000); assert.equal(otherLane.hp, 1000);
  assert.ok(api.get().projectiles.some(p => p.explosion));
  api.attackCampaignUnit({ unitId: 'ray-core', dmg: 200, x: 200, y: 220 }, [far, a, near], 1);
  assert.equal(a.hp, 705); assert.equal(far.hp, 1000);
});

test('existing bosses respect configured channels; endless keeps legacy roster', () => {
  const { api, el } = boot();
  for (const id of [5, 10]) {
    api.configs[id].activeLanes = 1; api.start(id); api.battlefield([]); api.spawnBoss(id);
    for (let i = 0; i < 530; i++) api.update();
    assert.ok(api.get().enemies.every(e => e.lane === 2));
  }
  api.start(null); assert.equal(el('tier-cards').children.length, 4);
  assert.equal(api.dispatchSquad(true), true); assert.equal(api.get().fighters[0].tier, 0);
  assert.equal(api.get().fighters[0].unitId, null);
});

test('every starting resolution has only its cumulative lower layers; scaled boundaries are exact', () => {
  const { api } = boot(); api.start(1);
  const ladder = ['WIREFRAME','720p','1080p','2K','4K','8K'];
  const budgets = [18,54,108,180,300,480];
  for (const scale of [1,1.05,1.45]) {
    for (let start = 0; start < ladder.length; start++) {
      const task = api.createWorkload('render-task',2,400,220,scale,1,ladder[start]);
      assert.equal(task.hp, budgets[start] * scale);
      assert.deepEqual(Array.from(task.resolutionLayers, l => l.id), ladder.slice(0,start+1));
      for (let stage = start; stage >= 0; stage--) {
        assert.equal(api.getWorkloadLayer(task).id,ladder[stage]);
        api.drawRenderTask(task);
        const nextHp = stage ? budgets[stage-1] * scale : 0;
        api.damageWorkload(task, task.hp-nextHp);
      }
      assert.equal(task.hp,0); assert.equal(api.getWorkloadLayer(task),null);
    }
  }
  const task = api.createWorkload('render-task',2,400,220,1,1,'8K');
  api.damageWorkload(task,10); assert.equal(api.getWorkloadLayer(task).id,'8K');
  assert.equal(task.layerFlashUntil,0);
  api.damageWorkload(task,170); assert.equal(api.getWorkloadLayer(task).id,'4K');
  assert.ok(task.layerFlashUntil > 0);
  api.damageWorkload(task,200); assert.equal(api.getWorkloadLayer(task).id,'1080p');
  api.damageWorkload(task,1000); api.damageWorkload(task,10); assert.equal(task.hp,0);
});

test('Rapid chips, Bomber degrades multiple tasks, Ray crosses multiple thresholds', () => {
  const { api } = unlocked(); api.start(5);
  const task = x => api.createWorkload('render-task',2,x,220,1,1,'2K');
  const a=task(300), b=task(330), c=task(400);
  api.battlefield([a,b,c]);
  api.attackCampaignUnit({unitId:'rapid-core',dmg:10,x:200,y:220},[a],1);
  assert.equal(a.hp,206); assert.equal(api.getWorkloadLayer(a).id,'2K');
  api.attackCampaignUnit({unitId:'raster-bomber',dmg:95,x:200,y:220},[a],1);
  assert.equal(api.getWorkloadLayer(a).id,'1080p'); assert.equal(api.getWorkloadLayer(b).id,'1080p');
  assert.equal(c.hp,216);
  c.hp=c.maxHp=300; c.resolutionLayers=api.createWorkload('render-task',2,400,220,1,1,'4K').resolutionLayers;
  api.attackCampaignUnit({unitId:'ray-core',dmg:200,x:200,y:220},[c],1);
  assert.equal(api.getWorkloadLayer(c).id,'1080p'); assert.equal(c.hp,100);
});

test('Scalar actual cooldown requires 1,3,5,8,13,20 attacks for the resolution ladder', () => {
  const { api }=boot();
  for (const [resolution,shots] of [['WIREFRAME',1],['720p',3],['1080p',5],['2K',8],['4K',13],['8K',20]]) {
    api.start(1); api.dispatchSquad(true);
    const fighter=api.get().fighters[0];
    const task=api.createWorkload('render-task',2,fighter.x+27,220,1,0,resolution);
    api.battlefield([task],[fighter]); api.soloCombat();
    for(let tick=0;tick<shots*28-1;tick++) api.update();
    assert.ok(task.hp>0,resolution); api.update(); assert.equal(task.hp,0,resolution);
  }
});

test('mission distributions progress, balanced batches vary, rare survivor caps span waves', () => {
  const { api }=boot();
  const ladder=['WIREFRAME','720p','1080p','2K','4K','8K'];
  const expectedEarly=[[0,75,23,2,0,0],[0,50,38,11,1,0],[0,20,44,30,5,1],[0,12,38,35,12,3]];
  for(let level=1;level<=4;level++) {
    api.start(level); const cfg=api.configs[level];
    assert.deepEqual(Array.from(api.resolutionWeights(cfg,1)),expectedEarly[level-1]);
    const early=api.resolutionWeights(cfg,1), late=api.resolutionWeights(cfg,cfg.targetWaves);
    assert.equal(early.reduce((a,b)=>a+b),100); assert.equal(late.reduce((a,b)=>a+b),100);
    assert.ok(late.reduce((a,b,i)=>a+b*i,0)>early.reduce((a,b,i)=>a+b*i,0));
    api.start(level); api.battlefield([]);
    const counts=Object.fromEntries(ladder.map(id=>[id,0]));
    for(let batch=0;batch<100;batch++) {
      const result=api.selectResolutions(4);
      assert.ok(new Set(result).size>1);
      result.forEach(id=>counts[id]++);
    }
    ladder.forEach((id,i)=>assert.ok(Math.abs(counts[id]/4-early[i])<1,`${level} ${id}`));
    for(let w=1;w<=cfg.targetWaves;w++) {
      api.setWave(w);
      for(let i=0;i<30;i++) api.spawnEnemyWave();
      for(const [i,id] of ladder.entries()) {
        assert.ok(api.get().enemies.filter(e=>e.startingResolution===id).length<=cfg.renderTasks.maxAlive[i]);
      }
    }
    assert.ok(api.get().enemies.filter(e=>e.workloadId).every(e=>e.complexity===cfg.renderTasks.complexity*(level>=4?1.2:1)));
  }
});

test('processed tasks reward once, cannot breach after lethal damage, and allow victory', () => {
  const { api } = boot(); api.start(1); api.funds(100);
  const task = api.createWorkload('render-task', 2, 96, 220);
  task.speed = 10;
  api.battlefield([task]); api.damageWorkload(task, 1000); api.endWaves(); api.update();
  assert.equal(api.get().socketHp,100); assert.equal(api.get().flops,110);
  assert.equal(api.get().enemies.length,0); assert.equal(api.get().state,'reward');
  api.update(); assert.equal(api.get().flops,110);
  api.start(1); api.funds(100);
  const breach = api.createWorkload('render-task',2,96,220); breach.speed=10;
  api.battlefield([breach]); api.update();
  assert.equal(api.get().socketHp,92); assert.equal(api.get().flops,100);
});


test('six resolution sprites have distinct geometry, labels can be suppressed', () => {
  const { api }=boot();
  const signatures=[];
  for(const id of ['8K','4K','2K','1080p','720p','WIREFRAME']) {
    const calls=[];
    const context=new Proxy({}, { get: (o,k)=>o[k] ?? ((...args)=>calls.push([k,...args])), set: (o,k,v)=>(o[k]=v,true) });
    const task=api.createWorkload('render-task',2,400,220,1,1,id);
    api.drawRenderTask(task,false,context);
    assert.ok(!calls.some(call=>call[0]==='fillText'));
    signatures.push(JSON.stringify(calls));
    if(id==='WIREFRAME') assert.ok(!calls.some(call=>call[0]==='fillRect'||call[0]==='fill'));
    api.drawRenderTask(task,true,context);
    assert.ok(calls.some(call=>call[0]==='fillText'));
  }
  assert.equal(new Set(signatures).size,6);
});


const upgradeIds = ['bus-width','memory-compression','warp-scheduler','compute-optimization','core-overclock','thermal-management'];
function buyToMax(api,id) { api.funds(5000); for(let i=0;i<3;i++) assert.equal(api.purchaseSystemUpgrade(id),true); }

test('six fixed slots enforce historical unlocks, ownership and mission allowlists', () => {
  const {api,el}=unlocked();
  for(let mission=1;mission<=10;mission++) {
    api.start(mission); api.funds(5000); api.updateHud();
    assert.deepEqual(el('system-upgrades').children.map(c=>c.dataset.upgradeId),upgradeIds);
    for(const definition of api.upgradeDefinitions) {
      const card=el('system-upgrades').children.find(c=>c.dataset.upgradeId===definition.id);
      assert.equal(card.disabled,mission<=definition.unlockAfter);
      if(mission<=definition.unlockAfter) {assert.match(card.innerHTML,/LOCKED/);assert.doesNotMatch(card.innerHTML,/CURRENT:|NEXT:|COST/);assert.equal(api.purchaseSystemUpgrade(definition.id),false);}
    }
    assert.equal(api.purchaseSystemUpgrade('cache-prefetch'),false);
  }
  const fresh=boot(); fresh.api.start(5); fresh.api.funds(5000); fresh.api.updateHud();
  assert.equal(fresh.el('system-upgrades').children.length,6);
  assert.equal(fresh.api.availableSystemUpgrades().length,1);
  api.configs[5].systemUpgrades=['compute-optimization']; api.start(5); api.funds(500);
  assert.equal(el('system-upgrades').children.length,6); assert.equal(api.purchaseSystemUpgrade('bus-width'),false);
  assert.equal(api.purchaseSystemUpgrade('compute-optimization'),true);
});

test('upgrades charge 100/175/275 once, cap at three, and capacity does not refill bandwidth', () => {
  const { api,el }=boot(); api.start(5);
  api.funds(99); api.updateHud(); const card=el('system-upgrades').children[0];
  assert.equal(card.disabled,true); assert.match(card.className,/unaffordable/);
  assert.equal(api.purchaseSystemUpgrade('bus-width'),false); assert.equal(api.get().flops,99);
  api.funds(1000); api.runtime({bandwidth:80}); api.updateHud();
  let remaining=1000;
  for(const [i,cost] of [100,175,275].entries()) {
    card.click(); remaining-=cost;
    assert.equal(api.get().flops,remaining);
    assert.equal(api.get().bwMax,125+i*25); assert.equal(api.get().bwCurrent,80);
    assert.equal(api.get().bwRecovery,.16);
    assert.equal(api.get().levels['bus-width'],i+1);
  }
  assert.equal(card.disabled,true); assert.match(card.innerHTML,/MAX LEVEL/); assert.doesNotMatch(card.innerHTML,/COST/);
  assert.equal(api.purchaseSystemUpgrade('bus-width'),false); assert.equal(api.get().flops,450);
  api.pauseGame(); assert.equal(api.purchaseSystemUpgrade('warp-scheduler'),false);
  api.returnToCampaign(); assert.equal(api.purchaseSystemUpgrade('warp-scheduler'),false);
});

test('discount cards match dispatch charges, rounding, coalescing and immutable base costs', () => {
  const { api,el }=unlocked(); api.start(5);
  const units=api.getUnlockedCampaignUnits().filter(u=>!u.stationary); const before=JSON.stringify(units);
  for(let level=1;level<=3;level++) {
    api.funds(5000); api.purchaseSystemUpgrade('memory-compression'); api.purchaseSystemUpgrade('compute-optimization');
    for(const [i,unit] of units.entries()) {
      const bw=Math.max(1,Math.round(unit.bwCost*(1-level*.1)));
      const flops=unit.flopsCost===0?0:Math.max(1,Math.round(unit.flopsCost*(1-level*.10)));
      assert.equal(api.effectiveBandwidthCost(unit),bw); assert.equal(api.effectiveFlopsCost(unit),flops);
      assert.match(el('tier-cards').children[i].innerHTML,new RegExp(`FLOPS // ${flops} .* BW // ${bw}`));
      api.select(unit.id); api.funds(500); api.dispatchSquad(true);
      assert.equal(api.get().flops,500-flops); assert.equal(api.get().bwCurrent,bw);
      api.funds(500); api.runtime({coalesced:true}); api.dispatchSquad(true);
      assert.equal(api.get().bwCurrent,Math.max(1,Math.round(unit.bwCost*(1-level*.1)*.5)));
    }
    assert.match(el('auto-unit-label').textContent,new RegExp(`BW ${api.effectiveBandwidthCost(units[0])}`));
  }
  assert.equal(JSON.stringify(api.getUnlockedCampaignUnits().filter(u=>!u.stationary)),before);
  assert.equal(api.effectiveBandwidthCost({bwCost:1}),1);
  assert.equal(api.effectiveFlopsCost({flopsCost:1}),1);
});

test('Thermal Management preserves cooling effects and base BW recovery', () => {
  const {api,el}=unlocked(); api.start(8);
  for(let level=1;level<=3;level++) {
    api.funds(5000); api.runtime({heat:90}); assert.equal(api.purchaseSystemUpgrade('thermal-management'),true);
    assert.equal(api.get().flops,5000-[160,248,384][level-1]);
    assert.equal(api.get().heatMax,100+35*level); assert.equal(api.get().heatCurrent,65);
    assert.ok(Math.abs(api.get().heatCooling-(.16+.09*level))<1e-12);
    api.battlefield([]); api.runtime({bandwidth:80}); api.update();
    assert.ok(Math.abs(api.get().bwCurrent-79.84)<1e-12);
    assert.ok(Math.abs(api.get().heatCurrent-(65-.16-.09*level))<1e-12);
    assert.equal(api.get().bwMax,100); assert.equal(el('legacy-upgrades').hidden,true);
  }
  assert.equal(api.purchaseSystemUpgrade('thermal-management'),false);
});

test('overclock speeds already deployed units, preserving roles and base rates', () => {
  const { api }=unlocked(); const units=api.getUnlockedCampaignUnits().filter(u=>!u.stationary);
  for(let level=1;level<=3;level++) {
    const cooldowns=[];
    for(const unit of units) {
      api.start(6); api.select(unit.id); api.funds(5000); api.dispatchSquad(true);
      const fighter=api.get().fighters[0];
      for(let i=0;i<level;i++) api.purchaseSystemUpgrade('core-overclock');
      const ticks=Math.ceil(unit.rate/(1+.08*level)); cooldowns.push(ticks);
      const target=enemy(fighter.x+27); api.battlefield([target],[fighter]); api.soloCombat();
      for(let i=0;i<ticks-1;i++) api.update();
      assert.equal(target.hp,1000); api.update(); assert.equal(target.hp,1000-unit.dmg);
      assert.equal(fighter.rate,unit.rate);
    }
    assert.ok(cooldowns[1]<cooldowns[0]); assert.ok(cooldowns[3]>cooldowns[0]*3); assert.ok(cooldowns[4]>cooldowns[3]);
  }
});

test('scheduler improves real dispatch interval and retains roster, lane and stall guards', () => {
  const { api }=unlocked(); api.configs[4].activeLanes=1;
  for(let level=1;level<=3;level++) {
    api.start(4); api.funds(5000);
    for(let i=0;i<level;i++) api.purchaseSystemUpgrade('warp-scheduler');
    assert.equal(api.get().spawnInterval,175/(1+.1*level));
    api.battlefield([]);
    const ticks=Math.ceil(api.get().spawnInterval);
    for(let i=0;i<ticks-1;i++) api.update(); assert.equal(api.get().fighters.length,0);
    api.update(); assert.equal(api.get().fighters.length,1);
    assert.equal(api.get().fighters[0].unitId,'scalar-core');
  }
  for(const restriction of ['lane','roster','stall']) {
    api.start(4); buyToMax(api,'warp-scheduler'); api.battlefield([]);
    if(restriction==='lane') api.offline(0);
    if(restriction==='roster') api.missions[3].availableUnits=[];
    if(restriction==='stall') api.runtime({bandwidth:100,stalled:true});
    for(let i=0;i<135;i++) api.update();
    assert.equal(api.get().fighters.length,0,restriction);
    api.missions[3].availableUnits=['scalar-core'];
  }
});

test('restart and mission transitions reset upgrades without persisting them or changing workloads', () => {
  const { api,store,el }=unlocked(); api.start(8);
  const saved=JSON.stringify([...store]); const profile=JSON.stringify(api.configs[5].renderTasks);
  const baseline=JSON.stringify(api.createWorkload('render-task',2,400,220,1,1,'8K'));
  for(const id of upgradeIds) buyToMax(api,id);
  assert.equal(JSON.stringify([...store]),saved);
  assert.equal(JSON.stringify(api.configs[5].renderTasks),profile);
  assert.equal(JSON.stringify(api.createWorkload('render-task',2,400,220,1,1,'8K')),baseline);
  api.pauseGame(); el('pause-restart').click();
  assert.equal(Object.keys(api.get().levels).length,0);
  assert.equal(api.get().bwMax,100); assert.equal(api.get().bwRecovery,.16); assert.equal(api.get().spawnInterval,175);
  buyToMax(api,'memory-compression'); api.returnToCampaign(); api.start(2);
  assert.equal(Object.keys(api.get().levels).length,0);
  assert.equal(api.effectiveBandwidthCost(api.getUnlockedCampaignUnits()[1]),16);
  assert.equal(JSON.stringify([...store]),saved);
});


test('fractional overclock cycles benefit Rapid even at level one', () => {
  const { api }=unlocked(); api.start(6); api.funds(5000);
  api.select('rapid-core'); api.dispatchSquad(true); api.purchaseSystemUpgrade('core-overclock');
  const fighter=api.get().fighters[0]; const target=enemy(fighter.x+27);
  target.hp=100000; api.battlefield([target],[fighter]); api.soloCombat();
  for(let tick=0;tick<1379;tick++) api.update();
  assert.equal((100000-target.hp)/10,Math.floor(1379*1.08/8));
});


test('movement modifiers preserve relative speeds and leave attack/projectile timing alone', () => {
  const {api}=unlocked(); api.start(5);
  for(const unit of api.getUnlockedCampaignUnits().filter(u=>!u.stationary)) {
    api.select(unit.id); api.funds(1000); api.dispatchSquad(true);
    const fighter=api.get().fighters.at(-1); const x=fighter.x;
    api.battlefield([], [fighter]); api.update();
    assert.ok(Math.abs(fighter.x-x-unit.speed*.65)<1e-10);
    assert.equal(fighter.rate,unit.rate);
  }
  const a=enemy(700), b=enemy(800); a.speed=.85; b.speed=1.05;
  api.battlefield([a,b]); api.update();
  assert.ok(Math.abs(a.x-(700-.85*.7))<1e-10);
  assert.ok(Math.abs(b.x-(800-1.05*.7))<1e-10);
});

test('wave transition provides exactly 90 additional ticks without changing batch cadence', () => {
  const {api}=boot(); api.start(1); api.battlefield([]);
  api.waveClock(899); api.update();
  assert.equal(api.get().wave,2); assert.equal(api.get().waveTimer,-90);
  for(let i=0;i<90;i++) api.update();
  assert.equal(api.get().waveTimer,0); assert.equal(api.get().enemies.length,0);
  for(let i=0;i<205;i++) api.update(); assert.equal(api.get().enemies.length,0);
  api.update(); assert.ok(api.get().enemies.length>0);
  api.setWave(3); api.waveClock(899); api.update(); assert.equal(api.get().waveSpawningDone,true);
});

test('Resolution first encounter pauses all simulation and dismissal persists independently', () => {
  const {api,store,el,window}=boot(new Map(),true); api.start(1);
  const task=api.createWorkload('render-task',2,800,220); api.battlefield([task]); api.update();
  assert.equal(api.get().state,'concept'); assert.equal(api.get().activeConcept,'resolution');
  const snapshot=JSON.stringify(api.get());
  for(let i=0;i<100;i++) api.update();
  assert.equal(JSON.stringify(api.get()),snapshot);
  api.pauseGame(); api.openGuide('paused'); assert.equal(api.get().state,'concept');
  window.keydown({key:'1',target:{},preventDefault(){}}); assert.equal(api.get().activeLane,2);
  el('concept-continue').click(); assert.equal(api.get().state,'play');
  api.update(); assert.ok(task.x<800);
  assert.deepEqual(JSON.parse(store.get('kd_gpu_concepts_v1')).viewed,['resolution']);
  const reload=boot(store,true); reload.api.start(1);
  reload.api.battlefield([reload.api.createWorkload('render-task',2,800,220)]); reload.api.update();
  assert.equal(reload.api.get().state,'play');
});

test('bandwidth stall education is queued safely, tips respect availability, dev reset retests', () => {
  const {api,el}=boot(new Map(),true); api.start(1); api.battlefield([]);
  api.runtime({bandwidth:95}); assert.equal(api.dispatchSquad(true),true);
  assert.equal(api.get().state,'play'); api.update();
  assert.equal(api.get().activeConcept,'memory-bandwidth'); assert.equal(api.get().bwCurrent,80);
  assert.match(el('concept-gameplay').textContent,/25%/);
  assert.match(el('concept-tip').textContent,/VRAM Bus Width/);
  assert.doesNotMatch(el('concept-tip').textContent,/Compression|Prefetch/);
  api.closeConcept(); api.update(); assert.equal(api.get().state,'play');
  api.pauseGame(); api.dev(true); assert.equal(api.resetViewedConcepts(),true); api.resumeGame(); api.update();
  assert.equal(api.get().activeConcept,'memory-bandwidth');
});

test('queued education cannot replace pause, guide, victory, game over or unlock screens', () => {
  const {api}=boot(new Map(),true); api.start(1); api.queueConcept('resolution');
  api.pauseGame(); api.update(); assert.equal(api.get().state,'paused');
  api.openGuide('paused'); api.update(); assert.equal(api.get().state,'guide');
  api.closeGuide(); api.resumeGame(); api.update(); assert.equal(api.get().state,'concept');
  api.closeConcept(); api.queueConcept('memory-bandwidth'); api.triggerVictory(); api.update();
  assert.equal(api.get().state,'reward'); api.continueUnitReward(); api.continueUnitReward(); api.update(); assert.equal(api.get().state,'victory');
  api.replayCampaignLevel(); api.triggerGameOver(); api.update(); assert.equal(api.get().state,'over');
});

test('Replay after first-clear rewards resets same mission without duplicating permanent rewards', () => {
  const {api,el,store}=boot(); api.start(1); api.funds(1000); api.purchaseSystemUpgrade('bus-width');
  api.dispatchSquad(true); api.triggerVictory(); assert.equal(api.get().state,'reward');
  api.continueUnitReward(); api.continueUnitReward(); assert.equal(api.get().state,'victory'); assert.equal(el('replay-level').hidden,false);
  const saved=JSON.stringify([...store]); const config=JSON.stringify(api.configs[1]);
  el('replay-level').click(); const run=api.get();
  assert.equal(run.state,'play'); assert.equal(run.activeCampaignLevelId,1);
  assert.equal(run.socketHp,100); assert.equal(run.flops,150); assert.equal(run.bwCurrent,0);
  assert.equal(run.fighters.length,0); assert.equal(run.wave,1); assert.equal(run.waveTimer,0);
  assert.equal(Object.keys(run.levels).length,0); assert.ok(run.enemies.every(e=>e.x>960));
  assert.deepEqual(Array.from(api.getActiveLaneIndices()),[2]);
  assert.deepEqual(Array.from(api.getDeployableCampaignUnits(),u=>u.id),['scalar-core']);
  assert.equal(JSON.stringify(api.configs[1]),config); assert.equal(JSON.stringify([...store]),saved);
  api.triggerVictory(); assert.equal(api.get().state,'victory'); assert.equal(JSON.stringify([...store]),saved);
  el('btn-start').click(); assert.equal(api.get().state,'starter');
  api.selectStarterGpu('vector_g1');el('starter-confirm').click();assert.equal(api.get().state,'campaign');
  api.launchCampaignLevel(2);assert.equal(api.get().activeCampaignLevelId,2);
  api.start(10); api.triggerVictory(); assert.equal(el('btn-start').textContent,'RETURN TO CAMPAIGN');
});


function contactTrial(api, count, hp=85) {
  api.start(1);
  const core={x:300,y:220,lane:2,hp,maxHp:hp,unitId:'scalar-core',tier:-1,rate:999999,cd:0,dmg:0,range:28,speed:0};
  const tasks=Array.from({length:count},()=>api.createWorkload('render-task',2,326,220,1,1,'8K'));
  api.battlefield(tasks,[core]); api.soloCombat();
  return {core,tasks};
}

test('contact starts on tick six, repeats every 30 ticks, stops travel and resumes on death', () => {
  const {api}=boot(); const {core,tasks}=contactTrial(api,1);
  for(let i=0;i<5;i++) api.update(); assert.equal(core.hp,85); assert.equal(tasks[0].x,326);
  api.update(); assert.equal(core.hp,73); assert.ok(core.hitFlashUntil>api.get().frame);
  assert.ok(api.get().projectiles.some(p=>p.contact)); api.draw();
  for(let i=0;i<29;i++) api.update(); assert.equal(core.hp,73);
  api.update(); assert.equal(core.hp,61);
  core.hp=0; api.update(); assert.ok(tasks[0].x<326);
});

test('independent attackers increase pressure; Bulwark holds far longer with unchanged HP', () => {
  const {api}=boot();
  const times=[];
  for(const count of [1,2,3]) {
    const {core}=contactTrial(api,count); let ticks=0;
    while(core.hp>0 && ticks<3000) { api.update(); ticks++; }
    times.push(ticks);
  }
  assert.deepEqual(times,[216,96,66]);
  const {core}=contactTrial(api,1,650); let ticks=0;
  while(core.hp>0 && ticks<3000) {api.update();ticks++;}
  assert.equal(ticks,1626); assert.ok(ticks>times[0]*7);
});

test('dead cores cannot absorb attacks and workloads select the live frontmost blocker', () => {
  const {api}=boot(); const {core,tasks}=contactTrial(api,3);
  const dead={...core,x:305,hp:0}; const rear={...core,x:290};
  api.battlefield(tasks,[dead,rear,core]); api.soloCombat();
  for(let i=0;i<6;i++) api.update();
  assert.equal(core.hp,49); assert.equal(rear.hp,85); assert.equal(dead.hp,0);
  assert.equal(new Set(tasks.map(t=>t.contactOffsetY)).size,3);
  core.hp=0;
  for(let i=0;i<50;i++) api.update();
  assert.ok(rear.hp<85);
});

test('Scalar can defeat single 720p and 1080p tasks without becoming a permanent tank', () => {
  const {api}=boot();
  for(const resolution of ['720p','1080p']) {
    api.start(1); api.dispatchSquad(true); const core=api.get().fighters[0];
    const task=api.createWorkload('render-task',2,core.x+26,220,1,1,resolution);
    api.battlefield([task],[core]); api.soloCombat();
    for(let i=0;i<160 && task.hp>0;i++) api.update();
    assert.equal(task.hp,0); assert.ok(core.hp>0);
  }
});

test('development reset cancellation and guards prevent accidental saves being wiped', () => {
  const {api,el,store}=unlocked(); api.start(5); api.pauseGame(); const before=JSON.stringify([...store]);
  api.showMenu(); api.dev(true); el('menu-reset-campaign').click(); assert.equal(api.get().state,'dev-reset');
  const snapshot=api.get().frame; api.update(); assert.equal(api.get().frame,snapshot);
  el('dev-reset-cancel').click(); assert.equal(api.get().state,'menu'); assert.equal(JSON.stringify([...store]),before);
  api.dev(false); api.requestDevReset('campaign'); api.confirmDevReset();
  assert.equal(JSON.stringify([...store]),before); assert.equal(api.get().state,'menu');
});

test('confirmed campaign reset clears only campaign and earned units, with fresh first-clear rewards', () => {
  const {api,el,store}=unlocked();
  store.set('kd_best_wave','9'); store.set('audio-preference','off');
  const concepts=store.get('kd_gpu_concepts_v1');
  const reload=boot(store); assert.ok(reload.api.get().campaignProgress.completedLevels.includes(1));
  api.start(5); api.pauseGame(); api.showMenu(); api.dev(true); el('menu-reset-campaign').click(); el('dev-reset-confirm').click();
  assert.equal(api.get().state,'campaign');
  assert.deepEqual(Array.from(api.get().campaignProgress.completedLevels),[]);
  assert.equal(api.get().campaignProgress.highestUnlockedLevel,1);
  assert.deepEqual(ids(api),['scalar-core']); assert.equal(store.get('kd_best_wave'),'9');
  assert.equal(store.get('audio-preference'),'off'); assert.equal(store.get('kd_gpu_concepts_v1'),concepts);
  const fresh=boot(store); assert.deepEqual(ids(fresh.api),['scalar-core']);
  assert.equal(fresh.api.get().campaignProgress.highestUnlockedLevel,1);
  fresh.api.start(1); fresh.api.triggerVictory(); assert.equal(fresh.api.get().state,'reward');
  assert.deepEqual(ids(fresh.api),['scalar-core','rapid-core']);
});

test('confirmed education reset preserves campaign and lets Resolution trigger after reload', () => {
  const {api,el,store}=unlocked(); const campaign=store.get('kd_campaign_progress_v1'), units=store.get('kd_campaign_units_v1');
  api.start(1); api.pauseGame(); api.showMenu(); api.dev(true); el('menu-reset-concepts').click(); el('dev-reset-confirm').click();
  assert.equal(api.get().state,'campaign'); assert.equal(store.get('kd_campaign_progress_v1'),campaign);
  assert.equal(store.get('kd_campaign_units_v1'),units);
  assert.deepEqual(JSON.parse(store.get('kd_gpu_concepts_v1')).viewed,[]);
  const reload=boot(store,true); reload.api.start(1);
  reload.api.battlefield([reload.api.createWorkload('render-task',2,800,220)]); reload.api.update();
  assert.equal(reload.api.get().activeConcept,'resolution');
});

test('Level 1 remains winnable with Scalar dispatch under real bandwidth constraints', () => {
  for(const seed of [1,7,42]) {
    const {api}=boot(new Map(),false,seed); api.start(1); let stalls=0;
    for(let tick=0;tick<12000 && api.get().state==='play';tick++) {
      if(tick%60===0) api.dispatchSquad(true);
      api.update(); if(api.get().bwStalled) stalls++;
    }
    api.finishCollection();
    assert.equal(api.get().state,'reward',`seed ${seed}`);
    assert.ok(api.get().socketHp>0); assert.ok(stalls>0);
  }
});


test('Scalar charges exactly once for manual and automatic deployment and waits without FLOPS', () => {
  const {api,el}=boot(); api.start(1); api.battlefield([]); api.funds(30);
  assert.equal(api.getUnlockedCampaignUnits()[0].flopsCost,15);
  assert.equal(api.dispatchSquad(true),true); assert.equal(api.get().flops,15); assert.equal(api.get().bwCurrent,12);
  assert.equal(api.dispatchSquad(false),true); assert.equal(api.get().flops,0); assert.equal(api.get().bwCurrent,24);
  assert.equal(api.dispatchSquad(false),false); assert.equal(api.get().flops,0); assert.equal(api.get().bwCurrent,24);
  api.battlefield([]); api.funds(14);
  for(let i=0;i<200;i++) api.update();
  assert.equal(api.get().fighters.length,0); assert.equal(api.get().flops,14);
  assert.equal(el('spawner-status').textContent,'WAITING // FLOPS');
  assert.equal(api.get().floaters.length,0);
  api.funds(15); api.update(); assert.equal(api.get().fighters.length,1); assert.equal(api.get().flops,0);
  assert.match(el('auto-unit-label').textContent,/FLOPS 15/);
});

test('campaign bandwidth bases and upgraded recovery/capacity compose without overwrites', () => {
  const {api}=unlocked();
  for(let level=1;level<=10;level++) {
    api.start(level); assert.equal(api.get().bwMax,[80,85,90,95][level-1]||100); assert.equal(api.get().bwRecovery,.16);
  }
  api.start(3); api.funds(5000); api.runtime({bandwidth:70});
  assert.equal(api.purchaseSystemUpgrade('bus-width'),true); assert.equal(api.get().bwMax,115); assert.equal(api.get().bwCurrent,70);
  assert.equal(api.purchaseSystemUpgrade('cache-prefetch'),false); assert.equal(api.get().bwMax,115);
  assert.ok(Math.abs(api.get().bwRecovery-.16)<1e-12);
  assert.equal(api.purchaseSystemUpgrade('memory-compression'),true);
  assert.equal(api.get().bwMax,115); assert.ok(Math.abs(api.get().bwRecovery-.16)<1e-12);
  assert.equal(api.effectiveBandwidthCost(api.getUnlockedCampaignUnits()[0]),11);
  api.start(1); api.funds(1000);
  for(let i=0;i<7;i++) assert.equal(api.dispatchSquad(true),true);
  assert.equal(api.get().bwMax,80); assert.equal(api.get().bwStalled,true);
  assert.equal(api.dispatchSquad(true),false);
  api.funds(0); api.runtime({bandwidth:80,stalled:true}); api.battlefield([]);
  for(let i=0;i<374;i++) api.update(); assert.equal(api.get().bwStalled,true);
  for(let i=0;i<2;i++) api.update(); assert.equal(api.get().bwStalled,false);
});

test('unit and finalized upgrade rewards sequence once and persist without changing troop unlocks', () => {
  const {api,el,store}=boot();
  const upgradeByClear={1:'memory-compression',3:'warp-scheduler',4:'compute-optimization',5:'core-overclock',7:'thermal-management'};
  for(let level=1;level<=7;level++) {
    api.start(level); api.triggerVictory();
    if(level<5 || level===6) {assert.equal(el('reward-heading').textContent,'NEW HARDWARE ONLINE');el('reward-continue').click();}
    const id=upgradeByClear[level];
    if(id) {
      assert.equal(api.get().state,'reward');
      assert.equal(el('reward-heading').textContent,'SYSTEM UPGRADE UNLOCKED');
      assert.equal(el('reward-name').textContent,api.upgradeDefinitions.find(d=>d.id===id).name);
      assert.match(el('reward-effect').textContent,/LV 1:.*LV 2:.*LV 3:/);
      el('reward-continue').click(); assert.ok(api.getUnlockedSystemUpgrades().some(d=>d.id===id));
    }
    assert.equal(api.get().state,'victory');
    api.replayCampaignLevel(); if(id) assert.ok(!api.availableSystemUpgrades().some(d=>d.id===id));
    api.triggerVictory(); assert.equal(api.get().state,'victory');
  }
  const reload=boot(store); assert.equal(reload.api.getUnlockedSystemUpgrades().length,6);
  reload.api.start(1); assert.deepEqual(Array.from(reload.api.availableSystemUpgrades(),d=>d.id),['bus-width']);
  reload.api.start(8); assert.equal(reload.api.availableSystemUpgrades().length,6);
});

test('legacy campaign clears migrate upgrades without new keys; campaign reset removes earned catalog', () => {
  const store=new Map([['kd_campaign_progress_v1',JSON.stringify({version:1,completedLevels:[1,2,3,4],highestUnlockedLevel:5})],['other-setting','keep']]);
  const {api,el}=boot(store); assert.equal(api.getUnlockedSystemUpgrades().length,4);
  api.start(4); assert.equal(api.get().state,'play'); api.pauseGame();
  api.showMenu(); api.dev(true); el('menu-reset-campaign').click(); el('dev-reset-confirm').click();
  assert.deepEqual(Array.from(api.getUnlockedSystemUpgrades(),item=>item.id),['bus-width']);
  assert.equal(store.get('other-setting'),'keep');
  const reload=boot(store); assert.equal(reload.api.getUnlockedSystemUpgrades().length,1);
  reload.api.start(1); reload.api.triggerVictory(); reload.api.continueUnitReward();
  assert.equal(reload.el('reward-name').textContent,'MEMORY COMPRESSION');
  assert.ok(![...store.keys()].some(key=>/upgrade/.test(key)));
});

test('Memory Compression purchase immediately matches cards, auto label, dispatch and meter', () => {
  const {api,el}=unlocked(); api.start(2);
  for (const [level,costs] of [[0,[12,16]],[1,[11,14]],[2,[10,13]],[3,[8,11]]]) {
    api.runtime({coalesced:false});
    if(level) { api.funds(5000); assert.equal(api.purchaseSystemUpgrade('memory-compression'),true); }
    for(const [index,id] of ['scalar-core','rapid-core'].entries()) {
      assert.match(el('tier-cards').children[index].innerHTML,new RegExp(`BW // ${costs[index]}<`));
      api.select(id); api.funds(100); assert.equal(api.dispatchSquad(true),true);
      assert.equal(api.get().bwCurrent,costs[index]);
      assert.equal(el('bw-val').textContent,`${costs[index]} / 85 GB/s`);
    }
    assert.equal(el('auto-unit-label').textContent,`AUTO // SCALAR CORE / BW ${costs[0]} / FLOPS 15`);
    api.funds(100); assert.equal(api.dispatchSquad(false),true); assert.equal(api.get().bwCurrent,costs[0]);
  }
});

test('every actual layer pays once including wireframe, partial hits, overkill and scaled budgets', () => {
  const {api,el}=unlocked(); api.start(3);
  for(const [resolution,total] of [['WIREFRAME',5],['720p',10],['1080p',15],['2K',20],['4K',25],['8K',30]]) {
    for(const scale of [1,1.46]) {
      api.funds(0);
      const task=api.createWorkload('render-task',2,500,220,scale,1,resolution);
      api.battlefield([task]);
      api.damageWorkload(task,1); assert.equal(api.get().flops,0);
      while(task.hp>0) {
        const index=task.resolutionLayers.indexOf(api.getWorkloadLayer(task));
        const nextHp=index ? task.resolutionLayers[index-1].hp*scale : 0;
        const before=api.get().flops;
        api.damageWorkload(task,task.hp-nextHp);
        assert.equal(api.get().flops,before+5);
        assert.equal(Number(el('flops-val').textContent),before+5);
      }
      assert.equal(api.get().flops,total);
      api.damageWorkload(task,1000); api.update(); assert.equal(api.get().flops,total);
      api.funds(0);
      const overkill=api.createWorkload('render-task',2,500,220,scale,1,resolution);
      api.damageWorkload(overkill,100000); assert.equal(api.get().flops,total);
      assert.equal(api.get().floaters.at(-1).text,`PROCESSED // +${total} FLOPS`);
    }
  }
  api.funds(0);
  const task=api.createWorkload('render-task',2,500,220,1,1,'8K');
  for(const invalid of [NaN,Infinity,-10,0]) api.damageWorkload(task,invalid);
  assert.equal(api.get().flops,0); assert.equal(task.hp,480);
  api.damageWorkload(task,300); assert.equal(api.get().flops,10); assert.equal(api.getWorkloadLayer(task).id,'2K');
});

test('all friendly core attack paths award layer income; special completion rewards remain', () => {
  const {api}=unlocked(); api.start(5);
  for(const unit of api.getUnlockedCampaignUnits().filter(u=>!u.stationary)) {
    api.funds(1000); api.select(unit.id); api.dispatchSquad(true);
    const fighter=api.get().fighters.at(-1);
    const task=api.createWorkload('render-task',2,500,220,1,1,'4K');
    api.battlefield([task],[fighter]); api.funds(0);
    for(let hits=0;task.hp>0 && hits<100;hits++) api.attackCampaignUnit(fighter,[task],1);
    assert.equal(task.hp,0); assert.equal(api.get().flops,25,unit.id);
    api.update(); assert.equal(api.get().flops,25);
  }
  const special=enemy(500); special.hp=0; special.reward=250;
  api.battlefield([special]); api.funds(0); api.update(); assert.equal(api.get().flops,250);
});

test('Level 3 seeded workload batches quantify potential layer income without balance changes', t => {
  const {api}=unlocked(); api.start(3);
  let count=0, income=0;
  for(let wave=1;wave<=4;wave++) {
    api.setWave(wave);
    for(let batch=0;batch<20;batch++) {
      api.battlefield([]); api.spawnEnemyWave();
      const tasks=api.get().enemies.filter(e=>e.resolutionLayers);
      for(const task of tasks) {
        api.funds(0); api.damageWorkload(task,100000);
        income+=api.get().flops; count++;
      }
    }
  }
  assert.ok(count>0); assert.ok(income>count*12);
  t.diagnostic(`Level 3 sampled ${count} standard workloads: old completion income ${count*12}, new layer income ${income} (+${((income/(count*12)-1)*100).toFixed(1)}%). Full-processing potential, not a victory prediction.`);
});

test('compression purchase clicks synchronize level, current/next effect, prices and three core costs', () => {
  const {api,el}=unlocked(); api.start(3);
  const card=el('system-upgrades').children.find(c=>c.dataset.upgradeId==='memory-compression');
  const units=[['scalar-core',15,[12,11,10,8]],['rapid-core',20,[16,14,13,11]],['vram-bulwark',20,[24,22,19,17]]];
  for(let level=0;level<=3;level++) {
    if(level) {
      api.funds(1000); api.updateHud();
      const cost=[100,175,275][level-1];
      assert.match(card.innerHTML,new RegExp(`COST // ${cost} FLOPS`));
      card.click();
      assert.equal(api.get().flops,1000-cost);
      assert.equal(Number(el('flops-val').textContent),1000-cost);
    }
    assert.equal(api.get().levels['memory-compression'] || 0,level);
    assert.match(card.innerHTML,new RegExp(`LV ${level} / 3`));
    assert.ok(card.innerHTML.includes(`CURRENT: ${level ? `-${level*10}% deployment BW` : '0% BW reduction'}</span>`));
    if(level<3) assert.ok(card.innerHTML.includes(`NEXT: -${(level+1)*10}% deployment BW`));
    else { assert.match(card.innerHTML,/MAX LEVEL/); assert.doesNotMatch(card.innerHTML,/NEXT:|COST/); }
    for(const [index,[id,price,costs]] of units.entries()) {
      api.selectLane(2);
      assert.match(el('tier-cards').children[index].querySelector('.specs').textContent,new RegExp(`FLOPS // ${price} .* BW // ${costs[level]}$`));
      // A fresh lane has no temporary coalescing bonus; test compression alone.
      api.select(id); api.selectLane(2); api.funds(1000);
      assert.equal(api.dispatchSquad(true),true);
      assert.equal(api.get().bwCurrent,costs[level]);
      assert.equal(el('bw-val').textContent,`${costs[level]} / 90 GB/s`);
      assert.equal(api.get().flops,1000-price);
      // Auto always deploys Scalar, even when Rapid/Bulwark is selected.
      api.selectLane(1); api.funds(1000); assert.equal(api.dispatchSquad(false),true);
      assert.equal(api.get().fighters.at(-1).unitId,'scalar-core');
      assert.equal(api.get().bwCurrent,units[0][2][level]);
      assert.equal(api.get().flops,985);
      assert.equal(el('auto-unit-label').textContent,`AUTO // SCALAR CORE / BW ${units[0][2][level]} / FLOPS 15`);
    }
  }
  api.funds(1000); api.updateHud(); card.click();
  assert.equal(api.get().flops,1000); assert.equal(api.get().levels['memory-compression'],3);
});

test('all system upgrade cards use level zero as base and each purchase as the next benefit', () => {
  const {api,el}=unlocked(); api.start(8);
  for(const definition of api.upgradeDefinitions) {
    const card=el('system-upgrades').children.find(c=>c.dataset.upgradeId===definition.id);
    for(let level=0;level<=3;level++) {
      if(level) {
        api.funds(1000); api.updateHud(); card.click();
        assert.equal(api.get().flops,1000-definition.costs[level-1]);
        assert.equal(api.get().levels[definition.id],level);
        assert.ok(definition.values[level]>definition.values[level-1]);
      }
      assert.match(card.innerHTML,new RegExp(`LV ${level} / 3`));
      assert.ok(card.innerHTML.includes(`CURRENT: ${definition.effect(definition.values[level])}</span>`));
      if(level<3) assert.ok(card.innerHTML.includes(`NEXT: ${definition.effect(definition.values[level+1])}</span>`));
    }
  }
});

test('canonical upgrade slots remain stable as every campaign unlock is added', () => {
  const {api,el}=unlocked();
  assert.deepEqual(Array.from(api.upgradeDefinitions,d=>d.id),upgradeIds);
  for(let mission=1;mission<=10;mission++) {
    api.start(mission);
    const visible=el('system-upgrades').children.map(c=>c.dataset.upgradeId);
    assert.deepEqual(visible,upgradeIds);
    if(mission>=2) assert.equal(visible.indexOf('memory-compression'),1);
    if(mission>=3) assert.equal(visible.indexOf('thermal-management'),5);
  }
});

test('Compute Optimization alone discounts cards, manual and auto affordability without changing BW', () => {
  const {api,el}=unlocked(); api.start(5);
  const units=api.getDeployableCampaignUnits();
  const scalarCosts=[15,14,12,11];
  for(let level=0;level<=3;level++) {
    if(level) { api.funds(1000); assert.equal(api.purchaseSystemUpgrade('compute-optimization'),true); }
    const card=el('system-upgrades').children.find(c=>c.dataset.upgradeId==='compute-optimization');
    assert.ok(card.innerHTML.includes(`CURRENT: ${level ? '-' : ''}${level*10}% deployment FLOPS`));
    for(const [index,unit] of units.entries()) {
      const cost=Math.max(1,Math.round(unit.flopsCost*(1-level*.10)));
      api.selectLane(2);
      assert.match(el('tier-cards').children[index].querySelector('.specs').textContent,new RegExp(`FLOPS // ${cost} .* BW // ${unit.bwCost}$`));
      api.selectLane(2); api.select(unit.id); api.funds(cost-1);
      assert.equal(api.dispatchSquad(true),false); assert.equal(api.get().flops,cost-1); assert.equal(api.get().bwCurrent,0);
      api.funds(cost); assert.equal(api.dispatchSquad(true),true);
      assert.equal(api.get().flops,0); assert.equal(api.get().bwCurrent,unit.bwCost);
    }
    const scalarCost=scalarCosts[level];
    assert.equal(el('auto-unit-label').textContent,`AUTO // SCALAR CORE / BW 12 / FLOPS ${scalarCost}`);
    api.selectLane(1); api.funds(scalarCost-1); api.updateHud();
    assert.equal(el('spawner-status').textContent,'WAITING // FLOPS');
    assert.equal(api.dispatchSquad(false),false); assert.equal(api.get().flops,scalarCost-1);
    api.funds(scalarCost); api.updateHud(); assert.equal(el('spawner-status').textContent,'ACTIVE');
    assert.equal(api.dispatchSquad(false),true); assert.equal(api.get().flops,0); assert.equal(api.get().bwCurrent,12);
  }
  api.funds(1000); assert.equal(api.purchaseSystemUpgrade('compute-optimization'),false);
  assert.equal(api.get().flops,1000);
  api.purchaseSystemUpgrade('memory-compression');
  for(const unit of units) {
    assert.equal(api.effectiveFlopsCost(unit),Math.max(1,Math.round(unit.flopsCost*.70)));
    assert.equal(api.effectiveBandwidthCost(unit),Math.round(unit.bwCost*.9));
  }
});

test('passive income uses elapsed milliseconds across frame rates and delayed callbacks', () => {
  for(const step of [10,40,200,3000,6000]) {
    const game=unlocked(); game.api.start(5); game.api.funds(0);
    for(let elapsed=0;elapsed<6000;elapsed+=step) game.advance(step);
    assert.equal(game.api.get().flops,10);
    assert.equal(Number(game.el('flops-val').textContent),10);
    assert.equal(game.api.get().floaters.at(-1).text,`IDLE COMPUTE // +${step === 6000 ? 10 : 5} FLOPS`);
    assert.equal(game.el('passive-income').textContent,'IDLE // +5 / 3s');
  }
});

test('passive clock preserves active fractions, excludes pauses without callbacks, and resets on restart', () => {
  const game=unlocked(); const {api,el,advance}=game; api.start(5); api.funds(0);
  advance(2999); assert.equal(api.get().flops,0);
  api.pauseGame(); advance(20000,false); api.resumeGame();
  assert.equal(api.get().flops,0); advance(1); assert.equal(api.get().flops,5);
  advance(3000); assert.equal(api.get().flops,10);
  advance(2999); api.pauseGame(); el('pause-restart').click(); api.funds(0);
  advance(1); assert.equal(api.get().flops,0); advance(2999); assert.equal(api.get().flops,5);
});

test('passive income stops on victory, loss, campaign, menu and concept screens', () => {
  for(const stop of [api=>api.triggerVictory(),api=>api.triggerGameOver(),api=>api.returnToCampaign(),api=>api.showMenu(),api=>{api.dev(true); api.resetViewedConcepts();api.queueConcept('memory-bandwidth');api.update();}]) {
    const {api,advance}=unlocked(); api.start(5); api.funds(0); advance(4000);
    stop(api); const before=api.get().flops; assert.notEqual(api.get().state,'play');
    advance(20000); assert.equal(api.get().flops,before);
  }
});

test('every mission including boss levels provides recovery from zero FLOPS with no cores', () => {
  for(let mission=1;mission<=10;mission++) {
    const {api,advance}=unlocked(); api.start(mission); api.funds(0);
    assert.equal(api.get().fighters.length,0); assert.equal(api.dispatchSquad(true),false);
    advance(6000); assert.equal(api.get().flops,10); assert.equal(api.dispatchSquad(true),false);
    advance(3000); assert.equal(api.get().flops,15); assert.equal(api.dispatchSquad(true),true);
    assert.equal(api.get().flops,0);
    const task=api.createWorkload('render-task',2,500,220,1,1,'720p');
    api.damageWorkload(task,10000); assert.equal(api.get().flops,10);
    if(mission===5) { api.spawnBoss(5); assert.ok(api.get().enemies.some(e=>e.maxHp===1500)); }
  }
});

test('campaign role prices and all Compute Optimization levels match actual card and dispatch charges', () => {
  const {api,el}=unlocked(); api.start(5);
  const expected=[['scalar-core',[15,14,12,11]],['rapid-core',[20,18,16,14]],['vram-bulwark',[20,18,16,14]],['raster-bomber',[25,23,20,18]],['ray-core',[25,23,20,18]]];
  assert.deepEqual(Array.from(api.getDeployableCampaignUnits(),u=>[u.id,u.flopsCost]),expected.map(([id,costs])=>[id,costs[0]]));
  assert.deepEqual(Array.from(api.upgradeDefinitions.find(d=>d.id==='compute-optimization').values),[0,10,20,30]);
  for(let level=0;level<=3;level++) {
    if(level) { api.funds(1000); api.purchaseSystemUpgrade('compute-optimization'); }
    for(const [index,[id,costs]] of expected.entries()) {
      assert.match(el('tier-cards').children[index].innerHTML,new RegExp(`FLOPS // ${costs[level]} `));
      api.select(id); api.funds(costs[level]); assert.equal(api.dispatchSquad(true),true);
      assert.equal(api.get().flops,0);
    }
  }
});

test('Boss 1 spawns in last arrived lane through crawling and resets on replay', () => {
  const {api,el}=unlocked(); api.start(5); api.funds(0); api.spawnBoss(5);
  let boss=api.get().enemies.find(e=>e.bossId===5);
  assert.equal(boss.hp,1500); assert.equal(boss.maxHp,1500);
  api.battlefield([boss]); api.soloCombat();
  const source=boss.lane;
  boss.abilityTimer=259; api.update();
  assert.equal(boss.spawnLane,source); assert.notEqual(boss.targetLane,source);
  assert.ok(api.get().enemies.filter(e=>!e.isBoss).every(e=>e.lane===source));
  const destination=boss.targetLane;
  // Advance beyond the lane boundary while remaining short of arrival.
  for(let tick=0;tick<50;tick++) api.update();
  assert.notEqual(boss.y,destination*88+44);
  assert.equal(boss.spawnLane,source);
  api.battlefield([boss]); api.soloCombat(); boss.abilityTimer=259;
  api.update();
  assert.equal(api.get().enemies.length,3);
  assert.ok(api.get().enemies.filter(e=>!e.isBoss).every(e=>e.lane===source));
  // Restore the destination after the forced ability so arrival can be checked.
  boss.targetLane=destination; boss.abilityTimer=-1000;
  for(let tick=0;tick<400 && boss.y!==destination*88+44;tick++) api.update();
  assert.equal(boss.y,destination*88+44); assert.equal(boss.spawnLane,destination);
  api.battlefield([boss]); api.soloCombat(); boss.abilityTimer=259; api.update();
  assert.ok(api.get().enemies.filter(e=>!e.isBoss).every(e=>e.lane===destination));
  api.battlefield([boss]); api.soloCombat(); api.damageWorkload(boss,1500); api.update();
  assert.equal(api.get().state,'collection'); api.finishCollection();
  assert.equal(api.get().state,'victory'); assert.ok(api.get().campaignProgress.completedLevels.includes(5));
  api.replayCampaignLevel(); api.spawnBoss(5);
  boss=api.get().enemies.find(e=>e.bossId===5);
  assert.equal(boss.hp,1500); assert.equal(boss.maxHp,1500);
  assert.equal(boss.spawnLane,boss.lane); assert.equal(boss.targetLane,boss.lane);
  assert.equal(boss.abilityTimer,0);
  api.pauseGame(); el('pause-restart').click(); api.spawnBoss(5);
  boss=api.get().enemies.find(e=>e.bossId===5); assert.equal(boss.hp,1500);
});

test('A toggles automatic spending, preserves manual dispatch and starts a fresh interval', () => {
  const {api,el,window,advance}=unlocked(); api.start(5); api.funds(100);
  const key=(key,extra={})=>window.keydown({key,code:key===' '?'Space':'KeyA',target:{},preventDefault(){},...extra});
  assert.equal(api.get().autoDispatchEnabled,true); assert.equal(el('btn-auto-dispatch').textContent,'AUTO ON [A]');
  api.update(); assert.ok(api.get().spawnTimer>0);
  key('a'); assert.equal(api.get().autoDispatchEnabled,false); assert.equal(api.get().spawnTimer,0);
  assert.equal(el('btn-auto-dispatch').textContent,'AUTO OFF [A]'); assert.equal(el('btn-auto-dispatch').getAttribute('aria-pressed'),'false');
  key('a',{repeat:true}); assert.equal(api.get().autoDispatchEnabled,false);
  for(let i=0;i<300;i++) api.update();
  assert.equal(api.get().fighters.length,0); assert.equal(api.get().flops,100); assert.equal(api.get().bwCurrent,0); assert.equal(api.get().spawnTimer,0);
  assert.equal(api.dispatchSquad(false),false); assert.equal(api.get().flops,100);
  advance(30000); assert.equal(api.get().flops,150);
  const task=api.createWorkload('render-task',2,500,220); api.damageWorkload(task,1000); assert.equal(api.get().flops,160);
  key(' '); assert.equal(api.get().fighters.length,1); assert.equal(api.get().flops,145); assert.equal(api.get().bwCurrent,12);
  api.pauseGame(); const timer=api.get().spawnTimer; key('a'); for(let i=0;i<200;i++) api.update();
  assert.equal(api.get().autoDispatchEnabled,false); assert.equal(api.get().spawnTimer,timer); api.resumeGame();
  key('A'); assert.equal(api.get().autoDispatchEnabled,true); assert.equal(api.get().spawnTimer,0);
  api.battlefield([]); api.funds(100);
  for(let i=0;i<174;i++) api.update(); assert.equal(api.get().fighters.length,0);
  api.update(); assert.equal(api.get().fighters.length,1); assert.equal(api.get().flops,85);
  key(' '); assert.equal(api.get().fighters.length,2); assert.equal(api.get().flops,70);
  el('btn-auto-dispatch').click(); assert.equal(api.get().autoDispatchEnabled,false);
  api.pauseGame(); el('pause-restart').click(); assert.equal(api.get().autoDispatchEnabled,true);
});

test('auto toggle ignores typing, modifiers and non-gameplay screens; pause retains ON timer', () => {
  const {api,window}=unlocked(); api.start(5);
  const key=(extra={})=>window.keydown({key:'a',target:{},preventDefault(){},...extra});
  for(const extra of [{ctrlKey:true},{altKey:true},{metaKey:true},{isComposing:true},{target:{isContentEditable:true}},{target:{closest:()=>({})}}]) { key(extra); assert.equal(api.get().autoDispatchEnabled,true); }
  api.update(); const timer=api.get().spawnTimer; api.pauseGame(); key();
  for(let i=0;i<200;i++) api.update(); assert.equal(api.get().spawnTimer,timer); assert.equal(api.get().autoDispatchEnabled,true);
  api.resumeGame(); assert.equal(api.get().spawnTimer,timer);
  for(const stop of [()=>api.returnToCampaign(),()=>api.showMenu(),()=>api.triggerGameOver(),()=>api.triggerVictory(),()=>api.openGuide('paused')]) {
    api.start(5); stop(); key(); assert.equal(api.get().autoDispatchEnabled,true);
  }
});

test('manual BW cards follow coalescing, lane selection and expiry without changing auto cost', () => {
  const {api,el}=unlocked(); api.start(5); api.funds(1000); api.purchaseSystemUpgrade('memory-compression');
  const card=el('tier-cards').children[0]; const specs=()=>card.querySelector('.specs').textContent;
  assert.match(specs(),/BW \/\/ 11$/);
  api.runtime({coalesced:true}); api.updateHud(); assert.match(specs(),/BW \/\/ 5$/);
  assert.match(el('auto-unit-label').textContent,/BW 11/);
  api.selectLane(1); assert.match(specs(),/BW \/\/ 11$/);
  api.selectLane(2); assert.match(specs(),/BW \/\/ 5$/);
  api.funds(100); api.dispatchSquad(true); assert.equal(api.get().bwCurrent,5); assert.match(specs(),/BW \/\/ 11$/);
  api.runtime({coalesced:true}); api.updateHud(); api.funds(0);
  for(let i=0;i<60;i++) api.update(); assert.match(specs(),/BW \/\/ 11$/);
});

test('passive clock cannot count time twice after an older animation-frame timestamp', () => {
  const {api,advance}=unlocked(); api.start(5); api.funds(0);
  advance(2999); api.updatePassiveFlops(2990); advance(0);
  assert.equal(api.get().flops,0); advance(1); assert.equal(api.get().flops,5);
});

test('Warp Scheduler cannot spend while disabled at any upgrade level', () => {
  const {api,el}=unlocked();
  for(let level=1;level<=3;level++) {
    api.start(4); api.funds(5000);
    for(let i=0;i<level;i++) api.purchaseSystemUpgrade('warp-scheduler');
    el('btn-auto-dispatch').click(); const funds=api.get().flops;
    for(let i=0;i<200;i++) api.update();
    assert.equal(api.get().fighters.length,0); assert.equal(api.get().flops,funds); assert.equal(api.get().bwCurrent,0); assert.equal(api.get().spawnTimer,0);
    el('btn-auto-dispatch').click();
    for(let i=0;i<Math.ceil(api.get().spawnInterval);i++) api.update();
    assert.equal(api.get().fighters.length,1);
  }
});

test('legacy manual BW display follows the existing coalescing discount', () => {
  const {api,el}=boot(); api.start(null); api.funds(100);
  api.runtime({coalesced:true}); api.updateHud();
  assert.match(el('tier-cards').children[0].querySelector('.specs').textContent,/BW:6$/);
  api.dispatchSquad(true); assert.equal(api.get().bwCurrent,6);
  assert.match(el('tier-cards').children[0].querySelector('.specs').textContent,/BW:12$/);
});

test('Bus Width provides usable capacity and Boss HUD renders actual current/max HP', () => {
  const {api,el}=unlocked(); api.start(2); api.funds(1000); api.runtime({bandwidth:80});
  api.purchaseSystemUpgrade('bus-width'); api.dispatchSquad(true);
  assert.equal(api.get().bwCurrent,92); assert.equal(api.get().bwMax,110); assert.equal(api.get().bwStalled,false);
  assert.equal(el('bw-val').textContent,'92 / 110 GB/s');
  api.start(5); api.battlefield([]); api.spawnBoss(5);
  const calls=[]; el('board').getContext().fillText=(text)=>calls.push(text);
  api.draw(); assert.ok(calls.includes('LEGACY PROCESSOR: 1500 / 1500 HP'));
  const boss=api.get().enemies.find(e=>e.isBoss); api.damageWorkload(boss,24);
  calls.length=0; api.draw(); assert.ok(calls.includes('LEGACY PROCESSOR: 1476 / 1500 HP'));
});

test('all campaign normal workloads are layered while endless air retains its legacy role', () => {
  const {api}=unlocked(); let sawAir=false;
  for(let level=1;level<=10;level++) {
    api.start(level);
    for(let batch=0;batch<30;batch++) {
      api.battlefield([]); api.spawnEnemyWave();
      for(const task of api.get().enemies) {
        assert.equal(task.workloadId,'render-task'); assert.ok(task.resolutionLayers.length>0);
        if(task.kind==='flying') sawAir=true;
      }
    }
  }
  assert.ok(sawAir);
  api.start(null); let legacyAir=false;
  for(let batch=0;batch<30;batch++){api.battlefield([]);api.spawnEnemyWave();legacyAir ||= api.get().enemies.some(e=>e.kind==='flying'&&!e.resolutionLayers);}
  assert.ok(legacyAir);
});

test('Legacy Processor summons layered ground/air tasks with layer rewards', () => {
  for(const [level,count,interval] of [[5,2,260]]) {
    const {api}=unlocked(); api.start(level); api.funds(0); api.battlefield([]); api.spawnBoss(level);
    const boss=api.get().enemies[0]; boss.abilityTimer=interval-1; api.update();
    const tasks=api.get().enemies.filter(e=>!e.isBoss);
    assert.equal(tasks.length,count); assert.equal(tasks.filter(e=>e.kind==='flying').length,count/2);
    for(const task of tasks) {assert.equal(task.startingResolution,'1080p');assert.equal(task.workloadId,'render-task');api.damageWorkload(task,10000);}
    assert.equal(api.get().flops,count*15);
    assert.ok(tasks.every(t=>t.lane===boss.spawnLane));
  }
});

test('campaign mixed waves are neutral and legacy divergence warnings remain', () => {
  const {api,el}=unlocked(); const labels=[]; el('board').getContext().fillText=text=>labels.push(text);
  for(const level of [5,null]) {
    api.start(level); api.battlefield([enemy(500),{...enemy(550),kind:'flying'}]); labels.length=0; api.draw();
    assert.equal(labels.some(t=>t.includes('WARP DIVERGENCE HAZARD')),level===null);
    if(level!==null) assert.ok(labels.includes('MIXED WORKLOADS // GROUND + AIR'));
  }
});

test('coalescing opportunity uses the teammate sound once, respects mute and never duplicates the old tone', () => {
  const {api,window,audioPlays}=unlocked(); const tones=[];
  window.AudioContext=class {
    constructor(){this.currentTime=0;this.state='running';this.destination={};}
    createOscillator(){return {frequency:{setValueAtTime:f=>tones.push(f),exponentialRampToValueAtTime(){}},connect:g=>g,start(){},stop(){}};}
    createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}
  };
  const cues=()=>audioPlays.filter(a=>decodeURI(a.src).endsWith('Memory Sync Prompt.ogg'));
  api.start(3);api.setMuted(false);api.funds(100);api.dispatchSquad(false);assert.equal(cues().length,1);
  for(let i=0;i<20;i++){api.update();api.draw();}assert.equal(cues().length,1);
  api.setMuted(true);api.funds(100);api.dispatchSquad(false);assert.equal(cues().length,1);
  api.start(1);api.setMuted(false);api.funds(100);api.dispatchSquad(false);assert.equal(cues().length,2);
  assert.equal(tones.filter(f=>f===760).length,0);
});

test('heat throttles attack rate instead of damage and composes with every overclock level', () => {
  const {api}=unlocked();
  for(let level=0;level<=3;level++) {
    api.start(8); api.funds(5000); api.dispatchSquad(true);
    for(let i=0;i<level;i++) api.purchaseSystemUpgrade('core-overclock');
    const fighter=api.get().fighters[0]; const normal=28/(1+.08*level);
    assert.ok(Math.abs(api.effectiveAttackRate(fighter)-normal)<1e-10);
    api.runtime({heat:100,throttled:true});
    assert.ok(Math.abs(api.effectiveAttackRate(fighter)-normal/.7)<1e-10);
    const target=enemy(fighter.x+27); api.battlefield([target],[fighter]); api.soloCombat();
    for(let i=0;i<Math.ceil(normal/.7)-1;i++) api.update(); assert.equal(target.hp,1000);
    api.update(); assert.equal(target.hp,976); // Full 24 damage per hit.
    api.runtime({heat:45.1}); api.update();
    assert.equal(api.get().thermalThrottled,false);
    assert.ok(Math.abs(api.effectiveAttackRate(fighter)-normal)<1e-10);
  }
});

test('maximum heat slows auto but permits full-price manual deployment; cooling restores performance', () => {
  const {api,el}=unlocked(); api.start(8); api.funds(100); api.runtime({heat:99});
  api.dispatchSquad(true); assert.equal(api.get().heatCurrent,100); assert.equal(api.get().thermalThrottled,true);
  assert.equal(api.get().flops,85); assert.equal(api.get().bwCurrent,12);
  api.dispatchSquad(true); assert.equal(api.get().fighters.length,2); assert.equal(api.get().flops,70); assert.equal(api.get().bwCurrent,24);
  const timer=api.get().spawnTimer; api.update(); assert.equal(api.get().spawnTimer,timer+.5);
  api.runtime({heat:45.1}); api.update(); assert.equal(api.get().thermalThrottled,false); assert.equal(api.get().spawnTimer,timer+1.5);
  api.runtime({heat:80,throttled:true}); api.funds(1000); api.purchaseSystemUpgrade('thermal-management');
  assert.equal(api.get().heatCurrent,55); assert.equal(api.get().heatMax,135);
  assert.equal(api.get().thermalThrottled,false); assert.equal(el('thermal-banner').hidden,true);
});

test('Level 1 sync rewards same-lane manual BW only; expiry and disabled auto never create rewards', () => {
  const {api,el}=unlocked(); api.start(1); api.funds(100);
  assert.equal(api.get().laneCoalesceTimer[2],0);
  api.dispatchSquad(false); assert.equal(api.get().laneCoalesceTimer[2],60);
  const labels=[]; el('board').getContext().fillText=text=>labels.push(text); api.draw();
  assert.ok(labels.some(text=>text.includes('DISPATCH NOW [SPACE]')));
  api.dispatchSquad(true); assert.equal(api.get().flops,70); assert.equal(api.get().bwCurrent,18);
  assert.equal(api.get().laneCoalesceTimer[2],0); assert.ok(api.get().floaters.some(f=>f.text.includes('COALESCED // -50% BW')));
  api.funds(100); api.dispatchSquad(false); el('btn-auto-dispatch').click();
  for(let i=0;i<60;i++) api.update(); assert.equal(api.get().laneCoalesceTimer[2],0);
  api.funds(100); api.dispatchSquad(true); assert.equal(api.get().bwCurrent,12); assert.equal(api.get().flops,85);
  api.start(2); api.funds(100); api.selectLane(1); api.dispatchSquad(false);
  api.selectLane(2); api.dispatchSquad(true); assert.equal(api.get().bwCurrent,24); assert.equal(api.get().laneCoalesceTimer[1],60);
  api.funds(100); api.runtime({bandwidth:84}); api.dispatchSquad(false);
  assert.equal(api.get().bwStalled,true); assert.equal(api.get().laneCoalesceTimer[2],0);
});

test('Thermal Management resets on replay and old Cache Prefetch progress cannot restore removed upgrade', () => {
  const {api,store}=unlocked(); assert.equal(api.claimStarterGpu('vector_g1'),true); api.start(8); buyToMax(api,'thermal-management'); api.triggerVictory(); api.continueUnitReward(); api.replayCampaignLevel();
  assert.equal(api.get().heatMax,100); assert.equal(api.get().heatCooling,.16); assert.equal(api.get().heatCurrent,0); assert.equal(api.get().thermalThrottled,false);
  const reloaded=boot(store); reloaded.api.start(8); reloaded.api.funds(1000);
  assert.equal(reloaded.api.purchaseSystemUpgrade('cache-prefetch'),false);
  assert.ok(!reloaded.api.getUnlockedSystemUpgrades().some(d=>d.id==='cache-prefetch'));
  assert.equal(reloaded.api.get().bwRecovery,.16);
});

test('campaign upgrade availability follows fixed slot order without gaps', () => {
  const {api,el}=boot();
  const counts=[1,2,2,3,4,5,5,6,6,6];
  for(let level=1;level<=10;level++) {
    api.start(level); api.funds(5000); api.updateHud();
    const cards=el('system-upgrades').children;
    assert.deepEqual(cards.map(c=>c.dataset.upgradeId),upgradeIds);
    assert.deepEqual(Array.from(api.availableSystemUpgrades(),d=>d.id),upgradeIds.slice(0,counts[level-1]));
    for(const [index,card] of cards.entries()) {
      assert.equal(card.disabled,index>=counts[level-1]);
      if(index>=counts[level-1]) assert.match(card.innerHTML,/LOCKED/);
    }
    assert.equal(cards[5].dataset.upgradeId,'thermal-management');
    api.completeCampaignLevel(level);
  }
});
const HARDWARE_SAVE = 'kd_hardware_progress_v1';
const plain = value => JSON.parse(JSON.stringify(value));
function hardwareSave(overrides = {}, completed = 7) {
  return new Map([
    ['kd_campaign_progress_v1', JSON.stringify({version:1, completedLevels:Array.from({length:completed}, (_,i)=>i+1)})],
    [HARDWARE_SAVE, JSON.stringify({version:1, cryptocurrency:0, ownedGpuIds:[], equippedGpuId:null,
      starterSelectionCompleted:false, integratedGraphicsOwned:false, ...overrides})]
  ]);
}

test('permanent GPU catalog has nine immutable ordered definitions with exact configuration', () => {
  const {api}=boot(); const catalog=api.getGpuCatalog();
  const expected=[
    ['vector_g1','Vector G1',1,'Compute',.05,0,0,30,1], ['buffer_m1','Buffer M1',1,'Memory',0,.05,0,30,1],
    ['fusion_e1','Fusion E1',1,'Balanced',.025,.025,.05,30,1],
    ['vector_g2','Vector G2',2,'Compute',.15,0,0,250,3], ['buffer_m2','Buffer M2',2,'Memory',0,.2,0,250,3],
    ['fusion_e2','Fusion E2',2,'Balanced',.075,.1,.15,250,3],
    ['vector_g3','Vector G3',3,'Compute',.3,.05,0,650,7], ['buffer_m3','Buffer M3',3,'Memory',.05,.35,.05,650,7],
    ['fusion_e3','Fusion E3',3,'Balanced',.15,.15,.3,650,7]
  ];
  assert.equal(catalog.length,9); assert.equal(new Set(catalog.map(g=>g.id)).size,9);
  assert.ok(Object.isFrozen(catalog));
  catalog.forEach((g,i)=>{
    assert.deepEqual([g.id,g.name,g.generation,g.architecture,g.computeBonus,g.bandwidthBonus,g.coolingBonus,g.price,g.completionRequirement],expected[i]);
    assert.equal(g.position,i); assert.ok(g.description.length>15); assert.ok(Object.isFrozen(g));
    assert.equal(api.getGpuById(g.id),g);
  });
  assert.equal(api.getGpuById('unknown'),null); assert.equal(api.integratedGraphicsPrice,75);
  api.completeCampaignLevel(1); api.claimStarterGpu('fusion_e1');
  assert.deepEqual(Array.from(api.getGpuCatalog(),g=>g.id),expected.map(row=>row[0]));
});

test('new hardware defaults and generation gates derive from validated campaign clears without grants', () => {
  const {api,store}=boot();
  const defaults={version:1,cryptocurrency:0,ownedGpuIds:[],equippedGpuId:null,starterSelectionCompleted:false,integratedGraphicsOwned:false};
  assert.deepEqual(plain(api.getHardwareProgress()),defaults); assert.equal(api.getEquippedGpu(),null);
  assert.equal(api.isStarterSelectionPending(),false); assert.equal(api.claimStarterGpu('vector_g1'),false);
  for(let level=0;level<=7;level++) {
    if(level) api.completeCampaignLevel(level);
    assert.deepEqual([1,2,3].map(g=>api.isGpuGenerationAvailable(g)),[level>=1,level>=3,level>=7]);
    for(const gpu of api.getGpuCatalog()) assert.equal(api.isGpuAvailable(gpu.id),level>=gpu.completionRequirement);
    assert.deepEqual(plain(api.getHardwareProgress()),defaults);
  }
  assert.equal(api.isGpuAvailable('bogus'),false); assert.equal(api.isGpuGenerationAvailable(4),false);
  assert.equal(store.has(HARDWARE_SAVE),false,'loading missing data does not write saves');
  const forged=hardwareSave({},0);forged.set('kd_campaign_progress_v1',JSON.stringify({version:1,completedLevels:[3,7],highestUnlockedLevel:10}));
  assert.equal(boot(forged).api.isGpuGenerationAvailable(3),false);
});

test('each starter is a free atomic once-only claim that equips and survives reload and replay', () => {
  for(const id of ['vector_g1','buffer_m1','fusion_e1']) {
    const store=hardwareSave({cryptocurrency:123},1); const {api}=boot(store);
    for(const bad of ['bogus','vector_g2','fusion_e3',null,{},1]) assert.equal(api.claimStarterGpu(bad),false);
    assert.equal(api.isStarterSelectionPending(),true); assert.equal(api.claimStarterGpu(id),true);
    assert.equal(api.getEquippedGpu().id,id); assert.equal(api.isGpuOwned(id),true);
    const expected={version:1,cryptocurrency:123,ownedGpuIds:[id],equippedGpuId:id,starterSelectionCompleted:true,integratedGraphicsOwned:false};
    assert.deepEqual(JSON.parse(store.get(HARDWARE_SAVE)),expected);
    assert.equal(api.claimStarterGpu('vector_g1'),false);
    const reloaded=boot(store).api; assert.deepEqual(plain(reloaded.getHardwareProgress()),expected);
    assert.equal(reloaded.isStarterSelectionPending(),false); assert.equal(reloaded.claimStarterGpu('buffer_m1'),false);
    reloaded.start(1); reloaded.triggerVictory(); reloaded.replayCampaignLevel();
    assert.deepEqual(plain(reloaded.getHardwareProgress()),expected);
    assert.equal(reloaded.claimStarterGpu('fusion_e1'),false);
    const copy=reloaded.getHardwareProgress();copy.ownedGpuIds.push('vector_g3');copy.cryptocurrency=999;
    assert.deepEqual(plain(reloaded.getHardwareProgress()),expected);
  }
});

test('legacy completed saves retain campaign, units, concepts and preferences and need no replay for starter', () => {
  const store=hardwareSave({},10); store.delete(HARDWARE_SAVE);
  store.set('kd_gpu_concepts_v1',JSON.stringify({version:1,viewed:['resolution','cryptojacking']}));
  store.set('preferences','unchanged');store.set('kd_best_wave','7');
  const game=boot(store);const before=new Map(store);
  assert.equal(game.api.isStarterSelectionPending(),true);assert.equal(game.api.isGpuGenerationAvailable(3),true);
  assert.equal(game.api.getHardwareProgress().cryptocurrency,0);
  assert.equal(game.api.claimStarterGpu('buffer_m1'),true);
  for(const [key,value] of before) assert.equal(store.get(key),value,key);
  assert.equal(game.api.get().campaignProgress.completedLevels.length,10); assert.equal(ids(game.api).length,7);
  assert.equal(game.api.get().state,'menu');
});

test('hardware validation deduplicates known IDs, clears unowned equipment and conservatively recovers starter status', () => {
  const {api}=boot(hardwareSave({ownedGpuIds:['bogus','buffer_m1','buffer_m1',null,42],equippedGpuId:'vector_g3',starterSelectionCompleted:false,integratedGraphicsOwned:'true'}));
  assert.deepEqual(plain(api.getHardwareProgress().ownedGpuIds),['buffer_m1']);assert.equal(api.getEquippedGpu(),null);
  assert.equal(api.isStarterSelectionPending(),false);assert.equal(api.claimStarterGpu('vector_g1'),false);
  assert.equal(api.getHardwareProgress().integratedGraphicsOwned,false);
  for(const completed of [true,false,'true',1,null]) {
    const a=boot(hardwareSave({starterSelectionCompleted:completed,ownedGpuIds:['unknown']})).api;
    assert.equal(a.getHardwareProgress().starterSelectionCompleted,completed===true);
    assert.equal(a.getEquippedGpu(),null);
  }
  const missing=hardwareSave(); missing.set(HARDWARE_SAVE,'{"version":1}');
  assert.deepEqual(plain(boot(missing).api.getHardwareProgress()),plain(api.createDefaultHardwareProgress()));
  const valid=boot(hardwareSave({ownedGpuIds:['vector_g3'],equippedGpuId:'vector_g3',integratedGraphicsOwned:true})).api;
  assert.equal(valid.getEquippedGpu().id,'vector_g3');assert.equal(valid.getHardwareProgress().integratedGraphicsOwned,true);
});

test('currency validation accepts only nonnegative safe integers and never coerces corrupt values', () => {
  for(const value of [-1,1.5,NaN,Infinity,-Infinity,Number.MAX_SAFE_INTEGER+1,'50',true,null,{},[]]) {
    assert.equal(boot(hardwareSave({cryptocurrency:value})).api.getHardwareProgress().cryptocurrency,0);
  }
  for(const value of [0,50,Number.MAX_SAFE_INTEGER]) {
    const {api,store}=boot(hardwareSave({cryptocurrency:value}));
    assert.equal(api.claimStarterGpu('vector_g1'),true);
    assert.equal(boot(store).api.getHardwareProgress().cryptocurrency,value);
  }
});

test('corrupt JSON and unknown schemas remain protected from writes and starter claims', () => {
  for(const raw of ['{broken','null','[]','42','{"version":2,"cryptocurrency":900}', '{"version":"1"}','{}']) {
    const store=hardwareSave();store.set(HARDWARE_SAVE,raw);const {api}=boot(store);
    assert.equal(api.hardwareStatus().protected,true);assert.equal(api.isStarterSelectionPending(),false);
    assert.equal(api.claimStarterGpu('vector_g1'),false);assert.equal(api.saveHardwareProgress(),false);
    api.start(1);api.showMenu();assert.equal(store.get(HARDWARE_SAVE),raw);
    assert.deepEqual(plain(api.getHardwareProgress()),plain(api.createDefaultHardwareProgress()));
  }
});

class FailingHardwareStore extends Map {
  get(key) { if(key===HARDWARE_SAVE&&this.failRead) throw Error('Storage disabled'); return super.get(key); }
  set(key,value) { if(key===HARDWARE_SAVE&&this.failWrite) throw Error('Quota exceeded'); return super.set(key,value); }
}
test('failed starter persistence leaves ownership and equipment unchanged and safely permits retry', () => {
  const store=new FailingHardwareStore(hardwareSave({cryptocurrency:90},1));const {api}=boot(store);
  const before=store.get(HARDWARE_SAVE);store.failWrite=true;
  assert.equal(api.claimStarterGpu('fusion_e1'),false);assert.equal(api.hardwareStatus().available,false);
  assert.equal(api.getEquippedGpu(),null);assert.equal(api.isGpuOwned('fusion_e1'),false);
  assert.equal(api.isStarterSelectionPending(),true);assert.equal(store.get(HARDWARE_SAVE),before);
  store.failWrite=false;assert.equal(api.claimStarterGpu('fusion_e1'),true);
  assert.equal(api.hardwareStatus().available,true);assert.equal(api.claimStarterGpu('vector_g1'),false);
  assert.equal(boot(store).api.getEquippedGpu().id,'fusion_e1');
  store.failRead=true;const blocked=boot(store).api;
  assert.equal(blocked.hardwareStatus().available,false);assert.equal(blocked.claimStarterGpu('vector_g1'),false);
  store.failRead=false;assert.equal(boot(store).api.getEquippedGpu().id,'fusion_e1');
});

test('only confirmed full campaign reset clears hardware; ordinary lifecycle and concept resets preserve it', () => {
  const {api,store}=boot(hardwareSave({cryptocurrency:123,ownedGpuIds:['fusion_e1'],equippedGpuId:'fusion_e1',starterSelectionCompleted:true,integratedGraphicsOwned:true}));
  const saved=store.get(HARDWARE_SAVE);
  api.start(8);api.start(8);api.triggerGameOver();api.start(8);api.returnToCampaign();api.showMenu();
  assert.equal(store.get(HARDWARE_SAVE),saved);
  api.dev(true); api.requestDevReset('concepts');api.confirmDevReset();assert.equal(store.get(HARDWARE_SAVE),saved);
  api.requestDevReset('campaign');api.cancelDevReset();assert.equal(store.get(HARDWARE_SAVE),saved);
  api.requestDevReset('campaign');api.confirmDevReset();
  assert.deepEqual(JSON.parse(store.get(HARDWARE_SAVE)),plain(api.createDefaultHardwareProgress()));
  assert.deepEqual(plain(boot(store).api.getHardwareProgress()),plain(api.createDefaultHardwareProgress()));
  assert.equal(api.isStarterSelectionPending(),false);
});

test('failed full-reset persistence blocks new starter claims rather than mixing old and new hardware saves', () => {
  const store=new FailingHardwareStore(hardwareSave({ownedGpuIds:['vector_g1'],starterSelectionCompleted:true}));
  const {api}=boot(store);store.failWrite=true;api.showMenu();api.dev(true); api.requestDevReset('campaign');api.confirmDevReset();
  api.completeCampaignLevel(1);assert.equal(api.claimStarterGpu('buffer_m1'),false);
  assert.equal(api.hardwareStatus().protected,true);
  store.failWrite=false;api.showMenu();api.requestDevReset('campaign');api.confirmDevReset();
  assert.deepEqual(JSON.parse(store.get(HARDWARE_SAVE)),plain(api.createDefaultHardwareProgress()));
});

test('all equipped GPUs modify only damage, base BW and natural cooling while preserving costs, stats and income', () => {
  function snapshot(id,level) {
    const {api,advance}=boot(hardwareSave(id?{ownedGpuIds:[id],equippedGpuId:id,starterSelectionCompleted:true}:{}));
    api.start(level);api.funds(10000);api.battlefield([]);api.soloCombat();
    api.purchaseSystemUpgrade('bus-width');if(level>=8) api.purchaseSystemUpgrade('thermal-management');
    api.select('scalar-core');api.dispatchSquad(true);const f=api.get().fighters[0];
    const target=enemy(f.x+20,f.lane,f.y);api.get().enemies.push(target);ticks(api,28);advance(3000);
    const s=api.get();return {hp:f.hp,dmg:f.dmg,rate:f.rate,targetHp:target.hp,bwMax:s.bwMax,bw:s.bwCurrent,recovery:s.bwRecovery,
      heat:s.heatCurrent,heatMax:s.heatMax,cooling:s.heatCooling,flops:s.flops,spawnInterval:s.spawnInterval};
  }
  for(const level of [1,8]) {
    const baseline=snapshot(null,level);
    for(const gpu of boot().api.getGpuCatalog()) {
      const actual=snapshot(gpu.id,level),expected={...baseline,
        targetHp:1000-(1000-baseline.targetHp)*(1+gpu.computeBonus),
        bwMax:(baseline.bwMax-25)*(1+gpu.bandwidthBonus)+25,
        recovery:baseline.recovery*(1+gpu.bandwidthBonus),
        bw:Math.max(0,baseline.bw-28*baseline.recovery*gpu.bandwidthBonus),
        cooling:baseline.cooling+(level>=8?.16*gpu.coolingBonus:0),
        heat:Math.max(0,baseline.heat-(level>=8?28*.16*gpu.coolingBonus:0))};
      for(const key of Object.keys(expected))assert.ok(Math.abs(actual[key]-expected[key])<1e-9,`${gpu.id}/${level}/${key}: ${actual[key]} vs ${expected[key]}`);
    }
  }
});

test('Hardware Lab gates both entry points and returns to the originating screen without a starter claim', () => {
  const fresh=boot();assert.equal(fresh.el('menu-hardware').disabled,true);assert.equal(fresh.api.openHardwareLab(),false);
  fresh.api.showCampaign();assert.equal(fresh.el('campaign-facility-open').disabled,true);assert.equal(fresh.api.openHardwareLab(),false);
  for(const origin of ['menu','campaign']) {
    const {api,el}=boot(hardwareSave({},1));
    if(origin==='campaign') api.showCampaign(); else api.showMenu();
    el(origin==='menu'?'menu-hardware':'campaign-facility-open').click();
    assert.equal(api.get().state,'hardware');assert.equal(el('hardware-lab').hidden,false);
    assert.equal(el('starter-pending').hidden,false);assert.match(el('starter-pending').textContent,/ONE/);
    assert.equal(el('installed-title').textContent,'No dedicated GPU installed');
    el('hardware-back').click();assert.equal(api.get().state,origin);
    assert.equal(api.getEquippedGpu(),null);
  }
});

test('Hardware Lab renders real balances, immutable card order and all ownership/availability states', () => {
  for(const [level,balance] of [[1,0],[3,300],[7,900]]) {
    const {api,el}=boot(hardwareSave({cryptocurrency:balance,ownedGpuIds:['buffer_m1','fusion_e1'],equippedGpuId:'fusion_e1',integratedGraphicsOwned:level===7},level));
    api.dev(false); api.openHardwareLab(); const cards=api.labCards();
    assert.equal(cards.length,9);assert.deepEqual(Array.from(cards,c=>c.dataset.gpuId),Array.from(api.getGpuCatalog(),g=>g.id));
    assert.equal(el('hardware-balance').textContent,String(balance));assert.equal(el('installed-title').textContent,'Fusion E1');
    assert.equal(el('hardware-count').textContent,'2 / 9 OWNED');assert.equal(el('starter-pending').hidden,true);
    assert.equal(api.hardwareCardState(api.getGpuById('fusion_e1')).kind,'equipped');
    assert.equal(api.hardwareCardState(api.getGpuById('buffer_m1')).kind,'owned');
    assert.equal(api.hardwareCardState(api.getGpuById('vector_g1')).kind,'available');
    assert.equal(api.hardwareCardState(api.getGpuById('vector_g3')).kind,level===7?'available':'locked');
    assert.equal(el('integrated-status').textContent,level===7?'INSTALLED':'◈ 75');
    assert.equal(new Set(Array.from(api.getGpuCatalog(),api.gpuArtwork)).size,9);
  }
});

test('inspection supports locked GPUs, exact fractional bonuses and installed/baseline comparison', () => {
  for(const equipped of [null,'vector_g1']) {
    const {api,el,document}=boot(hardwareSave({ownedGpuIds:equipped?[equipped]:[],equippedGpuId:equipped},1));api.openHardwareLab();
    el('hardware-lab').scrollTop=321;api.inspectGpu('fusion_e2');
    assert.equal(el('hardware-inspection').hidden,false);assert.equal(el('hardware-lab').inert,true);
    assert.equal(el('inspection-action').textContent,'Requires Level 3 completion');assert.equal(el('inspection-action').disabled,true);assert.match(el('comparison-body').innerHTML,/\+7.5%/);
    assert.match(el('comparison-body').innerHTML,/comparison-higher.*aria-label="Higher"> ↑/);
    api.inspectGpu('buffer_m1');if(equipped) assert.match(el('comparison-body').innerHTML,/comparison-lower.*aria-label="Lower"> ↓/);
    if(equipped) {api.inspectGpu(equipped);assert.equal(el('comparison-installed').textContent,'Installed / Vector G1');assert.equal(el('comparison-body').innerHTML.includes('role="img"'),false);assert.equal(el('inspection-action').textContent,'EQUIPPED');}
    api.closeGpuInspection();assert.equal(el('hardware-lab').scrollTop,321);assert.equal(el('hardware-lab').inert,false);
    assert.equal(document.activeElement.dataset.inspectGpu,equipped||'buffer_m1');
    assert.equal(api.formatGpuBonus(.025),'+2.5%');assert.equal(api.formatGpuBonus(.075),'+7.5%');
  }
});

test('Hardware Lab keyboard, inspection and time advancement cannot change gameplay or saves', () => {
  const {api,el,window,store,advance}=boot(hardwareSave({},7));api.start(8);api.showMenu();
  const saved=[...store],before=api.getHardwareProgress();const frame=api.get().frame,flops=api.get().flops;
  api.openHardwareLab();
  for(const key of ['a',' ','1','p','Enter']) window.keydown({key,preventDefault(){}});
  ticks(api,300);advance(30000);assert.equal(api.get().state,'hardware');assert.equal(api.get().frame,frame);assert.equal(api.get().flops,flops);
  for(const card of api.labCards()) {card.querySelector('.hardware-inspect').click();assert.equal(el('hardware-inspection').hidden,false);window.keydown({key:'Tab',preventDefault(){}});el('inspection-close').click();}
  api.inspectGpu('vector_g3');window.keydown({key:'Escape',preventDefault(){}});assert.equal(el('hardware-inspection').hidden,true);
  window.keydown({key:'Escape',preventDefault(){}});assert.equal(api.get().state,'menu');
  assert.deepEqual([...store],saved);assert.deepEqual(plain(api.getHardwareProgress()),plain(before));
});

test('protected hardware storage warns without writes while retaining safe inspection', () => {
  const store=hardwareSave({},7);store.set(HARDWARE_SAVE,'{"version":99}');const {api,el}=boot(store);
  api.openHardwareLab();assert.equal(el('hardware-storage').hidden,false);assert.match(el('hardware-storage').textContent,/protected/);
  assert.equal(api.inspectGpu('fusion_e3'),true);api.closeGpuInspection();api.closeHardwareLab();
  assert.equal(store.get(HARDWARE_SAVE),' {"version":99}'.trim());
});

test('compact catalog shows exact bonuses and independent primary and inspection controls', () => {
  const {api,el,store}=boot(hardwareSave({},1));api.openHardwareLab();const saved=[...store];
  for(const [i,card] of api.labCards().entries()) {
    const gpu=api.getGpuCatalog()[i],action=card.querySelector('.hardware-action');
    for(const [label,key] of [['Compute','computeBonus'],['Bandwidth','bandwidthBonus'],['Cooling','coolingBonus']]) {
      assert.ok(card.innerHTML.includes(`<dt>${label}</dt><dd class="${gpu[key]?'bonus-positive':'bonus-neutral'}">${api.formatGpuBonus(gpu[key])}</dd>`));
    }
    assert.equal(action.textContent,i<3?`◈ ${gpu.price}`:`Requires Level ${gpu.completionRequirement} completion`);
    assert.equal(action.disabled,true);action.click();assert.equal(el('hardware-inspection').hidden,true);
    card.querySelector('.hardware-inspect').click();assert.equal(el('inspection-title').textContent,gpu.name);
    api.closeGpuInspection();
  }
  assert.deepEqual([...store],saved);
});

test('unaffordable GPU controls retain prices; Integrated Graphics feedback cannot leak across renders', () => {
  const {api,el,advance,store}=boot(hardwareSave({ownedGpuIds:['buffer_m1'],starterSelectionCompleted:true},3));api.dev(false);api.openHardwareLab();const saved=[...store];
  const action=api.labCards()[0].querySelector('.hardware-action'),price=action.textContent;
  action.click();assert.equal(action.disabled,true);assert.equal(action.textContent,price);advance(1500);
  action.click();advance(600);assert.equal(action.disabled,true);assert.equal(action.textContent,price);
  advance(1400);assert.equal(action.textContent,price);assert.equal(action.classList.contains('action-feedback'),false);
  el('integrated-status').click();assert.equal(el('integrated-status').disabled,true);advance(2000);assert.equal(el('integrated-status').textContent,'◈ 75');
  api.inspectGpu('vector_g1');el('inspection-action').click();advance(1500);
  api.inspectGpu('fusion_e2');const secondPrice=el('inspection-action').textContent;el('inspection-action').click();advance(600);
  assert.equal(el('inspection-action').disabled,true);assert.equal(el('inspection-action').textContent,secondPrice);advance(1400);assert.equal(el('inspection-action').textContent,secondPrice);
  el('inspection-action').click();api.closeGpuInspection();assert.equal(el('inspection-action').textContent,secondPrice);
  action.click();api.closeHardwareLab();api.openHardwareLab();const fresh=api.labCards()[0].querySelector('.hardware-action');
  advance(1000);fresh.click();advance(1100);assert.equal(fresh.disabled,true);assert.equal(fresh.textContent,price);advance(900);assert.equal(fresh.textContent,price);
  assert.deepEqual([...store],saved);
});

test('unconfirmed purchases and owned equipment actions preserve other data, including protected saves', () => {
  for(const corrupt of [false,true]) {
    const store=hardwareSave({cryptocurrency:10000,ownedGpuIds:['vector_g1','buffer_m1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true,integratedGraphicsOwned:true},7);
    if(corrupt)store.set(HARDWARE_SAVE,'{"version":99}');
    const {api,el,advance}=boot(store);api.openHardwareLab();const saved=[...store],hardware=plain(api.getHardwareProgress());
    if(!corrupt) {
      assert.equal(api.labCards()[0].querySelector('.hardware-action').textContent,'EQUIPPED');
      assert.equal(api.labCards()[1].querySelector('.hardware-action').textContent,'EQUIP');
      assert.equal(el('integrated-status').textContent,'INSTALLED');assert.equal(el('integrated-status').disabled,true);
    }
    for(const card of api.labCards()) {
      card.querySelector('.hardware-action').click();api.closeGpuPurchase();card.querySelector('.hardware-inspect').click();el('inspection-action').click();api.closeGpuPurchase();advance(2000);api.closeGpuInspection();
    }
    el('integrated-status').click();advance(2000);
    if(!corrupt) {assert.equal(api.getEquippedGpu(),null);assert.equal(api.setEquippedGpu('vector_g1'),true);}
    assert.deepEqual([...store],saved);assert.deepEqual(plain(api.getHardwareProgress()),hardware);
  }
});

test('starter is unavailable before a legitimate clear, after defeat, abandonment, or during combat', () => {
  const {api,el}=boot();api.showCampaign();assert.equal(el('campaign-starter').hidden,true);
  assert.equal(api.openStarterSelection(),false);api.start(1);assert.equal(api.openStarterSelection(),false);
  api.triggerGameOver();api.returnToCampaign();assert.equal(api.openStarterSelection(),false);
  api.start(1);api.returnToCampaign();assert.equal(api.openStarterSelection(),false);
  api.completeCampaignLevel(1);api.start(1);assert.equal(api.openStarterSelection(),false);
  assert.equal(api.getEquippedGpu(),null);
});

test('first victory preserves both existing rewards and results before offering starter selection', () => {
  const {api,el,store}=boot();api.start(1);api.triggerVictory();
  assert.equal(api.get().state,'reward');const first=el('reward-name').textContent;
  assert.equal(api.openStarterSelection(),false);api.continueUnitReward();
  assert.equal(api.get().state,'reward');assert.notEqual(el('reward-name').textContent,first);
  api.continueUnitReward();assert.equal(api.get().state,'victory');assert.equal(el('starter-selection').hidden,true);
  assert.deepEqual(JSON.parse(store.get('kd_campaign_progress_v1')).completedLevels,[1]);
  el('btn-start').click();assert.equal(api.get().state,'starter');assert.equal(el('modal').hidden,true);assert.equal(el('unit-reward').hidden,true);
  assert.equal(api.getEquippedGpu(),null);
});

test('three ordered starter cards have no default, reuse exact catalog art and stats, and selection never writes', () => {
  const {api,el,store,window,advance}=boot(hardwareSave({cryptocurrency:57},1));api.showCampaign();el('campaign-starter').click();
  const saved=[...store],before=plain(api.getHardwareProgress()),cards=api.starterCards();
  assert.deepEqual(Array.from(cards,c=>c.dataset.starterGpu),['vector_g1','buffer_m1','fusion_e1']);
  assert.equal(el('starter-confirm').disabled,true);el('starter-confirm').click();
  for(const card of cards) {
    const gpu=api.getGpuById(card.dataset.starterGpu);
    assert.equal(card.getAttribute('aria-pressed'),'false');assert.ok(card.innerHTML.includes(api.gpuArtwork(gpu)));
    assert.ok(card.innerHTML.includes(gpu.description));assert.ok(!card.innerHTML.includes('◈'));
    for(const key of ['computeBonus','bandwidthBonus','coolingBonus'])assert.ok(card.innerHTML.includes(api.formatGpuBonus(gpu[key])));
  }
  cards[0].focus();assert.equal(el('starter-confirm').disabled,true);
  cards[0].click();assert.equal(el('starter-confirm').textContent,'Claim & Install Vector G1');
  cards[2].click();assert.equal(cards[0].getAttribute('aria-pressed'),'false');assert.equal(cards[2].getAttribute('aria-pressed'),'true');
  assert.equal(cards[2].querySelector('.starter-select-label').textContent,'Selected');
  assert.equal(el('starter-confirm').textContent,'Claim & Install Fusion E1');
  const frame=api.get().frame,flops=api.get().flops;
  for(const key of ['a','p','1',' '])window.keydown({key,preventDefault(){}});
  ticks(api,300);advance(30000);assert.equal(api.get().frame,frame);assert.equal(api.get().flops,flops);
  assert.deepEqual([...store],saved);assert.deepEqual(plain(api.getHardwareProgress()),before);
});

for(const id of ['vector_g1','buffer_m1','fusion_e1']) test(`starter UI transaction installs only ${id}, survives reload, and immediately updates Lab`, () => {
  const {api,el,store}=boot(hardwareSave({cryptocurrency:57},1));api.showCampaign();el('campaign-starter').click();
  api.starterCards().find(c=>c.dataset.starterGpu===id).click();el('starter-confirm').click();el('starter-confirm').click();
  const gpu=api.getGpuById(id);assert.equal(api.get().state,'campaign');assert.equal(el('campaign-hardware-notice').textContent,`${gpu.name} installed successfully.`);
  assert.deepEqual(plain(api.getHardwareProgress()),{version:1,cryptocurrency:57,ownedGpuIds:[id],equippedGpuId:id,starterSelectionCompleted:true,integratedGraphicsOwned:false});
  const saved=store.get(HARDWARE_SAVE);assert.equal(api.openStarterSelection(),false);
  api.openHardwareLab();assert.equal(el('installed-title').textContent,gpu.name);assert.equal(el('hardware-count').textContent,'1 / 9 OWNED');assert.equal(el('starter-pending').hidden,true);
  for(const card of api.labCards().slice(0,3))assert.equal(card.querySelector('.hardware-action').textContent,card.dataset.gpuId===id?'EQUIPPED':'◈ 30');
  const reloaded=boot(store);reloaded.api.showCampaign();assert.equal(reloaded.el('campaign-starter').hidden,true);assert.equal(reloaded.api.openStarterSelection(),false);
  reloaded.api.start(1);reloaded.api.triggerVictory();while(reloaded.api.get().state==='reward')reloaded.api.continueUnitReward();
  reloaded.api.replayCampaignLevel();assert.equal(reloaded.api.get().state,'play');assert.equal(store.get(HARDWARE_SAVE),saved);
  reloaded.api.triggerGameOver();assert.equal(store.get(HARDWARE_SAVE),saved);
});

test('pending starter survives leaving, reload, and advanced save recovery without replay or progress loss', () => {
  const store=hardwareSave({cryptocurrency:123},9),game=boot(store);game.api.showCampaign();
  const campaign=store.get('kd_campaign_progress_v1'),units=store.get('kd_campaign_units_v1'),concepts=store.get('kd_gpu_concepts_v1');
  game.el('campaign-starter').click();game.api.selectStarterGpu('vector_g1');game.el('starter-menu').click();assert.equal(game.api.get().state,'menu');
  const recovered=boot(store);recovered.api.showCampaign();recovered.api.openHardwareLab();recovered.el('starter-pending').click();
  assert.equal(recovered.api.get().state,'starter');assert.equal(recovered.el('starter-confirm').disabled,true);
  recovered.api.selectStarterGpu('buffer_m1');recovered.el('starter-confirm').click();
  assert.equal(store.get('kd_campaign_progress_v1'),campaign);assert.equal(store.get('kd_campaign_units_v1'),units);assert.equal(store.get('kd_gpu_concepts_v1'),concepts);
  assert.equal(recovered.api.getHardwareProgress().cryptocurrency,123);
});

test('later campaign launches redirect while pending, Level 1 replay stays accessible, and claimed progression proceeds', () => {
  const {api,el}=boot(hardwareSave({},7));api.showCampaign();api.launchCampaignLevel(8);assert.equal(api.get().state,'starter');
  el('starter-campaign').click();assert.equal(api.get().state,'campaign');api.launchCampaignLevel(1);assert.equal(api.get().state,'play');
  api.returnToCampaign();api.launchCampaignLevel(2);assert.equal(api.get().state,'starter');api.selectStarterGpu('fusion_e1');el('starter-confirm').click();
  api.launchCampaignLevel(8);assert.equal(api.get().state,'play');assert.equal(api.get().activeCampaignLevelId,8);
});

test('failed starter save stays transactional, permits campaign access and retry without losing eligibility', () => {
  const store=new FailingHardwareStore(hardwareSave({cryptocurrency:90},7));const {api,el}=boot(store);api.showCampaign();api.openStarterSelection();api.selectStarterGpu('fusion_e1');
  const saved=[...store],before=plain(api.getHardwareProgress());store.failWrite=true;el('starter-confirm').click();
  assert.equal(api.get().state,'starter');assert.match(el('starter-error').textContent,/could not be saved/);assert.deepEqual(plain(api.getHardwareProgress()),before);assert.deepEqual([...store],saved);
  el('starter-campaign').click();assert.match(el('campaign-hardware-notice').textContent,/Campaign access remains available/);
  api.launchCampaignLevel(8);assert.equal(api.get().state,'play');api.returnToCampaign();el('campaign-starter').click();
  api.selectStarterGpu('fusion_e1');store.failWrite=false;el('starter-confirm').click();assert.equal(api.get().state,'campaign');assert.equal(api.getEquippedGpu().id,'fusion_e1');
});

test('protected or unreadable hardware is never replaced and cannot trap campaign access', () => {
  for(const raw of ['{broken','{"version":99}']) {
    const store=hardwareSave({},7);store.set(HARDWARE_SAVE,raw);const {api,el}=boot(store);api.showCampaign();
    assert.equal(el('campaign-starter').hidden,true);assert.equal(api.openStarterSelection(),false);assert.match(el('campaign-hardware-notice').textContent,/protected/);
    api.launchCampaignLevel(8);assert.equal(api.get().state,'play');assert.equal(store.get(HARDWARE_SAVE),raw);
  }
  const store=new FailingHardwareStore(hardwareSave({},7));store.failRead=true;const {api}=boot(store);api.showCampaign();api.launchCampaignLevel(8);assert.equal(api.get().state,'play');
});

test('campaign persistence failure does not offer a permanent starter for a session-only completion', () => {
  class CampaignFailStore extends Map { set(key,value) { if(key==='kd_campaign_progress_v1')throw Error('Quota');return super.set(key,value); } }
  const {api,el}=boot(new CampaignFailStore());api.start(1);api.triggerVictory();while(api.get().state==='reward')api.continueUnitReward();
  assert.equal(api.openStarterSelection(),false);api.returnToCampaign();assert.equal(el('campaign-starter').hidden,true);api.launchCampaignLevel(2);assert.equal(api.get().state,'play');
  assert.equal(api.getEquippedGpu(),null);
});

test('UI-claimed starter survives concept reset and is cleared only by confirmed full reset', () => {
  const {api,el,store}=boot(hardwareSave({},1));api.showCampaign();api.openStarterSelection();api.selectStarterGpu('buffer_m1');el('starter-confirm').click();
  const saved=store.get(HARDWARE_SAVE);api.showMenu();api.dev(true); api.requestDevReset('concepts');api.confirmDevReset();assert.equal(store.get(HARDWARE_SAVE),saved);
  api.requestDevReset('campaign');api.cancelDevReset();assert.equal(store.get(HARDWARE_SAVE),saved);
  api.requestDevReset('campaign');api.confirmDevReset();assert.deepEqual(plain(api.getHardwareProgress()),plain(api.createDefaultHardwareProgress()));
  api.showCampaign();assert.equal(api.openStarterSelection(),false);
});

const closeTo = (actual, expected, message='') => assert.ok(Math.abs(actual-expected)<1e-8, `${message}: ${actual} vs ${expected}`);
function equippedGame(id, level=8) {
  const game=boot(hardwareSave(id?{ownedGpuIds:[id],equippedGpuId:id,starterSelectionCompleted:true}:{},9));
  game.api.start(level);game.api.battlefield([enemy(5000)]);game.api.soloCombat();return game;
}

test('mission hardware captures all nine validated configurations once without writes or invalid equipment bonuses', () => {
  for(const gpu of boot().api.getGpuCatalog()) {
    const {api,store}=equippedGame(gpu.id),saved=[...store],config=api.missionHardware();
    assert.deepEqual(plain(config),{id:gpu.id,name:gpu.name,computeBonus:gpu.computeBonus,bandwidthBonus:gpu.bandwidthBonus,coolingBonus:gpu.coolingBonus});
    assert.equal(Object.isFrozen(config),true);
    store.set(HARDWARE_SAVE,JSON.stringify(api.createDefaultHardwareProgress()));
    ticks(api,20);api.recalculateMissionPerformance();assert.equal(api.missionHardware(),config);
    assert.deepEqual([...store].filter(([key])=>key!==HARDWARE_SAVE),saved.filter(([key])=>key!==HARDWARE_SAVE));
  }
  for(const overrides of [{},{equippedGpuId:'unknown'},{equippedGpuId:'vector_g3',ownedGpuIds:[]}]) {
    const {api}=boot(hardwareSave(overrides));api.start(1);assert.equal(api.missionHardware().id,null);assert.equal(api.effectiveFriendlyDamage(24),24);
  }
  for(const raw of ['{broken','{"version":99}']) {
    const store=hardwareSave();store.set(HARDWARE_SAVE,raw);const {api}=boot(store);api.start(8);assert.equal(api.missionHardware().id,null);assert.equal(store.get(HARDWARE_SAVE),raw);
  }
  const store=new FailingHardwareStore(hardwareSave({ownedGpuIds:['fusion_e3'],equippedGpuId:'fusion_e3'}));store.failRead=true;
  const {api}=boot(store);api.start(8);assert.equal(api.missionHardware().id,null);
});

test('all five friendly attack types preserve fractional GPU damage, base stats, rate and visual-only projectiles', () => {
  for(const gpu of boot().api.getGpuCatalog())for(const unit of boot(hardwareSave()).api.getUnlockedCampaignUnits().filter(u=>!u.stationary))for(const kind of ['ground','flying']) {
    const {api}=equippedGame(gpu.id,5);api.funds(10000);api.select(unit.id);api.dispatchSquad(true);
    const f=api.get().fighters[0];assert.equal(f.dmg,unit.dmg);assert.equal(f.hp,unit.hp);assert.equal(f.rate,unit.rate);
    const target=enemy(f.x+20,f.lane,f.y);target.kind=kind;api.battlefield([target],[f]);
    ticks(api,unit.rate-1);assert.equal(target.hp,1000);api.update();
    closeTo(target.hp,1000-unit.dmg*(1+gpu.computeBonus),`${gpu.id}/${unit.id}/${kind}`);
    const hp=target.hp;assert.ok(api.get().projectiles.length>0);api.battlefield([target],[]);ticks(api,15);assert.equal(target.hp,hp);
  }
});

test('GPU bomber splash applies once per nearby target and preserves lane, radius and precision restrictions', () => {
  const {api}=equippedGame('fusion_e2',5);
  const a=enemy(300),b=enemy(330),far=enemy(360),other=enemy(300,1);b.kind='flying';api.battlefield([a,b,far,other]);
  api.attackCampaignUnit({unitId:'raster-bomber',dmg:95,x:200,y:220},[a],1);
  closeTo(a.hp,1000-95*1.075);closeTo(b.hp,a.hp);assert.equal(far.hp,1000);assert.equal(other.hp,1000);
  api.attackCampaignUnit({unitId:'ray-core',dmg:200,x:200,y:220},[far,b,a],1);
  closeTo(a.hp,1000-(95+200)*1.075);closeTo(b.hp,1000-95*1.075);assert.equal(far.hp,1000);
});

test('GPU damage respects final boss entry immunity, shared HP and exposed multiplier, and ordinary boss HP', () => {
  const {api}=equippedGame('vector_g3',10);api.spawnBoss(10);const boss=api.get().enemies.find(e=>e.colossus),part=api.get().enemies.find(e=>e.bossPart);
  const fighter={unitId:'scalar-core',dmg:24,x:200,y:220},hp=boss.hp;
  api.attackCampaignUnit(fighter,[part],1);assert.equal(boss.hp,hp);
  boss.entering=false;api.attackCampaignUnit(fighter,[part],1);closeTo(boss.hp,hp-24*1.3);
  boss.exposedUntil=api.get().frame+10;api.attackCampaignUnit(fighter,[part],1);closeTo(boss.hp,hp-24*1.3*3);
  api.start(5);api.battlefield([]);api.spawnBoss(5);const earlier=api.get().enemies.find(e=>e.isBoss),before=earlier.hp;
  api.attackCampaignUnit(fighter,[earlier],1);closeTo(earlier.hp,before-24*1.3);
});

test('all GPU capacities and recoveries use mission bases and add bus width afterward without compounding', () => {
  for(const gpu of boot().api.getGpuCatalog())for(const level of [1,2,3,4,5,8]) {
    const {api,el}=equippedGame(gpu.id,level),cfg=api.configs[level];api.funds(10000);
    for(let tier=0;tier<=3;tier++) {
      if(tier)assert.equal(api.purchaseSystemUpgrade('bus-width'),true);
      for(let n=0;n<3;n++)api.recalculateMissionPerformance();
      closeTo(api.get().bwMax,cfg.startingBandwidth*(1+gpu.bandwidthBonus)+25*tier);
      closeTo(api.get().bwRecovery,.16*(1+gpu.bandwidthBonus));
      api.runtime({bandwidth:50});const before=api.get().bwCurrent;api.update();closeTo(api.get().bwCurrent,before-api.get().bwRecovery);
      api.updateHud();assert.ok(el('bw-val').textContent.includes(String(Math.round((api.get().bwMax+1e-9)*100)/100)));
    }
  }
});

test('GPU bandwidth preserves deployment costs, compression, coalescing, auto dispatch and full-stall duration', () => {
  for(const id of [null,'buffer_m3','fusion_e1']) {
    const {api}=equippedGame(id,8);api.funds(10000);api.purchaseSystemUpgrade('memory-compression');api.purchaseSystemUpgrade('compute-optimization');api.purchaseSystemUpgrade('warp-scheduler');
    const unit=api.getUnlockedCampaignUnits()[0],cost=api.effectiveFlopsCost(unit),bwCost=api.effectiveBandwidthCost(unit);
    assert.equal(cost,14);assert.equal(bwCost,11);
    const before=api.get().flops;api.dispatchSquad(false);assert.equal(api.get().flops,before-cost);assert.equal(api.get().bwCurrent,bwCost);
    api.dispatchSquad(true);assert.equal(api.get().bwCurrent,bwCost+api.effectiveBandwidthCost(unit,true));assert.equal(api.get().flops,before-2*cost);
    api.runtime({bandwidth:api.get().bwMax-1,coalesced:false});api.dispatchSquad(false);assert.equal(api.get().bwStalled,true);assert.equal(api.get().bwCurrent,api.get().bwMax);
    api.funds(0);api.runtime({bandwidth:api.get().bwMax,stalled:true});api.soloCombat();api.battlefield([enemy(5000)]);
    let duration=0;while(api.get().bwStalled&&duration<1000){api.update();duration++;}
    assert.ok(duration===469,`${id}: ${duration}`); // ceil(100 * .75 / .16), independent of GPU.
  }
});

test('all GPU cooling uses base dissipation plus thermal upgrades, preserving heat generation, capacity and pause', () => {
  for(const gpu of boot().api.getGpuCatalog()) {
    const {api}=equippedGame(gpu.id,8);api.funds(10000);
    for(let tier=0;tier<=3;tier++) {
      if(tier){api.runtime({heat:80});assert.equal(api.purchaseSystemUpgrade('thermal-management'),true);assert.equal(api.get().heatCurrent,55);}
      for(let n=0;n<3;n++)api.recalculateMissionPerformance();
      closeTo(api.get().heatCooling,.16*(1+gpu.coolingBonus)+.09*tier);assert.equal(api.get().heatMax,100+35*tier);
      api.runtime({heat:50,bandwidth:0});api.select('scalar-core');api.dispatchSquad(true);assert.equal(api.get().heatCurrent,50+api.getUnlockedCampaignUnits()[0].heatCost);
      const heat=api.get().heatCurrent;api.update();closeTo(api.get().heatCurrent,heat-api.get().heatCooling);
      api.pauseGame();const paused=api.get().heatCurrent;ticks(api,120);assert.equal(api.get().heatCurrent,paused);api.resumeGame();
    }
    api.start(7);api.battlefield([]);api.soloCombat();api.runtime({heat:50});ticks(api,20);assert.equal(api.get().heatCurrent,50);assert.equal(api.get().heatCooling,.16);
  }
});

test('GPU cooling leaves throttle thresholds, overclock frequency and scheduler penalties unchanged', () => {
  for(const id of [null,'fusion_e3']) {
    const {api}=equippedGame(id,8);api.funds(10000);api.purchaseSystemUpgrade('core-overclock');api.purchaseSystemUpgrade('warp-scheduler');
    api.runtime({heat:99});api.dispatchSquad(true);assert.equal(api.get().heatCurrent,100);assert.equal(api.get().thermalThrottled,true);
    const f=api.get().fighters[0];closeTo(api.effectiveAttackRate(f),f.rate/1.08/.7);
    api.runtime({heat:45+api.get().heatCooling+.001});api.update();assert.equal(api.get().thermalThrottled,true);
    api.update();assert.equal(api.get().thermalThrottled,false);closeTo(api.effectiveAttackRate(f),f.rate/1.08);
    closeTo(api.get().spawnInterval,175/1.1);
  }
});

test('GPU mission lifecycle keeps original first Level 1, enhances replays, resets upgrades and preserves definitions and saves', () => {
  const {api,store}=boot(),units=JSON.stringify(api.getUnlockedCampaignUnits()),configs=JSON.stringify(api.configs);
  api.start(1);assert.equal(api.missionHardware().id,null);assert.equal(api.get().bwMax,80);assert.equal(api.effectiveFriendlyDamage(24),24);
  api.completeCampaignLevel(1);assert.equal(api.claimStarterGpu('fusion_e1'),true);api.start(1);const saved=store.get(HARDWARE_SAVE);
  closeTo(api.effectiveFriendlyDamage(24),24.6);assert.equal(api.get().bwMax,82);assert.deepEqual(Array.from(api.getDeployableCampaignUnits(),u=>u.id),['scalar-core']);
  for(let i=0;i<4;i++){api.funds(10000);api.purchaseSystemUpgrade('bus-width');api.start(1);assert.equal(api.get().bwMax,82);assert.equal(api.get().levels['bus-width'],undefined);assert.equal(store.get(HARDWARE_SAVE),saved);}
  assert.equal(JSON.stringify(api.configs),configs);assert.equal(JSON.stringify(api.getUnlockedCampaignUnits().filter(u=>u.id==='scalar-core')),units);
  api.triggerGameOver();api.showMenu();assert.equal(store.get(HARDWARE_SAVE),saved);
  api.dev(true); api.requestDevReset('campaign');api.confirmDevReset();api.start(1);assert.equal(api.missionHardware().id,null);assert.equal(api.effectiveFriendlyDamage(24),24);
});

test('GPU performance composes independently of all six upgrade purchase orders', () => {
  const orders=[['bus-width','memory-compression','warp-scheduler','compute-optimization','core-overclock','thermal-management'],
    ['thermal-management','core-overclock','compute-optimization','warp-scheduler','memory-compression','bus-width']];
  for(const gpu of boot().api.getGpuCatalog()) {
    const results=orders.map(order=>{
      const {api,store}=equippedGame(gpu.id),saved=store.get(HARDWARE_SAVE);api.funds(10000);
      for(const id of order)for(let tier=0;tier<3;tier++)assert.equal(api.purchaseSystemUpgrade(id),true);
      for(let i=0;i<10;i++)api.recalculateMissionPerformance();
      const s=api.get();assert.equal(store.get(HARDWARE_SAVE),saved);
      closeTo(s.bwMax,100*(1+gpu.bandwidthBonus)+75);closeTo(s.heatCooling,.16*(1+gpu.coolingBonus)+.27);
      return {bw:s.bwMax,recovery:s.bwRecovery,cooling:s.heatCooling,heatMax:s.heatMax,flops:s.flops,spawn:s.spawnInterval};
    });assert.deepEqual(results[0],results[1]);
  }
});

test('mission snapshot remains stable even if validated persistent equipment changes outside simulation', () => {
  const {api}=equippedGame('vector_g1');const original=api.missionHardware();
  // Test-only direct model call simulates an external change; no combat equipment UI exists.
  api.saveHardwareProgress({...api.getHardwareProgress(),ownedGpuIds:['vector_g1','fusion_e3'],equippedGpuId:'fusion_e3'});
  api.recalculateMissionPerformance();assert.equal(api.missionHardware(),original);closeTo(api.effectiveFriendlyDamage(24),25.2);assert.equal(api.get().bwMax,100);
  api.start(8);assert.equal(api.missionHardware().id,'fusion_e3');closeTo(api.get().bwMax,115);closeTo(api.get().heatCooling,.208);
});

test('legacy direct and multi-target damage paths apply compute exactly once without changing per-layer rewards', () => {
  for(const tier of [0,1,2,3]) {
    const {api}=equippedGame('vector_g3');const targets=[enemy(300),enemy(310),enemy(320)];
    api.battlefield(targets,[{tier,x:280,y:220,lane:2,hp:100,maxHp:100,dmg:20,speed:0,range:100,rate:1,cd:0,divergedPhase:0}]);
    api.update();for(let i=0;i<3;i++)closeTo(targets[i].hp,1000-(tier===0&&i>0?0:20*1.3*(tier===1?.75:1)));
  }
  for(const id of [null,'vector_g3']) {
    const {api}=equippedGame(id);api.funds(0);const task=api.createWorkload('render-task',2,300,220,1,1,'1080p');
    api.dealFriendlyDamage(task,1000);assert.equal(task.hp,0);assert.equal(api.get().flops,15);api.dealFriendlyDamage(task,1000);assert.equal(api.get().flops,15);
  }
});

test('facility is permanent and locked before Level 1, then activates once with a separate pending reward', () => {
  const {api,el,store}=boot();api.showCampaign();
  assert.equal(el('campaign-facility').hidden,false);assert.equal(el('campaign-hardware').hidden,true);
  assert.equal(el('campaign-facility-open').disabled,true);assert.equal(el('campaign-starter').hidden,true);assert.equal(el('facility-lock').hidden,false);
  el('campaign-facility-open').click();assert.equal(api.get().state,'campaign');
  api.completeCampaignLevel(1);api.showCampaign();assert.equal(el('campaign-facility-open').disabled,false);assert.equal(el('campaign-starter').hidden,false);
  assert.equal(el('campaign-facility').classList.contains('facility-active'),true);assert.equal(el('campaign-facility').classList.contains('facility-activating'),true);
  assert.equal(el('facility-lock').hidden,true);assert.equal(el('facility-status').textContent,'AVAILABLE');
  el('campaign-facility-open').click();assert.equal(api.get().state,'hardware');api.closeHardwareLab();
  assert.equal(el('campaign-facility').classList.contains('facility-activating'),false);
  el('campaign-starter').click();assert.equal(api.get().state,'starter');
  const reloaded=boot(store);reloaded.api.showCampaign();assert.equal(reloaded.el('campaign-facility').classList.contains('facility-activating'),false);
});

test('Level 2 inspection and incoming circuit remain locked until a persisted starter claim', () => {
  const {api,el,store}=boot(hardwareSave({},1));api.showCampaign();
  const node=()=>el('campaign-nodes').children.find(c=>c.dataset.levelId===2);
  assert.equal(api.campaignDisplayStatus(1),'completed');assert.equal(api.campaignDisplayStatus(2),'locked');
  assert.equal(node().classList.contains('locked'),true);assert.equal(node().disabled,false);node().click();
  assert.match(el('campaign-info').textContent,/Choose your starter GPU/);assert.equal(el('campaign-deploy').disabled,true);
  el('campaign-deploy').click();assert.equal(api.get().state,'campaign');const progress=store.get('kd_campaign_progress_v1');
  el('campaign-starter').click();api.selectStarterGpu('vector_g1');assert.equal(api.campaignDisplayStatus(2),'locked');
  el('starter-campaign').click();assert.equal(api.campaignDisplayStatus(2),'locked');
  el('campaign-starter').click();api.selectStarterGpu('vector_g1');el('starter-confirm').click();assert.equal(api.campaignDisplayStatus(2),'available');
  assert.equal(el('campaign-starter').hidden,true);assert.equal(el('campaign-facility').hidden,false);node().click();assert.equal(el('campaign-deploy').disabled,false);
  assert.equal(store.get('kd_campaign_progress_v1'),progress);el('campaign-deploy').click();assert.equal(api.get().activeCampaignLevelId,2);assert.equal(api.get().state,'play');
});

test('failed claims remain unclaimed; unavailable/protected storage explicitly preserves campaign access', () => {
  const store=new FailingHardwareStore(hardwareSave({},1)),{api,el}=boot(store);api.showCampaign();el('campaign-starter').click();api.selectStarterGpu('fusion_e1');
  store.failWrite=true;el('starter-confirm').click();assert.equal(api.get().state,'starter');assert.equal(api.getHardwareProgress().starterSelectionCompleted,false);
  assert.deepEqual(plain(api.getHardwareProgress().ownedGpuIds),[]);el('starter-campaign').click();
  assert.match(el('campaign-hardware-notice').textContent,/Campaign access remains available/);assert.equal(api.campaignDisplayStatus(2),'available');
  assert.equal(el('campaign-starter').hidden,false);api.launchCampaignLevel(2);assert.equal(api.get().state,'play');
  const protectedStore=hardwareSave({},1);protectedStore.set(HARDWARE_SAVE,'{"version":99}');const protectedGame=boot(protectedStore);
  protectedGame.api.showCampaign();assert.equal(protectedGame.api.campaignDisplayStatus(2),'available');assert.equal(protectedGame.el('campaign-starter').hidden,true);
  assert.equal(protectedStore.get(HARDWARE_SAVE),' {"version":99}'.trim());
});

test('advanced saves retain completions and Sector 2 shortcut returns to its originating sector', () => {
  const {api,el,store,document}=boot(hardwareSave({},9));const saved=store.get('kd_campaign_progress_v1');api.showCampaign();
  assert.equal(api.campaignDisplayStatus(2),'locked');assert.equal(api.get().campaignProgress.completedLevels.includes(2),true);
  el('campaign-next').click();assert.equal(el('campaign-facility').hidden,true);assert.equal(el('campaign-starter').hidden,true);assert.equal(el('campaign-hardware').hidden,false);
  const sector=el('campaign-sector').textContent;el('campaign-hardware').click();assert.equal(api.get().state,'hardware');api.closeHardwareLab();
  assert.equal(el('campaign-sector').textContent,sector);assert.equal(document.activeElement,el('campaign-hardware'));
  api.launchCampaignLevel(10);assert.equal(api.get().state,'starter');el('starter-menu').click();assert.equal(store.get('kd_campaign_progress_v1'),saved);
});

test('Developer completion after full reset follows normal unlocks, victory, starter, map sequence exactly once', () => {
  for(const dev of [false,true]) {
    const {api,el,store}=boot(hardwareSave({cryptocurrency:99,ownedGpuIds:['fusion_e3'],equippedGpuId:'fusion_e3',starterSelectionCompleted:true,integratedGraphicsOwned:true},9));
    api.showMenu();api.dev(true); api.requestDevReset('campaign');api.confirmDevReset();
    assert.deepEqual(plain(api.getHardwareProgress()),plain(api.createDefaultHardwareProgress()));
    assert.equal(el('campaign-facility-open').disabled,true);assert.equal(el('campaign-starter').hidden,true);assert.equal(api.campaignDisplayStatus(2),'locked');
    api.start(1);assert.equal(el('campaign-test-complete').hidden,false);const before=api.get();
    if(dev){api.pauseGame();el('campaign-test-complete').click();el('campaign-test-complete').click();}else api.triggerVictory();
    assert.equal(api.get().state,'reward');const names=[el('reward-name').textContent];
    api.continueUnitReward();assert.equal(api.get().state,'reward');names.push(el('reward-name').textContent);assert.equal(new Set(names).size,2);
    api.continueUnitReward();assert.equal(api.get().state,'victory');assert.equal(api.get().flops,before.flops);assert.equal(api.get().frame,before.frame);assert.equal(api.get().socketHp,before.socketHp);
    assert.deepEqual(JSON.parse(store.get('kd_campaign_progress_v1')).completedLevels,[1]);
    el('btn-start').click();assert.equal(api.get().state,'starter');api.selectStarterGpu('buffer_m1');el('starter-confirm').click();assert.equal(api.get().state,'campaign');
    assert.equal(api.campaignDisplayStatus(2),'available');const hardware=store.get(HARDWARE_SAVE);
    api.launchCampaignLevel(1);api.pauseGame();el('campaign-test-complete').click();assert.equal(api.get().state,'victory');
    el('btn-start').click();assert.equal(api.get().state,'play');assert.equal(api.get().activeCampaignLevelId,2);assert.equal(store.get(HARDWARE_SAVE),hardware);
  }
});

test('optional equipment transactions preserve ownership, currency, starter completion, progression and null on reload', () => {
  const store=hardwareSave({cryptocurrency:123,ownedGpuIds:['buffer_m1','fusion_e3'],equippedGpuId:'buffer_m1',starterSelectionCompleted:true,integratedGraphicsOwned:true},7);
  const {api,el}=boot(store);api.showCampaign();api.openHardwareLab();const before=plain(api.getHardwareProgress()),campaign=store.get('kd_campaign_progress_v1');
  api.labCards().find(c=>c.dataset.gpuId==='buffer_m1').querySelector('.hardware-action').click();
  assert.deepEqual(plain(api.getHardwareProgress()),{...before,equippedGpuId:null});assert.equal(el('installed-title').textContent,'No dedicated GPU installed');
  assert.equal(el('hardware-count').textContent,'2 / 9 OWNED');assert.equal(el('starter-pending').hidden,true);assert.equal(api.isStarterSelectionPending(),false);
  assert.equal(api.campaignDisplayStatus(2),'completed');assert.equal(api.claimStarterGpu('vector_g1'),false);assert.equal(store.get('kd_campaign_progress_v1'),campaign);
  const reload=boot(store);assert.equal(reload.api.getEquippedGpu(),null);assert.deepEqual(plain(reload.api.getHardwareProgress()),{...before,equippedGpuId:null});
  api.labCards().find(c=>c.dataset.gpuId==='fusion_e3').querySelector('.hardware-action').click();assert.deepEqual(plain(api.getHardwareProgress()),{...before,equippedGpuId:'fusion_e3'});
  assert.equal(api.setEquippedGpu('buffer_m1'),true);assert.deepEqual(plain(api.getHardwareProgress()),before);
  assert.equal(api.setEquippedGpu('unknown'),false);assert.equal(api.setEquippedGpu('vector_g1'),false);assert.equal(api.setEquippedGpu(undefined),false);
  assert.deepEqual(plain(api.getHardwareProgress()),before);
});

test('equipment changes reject active and paused combat, stay transactional on failure, and protect unknown saves', () => {
  const store=new FailingHardwareStore(hardwareSave({ownedGpuIds:['buffer_m1'],equippedGpuId:'buffer_m1',starterSelectionCompleted:true},1));
  const {api,el}=boot(store);api.start(1);const saved=store.get(HARDWARE_SAVE);assert.equal(api.setEquippedGpu(null),false);
  api.pauseGame();assert.equal(api.setEquippedGpu(null),false);api.returnToCampaign();api.openHardwareLab();store.failWrite=true;
  api.labCards()[1].querySelector('.hardware-action').click();assert.match(el('hardware-equipment-error').textContent,/could not be saved/);assert.equal(api.getEquippedGpu().id,'buffer_m1');assert.equal(store.get(HARDWARE_SAVE),saved);
  api.inspectGpu('buffer_m1');el('inspection-action').click();assert.match(el('inspection-equipment-error').textContent,/previous configuration is unchanged/);assert.equal(api.getEquippedGpu().id,'buffer_m1');
  store.failWrite=false;el('inspection-action').click();assert.equal(api.getEquippedGpu(),null);assert.equal(el('inspection-equipment-error').textContent,'');
  store.failWrite=true;el('inspection-action').click();assert.equal(api.getEquippedGpu(),null);store.failWrite=false;el('inspection-action').click();assert.equal(api.getEquippedGpu().id,'buffer_m1');
  const protectedStore=hardwareSave({},1);protectedStore.set(HARDWARE_SAVE,'{"version":99}');const protectedGame=boot(protectedStore);assert.equal(protectedGame.api.setEquippedGpu(null),false);assert.equal(protectedStore.get(HARDWARE_SAVE),' {"version":99}'.trim());
});

test('inspection equipment refresh keeps the modal open, baseline comparisons, focus and Lab scroll restoration', () => {
  const {api,el,document}=boot(hardwareSave({ownedGpuIds:['buffer_m1'],equippedGpuId:'buffer_m1',starterSelectionCompleted:true},1));api.openHardwareLab();el('hardware-lab').scrollTop=321;
  api.inspectGpu('buffer_m1');el('inspection-shell').scrollTop=40;el('inspection-action').focus();el('inspection-action').click();
  assert.equal(el('hardware-inspection').hidden,false);assert.equal(el('hardware-lab').inert,true);assert.equal(document.activeElement,el('inspection-action'));
  assert.equal(el('inspection-shell').scrollTop,40);assert.equal(el('comparison-installed').textContent,'Installed / Baseline');assert.match(el('comparison-body').innerHTML,/comparison-higher/);
  assert.equal(el('inspection-action').textContent,'EQUIP');el('inspection-action').click();assert.equal(el('comparison-installed').textContent,'Installed / Buffer M1');
  el('hardware-inspection').events.click({target:el('inspection-shell')});assert.equal(el('hardware-inspection').hidden,false);
  el('hardware-inspection').click();assert.equal(el('hardware-inspection').hidden,true);assert.equal(el('hardware-lab').scrollTop,321);
  assert.equal(document.activeElement.dataset.inspectGpu,'buffer_m1');
});

test('Buffer M1 install/baseline cycles produce 84/80/84 BW without stale bonuses or starter relocking', () => {
  const {api,el,store}=boot(hardwareSave({ownedGpuIds:['buffer_m1'],equippedGpuId:'buffer_m1',starterSelectionCompleted:true},1));
  for(const id of ['buffer_m1',null,'buffer_m1',null,'buffer_m1']) {
    api.showCampaign();assert.equal(api.setEquippedGpu(id),true);assert.equal(api.campaignDisplayStatus(2),'available');assert.equal(el('campaign-starter').hidden,true);
    api.launchCampaignLevel(1);assert.equal(api.get().bwMax,id?84:80);closeTo(api.get().bwRecovery,id?.168:.16);assert.equal(api.effectiveFriendlyDamage(24),24);
    api.funds(10000);api.purchaseSystemUpgrade('bus-width');assert.equal(api.get().bwMax,id?109:105);
  }
  api.showMenu();api.dev(true); api.requestDevReset('campaign');api.confirmDevReset();assert.deepEqual(plain(api.getHardwareProgress()),plain(api.createDefaultHardwareProgress()));
  assert.equal(JSON.parse(store.get(HARDWARE_SAVE)).equippedGpuId,null);
});

test('Escape restores campaign selection and Sector 2, ignores repeats, and preserves guide context', () => {
  const {api,el,window}=unlocked();
  const key=(repeat=false)=>window.keydown({key:'Escape',repeat,target:{},preventDefault(){}});
  api.showMenu();key();assert.equal(api.get().state,'menu');
  api.showCampaign();el('campaign-next').click();
  el('campaign-nodes').querySelector('[data-level-id="7"]').click();
  key();assert.equal(api.get().state,'menu');assert.equal(el('menu-return-hint').hidden,false);
  key(true);assert.equal(api.get().state,'menu');
  api.openGuide('menu');key();assert.equal(api.get().state,'menu');key();
  assert.equal(api.get().state,'campaign');assert.equal(api.navigation().campaignSector,2);
  assert.equal(api.navigation().selectedCampaignLevelId,7);assert.equal(api.navigation().menuReturnContext,null);
  for(let i=0;i<8;i++)key();assert.equal(api.get().state,'campaign');
  key();el('menu-play').click();api.showMenu();key();assert.equal(api.get().state,'menu');
});

test('Lab Escape prioritizes inspection, restores scroll and origin, and refreshes saved equipment', () => {
  const {api,el,window,store}=unlocked();const key=(repeat=false)=>window.keydown({key:'Escape',repeat,target:{},preventDefault(){}});
  api.showCampaign();api.openHardwareLab();el('hardware-lab').scrollTop=321;
  api.inspectGpu('buffer_m1');key();assert.equal(api.get().state,'hardware');
  key(true);assert.equal(api.get().state,'hardware');key();assert.equal(api.get().state,'menu');
  store.set('kd_hardware_progress_v1',JSON.stringify({...api.createDefaultHardwareProgress(),ownedGpuIds:['buffer_m1'],equippedGpuId:'buffer_m1',starterSelectionCompleted:true}));
  api.dev(false);key();assert.equal(api.get().state,'hardware');assert.equal(el('hardware-lab').scrollTop,321);
  assert.equal(api.navigation().hardwareReturn,'campaign');assert.equal(api.getEquippedGpu()?.id,'buffer_m1');
  key();api.dev(true);key();assert.equal(api.get().state,'hardware');
  api.closeHardwareLab();assert.equal(api.get().state,'campaign');
});

test('temporary menu resets invalidate campaign context but concept reset preserves the Lab return', () => {
  const {api,el,window}=unlocked();const key=()=>window.keydown({key:'Escape',target:{},preventDefault(){}});
  api.showCampaign();api.openHardwareLab();key();
  api.dev(true); el('menu-reset-concepts').click();el('dev-reset-confirm').click();assert.equal(api.get().state,'menu');
  key();assert.equal(api.get().state,'hardware');key();
  el('menu-reset-campaign').click();el('dev-reset-confirm').click();assert.equal(api.get().state,'menu');
  key();assert.equal(api.get().state,'campaign');assert.equal(api.navigation().menuReturnContext,null);
  assert.equal(api.openHardwareLab(),false);
});

test('Escape and P pause/resume, but an explicit mission exit cannot restore combat', () => {
  const {api,el,window,advance}=unlocked();const key=(key,repeat=false)=>window.keydown({key,repeat,target:{},preventDefault(){}});
  api.start(1);key('Escape');assert.equal(api.get().state,'paused');key('Escape',true);assert.equal(api.get().state,'paused');
  key('Escape');assert.equal(api.get().state,'play');key('p');assert.equal(api.get().state,'paused');key('p');assert.equal(api.get().state,'play');
  key('Escape');el('pause-menu').click();key('Escape');advance(10000);api.update();
  assert.equal(api.get().state,'menu');assert.equal(api.get().activeCampaignLevelId,null);assert.equal(api.get().enemies.length,0);
  assert.equal(api.get().spawnTimer,0);assert.equal(api.get().waveTimer,0);
});
test('return validation sends a newly locked Lab to Campaign without visiting the starter', () => {
  const {api,el,window,store}=unlocked();const key=()=>window.keydown({key:'Escape',target:{},preventDefault(){}});
  api.showCampaign();api.openHardwareLab();key();
  store.set('kd_campaign_progress_v1',JSON.stringify({version:1,completedLevels:[],highestUnlockedLevel:1}));
  key();assert.equal(api.get().state,'campaign');assert.equal(api.navigation().menuReturnContext,null);
  assert.equal(el('menu-return-hint').hidden,true);assert.equal(el('menu-hardware').disabled,true);
});

test('starter Escape and reward Escape each transition once and ignore held-key repeats', () => {
  const {api,window}=boot();const key=(repeat=false)=>window.keydown({key:'Escape',repeat,target:{},preventDefault(){}});
  api.start(1);api.triggerVictory();assert.equal(api.get().state,'reward');
  key(true);assert.equal(api.get().state,'reward');key();assert.equal(api.get().state,'reward');key();assert.equal(api.get().state,'victory');
  api.openStarterSelection();assert.equal(api.get().state,'starter');key(true);assert.equal(api.get().state,'starter');
  key();assert.equal(api.get().state,'campaign');assert.equal(api.starterProgressionBlocked(),true);
  key();key();assert.equal(api.get().state,'campaign');assert.equal(api.starterProgressionBlocked(),true);
});

test('crypto probability intervals match every boundary and one exclusive outcome', () => {
  const {api}=boot();
  for(const [levels,limits] of [[[1,2,3],[.85,.97,.995]],[[4,5,6,7],[.8,.93,.99]],[[8,9,10],[.75,.87,.97]]]) {
    for(const level of levels) {
      const [a,b,c]=limits;
      for(const [roll,value] of [[0,0],[a-1e-9,0],[a,5],[b-1e-9,5],[b,15],[c-1e-9,15],[c,50],[.999999,50]])assert.equal(api.cryptoDropValue(level,roll),value);
      const counts={0:0,5:0,15:0,50:0};for(let i=0;i<10000;i++)counts[api.cryptoDropValue(level,(i+.5)/10000)]++;
      assert.deepEqual(counts,{0:Math.round(a*10000),5:Math.round((b-a)*10000),15:Math.round((c-b)*10000),50:Math.round((1-c)*10000)});
    }
  }
  for(const roll of [-1,1,NaN,Infinity])assert.equal(api.cryptoDropValue(1,roll),0);
});

test('ground and flying destruction roll once, layers and duplicate damage never reroll', () => {
  const {api}=boot();api.start(1);api.cryptoRoll(.999);
  for(const kind of ['ground','flying']) {
    const enemy=api.createWorkload('render-task',2,700,220,1,1,'1080p');enemy.kind=kind;
    api.damageWorkload(enemy,1);assert.equal(enemy.cryptoRolled,undefined);
    const before=api.crypto().tokens.length;api.damageWorkload(enemy,100000);
    assert.equal(api.crypto().tokens.length,before+1);assert.equal(enemy.cryptoRolled,true);
    api.damageWorkload(enemy,100000);api.rewardCryptoDestruction(enemy,'combat');assert.equal(api.crypto().tokens.length,before+1);
  }
  const missed=api.createWorkload('render-task',2,700,220);api.cryptoRoll(0);api.damageWorkload(missed,10000);
  api.cryptoRoll(.999);api.rewardCryptoDestruction(missed,'combat');assert.equal(api.crypto().tokens.length,2);
});

test('breaches, boss summons, hazards, emergency clears and cleanup never produce tokens', () => {
  const {api}=boot();api.start(1);api.cryptoRoll(.999);
  const breach=api.createWorkload('render-task',2,0,220);api.battlefield([breach]);api.update();assert.equal(api.crypto().tokens.length,0);
  const summon=api.createBossWorkload(2,700,220,'flying',1,1);api.damageWorkload(summon,99999);
  const emergency=api.createWorkload('render-task',2,700,220);api.damageWorkload(emergency,99999,'emergency');
  api.rewardCryptoDestruction({hp:0,x:700,y:220,type:'orb'},'combat');assert.equal(api.crypto().tokens.length,0);
  api.spawnCryptoToken(5,400,200);api.returnToCampaign();assert.equal(api.crypto().tokens.length,0);
  api.start(1);api.triggerVictory();assert.equal(api.crypto().tokens.length,0);assert.equal(api.getHardwareProgress().cryptocurrency,0);
});

test('both bosses create one guaranteed reward; shared hitboxes and forced completion cannot duplicate it', () => {
  for(const [level,value] of [[5,50],[10,100]]) {
    const {api,el}=unlocked();api.start(level);api.spawnBoss(level);
    const boss=api.get().enemies.find(e=>e.isBoss);boss.entering=false;
    const hitbox=api.get().enemies.find(e=>e.bossPart)||boss;
    api.damageWorkload(hitbox,999999);api.damageWorkload(boss,999999);
    assert.deepEqual(Array.from(api.crypto().tokens,t=>t.value),[value]);
    assert.equal(api.getHardwareProgress().cryptocurrency,0);
    api.start(level);api.spawnBoss(level);api.pauseGame();el('campaign-test-complete').click();
    assert.equal(api.crypto().tokens.length,0);assert.equal(api.getHardwareProgress().cryptocurrency,0);
  }
});

test('each token denomination collects transactionally once and preserves all other hardware fields', () => {
  const {api,store}=boot(hardwareSave({cryptocurrency:10,ownedGpuIds:['buffer_m1'],equippedGpuId:null,starterSelectionCompleted:true},1));
  api.start(1);const initial=api.getHardwareProgress();let total=10;
  for(const value of [5,15,50,100]) {
    const token=api.spawnCryptoToken(value,500,200);assert.equal(api.collectCryptoToken(token),true);assert.equal(api.collectCryptoToken(token),false);total+=value;
    assert.equal(JSON.stringify(api.getHardwareProgress()),JSON.stringify({...initial,cryptocurrency:total}));
  }
  assert.equal(api.crypto().collected,170);assert.equal(boot(store).api.getHardwareProgress().cryptocurrency,180);
  api.triggerGameOver();assert.equal(api.getHardwareProgress().cryptocurrency,180);
  api.start(1);assert.equal(api.crypto().collected,0);assert.equal(api.crypto().tokens.length,0);assert.equal(api.getHardwareProgress().cryptocurrency,180);
});

test('failed saves and safe-integer overflow preserve the wallet and collectible for retry', () => {
  const {api,store,el}=boot();api.start(1);const token=api.spawnCryptoToken(15,500,200);const original=store.set.bind(store);
  store.set=()=>{throw Error('quota');};assert.equal(api.collectCryptoToken(token),false);assert.equal(api.crypto().tokens.length,1);
  assert.equal(api.getHardwareProgress().cryptocurrency,0);assert.match(el('crypto-feedback').textContent,/retry/);
  store.set=original;assert.equal(api.collectCryptoToken(token),true);assert.equal(api.getHardwareProgress().cryptocurrency,15);
  api.saveHardwareProgress({...api.getHardwareProgress(),cryptocurrency:Number.MAX_SAFE_INTEGER});
  const overflow=api.spawnCryptoToken(5,500,200);assert.equal(api.collectCryptoToken(overflow),false);
  assert.equal(api.getHardwareProgress().cryptocurrency,Number.MAX_SAFE_INTEGER);assert.equal(api.crypto().tokens.length,1);
});

test('tokens expire after 600 active ticks, warn at 420, and freeze during pause and guide', () => {
  const {api}=boot();api.start(1);const token=api.spawnCryptoToken(5,-20,1000);
  assert.ok(token.x>=42&&token.y<=398);
  ticks(api,419);assert.equal(api.cryptoWarning(token),false);api.update();assert.equal(api.cryptoWarning(token),true);
  api.pauseGame();ticks(api,600);assert.equal(token.age,420);
  api.openGuide('paused');ticks(api,600);assert.equal(token.age,420);api.closeGuide();api.resumeGame();
  ticks(api,179);assert.equal(api.crypto().tokens.includes(token),true);api.update();assert.equal(api.crypto().tokens.length,0);
});

test('canvas currency hit-testing takes priority, handles scaling and overlaps, and does not dispatch', () => {
  const {api,el}=boot();api.start(1);api.selectLane(0);
  const board=el('board');board.rect={left:10,top:20,width:480,height:220};
  const first=api.spawnCryptoToken(5,500,220),last=api.spawnCryptoToken(15,500,220);
  const before=api.get();const click=()=>board.events.click({clientX:260,clientY:130,preventDefault(){}});
  click();assert.equal(api.crypto().tokens[0],first);assert.equal(api.crypto().tokens.includes(last),false);
  assert.equal(api.get().activeLane,before.activeLane);assert.equal(api.get().fighters.length,before.fighters.length);assert.equal(api.get().flops,before.flops);
  assert.equal(api.get().autoDispatchEnabled,true);click();assert.equal(api.crypto().tokens.length,0);assert.equal(api.getHardwareProgress().cryptocurrency,20);
});

test('final combat drops grant a maximum 180-tick window, freeze combat, and finish early on collection', () => {
  for(const collect of [false,true]) {
    const {api,el}=boot();api.start(1);api.cryptoRoll(.999);
    const enemy=api.createWorkload('render-task',2,700,220);api.battlefield([enemy]);api.endWaves();api.damageWorkload(enemy,99999);api.update();
    assert.equal(api.get().state,'collection');const frame=api.get().frame;const tokens=api.crypto().tokens;
    assert.equal(api.dispatchSquad(true),false);api.pauseGame();ticks(api,200);api.resumeGame();assert.equal(api.get().state,'collection');
    if(collect)assert.equal(api.collectCryptoToken(tokens[0]),true);
    else {ticks(api,179);assert.equal(api.get().state,'collection');api.update();}
    assert.equal(api.get().frame,frame);assert.equal(api.get().state,'reward');
    api.continueUnitReward();api.continueUnitReward();assert.equal(api.get().state,'victory');
    assert.match(el('modal-summary').innerHTML,new RegExp('Crypto collected: <b class="crypto-amount-value">\\+◈ '+(collect?50:0)));
    assert.equal(api.getHardwareProgress().cryptocurrency,collect?50:0);assert.equal(api.crypto().tokens.length,0);
  }
});

test('defeat retains collected earnings, replays can earn again, full reset clears the wallet', () => {
  const {api,el}=unlocked();api.dev(false);api.start(1);api.collectCryptoToken(api.spawnCryptoToken(5,500,200));api.triggerGameOver();
  assert.match(el('modal-summary').innerHTML,/Crypto collected: <b class="crypto-amount-value">\+◈ 5/);assert.match(el('modal-summary').innerHTML,/Balance: <b class="crypto-amount-value">◈ 5/);
  api.start(1);api.collectCryptoToken(api.spawnCryptoToken(15,500,200));api.showMenu();assert.equal(api.getHardwareProgress().cryptocurrency,20);
  api.dev(true);api.requestDevReset('campaign');api.confirmDevReset();assert.equal(api.getHardwareProgress().cryptocurrency,0);
});

test('developer infinity is display-only, affordability is centralized, collection still saves real currency', () => {
  const {api,el,window,store}=boot(hardwareSave({cryptocurrency:5},1));api.dev(false);api.showCampaign();api.openHardwareLab();
  assert.equal(el('hardware-balance').textContent,'5');assert.equal(api.canAffordCrypto(10),false);assert.equal(api.cryptoPurchaseDebit(10),null);
  const key=()=>window.keydown({key:'Escape',target:{},preventDefault(){}});key();api.dev(true);key();
  assert.equal(el('hardware-balance').textContent,'∞');assert.equal(api.canAffordCrypto(100000),true);assert.equal(api.cryptoPurchaseDebit(100000),0);
  assert.equal(api.isGpuGenerationAvailable(2),false);api.start(1);api.collectCryptoToken(api.spawnCryptoToken(50,500,220));
  assert.equal(api.getHardwareProgress().cryptocurrency,55);assert.equal(el('crypto-balance').textContent,'◈ ∞');
  api.showMenu();api.dev(false);api.openHardwareLab();assert.equal(el('hardware-balance').textContent,'55');
  assert.equal(api.cryptoPurchaseDebit(50),50);assert.equal(boot(store).api.getHardwareProgress().cryptocurrency,55);
});
test('Cryptojacker botnet and rig-drop workloads are explicitly excluded from the economy', () => {
  for(const ability of [0,4]) {
    const {api,boss}=enteredCryptojacker();boss.abilityCount=ability;boss.abilityTimer=259;api.update();
    if(ability===4)ticks(api,60);
    const summons=api.get().enemies.filter(e=>e.workloadId);
    assert.ok(summons.length>0);api.cryptoRoll(.999);
    for(const enemy of summons){assert.equal(enemy.cryptoExcluded,true);api.damageWorkload(enemy,999999);}
    assert.equal(api.crypto().tokens.length,0);
  }
});

test('double-click follow-up cannot select a lane underneath a collected token', () => {
  const {api,el}=unlocked();api.start(8);api.selectLane(0);
  const board=el('board');board.rect={left:0,top:0,width:960,height:440};
  api.spawnCryptoToken(5,500,220);
  for(const detail of [1,2])board.events.click({clientX:500,clientY:220,detail,preventDefault(){}});
  assert.equal(api.get().activeLane,0);assert.equal(api.getHardwareProgress().cryptocurrency,5);
});

test('crypto square follows visible outline and spawn scale, with inclusive edges at every viewport scale', () => {
  const {api,el}=boot();api.start(1);
  for(const [width,height] of [[960,440],[1440,600],[346,158]]) {
    el('board').rect={left:17,top:103,width,height};
    const token=api.spawnCryptoToken(5,500,220);
    for(const age of [0,6,12,500]) {
      token.age=age;const g=api.cryptoTokenGeometry(token);
      assert.ok(Math.abs(g.halfHitbox*2-49*Math.min(1,.7+age/40)*1.1)<1e-10);
      for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]) {
        assert.equal(api.cryptoTokenAt(g.x+dx*g.halfHitbox,g.y+dy*g.halfHitbox),token);
      }
      assert.equal(api.cryptoTokenAt(g.x+g.halfHitbox+.01,g.y),null);
      assert.equal(api.cryptoTokenAt(g.x,g.y-g.halfHitbox-.01),null);
    }
    api.collectCryptoToken(token);
  }
});

test('outside crypto hitbox selects the lane; inside and cursor tracking preserve collection priority', () => {
  const {api,el}=unlocked();api.start(8);api.selectLane(0);
  const board=el('board');board.rect={left:0,top:0,width:960,height:440};
  const token=api.spawnCryptoToken(5,500,220);token.age=12;const g=api.cryptoTokenGeometry(token);
  board.events.mousemove({clientX:g.x,clientY:g.y});assert.equal(board.style.cursor,'pointer');
  board.events.mousemove({clientX:g.x+g.halfHitbox+.01,clientY:g.y});assert.equal(board.style.cursor,'');
  board.events.click({clientX:g.x+g.halfHitbox+.01,clientY:g.y});assert.equal(api.get().activeLane,2);assert.equal(api.getHardwareProgress().cryptocurrency,0);
  api.selectLane(0);board.events.click({clientX:g.x,clientY:g.y});assert.equal(api.get().activeLane,0);assert.equal(api.getHardwareProgress().cryptocurrency,5);
  board.events.mouseleave();assert.equal(board.style.cursor,'');
});

test('collection cosmetics are independent of immediate persistence, failure, rapid input and navigation cleanup', () => {
  const {api,el,store,advance}=boot();api.start(1);el('board').rect={left:10,top:100,width:960,height:440};el('crypto-balance').rect={left:900,top:10,width:70,height:20};
  const original=store.set.bind(store);const failed=api.spawnCryptoToken(5,400,220);store.set=()=>{throw Error('quota');};
  assert.equal(api.collectCryptoToken(failed),false);assert.equal(el('crypto-effects').children.length,0);
  store.set=original;assert.equal(api.collectCryptoToken(failed),true);api.collectCryptoToken(api.spawnCryptoToken(15,500,220));
  assert.equal(api.getHardwareProgress().cryptocurrency,20);assert.equal(boot(store).api.getHardwareProgress().cryptocurrency,20);
  assert.equal(el('crypto-effects').children.length,2);assert.equal(el('crypto-feedback').textContent,'');
  assert.equal(api.collectCryptoToken(failed),false);advance(500,false);assert.equal(el('crypto-balance').classList.contains('crypto-wallet-pulse'),true);
  api.showMenu();assert.equal(el('crypto-effects').children.length,0);advance(1000,false);assert.equal(el('crypto-balance').classList.contains('crypto-wallet-pulse'),false);
  api.start(1);api.collectCryptoToken(api.spawnCryptoToken(5,500,220));api.start(1);assert.equal(el('crypto-effects').children.length,0);
  advance(1000,false);assert.equal(el('crypto-balance').classList.contains('crypto-wallet-pulse'),false);assert.equal(api.getHardwareProgress().cryptocurrency,25);
});

test('campaign wallet is synchronized before Level 1, across sectors and through Escape developer toggles', () => {
  const {api,el,window}=boot();const key=()=>window.keydown({key:'Escape',target:{},preventDefault(){}});
  api.dev(false);api.showCampaign();assert.equal(el('campaign-balance').textContent,'◈ 0');
  api.start(1);api.collectCryptoToken(api.spawnCryptoToken(15,500,220));api.returnToCampaign();assert.equal(el('campaign-balance').textContent,'◈ 15');
  el('campaign-next').click();assert.equal(el('campaign-balance').textContent,'◈ 15');
  key();api.dev(true);key();assert.equal(api.navigation().campaignSector,2);assert.equal(el('campaign-balance').textContent,'◈ ∞');
  key();api.dev(false);key();assert.equal(el('campaign-balance').textContent,'◈ 15');assert.equal(api.getHardwareProgress().cryptocurrency,15);
});

test('both results use gold concise crypto wording and developer infinity without changing real earnings', () => {
  for(const win of [false,true])for(const dev of [false,true]) {
    const {api,el}=unlocked();api.dev(dev);api.start(1);api.collectCryptoToken(api.spawnCryptoToken(15,500,220));
    if(win)api.triggerVictory();else api.triggerGameOver();
    const result=el('modal-summary').innerHTML;
    assert.ok(result.includes('Crypto collected: <b class="crypto-amount-value">+◈ 15</b>'));
    assert.ok(result.includes(`Balance: <b class="crypto-amount-value">◈ ${dev?'∞':15}</b>`));
    assert.equal(result.includes('Permanent balance'),false);assert.equal(api.getHardwareProgress().cryptocurrency,15);
  }
});

test('GPU purchases deduct exact catalog prices, persist atomically, preserve equipment and allow later generations directly', () => {
  for(const [id,price] of [['vector_g1',30],['vector_g2',250],['vector_g3',650]])for(const extra of [0,17]) {
    const {api,store}=boot(hardwareSave({cryptocurrency:price+extra,ownedGpuIds:['buffer_m1'],equippedGpuId:'buffer_m1',starterSelectionCompleted:true},7));api.dev(false);api.openHardwareLab();
    const before=plain(api.getHardwareProgress());let writes=0;const original=store.set.bind(store);store.set=(key,value)=>{if(key===HARDWARE_SAVE)writes++;return original(key,value);};
    assert.equal(api.purchaseGpu(id),true);assert.equal(writes,1);const after=plain(api.getHardwareProgress());
    assert.equal(after.cryptocurrency,extra);assert.ok(after.ownedGpuIds.includes(id));assert.equal(after.equippedGpuId,'buffer_m1');assert.equal(after.starterSelectionCompleted,true);
    assert.deepEqual({...after,ownedGpuIds:before.ownedGpuIds,cryptocurrency:before.cryptocurrency},before);
    assert.deepEqual(plain(boot(store).api.getHardwareProgress()),after);
    for(let i=0;i<10;i++)assert.equal(api.purchaseGpu(id),false);assert.equal(writes,1);
    assert.equal(api.setEquippedGpu(id),true);assert.equal(api.getEquippedGpu().id,id);
  }
});

test('purchase validation rejects unknown, unclaimed, locked, unaffordable, owned and combat transactions', () => {
  const {api,store}=boot(hardwareSave({cryptocurrency:29,ownedGpuIds:['buffer_m1'],equippedGpuId:null,starterSelectionCompleted:true},1));api.dev(false);api.openHardwareLab();const saved=[...store];
  for(const id of ['invalid','vector_g1','buffer_m1','vector_g2','vector_g3',null])assert.equal(api.purchaseGpu(id),false);
  assert.deepEqual([...store],saved);api.dev(true);assert.equal(api.purchaseGpu('vector_g2'),false);
  api.start(1);assert.equal(api.purchaseGpu('vector_g1'),false);api.pauseGame();assert.equal(api.purchaseGpu('vector_g1'),false);
  const pending=boot(hardwareSave({cryptocurrency:1000},7));pending.api.openHardwareLab();assert.equal(pending.api.purchaseGpu('vector_g1'),false);
  assert.equal(pending.api.claimStarterGpu('vector_g1'),true);assert.equal(pending.api.claimStarterGpu('buffer_m1'),false);assert.equal(pending.api.purchaseGpu('buffer_m1'),true);
});

test('purchase save failures retain wallet ownership equipment and confirmation for retry; protected saves remain untouched', () => {
  const {api,store,el}=boot(hardwareSave({cryptocurrency:50,ownedGpuIds:['buffer_m1'],equippedGpuId:'buffer_m1'},1));api.dev(false);api.openHardwareLab();api.openGpuPurchase('vector_g1');
  const before=plain(api.getHardwareProgress()),raw=store.get(HARDWARE_SAVE),original=store.set.bind(store);store.set=()=>{throw Error('quota');};
  assert.equal(api.confirmGpuPurchase(),false);assert.deepEqual(plain(api.getHardwareProgress()),before);assert.equal(store.get(HARDWARE_SAVE),raw);
  assert.match(el('purchase-error').textContent,/unchanged.*retry/);assert.equal(el('hardware-purchase').hidden,false);
  store.set=original;assert.equal(api.confirmGpuPurchase(),true);assert.equal(api.getHardwareProgress().cryptocurrency,20);assert.equal(api.confirmGpuPurchase(),false);
  const protectedStore=hardwareSave({},7);protectedStore.set(HARDWARE_SAVE,'{"version":99}');const protectedBoot=boot(protectedStore);protectedBoot.api.openHardwareLab();
  assert.equal(protectedBoot.api.purchaseGpu('vector_g1'),false);assert.equal(protectedStore.get(HARDWARE_SAVE),'{"version":99}');
});

test('confirmation revalidates balance, ownership, developer state and starter eligibility', () => {
  const {api,el}=boot(hardwareSave({cryptocurrency:30,ownedGpuIds:['buffer_m1']},1));api.dev(false);api.openHardwareLab();api.openGpuPurchase('vector_g1');
  api.saveHardwareProgress({...api.getHardwareProgress(),cryptocurrency:0});assert.equal(api.confirmGpuPurchase(),false);assert.match(el('purchase-error').textContent,/Insufficient/);
  api.closeGpuPurchase();api.dev(true);api.openGpuPurchase('vector_g1');api.dev(false);assert.equal(api.confirmGpuPurchase(),false);api.dev(true);
  assert.equal(api.purchaseGpu('vector_g1'),true);assert.equal(api.confirmGpuPurchase(),false);assert.match(el('purchase-error').textContent,/already owned/);
  api.closeGpuPurchase();api.openGpuPurchase('fusion_e1');api.saveHardwareProgress(api.createDefaultHardwareProgress());assert.equal(api.confirmGpuPurchase(),false);assert.match(el('purchase-error').textContent,/starter/);
});

test('Developer purchases with zero and finite wallets never deduct, respect gates, and reset with campaign progress', () => {
  for(const balance of [0,83]) {
    const {api,el,store}=boot(hardwareSave({cryptocurrency:balance,ownedGpuIds:['buffer_m1'],equippedGpuId:null},7));api.dev(true);api.openHardwareLab();
    for(const id of ['vector_g1','fusion_e2','vector_g3']){assert.equal(api.openGpuPurchase(id),true);assert.equal(el('purchase-current').textContent,'◈ ∞');assert.equal(el('purchase-remaining').textContent,'◈ ∞');assert.equal(api.confirmGpuPurchase(),true);}
    assert.equal(api.getHardwareProgress().cryptocurrency,balance);assert.equal(api.getEquippedGpu(),null);assert.equal(api.getHardwareProgress().ownedGpuIds.length,4);
    assert.equal(boot(store).api.getHardwareProgress().ownedGpuIds.length,4);api.dev(false);api.closeHardwareLab();api.openHardwareLab();assert.equal(el('hardware-balance').textContent,String(balance));
    api.closeHardwareLab();api.dev(true);api.requestDevReset('campaign');api.confirmDevReset();assert.equal(api.getHardwareProgress().cryptocurrency,0);assert.equal(api.getHardwareProgress().ownedGpuIds.length,0);
  }
});

test('purchase modal preserves inspection scroll, traps focus, cancels via Escape/backdrop, and keeps bought GPU unequipped', () => {
  const {api,el,window,document}=boot(hardwareSave({cryptocurrency:90,ownedGpuIds:['buffer_m1'],equippedGpuId:'buffer_m1'},1));api.dev(false);api.openHardwareLab();el('hardware-lab').scrollTop=321;api.inspectGpu('vector_g1');el('inspection-shell').scrollTop=80;
  for(const cancel of ['escape','backdrop']) {
    el('inspection-action').click();assert.equal(el('hardware-purchase').hidden,false);assert.equal(document.activeElement,el('purchase-cancel'));assert.equal(el('hardware-inspection').inert,true);
    window.keydown({key:'Tab',preventDefault(){}});assert.equal(document.activeElement,el('purchase-confirm'));
    if(cancel==='escape')window.keydown({key:'Escape',preventDefault(){}});else el('hardware-purchase').events.click({target:el('hardware-purchase')});
    assert.equal(api.get().state,'hardware');assert.equal(el('hardware-inspection').hidden,false);assert.equal(document.activeElement,el('inspection-action'));assert.equal(el('hardware-lab').scrollTop,321);assert.equal(el('inspection-shell').scrollTop,80);
  }
  el('inspection-action').click();el('purchase-confirm').click();el('purchase-confirm').click();assert.equal(api.getHardwareProgress().cryptocurrency,60);assert.equal(api.getEquippedGpu().id,'buffer_m1');
  assert.equal(el('inspection-action').textContent,'EQUIP');assert.match(el('hardware-purchase-status').textContent,/HARDWARE ACQUIRED/);assert.equal(el('hardware-count').textContent,'2 / 9 OWNED');
  el('inspection-action').click();assert.equal(api.getEquippedGpu().id,'vector_g1');
});

test('Integrated Graphics requires confirmation even with unlimited funds', () => {
  const {api,el,store}=boot(hardwareSave({cryptocurrency:1000,ownedGpuIds:['buffer_m1']},7));api.openHardwareLab();const saved=[...store];
  el('integrated-status').click();assert.equal(el('hardware-purchase').hidden,false);assert.deepEqual([...store],saved);api.closeGpuPurchase();assert.deepEqual([...store],saved);
});
test('held Enter and double-click continuation cannot confirm accidentally or equip a just-purchased GPU', () => {
  const {api,el,window}=boot(hardwareSave({cryptocurrency:30,ownedGpuIds:['buffer_m1'],equippedGpuId:'buffer_m1'},1));api.dev(false);api.openHardwareLab();api.openGpuPurchase('vector_g1');
  let prevented=false;window.keydown({key:'Enter',repeat:true,preventDefault(){prevented=true;}});assert.equal(prevented,true);
  el('purchase-confirm').events.click({detail:2});assert.equal(api.isGpuOwned('vector_g1'),false);assert.equal(el('hardware-purchase').hidden,false);
  el('purchase-confirm').click();const card=api.labCards().find(c=>c.dataset.gpuId==='vector_g1');card.querySelector('.hardware-action').onclick({detail:2});
  assert.equal(api.getEquippedGpu().id,'buffer_m1');assert.equal(api.getHardwareProgress().cryptocurrency,0);assert.equal(api.isGpuOwned('vector_g1'),true);
});

function integratedRun(level=3,owned=true) {
  const result=boot(hardwareSave({integratedGraphicsOwned:owned,ownedGpuIds:['vector_g1'],equippedGpuId:null,starterSelectionCompleted:true},7));
  result.api.start(level);result.api.waveClock(-100000);result.api.funds(0);
  return result;
}
function igEnemy(api,lane,x,kind='ground') {
  const e=api.createWorkload('render-task',lane,x,lane*88+44,1,1,'4K');e.kind=kind;e.speed=0;return e;
}

test('Integrated Graphics uses atomic 75-price ownership, shared confirmation, retry, and unchanged GPU slots', () => {
  for(const dev of [false,true]) {
    const {api,el,store}=boot(hardwareSave({cryptocurrency:dev?0:75,ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1'},1));api.dev(dev);api.openHardwareLab();
    assert.equal(el('integrated-status').disabled,false);assert.equal(api.openGpuPurchase('integrated-graphics'),true);
    assert.match(el('purchase-description').textContent,/moving.*restored.*fictional/);const saved=store.get(HARDWARE_SAVE),original=store.set.bind(store);
    store.set=()=>{throw Error('quota');};assert.equal(api.confirmGpuPurchase(),false);assert.equal(store.get(HARDWARE_SAVE),saved);assert.equal(api.getHardwareProgress().integratedGraphicsOwned,false);
    store.set=original;assert.equal(api.confirmGpuPurchase(),true);assert.equal(api.getHardwareProgress().cryptocurrency,0);assert.equal(api.getEquippedGpu().id,'vector_g1');
    assert.equal(el('integrated-status').textContent,'INSTALLED');assert.equal(el('integrated-status').disabled,true);assert.equal(el('integrated-system').classList.contains('integrated-owned'),true);
    assert.equal(el('hardware-count').textContent,'1 / 9 OWNED');assert.equal(api.labCards().length,9);assert.equal(api.purchaseGpu('integrated-graphics'),false);
    assert.equal(boot(store).api.getHardwareProgress().integratedGraphicsOwned,true);
    api.closeHardwareLab();api.dev(true);api.requestDevReset('campaign');api.confirmDevReset();assert.equal(api.getHardwareProgress().integratedGraphicsOwned,false);
  }
});

test('Integrated Graphics validates starter, legitimate Level 1 completion and affordability, including Developer Mode', () => {
  for(const [level,starter,balance,dev] of [[0,true,1000,true],[1,false,1000,true],[1,true,74,false]]) {
    const {api,el}=boot(hardwareSave({starterSelectionCompleted:starter,cryptocurrency:balance},level));api.dev(dev);api.openHardwareLab();
    assert.equal(api.purchaseGpu('integrated-graphics'),false);assert.equal(api.getHardwareProgress().integratedGraphicsOwned,false);
    if(level)assert.equal(el('integrated-status').disabled,true);
  }
});

test('Integrated Graphics snapshots one ready processor per active lane and never arms unowned hardware', () => {
  for(const [level,count] of [[1,1],[2,3],[3,5],[10,5]]) {
    const {api}=integratedRun(level);assert.equal(api.ig().safeguards.length,count);
    assert.deepEqual(Array.from(api.ig().safeguards,s=>s.lane),Array.from(api.getActiveLaneIndices()));assert.ok(api.ig().safeguards.every(s=>s.state==='ready'));
    api.saveHardwareProgress({...api.getHardwareProgress(),integratedGraphicsOwned:false});assert.equal(api.ig().safeguards.length,count);api.start(level);assert.equal(api.ig().safeguards.length,0);
  }
  const {api}=integratedRun(1,false);const e=igEnemy(api,2,95);api.battlefield([e]);api.update();assert.equal(api.get().socketHp,92);assert.equal(api.ig().safeguards.length,0);
});

test('simultaneous breaches consume one charge per lane, prevent CPU damage, and leave distant enemies alive', () => {
  const {api}=integratedRun();const a=igEnemy(api,2,95),b=igEnemy(api,2,94,'flying'),far=igEnemy(api,2,800),other=igEnemy(api,3,95);
  api.battlefield([a,b,far,other]);api.waveClock(-100000);api.update();
  assert.equal(api.get().socketHp,100);assert.equal(a.hp,0);assert.equal(b.hp,0);assert.equal(other.hp,0);assert.equal(far.hp,far.maxHp);
  assert.equal(api.ig().safeguards.filter(s=>s.state==='sweeping').length,2);const s=api.ig().safeguards.find(s=>s.lane===2);assert.equal(s.x,109);
  ticks(api,30);assert.ok(s.x>109&&s.x<800);assert.equal(far.hp,far.maxHp);
});

test('physical sweep destroys ground, air and summons individually without rewards, friendly damage or adjacent-lane effects', () => {
  const {api}=integratedRun();api.funds(1000);api.selectLane(2);api.dispatchSquad(true);const f=api.get().fighters[0];f.x=420;f.speed=0;f.dmg=0;
  const trigger=igEnemy(api,2,95),ground=igEnemy(api,2,250),air=igEnemy(api,2,380,'flying'),adjacent=igEnemy(api,1,250),summon=api.createBossWorkload(2,500,220,'ground',0,1);
  api.battlefield([trigger,ground,air,adjacent,summon],[f]);api.waveClock(-100000);api.cryptoRoll(.999);api.funds(0);
  const token=api.spawnCryptoToken(15,600,220);api.update();ticks(api,20);assert.equal(ground.hp,ground.maxHp);assert.equal(air.hp,air.maxHp);
  ticks(api,65);assert.equal(ground.hp,0);assert.equal(air.hp,0);assert.equal(summon.hp,0);assert.equal(adjacent.hp,adjacent.maxHp);assert.equal(f.hp,85);
  assert.equal(api.get().flops,0);assert.equal(api.crypto().tokens.length,1);assert.equal(api.crypto().tokens[0],token);
  assert.equal(api.get().floaters.some(f=>/FLOPS|PROCESSED/.test(f.text)),false);assert.equal(api.collectCryptoToken(token),true);assert.equal(api.getHardwareProgress().cryptocurrency,15);
});

test('swept collision catches a fast workload crossing a processor between updates', () => {
  const {api}=integratedRun();const trigger=igEnemy(api,2,95);api.battlefield([trigger]);api.waveClock(-100000);api.update();ticks(api,20);
  const fast=igEnemy(api,2,700);fast.speed=1000;api.get().enemies.push(fast);api.update();assert.equal(fast.hp,0);assert.equal(api.get().socketHp,100);assert.equal(api.get().flops,0);
});

test('scheduled and summoned spawns retain lanes and properties, release with spacing, and block premature victory', () => {
  const {api}=integratedRun(1);const trigger=igEnemy(api,2,95);api.battlefield([trigger]);api.waveClock(-100000);api.update();
  api.spawnEnemyWave();const scheduled=[...api.ig().deferred];assert.ok(scheduled.length>=4);assert.ok(scheduled.every(e=>e.lane===2));
  const original=scheduled.map(e=>({e,x:e.x,hp:e.hp,kind:e.kind,speed:e.speed,resolution:e.startingResolution}));
  const summon=api.createBossWorkload(2,500,220,'flying',1,16);api.addWorkload(summon);assert.ok(api.ig().deferred.includes(summon));
  api.endWaves();ticks(api,179);assert.equal(api.get().state,'play');assert.equal(api.ig().safeguards[0].state,'sweeping');assert.equal(api.get().enemies.length,0);
  api.update();assert.equal(api.ig().safeguards[0].state,'spent');assert.equal(api.get().enemies.length,1);assert.equal(api.ig().deferred.length,scheduled.length);
  for(const item of original){assert.equal(item.e.hp,item.hp);assert.equal(item.e.kind,item.kind);assert.equal(item.e.speed,item.speed);assert.equal(item.e.startingResolution,item.resolution);}
  const remaining=api.ig().deferred.length;api.update();assert.equal(api.ig().deferred.length,remaining);
  ticks(api,500);assert.equal(api.ig().deferred.length,0);assert.equal(api.get().state,'play');
});

test('sweeping only defers its own lane and leaves ordinary spawning unchanged in other lanes', () => {
  const {api}=integratedRun();const e=igEnemy(api,2,95);api.battlefield([e]);api.waveClock(-100000);api.update();
  const same=igEnemy(api,2,990),other=igEnemy(api,1,990);api.addWorkload(same);api.addWorkload(other);
  assert.ok(api.ig().deferred.includes(same));assert.ok(api.get().enemies.includes(other));assert.equal(other.lane,1);
  ticks(api,180);assert.equal(api.ig().safeguards.find(s=>s.lane===2).state,'spent');const breach=igEnemy(api,2,95);api.get().enemies.push(breach);api.update();assert.equal(api.get().socketHp,92);
});

test('safeguards freeze on pause and guide, restore on restart, and clear mission-local effects and queues on exit', () => {
  const {api,el}=integratedRun();api.battlefield([igEnemy(api,2,95)]);api.waveClock(-100000);api.update();api.addWorkload(igEnemy(api,2,990));ticks(api,10);
  const x=api.ig().safeguards.find(s=>s.lane===2).x;api.pauseGame();ticks(api,100);assert.equal(api.ig().safeguards.find(s=>s.lane===2).x,x);
  api.openGuide('paused');ticks(api,100);api.closeGuide();api.resumeGame();api.update();assert.ok(api.ig().safeguards.find(s=>s.lane===2).x>x);
  api.pauseGame();el('pause-restart').click();assert.ok(api.ig().safeguards.every(s=>s.state==='ready'));assert.equal(api.ig().deferred.length,0);
  for(const exit of [()=>api.returnToCampaign(),()=>api.showMenu(),()=>api.triggerGameOver(),()=>api.triggerVictory()]) {
    api.start(3);api.battlefield([igEnemy(api,2,95)]);api.update();api.addWorkload(igEnemy(api,2,990));exit();
    assert.equal(api.ig().safeguards.length,0);assert.equal(api.ig().deferred.length,0);assert.equal(api.get().floaters.some(f=>f.integratedEffect),false);assert.equal(api.getHardwareProgress().integratedGraphicsOwned,true);
  }
});

test('boss contact deals fixed five percent once per activation, deduplicates shared hitboxes, and respects entry immunity', () => {
  const {api}=integratedRun(10);api.spawnBoss(10);const boss=api.get().enemies.find(e=>e.colossus),part=api.get().enemies.find(e=>e.bossPart);
  const s=api.ig().safeguards[0];api.safeguardContact(s,part);assert.equal(boss.hp,15000);
  boss.entering=false;boss.exposedUntil=100000;api.safeguardContact(s,boss);assert.equal(boss.hp,15000);
  const second=api.ig().safeguards[1];api.safeguardContact(second,part);assert.equal(boss.hp,14250);api.safeguardContact(second,boss);assert.equal(boss.hp,14250);
  const third=api.ig().safeguards[2];api.safeguardContact(third,boss);assert.equal(boss.hp,13500);
});

test('physical boss contact and lethal safeguard damage preserve normal boss rewards once; boss breaches stay lethal', () => {
  const {api}=integratedRun(5);api.spawnBoss(5);const boss=api.get().enemies.find(e=>e.isBoss);boss.x=350;boss.speed=0;boss.lane=2;boss.targetLane=2;boss.spawnLane=2;boss.y=220;boss.abilityTimer=-100000;
  api.get().enemies.push(igEnemy(api,2,95));api.waveClock(-100000);api.update();ticks(api,50);assert.equal(boss.hp,1425);ticks(api,10);assert.equal(boss.hp,1425);
  const other=api.ig().safeguards.find(s=>s.lane===1);boss.hp=75;api.safeguardContact(other,boss);api.safeguardContact(other,boss);api.update();
  assert.equal(boss.hp,0);assert.deepEqual(Array.from(api.crypto().tokens,t=>t.value),[50]);assert.equal(api.get().flops,250);
  api.start(5);api.spawnBoss(5);const breach=api.get().enemies.find(e=>e.isBoss);breach.x=95;api.update();assert.equal(api.get().state,'over');assert.equal(api.get().socketHp,0);
});

test('Integrated Graphics 75-price boundaries, confirmation balances and save rollback', () => {
  for(const balance of [74,75,76,100,150]) {
    const {api,el,store}=boot(hardwareSave({cryptocurrency:balance,ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1'},1));api.dev(false);api.openHardwareLab();
    assert.equal(el('integrated-status').textContent,'◈ 75');assert.equal(el('integrated-status').disabled,balance<75);
    if(balance<75){assert.equal(api.purchaseGpu('integrated-graphics'),false);assert.equal(api.getHardwareProgress().cryptocurrency,74);continue;}
    api.openGpuPurchase('integrated-graphics');
    assert.equal(el('purchase-current').textContent,'◈ '+balance);assert.equal(el('purchase-price').textContent,'◈ 75');assert.equal(el('purchase-remaining').textContent,'◈ '+(balance-75));
    const before=api.getHardwareProgress(),save=store.get(HARDWARE_SAVE),set=store.set.bind(store);store.set=()=>{throw Error('quota');};
    assert.equal(api.confirmGpuPurchase(),false);assert.deepEqual(api.getHardwareProgress(),before);assert.equal(store.get(HARDWARE_SAVE),save);
    store.set=set;assert.equal(api.confirmGpuPurchase(),true);assert.equal(api.getHardwareProgress().cryptocurrency,balance-75);assert.equal(api.purchaseGpu('integrated-graphics'),false);
    assert.equal(boot(store).api.getHardwareProgress().cryptocurrency,balance-75);
  }
});

test('existing Integrated Graphics owners receive no refund or save migration; other GPU prices stay fixed', () => {
  const store=hardwareSave({cryptocurrency:23,integratedGraphicsOwned:true,ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1'},1);
  const saved=store.get(HARDWARE_SAVE);const {api,el}=boot(store);api.openHardwareLab();
  assert.equal(api.getHardwareProgress().integratedGraphicsOwned,true);assert.equal(api.getHardwareProgress().cryptocurrency,23);assert.equal(el('integrated-status').textContent,'INSTALLED');assert.equal(api.purchaseGpu('integrated-graphics'),false);assert.equal(store.get(HARDWARE_SAVE),saved);
  assert.deepEqual(Array.from(api.getGpuCatalog(),g=>g.price),[30,30,30,250,250,250,650,650,650]);
});


for(const [level,tier,hp,damage] of [[1,1,1,1],[3,1,1,1],[4,2,1.2,1.1],[7,2,1.2,1.1],[8,3,1.4,1.2],[10,3,1.4,1.2]]) test(`fixed section scaling applies once to Level ${level} opening, ground, flying and mixed workloads`, () => {
  const {api}=boot();api.start(level);const difficulty=api.campaignWorkloadDifficulty();
  assert.deepEqual({...difficulty},{tier,hpMultiplier:hp,damageMultiplier:damage});
  const complexity=api.configs[level].renderTasks.complexity*hp;
  for(const e of api.get().enemies){assert.equal(e.complexity,complexity);assert.equal(e.dmg,12*damage);}
  for(const roll of [.1,.5,.9]) {
    api.battlefield([]);api.setWave(4);api.cryptoRoll(roll);api.spawnEnemyWave();const es=api.get().enemies;assert.ok(es.length);
    for(const e of es){assert.equal(e.complexity,complexity);assert.equal(e.maxHp,e.resolutionLayers.at(-1).hp*complexity);assert.equal(e.hp,e.maxHp);
      const base=e.kind==='ground'?12:(roll<.72?12:13)*(1+3*.18);assert.equal(e.dmg,base*damage);
      assert.equal(e.speed,(e.kind==='ground'?.85:roll<.72?1.05:.9)*(1+3*.08));
    }
  }
});

test('scaled layer thresholds retain ordering, transitions and exactly five FLOPS per layer', () => {
  for(const level of [1,4,8,10]) {
    const {api}=boot();api.start(level);api.funds(0);const e=api.createWorkload('render-task',2,400,220,api.configs[level].renderTasks.complexity,1,'8K');
    const layers=Array.from(e.resolutionLayers);assert.deepEqual(layers.map(l=>l.hp),[18,54,108,180,300,480]);
    for(let i=layers.length-2;i>=0;i--){const target=layers[i].hp*e.complexity;api.damageWorkload(e,e.hp-target);assert.equal(api.getWorkloadLayer(e).id,layers[i].id);assert.equal(api.get().flops,(5-i)*5);}
    api.damageWorkload(e,e.hp);assert.equal(api.get().flops,30);assert.equal(e.hp,0);api.damageWorkload(e,10000);assert.equal(api.get().flops,30);
  }
});

test('scaled regular contact preserves first strike, interval and eight-point CPU breach', () => {
  for(const level of [1,4,8]) {
    const {api}=boot();api.start(level);api.dispatchSquad(true);const f=api.get().fighters[0];f.hp=1000;
    const e=api.createWorkload('render-task',f.lane,f.x+26,f.y,api.configs[level].renderTasks.complexity,0,'720p');
    for(let i=0;i<5;i++)api.updateWorkloadContact(e,new Map());assert.equal(f.hp,1000);api.updateWorkloadContact(e,new Map());assert.equal(f.hp,1000-e.dmg);
    for(let i=0;i<29;i++)api.updateWorkloadContact(e,new Map());assert.equal(f.hp,1000-e.dmg);api.updateWorkloadContact(e,new Map());assert.ok(Math.abs(f.hp-(1000-2*e.dmg))<1e-9);
    e.x=95;api.battlefield([e]);api.waveClock(-10000);api.update();assert.equal(api.get().socketHp,92);
  }
});

test('regular boss summons scale once and remain crypto-excluded through safeguard deferral', () => {
  for(const level of [5,10]) {
    const {api}=integratedRun(level);const lane=api.getActiveLaneIndices()[0];const e=api.createBossWorkload(lane,900,lane*88+44,'flying',0,16);
    const hp=level===5?1.2:1.4,damage=level===5?1.1:1.2;
    assert.equal(e.maxHp,108*(api.configs[level].renderTasks.complexity*hp));assert.equal(e.dmg,16*damage);assert.equal(e.cryptoExcluded,true);
    api.activateSafeguard(api.createWorkload('render-task',lane,95,lane*88+44));api.addWorkload(e);const original={hp:e.hp,maxHp:e.maxHp,complexity:e.complexity,dmg:e.dmg,speed:e.speed};
    ticks(api,179);assert.equal(api.ig().deferred.includes(e),true);api.update();assert.equal(api.ig().deferred.includes(e),false);assert.ok(api.get().enemies.includes(e));
    assert.deepEqual({hp:e.hp,maxHp:e.maxHp,complexity:e.complexity,dmg:e.dmg,speed:e.speed},original);
    api.safeguardContact(api.ig().safeguards[0],e);assert.equal(e.hp,0);assert.equal(api.crypto().tokens.length,0);assert.equal(api.get().flops,0);
  }
});

test('enemy stats and replay difficulty are independent of all GPU generations, wallet and safeguard ownership', () => {
  for(const level of [1,3,4,5,6,7,8,9,10]) {
    let baseline;
    for(const gpu of [null,'vector_g1','vector_g2','vector_g3'])for(const ig of [false,true]) {
      const {api}=boot(hardwareSave({ownedGpuIds:gpu?[gpu]:[],equippedGpuId:gpu,starterSelectionCompleted:!!gpu,integratedGraphicsOwned:ig,cryptocurrency:gpu?999:0},10));api.dev(false);
      const sample=()=>{api.start(level);api.battlefield([]);api.setWave(4);api.cryptoRoll(.9);api.spawnEnemyWave();return Array.from(api.get().enemies,e=>({hp:e.hp,dmg:e.dmg,complexity:e.complexity,speed:e.speed,resolution:e.startingResolution,lane:e.lane}));};
      const first=sample();if(!baseline)baseline=first;else assert.deepEqual(first,baseline);assert.deepEqual(sample(),baseline);
      assert.equal(api.effectiveFriendlyDamage(24),24*(1+(gpu?api.getGpuById(gpu).computeBonus:0)));
    }
  }
});

test('endless workload creation retains baseline statistics outside campaign sections', () => {
  const {api}=boot();const e=api.createWorkload('render-task',2,400,220,1.3,1,'4K');assert.equal(e.maxHp,300*1.3);assert.equal(e.dmg,12);assert.equal(api.campaignWorkloadDifficulty(null).hpMultiplier,1);
});


function socketFixture(level=7,ig=false) {
  const game=boot(hardwareSave({integratedGraphicsOwned:ig,ownedGpuIds:['vector_g1'],starterSelectionCompleted:true},10));game.api.start(level);return game;
}
function socketAdapter(overrides={}) {let next=0;return {nextEntityId:()=>`test-entity-${++next}`,canDeploy:()=>true,deploy:()=>true,...overrides};}

test('installation geometry is three compact fixed sockets per eligible active lane, hidden normally', () => {
  for(let level=1;level<=10;level++) {
    const {api}=socketFixture(level);const {items,preview,placement}=api.sockets();assert.equal(preview,false);assert.equal(placement,false);
    assert.equal(items.length,level>=7?15:0);assert.deepEqual(Array.from(api.stationaryTypesForMission()),level>=9?['compute-generator','compute-turret']:level>=7?['compute-generator']:[]);
    if(level<7){assert.equal(api.beginStationaryPlacement('compute-generator',socketAdapter()),false);continue;}
    for(const lane of api.getActiveLaneIndices()) {
      const row=items.filter(s=>s.lane===lane);assert.equal(row.length,3);assert.deepEqual(Array.from(row,s=>s.x+s.width/2),[162,198,234]);
      row.forEach((s,i)=>{assert.equal(s.id,`installation-${lane}-${i}`);assert.equal(s.y+s.height/2,lane*88+44);assert.equal(s.width,28);assert.equal(s.height,28);assert.equal(s.entityId,null);if(i)assert.equal(s.x-(row[i-1].x+row[i-1].width),8);});
      assert.ok(row[0].x>109+14);assert.ok(row[2].x+28<109+(960-109)*.17);
    }
    const other=socketFixture(level,true);assert.deepEqual(JSON.parse(JSON.stringify(other.api.sockets().items)),JSON.parse(JSON.stringify(items)));
  }
  const {api}=socketFixture();api.configs[7].activeLanes=3;api.start(7);assert.equal(api.sockets().items.length,9);assert.ok(api.sockets().items.every(s=>api.getActiveLaneIndices().includes(s.lane)));
});

test('installation reservation and release enforce socket/type/entity ownership and one shared capacity', () => {
  const {api}=socketFixture(9);const [s,t]=api.sockets().items;
  assert.equal(api.reserveInstallationSocket('invalid','compute-generator','one'),false);
  assert.equal(api.reserveInstallationSocket(s.id,'scalar-core','one'),false);
  assert.equal(api.reserveInstallationSocket(s.id,'compute-generator',''),false);
  assert.equal(api.reserveInstallationSocket(s.id,'compute-generator','one'),true);
  assert.equal(api.reserveInstallationSocket(s.id,'compute-turret','two'),false);
  assert.equal(api.reserveInstallationSocket(t.id,'compute-generator','one'),false);
  assert.equal(api.releaseInstallationSocket(s.id,'two'),false);assert.equal(s.entityId,'one');assert.equal(s.unitType,'compute-generator');
  assert.equal(api.releaseInstallationSocket(s.id,'one'),true);assert.equal(api.releaseInstallationSocket(s.id,'one'),false);
  assert.equal(api.reserveInstallationSocket(s.id,'compute-turret','two'),true);
  const early=socketFixture(7).api;assert.equal(early.reserveInstallationSocket(early.sockets().items[0].id,'compute-turret','early'),false);
});

test('failed placement adapters leave sockets and all resources unchanged', () => {
  const {api,store}=socketFixture();const s=api.sockets().items[0],saved=[...store],start=api.get();
  for(const adapter of [socketAdapter({canDeploy:()=>false}),socketAdapter({deploy:()=>false}),socketAdapter({deploy:()=>{throw Error('fixture failure');}})]){
    assert.equal(api.beginStationaryPlacement('compute-generator',adapter),true);assert.equal(api.placeStationaryInSocket(s.id),false);assert.equal(s.entityId,null);
  }
  assert.equal(api.beginStationaryPlacement('compute-generator',{}),false);
  api.beginStationaryPlacement('compute-generator',socketAdapter());assert.equal(api.placeStationaryInSocket(s.id),true);assert.equal(api.placeStationaryInSocket(s.id),false);
  assert.deepEqual([...store],saved);assert.equal(api.get().flops,start.flops);assert.equal(api.get().bwCurrent,start.bwCurrent);assert.equal(api.get().fighters.length,start.fighters.length);
});

test('installation hit testing shares scaled canvas coordinates and currency has click priority', () => {
  const {api,el}=socketFixture();const board=el('board');board.rect={left:10,top:20,width:480,height:220};const s=api.sockets().items[0];
  for(const [x,y]of [[s.x,s.y],[s.x+28,s.y+28],[s.x+14,s.y+14]])assert.equal(api.installationSocketAt(x,y).id,s.id);
  for(const [x,y]of [[s.x-.01,s.y],[s.x+28.01,s.y],[700,44],[162,0]])assert.equal(api.installationSocketAt(x,y),null);
  assert.deepEqual({...api.canvasSimulationPoint(91,42)},{x:162,y:44});
  api.beginStationaryPlacement('compute-generator',socketAdapter());const lane=api.get().activeLane;
  const click=(x,y)=>board.events.click({clientX:10+x/2,clientY:20+y/2,detail:1,preventDefault(){}});
  click(700,44);assert.equal(s.entityId,null);assert.equal(api.get().activeLane,lane);
  const token=api.spawnCryptoToken(5,162,44);click(162,44);assert.equal(api.crypto().tokens.length,0);assert.equal(s.entityId,null);
  click(162,44);assert.equal(s.entityId,'test-entity-1');click(162,44);assert.equal(s.entityId,'test-entity-1');
  api.clearSocketSelection();click(700,44);assert.equal(api.get().activeLane,0);
});

test('pause and guide freeze installation reservation release and input; resize retains identity', () => {
  const {api,el}=socketFixture();const s=api.sockets().items[0];api.beginStationaryPlacement('compute-generator',socketAdapter());api.placeStationaryInSocket(s.id);
  api.pauseGame();assert.equal(api.releaseInstallationSocket(s.id,s.entityId),false);assert.equal(api.placeStationaryInSocket(api.sockets().items[1].id),false);assert.equal(api.beginStationaryPlacement('compute-generator',socketAdapter()),false);
  api.openGuide('paused');assert.equal(api.reserveInstallationSocket(api.sockets().items[1].id,'compute-generator','guide'),false);api.closeGuide();api.resumeGame();
  const saved=JSON.stringify(api.sockets().items);el('board').rect={left:15,top:25,width:350,height:160};api.draw();assert.equal(JSON.stringify(api.sockets().items),saved);
});

test('installation lifecycle clears occupancy and preview without permanent save changes', () => {
  for(const exit of ['restart','campaign','menu','victory','defeat','earlier']) {
    const {api,el,store}=socketFixture();api.socketPreview(true);api.beginStationaryPlacement('compute-generator',socketAdapter());api.placeStationaryInSocket(api.sockets().items[0].id);
    const saved=store.get(HARDWARE_SAVE);
    if(exit==='restart'){api.pauseGame();el('pause-restart').click();}else if(exit==='campaign')api.showCampaign();else if(exit==='menu')api.showMenu();else if(exit==='victory')api.triggerVictory();else if(exit==='defeat')api.triggerGameOver();else api.start(3);
    assert.equal(api.sockets().preview,false);assert.equal(api.sockets().placement,false);assert.ok(api.sockets().items.every(s=>s.entityId===null));assert.equal(api.sockets().items.length,exit==='restart'?15:0);assert.equal(store.get(HARDWARE_SAVE),saved);
  }
});

test('occupied installation fixtures do not obstruct mobile cores enemies or an IG sweep', () => {
  const {api}=socketFixture(7,true);api.battlefield([]);api.waveClock(-100000);api.selectLane(0);api.dispatchSquad(true);const f=api.get().fighters[0];assert.equal(f.x,115);
  for(const s of api.sockets().items)api.reserveInstallationSocket(s.id,'compute-generator',s.id);
  ticks(api,170);assert.ok(f.x>248);const s=api.sockets().items[0];assert.equal(s.entityId,s.id);
  const e=api.createWorkload('render-task',1,250,132,1,1,'720p');api.battlefield([e]);api.waveClock(-100000);ticks(api,180);assert.ok(e.x<148);assert.ok(e.hp>0);
  api.battlefield([]);api.waveClock(-100000);api.activateSafeguard(api.createWorkload('render-task',0,95,44));ticks(api,180);assert.equal(api.ig().safeguards[0].state,'spent');assert.equal(s.entityId,s.id);
});


function generatorRun(level=7) {
  const game=socketFixture(level,true);game.api.dev(false);game.api.battlefield([]);game.api.waveClock(-100000);game.api.funds(500);
  const card=game.el('tier-cards').children.find(c=>c.dataset.unitId==='compute-generator');if(card)card.click();return game;
}
const generators=api=>api.get().fighters.filter(f=>f.stationary);

test('submission flag preserves saved stationary IDs but blocks every deployment adapter and roster',()=>{
  const enabled=socketFixture(9,true);const saved=enabled.store.get('kd_campaign_units_v1');
  for(const dev of [false,true]){
    const {api,el,store,window}=boot(new Map(enabled.store),false,1,false);api.dev(dev);api.start(9);api.educationSeen();api.funds(500);
    assert.equal(store.get('kd_campaign_units_v1'),saved);assert.ok(ids(api).includes('compute-generator'));assert.ok(ids(api).includes('compute-turret'));
    assert.equal(api.sockets().items.length,0);assert.equal(api.getDeployableCampaignUnits().length,5);assert.equal(el('tier-cards').children.length,5);assert.equal(el('system-upgrades').children.length,6);
    for(const id of ['compute-generator','compute-turret']){api.select(id);assert.equal(api.dispatchSquad(true),false);assert.equal(api.beginStationaryPlacement(id,socketAdapter()),false);assert.equal(api.placeStationaryInSocket('installation-0-0'),false);window.keydown({key:' ',preventDefault(){}});}
    assert.equal(api.get().fighters.length,0);assert.equal(api.get().flops,500);el('tier-cards').children[0].click();assert.equal(api.dispatchSquad(true),true);assert.equal(api.dispatchSquad(false),true);assert.equal(api.get().fighters.at(-1).unitId,'scalar-core');assert.equal(api.ig().owned,true);
  }
});

test('submission Levels 6 and 8 complete without stationary rewards and retain normal passive income',()=>{
  for(const level of [6,8]){
    const {api,advance}=boot(hardwareSave({starterSelectionCompleted:true,ownedGpuIds:['vector_g1']},level-1),false,1,false);api.dev(false);api.start(level);api.educationSeen();api.battlefield([]);api.waveClock(-100000);api.funds(100);
    // Even an orphaned Generator cannot produce income in this build.
    api.battlefield([], [{unitId:'compute-generator',stationary:true,hp:100,incomeElapsedMs:0}]);advance(3000);assert.equal(api.get().flops,105);
    api.triggerVictory();assert.equal(api.get().state,'victory');assert.ok(api.get().campaignProgress.completedLevels.includes(level));
  }
});

test('both GPU presentations retain the authoritative Lab fan counts without changing hardware stats',()=>{
  const {api}=boot();const expected={vector_g1:1,buffer_m1:0,fusion_e1:1,vector_g2:2,buffer_m2:1,fusion_e2:1,vector_g3:3,buffer_m3:2,fusion_e3:2};
  const before=JSON.stringify(api.getGpuCatalog());
  for(const gpu of api.getGpuCatalog()){
    const lab=api.gpuArtwork(gpu),field=api.battlefieldHardwareArtwork(gpu,500);
    // Each actual fan has exactly one five-unit hub, independent of layout.
    const count=svg=>(svg.match(/<circle\b[^>]*\br="5"/g)||[]).length;
    assert.equal(count(lab),expected[gpu.id],gpu.id+' Lab');assert.equal(count(field),count(lab),gpu.id+' battlefield');
    if(gpu.id==='buffer_m1'){assert.match(field,/<rect/);assert.equal(field.includes('<circle'),false);}
  }
  assert.equal(api.battlefieldHardwareArtwork(null,500).includes('<circle'),false);assert.equal(JSON.stringify(api.getGpuCatalog()),before);
});

test('motherboard art reuses all nine Lab designs and only changes with the mission snapshot',()=>{
  const game=socketFixture(9,true),{api,el}=game;assert.equal(el('motherboard-hardware').dataset.gpuId,'baseline');assert.equal(el('motherboard-hardware-name').textContent,'BASELINE SYSTEM');
  assert.match(el('motherboard-hardware-art').innerHTML,/<rect/);
  const geometry=JSON.stringify(api.sockets().items);
  for(const gpu of api.getGpuCatalog()){
    const previous=el('motherboard-hardware-art').innerHTML;
    api.saveHardwareProgress({...api.getHardwareProgress(),ownedGpuIds:[gpu.id],equippedGpuId:gpu.id});assert.equal(el('motherboard-hardware-art').innerHTML,previous);
    api.start(9);assert.equal(el('motherboard-hardware').dataset.gpuId,gpu.id);assert.equal(api.missionHardware().id,gpu.id);assert.equal(el('motherboard-hardware-name').textContent,gpu.name);
    assert.equal(el('motherboard-hardware-art').innerHTML,api.battlefieldHardwareArtwork(gpu,100*440/960));assert.equal(JSON.stringify(api.sockets().items),geometry);assert.equal(api.ig().owned,true);
  }
  const installed=el('motherboard-hardware-art').innerHTML;api.saveHardwareProgress({...api.getHardwareProgress(),equippedGpuId:null});assert.equal(el('motherboard-hardware-art').innerHTML,installed);api.start(9);assert.equal(api.missionHardware().id,null);assert.equal(el('motherboard-hardware').dataset.gpuId,'baseline');assert.equal(api.effectiveFriendlyDamage(24),24);
});

test('stationary bandwidth preview follows the hovered socket lane and otherwise shows normal cost',()=>{
  const game=generatorRun(),{api,el}=game;api.selectLane(0);api.runtime({coalesced:true});api.updateHud();
  const specs=()=>el('tier-cards').children.find(c=>c.dataset.unitId==='compute-generator').querySelector('.specs').textContent;
  assert.match(specs(),/BW \/\/ 12$/);api.previewSocket(0);assert.match(specs(),/BW \/\/ 6$/);api.previewSocket(3);assert.match(specs(),/BW \/\/ 12$/);
  assert.equal(api.placeStationaryInSocket(api.sockets().items[3].id),true);assert.equal(api.get().bwCurrent,12);api.previewSocket(-1);assert.match(specs(),/BW \/\/ 12$/);
});

test('facility SVG visibility uses a real attribute while campaign connections/progression remain intact',()=>{
  const {api,el}=socketFixture(9);api.showCampaign();assert.equal(el('facility-circuit').getAttribute('hidden'),null);
  el('campaign-next').click();assert.equal(el('facility-circuit').getAttribute('hidden'),'');assert.equal(el('campaign-nodes').children.length,5);assert.deepEqual(el('campaign-nodes').children.map(n=>Number(n.dataset.levelId)),[6,7,8,9,10]);
  el('campaign-prev').click();assert.equal(el('facility-circuit').getAttribute('hidden'),null);assert.deepEqual(el('campaign-nodes').children.map(n=>Number(n.dataset.levelId)),[1,2,3,4,5]);
});

function turretRun(level=9) {
  const game=generatorRun(level);game.api.educationSeen();game.el('tier-cards').children.find(c=>c.dataset.unitId==='compute-turret')?.click();return game;
}
function installUnit(game,id,index) {
  game.el('tier-cards').children.find(c=>c.dataset.unitId===id).click();
  return game.api.placeStationaryInSocket(game.api.sockets().items[index].id);
}

test('Turret Level 8 reward, legacy reconciliation and historical restrictions preserve seven-card order',()=>{
  const game=unlocked();game.api.start(8);game.api.triggerVictory();assert.equal(game.el('reward-name').textContent,'COMPUTE TURRET');game.api.continueUnitReward();
  const reload=boot(game.store);assert.ok(ids(reload.api).includes('compute-turret'));
  for(let level=1;level<=10;level++){reload.api.start(level);assert.equal(reload.api.getDeployableCampaignUnits().some(u=>u.id==='compute-turret'),level>=9);}
  assert.deepEqual(ids(reload.api),['scalar-core','rapid-core','vram-bulwark','raster-bomber','ray-core','compute-generator','compute-turret']);
  const legacy=boot(hardwareSave({},8));assert.ok(ids(legacy.api).includes('compute-turret'));
  const fresh=boot();fresh.api.dev(true);fresh.api.start(9);assert.equal(fresh.api.getDeployableCampaignUnits().some(u=>u.id==='compute-turret'),false);
});

test('Turret uses Scalar stats and deployment heat; failures preserve resources and socket ownership',()=>{
  const game=turretRun(),{api,el}=game;const units=api.getUnlockedCampaignUnits(),scalar=units[0],turret=units.find(u=>u.id==='compute-turret');
  for(const key of ['hp','dmg','rate','range','flopsCost','bwCost','heatCost','attackType'])assert.equal(turret[key],scalar[key]);
  assert.equal(turret.speed,0);api.funds(14);assert.equal(installUnit(game,turret.id,0),false);api.funds(100);api.runtime({bandwidth:99});assert.equal(installUnit(game,turret.id,0),false);
  api.funds(100);assert.equal(api.placeStationaryInSocket('outside'),false);assert.equal(api.dispatchSquad(true),false);assert.equal(el('btn-dispatch').disabled,true);
  assert.equal(installUnit(game,turret.id,0),true);assert.equal(api.get().flops,85);assert.equal(api.get().bwCurrent,12);assert.equal(api.get().heatCurrent,5);
  assert.equal(installUnit(game,'compute-generator',0),false);assert.equal(api.get().flops,85);
  api.offline(8);assert.equal(api.dispatchSquad(true),false);
});

test('shared sockets permit only three combined stationary troops per lane and fifteen total',()=>{
  const game=turretRun(),{api}=game;for(let i=0;i<15;i++){api.funds(1000);assert.equal(installUnit(game,i%2?'compute-turret':'compute-generator',i),true);}
  assert.equal(api.get().fighters.length,15);for(let lane=0;lane<5;lane++)assert.equal(api.get().fighters.filter(f=>f.lane===lane).length,3);
  for(let i=0;i<15;i++)assert.equal(installUnit(game,i%2?'compute-generator':'compute-turret',i),false);
});

test('Turret stays anchored and uses Scalar range timing and ground/flying targeting',()=>{
  for(const kind of ['ground','flying']){
    const game=turretRun(),{api}=game;installUnit(game,'compute-turret',0);const t=api.get().fighters[0],e=enemy(t.x+29,0,44);e.kind=kind;
    api.battlefield([e],[t]);api.waveClock(-100000);ticks(api,40);assert.equal(t.x,162);assert.equal(e.hp,1000);assert.equal(t.cd,0);
    e.x=t.x+28;ticks(api,27);assert.equal(e.hp,1000);ticks(api,1);assert.equal(e.hp,976);ticks(api,28);assert.equal(e.hp,952);assert.equal(t.x,162);
  }
});

test('Turret GPU damage, Overclock, thermal rate and deployment discounts apply once',()=>{
  const game=turretRun(),{api}=game;api.saveHardwareProgress({...api.getHardwareProgress(),ownedGpuIds:['vector_g3'],equippedGpuId:'vector_g3'});api.start(9);api.battlefield([]);api.waveClock(-100000);api.funds(5000);
  for(const id of ['memory-compression','compute-optimization','core-overclock'])api.purchaseSystemUpgrade(id);
  api.funds(100);api.selectLane(0);api.runtime({coalesced:true});installUnit(game,'compute-turret',0);const t=api.get().fighters[0];assert.equal(api.get().flops,86);assert.equal(api.get().bwCurrent,5);assert.equal(api.get().heatCurrent,5);
  const e=enemy(t.x+28,0,44);api.battlefield([e],[t]);api.waveClock(-100000);ticks(api,26);assert.equal(e.hp,1000-api.effectiveFriendlyDamage(24));
  assert.equal(api.effectiveAttackRate(t),28/1.08);api.runtime({heat:100,throttled:true});assert.equal(api.effectiveAttackRate(t),28/1.08/.7);
  t.cd=0;const hp=e.hp;ticks(api,37);assert.equal(e.hp,hp);ticks(api,1);assert.equal(e.hp,hp-api.effectiveFriendlyDamage(24));
});

test('Turret kills use normal workload FLOPS and cryptocurrency processing rewards',()=>{
  const game=turretRun(),{api}=game;installUnit(game,'compute-turret',0);const t=api.get().fighters[0];const e=api.createWorkload('render-task',0,t.x+28,44,1,0,'720p');e.hp=1;
  api.cryptoRoll(.999);api.battlefield([e],[t]);api.waveClock(-100000);const before=api.get().flops;ticks(api,28);assert.equal(e.hp,0);assert.ok(api.get().flops>before);assert.equal(api.crypto().tokens.length,1);
  const paid=api.get().flops;ticks(api,28);assert.equal(api.get().flops,paid);assert.equal(api.crypto().tokens.length,1);
});

test('Turret and Generator replacements release only the destroyed socket and preserve IG/mobile behavior',()=>{
  for(const initial of ['compute-turret','compute-generator']){
    const game=turretRun(),{api}=game;installUnit(game,'compute-generator',0);installUnit(game,initial,2);const first=api.get().fighters[0],t=api.get().fighters[1];t.hp=1;
    const e=api.createWorkload('render-task',0,t.x+26,44,1,0,'720p');api.battlefield([e],[first,t]);api.waveClock(-100000);ticks(api,6);assert.equal(api.sockets().items[2].entityId,null);assert.equal(api.sockets().items[0].entityId,first.entityId);
    assert.equal(installUnit(game,initial==='compute-turret'?'compute-generator':'compute-turret',2),true);
    api.battlefield([],api.get().fighters);api.waveClock(-100000);api.selectLane(0);assert.equal(api.dispatchSquad(false),true);const mobile=api.get().fighters.at(-1);assert.equal(mobile.unitId,'scalar-core');ticks(api,170);assert.ok(mobile.x>248);
    const stationary=api.get().fighters.filter(f=>f.stationary),hp=stationary.map(f=>f.hp);api.activateSafeguard(api.createWorkload('render-task',0,95,44));ticks(api,180);assert.deepEqual(stationary.map(f=>f.hp),hp);
  }
});

test('Turret pause/guide freezes combat, and all mission exits clear both stationary types and effects',()=>{
  const game=turretRun(),{api,advance}=game;installUnit(game,'compute-turret',0);installUnit(game,'compute-generator',3);const t=api.get().fighters[0],e=enemy(t.x+28,0,44);api.battlefield([e],api.get().fighters);api.waveClock(-100000);ticks(api,10);api.pauseGame();ticks(api,100);advance(60000);api.openGuide('paused');ticks(api,100);api.closeGuide();assert.equal(t.cd,10);api.resumeGame();ticks(api,18);assert.equal(e.hp,976);
  for(const action of ['restart','menu','campaign','victory','defeat','earlier']){
    const g=turretRun();installUnit(g,'compute-turret',0);installUnit(g,'compute-generator',1);
    if(action==='restart')g.api.start(9);else if(action==='menu')g.api.showMenu();else if(action==='campaign')g.api.showCampaign();else if(action==='victory')g.api.triggerVictory();else if(action==='defeat')g.api.triggerGameOver();else g.api.start(1);
    assert.equal(g.api.get().fighters.filter(f=>f.stationary).length,0);assert.ok(g.api.sockets().items.every(s=>s.entityId===null));assert.ok(!g.api.get().projectiles.some(p=>p.stationarySource));
  }
});

test('Turret boss damage shares HP, respects entry immunity/exposure and cannot reach the distant boss',()=>{
  const game=turretRun(10),{api}=game;installUnit(game,'compute-turret',0);const t=api.get().fighters[0];api.spawnBoss(10);const boss=api.get().enemies.find(e=>e.colossus),part=api.get().enemies.find(e=>e.bossPart&&e.lane===0);
  const hp=boss.hp;api.attackCampaignUnit(t,[part],1);assert.equal(boss.hp,hp);boss.entering=false;api.attackCampaignUnit(t,[part],1);assert.equal(boss.hp,hp-24);assert.equal(part.hp,boss.hp);
  boss.exposedUntil=api.get().frame+100;api.attackCampaignUnit(t,[part],1);assert.equal(boss.hp,hp-72);
  const before=boss.hp;ticks(api,28);assert.equal(boss.hp,before);assert.equal(t.x,162);
});

test('mixed installations preserve Generator income while Turrets never generate passive FLOPS',()=>{
  const game=turretRun(),{api,advance}=game;installUnit(game,'compute-generator',0);installUnit(game,'compute-turret',1);installUnit(game,'compute-turret',2);
  api.funds(5000);api.purchaseSystemUpgrade('core-overclock');const before=api.get().flops;advance(2999);assert.equal(api.get().flops,before);advance(1);assert.equal(api.get().flops,before+10);assert.equal(api.crypto().tokens.length,0);
});

test('preliminary Level 9/10 stationary balance smoke runs preserve production values',()=>{
  for(const level of [9,10])for(const mode of ['mobile','generators','turrets','mixed']){
    const game=turretRun(level),{api,advance}=game;api.saveHardwareProgress({...api.getHardwareProgress(),integratedGraphicsOwned:false});api.start(level);api.educationSeen();api.battlefield([]);api.waveClock(-100000);api.funds(500);api.selectLane(2);
    const types=mode==='mobile'?[]:mode==='generators'?['compute-generator','compute-generator','compute-generator']:mode==='turrets'?['compute-turret','compute-turret','compute-turret']:['compute-generator','compute-generator','compute-turret'];
    types.forEach((id,i)=>installUnit(game,id,6+i));game.el('tier-cards').children[0].click();const workloads=[];
    for(let step=0;step<1800&&api.get().state==='play';step++){
      if(step%120===0){const e=api.createWorkload('render-task',2,500,220,api.configs[level].renderTasks.complexity,1,'720p');workloads.push(e);api.addWorkload(e);api.dispatchSquad(true);}
      advance(1000/60);api.update();
    }
    const result={level,mode,flops:api.get().flops,damage:Math.round(workloads.reduce((sum,e)=>sum+e.maxHp-e.hp,0)),stationaryAlive:api.get().fighters.filter(f=>f.stationary).length,cpu:api.get().socketHp};
    console.log('STATIONARY_SMOKE '+JSON.stringify(result));assert.ok(Number.isFinite(result.flops));assert.ok(api.get().fighters.filter(f=>f.stationary).every(f=>[162,198,234].includes(f.x)));
  }
});

test('Generator unlock reconciles legitimate Level 6 clears and stays restricted to Levels 7 onward', () => {
  const setup=boot();for(let l=1;l<6;l++)setup.api.completeCampaignLevel(l);const {api,el,store}=boot(setup.store);assert.equal(ids(api).includes('compute-generator'),false);
  api.start(6);api.triggerVictory();assert.equal(api.get().state,'reward');assert.equal(el('reward-name').textContent,'COMPUTE GENERATOR');api.continueUnitReward();
  const reloaded=boot(store);assert.ok(ids(reloaded.api).includes('compute-generator'));
  for(let l=1;l<=10;l++){reloaded.api.start(l);assert.equal(reloaded.api.getDeployableCampaignUnits().some(u=>u.id==='compute-generator'),l>=7);}
  const legacy=boot(new Map([['kd_campaign_progress_v1',JSON.stringify({version:1,completedLevels:[1,2,3,4,5,6],highestUnlockedLevel:7})]]));assert.ok(ids(legacy.api).includes('compute-generator'));
  const pending=boot();pending.api.dev(true);pending.api.start(7);assert.equal(pending.api.getDeployableCampaignUnits().some(u=>u.id==='compute-generator'),false);
});

test('Generator placement uses existing costs and fixed sockets, not Space or Dispatch', () => {
  const {api,el,store}=generatorRun();const saved=store.get(HARDWARE_SAVE),s=api.sockets().items[3];
  assert.equal(api.dispatchSquad(true),false);el('btn-dispatch').click();assert.equal(generators(api).length,0);assert.equal(api.placeStationaryInSocket('outside'),false);
  assert.equal(api.placeStationaryInSocket(s.id),true);const g=generators(api)[0];assert.equal(g.x,162);assert.equal(g.y,132);assert.equal(g.hp,100);assert.equal(g.speed,0);assert.equal(g.dmg,0);
  assert.equal(api.get().flops,450);assert.equal(api.get().bwCurrent,12);assert.equal(s.entityId,g.entityId);assert.equal(api.placeStationaryInSocket(s.id),false);assert.equal(api.get().flops,450);assert.equal(store.get(HARDWARE_SAVE),saved);
  el('tier-cards').children[0].click();assert.equal(api.sockets().placement,false);assert.equal(api.dispatchSquad(true),true);
});

test('Generator affordability failures reserve nothing, and compression/optimization/coalescing apply', () => {
  const {api}=generatorRun();const s=api.sockets().items[0];api.funds(49);assert.equal(api.placeStationaryInSocket(s.id),false);assert.equal(s.entityId,null);
  api.funds(100);api.runtime({bandwidth:99});assert.equal(api.placeStationaryInSocket(s.id),false);assert.equal(api.get().flops,100);assert.equal(s.entityId,null);
  api.runtime({bandwidth:0,stalled:true});assert.equal(api.placeStationaryInSocket(s.id),false);api.funds(1000);api.purchaseSystemUpgrade('memory-compression');api.purchaseSystemUpgrade('compute-optimization');api.funds(100);
  api.selectLane(0);api.runtime({coalesced:true});assert.equal(api.placeStationaryInSocket(s.id),true);assert.equal(api.get().flops,55);assert.equal(api.get().bwCurrent,5);
});

test('Generator independent first payouts add to baseline income and never award crypto', () => {
  const {api,advance,store}=generatorRun();const slots=api.sockets().items,hardware=store.get(HARDWARE_SAVE);api.placeStationaryInSocket(slots[0].id);const first=generators(api)[0];
  advance(1500);assert.equal(api.get().flops,450);api.placeStationaryInSocket(slots[1].id);assert.equal(api.get().flops,400);
  advance(1499);assert.equal(api.get().flops,400);advance(1);assert.equal(api.get().flops,410); // baseline + first Generator
  advance(1500);assert.equal(api.get().flops,415);assert.equal(first.x,162);assert.equal(generators(api)[1].x,198);assert.equal(api.crypto().tokens.length,0);assert.equal(store.get(HARDWARE_SAVE),hardware);
});

test('Generator clocks freeze in pause and guide without offline catch-up', () => {
  const {api,advance}=generatorRun();api.placeStationaryInSocket(api.sockets().items[0].id);advance(2000);api.pauseGame();advance(60000);api.openGuide('paused');advance(60000);api.closeGuide();api.resumeGame();
  advance(999);assert.equal(api.get().flops,450);advance(1);assert.equal(api.get().flops,460);
});

test('Generator income ignores GPU compute and overclock and supports all fifteen sockets', () => {
  const {api,advance}=generatorRun(9);api.funds(10000);api.purchaseSystemUpgrade('core-overclock');api.saveHardwareProgress({...api.getHardwareProgress(),ownedGpuIds:['vector_g3'],equippedGpuId:'vector_g3'});
  // Equipment snapshots on the next mission, then normal UI selection.
  api.start(9);api.battlefield([]);api.waveClock(-100000);api.funds(10000);api.purchaseSystemUpgrade('core-overclock');api.funds(10000);
  api.beginStationaryPlacement('compute-generator',{nextEntityId:(()=>{let i=0;return()=>`g-${++i}`;})(),canDeploy:()=>true,deploy:socket=>api.dispatchSquad(true,socket)});api.select('compute-generator');
  for(const s of api.sockets().items){api.runtime({bandwidth:0});assert.equal(api.placeStationaryInSocket(s.id),true);}assert.equal(generators(api).length,15);
  const before=api.get().flops;advance(3000);assert.equal(api.get().flops,before+80);assert.equal(api.crypto().tokens.length,0);
});

test('enemy ground and flying attacks destroy Generators and release only their matching sockets', () => {
  for(const kind of ['ground','flying']){
    const {api,advance}=generatorRun();const s=api.sockets().items[0];api.placeStationaryInSocket(s.id);const g=generators(api)[0];g.hp=1;
    const e=api.createWorkload('render-task',0,g.x+26,44,1,0,'720p');e.kind=kind;api.battlefield([e],[g]);api.waveClock(-100000);ticks(api,6);assert.equal(g.hp,0);assert.equal(generators(api).length,0);assert.equal(s.entityId,null);
    const before=api.get().flops;advance(3000);assert.equal(api.get().flops,before+5);assert.equal(api.placeStationaryInSocket(s.id),true);
  }
});

test('Generators do not move or attack, mobile cores traverse them, Auto stays Scalar and IG passes safely', () => {
  const {api}=generatorRun();const s=api.sockets().items[0];api.placeStationaryInSocket(s.id);const g=generators(api)[0];api.selectLane(0);assert.equal(api.dispatchSquad(false),true);const f=api.get().fighters.find(f=>!f.stationary);assert.equal(f.unitId,'scalar-core');
  ticks(api,170);assert.ok(f.x>248);assert.equal(g.x,162);assert.equal(g.hp,100);assert.equal(g.cd,0);
  api.activateSafeguard(api.createWorkload('render-task',0,95,44));ticks(api,180);assert.equal(g.hp,100);assert.equal(g.x,162);assert.equal(s.entityId,g.entityId);
});

test('Generator entities income and occupancy clear on every mission exit and restart', () => {
  for(const action of ['restart','menu','campaign','victory','defeat','earlier']){
    const {api,advance}=generatorRun();api.placeStationaryInSocket(api.sockets().items[0].id);advance(1000);
    if(action==='restart')api.start(7);else if(action==='menu')api.showMenu();else if(action==='campaign')api.showCampaign();else if(action==='victory')api.triggerVictory();else if(action==='defeat')api.triggerGameOver();else api.start(1);
    assert.equal(generators(api).length,0);assert.ok(api.sockets().items.every(s=>s.entityId===null));assert.equal(api.get().floaters.some(f=>f.generatorEffect),false);assert.ok(ids(api).includes('compute-generator'));
  }
});

test('dispatch cue uses effective costs across GPUs and compression, and restores on consumption, lane change and expiry', () => {
  for (const id of [null, ...boot().api.getGpuCatalog().map(g => g.id)]) {
    const {api,el,window}=equippedGame(id,8); api.funds(10000);
    api.purchaseSystemUpgrade('memory-compression'); api.purchaseSystemUpgrade('compute-optimization');
    const unit=api.getUnlockedCampaignUnits()[0], normal=api.effectiveBandwidthCost(unit), discounted=api.effectiveBandwidthCost(unit,true);
    const button=el('btn-dispatch'), label=el('dispatch-cost');
    api.updateHud(); assert.equal(label.textContent,`MANUAL BW // ${normal}`);
    api.dispatchSquad(false); api.updateHud();
    assert.equal(button.textContent,'Dispatch Now [Space]'); assert.ok(button.classList.contains('coalescing'));
    assert.equal(label.textContent,`MANUAL BW // ${normal} → ${discounted}`);
    const lane=api.get().activeLane; api.selectLane((lane+1)%5);
    assert.equal(button.textContent,'Dispatch [Space]'); api.selectLane(lane);
    const before=api.get(); const funds=before.flops,bw=before.bwCurrent;
    button.click(); assert.equal(api.get().flops,funds-api.effectiveFlopsCost(unit)); assert.equal(api.get().bwCurrent,bw+discounted);
    assert.equal(button.textContent,'Dispatch [Space]'); assert.equal(label.textContent,`MANUAL BW // ${normal}`);
    assert.equal(button.classList.contains('coalescing'),false);
    api.runtime({coalesced:true}); api.updateHud();
    window.keydown({key:' ',code:'Space',target:{},preventDefault(){}});
    assert.equal(button.textContent,'Dispatch [Space]');
    el('btn-auto-dispatch').click(); api.runtime({coalesced:true});
    for(let i=0;i<59;i++)api.update();
    assert.equal(button.textContent,'Dispatch Now [Space]'); api.update();
    assert.equal(button.textContent,'Dispatch [Space]'); assert.equal(label.textContent,`MANUAL BW // ${normal}`);
  }
});

test('existing resolution popup prioritizes deployment guidance without losing education', () => {
  const {api,el}=boot(new Map(),true);api.start(1);
  api.battlefield([api.createWorkload('render-task',2,800,220)]);api.update();
  assert.equal(api.get().state,'concept'); assert.equal(el('concept-tip-section').hidden,false);
  assert.match(el('concept-tip').textContent,/Keep Auto Dispatch ON/);
  assert.match(el('concept-tip').textContent,/Dispatch or Space/);
  assert.match(el('concept-explanation').textContent,/number of pixels/);
  assert.match(el('concept-gameplay').textContent,/Real GPUs/);
  el('concept-continue').click();api.openGuide('play');
  assert.equal(api.get().state,'guide');
});

test('dispatch cost cue follows every mobile troop and all compression ranks', () => {
  const {api,el}=equippedGame('fusion_e3',8);api.funds(10000);
  const units=api.getUnlockedCampaignUnits().filter(unit=>!unit.stationary);
  assert.equal(units.length,5);
  for(let rank=0;rank<=3;rank++) {
    if(rank)api.purchaseSystemUpgrade('memory-compression');
    for(const unit of units) {
      el('tier-cards').children.find(card=>card.dataset.unitId===unit.id).click();
      api.runtime({coalesced:false});api.updateHud();
      assert.equal(el('dispatch-cost').textContent,`MANUAL BW // ${api.effectiveBandwidthCost(unit)}`);
      api.runtime({coalesced:true});api.updateHud();
      assert.equal(el('dispatch-cost').textContent,`MANUAL BW // ${api.effectiveBandwidthCost(unit)} → ${api.effectiveBandwidthCost(unit,true)}`);
    }
  }
});

test('integrated mixed-wave ground offsets retain 38 while flying offsets retain 26', () => {
  const {api}=unlocked();api.start(4);api.battlefield([]);api.cryptoRoll(.9);api.spawnEnemyWave();
  const enemies=api.get().enemies;
  assert.equal(enemies.length,4);
  assert.deepEqual(Array.from(enemies,e=>e.kind),['flying','ground','flying','ground']);
  assert.deepEqual(Array.from(enemies,e=>e.x),[985,1023,1037,1099]);
  assert.ok(enemies.every(e=>e.resolutionLayers.length));
});

test('Developer FLOPS are infinite only in developer missions and cannot become wallet data', () => {
  const game=boot(hardwareSave({cryptocurrency:17,ownedGpuIds:['vector_g1'],starterSelectionCompleted:true},7));const {api,el,store}=game;
  api.dev(true);api.start(8);assert.equal(api.get().flops,Infinity);
  api.dispatchSquad(true);assert.equal(api.get().flops,Infinity);
  assert.equal(api.purchaseSystemUpgrade('bus-width'),true);assert.equal(api.get().flops,Infinity);
  api.showMenu();const dev=el('context-developer').children.find(b=>b.id==='menu-dev-mode');dev.click();
  api.start(1);assert.equal(api.get().flops,150);api.dispatchSquad(true);assert.equal(api.get().flops,135);
  assert.equal(api.getHardwareProgress().cryptocurrency,17);
  assert.equal(JSON.parse(store.get(HARDWARE_SAVE)).cryptocurrency,17);
  assert.ok([...store.values()].every(value=>!String(value).includes('Infinity')));
});

test('audio sliders persist separately and apply master/SFX gain to synchronization', () => {
  const {api,el,store,audioPlays}=boot();api.openSettings('menu');
  el('vol-master').events.input({target:{value:'50'}});el('vol-sfx').events.input({target:{value:'40'}});
  assert.deepEqual(JSON.parse(store.get('kd_audio_settings_v1')),{version:1,master:50,music:100,sfx:40,muted:false});
  api.closeSettings();api.start(1);api.setMuted(false);api.dispatchSquad(false);
  const cue=audioPlays.find(a=>decodeURI(a.src).endsWith('Memory Sync Prompt.ogg'));closeTo(cue.volume,.48*.5*.4);
  assert.equal(boot(store).api.audio().sfx,40);
  api.setMuted(true);assert.equal(boot(store).api.audio().muted,true);
});

test('settings preserve collection, paused collection and temporary Hardware Lab menu context', () => {
  const {api,window}=unlocked();api.start(1);api.spawnCryptoToken(5,400,220);api.battlefield([]);api.endWaves();api.update();
  assert.equal(api.get().state,'collection');const before=api.crypto().ticks;
  api.openSettings('collection');for(let i=0;i<100;i++)api.update();assert.equal(api.crypto().ticks,before);
  api.closeSettings();assert.equal(api.get().state,'collection');
  api.pauseGame();api.openSettings('paused');api.closeSettings();assert.equal(api.get().state,'paused');api.resumeGame();assert.equal(api.get().state,'collection');
  api.showCampaign();api.openHardwareLab();window.keydown({key:'Escape',target:{},preventDefault(){}});
  api.openSettings('menu');api.closeSettings();window.keydown({key:'Escape',target:{},preventDefault(){}});
  assert.equal(api.get().state,'hardware');
});

test('audio preference corruption or denied writes never interrupts navigation or combat', () => {
  for(const saved of ['{bad','{"version":99}','{"version":1,"master":-5,"sfx":999,"music":"bad"}']) {
    const {api}=boot(new Map([['kd_audio_settings_v1',saved]]));
    assert.ok(api.audio().master>=0&&api.audio().master<=100);assert.ok(api.audio().sfx<=100);
    api.openSettings('menu');api.closeSettings();api.start(1);assert.equal(api.dispatchSquad(true),true);
  }
  const store=new Map();const {api}=boot(store);store.set=()=>{throw Error('blocked');};assert.doesNotThrow(()=>api.setMuted(true));
});

test('all integrated asset references match exact committed path casing and retain aliases', () => {
  const root=path.join(__dirname,'..');const assets=new Set(fs.readdirSync(path.join(root,'assets'),{recursive:true}).map(p=>'assets/'+p.replaceAll('\\','/')));
  for(const match of source.matchAll(/"(assets\/[^"\n]+)"/g))assert.ok(assets.has(match[1]),match[1]);
  for(const [named,alias] of [['scalarCore','tier1_move'],['rapidCore','tier2_move'],['vramBulwark','tier3_move'],['rayBomber','tier4_move'],['rayCore','tier5_move']]) {
    assert.deepEqual(fs.readFileSync(path.join(root,'assets/sprites',named+'.png')),fs.readFileSync(path.join(root,'assets/sprites',alias+'.png')));
  }
});


test('starter markup separates player navigation from contextual developer and hardware controls', () => {
  const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
  const starter=html.slice(html.indexOf('<div id="menu"'),html.indexOf('<div id="context-menu"'));
  assert.deepEqual([...starter.matchAll(/<button id="([^"]+)"/g)].map(m=>m[1]),['menu-play','menu-guide','menu-audio']);
  assert.doesNotMatch(starter,/menu-hardware|menu-dev-mode|menu-dev-resets|arcade-keys/);
  const contextual=html.slice(html.indexOf('<div id="context-menu"'),html.indexOf('<!-- Dedicated campaign'));
  assert.match(contextual,/modal-box pause-box/);assert.doesNotMatch(contextual,/pause-stats|CORE<br>BREACH|arcade-cores/);
});

test('context menus keep their background inert and restore both Guide and Settings origins', () => {
  const {api,el,window}=unlocked();
  const escape=()=>window.keydown({key:'Escape',target:{},preventDefault(){}});
  api.showCampaign();escape();
  assert.equal(el('menu').hidden,true);assert.equal(el('context-title').textContent,'CAMPAIGN MENU');
  assert.equal(el('campaign').hidden,false);assert.equal(el('campaign').inert,true);
  assert.equal(el('menu-hardware').hidden,false);assert.equal(el('context-campaign').hidden,true);
  el('context-guide').click();assert.equal(el('context-menu').inert,true);escape();
  assert.equal(el('context-menu').hidden,false);assert.equal(el('context-menu').inert,false);
  el('context-settings').click();assert.equal(api.get().state,'settings');escape();
  assert.equal(el('menu').hidden,true);el('context-return').click();assert.equal(api.get().state,'campaign');
  api.openHardwareLab();el('hardware-lab').scrollTop=247;escape();
  assert.equal(el('context-title').textContent,'HARDWARE LAB MENU');assert.equal(el('hardware-lab').inert,true);
  assert.equal(el('menu-hardware').hidden,true);assert.equal(el('context-campaign').hidden,false);
  el('context-settings').click();escape();escape();
  assert.equal(api.get().state,'hardware');assert.equal(el('hardware-lab').scrollTop,247);
  escape();el('context-campaign').click();assert.equal(api.get().state,'campaign');
  escape();el('context-quit').click();assert.equal(el('menu').hidden,false);assert.equal(el('context-menu').hidden,true);
  escape();assert.equal(api.get().state,'menu');assert.equal(api.navigation().menuReturnContext,null);
});

test('contextual developer toggle preserves return target and resets still require confirmation', () => {
  const {api,el,window}=unlocked();const escape=()=>window.keydown({key:'Escape',target:{},preventDefault(){}});
  api.showCampaign();escape();
  const context=plain(api.navigation().menuReturnContext),toggle=el('context-developer').children.find(b=>b.id==='menu-dev-mode');
  toggle.click();assert.equal(el('menu-dev-resets').hidden,false);assert.deepEqual(plain(api.navigation().menuReturnContext),context);
  el('menu-reset-campaign').click();assert.equal(api.get().state,'dev-reset');assert.equal(el('context-menu').inert,true);
  escape();assert.equal(api.get().state,'menu');assert.deepEqual(plain(api.navigation().menuReturnContext),context);
  toggle.click();assert.equal(el('menu-dev-resets').hidden,true);assert.equal(el('menu').hidden,true);
  escape();assert.equal(api.get().state,'campaign');
});


test('ordinary Lab menu returns preserve existing catalog nodes, equipment and scroll', () => {
  const {api,el,window}=unlocked();const escape=()=>window.keydown({key:'Escape',target:{},preventDefault(){}});
  api.showCampaign();api.openHardwareLab();el('hardware-lab').scrollTop=123;
  const catalog=el('hardware-catalog').children[0],hardware=plain(api.getHardwareProgress());
  escape();escape();
  assert.equal(el('hardware-catalog').children[0],catalog);
  assert.deepEqual(plain(api.getHardwareProgress()),hardware);assert.equal(el('hardware-lab').scrollTop,123);
  const fresh=boot();fresh.api.showCampaign();fresh.window.keydown({key:'Escape',target:{},preventDefault(){}});
  assert.equal(fresh.el('menu-hardware').disabled,true);assert.equal(fresh.el('menu').hidden,true);
});


test('each mobile unlock uses its canonical sprite and clears prior reward artwork', () => {
  const {api,el}=boot();const calls=[];
  el('reward-sprite').width=320;el('reward-sprite').height=160;
  el('reward-sprite').getContext().drawImage=(...args)=>calls.push(args);
  for(const [level,id,file] of [[1,'rapid-core','rapidCore'],[2,'vram-bulwark','vramBulwark'],[3,'raster-bomber','rayBomber'],[4,'ray-core','rayCore']]) {
    api.previewImage(id);api.start(level);api.triggerVictory();
    assert.equal(el('reward-sprite').dataset.unitId,id);assert.equal(el('reward-sprite').hidden,false);
    assert.equal(el('reward-placeholder').hidden,true);assert.equal(calls.at(-1)[0].src,'assets/sprites/'+file+'.png');
    const first=calls.at(-1);api.rewardFrame(8);const next=calls.at(-1);
    assert.equal(next[1]-first[1],100);assert.equal(next[3],80);assert.equal(next[4],60);
    assert.ok(Math.abs(next[7]/next[8]-80/60)<1e-10);assert.ok(next[7]<=312&&next[8]<=154);
    while(api.get().state==='reward')api.continueUnitReward();
  }
});

test('reward previews recover from loading failure without stale artwork or progression changes', () => {
  const {api,el}=boot();let clears=0;el('reward-sprite').getContext().clearRect=()=>clears++;
  api.start(1);api.triggerVictory();
  assert.equal(el('reward-sprite').hidden,true);assert.equal(el('reward-placeholder').hidden,false);
  api.previewImage('rapid-core');api.drawRewardUnitSprite();assert.equal(el('reward-sprite').hidden,false);
  api.previewImage('rapid-core',false);api.drawRewardUnitSprite();assert.equal(el('reward-sprite').hidden,true);
  assert.equal(el('reward-placeholder').hidden,false);assert.ok(clears>=3);
  api.previewImage('rapid-core');api.drawRewardUnitSprite();assert.equal(el('reward-placeholder').hidden,true);
  api.continueUnitReward();assert.equal(el('reward-art').hidden,true);assert.equal(el('reward-sprite').dataset.unitId,'');
  api.continueUnitReward();assert.equal(api.get().state,'victory');
});


test('incoming enemy sheets track current resolution, animate visually and retain fallbacks', () => {
  const {api,el}=boot();const context=el('board').getContext(),calls=[];context.drawImage=(...args)=>calls.push(args);
  const files={'8K':'8k_walk.png','4K':'4k_walk.png','2K':'2k_walk.png','1080p':'1080p_walk.png','720p':'720p_walk.png','WIREFRAME':'wireframe_walk.png'};
  const task=api.createWorkload('render-task',2,600,220,1,1,'8K');
  for(const [id,file] of Object.entries(files)) {
    assert.equal(api.getWorkloadLayer(task).id,id);api.enemySpriteTest(id);const before=plain(task);
    api.spriteFrame(0);api.drawRenderTask(task);const first=calls.at(-1);assert.ok(first[0].src.endsWith(file));
    api.spriteFrame(8);api.drawRenderTask(task);assert.equal(calls.at(-1)[1]-first[1],100);assert.deepEqual(plain(task),before);
    api.enemySpriteTest(id,false);const count=calls.length;assert.doesNotThrow(()=>api.drawRenderTask(task));assert.equal(calls.length,count);
    if(id!=='WIREFRAME'){const next={ '8K':300,'4K':180,'2K':108,'1080p':54,'720p':18 }[id];api.damageWorkload(task,task.hp-next);}
  }
});


test('large enemy resolution labels remain inside the first lane canvas edge', () => {
  const {api,el}=boot();api.enemySpriteTest('8K');const labels=[];
  el('board').getContext().fillText=(text,x,y)=>labels.push({text,y});
  const task=api.createWorkload('render-task',0,600,44,1,1,'8K');api.drawRenderTask(task);
  assert.equal(labels.at(-1).text,'8K');assert.ok(labels.at(-1).y+44>=10);
});


test('CPU HUD selects exact teammate damage thresholds without changing HP or mission hardware', () => {
  const {api,el}=boot();api.start(1);const calls=[];el('cpu-socket-art').getContext().drawImage=(...args)=>calls.push(args);
  for(const [hp,key] of [[100,'ok'],[61,'ok'],[60,'hurt'],[31,'hurt'],[30,'crit'],[0,'crit'],[100,'ok']]) {
    assert.equal(api.cpuSocketArtState(hp),key);assert.equal(api.cpuArtTest(hp,true),true);
    assert.ok(calls.at(-1)[0].src.endsWith('cpu_socket_'+key+'.png'));
    assert.equal(el('cpu-socket-art').dataset.damageState,key);
    assert.equal(api.get().socketHp,hp);
  }
});

test('CPU HUD missing assets use a safe fallback and recover without touching gameplay', () => {
  const {api,el}=boot();api.start(1);const before=plain(api.getHardwareProgress());
  for(const hp of [100,60,30]) {
    assert.equal(api.cpuArtTest(hp,false),false);assert.equal(api.get().socketHp,hp);
    assert.equal(api.cpuArtTest(hp,true),true);assert.equal(api.get().socketHp,hp);
  }
  assert.deepEqual(plain(api.getHardwareProgress()),before);
});
