
(() => {
  "use strict";
  const ENABLE_STATIONARY_UNITS = false;

  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const LANES = 5;
  const LANE_H = H / LANES;
  const SOCKET_X = 95;

  const HoverBoss = new Image();
  const RapidCore = new Image();
  const RayBomber = new Image();
  const RayCore = new Image();
  const ScalarCore = new Image();
  const SpiderBoss = new Image();
  const VramBulwark = new Image();

  HoverBoss.src = "assets/sprites/HoverBoss.png";
  RapidCore.src = "assets/sprites/rapidCore.png";
  RayBomber.src = "assets/sprites/rayBomber.png";
  RayCore.src = "assets/sprites/rayCore.png";
  ScalarCore.src = "assets/sprites/scalarCore.png";
  SpiderBoss.src = "assets/sprites/SpiderBoss.png";
  VramBulwark.src = "assets/sprites/vramBulwark.png";


  const fighterSprites = {
    "scalar-core": ScalarCore,
    "rapid-core": RapidCore,
    "vram-bulwark": VramBulwark,
    "raster-bomber": RayBomber,
    "ray-core": RayCore
  };
  const largeFighterSprites = new Set(["rapid-core", "raster-bomber", "ray-core"]);
  const SPRITE_FRAME_COUNT = 6;
  const SPRITE_SIZE_MULTIPLIER = 1.25;
  const spriteBounds = new WeakMap();

  function getSpriteBounds(image, cropTop, cropBottom) {
    const cached = spriteBounds.get(image);
    if (cached) return cached;

    const sheetWidth = image.naturalWidth;
    const top = Math.round(cropTop * image.naturalHeight);
    const height = Math.round(cropBottom * image.naturalHeight) - top;
    const frameWidth = Math.ceil(sheetWidth / SPRITE_FRAME_COUNT);
    const bounds = { left: 0, right: frameWidth, top, bottom: top + height, cropped: false };
    spriteBounds.set(image, bounds);
    if (height <= 0) return bounds;

    const sheet = document.createElement("canvas");
    sheet.width = sheetWidth;
    sheet.height = height;
    const sheetCtx = sheet.getContext("2d");
    if (!sheetCtx) return bounds;

    let pixels;
    try {
      sheetCtx.drawImage(image, 0, -top);
      pixels = sheetCtx.getImageData(0, 0, sheetWidth, height).data;
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
      return bounds;
    }

    // Use the same visible bounds in every frame to keep the animation steady.
    let left = frameWidth;
    let right = 0;
    let firstRow = height;
    let lastRow = 0;
    for (let index = 0; index < SPRITE_FRAME_COUNT; index++) {
      const start = Math.round(index * sheetWidth / SPRITE_FRAME_COUNT);
      const end = Math.round((index + 1) * sheetWidth / SPRITE_FRAME_COUNT);
      for (let y = 0; y < height; y++) {
        for (let x = start; x < end; x++) {
          if (!pixels[(y * sheetWidth + x) * 4 + 3]) continue;
          left = Math.min(left, x - start);
          right = Math.max(right, x - start + 1);
          firstRow = Math.min(firstRow, y);
          lastRow = Math.max(lastRow, y + 1);
        }
      }
    }
    if (right > left) {
      Object.assign(bounds, { left, right, top: top + firstRow, bottom: top + lastRow, cropped: true });
    }
    return bounds;
  }

  function drawSpriteFrame(image, {
    maxWidth, maxHeight = Infinity, sizeScale = 1, ticksPerFrame = 8,
    cropTop = 0, cropBottom = 1, anchorX = 0.5, offsetY = 0,
    targetCtx = ctx, animFrame = frame
  }) {
    if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return null;

    const index = Math.floor(animFrame / ticksPerFrame) % SPRITE_FRAME_COUNT;
    const frameLeft = Math.round(index * image.naturalWidth / SPRITE_FRAME_COUNT);
    const frameRight = Math.round((index + 1) * image.naturalWidth / SPRITE_FRAME_COUNT);
    const bounds = cropTop === 0 && cropBottom === 1 ? getGuideSpriteBounds(image) : getSpriteBounds(image, cropTop, cropBottom);
    const left = frameLeft + bounds.left;
    const right = Math.min(frameLeft + bounds.right, frameRight);
    const { top, bottom } = bounds;
    const sourceWidth = right - left;
    const sourceHeight = bottom - top;
    if (sourceWidth <= 0 || sourceHeight <= 0) return null;

    const scale = sizeScale * Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight);
    const width = sourceWidth * scale;
    const height = sourceHeight * scale;
    targetCtx.save();
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.drawImage(image, left, top, sourceWidth, sourceHeight,
      -width * anchorX, -height / 2 + offsetY, width, height);
    targetCtx.restore();
    return { width, height };
  }

  let guideAnimFrame = 0;

  const guideSpriteBounds = new WeakMap();

  function getGuideSpriteBounds(image) {
    const cached = guideSpriteBounds.get(image);
    if (cached) return cached;

    const sheetWidth = image.naturalWidth;
    const height = image.naturalHeight;
    const frameWidth = Math.ceil(sheetWidth / SPRITE_FRAME_COUNT);
    const bounds = { left: 0, right: frameWidth, top: 0, bottom: height, cropped: false };
    guideSpriteBounds.set(image, bounds);
    if (height <= 0 || sheetWidth <= 0) return bounds;

    const sheet = document.createElement("canvas");
    sheet.width = sheetWidth;
    sheet.height = height;
    const sheetCtx = sheet.getContext("2d");
    if (!sheetCtx) return bounds;

    let pixels;
    try {
      sheetCtx.drawImage(image, 0, 0);
      pixels = sheetCtx.getImageData(0, 0, sheetWidth, height).data;
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
      return bounds;
    }

    const ALPHA_MIN = 80;
    const isSolid = (x, y, start, end) =>
      x >= start && x < end && y >= 0 && y < height && pixels[(y * sheetWidth + x) * 4 + 3] >= ALPHA_MIN;

    let left = frameWidth;
    let right = 0;
    let firstRow = height;
    let lastRow = 0;

    for (let index = 0; index < SPRITE_FRAME_COUNT; index++) {
      const start = Math.round(index * sheetWidth / SPRITE_FRAME_COUNT);
      const end = Math.round((index + 1) * sheetWidth / SPRITE_FRAME_COUNT);
      for (let y = 0; y < height; y++) {
        for (let x = start; x < end; x++) {
          if (!isSolid(x, y, start, end)) continue;
          const connected =
            isSolid(x - 1, y, start, end) || isSolid(x + 1, y, start, end) ||
            isSolid(x, y - 1, start, end) || isSolid(x, y + 1, start, end);
          if (!connected) continue;
          left = Math.min(left, x - start);
          right = Math.max(right, x - start + 1);
          firstRow = Math.min(firstRow, y);
          lastRow = Math.max(lastRow, y + 1);
        }
      }
    }

    if (right > left && lastRow > firstRow) {
      Object.assign(bounds, { left, right, top: firstRow, bottom: lastRow, cropped: true });
    }
    return bounds;
  }

  function drawGuideUnitSprites() {
    const coresPane = document.querySelector('.guide-pane[data-guide-pane="cores"]');
    if (!coresPane || !coresPane.classList.contains("active")) return;

    document.querySelectorAll(".guide-unit-canvas").forEach(unitCanvas => {
      const unitId = unitCanvas.dataset.guideUnit;
      drawUnitPreview(unitCanvas, unitId, guideAnimFrame);
    });
  }

  // Shared Guide/reward preview: one cropped frame, centered with sharp pixels.
  function drawUnitPreview(unitCanvas, unitId, animationFrame, fitOnly = false) {
    const image = fighterSprites[unitId];
    const unitCtx = unitCanvas.getContext("2d");
    if (!unitCtx) return false;

    unitCtx.clearRect(0, 0, unitCanvas.width, unitCanvas.height);
    if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return false;

    const index = Math.floor(animationFrame / 8) % SPRITE_FRAME_COUNT;
    const frameLeft = Math.round(index * image.naturalWidth / SPRITE_FRAME_COUNT);
    const frameRight = Math.round((index + 1) * image.naturalWidth / SPRITE_FRAME_COUNT);
    const bounds = getGuideSpriteBounds(image);
    const left = frameLeft + bounds.left;
    const right = Math.min(frameLeft + bounds.right, frameRight);
    const sourceWidth = right - left;
    const sourceHeight = bounds.bottom - bounds.top;
    if (sourceWidth <= 0 || sourceHeight <= 0) return false;

    const maxWidth = unitCanvas.width - 8;
    const maxHeight = unitCanvas.height - 6;
    const uncroppedScale = largeFighterSprites.has(unitId) ? 2.6 : 1.8;
    const sizeScale = bounds.cropped || fitOnly ? 1 : uncroppedScale;
    const scale = sizeScale * Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight);
    const width = sourceWidth * scale;
    const height = sourceHeight * scale;

    unitCtx.save();
    unitCtx.imageSmoothingEnabled = false;
    unitCtx.translate(unitCanvas.width / 2, unitCanvas.height / 2);
    unitCtx.drawImage(
      image,
      left, bounds.top, sourceWidth, sourceHeight,
      -width / 2, -height / 2, width, height
    );
    unitCtx.restore();
    return true;
  }

  let rewardAnimFrame = 0;
  function drawRewardUnitSprite() {
    const preview = $("reward-sprite");
    const reward = pendingRewards[0];
    const unitId = reward?.type === "unit" ? reward.unitId : null;
    preview.dataset.unitId = unitId || "";
    const rendered = drawUnitPreview(preview, unitId, rewardAnimFrame, true);
    preview.hidden = !rendered;
    $("reward-placeholder").hidden = rendered;
    return rendered;
  }

  // Hardware Fighter Tiers (Visual & Architectural Evolution)
  const TIERS = [
    {
      id: 0,
      name: "Tier 1: Scalar CPU",
      arch: "SISD (1 Thread)",
      desc: "Wireframe stick thread. Immune to divergence, weak vs swarms.",
      unlocked: true,
      cost: 0,
      upgCost: 60,
      level: 1,
      bwCost: 12,
      hp: 85,
      dmg: 24,
      speed: 1.35,
      range: 28,
      rate: 28
    },
    {
      id: 1,
      name: "Tier 2: SIMD Vector",
      arch: "Vector Array (4 Wide)",
      desc: "4 flat-shaded ALU soldiers marching in sync. Cleaves small packs.",
      unlocked: false,
      cost: 120,
      upgCost: 90,
      level: 1,
      bwCost: 22,
      hp: 150,
      dmg: 45,
      speed: 1.15,
      range: 40,
      rate: 30
    },
    {
      id: 2,
      name: "Tier 3: GPU Warp",
      arch: "SIMT (32-Thread Phalanx)",
      desc: "32 lockstep knights. Shreds uniform waves; SERIALIZES (1 branch, 50% DMG) on mixed!",
      unlocked: false,
      cost: 240,
      upgCost: 140,
      level: 1,
      bwCost: 35,
      hp: 290,
      dmg: 95,
      speed: 1.0,
      range: 65,
      rate: 25
    },
    {
      id: 3,
      name: "Tier 4: Tensor Mech",
      arch: "4x4 Matrix MMA Core",
      desc: "Armored matrix juggernaut. Obliterates entire 2D grids without stalling.",
      unlocked: false,
      cost: 450,
      upgCost: 220,
      level: 1,
      bwCost: 50,
      hp: 560,
      dmg: 210,
      speed: 0.85,
      range: 85,
      rate: 38
    }
  ];

  // Snapshot of starting tier values so a new run fully resets upgrades
  const TIER_BASE = TIERS.map(t => ({ upgCost: t.upgCost }));

  // Enemy speed scaling: +8% per wave, capped at 2.2x
  const SPEED_PER_WAVE = 0.08;
  const SPEED_CAP = 2.2;
  function enemySpeedMult(w = wave) {
    return Math.min(SPEED_CAP, 1 + (w - 1) * SPEED_PER_WAVE);
  }

  // Game State: "menu" | "campaign" | "play" | "paused" | "guide" | "settings" | "over" | "victory" | "reward"
  let state = "menu";
  const PASSIVE_FLOPS_INTERVAL_MS = 3000;
  const PASSIVE_FLOPS_AMOUNT = 5;
  let passiveElapsedMs = 0;
  let passiveLastTime = performance.now();

  function updatePassiveFlops(now = performance.now()) {
    const elapsed = Math.max(0, now - passiveLastTime);
    passiveLastTime = Math.max(passiveLastTime, now);
    if (state !== "play") return;
    for (const generator of fighters) {
      if (!ENABLE_STATIONARY_UNITS || generator.unitId !== COMPUTE_GENERATOR.id || generator.hp <= 0) continue;
      generator.incomeElapsedMs += elapsed;
      const cycles = Math.floor((generator.incomeElapsedMs + 1e-7) / COMPUTE_GENERATOR.incomeIntervalMs);
      if (!cycles) continue;
      generator.incomeElapsedMs = Math.max(0, generator.incomeElapsedMs - cycles * COMPUTE_GENERATOR.incomeIntervalMs);
      const earned = cycles * COMPUTE_GENERATOR.incomeAmount;
      flops += earned;
      if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) generator.incomePulseUntil = frame + 18;
      const socketPosition = installationSockets.find(s => s.id === generator.socketId)?.position ?? 1;
      addFloater(`+${earned} FLOPS`, generator.x, generator.y + (socketPosition - 1) * 18, "#77e7a2");
      floaters.at(-1).generatorEffect = true;
      floaters.at(-1).generatorPosition = socketPosition;
      updateHud();
    }
    passiveElapsedMs += elapsed;
    const payouts = Math.floor(passiveElapsedMs / PASSIVE_FLOPS_INTERVAL_MS);
    if (!payouts) return;
    passiveElapsedMs -= payouts * PASSIVE_FLOPS_INTERVAL_MS;
    const income = payouts * PASSIVE_FLOPS_AMOUNT;
    flops += income;
    addFloater(`IDLE COMPUTE // +${income} FLOPS`, SOCKET_X + 130, 24, "#00f2fe");
    updateHud();
  }

  function setGameState(next) {
    // Settle only time spent in the old state, even between animation frames.
    updatePassiveFlops();
    state = next;
  }
  let guideReturn = "menu"; // where closing the guide sends you
  let menuReturnContext = null; // Temporary Escape navigation; never persisted.
  let muted = false;
  const AUDIO_SETTINGS_KEY = "kd_audio_settings_v1";
  let settingsReturn = "menu";
  let lastVolumePreviewAt = 0;

  function loadAudioSettings() {
    const fallback = { master: 100, music: 100, sfx: 100, muted: false };
    try {
      const saved = JSON.parse(localStorage.getItem(AUDIO_SETTINGS_KEY));
      if (!saved || saved.version !== 1) return fallback;
      const clamp = (v) => Number.isFinite(Number(v)) ? Math.max(0, Math.min(100, Math.round(Number(v)))) : 100;
      return {
        master: clamp(saved.master),
        music: clamp(saved.music),
        sfx: clamp(saved.sfx),
        muted: Boolean(saved.muted)
      };
    } catch {
      return fallback;
    }
  }

  let audioSettings = loadAudioSettings();
  muted = audioSettings.muted;

  function saveAudioSettings() {
    try {
      localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify({ version: 1, ...audioSettings }));
    } catch { /* ignore */ }
  }

  function getSfxGain() {
    return muted ? 0 : (audioSettings.master / 100) * (audioSettings.sfx / 100);
  }

  function getMusicGain() {
    return muted ? 0 : (audioSettings.master / 100) * (audioSettings.music / 100);
  }
  let actx = null;
  let socketHp = 100;
  let flops = 150;
  let activeLane = 0;
  let selectedTier = 0;
  let selectedCampaignUnitId = "scalar-core";

  // Bandwidth & Spawner State
  let bwCurrent = 0;
  let bwMax = 100;
  let bwRecovery = 0.16;
  let bwStalled = false;

  let spawnTimer = 0;
  let autoDispatchEnabled = true;
  let spawnInterval = 175; // Frames between auto-spawns
  const SHARED_MEM_COST = 140;
  let laneCached = Array(LANES).fill(false);
  const COALESCE_WINDOW = 60; // 1.0 second at 60 FPS
  const COALESCE_BW_MULT = 0.5; // 50% VRAM Bandwidth discount
  let laneCoalesceTimer = Array(LANES).fill(0);
  let bossSpawned = false;
  const TIER_HEAT_COST = [2, 6, 16, 28];
  let heatCurrent = 0;
  let heatMax = 100;
  let heatCooling = 0.16;
  const BASE_HEAT_COOLING = 0.16;
  let missionHardware = Object.freeze({ id: null, name: "Baseline", computeBonus: 0, bandwidthBonus: 0, coolingBonus: 0 });
  function captureMissionHardware() {
    const gpu = hardwareSaveProtected ? null : getEquippedGpu();
    const equipped = gpu && isGpuOwned(gpu.id) ? gpu : null;
    missionHardware = Object.freeze({ id: equipped?.id || null, name: equipped?.name || "Baseline",
      computeBonus: equipped?.computeBonus || 0, bandwidthBonus: equipped?.bandwidthBonus || 0, coolingBonus: equipped?.coolingBonus || 0 });
    renderMotherboardHardware();
  }
  function recalculateMissionPerformance() {
    const cfg = getActiveConfig(), thermalLevel = runUpgradeLevels["thermal-management"] || 0;
    bwMax = cfg.startingBandwidth * (1 + missionHardware.bandwidthBonus) + upgradeValue("bus-width");
    bwRecovery = cfg.bandwidthRecovery * (1 + missionHardware.bandwidthBonus);
    heatMax = 100 + 35 * thermalLevel;
    heatCooling = coolingForUpgradeLevel(thermalLevel);
  }
  function coolingForUpgradeLevel(level) {
    return BASE_HEAT_COOLING * (1 + (getActiveConfig().mechanics.thermal ? missionHardware.coolingBonus : 0)) + 0.09 * level;
  }
  function effectiveFriendlyDamage(baseDamage) { return baseDamage * (1 + missionHardware.computeBonus); }
  function displayPerformanceValue(value) { return Math.round((value + Number.EPSILON * value) * 100) / 100; }
  function dealFriendlyDamage(target, baseDamage) { damageWorkload(target, effectiveFriendlyDamage(baseDamage)); }
  let thermalThrottled = false;

  // Wave & Entities
  let wave = 1;
  let waveTimer = 0;
  let waveSpawningDone = false;
  let frame = 0;
  let fighters = [];
  let enemies = [];
  let projectiles = [];
  let floaters = [];
  let particles = [];

  // Canonical display order: append later unlocks so existing cards keep their slots.
  // Definitions are immutable base data; only levels belong to the current run.
  const SYSTEM_UPGRADES = [
    { id: "bus-width", unlockAfter: 0, category: "CAPACITY", why: "Hold more deployment demand before stalling.", name: "VRAM BUS WIDTH", description: "Expand deployment capacity", values: [0,25,50,75], effect: value => `${displayPerformanceValue(getActiveConfig().startingBandwidth * (1 + missionHardware.bandwidthBonus) + value)} maximum BW` },
    { id: "memory-compression", unlockAfter: 1, category: "BANDWIDTH EFFICIENCY", why: "Deploy cores with less bandwidth demand.", name: "MEMORY COMPRESSION", description: "Reduce core bandwidth costs", values: [0,10,20,30], effect: value => value === 0 ? "0% BW reduction" : `-${value}% deployment BW` },
    { id: "warp-scheduler", unlockAfter: 3, category: "AUTOMATIC DISPATCH", why: "Send automatic reinforcements more frequently.", name: "WARP SCHEDULER", description: "Accelerate automatic dispatch", values: [0,10,20,30], effect: value => `+${value}% auto dispatch rate` },
    { id: "compute-optimization", unlockAfter: 4, category: "FLOPS EFFICIENCY", why: "Reserve more FLOPS for reinforcements and upgrades.", name: "COMPUTE OPTIMIZATION", description: "Reduce deployment compute cost", values: [0,10,20,30], effect: value => `${value === 0 ? "" : "-"}${value}% deployment FLOPS` },
    { id: "core-overclock", unlockAfter: 5, category: "COMBAT THROUGHPUT", why: "Process workloads faster with existing cores.", name: "CORE OVERCLOCK", description: "Accelerate core attack cycles", values: [0,8,16,24], effect: value => `+${value}% attack rate` },
    { id: "thermal-management", unlockAfter: 7, category: "THERMAL CONTROL", why: "Sustain processing performance with better cooling.", name: "THERMAL MANAGEMENT", description: "Increase heat capacity and cooling", values: [0,1,2,3], costs: [160,248,384], effect: level => `${100 + 35 * level} heat / ${Number(coolingForUpgradeLevel(level).toFixed(3))} cool/tick` }
  ].map(definition => Object.freeze({ ...definition, maxLevel: 3, costs: Object.freeze(definition.costs || [100,175,275]), values: Object.freeze(definition.values) }));
  let runUpgradeLevels = {};
  const upgradeCards = new Map();
  function upgradeValue(id) {
    const definition = SYSTEM_UPGRADES.find(item => item.id === id);
    return definition.values[runUpgradeLevels[id] || 0];
  }
  function availableSystemUpgrades() {
    const owned = getUnlockedSystemUpgrades();
    return SYSTEM_UPGRADES.filter(item => (getActiveConfig().systemUpgrades || []).includes(item.id) &&
      (activeCampaignLevelId === null || owned.some(upgrade => upgrade.id === item.id)));
  }
  function effectiveBandwidthCost(unit, coalesced = false) {
    return Math.max(1, Math.round(unit.bwCost * (1 - upgradeValue("memory-compression") / 100) * (coalesced ? COALESCE_BW_MULT : 1)));
  }
  function manualBandwidthCost(unit) {
    const target = unit.stationary ? hoveredInstallationSocket() : null;
    const lane = unit.stationary ? target?.lane : activeLane;
    return effectiveBandwidthCost(unit, lane !== undefined && getActiveConfig().mechanics.coalescing && laneCoalesceTimer[lane] > 0);
  }
  function updateManualCostCards() {
    const selected = activeCampaignLevelId !== null
      ? campaignUnits.find(unit => unit.id === selectedCampaignUnitId) : TIERS[selectedTier];
    const dispatch = $("btn-dispatch");
    const sync = state === "play" && selected && !selected.stationary &&
      getActiveConfig().mechanics.coalescing && laneCoalesceTimer[activeLane] > 0;
    dispatch.classList.toggle("coalescing", !!sync);
    dispatch.textContent = sync ? "Dispatch Now [Space]" : "Dispatch [Space]";
    $("dispatch-cost").textContent = selected && !selected.stationary
      ? sync ? `MANUAL BW // ${effectiveBandwidthCost(selected)} → ${manualBandwidthCost(selected)}`
        : `MANUAL BW // ${manualBandwidthCost(selected)}` : "";
    for (const card of tierCardsEl.children) {
      const campaign = activeCampaignLevelId !== null;
      const unit = campaign ? campaignUnits.find(unit => unit.id === card.dataset.unitId) : TIERS[card.dataset.tierIndex];
      if (!unit) continue;
      const specs = card.querySelector(".specs");
      const mult = campaign ? 1 : 1 + (unit.level - 1) * 0.25;
      const text = campaign ? `FLOPS // ${effectiveFlopsCost(unit)} · BW // ${manualBandwidthCost(unit)}`
        : `DMG:${Number(effectiveFriendlyDamage(unit.dmg * mult).toFixed(2))} | HP:${Math.round(unit.hp * mult)} | BW:${manualBandwidthCost(unit)}`;
      if (specs.textContent !== text) specs.textContent = text;
    }
  }
  function effectiveFlopsCost(unit) {
    // Campaign deployment costs use the same rounding for cards, manual and auto dispatch.
    const base = unit.flopsCost || 0;
    return base === 0 ? 0 : Math.max(1, Math.round(base * (1 - upgradeValue("compute-optimization") / 100)));
  }
  function effectiveAttackRate(fighter) {
    let rate = fighter.rate;
    if (getActiveConfig().mechanics.sharedMemory && laneCached[fighter.lane] && fighter.tier === 2) {
      rate = Math.max(8, Math.round(rate * 0.65));
    }
    return rate / (1 + upgradeValue("core-overclock") / 100) / (thermalThrottled ? 0.7 : 1);
  }
  function renderSystemUpgrades() {
    const container = document.getElementById("system-upgrades");
    container.replaceChildren(); upgradeCards.clear();
    SYSTEM_UPGRADES.forEach(definition => {
      const card = document.createElement("button");
      card.type = "button"; card.dataset.upgradeId = definition.id;
      card.addEventListener("click", () => purchaseSystemUpgrade(definition.id));
      container.appendChild(card); upgradeCards.set(definition.id, card);
    });
    updateSystemUpgradeCards();
  }
  function updateSystemUpgradeCards() {
    const available = new Set(availableSystemUpgrades().map(item => item.id));
    for (const definition of SYSTEM_UPGRADES) {
      const card = upgradeCards.get(definition.id);
      if (!card) continue;
      if (!available.has(definition.id)) {
        card.disabled = true;
        card.className = "upg-btn system-upgrade locked";
        card.title = "Unavailable in this mission";
        const markup = `<strong>${definition.name}</strong><span class="upgrade-level">LOCKED</span><span>Unlocks later in campaign</span>`;
        if (card.innerHTML !== markup) card.innerHTML = markup;
        continue;
      }
      const level = runUpgradeLevels[definition.id] || 0;
      const maxed = level === definition.maxLevel;
      const affordable = flops >= definition.costs[level];
      const status = maxed ? "maxed" : affordable ? "available" : "unaffordable";
      card.disabled = state !== "play" || maxed || !affordable;
      card.className = `upg-btn system-upgrade ${status}`;
      card.title = maxed ? "Maximum level" : affordable ? "Purchase next level" : "Insufficient FLOPS for next level";
      const markup = `<strong>${definition.name}</strong><span class="upgrade-level">LV ${level} / ${definition.maxLevel}</span><span>CURRENT: ${definition.effect(upgradeValue(definition.id))}</span>${maxed ? '<span class="cost">MAX LEVEL</span>' : `<span>NEXT: ${definition.effect(definition.values[level + 1])}</span><span class="cost">COST // ${definition.costs[level]} FLOPS</span>`}`;
      // Avoid replacing DOM at 60 Hz; preserve focus on the purchase button.
      if (card.innerHTML !== markup) card.innerHTML = markup;
    }
  }
  function purchaseSystemUpgrade(id) {
    const definition = availableSystemUpgrades().find(item => item.id === id);
    if (state !== "play" || !definition) return false;
    const level = runUpgradeLevels[id] || 0;
    if (level >= definition.maxLevel || flops < definition.costs[level]) return false;
    flops -= definition.costs[level];
    runUpgradeLevels[id] = level + 1;
    recalculateMissionPerformance();
    if (id === "thermal-management") {
      heatCurrent = Math.max(0, heatCurrent - 25);
      if (thermalThrottled && heatCurrent <= heatMax * 0.45) {
        thermalThrottled = false;
        $("thermal-banner").hidden = true;
      }
    }
    spawnInterval = 175 / (1 + upgradeValue("warp-scheduler") / 100);
    renderTierCards(); updateHud();
    playSfx("uiClick");
    return true;
  }

  const DEFAULT_PACING = Object.freeze({
    friendlyMovement: 0.65, workloadMovement: 0.70,
    waveDuration: 900, transition: 90, batchBase: 230, batchPerWave: 12, batchMinimum: 95
  });
  function pacing() { return { ...DEFAULT_PACING, ...getActiveConfig().pacing }; }

  const GPU_CONCEPTS = {
    resolution: {
      title: "IMAGE RESOLUTION",
      tip: () => "Protect the CPU by processing incoming workloads. Keep Auto Dispatch ON for a steady supply of Scalar Cores; it supplements manual deployment and does not replace it. Use Dispatch or Space for additional cores. During the cyan sync cue, dispatch manually on that channel for reduced bandwidth cost.",
      explanation: "Resolution describes the number of pixels in an image. Higher resolutions generally contain more pixel data for a GPU to process.",
      whyItMatters: "Rendering more pixels can require more GPU work and memory bandwidth.",
      gameplayConnection: "In this game, 8K > 4K > 2K > 1080p > 720p > WIREFRAME represents decreasing processing complexity. Real GPUs do not normally process images by repeatedly lowering resolution this way."
    },
    "memory-bandwidth": {
      title: "MEMORY BANDWIDTH",
      explanation: "Memory bandwidth describes how quickly data can move between GPU memory and the GPU's processing hardware.",
      whyItMatters: "Powerful compute hardware can still lose performance when data cannot arrive quickly enough.",
      gameplayConnection: "A full bus stalls dispatch until usage falls to 25% of capacity. Marching cores and recovering bandwidth usage are gameplay abstractions.",
      tip: () => {
        const available = availableSystemUpgrades().map(item => item.id);
        const options = [];
        if (available.includes("bus-width")) options.push("increase VRAM Bus Width");
        if (available.includes("memory-compression")) options.push("reduce deployment costs with Memory Compression");
        return [...options, "reduce deployment pressure"].join("; ") + ".";
      }
    }
  };
  GPU_CONCEPTS.cryptojacking = {
    title: "CRYPTOJACKING",
    explanation: "Cryptojacking is malware that secretly uses someone else's GPU or CPU to mine cryptocurrency. GPUs are targeted because thousands of parallel cores can run the same hashing math very fast.",
    whyItMatters: "A hijacked GPU runs hot, draws extra power and leaves less compute for the work you actually want done. Unexplained high GPU usage is a common sign of it.",
    gameplayConnection: "The Cryptojacker rig spans every channel, so cores in any channel can hit it. Watch for red channel warnings (Hash Hammer), rig drops and rolling orbs: block a Thermal Spike with a VRAM Bulwark and a Memory Leak with a Raster Bomber. When the rig overheats, its core is exposed and takes double damage.",
    tip: () => "Spread cores across channels, hold off dispatching into a flashing channel, and keep a Bulwark and a Bomber ready for orbs."
  };
  const CONCEPTS_KEY = "kd_gpu_concepts_v1";
  function loadViewedConcepts() {
    try {
      const saved = JSON.parse(localStorage.getItem(CONCEPTS_KEY));
      return new Set(saved?.version === 1 && Array.isArray(saved.viewed)
        ? saved.viewed.filter(id => Object.hasOwn(GPU_CONCEPTS, id)) : []);
    } catch { return new Set(); }
  }
  let viewedConcepts = loadViewedConcepts();
  let conceptQueue = [];
  let activeConcept = null;
  let rewardReturn = "campaign";
  function queueConcept(id) {
    if ((id === "resolution" && activeCampaignLevelId === null) || !Object.hasOwn(GPU_CONCEPTS, id) || viewedConcepts.has(id) || conceptQueue.includes(id) || activeConcept === id) return;
    conceptQueue.push(id);
  }
  function showQueuedConcept() {
    if (state !== "play" || !conceptQueue.length) return false;
    activeConcept = conceptQueue.shift();
    const concept = GPU_CONCEPTS[activeConcept];
    setGameState("concept");
    $("concept-title").textContent = `GPU CONCEPT // ${concept.title}`;
    $("concept-explanation").textContent = concept.explanation;
    $("concept-why").textContent = concept.whyItMatters;
    $("concept-gameplay").textContent = concept.gameplayConnection;
    $("concept-tip-section").hidden = !concept.tip;
    $("concept-tip").textContent = concept.tip ? concept.tip() : "";
    $("concept-storage").textContent = "";
    show($("gpu-concept")); $("concept-continue").focus();
    return true;
  }
  function closeConcept() {
    if (state !== "concept") return;
    viewedConcepts.add(activeConcept);
    try { localStorage.setItem(CONCEPTS_KEY, JSON.stringify({ version: 1, viewed: [...viewedConcepts] })); } catch { /* Session-only viewing still works. */ }
    activeConcept = null; hide($("gpu-concept")); setGameState("play");
    syncGameplayInput();
    if (document.hidden) pauseGame();
    else if (!showQueuedConcept()) $("btn-pause").focus();
  }
  function resetViewedConcepts() {
    if (!campaignDev) return false;
    viewedConcepts.clear(); conceptQueue = [];
    try { localStorage.setItem(CONCEPTS_KEY, JSON.stringify({ version: 1, viewed: [] })); } catch { /* Session-only reset. */ }
    if (bwStalled) queueConcept("memory-bandwidth");
    return true;
  }
  let devResetKind = null;
  let devResetReturn = "menu";
  function requestDevReset(kind) {
    if (!campaignDev || !["menu", "paused", "campaign"].includes(state) || !["campaign", "concepts"].includes(kind)) return;
    devResetKind = kind; devResetReturn = state;
    setGameState("dev-reset");
    $("dev-reset-title").textContent = kind === "campaign" ? "RESET CAMPAIGN PROGRESS?" : "RESET GPU CONCEPTS?";
    $("dev-reset-description").textContent = kind === "campaign"
      ? "Development only: reset cleared missions, earned cores and System Upgrade unlocks. Best wave, GPU concepts and preferences stay intact."
      : "Development only: clear viewed GPU concepts. Campaign progress, earned cores, best wave and preferences stay intact.";
    show($("dev-reset-dialog")); $("dev-reset-cancel").focus();
  }
  function cancelDevReset() {
    if (state !== "dev-reset") return;
    hide($("dev-reset-dialog")); setGameState(devResetReturn); devResetKind = null;
    syncGameplayInput();
    (state === "paused" ? $("pause-resume") : state === "campaign" ? $("campaign-title") : menuReturnContext ? $("context-return") : $("menu-play")).focus();
  }
  function confirmDevReset() {
    if (!campaignDev || state !== "dev-reset" || !devResetKind) return;
    const temporaryMenu = menuReturnContext !== null;
    if (devResetKind === "campaign") {
      if (temporaryMenu) menuReturnContext = { screen: "campaign", sector: 1, selected: 1 };
      else clearMenuReturnContext();
      campaignProgress = { version: 1, completedLevels: [], highestUnlockedLevel: 1 };
      unlockedCampaignUnitIds.clear();
      campaignUnits.filter(unit => unit.starting).forEach(unit => unlockedCampaignUnitIds.add(unit.id));
      pendingRewards = []; rewardReturn = "campaign";
      facilityActivationPending = false;
      try { localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(campaignProgress)); campaignStorageAvailable = true; }
      catch { campaignStorageAvailable = false; }
      saveCampaignUnits();
      resetHardwareProgress();
      activeCampaignLevelId = null; selectedCampaignLevelId = 1; campaignSector = 1;
    } else resetViewedConcepts();
    devResetKind = null; conceptQueue = []; activeConcept = null;
    fighters = []; enemies = []; projectiles = []; particles = []; floaters = [];
    hide($("dev-reset-dialog"));
    if (temporaryMenu) {
      if (menuReturnContext.screen === "campaign") { hide($("hardware-lab")); renderCampaign(); }
      showMenu(true);
    }
    else returnToCampaign();
  }

  function nextCampaignLevel() {
    const index = campaignLevels.findIndex(level => level.id === activeCampaignLevelId);
    return index >= 0 ? campaignLevels[index + 1] : null;
  }
  function replayCampaignLevel() {
    if (state !== "victory" || !campaignLevels.some(level => level.id === activeCampaignLevelId)) return;
    selectedCampaignLevelId = activeCampaignLevelId;
    launchCampaignLevel(activeCampaignLevelId);
  }

  // Web Audio Synthesizer
  function playTone(freq, dur, type = "square", vol = 0.04, slide = 0) {
    const scaledVol = vol * getSfxGain();
    if (muted || scaledVol <= 0.0001) return;
    if (!actx) {
      try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    }
    if (actx.state === "suspended") actx.resume();
    const now = actx.currentTime;
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, now + dur);
    gain.gain.setValueAtTime(scaledVol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(actx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  const SFX_FILES = {
    lane0: "assets/audio/Level Sounds/BUS lanes/Lane 1.ogg",
    lane1: "assets/audio/Level Sounds/BUS lanes/Lane 2.ogg",
    lane2: "assets/audio/Level Sounds/BUS lanes/Lane 3.ogg",
    lane3: "assets/audio/Level Sounds/BUS lanes/Lane 4.ogg",
    lane4: "assets/audio/Level Sounds/BUS lanes/Lane 5.ogg",
    "scalar-core": "assets/audio/Units/Scalar Core.ogg",
    "rapid-core": "assets/audio/Units/Rapid Fire.ogg",
    "vram-bulwark": "assets/audio/Units/Bulwark.ogg",
    "raster-bomber": "assets/audio/Units/Raster Bomber.ogg",
    "ray-core": "assets/audio/Units/Ray Core PEWW.ogg",
    bandwidthUnlocked: "assets/audio/Level Sounds/Bandwidth Unlocked.ogg",
    flopsEarned: "assets/audio/Level Sounds/Flops Earned.ogg",
    gameOver: "assets/audio/Level Sounds/Level Game Over Sound.ogg",
    baseDamage: "assets/audio/Level Sounds/Main Base Damage Taken.ogg",
    manualDispatch: "assets/audio/Level Sounds/Manual Dispatch.ogg",
    maxBandwidth: "assets/audio/Level Sounds/Max Bandwidth Reached.wav",
    memorySyncPrompt: "assets/audio/Level Sounds/Memory Sync Prompt.ogg",
    uiHover: "assets/audio/UI Sounds/Hover Over Effect.ogg",
    uiClick: "assets/audio/UI Sounds/Good clack.ogg",
    altPlay: "assets/audio/UI Sounds/Alternative Play!.ogg",
    screenChange: "assets/audio/UI Sounds/Simple Screen Change Button.ogg",
    guideClack: "assets/audio/Guide Sounds/Better Keyboard Clack.ogg"
  };

  const SFX_CONFIG = {
    lane0: { volume: 0.25, cooldownMs: 40, pool: 2 },
    lane1: { volume: 0.25, cooldownMs: 40, pool: 2 },
    lane2: { volume: 0.25, cooldownMs: 40, pool: 2 },
    lane3: { volume: 0.25, cooldownMs: 40, pool: 2 },
    lane4: { volume: 0.25, cooldownMs: 40, pool: 2 },
    "scalar-core": { volume: 0.25, cooldownMs: 200, pool: 3 },
    "rapid-core": { volume: 0.18, cooldownMs: 200, pool: 3 },
    "vram-bulwark": { volume: 0.35, cooldownMs: 260, pool: 2 },
    "raster-bomber": { volume: 0.40, cooldownMs: 260, pool: 2 },
    "ray-core": { volume: 0.42, cooldownMs: 260, pool: 2 },
    bandwidthUnlocked: { volume: 0.55, cooldownMs: 250, pool: 1 },
    flopsEarned: { volume: 0.20, cooldownMs: 220, pool: 2 },
    gameOver: { volume: 0.65, cooldownMs: 500, pool: 1 },
    baseDamage: { volume: 0.60, cooldownMs: 180, pool: 2 },
    manualDispatch: { volume: 0.45, cooldownMs: 80, pool: 2 },
    maxBandwidth: { volume: 0.65, cooldownMs: 250, pool: 1 },
    memorySyncPrompt: { volume: 0.48, cooldownMs: 200, pool: 2 },
    uiHover: { volume: 0.36, cooldownMs: 40, pool: 2, startOffset: 0.02 },
    uiClick: { volume: 0.10, cooldownMs: 40, pool: 2 },
    altPlay: { volume: 0.20, cooldownMs: 120, pool: 1 },
    screenChange: { volume: 0.45, cooldownMs: 60, pool: 2, startOffset: 0.07 },
    guideClack: { volume: 0.35, cooldownMs: 40, pool: 2 }
  };

  const sfxBank = {};
  const sfxLastPlayed = {};

  for (const [key, src] of Object.entries(SFX_FILES)) {
    const encoded = encodeURI(src);
    const poolSize = SFX_CONFIG[key]?.pool || 2;
    const list = Array.from({ length: poolSize }, () => {
      const audio = new Audio(encoded);
      audio.preload = "auto";
      return audio;
    });
    sfxBank[key] = { list, index: 0 };
  }

  function playSfx(name) {
    const entry = sfxBank[name];
    if (!entry) return;

    const cfg = SFX_CONFIG[name] || { volume: 0.45, cooldownMs: 60 };
    const gain = getSfxGain();
    if (muted || gain <= 0) return;
    const now = performance.now();
    if (now - (sfxLastPlayed[name] ?? -Infinity) < cfg.cooldownMs) return;
    sfxLastPlayed[name] = now;

    const audio = entry.list[entry.index];
    entry.index = (entry.index + 1) % entry.list.length;
    audio.pause();
    try { audio.currentTime = cfg.startOffset || 0; } catch {}
    audio.volume = Math.max(0, Math.min(1, cfg.volume * gain));
    audio.play().catch(() => {});
  }

  function playVolumePreview(channel = "sfx") {
    if (muted) return;
    const now = performance.now();
    if (now - lastVolumePreviewAt < 180) return;
    lastVolumePreviewAt = now;

    const channelScale = channel === "music" ? getMusicGain() : getSfxGain();
    if (channelScale <= 0) return;

    const entry = sfxBank["scalar-core"];
    if (!entry) return;
    const audio = entry.list[entry.index];
    entry.index = (entry.index + 1) % entry.list.length;
    audio.pause();
    try { audio.currentTime = 0; } catch {}
    audio.volume = Math.max(0, Math.min(1, 0.35 * channelScale));
    audio.play().catch(() => {});
  }

  function stopAllSfx() {
    for (const entry of Object.values(sfxBank)) {
      for (const audio of entry.list) {
        audio.pause();
        audio.currentTime = 0;
      }
      entry.index = 0;
    }
    for (const key of Object.keys(sfxLastPlayed)) {
      delete sfxLastPlayed[key];
    }
    stopGuideAmbience();
  }

  const guideBootAudio = new Audio(encodeURI("assets/audio/Guide Sounds/Old Computer Bootup.ogg"));
  guideBootAudio.preload = "auto";
  guideBootAudio.loop = false;

  const guideDroneAudio = new Audio(encodeURI("assets/audio/Guide Sounds/Computer Drone.ogg"));
  guideDroneAudio.preload = "auto";
  guideDroneAudio.loop = true;

  guideBootAudio.addEventListener("ended", () => {
    if (state !== "guide" || getSfxGain() <= 0) return;
    guideDroneAudio.currentTime = 0;
    guideDroneAudio.volume = Math.max(0, Math.min(1, 0.25 * getSfxGain()));
    guideDroneAudio.play().catch(() => {});
  });

  function playGuideAmbience() {
    stopGuideAmbience();
    if (getSfxGain() <= 0) return;
    guideBootAudio.volume = Math.max(0, Math.min(1, 0.30 * getSfxGain()));
    guideBootAudio.play().catch(() => {});
  }

  function syncActiveAudioVolumes() {
    const sfxGain = getSfxGain();
    guideBootAudio.volume = Math.max(0, Math.min(1, 0.30 * sfxGain));
    guideDroneAudio.volume = Math.max(0, Math.min(1, 0.25 * sfxGain));
  }

  function stopGuideAmbience() {
    guideBootAudio.pause();
    guideBootAudio.currentTime = 0;
    guideDroneAudio.pause();
    guideDroneAudio.currentTime = 0;
  }

  function addFloater(text, x, y, color = "#00f2fe") {
    floaters.push({ text, x, y, color, life: 1.0 });
  }

  function addParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        color,
        life: 1.0
      });
    }
  }

  // UI Initialization & Rendering
  const tierCardsEl = document.getElementById("tier-cards");

  function renderTierCards() {
    const campaign = activeCampaignLevelId !== null;
    tierCardsEl.classList.toggle("campaign-roster", campaign);
    tierCardsEl.classList.toggle("stationary-enabled", ENABLE_STATIONARY_UNITS);
    $("unit-deck-title").textContent = campaign ? "2. SELECT FRIENDLY CORE // MANUAL DISPATCH" : "2. SELECT DISPATCH UNIT & UPGRADE HARDWARE ARCHITECTURE";
    $("auto-unit-label").textContent = campaign ? `AUTO // SCALAR CORE / BW ${effectiveBandwidthCost(campaignUnits[0])} / FLOPS ${effectiveFlopsCost(campaignUnits[0])}` : "AUTO // SELECTED TIER";
    const selectedStationary = campaign && campaignUnits.find(unit => unit.id === selectedCampaignUnitId)?.stationary;
    $("btn-dispatch").disabled = !!selectedStationary;
    if (selectedStationary) $("unit-deck-title").textContent = "2. INSTALL // CLICK A LEFT SOCKET";
    if (campaign && getDeployableCampaignUnits().length > 5) $("unit-deck-title").textContent += " // SCROLL ROSTER FOR STATIONARY CORES ↓";
    if (campaign) {
      const rosterScroll = tierCardsEl.scrollTop;
      tierCardsEl.replaceChildren();
      getDeployableCampaignUnits().forEach(unit => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = `tier-card unit-card${selectedCampaignUnitId === unit.id ? " selected" : ""}`;
        card.dataset.unitId = unit.id;
        card.title = unit.description;
        card.setAttribute("aria-pressed", String(selectedCampaignUnitId === unit.id));
        card.innerHTML = `<strong>${unit.name}</strong><span class="arch-sub">${unit.role}</span><span class="unit-description">${unit.description}</span><span class="specs">FLOPS // ${effectiveFlopsCost(unit)} · BW // ${manualBandwidthCost(unit)}</span><span>${selectedCampaignUnitId === unit.id ? "SELECTED" : "SELECT"}</span>`;
        card.addEventListener("click", () => {
          if (state !== "play") return;
          if (selectedCampaignUnitId !== unit.id) playSfx("uiClick");
          selectedCampaignUnitId = unit.id;
          stationaryPlacement = null;
          if (unit.stationary) beginStationaryPlacement(unit.id, {
            nextEntityId: () => `${unit.id}-${++generatorSequence}`,
            canDeploy: socket => canDeployStationary(unit, socket, true),
            deploy: socket => dispatchSquad(true, socket)
          });
          updateCryptoCursor();
          renderTierCards();
          [...tierCardsEl.children].find(el => el.getAttribute("aria-pressed") === "true")?.focus({ preventScroll: true });
        });
        tierCardsEl.appendChild(card);
      });
      tierCardsEl.scrollTop = rosterScroll;
      return;
    }
    const cfg = getActiveConfig();
    tierCardsEl.innerHTML = "";
    TIERS.forEach((t, idx) => {
      const card = document.createElement("div");
      card.dataset.tierIndex = String(idx);
      const campaignLocked = idx > cfg.maxTier;
      card.className = `tier-card${selectedTier === idx ? " selected" : ""}${!t.unlocked ? " locked" : ""}${campaignLocked ? " campaign-locked" : ""}`;
      const curDmg = Math.round(t.dmg * (1 + (t.level - 1) * 0.25));
      const curHp = Math.round(t.hp * (1 + (t.level - 1) * 0.25));

      card.innerHTML = `
        <div>
          <h4>${t.name} ${t.unlocked ? `(Lv.${t.level})` : ""}</h4>
          <div class="arch-sub">${t.arch}</div>
          <p>${t.desc}</p>
        </div>
        <div>
          <div class="specs">DMG:${curDmg} | HP:${curHp} | BW:${manualBandwidthCost(t)}</div>
          <button type="button" data-idx="${idx}">
            ${campaignLocked ? `Unlocks Lv.${TIER_UNLOCK_LEVEL[idx]}` : (!t.unlocked ? `Unlock (${t.cost} FLOPS)` : `Upgrade (${t.upgCost} FLOPS)`)}
          </button>
        </div>
      `;

      const button = card.querySelector("button");
      if (campaignLocked) button.disabled = true;
      card.addEventListener("click", (e) => {
        if (campaignLocked) return;
        if (e.target.tagName === "BUTTON") {
          handleTierButton(idx);
        } else if (t.unlocked) {
          if (selectedTier !== idx) {
            selectedTier = idx;
            playSfx("uiClick");
          }
          renderTierCards();
        }
      });
      tierCardsEl.appendChild(card);
    });
  }

  function handleTierButton(idx) {
    if (state !== "play") return;
    if (idx > getActiveConfig().maxTier) return;
    const t = TIERS[idx];
    if (!t.unlocked) {
      if (flops >= t.cost) {
        flops -= t.cost;
        t.unlocked = true;
        selectedTier = idx;
        playTone(520, 0.18, "triangle", 0.06, 880);
        renderTierCards();
        updateHud();
      } else {
        playTone(160, 0.15, "sawtooth", 0.05);
      }
    } else {
      if (flops >= t.upgCost) {
        flops -= t.upgCost;
        t.level++;
        t.upgCost = Math.round(t.upgCost * 1.45);
        playSfx("uiClick");
        renderTierCards();
        updateHud();
      } else {
        playTone(160, 0.15, "sawtooth", 0.05);
      }
    }
  }

  function selectLane(laneIdx, userInitiated = false, explicitlyClicked = false) {
    if (!getActiveLaneIndices().includes(laneIdx)) return;
    const changed = activeLane !== laneIdx;
    activeLane = laneIdx;
    if (userInitiated && (changed || explicitlyClicked)) playSfx("lane" + laneIdx);
    document.querySelectorAll(".lane-btn").forEach((b, i) => {
      b.classList.toggle("active", i === activeLane);
      b.disabled = !getActiveLaneIndices().includes(i);
      b.textContent = `${i}${b.disabled ? " OFF" : ""}`;
      b.setAttribute("aria-label", `Bus Channel ${i}${b.disabled ? " offline" : ""}`);
    });
    updateCacheButton();
  }

  function updateCacheButton() {
    updateManualCostCards();
    const cfg = getActiveConfig();
    const btn = $("btn-upg-cache");
    btn.hidden = !cfg.mechanics.sharedMemory || activeCampaignLevelId !== null;
    if (!btn.hidden) {
      const cached = laneCached[activeLane];
      $("cache-upg-desc").textContent = cached
        ? `Bus Lane ${activeLane} Cached (+35% Warp Fire Rate)`
        : `Cache Bus Lane ${activeLane} (+35% Warp Fire Rate)`;
      $("cache-upg-cost").textContent = cached ? "INSTALLED" : `Cost: ${SHARED_MEM_COST} FLOPS`;
      btn.disabled = cached;
    }
  }

  // Dispatch Fighter Squad
  function toggleAutoDispatch() {
    if (state !== "play") return;
    autoDispatchEnabled = !autoDispatchEnabled;
    spawnTimer = 0;
    updateHud();
  }

  function dispatchSquad(manual = false, installation = null) {
    const deploymentLane = installation ? installation.lane : activeLane;
    if (!manual && !autoDispatchEnabled) return false;
    if (state !== "play" || bwStalled || !getActiveLaneIndices().includes(deploymentLane)) {
      if (manual) playTone(140, 0.12, "sawtooth", 0.05);
      return false;
    }
    const campaign = activeCampaignLevelId !== null;
    const unitId = manual ? selectedCampaignUnitId : "scalar-core";
    const t = campaign ? campaignUnits.find(unit => unit.id === unitId) : TIERS[selectedTier];
    if (!t || (campaign ? !getDeployableCampaignUnits().some(unit => unit.id === t.id) : !t.unlocked)) return false;
    if (t.stationary && (!installation || installation.unitType !== t.id || !installation.entityId || !canDeployStationary(t, installation))) return false;
    if (t.stationary) updatePassiveFlops(); // Settle previous entities before this one's independent clock starts.
    if (campaign && flops < effectiveFlopsCost(t)) {
      if (manual) addFloater("INSUFFICIENT FLOPS", SOCKET_X + 100, deploymentLane * LANE_H + 30, "#ffb830");
      return false;
    }
    if (campaign) flops -= effectiveFlopsCost(t);

    const mult = campaign ? 1 : 1 + (t.level - 1) * 0.25;
    const cfg = getActiveConfig();
    const isCoalesced = manual && cfg.mechanics.coalescing && laneCoalesceTimer[deploymentLane] > 0;
    const effectiveBwCost = effectiveBandwidthCost(t, isCoalesced);
    bwCurrent += effectiveBwCost;
    if (bwCurrent >= bwMax) {
      bwCurrent = bwMax;
      bwStalled = true;
      playSfx("maxBandwidth");
      queueConcept("memory-bandwidth");
      document.getElementById("stall-banner").hidden = false;
      addFloater("VRAM BUS STALLED!", SOCKET_X + 60, deploymentLane * LANE_H + 30, "#ff385c");
    } else if (!manual && !cfg.mechanics.coalescing) {
      playTone(340 + selectedTier * 110, 0.09, "triangle", 0.04, 520);
    }

    if (cfg.mechanics.coalescing) {
      if (isCoalesced) {
        laneCoalesceTimer[deploymentLane] = 0;
        const savedBw = effectiveBandwidthCost(t) - effectiveBwCost;
        addFloater(`COALESCED // -50% BW (-${savedBw})`, SOCKET_X + 150, deploymentLane * LANE_H + 34, "#00f2fe");
      } else if (!manual && !bwStalled) {
        laneCoalesceTimer[deploymentLane] = COALESCE_WINDOW;
        playSfx("memorySyncPrompt");
      }
    }

    if (cfg.mechanics.thermal) {
      heatCurrent += campaign ? t.heatCost : TIER_HEAT_COST[selectedTier];
      if (heatCurrent >= heatMax) {
        heatCurrent = heatMax;
        if (!thermalThrottled) {
          thermalThrottled = true;
          $("thermal-banner").hidden = false;
          playTone(150, 0.45, "sawtooth", 0.07, 75);
          addFloater("THERMAL THROTTLE! (-30% ATTACK RATE, -50% AUTO RATE)", SOCKET_X + 140, deploymentLane * LANE_H + 50, "#ff6b35");
        }
      }
    }

    fighters.push({
      lane: deploymentLane,
      x: installation ? installation.x + installation.width / 2 : SOCKET_X + 20,
      y: deploymentLane * LANE_H + LANE_H / 2,
      tier: campaign ? -1 : t.id,
      unitId: campaign ? t.id : null,
      level: campaign ? 1 : t.level,
      hp: t.hp * mult,
      maxHp: t.hp * mult,
      dmg: t.dmg * mult,
      speed: t.speed,
      range: t.range,
      rate: t.rate,
      cd: 0,
      diverged: false,
      divergedPhase: 0,
      ...(t.stationary ? { stationary: true, entityId: installation.entityId, socketId: installation.id, incomeElapsedMs: 0, incomePulseUntil: 0 } : {})
    });
    if (manual && !bwStalled) playSfx("manualDispatch");

    updateHud();
    return true;
  }

  // Cumulative processing budgets, lowest fidelity first. No extra lives.
  const RESOLUTION_LAYERS = [
    { id: "WIREFRAME", label: "WIRE", hp: 18, detail: 0 },
    { id: "720p", label: "720", hp: 54, detail: 1 },
    { id: "1080p", label: "1080", hp: 108, detail: 2 },
    { id: "2K", label: "2K", hp: 180, detail: 3 },
    { id: "4K", label: "4K", hp: 300, detail: 4 },
    { id: "8K", label: "8K", hp: 480, detail: 5 }
  ];
  const FLOPS_PER_PROCESSED_LAYER = 5;
  const WORKLOADS = {
    "render-task": {
      id: "render-task", name: "Render Task", role: "Basic / Standard Workload",
      kind: "ground", renderType: "image-tile", dmg: 12, speed: 0.85,
      startingResolution: "720p", resolutionLayers: RESOLUTION_LAYERS
    }
  };

  // Cumulative, mutually exclusive boundaries: no drop / common / valuable / rare.
  const CRYPTO_DROP_TABLES = Object.freeze([
    Object.freeze({ through: 3, boundaries: Object.freeze([.85, .97, .995, 1]) }),
    Object.freeze({ through: 7, boundaries: Object.freeze([.80, .93, .99, 1]) }),
    Object.freeze({ through: 10, boundaries: Object.freeze([.75, .87, .97, 1]) })
  ]);
  const CRYPTO_SYMBOL = "◈";
  let cryptoTokens = [], missionCryptoCollected = 0, collectionTicks = 0;
  const CRYPTO_TOKEN_RADIUS = 23, CRYPTO_TOKEN_STROKE = 3, CRYPTO_HITBOX_SCALE = 1.1;
  const cryptoEffectTimers = new Set();
  let cryptoWalletPulseVersion = 0;
  let cryptoPointer = null;
  let pauseReturnState = "play";
  function cryptoDropValue(level, roll) {
    const table = CRYPTO_DROP_TABLES.find(table => level >= 1 && level <= table.through);
    if (!table || !Number.isFinite(roll) || roll < 0 || roll >= 1) return 0;
    return [0, 5, 15, 50][table.boundaries.findIndex(limit => roll < limit)];
  }
  function spawnCryptoToken(value, x, y) {
    if (![5, 15, 50, 100].includes(value)) return null;
    const token = { value, x: Math.max(42, Math.min(x, W - 42)), y: Math.max(42, Math.min(y, H - 42)), age: 0 };
    cryptoTokens.push(token); return token;
  }
  function rewardCryptoDestruction(enemy, cause) {
    if (enemy.cryptoRolled || enemy.hp > 0) return;
    enemy.cryptoRolled = true;
    if (state !== "play" || activeCampaignLevelId === null || cause !== "combat" ||
        enemy.cryptoExcluded || enemy.bossPart || (!enemy.workloadId && !enemy.isBoss)) return;
    const value = enemy.isBoss ? (enemy.bossId === 5 ? 50 : enemy.bossId === 10 ? 100 : 0)
      : cryptoDropValue(activeCampaignLevelId, Math.random());
    if (value) spawnCryptoToken(value, enemy.x, enemy.y);
  }
  function cryptoWarning(token) { return token.age >= 420; }
  function updateCryptoTokens() {
    cryptoTokens.forEach(token => token.age++);
    cryptoTokens = cryptoTokens.filter(token => token.age < 600);
  }
  // The future shop can use both helpers without mutating the real developer wallet.
  function canAffordCrypto(price) {
    return Number.isSafeInteger(price) && price >= 0 && (campaignDev || hardwareProgress.cryptocurrency >= price);
  }
  function cryptoPurchaseDebit(price) { return canAffordCrypto(price) ? (campaignDev ? 0 : price) : null; }
  function updateCryptoDisplay() {
    const balance = campaignDev ? "∞" : String(hardwareProgress.cryptocurrency);
    $("crypto-balance").textContent = `${CRYPTO_SYMBOL} ${balance}`;
    $("crypto-balance").title = campaignDev ? "Developer Mode: unlimited cryptocurrency; real wallet preserved" : `Permanent cryptocurrency: ${balance}`;
    $("hardware-balance").textContent = balance;
    $("campaign-balance").textContent = `${CRYPTO_SYMBOL} ${balance}`;
    $("hardware-currency-label").textContent = campaignDev ? "CRYPTOCURRENCY // UNLIMITED (DEV)" : "CRYPTOCURRENCY";
  }
  function collectCryptoToken(token) {
    if (!["play", "collection"].includes(state) || !cryptoTokens.includes(token)) return false;
    const balance = hardwareProgress.cryptocurrency + token.value;
    if (!Number.isSafeInteger(balance) || !saveHardwareProgress({ ...hardwareProgress, cryptocurrency: balance })) {
      $("crypto-feedback").textContent = "Cryptocurrency could not be saved. Token retained — tap to retry.";
      return false;
    }
    cryptoTokens.splice(cryptoTokens.indexOf(token), 1);
    missionCryptoCollected += token.value;
    $("crypto-feedback").textContent = "";
    animateCryptoCollection(token);
    updateCryptoCursor();
    playTone(880, .12, "sine", .05, 1320); updateCryptoDisplay();
    if (state === "collection" && cryptoTokens.length === 0) triggerVictory();
    return true;
  }
  function cryptoSummary() {
    return `<br>Crypto collected: <b class="crypto-amount-value">+${CRYPTO_SYMBOL} ${missionCryptoCollected}</b><br>Balance: <b class="crypto-amount-value">${CRYPTO_SYMBOL} ${campaignDev ? "∞" : hardwareProgress.cryptocurrency}</b>`;
  }
  function cryptoTokenGeometry(token, rect = canvas.getBoundingClientRect()) {
    const sx = W / rect.width, sy = H / rect.height;
    token.x = Math.max(26 * sx, Math.min(token.x, W - 26 * sx));
    token.y = Math.max(26 * sy, Math.min(token.y, H - 26 * sy));
    const pop = Math.min(1, .7 + token.age / 40);
    return { sx, sy, pop, x: rect.left + token.x / sx, y: rect.top + token.y / sy,
      halfHitbox: (CRYPTO_TOKEN_RADIUS + CRYPTO_TOKEN_STROKE / 2) * pop * CRYPTO_HITBOX_SCALE };
  }
  function cryptoTokenAt(clientX, clientY) {
    if (!["play", "collection"].includes(state)) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return [...cryptoTokens].reverse().find(token => {
      const g = cryptoTokenGeometry(token, rect);
      // Include the boundary despite fractional CSS-pixel subtraction rounding.
      return Math.abs(clientX - g.x) <= g.halfHitbox + 1e-7 && Math.abs(clientY - g.y) <= g.halfHitbox + 1e-7;
    }) || null;
  }
  function updateCryptoCursor() {
    const token = cryptoPointer && cryptoTokenAt(cryptoPointer.x, cryptoPointer.y);
    const socket = stationaryPlacement && state === "play" && hoveredInstallationSocket();
    canvas.style.cursor = token ? "pointer" : socket ? (validInstallationSocket(socket.id, stationaryPlacement.unitType) ? "pointer" : "not-allowed") : "";
  }
  function cryptoEffectAfter(ms, callback) {
    const timer = setTimeout(() => { cryptoEffectTimers.delete(timer); callback(); }, ms);
    cryptoEffectTimers.add(timer);
  }
  function clearCryptoEffects() {
    cryptoWalletPulseVersion++;
    cryptoEffectTimers.forEach(clearTimeout); cryptoEffectTimers.clear();
    $("crypto-effects").replaceChildren(); $("crypto-balance").classList.remove("crypto-wallet-pulse");
    cryptoPointer = null; canvas.style.cursor = "";
  }
  function animateCryptoCollection(token) {
    const rect = canvas.getBoundingClientRect(), wallet = $("crypto-balance").getBoundingClientRect();
    if (!rect.width || !rect.height || !wallet.width || !wallet.height) return;
    const g = cryptoTokenGeometry(token, rect);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const effect = document.createElement("div"); effect.className = "crypto-collection";
    effect.style.cssText = `left:${g.x}px;top:${g.y}px;--dx:${wallet.left + wallet.width / 2 - g.x}px;--dy:${wallet.top + wallet.height / 2 - g.y}px;`;
    const amount = document.createElement("span"); amount.className = "crypto-floating-amount"; amount.textContent = `+${token.value}`; effect.appendChild(amount);
    if (!reduced) {
      const transfer = document.createElement("span"); transfer.className = "crypto-transfer"; transfer.textContent = CRYPTO_SYMBOL; effect.appendChild(transfer);
      for (let i = 0; i < 6; i++) {
        const spark = document.createElement("i"), angle = i * Math.PI / 3;
        spark.className = "crypto-spark"; spark.style.cssText = `--px:${Math.cos(angle) * 30}px;--py:${Math.sin(angle) * 30}px;`; effect.appendChild(spark);
      }
    }
    $("crypto-effects").appendChild(effect);
    cryptoEffectAfter(reduced ? 0 : 500, () => {
      const walletEl = $("crypto-balance"); walletEl.classList.remove("crypto-wallet-pulse");
      void walletEl.offsetWidth; walletEl.classList.add("crypto-wallet-pulse");
      const version = ++cryptoWalletPulseVersion;
      cryptoEffectAfter(350, () => { if (version === cryptoWalletPulseVersion) walletEl.classList.remove("crypto-wallet-pulse"); });
    });
    cryptoEffectAfter(800, () => effect.remove());
  }
  function drawCryptoTokens() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    for (const token of cryptoTokens) {
      const { sx, sy, pop } = cryptoTokenGeometry(token, rect);
      ctx.save(); ctx.translate(token.x, token.y); ctx.scale(sx, sy);
      ctx.scale(pop, pop);
      ctx.globalAlpha = cryptoWarning(token) ? .45 + .55 * Math.abs(Math.cos(token.age / 10)) : 1;
      ctx.fillStyle = "#102119"; ctx.strokeStyle = token.value >= 50 ? "#00f2fe" : token.value === 15 ? "#ffb830" : "#b8c7ce";
      ctx.lineWidth = CRYPTO_TOKEN_STROKE; ctx.beginPath(); ctx.arc(0, 0, CRYPTO_TOKEN_RADIUS, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle; ctx.font = "bold 14px monospace"; ctx.textAlign = "center";
      ctx.fillText(`${CRYPTO_SYMBOL}${token.value}`, 0, 5); ctx.restore();
    }
    updateCryptoCursor();
  }

  // Fixed mission sections, independent of hardware, saves and replay history.
  const CAMPAIGN_WORKLOAD_DIFFICULTY = Object.freeze([
    Object.freeze({ tier: 1, hpMultiplier: 1, damageMultiplier: 1 }),
    Object.freeze({ tier: 2, hpMultiplier: 1.2, damageMultiplier: 1.1 }),
    Object.freeze({ tier: 3, hpMultiplier: 1.4, damageMultiplier: 1.2 })
  ]);
  function campaignWorkloadDifficulty(levelId = activeCampaignLevelId) {
    return CAMPAIGN_WORKLOAD_DIFFICULTY[levelId >= 8 && levelId <= 10 ? 2 : levelId >= 4 && levelId <= 7 ? 1 : 0];
  }
  function createWorkload(id, lane, x, y, scale = 1, speedMultiplier = 1, startingResolution = WORKLOADS[id].startingResolution, attackDamage = WORKLOADS[id].dmg) {
    const definition = WORKLOADS[id];
    const index = definition.resolutionLayers.findIndex(layer => layer.id === startingResolution);
    if (index < 0 || !Number.isFinite(scale) || scale <= 0) throw new Error("Invalid workload complexity");
    const resolutionLayers = definition.resolutionLayers.slice(0, index + 1);
    const difficulty = campaignWorkloadDifficulty();
    // Snapshot once; the existing complexity field scales every layer threshold.
    scale *= difficulty.hpMultiplier;
    const maxHp = resolutionLayers[index].hp * scale;
    return {
      workloadId: id, name: definition.name, kind: definition.kind, lane, x, y,
      renderType: definition.renderType, startingResolution, resolutionLayers, complexity: scale,
      hp: maxHp, maxHp, dmg: attackDamage * difficulty.damageMultiplier, speed: definition.speed * speedMultiplier,
      layerFlashUntil: 0 };
  }

  function getWorkloadLayer(workload) {
    if (!workload.resolutionLayers || workload.hp <= 0) return null;
    return workload.resolutionLayers.find(layer => workload.hp <= layer.hp * workload.complexity + 1e-9);
  }

  // A balanced bag carries fractional quotas across batches: rare tasks cannot cluster
  // by random chance. Only ordering is random; every batch contains mixed fidelity.
  let resolutionCounts = {};
  let resolutionDraws = 0;
  let resolutionWave = 0;
  function resolutionWeights(config = getActiveConfig(), currentWave = wave) {
    const profile = config.renderTasks;
    const progress = Number.isFinite(config.targetWaves)
      ? Math.min(1, (currentWave - 1) / Math.max(1, config.targetWaves - 1))
      : Math.min(1, (currentWave - 1) / 9);
    return profile.early.map((weight, i) => weight + (profile.late[i] - weight) * progress);
  }

  function selectResolutions(count) {
    if (resolutionWave !== wave) {
      resolutionCounts = {}; resolutionDraws = 0; resolutionWave = wave;
    }
    const weights = resolutionWeights();
    const result = [];
    for (let n = 0; n < count; n++) {
      resolutionDraws++;
      let best = -1, deficit = -Infinity;
      weights.forEach((weight, i) => {
        if (!weight) return;
        const layer = RESOLUTION_LAYERS[i];
        const cap = getActiveConfig().renderTasks.maxAlive[i];
        const alive = enemies.filter(e => e.hp > 0 && e.startingResolution === layer.id).length;
        if (alive + result.filter(id => id === layer.id).length >= cap) return;
        const score = resolutionDraws * weight / 100 - (resolutionCounts[i] || 0);
        if (score > deficit) { best = i; deficit = score; }
      });
      resolutionCounts[best] = (resolutionCounts[best] || 0) + 1;
      result.push(RESOLUTION_LAYERS[best].id);
    }
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function damageWorkload(workload, amount, cause = "combat") {
    if (workload.hp <= 0 || !Number.isFinite(amount) || amount <= 0) return;
    const boss = workload.bossPart ? workload.boss : workload.colossus ? workload : null;
    if (boss) {
      const damage = cause === "safeguard-boss" ? (boss.entering ? 0 : amount) : cryptojackerDamage(boss, amount);
      boss.hp = Math.max(0, boss.hp - damage);
      if (boss.hp === 0) rewardCryptoDestruction(boss, cause === "safeguard-boss" ? "combat" : cause);
      return;
    }
    const previous = getWorkloadLayer(workload);
    workload.hp = Math.max(0, workload.hp - amount);
    if (workload.hp === 0) rewardCryptoDestruction(workload, cause === "safeguard-boss" ? "combat" : cause);
    const next = getWorkloadLayer(workload);
    if (previous && previous !== next) {
      // Lowest-first cumulative layers: destruction has index -1, so the
      // final WIREFRAME layer pays once too. Overkill preserves every reward.
      const processed = workload.resolutionLayers.indexOf(previous) - workload.resolutionLayers.indexOf(next);
      const reward = processed * FLOPS_PER_PROCESSED_LAYER;
      flops += reward;
      if (!next) playSfx("flopsEarned");
      addFloater(`PROCESSED // +${reward} FLOPS`, workload.x, workload.y - 10, "#28e070");
      updateHud();
    }
    if (previous && next && previous !== next) {
      // One brief burst per hit, even when it skips several fidelity layers.
      workload.layerFlashUntil = frame + 8;
      addParticles(workload.x, workload.y, "#d49a45", 4);
    }
  }

  // Lane-local, distance-based area damage; reusable by other attack types.
  function applySplashDamage(target, damage, radius) {
    enemies.filter(enemy => enemy.hp > 0 && enemy.lane === target.lane &&
      Math.hypot(enemy.x - target.x, enemy.y - target.y) <= radius)
      .forEach(enemy => dealFriendlyDamage(enemy, damage));
  }

  function attackCampaignUnit(fighter, targets, damageMultiplier) {
    const unit = campaignUnits.find(unit => unit.id === fighter.unitId);
    // Precision chooses the threat closest to the socket among reachable targets.
    const target = unit.attackType === "precision"
      ? targets.reduce((nearest, enemy) => enemy.x < nearest.x ? enemy : nearest)
      : targets[0];
    const damage = fighter.dmg * damageMultiplier;
    if (unit.attackType === "splash") {
      applySplashDamage(target, damage, unit.splashRadius);
      projectiles.push({ x1: target.x, y1: target.y, radius: unit.splashRadius, color: unit.color, life: 14, explosion: true });
      addParticles(target.x, target.y, unit.color, 8);
    } else {
      dealFriendlyDamage(target, damage);
    }
    // Like the existing attacks, damage resolves on fire; projectiles are visual effects.
    if (fighter.stationary && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    projectiles.push({ sourceX: fighter.x, x0: fighter.x + 12, y0: fighter.y, x1: target.x, y1: target.y,
      stationarySource: !!fighter.stationary, color: unit.color, life: unit.attackType === "precision" ? 12 : 6, precision: unit.attackType === "precision" });
    if (sfxBank[unit.id]) playSfx(unit.id);
  }

  // Shared installation foundation; Generator deployment uses the existing
  // resource calculations and transactional socket reservation adapter.
  const INSTALLATION_SOCKET_SIZE = 28, INSTALLATION_SOCKET_GAP = 8;
  let installationSockets = [], installationPreview = false, stationaryPlacement = null, generatorSequence = 0;
  function generatorAvailable() {
    return activeCampaignLevelId !== null && getDeployableCampaignUnits().some(unit => unit.id === COMPUTE_GENERATOR.id);
  }
  function canDeployStationary(unit, socket, feedback = false) {
    let error = "";
    const coalesced = getActiveConfig().mechanics.coalescing && laneCoalesceTimer[socket.lane] > 0;
    if (state !== "play" || !getDeployableCampaignUnits().some(candidate => candidate.id === unit.id)) return false;
    if (flops < effectiveFlopsCost(unit)) error = "INSUFFICIENT FLOPS";
    else if (bwStalled || bwCurrent + effectiveBandwidthCost(unit, coalesced) > bwMax) error = "INSUFFICIENT BANDWIDTH";
    if (error && feedback) addFloater(error, socket.x + 14, socket.y, "#ffb830");
    return !error;
  }
  function stationaryTypesForMission(levelId = activeCampaignLevelId) {
    if (!ENABLE_STATIONARY_UNITS) return [];
    return levelId >= 9 && levelId <= 10 ? ["compute-generator", "compute-turret"] :
      levelId >= 7 && levelId <= 8 ? ["compute-generator"] : [];
  }
  function clearInstallationSockets() {
    installationSockets = []; installationPreview = false; stationaryPlacement = null; generatorSequence = 0;
    fighters = fighters.filter(f => !f.stationary);
    projectiles = projectiles.filter(p => !p.stationarySource);
    floaters = floaters.filter(f => !f.generatorEffect);
  }
  function initializeInstallationSockets() {
    clearInstallationSockets();
    if (!stationaryTypesForMission().length) return;
    const left = IG_START_X + IG_HALF + 25;
    installationSockets = getActiveLaneIndices().flatMap(lane => Array.from({ length: 3 }, (_, position) => ({
      id: `installation-${lane}-${position}`, lane, position,
      x: left + position * (INSTALLATION_SOCKET_SIZE + INSTALLATION_SOCKET_GAP),
      y: lane * LANE_H + (LANE_H - INSTALLATION_SOCKET_SIZE) / 2,
      width: INSTALLATION_SOCKET_SIZE, height: INSTALLATION_SOCKET_SIZE, entityId: null, unitType: null
    })));
  }
  function installationSocketAt(x, y) {
    return installationSockets.find(s => x >= s.x && x <= s.x + s.width && y >= s.y && y <= s.y + s.height) || null;
  }
  function canvasSimulationPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return { x: (clientX - rect.left) * W / rect.width, y: (clientY - rect.top) * H / rect.height };
  }
  function validInstallationSocket(id, unitType) {
    if (state !== "play" || !stationaryTypesForMission().includes(unitType)) return null;
    const socket = installationSockets.find(s => s.id === id);
    return socket && getActiveLaneIndices().includes(socket.lane) && socket.entityId === null ? socket : null;
  }
  function reserveInstallationSocket(id, unitType, entityId) {
    const socket = validInstallationSocket(id, unitType);
    if (!socket || typeof entityId !== "string" || !entityId || installationSockets.some(s => s.entityId === entityId)) return false;
    socket.entityId = entityId; socket.unitType = unitType; return true;
  }
  function releaseInstallationSocket(id, entityId) {
    if (state !== "play" || !entityId) return false;
    const socket = installationSockets.find(s => s.id === id);
    if (!socket || socket.entityId !== entityId) return false;
    socket.entityId = null; socket.unitType = null; return true;
  }
  function beginStationaryPlacement(unitType, adapter) {
    if (state !== "play" || !stationaryTypesForMission().includes(unitType) ||
        !adapter || ![adapter.nextEntityId, adapter.canDeploy, adapter.deploy].every(fn => typeof fn === "function")) return false;
    stationaryPlacement = { unitType, adapter }; return true;
  }
  function placeStationaryInSocket(id) {
    const mode = stationaryPlacement, socket = mode && validInstallationSocket(id, mode.unitType);
    if (!socket) return false;
    let entityId;
    try {
      // Resource eligibility precedes reservation. No costs or placeholder entities here.
      if (!mode.adapter.canDeploy(socket)) return false;
      entityId = mode.adapter.nextEntityId();
      if (!reserveInstallationSocket(id, mode.unitType, entityId)) return false;
      if (mode.adapter.deploy(socket, entityId) === true) return true;
    } catch { /* Failed deployment must not strand a reserved socket. */ }
    if (entityId && socket.entityId === entityId) { socket.entityId = null; socket.unitType = null; }
    return false;
  }
  function hoveredInstallationSocket() {
    if (!cryptoPointer) return null;
    const point = canvasSimulationPoint(cryptoPointer.x, cryptoPointer.y);
    return point && installationSocketAt(point.x, point.y);
  }
  function drawInstallationSockets() {
    if (!ENABLE_STATIONARY_UNITS) return;
    if (!installationPreview && !stationaryPlacement && !generatorAvailable()) return;
    const hovered = hoveredInstallationSocket();
    const stroke = Math.max(1, (window.devicePixelRatio || 1) / Math.min(renderScaleX, renderScaleY));
    ctx.save();
    for (const s of installationSockets) {
      const valid = stationaryPlacement && validInstallationSocket(s.id, stationaryPlacement.unitType);
      const hover = state === "play" && hovered === s;
      ctx.fillStyle = valid ? "#123a2c" : "#0a1c15";
      ctx.fillRect(s.x, s.y, s.width, s.height);
      ctx.strokeStyle = hover && stationaryPlacement && !valid ? "#b58c58" : valid ? (hover ? "#d0ffe6" : "#77d9b2") : "#3b6652";
      ctx.lineWidth = stroke * (hover ? 2 : 1); ctx.strokeRect(s.x, s.y, s.width, s.height);
      ctx.fillStyle = "#9b793f";
      for (let pin = 6; pin <= 22; pin += 8) { ctx.fillRect(s.x + pin, s.y - 2, 2, 2); ctx.fillRect(s.x + pin, s.y + s.height, 2, 2); }
      if (!s.entityId) {
        ctx.strokeStyle = valid ? "#77d9b2" : "#4b7760"; ctx.lineWidth = stroke;
        const x = s.x + s.width / 2, y = s.y + s.height / 2;
        ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 4); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Mission-local onboard safeguards. Ownership is snapshotted, charges are never saved.
  const IG_HALF = 14, IG_START_X = SOCKET_X + IG_HALF;
  const IG_SPEED = (W + IG_HALF + 1 - IG_START_X) / 180;
  let missionIntegratedGraphics = false, safeguards = [], deferredSpawns = [];
  let deferredSpawnClocks = Array(LANES).fill(0);
  function clearSafeguards() {
    missionIntegratedGraphics = false; safeguards = []; deferredSpawns = [];
    deferredSpawnClocks = Array(LANES).fill(0);
    floaters = floaters.filter(effect => !effect.integratedEffect);
    particles = particles.filter(effect => !effect.integratedEffect);
  }
  function initializeSafeguards() {
    clearSafeguards(); missionIntegratedGraphics = hardwareProgress.integratedGraphicsOwned;
    if (missionIntegratedGraphics) safeguards = getActiveLaneIndices().map(lane => ({
      lane, state: "ready", x: IG_START_X, previousX: IG_START_X, activatedFrame: -1, hitBosses: new Set()
    }));
  }
  function laneIsSweeping(lane) { return safeguards.some(s => s.lane === lane && s.state === "sweeping"); }
  function addWorkload(enemy) {
    if (laneIsSweeping(enemy.lane) || deferredSpawnClocks[enemy.lane] > 0 || deferredSpawns.some(e => e.lane === enemy.lane)) deferredSpawns.push(enemy);
    else enemies.push(enemy);
  }
  function releaseDeferredSpawns() {
    for (const lane of getActiveLaneIndices()) {
      if (laneIsSweeping(lane)) continue;
      if (deferredSpawnClocks[lane] > 0) { deferredSpawnClocks[lane]--; continue; }
      const index = deferredSpawns.findIndex(e => e.lane === lane);
      if (index < 0) continue;
      const [enemy] = deferredSpawns.splice(index, 1); enemies.push(enemy);
      // Keep every scheduled property; pace release by roughly one normal 38px gap.
      deferredSpawnClocks[lane] = Math.max(1, Math.ceil(38 / Math.max(.1, enemy.speed * pacing().workloadMovement)));
    }
  }
  function safeguardContact(s, enemy) {
    if (enemy.hp <= 0) return;
    const boss = enemy.bossPart ? enemy.boss : enemy.isBoss ? enemy : null;
    if (boss) {
      if (s.hitBosses.has(boss)) return;
      s.hitBosses.add(boss);
      // Fixed 5% contact damage, independent of GPU/exposed-core multipliers; entry immunity remains.
      damageWorkload(boss, boss.maxHp * .05, "safeguard-boss");
      return;
    }
    enemy.destructionReason = "safeguard"; enemy.cryptoRolled = true; enemy.hp = 0;
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const start = particles.length; addParticles(enemy.x, enemy.y, "#9df7be", 4);
      particles.slice(start).forEach(effect => { effect.integratedEffect = true; });
    }
  }
  function safeguardIntersects(s, enemy) {
    const enemyPreviousX = enemy.igPreviousX ?? enemy.x;
    return enemy.lane === s.lane && Math.max(enemyPreviousX, enemy.x) >= s.previousX - IG_HALF - 16 &&
      Math.min(enemyPreviousX, enemy.x) <= s.x + IG_HALF + 16;
  }
  function activateSafeguard(enemy) {
    if (enemy.isBoss || enemy.bossPart || enemy.hp <= 0) return false;
    const s = safeguards.find(s => s.lane === enemy.lane);
    if (!s || s.state === "spent") return false;
    if (s.state === "ready") {
      s.state = "sweeping"; s.activatedFrame = frame;
      if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        addFloater("INTEGRATED GRAPHICS // EMERGENCY SWEEP", SOCKET_X + 220, enemy.lane * LANE_H + 28, "#9df7be");
        floaters.at(-1).integratedEffect = true;
      }
      playTone(240, .25, "triangle", .06, 960);
    }
    if (s.activatedFrame === frame || safeguardIntersects(s, enemy)) { safeguardContact(s, enemy); return true; }
    return false;
  }
  function updateSafeguards() {
    for (const s of safeguards) {
      if (s.state !== "sweeping") continue;
      s.previousX = s.x; s.x += IG_SPEED;
      for (const enemy of enemies) if (enemy.hp > 0 && safeguardIntersects(s, enemy)) safeguardContact(s, enemy);
      if (s.x - IG_HALF > W) s.state = "spent";
    }
    releaseDeferredSpawns();
  }
  function drawSafeguards() {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const dpr = window.devicePixelRatio || 1;
    // Artwork only: preserve world anchors and IG_HALF collision geometry. Cap height inside each lane.
    const scale = Math.min(dpr * Math.max(.75, Math.min(1, Math.min(renderScaleX, renderScaleY) / dpr)), LANE_H * renderScaleY / 52);
    for (const s of safeguards) {
      const sweeping = s.state === "sweeping";
      const age = frame - s.activatedFrame;
      const activation = sweeping && !reduced ? Math.max(0, 1 - age / 18) : 0;
      const half = sweeping ? 17 : 15.6;
      ctx.save(); ctx.translate(s.state === "spent" ? IG_START_X : s.x, s.lane * LANE_H + LANE_H / 2);
      ctx.scale(scale / renderScaleX, scale / renderScaleY);
      if (s.state === "spent") {
        ctx.strokeStyle = "#466253"; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.strokeRect(-15.6, -15.6, 31.2, 31.2); ctx.setLineDash([]);
        ctx.fillStyle = "#253d32"; ctx.fillRect(-11, -11, 22, 22);
        ctx.strokeStyle = "#61756a"; ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.stroke();
      } else {
        if (sweeping && !reduced) {
          // Short moving signal traces; no lane-wide beam or persistent effect objects.
          ctx.strokeStyle = "#62ffb244"; ctx.lineWidth = 2;
          for (let row = -1; row <= 1; row++) {
            const tail = 40 + ((age + row * 4) % 12);
            ctx.beginPath(); ctx.moveTo(-half, row * 9); ctx.lineTo(-tail, row * 9); ctx.stroke();
          }
          if (activation > 0) {
            ctx.globalAlpha = activation * .65; ctx.strokeStyle = "#b8ffd3";
            const pulse = 19 + (1 - activation) * 5;
            ctx.strokeRect(-pulse, -pulse, pulse * 2, pulse * 2); ctx.globalAlpha = 1;
          }
        }
        ctx.fillStyle = "#d49a45";
        for (let pin = -10; pin <= 10; pin += 10) { ctx.fillRect(pin - 2, -half - 5, 4, 5); ctx.fillRect(pin - 2, half, 4, 5); }
        ctx.fillStyle = activation > 0 ? "#24583b" : "#123629";
        ctx.strokeStyle = sweeping ? "#c2ffdc" : "#9df7be"; ctx.lineWidth = 2;
        ctx.fillRect(-half, -half, half * 2, half * 2); ctx.strokeRect(-half, -half, half * 2, half * 2);
        ctx.strokeStyle = "#41785a"; ctx.lineWidth = 1; ctx.strokeRect(-half + 4, -half + 4, half * 2 - 8, half * 2 - 8);
        ctx.fillStyle = "#d4ffe5"; ctx.font = "bold 15px monospace"; ctx.textAlign = "center"; ctx.fillText("IG", 0, 5);
        if (sweeping) {
          // Static leading edge remains legible with reduced motion; contained within this lane.
          ctx.strokeStyle = "#adffd0"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(20, -22); ctx.lineTo(26, -14); ctx.lineTo(26, 14); ctx.lineTo(20, 22); ctx.stroke();
          ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(30, -7); ctx.lineTo(35, 0); ctx.lineTo(30, 7); ctx.stroke();
        } else {
          ctx.fillStyle = "#53ff99"; ctx.fillRect(half - 5, -half + 2, 3, 3);
        }
      }
      ctx.restore();
    }
  }

  // Spawn workload batches
  function spawnEnemyWave() {
    const lane = randomActiveLane();
    const yCenter = lane * LANE_H + LANE_H / 2;
    const roll = Math.random();
    const scale = 1 + (wave - 1) * 0.18;
    const spd = enemySpeedMult();
    const allowMixed = getActiveConfig().allowMixedWaves;
    const groundCutoff = getActiveConfig().renderTasks.onlyRender ? 1 : (allowMixed ? 0.38 : 0.5);
    const flyingCutoff = allowMixed ? 0.72 : 1.0;

    if (roll < groundCutoff) {
      const count = 4 + Math.min(6, Math.floor(wave / 2));
      const resolutions = selectResolutions(count);
      for (let i = 0; i < count; i++) {
        addWorkload(createWorkload("render-task", lane, W + 25 + i * 38,
          yCenter + ((i % 2 === 0 ? -1 : 1) * 12),
          getActiveConfig().renderTasks.complexity, spd, resolutions[i]));
      }
    } else if (roll < flyingCutoff) {
      // Homogeneous Flying Swarm (Air Workloads)
      const count = 3 + Math.min(5, Math.floor(wave / 2));
      const resolutions = activeCampaignLevelId !== null ? selectResolutions(count) : [];
      for (let i = 0; i < count; i++) {
        if (activeCampaignLevelId !== null) {
          const task = createWorkload("render-task", lane, W + 25 + i * 34, yCenter - 14 + (i % 2) * 18,
            getActiveConfig().renderTasks.complexity, 1, resolutions[i], 12 * scale);
          addWorkload({ ...task, kind: "flying", speed: 1.05 * spd });
          continue;
        }
        addWorkload({
          lane,
          x: W + 25 + i * 34,
          y: yCenter - 14 + (i % 2) * 18,
          kind: "flying", // Air Workload
          name: "Air Workload",
          hp: 55 * scale,
          maxHp: 55 * scale,
          dmg: 12 * scale,
          speed: 1.05 * spd,
          reward: 15
        });
      }
    } else {
      // Preserve ground/air targeting while using Render Tasks for ground work.
      const count = 4 + Math.min(4, Math.floor(wave / 2));
      const resolutions = selectResolutions(Math.floor(count / 2));
      for (let i = 0; i < count; i++) {
        const isFlying = i % 2 === 0;
        if (!isFlying) {
          addWorkload(createWorkload("render-task", lane, W + 25 + i * 38,
            yCenter + 16, getActiveConfig().renderTasks.complexity, spd, resolutions[Math.floor(i / 2)]));
          continue;
        }
        if (activeCampaignLevelId !== null) {
          const [resolution] = selectResolutions(1);
          const task = createWorkload("render-task", lane, W + 25 + i * 26, yCenter - 16,
            getActiveConfig().renderTasks.complexity, 1, resolution, 13 * scale);
          addWorkload({ ...task, kind: "flying", speed: 0.9 * spd });
          continue;
        }
        addWorkload({
          lane,
          x: W + 25 + i * 26,
          y: yCenter + (isFlying ? -16 : 16),
          kind: isFlying ? "flying" : "ground",
          name: isFlying ? "Mixed Air Workload" : "Ground Workload",
          hp: 65 * scale,
          maxHp: 65 * scale,
          dmg: 13 * scale,
          speed: 0.9 * spd,
          reward: 18
        });
      }
    }
  }

  function createBossWorkload(lane, x, y, kind, speed, dmg) {
    const task = createWorkload("render-task", lane, x, y, getActiveConfig().renderTasks.complexity, 1, "1080p", dmg);
    return { ...task, kind, speed, cryptoExcluded: true };
  }

  function spawnBoss(levelId) {
    if (levelId === 5) {
      const lane = randomActiveLane();
      enemies.push({
        lane, x: W + 40, y: lane * LANE_H + LANE_H / 2,
        isBoss: true, bossId: 5, kind: "ground", name: "LEGACY PROCESSOR",
        hp: 1500, maxHp: 1500, dmg: 38, speed: 0.28, reward: 250,
        abilityTimer: 0, abilityCount: 0, targetLane: lane, spawnLane: lane, crawlDir: 0
      });
      addFloater("⚠ BOSS DETECTED: LEGACY PROCESSOR!", W / 2, 46, "#ff385c");
      playTone(110, 0.5, "sawtooth", 0.08, 70);
    } else if (levelId === 10) {
      spawnCryptojacker();
    }
  }

  // ===== FINAL BOSS: CRYPTOJACKER =====
  // A stationary rogue mining rig parked on the right edge that spans every active
  // channel. One shared HP pool; each active channel gets a hitbox ("boss part")
  // so every existing core targets it through the normal lane logic.
  // All tuning lives here.
  const CRYPTOJACKER = Object.freeze({
    hp: 15000,
    reward: 500,
    frontX: 640,            // Where the rig's front edge parks: it fills the right third of the board.
    entryTicks: 150,        // Slide-in time; invulnerable while entering.
    abilityInterval: [260, 210, 170], // Ticks between attacks in phase 1 / 2 / 3.
    phaseAt: [0.66, 0.33],  // HP fractions that start phase 2 and phase 3.
    exposeEvery: 4,         // Every Nth attack is replaced by an exposed-core window.
    exposeTicks: 240,
    exposedMultiplier: 2,
    slamTelegraph: 75, slamFromX: 360,
    dropTelegraph: 60, dropCrushRadius: 32,
    summonCount: [3, 4, 5],
    orbSpeed: 1.1, orbBreach: 15, orbCounterDamage: 40,
    orbs: {
      "thermal-spike": { name: "THERMAL SPIKE", short: "HEAT", color: "#ff6a1f", counter: "vram-bulwark", counterName: "VRAM BULWARK" },
      "memory-leak": { name: "MEMORY LEAK", short: "LEAK", color: "#3fa9ff", counter: "raster-bomber", counterName: "RASTER BOMBER" }
    }
  });
  let bossHazards = [];   // Telegraphed slams, rig drops and rolling orbs.
  let shakeUntil = 0;
  // Big announcements sit along the bottom so HUD banners never cover them.
  function bossCallout(text, color, row = 0) { addFloater(text, W / 2 - 60, H - 18 - row * 16, color); }

  function cryptojackerPhase(boss) {
    const frac = boss.hp / boss.maxHp;
    return frac > CRYPTOJACKER.phaseAt[0] ? 1 : frac > CRYPTOJACKER.phaseAt[1] ? 2 : 3;
  }

  function spawnCryptojacker() {
    const active = getActiveLaneIndices();
    const anchorLane = active[Math.floor(active.length / 2)];
    const boss = {
      lane: anchorLane, x: W + 160, y: anchorLane * LANE_H + LANE_H / 2,
      isBoss: true, bossId: 10, colossus: true, kind: "ground", name: "CRYPTOJACKER",
      hp: CRYPTOJACKER.hp, maxHp: CRYPTOJACKER.hp, dmg: 0, speed: 0, reward: CRYPTOJACKER.reward,
      entering: true, abilityTimer: 0, abilityCount: 0, exposedUntil: 0, hitFlashUntil: 0
    };
    enemies.push(boss);
    // Shared-HP hitboxes for the other active channels.
    for (const lane of active) {
      if (lane === anchorLane) continue;
      enemies.push({
        lane, y: lane * LANE_H + LANE_H / 2, bossPart: true, boss,
        get x() { return boss.x; },
        get hp() { return boss.hp; }, set hp(value) { boss.hp = value; },
        get maxHp() { return boss.maxHp; },
        kind: "ground", name: boss.name, dmg: 0, speed: 0, reward: 0
      });
    }
    bossHazards = [];
    queueConcept("cryptojacking");
    bossCallout("⚠ FINAL BOSS: CRYPTOJACKER IS HIJACKING THE GPU!", "#ffb830");
    playTone(90, 0.6, "sawtooth", 0.09, 55);
  }

  // Called for every boss hit from damageWorkload().
  function cryptojackerDamage(boss, amount) {
    if (boss.entering) return 0;
    boss.hitFlashUntil = frame + 3;
    return frame < boss.exposedUntil ? amount * CRYPTOJACKER.exposedMultiplier : amount;
  }

  function crushFighter(f, label) {
    f.hp = 0;
    addParticles(f.x, f.y, "#ff385c", 10);
    if (label) addFloater(label, f.x, f.y - 22, "#ff385c");
  }

  function updateCryptojacker(boss) {
    if (boss.entering) {
      boss.x = Math.max(CRYPTOJACKER.frontX, boss.x - (W + 160 - CRYPTOJACKER.frontX) / CRYPTOJACKER.entryTicks);
      if (boss.x <= CRYPTOJACKER.frontX) {
        boss.entering = false;
        shakeUntil = frame + 20;
        bossCallout("CRYPTOJACKER ONLINE — HIT IT FROM ANY CHANNEL!", "#ffb830");
        playTone(70, 0.5, "sawtooth", 0.09, 40);
      }
      return;
    }
    const phase = cryptojackerPhase(boss);
    if (phase !== boss.lastPhase) {
      if (boss.lastPhase) {
        bossCallout(`HASHRATE SURGE — PHASE ${phase}!`, "#ff385c");
        shakeUntil = frame + 25;
        playTone(160, 0.4, "sawtooth", 0.08, 60);
      }
      boss.lastPhase = phase;
    }
    if (frame < boss.exposedUntil) return; // Vents open: no attacks while exposed.
    boss.abilityTimer++;
    if (boss.abilityTimer < CRYPTOJACKER.abilityInterval[phase - 1]) return;
    boss.abilityTimer = 0;
    boss.abilityCount++;

    if (boss.abilityCount % CRYPTOJACKER.exposeEvery === 0) {
      boss.exposedUntil = frame + CRYPTOJACKER.exposeTicks;
      bossCallout(`RIG OVERHEATED — CORE EXPOSED! x${CRYPTOJACKER.exposedMultiplier} DAMAGE`, "#ffffff");
      playTone(880, 0.3, "triangle", 0.07, 440);
      return;
    }
    const moves = ["summon", "slam", "orb", "drop"];
    const move = moves[(boss.abilityCount - 1 - Math.floor((boss.abilityCount - 1) / CRYPTOJACKER.exposeEvery)) % moves.length];
    const repeats = phase === 3 && (move === "slam" || move === "orb") ? 2 : 1;
    let usedLane = null;
    for (let r = 0; r < repeats; r++) {
      const lane = randomActiveLane(usedLane);
      usedLane = lane;
      const y = lane * LANE_H + LANE_H / 2;
      if (move === "summon") {
        const count = CRYPTOJACKER.summonCount[phase - 1];
        const pool = phase === 1 ? ["720p", "1080p"] : phase === 2 ? ["720p", "1080p", "2K"] : ["1080p", "2K", "4K"];
        for (let i = 0; i < count; i++) {
          const l = randomActiveLane();
          addWorkload({ ...createWorkload("render-task", l, boss.x - 14 - i * 26, l * LANE_H + LANE_H / 2 + (i % 2 ? 12 : -12),
            getActiveConfig().renderTasks.complexity, enemySpeedMult(), pool[i % pool.length]), cryptoExcluded: true });
        }
        addFloater("BOTNET BATCH DEPLOYED!", boss.x - 80, y - 30, "#ffb830");
        playTone(220, 0.2, "sawtooth", 0.05, 120);
      } else if (move === "slam") {
        bossHazards.push({ type: "slam", lane, y, timer: CRYPTOJACKER.slamTelegraph, total: CRYPTOJACKER.slamTelegraph });
        bossCallout(`HASH HAMMER → CHANNEL ${lane}!`, "#ff385c", r);
        playTone(300, 0.25, "square", 0.05, 180);
      } else if (move === "drop") {
        const x = CRYPTOJACKER.frontX - 250 + Math.random() * 190;
        bossHazards.push({ type: "drop", lane, x, y, timer: CRYPTOJACKER.dropTelegraph, total: CRYPTOJACKER.dropTelegraph,
          resolution: phase === 3 ? "8K" : "4K" });
        addFloater("RIG DROP INCOMING!", x, y - 30, "#ffb830");
        playTone(500, 0.3, "triangle", 0.05, 200);
      } else if (move === "orb") {
        const kind = Math.random() < 0.5 ? "thermal-spike" : "memory-leak";
        const orb = CRYPTOJACKER.orbs[kind];
        bossHazards.push({ type: "orb", kind, lane, x: boss.x - 20, y, spin: 0 });
        bossCallout(`${orb.name} in CHANNEL ${lane} — block it with a ${orb.counterName}!`, orb.color, r);
        playTone(kind === "thermal-spike" ? 180 : 640, 0.35, "sine", 0.06, kind === "thermal-spike" ? 90 : 1200);
      }
    }
  }

  function updateBossHazards() {
    for (const h of bossHazards) {
      if (h.impact !== undefined) { if (--h.impact <= 0) h.done = true; continue; } // Slam impact flash only.
      if (h.type === "slam" || h.type === "drop") {
        h.timer--;
        if (h.timer > 0) continue;
        if (h.type === "slam") {
          let crushed = 0;
          fighters.filter(f => f.hp > 0 && f.lane === h.lane && f.x >= CRYPTOJACKER.slamFromX)
            .forEach(f => { crushFighter(f); crushed++; });
          addFloater(crushed ? `HASH HAMMER — ${crushed} CORE${crushed > 1 ? "S" : ""} CRUSHED` : "HASH HAMMER MISSED!",
            (CRYPTOJACKER.slamFromX + CRYPTOJACKER.frontX) / 2, h.y - 24, crushed ? "#ff385c" : "#28e070");
          h.impact = 14;
        } else {
          fighters.filter(f => f.hp > 0 && f.lane === h.lane && Math.abs(f.x - h.x) <= CRYPTOJACKER.dropCrushRadius)
            .forEach(f => crushFighter(f, "CRUSHED!"));
          addWorkload({ ...createWorkload("render-task", h.lane, h.x, h.y, getActiveConfig().renderTasks.complexity,
            enemySpeedMult(), h.resolution), cryptoExcluded: true });
          addParticles(h.x, h.y, "#ffb830", 16);
          h.done = true;
        }
        shakeUntil = frame + 12;
        playTone(80, 0.3, "sawtooth", 0.08, 40);
      } else if (h.type === "orb") {
        const orb = CRYPTOJACKER.orbs[h.kind];
        h.x -= CRYPTOJACKER.orbSpeed * pacing().workloadMovement;
        h.spin += 0.12;
        const hit = fighters.find(f => f.hp > 0 && f.lane === h.lane && Math.abs(f.x - h.x) <= 22);
        if (hit) {
          if (hit.unitId === orb.counter) {
            hit.hp = Math.max(1, hit.hp - CRYPTOJACKER.orbCounterDamage);
            hit.hitFlashUntil = frame + 6;
            addParticles(h.x, h.y, orb.color, 18);
            addFloater(`${orb.short} BLOCKED!`, h.x, h.y - 24, "#28e070");
            playTone(700, 0.2, "triangle", 0.06, 1100);
            h.done = true;
          } else {
            crushFighter(hit);
          }
        } else if (h.x <= SOCKET_X) {
          socketHp = Math.max(0, socketHp - CRYPTOJACKER.orbBreach);
          if (socketHp > 0) playSfx("baseDamage");
          addParticles(SOCKET_X, h.y, orb.color, 18);
          addFloater(`${orb.name}! -${CRYPTOJACKER.orbBreach}% CPU INTEGRITY`, SOCKET_X + 90, h.y, orb.color);
          shakeUntil = frame + 15;
          h.done = true;
          if (socketHp <= 0 && state === "play") triggerGameOver();
        }
      }
    }
    bossHazards = bossHazards.filter(h => !h.done);
  }

  const CONTACT_COMBAT = Object.freeze({ interval: 30, firstStrike: 6, reach: 26 });
  function updateWorkloadContact(workload, contacts) {
    const step = workload.speed * pacing().workloadMovement;
    const reach = workload.isBoss ? 44 : CONTACT_COMBAT.reach;
    // Find the live frontmost core along this step; dead cores never absorb attacks.
    const blocker = fighters.filter(f => f.hp > 0 && f.lane === workload.lane &&
      f.x <= workload.x + 10 && workload.x - step <= f.x + reach)
      .reduce((front, f) => !front || f.x > front.x ? f : front, null);
    workload.contactOffsetY = 0;
    if (!blocker) {
      workload.contactTarget = null;
      workload.contactCooldown = Math.max(0, (workload.contactCooldown || 0) - 1);
      workload.x -= step;
      return;
    }
    workload.x = blocker.x + reach;
    const slot = contacts.get(blocker) || 0;
    contacts.set(blocker, slot + 1);
    if (workload.workloadId) workload.contactOffsetY = [-12, 0, 12][slot % 3];
    if (!workload.contactTarget) workload.contactCooldown = Math.max(workload.contactCooldown || 0, CONTACT_COMBAT.firstStrike);
    workload.contactTarget = blocker;
    workload.contactCooldown--;
    if (workload.contactCooldown <= 0) {
      blocker.hp = Math.max(0, blocker.hp - workload.dmg);
      workload.contactCooldown = CONTACT_COMBAT.interval;
      blocker.hitFlashUntil = frame + 6;
      projectiles.push({
        x0: workload.x - 10, y0: workload.y + workload.contactOffsetY,
        x1: blocker.x + 8, y1: blocker.y, color: "#ffb830", life: 6, contact: true
      });
    }
  }

  // Main Simulation Step
  function update() {
    if (state === "collection") {
      updateCryptoTokens();
      if (--collectionTicks <= 0 || cryptoTokens.length === 0) triggerVictory();
      return;
    }
    if (state !== "play") return;
    if (enemies.some(e => e.workloadId === "render-task" && e.hp > 0 && e.x <= W)) queueConcept("resolution");
    if (showQueuedConcept()) return;
    frame++;
    updateCryptoTokens();
    const cfg = getActiveConfig();

    // Bandwidth Recovery
    if (bwCurrent > 0) {
      bwCurrent = Math.max(0, bwCurrent - bwRecovery);
      if (bwStalled && bwCurrent <= bwMax * 0.25) {
        bwStalled = false;
        playSfx("bandwidthUnlocked");
        document.getElementById("stall-banner").hidden = true;
      }
    }

    // Thermal Cooling
    if (cfg.mechanics.thermal && heatCurrent > 0) {
      heatCurrent = Math.max(0, heatCurrent - heatCooling);
      if (thermalThrottled && heatCurrent <= heatMax * 0.45) {
        thermalThrottled = false;
        $("thermal-banner").hidden = true;
        addFloater("THERMALS NOMINAL — CLOCKS RESTORED", W / 2, 76, "#28e070");
      }
    }

    // Auto dispatch waits at a full timer when FLOPS cannot cover its core.
    const autoAffordable = activeCampaignLevelId === null || flops >= effectiveFlopsCost(campaignUnits[0]);
    if (!autoAffordable) spawnTimer = Math.min(spawnTimer, spawnInterval);
    // Auto-Spawner
    if (autoDispatchEnabled && !bwStalled) {
      spawnTimer += thermalThrottled ? 0.5 : 1;
      if (!autoAffordable) spawnTimer = Math.min(spawnInterval, spawnTimer);
      if (autoAffordable && spawnTimer >= spawnInterval) {
        spawnTimer -= spawnInterval; // Carry fractional cycles so rate bonuses remain accurate.
        dispatchSquad(false);
      }
    }

    // Enemy Spawning & Wave Progression
    if (!waveSpawningDone) {
      waveTimer++;
      const timing = pacing();
      const spawnFreq = Math.max(timing.batchMinimum, timing.batchBase - wave * timing.batchPerWave);
      if (waveTimer > 0 && waveTimer % spawnFreq === 0) {
        spawnEnemyWave();
      }
      if (waveTimer >= timing.waveDuration) {
        if (wave >= cfg.targetWaves) {
          waveSpawningDone = true;
          const activeLvl = campaignLevels.find(l => l.id === activeCampaignLevelId);
          if (activeLvl?.type === "boss" && !bossSpawned) {
            bossSpawned = true;
            spawnBoss(activeLvl.id);
          } else {
            addFloater("FINAL WAVE — PROCESS REMAINING WORKLOADS!", W / 2, 40, "#28e070");
            playTone(520, 0.25, "triangle", 0.06, 780);
          }
        } else {
          waveTimer = -timing.transition;
          wave++;
          addFloater(`WAVE ${wave} INITIALIZED`, W / 2, 40, "#ffb830");
          if (enemySpeedMult(wave - 1) < SPEED_CAP) {
            addFloater(`WORKLOAD SPEED x${enemySpeedMult().toFixed(2)}`, W / 2, 58, "#ff385c");
          }
          playTone(300, 0.25, "triangle", 0.05, 600);
        }
      }
    }

    for (const enemy of enemies) enemy.igPreviousX = enemy.x;
    updateSafeguards();

    // Update Coalesced Bus Burst Windows
    for (let i = 0; i < LANES; i++) {
      if (laneCoalesceTimer[i] > 0) laneCoalesceTimer[i]--;
    }

    // Update Fighters & Check Branch Divergence
    for (const f of fighters) {
      if (f.unitId === COMPUTE_GENERATOR.id) continue; // Generators never enter the combat pipeline.
      const laneEnemies = enemies.filter(e => e.hp > 0 && e.lane === f.lane && e.x > f.x - 10);

      // Check GPU Branch Divergence (Applies to Tier 2 & especially Tier 3 GPU Warp)
      if (f.tier === 2 && cfg.mechanics.divergence) {
        const nearEnemies = laneEnemies.filter(e => e.x - f.x <= f.range + 90);
        const hasGround = nearEnemies.some(e => e.kind === "ground");
        const hasFlying = nearEnemies.some(e => e.kind === "flying");
        const wasDiverged = f.diverged;
        f.diverged = hasGround && hasFlying;
        if (f.diverged && !wasDiverged) {
          addFloater("BRANCH DIVERGENCE! (1 BRANCH, 50% DMG)", f.x, f.y - 30, "#ff385c");
          playTone(210, 0.2, "sawtooth", 0.04, 140);
        }
      } else {
        f.diverged = false;
      }

      // Target in range?
      const targetsInRange = laneEnemies.filter(e => e.x - f.x <= f.range);
      if (targetsInRange.length > 0) {
        f.cd++;
        const effectiveRate = effectiveAttackRate(f);
        if (f.cd >= effectiveRate) {
          f.cd -= effectiveRate; // Preserve fractional progress, especially for Rapid Core.
          f.divergedPhase = (f.divergedPhase + 1) % 2;

          // Attack Execution based on Architecture
          if (f.unitId) {
            attackCampaignUnit(f, targetsInRange, 1);
          } else if (f.tier === 0) {
            // Scalar CPU: Single target
            const tgt = targetsInRange[0];
            dealFriendlyDamage(tgt, f.dmg);
            projectiles.push({ x0: f.x + 10, y0: f.y, x1: tgt.x, y1: tgt.y, color: "#00f2fe", life: 6 });
          } else if (f.tier === 1) {
            // SIMD: Hits up to 3 targets in lockstep
            targetsInRange.slice(0, 3).forEach(tgt => {
              dealFriendlyDamage(tgt, f.dmg * 0.75);
              projectiles.push({ x0: f.x + 14, y0: f.y, x1: tgt.x, y1: tgt.y, color: "#28e070", life: 6 });
            });
          } else if (f.tier === 2) {
            // SIMT GPU Warp: Hits all targets in range; if diverged, serializes to 1 enemy kind per volley at 50% DMG
            const dmgMult = f.diverged ? 0.5 : 1.0;
            const activeKind = f.divergedPhase === 0 ? "ground" : "flying";
            const activeTargets = f.diverged
              ? targetsInRange.filter(tgt => tgt.kind === activeKind)
              : targetsInRange;
            activeTargets.forEach(tgt => {
              dealFriendlyDamage(tgt, f.dmg * dmgMult);
              projectiles.push({
                x0: f.x + 20, y0: f.y, x1: tgt.x, y1: tgt.y,
                color: f.diverged ? "#ff385c" : "#00f2fe", life: 7
              });
            });
          } else if (f.tier === 3) {
            // Tensor Core Mech: Full 2D Matrix blast
            targetsInRange.forEach(tgt => {
              dealFriendlyDamage(tgt, f.dmg);
              addParticles(tgt.x, tgt.y, "#ffb830", 5);
            });
            projectiles.push({ x0: f.x + 24, y0: f.y, x1: f.x + f.range, y1: f.y, color: "#ffb830", life: 10, matrix: true });
          }
          if (!f.unitId || !sfxBank[f.unitId]) playTone(480 + f.tier * 90, 0.05, "square", 0.025);
        }
      } else if (!f.stationary) {
        f.x += f.speed * pacing().friendlyMovement;
      }
    }

    // Update Enemies
    const contactCounts = new Map();
    for (const e of enemies) {
      // Processed workloads must not attack, move, or breach before cleanup.
      if (e.hp <= 0 || e.bossPart) continue;
      if (e.colossus) { updateCryptojacker(e); continue; }
      updateWorkloadContact(e, contactCounts);
      const sweeper = safeguards.find(s => s.state === "sweeping" && safeguardIntersects(s, e));
      if (sweeper) safeguardContact(sweeper, e);
      if (e.hp <= 0) continue;

      if (e.isBoss && e.hp > 0) {
        e.abilityTimer++;
        if (e.bossId === 5) {
          const targetY = e.targetLane * LANE_H + LANE_H / 2;
          const dy = targetY - e.y;
          if (Math.abs(dy) > 1.4 * pacing().workloadMovement) {
            e.crawlDir = Math.sign(dy);
            e.y += e.crawlDir * 1.4 * pacing().workloadMovement;
          } else {
            e.y = targetY;
            e.crawlDir = 0;
            // Spawns stay with the last fully occupied lane throughout a crawl.
            e.spawnLane = e.targetLane;
          }
          e.lane = Math.max(0, Math.min(LANES - 1, Math.floor(e.y / LANE_H)));
        }
        if (e.bossId === 5 && e.abilityTimer >= 260) {
          e.abilityTimer = 0;
          e.abilityCount++;
          const nextLane = randomActiveLane(e.lane);
          e.targetLane = nextLane;
          const tLane = e.spawnLane;
          const ty = tLane * LANE_H + LANE_H / 2;
          const sx = Math.min(W - 20, Math.max(e.x - 10, SOCKET_X + 260));
          addWorkload(createBossWorkload(tLane, sx, ty + 14, "ground", 1.0, 16));
          addWorkload(createBossWorkload(tLane, sx + 22, ty - 14, "flying", 1.05, 16));
          addFloater("MIXED WORKLOADS QUEUED!", e.x, e.y - 38, "#ff385c");
          playTone(220, 0.2, "sawtooth", 0.05, 120);
        }

        if (e.bossId === 10 && e.abilityTimer >= 220) {
          e.abilityTimer = 0;
          e.abilityCount++;
          const laneA = randomActiveLane();
          const laneB = randomActiveLane(laneA);
          const sx = Math.min(W - 20, Math.max(e.x - 10, SOCKET_X + 260));
          for (const tLane of [laneA, laneB]) {
            const ty = tLane * LANE_H + LANE_H / 2;
            addWorkload(createBossWorkload(tLane, sx, ty + 14, "ground", 1.15, 22));
            addWorkload(createBossWorkload(tLane, sx + 22, ty - 14, "flying", 1.15, 22));
          }
          bwCurrent = Math.min(bwMax, bwCurrent + 22);
          if (bwCurrent >= bwMax && !bwStalled) {
            bwStalled = true;
            queueConcept("memory-bandwidth");
            $("stall-banner").hidden = false;
          }
          if (cfg.mechanics.thermal) {
            heatCurrent = Math.min(heatMax, heatCurrent + 18);
            if (heatCurrent >= heatMax && !thermalThrottled) {
              thermalThrottled = true;
              $("thermal-banner").hidden = false;
            }
          }
          addFloater("ENTITY BANDWIDTH FLOOD (+22 GB/s)!", e.x, e.y - 42, "#c966ff");
          if (e.abilityCount % 2 === 0) {
            e.lane = randomActiveLane();
            e.y = e.lane * LANE_H + LANE_H / 2;
            addParticles(e.x, e.y, "#c966ff", 14);
          }
          playTone(150, 0.28, "sawtooth", 0.06, 80);
        }
      }

      // Reached CPU Socket?
      if (e.x <= SOCKET_X) {
        if (activateSafeguard(e)) continue;
        e.hp = 0;
        const breachDmg = e.isBoss ? socketHp : 8;
        socketHp = Math.max(0, socketHp - breachDmg);
        if (socketHp > 0) playSfx("baseDamage");
        addParticles(SOCKET_X, e.y, "#ff385c", 14);
        addFloater(`-${breachDmg}% CPU INTEGRITY`, SOCKET_X + 40, e.y, "#ff385c");
        if (socketHp <= 0 && state === "play") {
          triggerGameOver();
        }
      }
    }

    updateBossHazards();

    // Reward FLOPS for processed workloads
    enemies.forEach(e => {
      if (e.destructionReason === "safeguard") return;
      if (e.hp <= 0 && e.bossPart) return; // Shared-HP hitboxes pay nothing themselves.
      if (e.hp <= 0 && e.colossus) {
        bossHazards = [];
        shakeUntil = frame + 40;
        for (let i = 0; i < 6; i++) addParticles(e.x + 30 + Math.random() * 100, 40 + Math.random() * (H - 80), i % 2 ? "#ffb830" : "#ff385c", 14);
        bossCallout("CRYPTOJACKER TERMINATED — GPU RECLAIMED!", "#28e070");
        playTone(60, 0.8, "sawtooth", 0.1, 30);
      }
      if (e.hp <= 0 && e.x > SOCKET_X) {
        // Resolution workloads already paid for each layer in damageWorkload.
        if (!e.resolutionLayers) {
          flops += e.reward;
          playSfx("flopsEarned");
          addFloater(`+${e.reward} FLOPS`, e.x, e.y - 10, "#28e070");
        }
        addParticles(e.x, e.y, e.workloadId ? "#00f2fe" : "#ff385c", 6);
      }
    });

    for (const f of fighters) if (f.stationary && f.hp <= 0) releaseInstallationSocket(f.socketId, f.entityId);
    fighters = fighters.filter(f => f.hp > 0 && f.x < W + 40);
    enemies = enemies.filter(e => e.hp > 0);
    if (waveSpawningDone && enemies.length === 0 && deferredSpawns.length === 0 && !safeguards.some(s => s.state === "sweeping") && socketHp > 0 && state === "play") {
      if (cryptoTokens.length) {
        collectionTicks = 180;
        setGameState("collection"); syncGameplayInput();
        $("crypto-feedback").textContent = "NODE SECURED — collect remaining cryptocurrency!";
      } else triggerVictory();
    }

    projectiles.forEach(p => p.life--);
    projectiles = projectiles.filter(p => p.life > 0);

    particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life -= 0.04; });
    particles = particles.filter(p => p.life > 0);

    floaters.forEach(fl => { if (!fl.generatorEffect || !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) fl.y -= 0.5; fl.life -= 0.018; });
    floaters = floaters.filter(fl => fl.life > 0);

    updateHud();
  }


  // Procedural Motherboard & Unit Renderer
  // Presentation-only resolution: W/H remain the original simulation space.
  // The board can be shallower than world space. Positions use independent axes;
  // local sprite geometry and labels use a uniform scale to avoid distorted art.
  let renderScaleX = 1;
  let renderScaleY = 1;
  function syncCanvasResolution() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return; // Hidden campaign screen / headless tests.
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    renderScaleX = width / W;
    renderScaleY = height / H;
    ctx.setTransform(renderScaleX, 0, 0, renderScaleY, 0, 0);
  }

  function preserveLocalProportions() {
    const scale = Math.min(renderScaleX, renderScaleY);
    ctx.scale(scale / renderScaleX, scale / renderScaleY);
  }

  function drawBoardLabel(text, x, y) {
    ctx.save();
    ctx.translate(x, y);
    preserveLocalProportions();
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  // Original CPU socket assets, displayed beside HP without replacing mission hardware.
  const CPU_SOCKET_ART = {};
  for (const state of ["ok", "hurt", "crit"]) {
    CPU_SOCKET_ART[state] = new Image();
    CPU_SOCKET_ART[state].onload = drawCpuSocketHud;
    CPU_SOCKET_ART[state].onerror = drawCpuSocketHud;
    CPU_SOCKET_ART[state].src = "./assets/board/cpu_socket_" + state + ".png";
  }

  function cpuSocketArtState(hp = socketHp) {
    return hp > 60 ? "ok" : hp > 30 ? "hurt" : "crit";
  }
  function drawCpuSocketHud() {
    const preview = document.getElementById("cpu-socket-art");
    const context = preview.getContext("2d");
    if (!context) return false;
    const key = cpuSocketArtState(), image = CPU_SOCKET_ART[key];
    preview.dataset.damageState = key;
    preview.setAttribute("aria-label", `CPU socket: ${{ok:"healthy",hurt:"damaged",crit:"critical"}[key]}`);
    context.clearRect(0, 0, preview.width, preview.height);
    context.imageSmoothingEnabled = false;
    if (image?.complete && image.naturalWidth && image.naturalHeight) {
      context.drawImage(image, 0, 0, preview.width, preview.height);
      return true;
    }
    // Missing/loading asset: retain a readable state indicator and the existing HP text.
    context.fillStyle = "#143326"; context.fillRect(0, 0, preview.width, preview.height);
    context.strokeStyle = "#d49a45"; context.lineWidth = 4;
    context.strokeRect(2, 2, preview.width - 4, preview.height - 4);
    context.fillStyle = {ok:"#00f2fe",hurt:"#ffb830",crit:"#ff385c"}[key];
    context.fillRect(26, 84, 46, 272);
    return false;
  }

  // Enemy sprites, one per Render Task resolution layer. Each is a 6-frame walk sheet in the
  // same layout as the hero sheets, played by drawSpriteFrame() at the hero timing (8 ticks per frame).
  // h: height in world units. The art faces right, so it is mirrored to walk left toward the CPU.
  const RENDER_TASK_SPRITES = {
    "WIREFRAME": { file: "wireframe_walk.png", h: 28 },
    "720p": { file: "720p_walk.png", h: 32 },
    "1080p": { file: "1080p_walk.png", h: 44 },
    "2K": { file: "2k_walk.png", h: 48 },
    "4K": { file: "4k_walk.png", h: 60 },
    "8K": { file: "8k_walk.png", h: 70 }
  };
  for (const entry of Object.values(RENDER_TASK_SPRITES)) {
    entry.img = new Image();
    entry.img.src = "./assets/enemies/" + entry.file;
  }

  // A progressively simplified image tile: detailed scene -> facets -> pixels -> wire.
  // Called in local, uniformly scaled coordinates like the existing unit renderer.
  function drawRenderTask(workload, showLabel = true, context = ctx) {
    const layer = getWorkloadLayer(workload);
    if (!layer) return;
    const sprite = RENDER_TASK_SPRITES[layer.id];
    if (sprite && context === ctx && sprite.img.complete && sprite.img.naturalWidth) {
      ctx.save();
      ctx.scale(-1, 1);
      if (frame < workload.layerFlashUntil) ctx.filter = "brightness(2.2)";
      const drawn = drawSpriteFrame(sprite.img, { maxWidth: 200, maxHeight: sprite.h, offsetY: -sprite.h * 0.08 });
      ctx.restore();
      if (drawn) {
        ctx.fillStyle = "#e2f1e8";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        // Keep the first lane's large-resolution label inside the canvas.
        const topLimit = (10 - (workload.y + (workload.contactOffsetY || 0))) * renderScaleY / Math.min(renderScaleX, renderScaleY);
        if (showLabel) ctx.fillText(layer.label, 0, Math.max(topLimit, -drawn.height / 2 - sprite.h * 0.08 - 4));
        return;
      }
    }
    const detail = layer.detail;
    context.strokeStyle = frame < workload.layerFlashUntil ? "#ffffff" : "#d49a45";
    context.lineWidth = detail === 5 ? 2.5 : 1.5;
    if (detail >= 3) {
      context.fillStyle = "#183c39";
      context.fillRect(-13, -12, 26, 24);
      context.strokeRect(-13, -12, 26, 24);
      // Image silhouette and shaded polygon faces survive intermediate degradation.
      context.fillStyle = "#36b7bb";
      context.beginPath(); context.moveTo(-11, 9); context.lineTo(-3, -3);
      context.lineTo(3, 3); context.lineTo(8, -6); context.lineTo(11, 9); context.closePath(); context.fill();
      if (detail >= 4) {
        context.fillStyle = "#93e2d4";
        context.fillRect(-8, -8, 3, 3);
        context.beginPath(); context.moveTo(-3, -3); context.lineTo(-1, 9); context.lineTo(-11, 9); context.closePath(); context.fill();
        context.strokeRect(-16, -15, 32, 30);
      }
      if (detail === 5) {
        context.fillStyle = "#00f2fe";
        for (let i = 0; i < 5; i++) context.fillRect(-10 + i * 5, 15, 2, 2);
        context.strokeStyle = "#74cabc";
        for (let y = -4; y <= 8; y += 4) {
          context.beginPath(); context.moveTo(-11, y); context.lineTo(11, y); context.stroke();
        }
        context.fillRect(7, -9, 2, 2);
      } else if (detail === 4) {
        context.fillStyle = "#08120e";
        context.fillRect(9, -12, 4, 4); // Missing image corner without clearing the board.
      }
    } else if (detail === 2) {
      context.fillStyle = "#183c39"; context.fillRect(-13, -12, 26, 24);
      context.strokeRect(-13, -12, 26, 24);
      context.fillStyle = "#36b7bb";
      // Stepped silhouette: recognizable image, no facets or highlights.
      for (const [x, y, h] of [[-11, 3, 6], [-6, -2, 11], [-1, 3, 6], [4, -7, 16]]) context.fillRect(x, y, 5, h);
    } else if (detail === 1) {
      context.fillStyle = "#36b7bb";
      // Coarse disconnected pixels with missing corners and image components.
      for (const [x, y] of [[-12, -10], [-4, -10], [-12, -2], [4, -2], [-4, 6], [4, 6]]) context.fillRect(x, y, 7, 7);
      context.strokeRect(-14, -12, 28, 26);
    } else {
      // No solid fill: skeletal image mesh signals almost-processed work.
      context.strokeRect(-12, -10, 24, 20);
      context.beginPath(); context.moveTo(-12, 10); context.lineTo(0, -10);
      context.lineTo(12, 10); context.moveTo(-12, -10); context.lineTo(12, 10); context.stroke();
    }
    context.fillStyle = "#e2f1e8";
    context.font = "bold 9px monospace";
    context.textAlign = "center";
    if (showLabel) context.fillText(layer.label, 0, -19);
  }

  function drawCryptojacker(boss) {
    const x0 = boss.x;
    const phase = cryptojackerPhase(boss);
    const exposed = frame < boss.exposedUntil;
    const angry = bossHazards.some(h => h.type === "slam" && h.impact === undefined);
    const hot = phase === 3 ? "#ff385c" : phase === 2 ? "#ff8a30" : "#ffb830";
    const edge = frame < boss.hitFlashUntil ? "#ffffff" : exposed ? "#ffffff" : hot;
    const headW = 140;
    if (phase === 3 && frame % 4 === 0) addParticles(x0 + Math.random() * headW, Math.random() * H, "#ff385c", 1);

    ctx.save();
    const bossAreaWidth = W - CRYPTOJACKER.frontX;
    ctx.translate(x0 + bossAreaWidth, boss.y);
    preserveLocalProportions();
    ctx.shadowColor = angry ? "#ff385c" : edge;
    ctx.shadowBlur = angry || exposed || frame < boss.hitFlashUntil ? 16 : 0;
    const spriteDrawn = drawSpriteFrame(HoverBoss, {
      maxWidth: bossAreaWidth,
      maxHeight: (H - 12) / 2,
      sizeScale: SPRITE_SIZE_MULTIPLIER,
      ticksPerFrame: 10,
      cropTop: 0.22,
      cropBottom: 0.74,
      anchorX: 1,
      offsetY: Math.sin(frame * 0.08) * 4
    });
    ctx.restore();
    if (spriteDrawn) return;

    const rackX = x0 + headW - 10;
    ctx.save();

    // Back: the mining rack, one card per channel, two fans each.
    ctx.fillStyle = "#120c07";
    ctx.fillRect(rackX, 0, W - rackX + 200, H);
    for (let lane = 0; lane < LANES; lane++) {
      const top = lane * LANE_H + 6, cy = lane * LANE_H + LANE_H / 2;
      ctx.fillStyle = "#231a0e";
      ctx.fillRect(rackX + 14, top, W - rackX - 18, LANE_H - 12);
      ctx.strokeStyle = "#5a4020"; ctx.lineWidth = 1;
      ctx.strokeRect(rackX + 14, top, W - rackX - 18, LANE_H - 12);
      // Gold edge connector teeth
      ctx.fillStyle = "#8a6a2a";
      for (let t = 0; t < 10; t++) ctx.fillRect(rackX + 30 + t * 14, top + LANE_H - 18, 8, 5);
      for (const fx of [rackX + 70, rackX + 150]) {
        ctx.save(); ctx.translate(fx, cy - 4); preserveLocalProportions();
        ctx.strokeStyle = hot; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.stroke();
        ctx.rotate(frame * (0.15 + phase * 0.1) * (fx > rackX + 100 ? -1 : 1));
        for (let k = 0; k < 5; k++) {
          ctx.rotate(Math.PI * 2 / 5);
          ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(14, 7, 23, 2); ctx.stroke();
        }
        ctx.restore();
      }
      ctx.fillStyle = hot; ctx.font = "bold 9px monospace"; ctx.textAlign = "left";
      const hash = ((frame * 7 + lane * 1337) % 9000 + 1000).toString(16).toUpperCase();
      drawBoardLabel(`0x${hash} H/s`, rackX + 200, top + 14);
    }
    ctx.strokeStyle = edge; ctx.lineWidth = 3;
    ctx.strokeRect(rackX, 2, W - rackX + 200, H - 4);

    // Cables from the head into the rack
    ctx.strokeStyle = "#3a2a14"; ctx.lineWidth = 6;
    for (const cy of [70, 150, 290, 370]) {
      ctx.beginPath(); ctx.moveTo(x0 + headW - 20, H / 2 + (cy - H / 2) * 0.4);
      ctx.quadraticCurveTo(rackX - 10, cy, rackX + 14, cy); ctx.stroke();
    }

    // Front: the armored head, full height, angled like a mech helmet.
    ctx.fillStyle = "#1c1309";
    ctx.beginPath();
    ctx.moveTo(x0 + 26, 10); ctx.lineTo(x0 + headW, 4); ctx.lineTo(x0 + headW, H - 4);
    ctx.lineTo(x0 + 26, H - 10); ctx.lineTo(x0, H - 70); ctx.lineTo(x0, 70); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = 3; ctx.stroke();
    // Armor plate seams
    ctx.strokeStyle = "#4a3418"; ctx.lineWidth = 2;
    for (const y of [110, 330]) { ctx.beginPath(); ctx.moveTo(x0 + 6, y); ctx.lineTo(x0 + headW - 6, y); ctx.stroke(); }
    // Antenna with blinking tip
    ctx.strokeStyle = hot; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0 + 70, 10); ctx.lineTo(x0 + 70, -4); ctx.stroke();

    // Eyes: two hex lenses. Red and narrowed while a Hash Hammer is charging.
    for (const ey of [150, 220]) {
      ctx.save(); ctx.translate(x0 + 58, ey); preserveLocalProportions();
      const r = angry ? 15 : 18;
      ctx.fillStyle = "#050302";
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; ctx.lineTo(Math.cos(a) * (r + 6), Math.sin(a) * (r + 6)); }
      ctx.closePath(); ctx.fill();
      ctx.shadowColor = angry ? "#ff385c" : hot; ctx.shadowBlur = 14;
      ctx.fillStyle = angry ? "#ff385c" : exposed ? "#ffffff" : hot;
      ctx.beginPath();
      if (angry) ctx.rect(-r, -4, r * 2, 8);
      else for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i; ctx.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); }
      ctx.fill();
      ctx.shadowBlur = 0;
      if (!angry) { ctx.fillStyle = "#050302"; ctx.fillRect(-9, -2, 6, 4); } // pupil looks left at your cores
      ctx.restore();
    }

    // Mouth: a vent grille. It opens wide when the rig overheats and shows the hash core.
    const mouthTop = 268, mouthH = 52;
    const gap = exposed ? 28 + Math.sin(frame * 0.3) * 4 : 4 + Math.abs(Math.sin(frame * 0.05)) * 3;
    ctx.fillStyle = exposed ? "#ffffff" : "#2b1a06";
    ctx.fillRect(x0 + 14, mouthTop + mouthH / 2 - gap, headW - 34, gap * 2);
    if (exposed) {
      ctx.save(); ctx.translate(x0 + 60, mouthTop + mouthH / 2); preserveLocalProportions();
      ctx.globalAlpha = 0.35 + Math.sin(frame * 0.4) * 0.2;
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#ff385c"; ctx.font = "bold 18px monospace"; ctx.textAlign = "center";
      ctx.fillText("#", 0, 6);
      ctx.restore();
    }
    ctx.fillStyle = "#3a2a14";
    for (let t = 0; t < 7; t++) {
      const tx = x0 + 16 + t * 15;
      ctx.fillRect(tx, mouthTop + mouthH / 2 - gap - 18, 10, 18);   // upper teeth
      ctx.fillRect(tx, mouthTop + mouthH / 2 + gap, 10, 18);        // lower teeth
    }
    ctx.strokeStyle = edge; ctx.lineWidth = 2;
    ctx.strokeRect(x0 + 12, mouthTop - 20, headW - 30, mouthH + 40);

    // Name plate
    ctx.fillStyle = hot; ctx.font = "bold 10px monospace"; ctx.textAlign = "center";
    drawBoardLabel("CRYPTOJACKER", x0 + 70, 88);
    ctx.restore();
  }

  function drawBossHazards(orbLayer) {
    for (const h of bossHazards) {
      if (orbLayer !== (h.type === "orb")) continue;
      ctx.save();
      if (h.type === "slam") {
        const x0 = CRYPTOJACKER.slamFromX;
        const x1 = enemies.find(e => e.colossus)?.x ?? CRYPTOJACKER.frontX;
        const top = h.lane * LANE_H;
        if (h.impact !== undefined) {
          ctx.globalAlpha = h.impact / 14;
          ctx.fillStyle = "#ffb830";
          ctx.fillRect(x0, top + 4, x1 - x0, LANE_H - 8);
        } else {
          const progress = 1 - h.timer / h.total;
          ctx.globalAlpha = 0.18 + 0.22 * Math.abs(Math.sin(frame * (0.15 + progress * 0.35)));
          ctx.fillStyle = "#ff385c";
          ctx.fillRect(x0, top + 4, x1 - x0, LANE_H - 8);
          ctx.globalAlpha = 1;
          ctx.strokeStyle = "#ff385c";
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 2;
          ctx.strokeRect(x0, top + 4, x1 - x0, LANE_H - 8);
          ctx.setLineDash([]);
          ctx.fillStyle = "#ff385c";
          ctx.font = "bold 12px monospace";
          ctx.textAlign = "center";
          drawBoardLabel(`HASH HAMMER ${Math.ceil(h.timer / 60)}`, (x0 + x1) / 2, top + LANE_H / 2 + 4);
        }
      } else if (h.type === "drop") {
        const progress = 1 - h.timer / h.total;
        ctx.translate(h.x, h.y);
        preserveLocalProportions();
        ctx.globalAlpha = 0.25 + progress * 0.5;
        ctx.fillStyle = "#000";
        ctx.beginPath(); ctx.ellipse(0, 10, 14 + progress * 20, 5 + progress * 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#ffb830";
        ctx.lineWidth = 2;
        const fallY = -120 * (1 - progress);
        ctx.strokeRect(-14, fallY - 14, 28, 28);
        ctx.fillStyle = "#ffb830";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(h.resolution, 0, fallY + 4);
      } else {
        const orb = CRYPTOJACKER.orbs[h.kind];
        ctx.translate(h.x, h.y);
        preserveLocalProportions();
        ctx.shadowColor = orb.color;
        ctx.shadowBlur = 18;
        ctx.fillStyle = orb.color;
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.rotate(-h.spin);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.moveTo(0, -9); ctx.lineTo(0, 9); ctx.stroke();
        ctx.rotate(h.spin);
        ctx.fillStyle = orb.color;
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText(orb.short, 0, -22);
      }
      ctx.restore();
    }
  }

  function drawProceduralFighter(f) {
      if (f.unitId === COMPUTE_TURRET.id) {
        ctx.fillStyle = "#102c20"; ctx.strokeStyle = "#8ef4e6"; ctx.lineWidth = 1;
        ctx.fillRect(-11,-11,22,22); ctx.strokeRect(-11,-11,22,22);
        ctx.fillStyle = "#d49a45";
        for (let pin = -8; pin <= 8; pin += 8) { ctx.fillRect(pin-1,-14,2,3); ctx.fillRect(pin-1,11,2,3); }
        ctx.strokeStyle = "#8ef4e6"; ctx.beginPath(); ctx.arc(-2,0,6,0,Math.PI*2); ctx.stroke();
        ctx.fillStyle = "#8ef4e6"; ctx.fillRect(2,-2,12,4);
        ctx.beginPath(); ctx.moveTo(-8,-8);ctx.lineTo(-2,-8);ctx.lineTo(-2,-6);ctx.moveTo(-8,8);ctx.lineTo(-2,8);ctx.lineTo(-2,6);ctx.stroke();
      } else if (f.stationary) {
        ctx.fillStyle = "#102c20"; ctx.strokeStyle = "#77e7a2"; ctx.lineWidth = 1;
        ctx.fillRect(-11, -11, 22, 22); ctx.strokeRect(-11, -11, 22, 22);
        ctx.fillStyle = "#d49a45";
        for (let pin = -8; pin <= 8; pin += 8) { ctx.fillRect(pin - 1, -14, 2, 3); ctx.fillRect(pin - 1, 11, 2, 3); }
        ctx.strokeStyle = "#77e7a2"; ctx.beginPath(); ctx.moveTo(-6,-6);ctx.lineTo(-6,5);ctx.lineTo(6,5);ctx.moveTo(6,6);ctx.lineTo(6,-5);ctx.lineTo(-3,-5);ctx.stroke();
        ctx.fillStyle = "#d3ffe0"; ctx.font = "bold 12px monospace"; ctx.textAlign = "center"; ctx.fillText("+",0,4);
        ctx.fillStyle = "#28e070"; ctx.fillRect(7,-9,2,2);
        if (frame < f.incomePulseUntil && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { ctx.strokeStyle = "#caffda"; ctx.strokeRect(-13,-13,26,26); }
      } else if (f.unitId && f.unitId !== "scalar-core") {
      const unit = campaignUnits.find(unit => unit.id === f.unitId);
      ctx.fillStyle = "#102119";
      ctx.strokeStyle = unit.color;
      ctx.lineWidth = 2;
      const size = f.unitId === "vram-bulwark" ? 19 : 13;
      ctx.fillRect(-size, -size, size * 2, size * 2);
      ctx.strokeRect(-size, -size, size * 2, size * 2);
      ctx.fillStyle = unit.color;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(unit.glyph, 0, 4);
    } else if (f.tier === 0 || f.unitId === "scalar-core") {
      // Tier 1: Scalar CPU Wireframe Stick Figure
      ctx.strokeStyle = "#00f2fe";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -12, 5, 0, Math.PI * 2);
      ctx.moveTo(0, -7); ctx.lineTo(0, 6);
      ctx.moveTo(-7, -2); ctx.lineTo(7, -2);
      ctx.moveTo(0, 6); ctx.lineTo(-6, 15);
      ctx.moveTo(0, 6); ctx.lineTo(6, 15);
      ctx.stroke();
    } else if (f.tier === 1) {
      // Tier 2: SIMD 4-Unit Vector Squad
      for (let s = 0; s < 4; s++) {
        const ox = (s % 2) * 12 - 6;
        const oy = Math.floor(s / 2) * 18 - 9;
        ctx.fillStyle = "#28e070";
        ctx.strokeStyle = "#062112";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ox + 8, oy);
        ctx.lineTo(ox - 5, oy - 7);
        ctx.lineTo(ox - 5, oy + 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (f.tier === 2) {
      // Tier 3: GPU 32-Thread Warp Phalanx (4x8 Grid of Knights)
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const ox = c * 8 - 12;
          const oy = r * 9 - 14;
          const isStalledHalf = f.diverged && ((r + f.divergedPhase) % 2 === 0);
          ctx.fillStyle = isStalledHalf ? "#ff385c" : "#00f2fe";
          ctx.fillRect(ox, oy, 6, 6);
        }
      }
      // Energy Shield Front
      ctx.strokeStyle = f.diverged ? "#ff385c" : "#00f2fe";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(16, -20);
      ctx.lineTo(22, 0);

      ctx.lineTo(16, 20);
      ctx.stroke();

      if (f.diverged) {
        ctx.fillStyle = "#ff385c";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText("DIVERGED (1-BRANCH)", 0, -26);
      }
    } else if (f.tier === 3) {
      // Tier 4: Tensor Core 4x4 Matrix Mech
      ctx.fillStyle = "#d49a45";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.fillRect(-18, -22, 36, 44);
      ctx.strokeRect(-18, -22, 36, 44);
      // Glowing Matrix Core
      ctx.fillStyle = "#00f2fe";
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillRect(-10 + c * 8, -12 + r * 9, 5, 5);
        }
      }
    }
  }

  function draw() {
    syncCanvasResolution();
    ctx.clearRect(0, 0, W, H);
    if (frame < shakeUntil && state === "play") {
      const power = Math.min(6, (shakeUntil - frame) * 0.4);
      ctx.translate((Math.random() - 0.5) * power, (Math.random() - 0.5) * power);
    }
    ctx.textAlign = "left";

    // 1. Draw PCB Lanes & Copper Traces
    for (let i = 0; i < LANES; i++) {
      const y0 = i * LANE_H;
      ctx.fillStyle = i === activeLane ? "rgba(0, 242, 254, 0.06)" : (i % 2 === 0 ? "#0d261c" : "#0a1f17");
      ctx.fillRect(0, y0, W, LANE_H);

      // Gold PCB Bus Traces
      ctx.strokeStyle = i === activeLane ? "rgba(0, 242, 254, 0.65)" : "#1c4d38";
      ctx.lineWidth = 2;
      for (let t = -1; t <= 1; t++) {
        ctx.beginPath();
        ctx.moveTo(SOCKET_X, y0 + LANE_H / 2 + t * 18);
        ctx.lineTo(W, y0 + LANE_H / 2 + t * 18);
        ctx.stroke();
      }

      // Lane Divider
      ctx.strokeStyle = "#254d3a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(W, y0);
      ctx.stroke();

      if (!getActiveLaneIndices().includes(i)) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
        ctx.fillRect(SOCKET_X, y0, W - SOCKET_X, LANE_H);
        ctx.save();
        ctx.textAlign = "left";
        ctx.font = "bold 12px monospace";
        ctx.fillStyle = "#698477";
        drawBoardLabel(`BUS CHANNEL ${i} // OFFLINE`, SOCKET_X + 12, y0 + 24);
        ctx.restore();
        continue;
      }

      if (laneCached[i]) {
        ctx.fillStyle = "rgba(40, 224, 112, 0.08)";
        ctx.fillRect(SOCKET_X, y0, W - SOCKET_X, LANE_H);
        ctx.fillStyle = "#28e070";
        ctx.font = "bold 11px monospace";
        drawBoardLabel("⚡ L1 SHARED MEMORY (+35% WARP SPD)", SOCKET_X + 12, y0 + LANE_H - 8);
      }

      if (laneCoalesceTimer[i] > 0) {
        const pct = laneCoalesceTimer[i] / COALESCE_WINDOW;
        ctx.fillStyle = `rgba(0, 242, 254, ${0.05 + 0.07 * (0.5 + 0.5 * Math.sin(frame * 0.3))})`;
        ctx.fillRect(SOCKET_X, y0, W - SOCKET_X, LANE_H);
        const dpr = window.devicePixelRatio || 1;
        const barW = Math.min(W - SOCKET_X - 28, Math.max(260, 210 * dpr / renderScaleX));
        const barX = W - barW - 14;
        const barY = y0 + LANE_H - 8;
        ctx.fillStyle = "#00f2fe";
        // Keep the action prompt readable even when the board is shallow.
        ctx.font = `bold ${12 * dpr / Math.min(renderScaleX, renderScaleY)}px monospace`;
        drawBoardLabel("SYNC // DISPATCH NOW [SPACE]", barX, barY - 6);
        ctx.fillStyle = "rgba(0, 242, 254, 0.2)";
        ctx.fillRect(barX, barY, barW, 4);
        ctx.fillStyle = "#00f2fe";
        ctx.fillRect(barX, barY, barW * pct, 4);
      }

      // Lane Label & Wave Preview Badge
      const laneEnemies = enemies.filter(e => e.lane === i);
      const hasGround = laneEnemies.some(e => e.kind === "ground");
      const hasFlying = laneEnemies.some(e => e.kind === "flying");
      const isMixed = hasGround && hasFlying;

      ctx.fillStyle = i === activeLane ? "#00f2fe" : "#8aa899";
      ctx.font = "bold 12px monospace";
      drawBoardLabel(`BUS LANE ${i} ${i === activeLane ? "[ACTIVE]" : ""}`, SOCKET_X + 12, y0 + 18);

      if (isMixed) {
        const legacyHazard = activeCampaignLevelId === null && getActiveConfig().mechanics.divergence;
        ctx.fillStyle = legacyHazard ? "#ff385c" : "#8aa899";
        drawBoardLabel(legacyHazard ? "⚠ MIXED WAVE (WARP DIVERGENCE HAZARD)" : "MIXED WORKLOADS // GROUND + AIR", W - 275, y0 + 18);
      } else if (hasGround || hasFlying) {
        ctx.fillStyle = "#28e070";
        drawBoardLabel(`✓ UNIFORM WAVE (${hasGround ? "GROUND" : "AIR"})`, W - 210, y0 + 18);
      }
    }

    // 2. Draw Left Motherboard CPU/GPU Socket
    ctx.fillStyle = "#143326";
    ctx.strokeStyle = "#d49a45";
    ctx.lineWidth = 3;
    ctx.fillRect(8, 8, SOCKET_X - 16, H - 16);
    ctx.strokeRect(8, 8, SOCKET_X - 16, H - 16);

    drawInstallationSockets();
    drawSafeguards();

    // Socket Pins
    ctx.fillStyle = "#d49a45";
    for (let y = 24; y < H - 24; y += 16) {
      ctx.fillRect(SOCKET_X - 8, y, 8, 6);
    }


    // Draw the final boss behind the fighters.
    const rig = enemies.find(e => e.colossus);
    if (rig) drawCryptojacker(rig);

    // 3. Draw Fighters
    for (const f of fighters) {
      ctx.save();
      ctx.translate(f.x, f.y);
      preserveLocalProportions();

      const unitId = f.unitId ?? (f.tier === 0 ? "scalar-core" : undefined);
      const largeSprite = largeFighterSprites.has(unitId);
      const maxWidth = largeSprite ? 168 : (unitId === "vram-bulwark" ? 74 : 64);
      const sizeScale = (unitId === "scalar-core" ? 1 : SPRITE_SIZE_MULTIPLIER) * (unitId === "rapid-core" ? 1.1 : 1);
      const sprite = drawSpriteFrame(fighterSprites[unitId], {
        maxWidth,
        // Keep visible bodies inside their lane; simulation hitboxes remain unchanged.
        maxHeight: Math.min(largeSprite ? 105 : 58, LANE_H * 0.72 * renderScaleY / renderScaleX / sizeScale),
        sizeScale
      });
      if (!sprite) drawProceduralFighter(f);

      if (frame < (f.hitFlashUntil || 0)) {
        const width = sprite ? sprite.width + 4 : 36;
        const height = sprite ? sprite.height + 4 : 40;
        ctx.strokeStyle = "#ffb830";
        ctx.lineWidth = 2;
        ctx.strokeRect(-width / 2, -height / 2, width, height);
      }

      // Leave room above the sprite for its health bar.
      const healthY = sprite ? Math.max(4 - f.y, -sprite.height / 2 - 8) : -24;
      ctx.fillStyle = "#000";
      ctx.fillRect(-16, healthY, 32, 4);
      ctx.fillStyle = "#28e070";
      ctx.fillRect(-16, healthY, 32 * (f.hp / f.maxHp), 4);
      ctx.restore();
    }

    drawBossHazards(false);

    // 4. Draw workloads; suppress colliding labels while retaining all sprites.
    const workloadLabels = [];
    for (const e of enemies) {
      if (e.bossPart || e.colossus) continue;
      ctx.save();
      const y = e.y + (e.contactOffsetY || 0);
      ctx.translate(e.x, y);
      preserveLocalProportions();
      let bossHealthY = -38;
      if (e.workloadId === "render-task") {
        const labelY = e.y + (e.contactOffsetY || 0) - 19 * renderScaleX / renderScaleY;
        const showLabel = !workloadLabels.some(p => Math.abs(p.x - e.x) < 30 && Math.abs(p.y - labelY) < 12 * renderScaleX / renderScaleY);
        if (showLabel) workloadLabels.push({ x: e.x, y: labelY });
        drawRenderTask(e, showLabel);
      } else if (e.isBoss && e.bossId === 5) {
        ctx.save();
        const angle = -(e.crawlDir || 0) * 0.25;
        ctx.rotate(angle);
        const sprite = drawSpriteFrame(SpiderBoss, {
          maxWidth: 120, maxHeight: 80, sizeScale: SPRITE_SIZE_MULTIPLIER,
          cropTop: 0.28, cropBottom: 0.67
        });
        if (!sprite) {
        ctx.strokeStyle = "#ff385c";
        ctx.lineWidth = 3;
        for (let leg = 0; leg < 8; leg++) {
          const side = leg < 4 ? -1 : 1; // -1 = top legs, 1 = bottom legs
          const row = leg % 4;           // 0 = front (left), 3 = rear (right)
          const baseX = -14 + row * 9;
          const spread = (row - 1.5) * 7;
          const stride = Math.sin(frame * 0.22 + leg * 1.5) * 6;
          ctx.beginPath();
          ctx.moveTo(baseX, side * 14);
          ctx.lineTo(baseX + spread * 0.7 + stride * 0.5, side * 26);
          ctx.lineTo(baseX + spread * 1.4 + stride, side * 38);
          ctx.stroke();
        }
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const angle = (Math.PI * 2 * i) / 8;
          const x = Math.cos(angle) * 24;
          const y = Math.sin(angle) * 24;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = "#4a0816";
        ctx.fill();
        ctx.strokeStyle = "#ff385c";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // 4 Eyes facing left toward the motherboard socket
        for (let eye = 0; eye < 4; eye++) {
          ctx.fillStyle = eye % 2 === 0 ? "#00f2fe" : "#ff385c";
          ctx.beginPath();
          ctx.arc(-16, -9 + eye * 6, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        }
        ctx.restore();
        if (sprite) {
          const halfHeight = (sprite.width * Math.abs(Math.sin(angle)) +
            sprite.height * Math.abs(Math.cos(angle))) / 2;
          bossHealthY = Math.max(4 - y, Math.min(bossHealthY, -halfHeight - 8));
        }
      } else if (e.kind === "ground") {
        // Ground workload: Segmented Red Crawler
        ctx.fillStyle = "#ff385c";
        for (let s = 0; s < 3; s++) {
          ctx.beginPath();
          ctx.arc(s * 6 - 6, Math.sin(frame * 0.15 + s) * 3, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Flying Air Workload: Purple Diamond Wing
        ctx.fillStyle = "#c966ff";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(0, -10);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      if (e.isBoss) {
        ctx.fillStyle = "#050c09";
        ctx.fillRect(-24, bossHealthY, 48, 5);
        ctx.fillStyle = "#ff385c";
        ctx.fillRect(-24, bossHealthY, 48 * (e.hp / e.maxHp), 5);
      } else if (!e.workloadId) {
        ctx.fillStyle = "#000";
        ctx.fillRect(-12, -16, 24, 3);
        ctx.fillStyle = "#ff385c";
        ctx.fillRect(-12, -16, 24 * (e.hp / e.maxHp), 3);
      }
      ctx.restore();
    }

    drawBossHazards(true); // Rolling orbs ride above units.

    // 5. Draw Projectiles & Matrix Blasts
    for (const p of projectiles) {
      ctx.strokeStyle = p.color;
      if (p.explosion) {
        ctx.save();
        ctx.globalAlpha = p.life / 14;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x1, p.y1, p.radius * (1 - p.life / 28), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.matrix) {
        ctx.fillStyle = "rgba(255, 184, 48, 0.28)";
        ctx.fillRect(p.x0, p.y0 - 28, p.x1 - p.x0, 56);
        ctx.strokeRect(p.x0, p.y0 - 28, p.x1 - p.x0, 56);
      } else {
        ctx.lineWidth = p.precision ? 4 : 2.5;
        ctx.beginPath();
        // Keep the muzzle attached to uniformly rendered campaign cores.
        const startX = p.sourceX === undefined ? p.x0
          : p.sourceX + (p.x0 - p.sourceX) * Math.min(renderScaleX, renderScaleY) / renderScaleX;
        ctx.moveTo(startX, p.y0);
        ctx.lineTo(p.x1, p.y1);
        ctx.stroke();
      }
    }

    // 6. Particles & Floaters
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, 3, 3);
    }
    for (const fl of floaters) {
      ctx.globalAlpha = Math.max(0, fl.life);
      ctx.fillStyle = fl.color;
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      if (fl.generatorEffect && Math.min(renderScaleX, renderScaleY) < .75 * (window.devicePixelRatio || 1)) {
        // Keep payout text readable on narrow boards without enlarging socket geometry.
        const dpr = window.devicePixelRatio || 1;
        ctx.font = `bold ${10 * dpr / Math.min(renderScaleX, renderScaleY)}px monospace`;
        const labelX = 280 + fl.generatorPosition * 66 * dpr / renderScaleX;
        drawBoardLabel(fl.text, labelX, fl.y - (fl.generatorPosition - 1) * 18);
      } else drawBoardLabel(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;

    if (thermalThrottled) {
      const hazeAlpha = 0.08 + Math.sin(frame * 0.12) * 0.04;
      ctx.fillStyle = `rgba(255, 80, 30, ${hazeAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    const boss = enemies.find(e => e.isBoss);
    if (boss) {
      const barX = (W - 380) / 2;
      const barY = 8;
      ctx.fillStyle = "#050c09";
      ctx.fillRect(barX, barY, 380, 16);
      ctx.strokeStyle = "#ff385c";
      ctx.lineWidth = 2;
      ctx.strokeRect(barX, barY, 380, 16);
      const exposed = boss.colossus && frame < boss.exposedUntil;
      ctx.fillStyle = boss.colossus ? (exposed ? "#ffffff" : "#ffb830") : "#ff385c";
      ctx.fillRect(barX, barY, 380 * (boss.hp / boss.maxHp), 16);
      if (boss.colossus) {
        // Phase notches at the HP thresholds.
        ctx.fillStyle = "#050c09";
        CRYPTOJACKER.phaseAt.forEach(t => ctx.fillRect(barX + 380 * t - 1, barY, 2, 16));
      }
      ctx.fillStyle = "#fff";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      const status = boss.colossus ? (boss.entering ? " · BOOTING" : frame < boss.exposedUntil ? " · CORE EXPOSED x2" : ` · PHASE ${cryptojackerPhase(boss)}`) : "";
      ctx.fillStyle = boss.colossus && frame < boss.exposedUntil ? "#050c09" : "#fff";
      drawBoardLabel(`${boss.name}: ${Math.ceil(boss.hp)} / ${boss.maxHp} HP${status}`, W / 2, barY + 12);
    }
    drawCryptoTokens();
  }

  function updateHud() {
    drawCpuSocketHud();
    updateCryptoDisplay();
    $("mission-gpu").textContent = `GPU: ${missionHardware.name}`;
    document.getElementById("passive-income").textContent = `IDLE // +${PASSIVE_FLOPS_AMOUNT} / ${PASSIVE_FLOPS_INTERVAL_MS / 1000}s`;
    const cfg = getActiveConfig();
    document.getElementById("hp-bar").style.width = `${socketHp}%`;
    document.getElementById("hp-val").textContent = `${socketHp}%`;
    document.getElementById("bw-bar").style.width = `${(bwCurrent / bwMax) * 100}%`;
    document.getElementById("bw-val").textContent = `${Math.round(bwCurrent)} / ${displayPerformanceValue(bwMax)} GB/s`;
    document.getElementById("flops-val").textContent = campaignDev ? "\u221e" : Math.floor(flops);
    document.getElementById("wave-val").textContent = Number.isFinite(cfg.targetWaves) ? `${wave} / ${cfg.targetWaves}` : String(wave);
    document.getElementById("espd-val").textContent = `x${enemySpeedMult().toFixed(2)}`;
    document.getElementById("spawn-bar").style.width = `${(spawnTimer / spawnInterval) * 100}%`;
    const autoToggle = document.getElementById("btn-auto-dispatch");
    autoToggle.textContent = `AUTO ${autoDispatchEnabled ? "ON" : "OFF"} [A]`;
    autoToggle.setAttribute("aria-pressed", String(autoDispatchEnabled));
    autoToggle.disabled = state !== "play";
    document.getElementById("spawner-status").textContent = !autoDispatchEnabled ? "OFF" : bwStalled ? "STALLED // BANDWIDTH" : activeCampaignLevelId !== null && flops < effectiveFlopsCost(campaignUnits[0]) ? "WAITING // FLOPS" : "ACTIVE";
    updateCacheButton();
    updateSystemUpgradeCards();
    const thermalOn = cfg.mechanics.thermal;
    $("thermal-stat").hidden = !thermalOn;
    $("legacy-upgrades").hidden = activeCampaignLevelId !== null || $("btn-upg-cache").hidden;
    if (thermalOn) {
      $("therm-bar").style.width = `${(heatCurrent / heatMax) * 100}%`;
      $("therm-val").textContent = `${Math.round(heatCurrent)} / ${heatMax} W`;
    }
  }


  // ---------- Screens: menu, pause, guide, game over ----------
  const $ = (id) => document.getElementById(id);
  const menuEl = $("menu");
  const pauseEl = $("pause");
  const modalEl = $("modal");
  const campaignEl = $("campaign");
  const rewardEl = $("unit-reward");
  const settingsEl = $("audio-settings");
  let lastHoveredUiBtn = null;

  // Single campaign unit source for ownership, cards, rewards, and fighter stats.
  // Legacy TIERS remain the non-campaign roster. Rates are simulation steps.
  const COMPUTE_GENERATOR = Object.freeze({ id: "compute-generator", name: "Compute Generator", role: "Stationary / Income",
    description: "+5 FLOPS / 3s. Install in a left socket. Spendable FLOPS is a game abstraction of compute capacity.",
    stationary: true, hp: 100, dmg: 0, rate: Infinity, range: 0, speed: 0, flopsCost: 50, bwCost: 12, heatCost: 0,
    incomeAmount: 5, incomeIntervalMs: 3000, attackType: "none", color: "#77e7a2", glyph: "+", artwork: null });
  const campaignUnits = [
    { id: "scalar-core", name: "Scalar Core", role: "Balanced", description: "Balanced starting defense core.", starting: true, hp: 85, dmg: 24, rate: 28, range: 28, speed: 1.35, flopsCost: 15, bwCost: 12, heatCost: 5, attackType: "single", color: "#00f2fe", glyph: "S", artwork: null },
    { id: "rapid-core", name: "Rapid Core", role: "Rapid Fire", description: "Low-damage, high-fire-rate GPU defense core.", hp: 75, dmg: 10, rate: 8, range: 65, speed: 1.35, flopsCost: 20, bwCost: 16, heatCost: 8, attackType: "single", color: "#28e070", glyph: ">>", artwork: null },
    { id: "vram-bulwark", name: "VRAM Bulwark", role: "Defense", description: "Extremely durable defensive unit designed to hold a lane.", hp: 650, dmg: 8, rate: 65, range: 30, speed: 0.65, flopsCost: 20, bwCost: 24, heatCost: 8, attackType: "single", color: "#d49a45", glyph: "[]", artwork: null },
    { id: "raster-bomber", name: "Raster Bomber", role: "Area Damage", description: "Slow-firing artillery unit whose attacks damage groups of workloads.", hp: 100, dmg: 95, rate: 100, range: 145, speed: 0.8, flopsCost: 25, bwCost: 28, heatCost: 16, attackType: "splash", splashRadius: 48, color: "#ffb830", glyph: "*", artwork: null },
    { id: "ray-core", name: "Ray Core", role: "Precision", description: "Long-range, high-damage, slow-firing precision unit.", hp: 70, dmg: 200, rate: 140, range: 300, speed: 0.85, flopsCost: 25, bwCost: 32, heatCost: 20, attackType: "precision", color: "#c966ff", glyph: "+", artwork: null }
  ];
  campaignUnits.push(COMPUTE_GENERATOR);
  const COMPUTE_TURRET = Object.freeze({ ...campaignUnits[0], id: "compute-turret", name: "Compute Turret",
    starting: false, stationary: true, speed: 0, role: "Stationary / Defense",
    description: "Fixed defensive processor. Scalar firepower; click a left socket to install. Fictional hardware combat.",
    color: "#8ef4e6", glyph: "◎" });
  campaignUnits.push(COMPUTE_TURRET);
  const FIRST_CLEAR_REWARDS = {
    8: [{ type: "unit", unitId: "compute-turret" }],
    6: [{ type: "unit", unitId: "compute-generator" }],
    1: [{ type: "unit", unitId: "rapid-core" }, { type: "upgrade", upgradeId: "memory-compression" }],
    2: [{ type: "unit", unitId: "vram-bulwark" }],
    3: [{ type: "unit", unitId: "raster-bomber" }, { type: "upgrade", upgradeId: "warp-scheduler" }],
    4: [{ type: "unit", unitId: "ray-core" }, { type: "upgrade", upgradeId: "compute-optimization" }],
    5: [{ type: "upgrade", upgradeId: "core-overclock" }],
    7: [{ type: "upgrade", upgradeId: "thermal-management" }]
  };

  // Stable IDs are progression order: 5 and 10 are bosses, normal levels are 1–8.
  // Artwork paths and gameplayConfig are reserved for future content; combat is unchanged.
  const campaignSectors = ["SYSTEM PERIMETER", "CORE NETWORK"];
  const TIER_UNLOCK_LEVEL = [1, 1, 3, 8];
  const DEFAULT_CONFIG = {
    activeLanes: 5,
    startingBandwidth: 100, bandwidthRecovery: 0.16,
    targetWaves: Infinity,
    startingFlops: 150,
    maxTier: 3,
    allowMixedWaves: true,
    mechanics: { divergence: true, coalescing: true, sharedMemory: true, thermal: true },
    threat: "ENDLESS",
    objective: "Survive as many waves as possible."
  };
  const LEVEL_CONFIGS = [
    null,
    { activeLanes: 1, targetWaves: 3, startingFlops: 150, maxTier: 1, allowMixedWaves: false, mechanics: { divergence: false, coalescing: true, sharedMemory: false, thermal: false }, threat: "LOW", objective: "Clear 3 uniform waves. Learn lane routing & VRAM stalls." },
    { activeLanes: 3, targetWaves: 4, startingFlops: 160, maxTier: 1, allowMixedWaves: false, mechanics: { divergence: false, coalescing: true, sharedMemory: false, thermal: false }, threat: "LOW", objective: "Clear 4 waves across 3 channels. Deploy Rapid Cores & upgrade VRAM." },
    { activeLanes: 5, targetWaves: 4, startingFlops: 200, maxTier: 2, allowMixedWaves: true, mechanics: { divergence: true, coalescing: true, sharedMemory: false, thermal: false }, threat: "MODERATE", objective: "All 5 channels online. Use Bulwarks to hold mixed waves." },
    { activeLanes: 5, targetWaves: 5, startingFlops: 220, maxTier: 2, allowMixedWaves: true, mechanics: { divergence: true, coalescing: true, sharedMemory: false, thermal: false }, threat: "MODERATE", objective: "Clear 5 mixed waves. Sync manual drops with Auto-Spawner (-50% BW)." },
    { activeLanes: 5, targetWaves: 5, startingFlops: 260, maxTier: 2, allowMixedWaves: true, mechanics: { divergence: true, coalescing: true, sharedMemory: false, thermal: false }, threat: "HIGH (SECTOR BOSS)", objective: "Survive Sector 1 Boss waves to breach Core Network." },
    { activeLanes: 5, targetWaves: 5, startingFlops: 280, maxTier: 2, allowMixedWaves: true, mechanics: { divergence: true, coalescing: true, sharedMemory: true, thermal: false }, threat: "HIGH", objective: "Use your earned cores to hold the Core Network." },
    { activeLanes: 5, targetWaves: 6, startingFlops: 300, maxTier: 2, allowMixedWaves: true, mechanics: { divergence: true, coalescing: true, sharedMemory: true, thermal: false }, threat: "HIGH", objective: "Hold 6 high-speed waves across all 5 bus channels." },
    { activeLanes: 5, targetWaves: 6, startingFlops: 350, maxTier: 3, allowMixedWaves: true, mechanics: { divergence: true, coalescing: true, sharedMemory: true, thermal: true }, threat: "SEVERE", objective: "Thermal Throttling active. Manage heat while deploying your cores." },
    { activeLanes: 5, targetWaves: 7, startingFlops: 380, maxTier: 3, allowMixedWaves: true, mechanics: { divergence: true, coalescing: true, sharedMemory: true, thermal: true }, threat: "SEVERE", objective: "Endure 7 heavy waves under thermal load." },
    { activeLanes: 5, targetWaves: 7, startingFlops: 450, maxTier: 3, allowMixedWaves: true, mechanics: { divergence: true, coalescing: true, sharedMemory: true, thermal: true }, threat: "CRITICAL (FINAL BOSS)", objective: "Take down the Cryptojacker rig and reclaim the GPU." }
  ];
  // Explicit mission allowlists: future missions can intentionally restrict any upgrade.
  LEVEL_CONFIGS.slice(1).forEach((config, index) => {
    config.startingBandwidth = [80, 85, 90, 95][index] || 100;
    config.bandwidthRecovery = 0.16;
    config.systemUpgrades = SYSTEM_UPGRADES.filter(item => item.unlockAfter < index + 1).map(item => item.id);
  });
  DEFAULT_CONFIG.systemUpgrades = SYSTEM_UPGRADES.map(item => item.id);

  // Weights sum to 100; interpolate by mission wave. Caps count starting fidelity,
  // including degraded survivors, so wave boundaries cannot stack rare tasks.
  const RENDER_PROFILES = [
    { early: [0, 75, 23, 2, 0, 0], late: [0, 60, 34, 6, 0, 0], complexity: 1.00, onlyRender: true, maxAlive: [Infinity, Infinity, Infinity, 2, 0, 0] },
    { early: [0, 50, 38, 11, 1, 0], late: [0, 36, 43, 18, 3, 0], complexity: 1.05, onlyRender: true, maxAlive: [Infinity, Infinity, Infinity, Infinity, 1, 0] },
    { early: [0, 20, 44, 30, 5, 1], late: [0, 12, 40, 37, 9, 2], complexity: 1.10, maxAlive: [Infinity, Infinity, Infinity, Infinity, 2, 1] },
    { early: [0, 12, 38, 35, 12, 3], late: [0, 8, 30, 38, 18, 6], complexity: 1.15, maxAlive: [Infinity, Infinity, Infinity, Infinity, 3, 1] },
    { early: [3, 12, 30, 32, 18, 5], late: [2, 8, 24, 34, 24, 8], complexity: 1.20, maxAlive: [Infinity, Infinity, Infinity, Infinity, 4, 2] }
  ];
  const CAMPAIGN_COMPLEXITY = [1, 1.05, 1.10, 1.15, 1.20, 1.25, 1.30, 1.35, 1.40, 1.45];
  LEVEL_CONFIGS.slice(1).forEach((config, i) => {
    config.renderTasks = { ...RENDER_PROFILES[Math.min(i, 4)], complexity: CAMPAIGN_COMPLEXITY[i] };
  });
  DEFAULT_CONFIG.renderTasks = { ...RENDER_PROFILES[4], complexity: 1 };

  // Explicit mission permissions, separate from permanent ownership/rewards.
  // Sector 2 has no new restrictions: null retains its existing owned-unit roster.
  const MISSION_ROSTERS = {
    1: ["scalar-core"],
    2: ["scalar-core", "rapid-core"],
    3: ["scalar-core", "rapid-core", "vram-bulwark"],
    4: ["scalar-core", "rapid-core", "vram-bulwark", "raster-bomber"],
    5: ["scalar-core", "rapid-core", "vram-bulwark", "raster-bomber", "ray-core"]
  };
  const campaignLevels = Array.from({ length: 10 }, (_, index) => {
    const id = index + 1;
    const boss = id === 5 || id === 10;
    const number = id;
    return {
      id, sector: id <= 5 ? 1 : 2, type: boss ? "boss" : "normal",
      name: boss ? (id === 5 ? "SECTOR BOSS" : "FINAL BOSS") : `LEVEL ${String(number).padStart(2, "0")}`,
      label: boss ? (id === 5 ? "LEGACY PROCESSOR" : "CRYPTOJACKER") : `NODE ${String(number).padStart(2, "0")}`,
      number: boss ? "BOSS" : String(number).padStart(2, "0"),
      islandArtwork: null, bossArtwork: null, gameplayConfig: LEVEL_CONFIGS[id],
      firstClearRewards: FIRST_CLEAR_REWARDS[id] || [],
      availableUnits: MISSION_ROSTERS[id] || null
    };
  });
  function getActiveConfig() {
    const level = campaignLevels.find(l => l.id === activeCampaignLevelId);
    return level?.gameplayConfig || DEFAULT_CONFIG;
  }
  function getActiveLaneIndices() {
    const configured = getActiveConfig().activeLanes;
    const count = Number.isInteger(configured) ? Math.max(1, Math.min(LANES, configured)) : LANES;
    const start = Math.floor((LANES - count) / 2);
    return Array.from({ length: count }, (_, i) => start + i);
  }

  function randomActiveLane(exclude = null) {
    const active = getActiveLaneIndices();
    const alternatives = active.filter(lane => lane !== exclude);
    const pool = alternatives.length ? alternatives : active;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const CAMPAIGN_KEY = "kd_campaign_progress_v1";
  let campaignDev = new URLSearchParams(window.location.search).get("campaignDev") === "1";
  let campaignStorageAvailable = true;
  let campaignSector = 1;
  let selectedCampaignLevelId = null;
  let activeCampaignLevelId = null;
  let campaignProgress = loadCampaignProgress();
  const CAMPAIGN_UNITS_KEY = "kd_campaign_units_v1";
  let unitStorageAvailable = true;
  let pendingRewards = [];
  const unlockedCampaignUnitIds = loadCampaignUnits();

  // Permanent definitions only. Bonuses are fractions and are NOT applied to combat yet.
  const GPU_CATALOG = Object.freeze([
    { id: "vector_g1", name: "Vector G1", generation: 1, architecture: "Compute", description: "Parallel arithmetic emphasizes workload processing.", computeBonus: 0.05, bandwidthBonus: 0, coolingBonus: 0, price: 30, completionRequirement: 1, position: 0 },
    { id: "buffer_m1", name: "Buffer M1", generation: 1, architecture: "Memory", description: "Memory bandwidth supports transfers between VRAM and processing cores.", computeBonus: 0, bandwidthBonus: 0.05, coolingBonus: 0, price: 30, completionRequirement: 1, position: 1 },
    { id: "fusion_e1", name: "Fusion E1", generation: 1, architecture: "Balanced", description: "Compute, memory and cooling contribute to a balanced system.", computeBonus: 0.025, bandwidthBonus: 0.025, coolingBonus: 0.05, price: 30, completionRequirement: 1, position: 2 },
    { id: "vector_g2", name: "Vector G2", generation: 2, architecture: "Compute", description: "Greater compute throughput processes arithmetic workloads faster.", computeBonus: 0.15, bandwidthBonus: 0, coolingBonus: 0, price: 250, completionRequirement: 3, position: 3 },
    { id: "buffer_m2", name: "Buffer M2", generation: 2, architecture: "Memory", description: "A stronger memory subsystem supports larger transfer demands.", computeBonus: 0, bandwidthBonus: 0.20, coolingBonus: 0, price: 250, completionRequirement: 3, position: 4 },
    { id: "fusion_e2", name: "Fusion E2", generation: 2, architecture: "Balanced", description: "Balanced resources help avoid shifting pressure onto one subsystem.", computeBonus: 0.075, bandwidthBonus: 0.10, coolingBonus: 0.15, price: 250, completionRequirement: 3, position: 5 },
    { id: "vector_g3", name: "Vector G3", generation: 3, architecture: "Compute", description: "High compute throughput benefits from supporting memory bandwidth.", computeBonus: 0.30, bandwidthBonus: 0.05, coolingBonus: 0, price: 650, completionRequirement: 7, position: 6 },
    { id: "buffer_m3", name: "Buffer M3", generation: 3, architecture: "Memory", description: "Wide memory bandwidth feeds cores while cooling supports sustained use.", computeBonus: 0.05, bandwidthBonus: 0.35, coolingBonus: 0.05, price: 650, completionRequirement: 7, position: 7 },
    { id: "fusion_e3", name: "Fusion E3", generation: 3, architecture: "Balanced", description: "Cooling complements compute and memory resources under sustained load.", computeBonus: 0.15, bandwidthBonus: 0.15, coolingBonus: 0.30, price: 650, completionRequirement: 7, position: 8 }
  ].map(gpu => Object.freeze(gpu)));
  const INTEGRATED_GRAPHICS_PRICE = 75;
  const HARDWARE_KEY = "kd_hardware_progress_v1";
  let hardwareStorageAvailable = true;
  let hardwareSaveProtected = false;
  let hardwareProgress = loadHardwareProgress();

  function createDefaultHardwareProgress() {
    return { version: 1, cryptocurrency: 0, ownedGpuIds: [], equippedGpuId: null,
      starterSelectionCompleted: false, integratedGraphicsOwned: false };
  }
  function getGpuCatalog() { return GPU_CATALOG; }
  function getGpuById(id) { return GPU_CATALOG.find(gpu => gpu.id === id) || null; }
  function isGpuGenerationAvailable(generation) {
    const gpu = GPU_CATALOG.find(item => item.generation === generation);
    return !!gpu && campaignProgress.completedLevels.includes(gpu.completionRequirement);
  }
  function isGpuAvailable(id) {
    const gpu = getGpuById(id);
    return !!gpu && isGpuGenerationAvailable(gpu.generation);
  }
  function isGpuOwned(id) { return hardwareProgress.ownedGpuIds.includes(id); }
  function getEquippedGpu() { return getGpuById(hardwareProgress.equippedGpuId); }
  function getHardwareProgress() {
    return { ...hardwareProgress, ownedGpuIds: [...hardwareProgress.ownedGpuIds] };
  }
  function isStarterSelectionPending() {
    return !hardwareSaveProtected && isGpuGenerationAvailable(1) && !hardwareProgress.starterSelectionCompleted;
  }
  function validateHardwareProgress(saved) {
    const result = createDefaultHardwareProgress();
    result.cryptocurrency = Number.isSafeInteger(saved.cryptocurrency) && saved.cryptocurrency >= 0 ? saved.cryptocurrency : 0;
    const owned = Array.isArray(saved.ownedGpuIds) ? saved.ownedGpuIds : [];
    result.ownedGpuIds = GPU_CATALOG.filter(gpu => owned.includes(gpu.id)).map(gpu => gpu.id);
    result.equippedGpuId = result.ownedGpuIds.includes(saved.equippedGpuId) ? saved.equippedGpuId : null;
    // A known G1 ownership record is conservative evidence of a previous claim.
    // Keep an explicit completed flag even if ownership was damaged; never invent a GPU.
    result.starterSelectionCompleted = saved.starterSelectionCompleted === true ||
      result.ownedGpuIds.some(id => getGpuById(id).generation === 1);
    result.integratedGraphicsOwned = saved.integratedGraphicsOwned === true;
    return result;
  }
  function loadHardwareProgress() {
    hardwareSaveProtected = false;
    try {
      const raw = localStorage.getItem(HARDWARE_KEY);
      hardwareStorageAvailable = true;
      if (raw === null) return createDefaultHardwareProgress();
      const saved = JSON.parse(raw);
      if (!saved || Array.isArray(saved) || typeof saved !== "object" || saved.version !== 1) {
        // Unknown schemas (including future versions) remain untouched and read-only.
        hardwareSaveProtected = true;
        return createDefaultHardwareProgress();
      }
      return validateHardwareProgress(saved);
    } catch (error) {
      // Unreadable data may contain a prior claim. Do not grant a second reward or overwrite it.
      hardwareSaveProtected = true;
      if (!(error instanceof SyntaxError)) hardwareStorageAvailable = false;
      return createDefaultHardwareProgress();
    }
  }
  function saveHardwareProgress(candidate = hardwareProgress) {
    if (hardwareSaveProtected) return false;
    const next = validateHardwareProgress(candidate);
    try {
      localStorage.setItem(HARDWARE_KEY, JSON.stringify(next));
      hardwareStorageAvailable = true;
      hardwareProgress = next;
      return true;
    } catch {
      hardwareStorageAvailable = false;
      return false;
    }
  }
  function claimStarterGpu(id) {
    const gpu = getGpuById(id);
    if (!gpu || gpu.generation !== 1 || !isStarterSelectionPending()) return false;
    return saveHardwareProgress({ ...hardwareProgress,
      ownedGpuIds: [...new Set([...hardwareProgress.ownedGpuIds, id])],
      equippedGpuId: id, starterSelectionCompleted: true });
  }
  function resetHardwareProgress() {
    // Only the explicitly confirmed full campaign reset may replace protected data.
    hardwareSaveProtected = false;
    hardwareProgress = createDefaultHardwareProgress();
    if (!saveHardwareProgress()) hardwareSaveProtected = true;
  }

  function setEquippedGpu(id) {
    if (!["menu", "campaign", "hardware"].includes(state) || hardwareSaveProtected ||
        (id !== null && (!getGpuById(id) || !isGpuOwned(id)))) return false;
    if (hardwareProgress.equippedGpuId === id) return true;
    return saveHardwareProgress({ ...hardwareProgress, equippedGpuId: id });
  }
  // Both permanent hardware types share validation, confirmation and one atomic save.
  function getPurchasableHardware(id) {
    return id === "integrated-graphics" ? { id, name: "Integrated Graphics", price: INTEGRATED_GRAPHICS_PRICE, completionRequirement: 1, integrated: true } : getGpuById(id);
  }
  function gpuPurchaseError(id) {
    const gpu = getPurchasableHardware(id);
    if (!gpu) return "Unknown GPU.";
    if (state !== "hardware") return "Purchases are available in the Hardware Lab between missions.";
    if (hardwareSaveProtected) return "Hardware save is protected. No changes were made.";
    if (!hardwareProgress.starterSelectionCompleted) return "Choose your free starter GPU first.";
    if (!(gpu.integrated ? isGpuGenerationAvailable(1) : isGpuAvailable(id))) return `Requires Level ${gpu.completionRequirement} completion.`;
    if (gpu.integrated ? hardwareProgress.integratedGraphicsOwned : isGpuOwned(id)) return "This hardware is already owned.";
    if (!Number.isSafeInteger(hardwareProgress.cryptocurrency) || hardwareProgress.cryptocurrency < 0) return "Invalid wallet balance.";
    if (!canAffordCrypto(gpu.price)) return "Insufficient cryptocurrency.";
    return "";
  }
  function purchaseGpu(id) {
    if (gpuPurchaseError(id)) return false;
    const gpu = getPurchasableHardware(id);
    return saveHardwareProgress({ ...hardwareProgress,
      cryptocurrency: hardwareProgress.cryptocurrency - cryptoPurchaseDebit(gpu.price),
      ...(gpu.integrated ? { integratedGraphicsOwned: true } : { ownedGpuIds: [...hardwareProgress.ownedGpuIds, id] }) });
  }
  let gpuPurchaseContext = null;
  let purchaseFeedbackTimer = null;
  function renderGpuPurchase() {
    const gpu = getPurchasableHardware(gpuPurchaseContext.id);
    $("purchase-title").textContent = `Purchase ${gpu.name}?`;
    $("purchase-art").innerHTML = gpu.integrated ? '<div class="integrated-chip purchase-integrated">IG<span>||||||||</span></div>' : gpuArtwork(gpu);
    $("purchase-description").textContent = gpu.integrated ? "Automatically launches a moving emergency processor on a regular enemy breach. One activation per active lane; restored each mission. This sweep is a fictional gameplay abstraction." : "Hardware is permanently owned. Your equipped GPU stays unchanged.";
    $("purchase-current").textContent = `${CRYPTO_SYMBOL} ${campaignDev ? "∞" : hardwareProgress.cryptocurrency}`;
    $("purchase-price").textContent = `${CRYPTO_SYMBOL} ${gpu.price}${campaignDev ? " / DEV: NO DEDUCTION" : ""}`;
    $("purchase-remaining").textContent = `${CRYPTO_SYMBOL} ${campaignDev ? "∞" : Math.max(0, hardwareProgress.cryptocurrency - gpu.price)}`;
  }
  function openGpuPurchase(id) {
    if (gpuPurchaseContext || gpuPurchaseError(id)) return false;
    gpuPurchaseContext = { id, inspection: !!inspectedGpuId, scroll: $("hardware-lab").scrollTop,
      inspectionScroll: $("inspection-shell").scrollTop };
    renderGpuPurchase(); $("purchase-error").textContent = "";
    $("hardware-lab").inert = true; $("hardware-inspection").inert = true;
    show($("hardware-purchase")); $("purchase-cancel").focus(); return true;
  }
  function closeGpuPurchase(acquired = false) {
    const context = gpuPurchaseContext; if (!context) return;
    gpuPurchaseContext = null; hide($("hardware-purchase")); $("hardware-inspection").inert = false;
    renderHardwareLab();
    if (context.inspection) { inspectGpu(context.id, true); $("inspection-shell").scrollTop = context.inspectionScroll; }
    else $("hardware-lab").inert = false;
    const control = context.id === "integrated-graphics" ? $("integrated-status") : context.inspection ? $("inspection-action") : hardwareCards.get(context.id)?.querySelector(".hardware-action");
    (control?.disabled ? (context.id === "integrated-graphics" ? $("integrated-title") : context.inspection ? $("inspection-close") : hardwareCards.get(context.id)?.querySelector(".hardware-inspect")) : control)?.focus({ preventScroll: true });
    $("hardware-lab").scrollTop = context.scroll;
    if (acquired) {
      clearTimeout(purchaseFeedbackTimer);
      $("hardware-purchase-status").textContent = `HARDWARE ACQUIRED // ${getPurchasableHardware(context.id).name}`;
      purchaseFeedbackTimer = setTimeout(() => { $("hardware-purchase-status").textContent = ""; }, 4000);
    }
  }
  function confirmGpuPurchase() {
    if (!gpuPurchaseContext) return false;
    const error = gpuPurchaseError(gpuPurchaseContext.id);
    if (error || !purchaseGpu(gpuPurchaseContext.id)) {
      renderGpuPurchase();
      $("purchase-error").textContent = error || "Purchase could not be saved. Your wallet and hardware are unchanged. Please retry.";
      return false;
    }
    closeGpuPurchase(true); return true;
  }
  // Hardware Lab actions use the existing transactional hardware model.
  let hardwareReturn = "menu";
  let inspectedGpuId = null;
  const hardwareCards = new Map();
  const hardwareFeedback = new Map();
  function clearHardwareFeedback(button) {
    for (const [control, feedback] of hardwareFeedback) {
      if (button && button !== control) continue;
      clearTimeout(feedback.timer); feedback.restore(); hardwareFeedback.delete(control);
    }
  }
  function configureHardwareAction(button, status, price, name, gpuId = null) {
    clearHardwareFeedback(button);
    button.type = "button";
    button.className = `hardware-action ${status.kind}`;
    const equipment = gpuId && ["owned", "equipped"].includes(status.kind);
    button.disabled = status.kind === "locked" || status.kind === "installed" || (status.kind === "equipped" && !equipment);
    const purchaseError = gpuId && status.kind === "available" ? gpuPurchaseError(gpuId) : "";
    if (purchaseError) button.disabled = true;
    button.title = purchaseError || (gpuId && !equipment ? `Purchase ${name}` : "");
    button.dataset.purchase = gpuId && status.kind === "available" ? gpuId : "";
    button.dataset.equipment = equipment ? (status.kind === "equipped" ? "unequip" : "equip") : "";
    button.setAttribute("aria-live", "polite");
    const restore = () => {
      button.textContent = status.label;
      button.setAttribute("aria-label", equipment ? `${status.kind === "equipped" ? "Unequip" : "Equip"} ${name}` : `${name}: ${status.label}`);
      if (purchaseError) button.setAttribute("aria-label", `${name}: ${status.label}. ${purchaseError}`);
      button.classList.remove("action-feedback");
    };
    restore();
    button.onclick = event => {
      if (event?.detail > 1) return; // Do not turn a confirming double-click into an equipment change.
      if (equipment) { changeHardwareEquipment(status.kind === "equipped" ? null : gpuId, gpuId); return; }
      if (gpuId) { openGpuPurchase(gpuId); return; }
      clearHardwareFeedback(button);
      button.textContent = status.kind === "owned" ? "Equipment changes unavailable" :
        !canAffordCrypto(price) ? "Insufficient cryptocurrency" : "Purchasing unavailable";
      button.setAttribute("aria-label", `${name}: ${button.textContent}`);
      button.classList.add("action-feedback");
      const timer = setTimeout(() => { restore(); hardwareFeedback.delete(button); }, 2000);
      hardwareFeedback.set(button, { timer, restore });
    };
  }
  function changeHardwareEquipment(id, sourceGpuId) {
    const error = $(inspectedGpuId ? "inspection-equipment-error" : "hardware-equipment-error");
    if (!setEquippedGpu(id)) {
      error.textContent = "Equipment could not be saved. Your previous configuration is unchanged. Please retry.";
      return false;
    }
    const scroll = $("hardware-lab").scrollTop;
    renderHardwareLab(); $("hardware-lab").scrollTop = scroll;
    if (inspectedGpuId) inspectGpu(inspectedGpuId, true);
    else hardwareCards.get(sourceGpuId)?.querySelector(".hardware-action").focus({ preventScroll: true });
    return true;
  }
  function formatGpuBonus(value) { return `+${Number((value * 100).toFixed(2))}%`; }
  function hardwareCardState(gpu) {
    if (getEquippedGpu()?.id === gpu.id) return { kind: "equipped", label: "EQUIPPED" };
    if (isGpuOwned(gpu.id)) return { kind: "owned", label: "EQUIP" };
    if (!isGpuAvailable(gpu.id)) return { kind: "locked", label: `Requires Level ${gpu.completionRequirement} completion` };
    return { kind: "available", label: `◈ ${gpu.price}` };
  }
  function updateHardwareNavigation() {
    for (const id of ["menu-hardware", "campaign-hardware", "campaign-facility-open"]) {
      const button = $(id), available = isGpuGenerationAvailable(1);
      button.disabled = !available;
      if (id !== "campaign-facility-open") button.textContent = available ? "Hardware Lab" : "Hardware Lab / Complete Level 1";
      button.title = available ? "Inspect permanent hardware" : "Unlocks after completing Level 1";
    }
  }
  // Hardware Lab is the visual reference for both presentation layouts.
  function gpuVisualConfig(gpu) {
    const memory = gpu.architecture === "Memory", balanced = gpu.architecture === "Balanced";
    return { color: memory ? "#53bddd" : balanced ? "#9dbd8e" : "#32d7a0",
      fans: memory ? gpu.generation - 1 : balanced ? Math.max(1, gpu.generation - 1) : gpu.generation };
  }
  // Shared top-down PCB perspective. Architecture changes geometry; generations add hardware.
  function gpuArtwork(gpu) {
    const g = gpu.generation, memory = gpu.architecture === "Memory", fusion = gpu.architecture === "Balanced";
    const { color, fans } = gpuVisualConfig(gpu);
    const width = 164 + g * 20, x = (280 - width) / 2;
    let parts = `<path d="M${x} 33 H${x + width - 12} L${x + width} 45 V116 H${x} Z" fill="#13392b" stroke="${color}" stroke-width="2"/>`;
    for (let i = 0; i < 12 + g * 2; i++) parts += `<path d="M${x + 20 + i * 8} 117 v10" stroke="#d49a45" stroke-width="5"/>`;
    for (let i = 0; i < g + 2; i++) parts += `<path d="M${x + 8} ${43 + i * 17} h${16 + i * 6} l8 8 h${width - 48 - i * 6}" fill="none" stroke="#28664b" stroke-width="1"/>`;
    parts += `<path d="M${x - 8} 28 v96 h8 M${x - 8} 44 h-7 M${x - 8} 102 h-7" fill="none" stroke="#91a69b" stroke-width="4"/>`;
    if (memory) {
      for (let i = 0; i < 4 + g * 2; i++) {
        const mx = x + 12 + (i % (g + 2)) * (width - 24) / (g + 2), my = i < g + 2 ? 41 : 91;
        parts += `<rect x="${mx}" y="${my}" width="23" height="15" fill="#071a22" stroke="${color}"/><path d="M${mx + 4} ${my + 5} h15 M${mx + 4} ${my + 10} h10" stroke="#386e84"/>`;
      }
      parts += `<rect x="${x + 39}" y="61" width="${width - 78}" height="23" fill="#172b34" stroke="${color}"/>`;
    } else if (fusion) {
      parts += `<rect x="${x + 18}" y="43" width="${width - 36}" height="61" fill="#293b32" stroke="#9dbd8e"/>`;
      for (let i = 0; i < 8 + g * 3; i++) parts += `<path d="M${x + 24 + i * (width - 48) / (8 + g * 3)} 46 v55" stroke="#728576" stroke-width="2"/>`;
    } else {
      parts += `<path d="M${x + 12} 42 H${x + width - 25} L${x + width - 10} 58 V99 L${x + width - 28} 108 H${x + 12} Z" fill="#10291f" stroke="${color}"/>`;
      for (let i = 0; i < g + 1; i++) parts += `<rect x="${x + 17 + i * 15}" y="48" width="9" height="9" fill="${color}" opacity=".65"/>`;
    }
    for (let i = 0; i < fans; i++) {
      const cx = 140 + (i - (fans - 1) / 2) * 55, cy = 76, r = memory ? 17 : 25;
      parts += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#091b16" stroke="${color}" stroke-width="2"/>`;
      for (let j = 0; j < 6; j++) parts += `<path d="M${cx} ${cy} q-8 -17 8 -${r - 4} l-3 ${r - 7} Z" fill="#52736a" transform="rotate(${j * 60} ${cx} ${cy})"/>`;
      parts += `<circle cx="${cx}" cy="${cy}" r="5" fill="${color}"/>`;
    }
    return `<svg viewBox="0 0 280 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${parts}</svg>`;
  }
  // Decorative DOM overlay reuses Lab artwork; no canvas geometry or hitboxes change.
  function renderMotherboardHardware() {
    const gpu = getGpuById(missionHardware.id), display = $("motherboard-hardware");
    display.dataset.gpuId = gpu?.id || "baseline";
    $("motherboard-hardware-name").textContent = gpu?.name || "BASELINE SYSTEM";
    const art = $("motherboard-hardware-art"), rect = art.getBoundingClientRect();
    const height = rect.width > 0 && rect.height > 0 ? 100 * rect.height / rect.width : 500;
    art.innerHTML = battlefieldHardwareArtwork(gpu, height);
  }
  // Tall battlefield variant uses the existing catalog, with viewport-proportional geometry.
  // Its viewBox matches the rendered box so fans and chips retain their proportions.
  function battlefieldHardwareArtwork(gpu, height) {
    const g = gpu?.generation || 1, memory = gpu?.architecture === "Memory", balanced = gpu?.architecture === "Balanced";
    const { color, fans } = gpu ? gpuVisualConfig(gpu) : { color: "#32d7a0", fans: 0 };
    let parts = `<rect x="3" y="3" width="94" height="${height-6}" rx="5" fill="#102c20" stroke="${color}" stroke-width="2"/>`;
    for(let y=16;y<height-12;y+=22) parts += `<path d="M0 ${y}h8m84 0h8" stroke="#d49a45" stroke-width="3"/><path d="M12 ${y}h8v12h10m58-12H78v12H68" fill="none" stroke="#28664b"/>`;
    if(!gpu){
      for(let y=35;y<height-30;y+=55)parts+=`<rect x="28" y="${y}" width="44" height="32" fill="#071a14" stroke="#77d9b2"/><path d="M35 ${y+10}h30m-30 10h30" stroke="#385c49"/>`;
    } else {
      if(memory) for(let i=0;i<g+3;i++)for(const x of [14,66])parts+=`<rect x="${x}" y="${18+i*(height-55)/(g+3)}" width="20" height="30" fill="#071a22" stroke="${color}"/>`;
      if(balanced)for(let y=20;y<height-18;y+=8)parts+=`<path d="M15 ${y}h70" stroke="#728576" stroke-width="2"/>`;
      if(!fans)parts+=`<rect x="39" y="${height*.2}" width="22" height="${height*.6}" fill="#172b34" stroke="${color}"/>`;
      for(let i=0;i<fans;i++){
        const cy=height*(i+1)/(fans+1),r=memory?18:Math.min(31,height/(fans+1)*.4);
        parts+=`<circle cx="50" cy="${cy}" r="${r}" fill="#091b16" stroke="${color}" stroke-width="2"/>`;
        for(let j=0;j<6;j++)parts+=`<path d="M50 ${cy}q-8 -${r*.65} 8 -${r-3}l-3 ${r-7}Z" fill="#52736a" transform="rotate(${j*60} 50 ${cy})"/>`;
        parts+=`<circle cx="50" cy="${cy}" r="5" fill="${color}"/>`;
      }
      for(let i=0;i<g;i++)parts+=`<rect x="${40+i*8}" y="10" width="5" height="5" fill="${color}"/>`;
    }
    return `<svg viewBox="0 0 100 ${height}" aria-hidden="true" focusable="false">${parts}</svg>`;
  }
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => renderMotherboardHardware()).observe($("motherboard-hardware-art"));
  function renderHardwareLab() {
    clearHardwareFeedback();
    $("hardware-equipment-error").textContent = "";
    const installed = getEquippedGpu();
    updateCryptoDisplay();
    $("hardware-count").textContent = `${hardwareProgress.ownedGpuIds.length} / ${getGpuCatalog().length} OWNED`;
    $("hardware-storage").hidden = hardwareStorageAvailable && !hardwareSaveProtected;
    $("hardware-storage").textContent = "Hardware save unavailable or protected. Saved data has not been changed.";
    configureHardwareAction($("integrated-status"), hardwareProgress.integratedGraphicsOwned ?
      { kind: "installed", label: "INSTALLED" } : { kind: "available", label: `◈ ${INTEGRATED_GRAPHICS_PRICE}` }, INTEGRATED_GRAPHICS_PRICE, "Integrated Graphics", "integrated-graphics");
    $("integrated-system").classList.toggle("integrated-owned", hardwareProgress.integratedGraphicsOwned);
    $("installed-title").textContent = installed?.name || "No dedicated GPU installed";
    $("installed-status").textContent = installed ? `${installed.architecture} / EQUIPPED` : "Baseline system / no dedicated GPU bonuses";
    $("installed-art").innerHTML = installed ? gpuArtwork(installed) : '<span class="baseline-chip">BASE<br>SYSTEM</span>';
    $("starter-pending").hidden = !starterRewardAvailable();
    $("starter-pending").textContent = "Choose ONE free Generation 1 GPU";
    const catalog = $("hardware-catalog"); catalog.replaceChildren(); hardwareCards.clear();
    for (const generation of [1, 2, 3]) {
      const entries = getGpuCatalog().filter(gpu => gpu.generation === generation);
      const section = document.createElement("section"); section.className = "hardware-generation";
      const heading = document.createElement("h3");
      heading.textContent = `Generation ${generation} / ${["Entry Level", "Performance", "Advanced"][generation - 1]}`;
      section.appendChild(heading);
      const requirement = document.createElement("p"); requirement.className = "lab-note";
      requirement.textContent = isGpuGenerationAvailable(generation) ? "GENERATION AVAILABLE" : `LOCKED / Complete Level ${entries[0].completionRequirement}`;
      section.appendChild(requirement);
      const row = document.createElement("div"); row.className = "hardware-row";
      for (const gpu of entries) {
        const status = hardwareCardState(gpu), card = document.createElement("article");
        card.className = `hardware-card ${status.kind}`; card.dataset.gpuId = gpu.id;
        card.innerHTML = `${gpuArtwork(gpu)}<span class="lab-eyebrow">${gpu.architecture}</span><strong>${gpu.name}</strong>${gpuStatsMarkup(gpu)}`;
        const action = document.createElement("button");
        configureHardwareAction(action, status, gpu.price, gpu.name, gpu.id); card.appendChild(action);
        const inspect = document.createElement("button"); inspect.type = "button"; inspect.className = "hardware-inspect";
        inspect.textContent = "Inspect Hardware"; inspect.dataset.inspectGpu = gpu.id;
        inspect.setAttribute("aria-label", `Inspect Hardware: ${gpu.name}`);
        inspect.addEventListener("click", () => inspectGpu(gpu.id)); card.appendChild(inspect);
        row.appendChild(card); hardwareCards.set(gpu.id, card);
      }
      section.appendChild(row); catalog.appendChild(section);
    }
  }
  function openHardwareLab() {
    if (!["menu", "campaign"].includes(state) || !isGpuGenerationAvailable(1)) return false;
    clearMenuReturnContext();
    hardwareReturn = state; setGameState("hardware"); hideAllScreens();
    renderHardwareLab(); $("hardware-lab").inert = false; show($("hardware-lab"));
    $("hardware-lab").scrollTop = 0; $("hardware-back").focus(); return true;
  }
  function closeHardwareLab() {
    if (state !== "hardware") return;
    if (gpuPurchaseContext) { closeGpuPurchase(); return; }
    if (inspectedGpuId) { closeGpuInspection(); return; }
    if (hardwareReturn === "campaign") showCampaign(); else showMenu();
    $(hardwareReturn === "campaign" ? (campaignSector === 1 ? "campaign-facility-open" : "campaign-hardware") : "menu-hardware").focus();
  }
  function inspectGpu(id, refresh = false) {
    const gpu = getGpuById(id); if (state !== "hardware" || !gpu) return false;
    inspectedGpuId = id;
    const installed = getEquippedGpu();
    $("inspection-art").innerHTML = gpuArtwork(gpu);
    $("inspection-title").textContent = gpu.name;
    $("inspection-class").textContent = `Generation ${gpu.generation} / ${gpu.architecture}`;
    $("inspection-description").textContent = gpu.description;
    $("comparison-installed").textContent = `Installed / ${installed?.name || "Baseline"}`;
    $("comparison-body").innerHTML = [["Compute Power", "computeBonus"], ["Memory Bandwidth", "bandwidthBonus"], ["Cooling Performance", "coolingBonus"]].map(([label, key]) => {
      const current = installed?.[key] || 0, difference = Number(((gpu[key] - current) * 100).toFixed(2));
      const change = difference > 0 ? "Higher" : difference < 0 ? "Lower" : "Same";
      return `<tr><th scope="row">${label}</th><td>${formatGpuBonus(current)}</td><td class="comparison-${change.toLowerCase()}">${formatGpuBonus(gpu[key])}${difference ? `<span role="img" aria-label="${change}"> ${difference > 0 ? "↑" : "↓"}</span>` : ""}</td></tr>`;
    }).join("");
    $("inspection-equipment-error").textContent = "";
    configureHardwareAction($("inspection-action"), hardwareCardState(gpu), gpu.price, gpu.name, gpu.id);
    $("hardware-lab").inert = true; show($("hardware-inspection"));
    if (!refresh) { $("inspection-shell").scrollTop = 0; $("inspection-close").focus(); }
    return true;
  }
  function closeGpuInspection() {
    if (gpuPurchaseContext) { closeGpuPurchase(); return; }
    if (!inspectedGpuId) return;
    const card = hardwareCards.get(inspectedGpuId); inspectedGpuId = null;
    hide($("hardware-inspection")); $("hardware-lab").inert = false;
    clearHardwareFeedback($("inspection-action"));
    card?.querySelector(".hardware-inspect").focus({ preventScroll: true });
  }

  // Eligibility is recovered from the existing campaign and hardware saves, never a reward flag.
  let selectedStarterGpuId = null;
  const starterCards = new Map();
  function starterRewardAvailable() {
    return campaignStorageAvailable && isStarterSelectionPending();
  }
  function starterProgressionBlocked() {
    return starterRewardAvailable() && hardwareStorageAvailable;
  }
  function openStarterSelection() {
    if (!["campaign", "hardware", "victory"].includes(state) || inspectedGpuId || !starterRewardAvailable()) return false;
    setGameState("starter"); hideAllScreens(); selectedStarterGpuId = null;
    starterCards.clear(); $("starter-options").replaceChildren();
    $("starter-error").textContent = "";
    $("starter-confirm").disabled = true; $("starter-confirm").textContent = "Select a GPU to continue";
    for (const gpu of getGpuCatalog().filter(gpu => gpu.generation === 1)) {
      const card = document.createElement("button"); card.type = "button";
      card.className = "hardware-card starter-card"; card.dataset.starterGpu = gpu.id;
      card.setAttribute("aria-label", `Select ${gpu.name}`); card.setAttribute("aria-pressed", "false");
      card.innerHTML = `${gpuArtwork(gpu)}<span class="lab-eyebrow">${gpu.architecture}</span><strong>${gpu.name}</strong>${gpuStatsMarkup(gpu, true)}<span class="starter-description">${gpu.description}</span><span class="starter-select-label">Select</span>`;
      card.addEventListener("click", () => selectStarterGpu(gpu.id));
      starterCards.set(gpu.id, card); $("starter-options").appendChild(card);
    }
    show($("starter-selection")); $("starter-selection").scrollTop = 0;
    $("starter-title").focus(); return true;
  }
  function selectStarterGpu(id) {
    if (state !== "starter" || !starterCards.has(id)) return;
    selectedStarterGpuId = id;
    for (const [gpuId, card] of starterCards) {
      const selected = gpuId === id;
      card.classList.toggle("selected", selected); card.setAttribute("aria-pressed", String(selected));
      card.querySelector(".starter-select-label").textContent = selected ? "Selected" : "Select";
    }
    $("starter-confirm").disabled = false;
    $("starter-confirm").textContent = `Claim & Install ${getGpuById(id).name}`;
  }
  function confirmStarterSelection() {
    if (state !== "starter" || !selectedStarterGpuId || !starterRewardAvailable()) return;
    if (!claimStarterGpu(selectedStarterGpuId)) {
      $("starter-error").textContent = "Hardware reward could not be saved. Retry, or return to the campaign; your reward remains pending.";
      return;
    }
    const name = getGpuById(selectedStarterGpuId).name;
    selectedStarterGpuId = null;
    returnToCampaign();
    $("campaign-hardware-notice").textContent = `${name} installed successfully.`;
    playTone(520, 0.2, "triangle", 0.06, 1040);
  }
  function launchCampaignLevel(id) {
    if (!["campaign", "victory"].includes(state) || !campaignLevels.some(level => level.id === id) || campaignLevelStatus(id) === "locked") return;
    if (id > 1 && starterProgressionBlocked() && openStarterSelection()) return;
    activeCampaignLevelId = id; selectedCampaignLevelId = id;
    campaignSector = campaignLevels.find(level => level.id === id).sector;
    startRun(true);
    playSfx("altPlay");
  }
  function continueVictoryToCampaign() {
    if (state === "victory" && starterRewardAvailable() && hardwareStorageAvailable && openStarterSelection()) return;
    returnToCampaign();
  }
  function gpuStatsMarkup(gpu, inline = false) {
    // Selection buttons accept phrasing content; catalog articles use a definition list.
    const [list, row, term, value] = inline ? ["span", "span", "span", "span"] : ["dl", "div", "dt", "dd"];
    return `<${list} class="hardware-stats">${[["Compute", "computeBonus"], ["Bandwidth", "bandwidthBonus"], ["Cooling", "coolingBonus"]].map(([label, key]) => `<${row}><${term}>${label}</${term}><${value} class="${gpu[key] ? "bonus-positive" : "bonus-neutral"}">${formatGpuBonus(gpu[key])}</${value}></${row}>`).join("")}</${list}>`;
  }

  function rewardsFor(level) {
    return (level?.firstClearRewards || (level?.firstClearReward ? [level.firstClearReward] : []))
      .filter(reward => ENABLE_STATIONARY_UNITS || !campaignUnits.find(u => u.id === reward.unitId)?.stationary);
  }
  function rewardUnitFor(level) {
    const reward = rewardsFor(level).find(item => item.type === "unit");
    return reward ? campaignUnits.find(unit => unit.id === reward.unitId) : null;
  }
  function getUnlockedSystemUpgrades() {
    const earned = new Set(campaignLevels.filter(level => campaignProgress.completedLevels.includes(level.id))
      .flatMap(level => rewardsFor(level).filter(reward => reward.type === "upgrade").map(reward => reward.upgradeId)));
    return SYSTEM_UPGRADES.filter(item => item.unlockAfter === 0 || earned.has(item.id));
  }

  function loadCampaignUnits() {
    let savedIds = [];
    try {
      const saved = JSON.parse(localStorage.getItem(CAMPAIGN_UNITS_KEY));
      if (saved?.version === 1 && Array.isArray(saved.unlockedUnitIds)) savedIds = saved.unlockedUnitIds;
    } catch (e) { if (!(e instanceof SyntaxError)) unitStorageAvailable = false; }
    const ids = new Set(campaignUnits.filter(unit => unit.starting || savedIds.includes(unit.id)).map(unit => unit.id));
    // Reconcile legacy saves and interrupted writes without replaying reward overlays.
    campaignLevels.filter(level => campaignProgress.completedLevels.includes(level.id)).forEach(level => {
      for (const reward of rewardsFor(level)) {
        if (reward.type === "unit" && campaignUnits.some(unit => unit.id === reward.unitId)) ids.add(reward.unitId);
      }
    });
    saveCampaignUnits(ids);
    return ids;
  }

  function saveCampaignUnits(ids = unlockedCampaignUnitIds) {
    try {
      localStorage.setItem(CAMPAIGN_UNITS_KEY, JSON.stringify({ version: 1, unlockedUnitIds: [...ids] }));
      unitStorageAvailable = true;
    } catch (e) { unitStorageAvailable = false; }
  }

  // Future loadouts can consume catalog entries without mutating the saved registry.
  function getUnlockedCampaignUnits() {
    return campaignUnits.filter(unit => unlockedCampaignUnitIds.has(unit.id)).map(unit => ({ ...unit }));
  }

  function getDeployableCampaignUnits() {
    const mission = campaignLevels.find(level => level.id === activeCampaignLevelId);
    const permitted = mission?.availableUnits;
    return getUnlockedCampaignUnits().filter(unit => (permitted == null || permitted.includes(unit.id)) &&
      (!unit.stationary || (campaignProgress.completedLevels.includes(unit.id === COMPUTE_TURRET.id ? 8 : 6) && stationaryTypesForMission().includes(unit.id))));
  }

  // One overlay, sequential typed rewards; catalog unlocks do not buy run levels.
  function showPendingUnitReward() {
    if (!pendingRewards.length) return false;
    const reward = pendingRewards[0];
    const upgrade = reward.type === "upgrade";
    const item = upgrade ? SYSTEM_UPGRADES.find(item => item.id === reward.upgradeId)
      : campaignUnits.find(item => item.id === reward.unitId);
    if (state !== "reward") rewardReturn = state === "victory" ? "victory" : "campaign";
    setGameState("reward"); hideAllScreens();
    $("reward-heading").textContent = upgrade ? "SYSTEM UPGRADE UNLOCKED" : "NEW HARDWARE ONLINE";
    $("reward-name").textContent = item.name.toUpperCase();
    $("reward-role").textContent = `CLASS // ${(upgrade ? item.category : item.role).toUpperCase()}`;
    $("reward-description").textContent = item.description;
    $("reward-art").hidden = upgrade;
    rewardAnimFrame = 0;
    drawRewardUnitSprite();
    $("reward-upgrade-details").hidden = !upgrade;
    $("reward-effect").textContent = upgrade ? item.values.slice(1).map((value, i) => `LV ${i + 1}: ${item.effect(value)}`).join(" / ") : "";
    $("reward-why").textContent = upgrade ? item.why : "";
    $("reward-note").textContent = upgrade ? `Available from mission ${item.unlockAfter + 1}. Purchase levels with FLOPS during each run.` : "Available for deployment in campaign runs";
    $("reward-save").textContent = unitStorageAvailable && campaignStorageAvailable
      ? "STATUS // INSTALLED IN CAMPAIGN CATALOG" : "STATUS // INSTALLED FOR THIS SESSION - LOCAL SAVE UNAVAILABLE";
    show(rewardEl); $("reward-continue").focus(); return true;
  }
  function continueUnitReward() {
    if (state !== "reward") return;
    pendingRewards.shift();
    if (showPendingUnitReward()) return;
    if (rewardReturn === "victory") showVictoryScreen(); else returnToCampaign();
  }

  function loadCampaignProgress() {
    const fallback = { version: 1, completedLevels: [], highestUnlockedLevel: 1 };
    try {
      const saved = JSON.parse(localStorage.getItem(CAMPAIGN_KEY));
      if (!saved || saved.version !== 1 || !Array.isArray(saved.completedLevels)) return fallback;
      // Only a contiguous completed prefix grants access; never trust a stored unlock counter.
      const completedLevels = [];
      for (const level of campaignLevels) {
        if (!saved.completedLevels.includes(level.id)) break;
        completedLevels.push(level.id);
      }
      return { version: 1, completedLevels, highestUnlockedLevel: Math.min(10, completedLevels.length + 1) };
    } catch (e) {
      if (!(e instanceof SyntaxError)) campaignStorageAvailable = false;
      return fallback;
    }
  }

  function campaignLevelStatus(id) {
    if (campaignProgress.completedLevels.includes(id)) return "completed";
    return id <= campaignProgress.highestUnlockedLevel ? "available" : "locked";
  }
  function campaignDisplayStatus(id) {
    return id === 2 && starterProgressionBlocked() ? "locked" : campaignLevelStatus(id);
  }
  let facilityActivationPending = false;
  function renderCampaignFacility() {
    const available = isGpuGenerationAvailable(1), facility = $("campaign-facility");
    facility.hidden = campaignSector !== 1;
    $("facility-circuit").hidden = campaignSector !== 1;
    if (campaignSector === 1) $("facility-circuit").removeAttribute("hidden");
    else $("facility-circuit").setAttribute("hidden", "");
    $("campaign-hardware").hidden = campaignSector !== 2;
    $("campaign-starter").hidden = campaignSector !== 1 || !starterRewardAvailable();
    facility.classList.toggle("facility-active", available);
    $("facility-lock").hidden = available;
    $("facility-status").textContent = available ? "AVAILABLE" : "Complete Level 1";
    // A fixed illustration identifies the facility; equipped artwork remains inside the Lab.
    if (!$("facility-art").innerHTML) $("facility-art").innerHTML = gpuArtwork(getGpuCatalog()[0]);
    if (campaignSector === 1 && available && facilityActivationPending) {
      if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) facility.classList.add("facility-activating");
      facilityActivationPending = false;
    }
  }
  function updateCampaignGeometry() {
    if (state !== "campaign" || campaignSector !== 1) return;
    const composition = $("campaign-composition"), facility = $("campaign-facility");
    const first = $("campaign-nodes").querySelector('[data-level-id="1"]')?.querySelector(".island-art");
    const second = $("campaign-nodes").querySelector('[data-level-id="2"]')?.querySelector(".island-art");
    const platform = facility.querySelector(".facility-platform");
    if (!first || !second || !platform) return;
    const box = composition.getBoundingClientRect(), a = first.getBoundingClientRect(), b = second.getBoundingClientRect();
    if (!box.width || !box.height || !Number.isFinite(a.left)) return;
    // Desktop: the facility center follows the midpoint between actual node artwork centers.
    // Narrow layouts retain their explicit grid row between missions 2 and 3.
    const narrow = window.matchMedia?.("(max-width: 450px)").matches;
    const facilityWidth = facility.getBoundingClientRect().width;
    const buttonWidth = $("campaign-facility-open").getBoundingClientRect().width;
    const center = (a.left + a.width / 2 + b.left + b.width / 2) / 2 - box.left;
    const left = narrow ? 0 : Math.max(0, Math.min(center - buttonWidth / 2, box.width - facilityWidth));
    facility.style.setProperty("--facility-left", `${left}px`);
    const target = platform.getBoundingClientRect(), endX = target.left + target.width / 2 - box.left;
    const startX = a.left - box.left, startY = a.top + a.height / 2 - box.top, endY = target.top - box.top;
    // Branch from the artwork's left edge, outside its labels and selection outline.
    const corridorX = Math.max(2, startX / 2), bendY = $("campaign-facility-open").getBoundingClientRect().top - box.top - 12;
    const d = `M${startX} ${startY} H${corridorX} V${bendY} H${endX} V${endY}`;
    $("facility-circuit").setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    $("facility-route").setAttribute("d", d); $("facility-signal").setAttribute("d", d);
  }


  // Shared real-victory / development completion hook. Replays never grant twice.
  function completeCampaignLevel(levelId) {
    if (!campaignLevels.some(level => level.id === levelId) || campaignLevelStatus(levelId) === "locked") return false;
    const firstClear = !campaignProgress.completedLevels.includes(levelId);
    if (!campaignProgress.completedLevels.includes(levelId)) campaignProgress.completedLevels.push(levelId);
    campaignProgress.completedLevels.sort((a, b) => a - b);
    campaignProgress.highestUnlockedLevel = Math.min(10, campaignProgress.completedLevels.length + 1);
    try {
      localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(campaignProgress));
      campaignStorageAvailable = true;
    } catch (e) { campaignStorageAvailable = false; }
    if (firstClear) {
      if (levelId === 1 && campaignStorageAvailable) facilityActivationPending = true;
      for (const reward of rewardsFor(campaignLevels.find(level => level.id === levelId))) {
        if (reward.type === "unit") {
          if (unlockedCampaignUnitIds.has(reward.unitId)) continue;
          unlockedCampaignUnitIds.add(reward.unitId); saveCampaignUnits();
        }
        pendingRewards.push(reward);
      }
    }
    return true;
  }

  function renderCampaign() {
    renderCampaignFacility();
    $("campaign-hardware-notice").textContent = hardwareSaveProtected || !hardwareStorageAvailable ?
      "Hardware save unavailable or protected. Campaign access remains available; saved hardware has not been changed." : "";
    $("campaign-title").textContent = campaignSectors[campaignSector - 1];
    $("campaign-sector").textContent = `SECTOR ${String(campaignSector).padStart(2, "0")} / 02`;
    $("campaign-prev").disabled = campaignSector === 1;
    $("campaign-next").disabled = campaignSector === 2;
    $("campaign-nodes").replaceChildren();
    campaignLevels.filter(level => level.sector === campaignSector).forEach(level => {
      const node = $("campaign-node-template").content.firstElementChild.cloneNode(true);
      const status = campaignDisplayStatus(level.id);
      node.classList.add(status, level.type);
      node.dataset.levelId = level.id;
      // The starter-gated mission remains inspectable, but deployment stays disabled.
      node.disabled = status === "locked" && !(level.id === 2 && starterProgressionBlocked());
      node.setAttribute("aria-label", `${level.name}: ${status}`);
      node.setAttribute("aria-pressed", String(selectedCampaignLevelId === level.id));
      node.querySelector(".node-number").textContent = level.number;
      node.querySelector(".node-name").textContent = level.name;
      node.querySelector(".node-label").textContent = level.label;
      node.querySelector(".node-status").textContent = status === "completed" ? "✓ CLEARED" : status.toUpperCase();
      node.querySelector(".boss-art").hidden = level.type !== "boss";
      node.querySelector(".boss-caption").hidden = level.type !== "boss";
      for (const [path, selector] of [[level.islandArtwork, ".island-image"], [level.bossArtwork, ".boss-image"]]) {
        if (path) {
          const img = node.querySelector(selector);
          img.src = path;
          img.hidden = false;
          if (selector === ".boss-image") node.querySelector(".boss-placeholder").hidden = true;
        }
      }
      node.addEventListener("click", () => {
        selectedCampaignLevelId = level.id;
        playSfx("uiClick");
        renderCampaign();
        const focused = $("campaign-nodes").querySelector(`[data-level-id="${level.id}"]`);
        lastHoveredUiBtn = focused;
        focused?.focus();
      });
      $("campaign-nodes").appendChild(node);
    });
    const selected = campaignLevels.find(level => level.id === selectedCampaignLevelId && level.sector === campaignSector);
    if (selected) {
      const cfg = selected.gameplayConfig;
      $("campaign-info").textContent =
        `${selected.name} // STATUS: ${campaignDisplayStatus(selected.id).toUpperCase()}\nTHREAT LEVEL: ${cfg.threat} · WAVES: ${cfg.targetWaves}\nOBJECTIVE: ${cfg.objective}`;
      if (selected.id === 2 && starterProgressionBlocked()) $("campaign-info").textContent += "\nREQUIRES: Choose your starter GPU";
      for (const reward of rewardsFor(selected)) {
        const item = reward.type === "unit" ? campaignUnits.find(unit => unit.id === reward.unitId) : SYSTEM_UPGRADES.find(upgrade => upgrade.id === reward.upgradeId);
        const owned = reward.type === "unit" ? unlockedCampaignUnitIds.has(item.id) : getUnlockedSystemUpgrades().some(upgrade => upgrade.id === item.id);
        $("campaign-info").textContent += `\nFIRST CLEAR REWARD > ${item.name.toUpperCase()}${owned ? " // INSTALLED" : ""}`;
      }
    } else {
      $("campaign-info").textContent = "SELECT A NODE // Awaiting deployment coordinates\nLocked nodes require completion of the previous node.";
    }
    $("campaign-deploy").disabled = !selected || campaignDisplayStatus(selected.id) === "locked";
    $("campaign-storage").textContent = campaignStorageAvailable && unitStorageAvailable ? "PROGRESS // LOCAL SAVE" : "LOCAL SAVE UNAVAILABLE // Some progress may last for this session only.";
    updateCampaignGeometry();
  }

  function showCampaign() {
    clearInstallationSockets();
    clearSafeguards();
    cryptoTokens = [];
    clearMenuReturnContext();
    stopAllSfx();
    setGameState("campaign");
    hideAllScreens();
    $("app").classList.add("campaign-open");
    renderCampaign();
    updateCryptoDisplay();
    updateHardwareNavigation();
    show(campaignEl);
    updateCampaignGeometry();
    $("campaign-title").focus();
  }

  function returnToCampaign() {
    if (activeCampaignLevelId !== null) {
      selectedCampaignLevelId = activeCampaignLevelId;
      campaignSector = campaignLevels.find(level => level.id === activeCampaignLevelId).sector;
    }
    showCampaign();
  }

  function syncGameplayInput() {
    [$("hud"), $("canvas-wrap"), $("deck")].forEach(el => { el.inert = state !== "play"; });
    if (state === "collection") { $("hud").inert = false; $("canvas-wrap").inert = false; }
    menuEl.inert = state !== "menu" || menuReturnContext !== null;
    $("context-menu").inert = state !== "menu";
    campaignEl.inert = state !== "campaign";
    $("hardware-lab").inert = state !== "hardware" || inspectedGpuId !== null || gpuPurchaseContext !== null;
    pauseEl.inert = state !== "paused";
  }

  function show(el) { el.hidden = false; syncGameplayInput(); }
  function hide(el) { el.hidden = true; }
  function hideAllScreens() {
    gpuPurchaseContext = null; hide($("hardware-purchase")); $("hardware-inspection").inert = false;
    clearTimeout(purchaseFeedbackTimer); $("hardware-purchase-status").textContent = "";
    clearCryptoEffects();
    clearHardwareFeedback();
    $("campaign-facility").classList.remove("facility-activating");
    [$("context-menu"), menuEl, pauseEl, modalEl, campaignEl, rewardEl, settingsEl, $("gpu-concept"), $("dev-reset-dialog"), $("hardware-lab"), $("hardware-inspection"), $("starter-selection")].forEach(hide);
    inspectedGpuId = null; $("hardware-lab").inert = false;
    modalEl.classList.remove("guide-open");
    activeConcept = null;
    $("replay-level").hidden = true;
    $("app").classList.remove("campaign-open");
  }

  // Best wave (browser storage can be blocked, so guard it)
  function loadBest() {
    try { return Number(localStorage.getItem("kd_best_wave")) || 0; } catch (e) { return 0; }
  }
  function saveBest(w) {
    try { localStorage.setItem("kd_best_wave", String(w)); } catch (e) { /* ignore */ }
  }
  let bestWave = loadBest();

  function renderBest() {
    $("best-wave").textContent = bestWave > 0 ? bestWave : "—";
  }

  function syncAudioSettingsUi() {
    $("vol-master").value = String(audioSettings.master);
    $("vol-master-val").textContent = `${audioSettings.master}%`;
    $("vol-music").value = String(audioSettings.music);
    $("vol-music-val").textContent = `${audioSettings.music}%`;
    $("vol-sfx").value = String(audioSettings.sfx);
    $("vol-sfx-val").textContent = `${audioSettings.sfx}%`;

    const muteBtn = $("settings-mute");
    muteBtn.textContent = `MUTE ALL: ${muted ? "ON" : "OFF"}`;
    muteBtn.setAttribute("aria-pressed", String(muted));
    muteBtn.classList.toggle("is-muted", muted);

    $("menu-audio").textContent = "SETTINGS";
    $("btn-mute").textContent = "Audio";
  }

  function setMuted(m) {
    muted = Boolean(m);
    audioSettings.muted = muted;
    if (muted) stopAllSfx();
    saveAudioSettings();
    syncAudioSettingsUi();
    syncActiveAudioVolumes();
  }

  function openSettings(from) {
    if (!["menu", "play", "paused", "collection"].includes(state)) return;
    settingsReturn = from;
    setGameState("settings");
    hideAllScreens();
    if (from === "menu") { if (menuReturnContext) renderContextMenu(); else menuEl.hidden = false; }
    syncAudioSettingsUi();
    show(settingsEl);
    stopAllSfx();
    playSfx("uiClick");
    $("vol-master").focus();
  }

  function closeSettings() {
    if (state !== "settings") return;
    hide(settingsEl);
    if (settingsReturn === "menu") {
      showMenu(true);
    } else if (settingsReturn === "paused") {
      setGameState(pauseReturnState);
      pauseGame(true);
    } else {
      setGameState(settingsReturn);
      syncGameplayInput();
      $("btn-pause").focus();
      if (document.hidden) pauseGame(true);
    }
    playSfx("uiClick");
  }

  function clearMenuReturnContext() {
    menuReturnContext = null;
    $("menu-return-hint").hidden = true;
  }

  function visitMenuTemporarily() {
    const context = { screen: state, sector: campaignSector, selected: selectedCampaignLevelId,
      origin: hardwareReturn, scroll: $("hardware-lab").scrollTop, dev: campaignDev, hardware: JSON.stringify(hardwareProgress) };
    menuReturnContext = context;
    setGameState("menu");
    renderContextMenu();
    $("menu-return-hint").textContent = context.screen === "hardware"
      ? "ESC — Return to Hardware Lab" : "ESC — Return to campaign";
    $("menu-return-hint").hidden = false;
  }

  function returnFromTemporaryMenu() {
    const context = menuReturnContext;
    clearMenuReturnContext();
    if (!context) return;
    // Keep session-only progress when persistence is unavailable.
    if (campaignStorageAvailable) campaignProgress = loadCampaignProgress();
    if (hardwareStorageAvailable) hardwareProgress = loadHardwareProgress();
    if (context.screen === "hardware" && !isGpuGenerationAvailable(1)) {
      showCampaign(); return;
    }
    campaignSector = context.sector;
    selectedCampaignLevelId = context.selected;
    hide($("context-menu"));
    if (context.screen === "campaign") showCampaign();
    else if (context.screen === "hardware") {
      setGameState("hardware"); hardwareReturn = context.origin;
      if (context.dev !== campaignDev || context.hardware !== JSON.stringify(hardwareProgress)) renderHardwareLab();
      show($("hardware-lab"));
      $("hardware-lab").scrollTop = context.scroll;
      $("hardware-back").focus({ preventScroll: true });
    }
  }

  function renderContextMenu() {
    if (!menuReturnContext) return;
    const lab = menuReturnContext.screen === "hardware";
    hide(menuEl); hide(pauseEl);
    $("context-title").textContent = lab ? "HARDWARE LAB MENU" : "CAMPAIGN MENU";
    $("context-return").textContent = lab ? "Return to Hardware Lab" : "Return to Campaign";
    $("menu-hardware").hidden = lab; $("context-campaign").hidden = !lab;
    updateHardwareNavigation();
    $("app").classList.add("campaign-open");
    (lab ? $("hardware-lab") : campaignEl).hidden = false;
    show($("context-menu"));
    if (lab) $("hardware-lab").scrollTop = menuReturnContext.scroll;
    if (state === "menu") $("context-return").focus();
  }

  function showMenu(preserveReturn = false) {
    if (preserveReturn === true && menuReturnContext) {
      setGameState("menu"); hide(modalEl); hide(settingsEl);
      renderContextMenu(); return;
    }
    stopAllSfx();
    clearInstallationSockets();
    clearSafeguards();
    cryptoTokens = [];
    if (preserveReturn !== true) clearMenuReturnContext();
    if (state === "paused" || state === "play" || state === "over") {
      activeCampaignLevelId = null;
      fighters = []; enemies = []; projectiles = []; particles = []; floaters = [];
      spawnTimer = 0; waveTimer = 0; conceptQueue = [];
    }
    setGameState("menu");
    hideAllScreens();
    renderBest();
    updateHardwareNavigation();
    show(menuEl);
    $("menu-play").focus();
  }

  function startRun(skipStartTone = false) {
    clearMenuReturnContext();
    hideAllScreens();
    resetGame();
    syncGameplayInput();
    $("pause-campaign").hidden = activeCampaignLevelId === null;
    $("pause-developer-tools").hidden = !campaignDev || activeCampaignLevelId === null;
    $("campaign-test-complete").hidden = !campaignDev || activeCampaignLevelId === null;
    $("btn-pause").focus();
    if (!skipStartTone) playTone(440, 0.2, "triangle", 0.06, 880);
  }

  function pauseGame(silent = false) {
    if (!["play", "collection"].includes(state)) return;
    pauseReturnState = state;
    const cfg = getActiveConfig();
    const waveText = Number.isFinite(cfg.targetWaves) ? `${wave} / ${cfg.targetWaves}` : String(wave);
    const heatText = cfg.mechanics.thermal ? ` · Heat <b>${Math.round(heatCurrent)}/${heatMax}W</b>` : "";
    setGameState("paused");
    $("pause-stats").innerHTML =
      `Wave <b>${waveText}</b> · FLOPS <b>${Math.floor(flops)}</b> · Socket <b>${socketHp}%</b><br>` +
      `Fighters <b>${fighters.length}</b> · Workloads <b>${enemies.length}</b> · Speed <b>x${enemySpeedMult().toFixed(2)}</b>${heatText}`;
    show(pauseEl);
    $("pause-resume").focus();
    $("btn-pause").textContent = "Resume (P)";
    if (!silent) playTone(260, 0.12, "triangle", 0.04);
  }

  function resumeGame(silent = false) {
    if (state !== "paused") return;
    hide(pauseEl);
    setGameState(pauseReturnState);
    syncGameplayInput();
    $("btn-pause").focus();
    $("btn-pause").textContent = "Pause (P)";
    if (!silent) playTone(520, 0.1, "triangle", 0.04);
  }

  function selectGuideTab(tabId) {
    const items = [...document.querySelectorAll(".guide-nav-item")];
    items.forEach(btn => {
      const active = btn.dataset.guideTab === tabId;
      btn.classList.toggle("active", active);
      if (active) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    document.querySelectorAll(".guide-pane").forEach(pane => {
      pane.classList.toggle("active", pane.dataset.guidePane === tabId);
    });
    const reader = document.querySelector(".guide-reader");
    if (reader) reader.scrollTop = 0;
    if (tabId === "cores") drawGuideUnitSprites();
  }

  function syncGuideUnlocks() {
    $("guide-core-banner").textContent = ENABLE_STATIONARY_UNITS
      ? "// CORES :: MOBILE CORES AND STATIONARY COMPUTE" : "// CORES :: MOBILE CORES";
    const ownedUpgrades = new Set(getUnlockedSystemUpgrades().map(u => u.id));
    document.querySelectorAll(".manual-entry[data-unlock-label]").forEach(entry => {
      let unlocked = true;
      if (entry.dataset.unlockUnit) {
        entry.hidden = !ENABLE_STATIONARY_UNITS && !!campaignUnits.find(u => u.id === entry.dataset.unlockUnit)?.stationary;
        unlocked = unlockedCampaignUnitIds.has(entry.dataset.unlockUnit);
      } else if (entry.dataset.unlockUpgrade) {
        unlocked = ownedUpgrades.has(entry.dataset.unlockUpgrade);
      } else if (entry.dataset.unlockLevel) {
        unlocked = campaignProgress.highestUnlockedLevel >= Number(entry.dataset.unlockLevel);
      }
      entry.classList.toggle("guide-locked", !unlocked);
      let msg = entry.querySelector(".manual-locked-msg");
      if (!msg) {
        msg = document.createElement("p");
        msg.className = "manual-locked-msg";
        entry.querySelector(".manual-copy").appendChild(msg);
      }
      msg.textContent = `Unlocked at ${entry.dataset.unlockLabel}`;
      msg.hidden = unlocked;
    });
  }

  function openGuide(from) {
    if (state === "concept") return;
    stopAllSfx();
    guideReturn = from; // "menu" or "paused"
    setGameState("guide");
    hideAllScreens();
    if (from === "menu") { if (menuReturnContext) renderContextMenu(); else menuEl.hidden = false; }
    modalEl.classList.add("guide-open");
    syncGuideUnlocks();
    selectGuideTab("overview");
    $("modal-title").textContent = "KERNEL-piOS // ARCHITECTURE MANUAL";
    $("modal-summary").hidden = true;
    $("modal-body").hidden = false;
    $("btn-modal-menu").hidden = true;
    $("over-campaign").hidden = true;
    $("btn-start").textContent = "EXIT [ESC]";
    show(modalEl);
    document.querySelector(".guide-nav-item.active")?.focus();
    playGuideAmbience();
  }

  function closeGuide() {
    stopGuideAmbience();
    modalEl.classList.remove("guide-open");
    hide(modalEl);
    if (guideReturn === "paused") {
      setGameState(pauseReturnState);
      pauseGame(true);
    } else {
      showMenu(true);
    }
    playSfx("screenChange");
  }


  function triggerGameOver() {
    clearInstallationSockets();
    clearSafeguards();
    cryptoTokens = [];
    setGameState("over");
    stopAllSfx();
    playSfx("gameOver");
    const newBest = wave > bestWave;
    if (newBest) { bestWave = wave; saveBest(wave); }
    hideAllScreens();
    $("modal-title").textContent = "SYSTEM HALTED — CPU SOCKET BREACHED";
    $("modal-summary").innerHTML =
      `You reached wave <b>${wave}</b>${newBest ? " — <b>new best!</b>" : ` (best: <b>${bestWave}</b>)`}<br>` +
      `Final workload speed <b>x${enemySpeedMult().toFixed(2)}</b>` + cryptoSummary();
    $("modal-summary").hidden = false;
    $("modal-body").hidden = true;
    $("btn-modal-menu").hidden = false;
    $("over-campaign").hidden = activeCampaignLevelId === null;
    $("btn-start").textContent = "REBOOT SYSTEM";
    show(modalEl);
    $("btn-start").focus();
  }

  function triggerVictory() {
    clearInstallationSockets();
    clearSafeguards();
    cryptoTokens = [];
    setGameState("victory");
    stopAllSfx();
    if (wave > bestWave) {
      bestWave = wave;
      saveBest(wave);
    }
    if (activeCampaignLevelId !== null) {
      completeCampaignLevel(activeCampaignLevelId);
    }
    if (showPendingUnitReward()) return;
    showVictoryScreen();
  }

  function showVictoryScreen() {
    setGameState("victory");
    hideAllScreens();
    const lvl = campaignLevels.find(l => l.id === activeCampaignLevelId);
    $("modal-title").textContent = "NODE SECURED — LEVEL CLEARED";
    $("modal-summary").innerHTML =
      `${lvl ? `<b>${lvl.name}</b>` : "Simulation"} cleared!<br>` +
      `Waves: <b>${wave} / ${getActiveConfig().targetWaves}</b> · Socket Integrity: <b>${socketHp}%</b>` + cryptoSummary();
    $("modal-summary").hidden = false;
    $("modal-body").hidden = true;
    $("btn-modal-menu").hidden = false;
    const hasNext = !!nextCampaignLevel();
    $("replay-level").hidden = activeCampaignLevelId === null;
    $("over-campaign").hidden = activeCampaignLevelId === null || !hasNext;
    $("btn-start").textContent = hasNext ? "NEXT LEVEL" : "RETURN TO CAMPAIGN";
    show(modalEl);
    $("btn-start").focus();
    playTone(520, 0.35, "triangle", 0.07, 1040);
  }

  function resetGame() {
    clearCryptoEffects();
    cryptoTokens = []; missionCryptoCollected = 0; collectionTicks = 0; pauseReturnState = "play";
    $("crypto-feedback").textContent = "";
    stopAllSfx();
    const cfg = getActiveConfig();
    captureMissionHardware();
    initializeSafeguards();
    initializeInstallationSockets();
    conceptQueue = []; activeConcept = null;
    bossHazards = []; shakeUntil = 0;
    socketHp = 100;
    flops = campaignDev ? Infinity : cfg.startingFlops;
    passiveElapsedMs = 0;
    passiveLastTime = performance.now();
    bwCurrent = 0;
    bwStalled = false;
    runUpgradeLevels = {};
    spawnTimer = 0;
    spawnInterval = 175;
    autoDispatchEnabled = true;
    wave = 1;
    resolutionCounts = {}; resolutionDraws = 0; resolutionWave = 0;
    waveTimer = 0;
    waveSpawningDone = false;
    laneCached = Array(LANES).fill(false);
    laneCoalesceTimer = Array(LANES).fill(0);
    bossSpawned = false;
    heatCurrent = 0;
    recalculateMissionPerformance();
    thermalThrottled = false;
    frame = 0;
    fighters = [];
    enemies = [];
    projectiles = [];
    particles = [];
    floaters = [];
    $("stall-banner").hidden = true;
    $("thermal-banner").hidden = true;

    $("btn-pause").textContent = "Pause (P)";
    TIERS.forEach((t, i) => {
      t.unlocked = i === 0;
      t.level = 1;
      t.upgCost = TIER_BASE[i].upgCost;
    });
    selectedTier = 0;
    selectedCampaignUnitId = "scalar-core";
    selectLane(getActiveLaneIndices()[Math.floor(getActiveLaneIndices().length / 2)]);
    renderTierCards();
    renderSystemUpgrades();
    spawnEnemyWave();
    setGameState("play");
    updateHud();
  }

  // Event Listeners
  document.querySelectorAll(".lane-btn").forEach(btn => {
    btn.addEventListener("click", () => selectLane(Number(btn.dataset.lane), true, true));
  });

  canvas.addEventListener("click", (e) => {
    if (e.detail > 1) return; // A double-click must not fall through onto the lane below a collected token.
    const point = canvasSimulationPoint(e.clientX, e.clientY);
    if (["play", "collection"].includes(state)) {
      const token = cryptoTokenAt(e.clientX, e.clientY);
      if (token) { e.preventDefault?.(); collectCryptoToken(token); return; }
    }
    if (state !== "play") return;
    if (!point) return;
    if (ENABLE_STATIONARY_UNITS && stationaryPlacement) { placeStationaryInSocket(installationSocketAt(point.x, point.y)?.id); updateCryptoCursor(); return; }
    selectLane(Math.floor(point.y / LANE_H), true, true);
  });
  canvas.addEventListener("mousemove", e => { cryptoPointer = { x: e.clientX, y: e.clientY }; updateCryptoCursor(); });
  canvas.addEventListener("mouseleave", () => { cryptoPointer = null; updateCryptoCursor(); });

  $("btn-dispatch").addEventListener("click", () => dispatchSquad(true));
  $("btn-auto-dispatch").addEventListener("click", toggleAutoDispatch);

  $("btn-upg-cache").addEventListener("click", () => {
    if (state !== "play" || !getActiveConfig().mechanics.sharedMemory || laneCached[activeLane]) return;
    if (flops >= SHARED_MEM_COST) {
      flops -= SHARED_MEM_COST;
      laneCached[activeLane] = true;
      playSfx("uiClick");
      addFloater(`LANE ${activeLane} SHARED MEM CACHED!`, SOCKET_X + 140, activeLane * LANE_H + 34, "#28e070");
      updateHud();
    } else {
      playTone(160, 0.15, "sawtooth", 0.05);
    }
  });



  // Menu
  for (const screen of [menuEl, $("context-menu"), campaignEl, pauseEl]) {
    screen.addEventListener("mouseover", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !screen.contains(btn) || btn.disabled || btn.closest("#campaign-deploy, [data-level-id]")) {
        lastHoveredUiBtn = null;
        return;
      }
      if (btn === lastHoveredUiBtn) return;
      lastHoveredUiBtn = btn;
      playSfx("uiHover");
    });
    screen.addEventListener("mouseleave", () => {
      lastHoveredUiBtn = null;
    });
  }
  for (const screen of [menuEl, $("context-menu"), campaignEl]) {
    screen.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !screen.contains(btn) || btn.disabled) return;
      if (btn.closest("#menu-play, #campaign-deploy, #campaign-prev, #campaign-next, #campaign-menu, #menu-guide, #menu-audio, #menu-dev-mode, #context-guide, #context-settings, #context-campaign, #context-quit, [data-level-id]")) return;
      playSfx("uiClick");
    });
  }
  $("menu-hardware").addEventListener("click", () => {
    if (menuReturnContext) returnFromTemporaryMenu();
    openHardwareLab();
  });
  $("context-return").addEventListener("click", returnFromTemporaryMenu);
  $("context-campaign").addEventListener("click", () => { showCampaign(); playSfx("screenChange"); });
  $("context-guide").addEventListener("click", () => openGuide("menu"));
  $("context-settings").addEventListener("click", () => openSettings("menu"));
  $("context-quit").addEventListener("click", () => { showMenu(); playSfx("screenChange"); });
  $("campaign-hardware").addEventListener("click", openHardwareLab);
  $("campaign-facility-open").addEventListener("click", openHardwareLab);
  $("campaign-facility").addEventListener("animationend", () => $("campaign-facility").classList.remove("facility-activating"));
  window.addEventListener("resize", updateCampaignGeometry);
  document.addEventListener("fullscreenchange", updateCampaignGeometry);
  if (typeof ResizeObserver !== "undefined") {
    const campaignGeometryObserver = new ResizeObserver(updateCampaignGeometry);
    campaignGeometryObserver.observe($("campaign-composition"));
    campaignGeometryObserver.observe(campaignEl);
  }
  $("hardware-back").addEventListener("click", closeHardwareLab);
  $("inspection-close").addEventListener("click", closeGpuInspection);
  $("purchase-cancel").addEventListener("click", () => closeGpuPurchase());
  $("purchase-confirm").addEventListener("click", event => { if (!(event.detail > 1)) confirmGpuPurchase(); });
  $("hardware-purchase").addEventListener("click", event => { if (event.target === $("hardware-purchase")) closeGpuPurchase(); });
  $("hardware-inspection").addEventListener("click", event => { if (event.target === $("hardware-inspection")) closeGpuInspection(); });
  $("campaign-starter").addEventListener("click", openStarterSelection);
  $("starter-pending").addEventListener("click", openStarterSelection);
  $("starter-confirm").addEventListener("click", confirmStarterSelection);
  $("starter-menu").addEventListener("click", () => { showMenu(); playSfx("screenChange"); });
  $("starter-campaign").addEventListener("click", returnToCampaign);
  $("menu-play").addEventListener("click", () => { showCampaign(); playSfx("altPlay"); });
  $("campaign-menu").addEventListener("click", () => { visitMenuTemporarily(); playSfx("screenChange"); });
  $("campaign-prev").addEventListener("click", () => { campaignSector = 1; selectedCampaignLevelId = null; showCampaign(); playSfx("screenChange"); });
  $("campaign-next").addEventListener("click", () => { campaignSector = 2; selectedCampaignLevelId = null; showCampaign(); playSfx("screenChange"); });
  $("campaign-deploy").addEventListener("click", () => {
    const level = campaignLevels.find(item => item.id === selectedCampaignLevelId && item.sector === campaignSector);
    if (state !== "campaign" || !level || campaignDisplayStatus(level.id) === "locked") return;
    launchCampaignLevel(level.id);
  });
  $("pause-campaign").addEventListener("click", returnToCampaign);
  $("over-campaign").addEventListener("click", continueVictoryToCampaign);
  // Developer completion bypasses combat only; rewards and continuation use normal victory.
  $("campaign-test-complete").addEventListener("click", () => {
    if (campaignDev && state === "paused" && activeCampaignLevelId !== null) triggerVictory();
  });
  $("reward-continue").addEventListener("click", continueUnitReward);
  $("menu-guide").addEventListener("click", () => {
    openGuide("menu");
  });
  $("menu-audio").addEventListener("click", () => openSettings("menu"));

  // Developer controls belong only to the non-combat contextual menu.
  const devBtn = document.createElement("button");
  devBtn.id = "menu-dev-mode";
  devBtn.type = "button";
  devBtn.className = "sm-btn big";
  devBtn.style.borderStyle = "dashed";
  devBtn.style.color = "var(--warn)";
  const syncDevBtn = () => {
    devBtn.textContent = `Dev Mode: ${campaignDev ? "ON" : "OFF"}`;
    $("menu-dev-resets").hidden = !campaignDev;
    updateCryptoDisplay();
  };
  syncDevBtn();
  devBtn.addEventListener("click", () => {
    campaignDev = !campaignDev;
    if (!campaignDev && !Number.isFinite(flops)) flops = getActiveConfig().startingFlops;
    syncDevBtn();
    if (campaignDev) playSfx("uiClick");
  });
  $("context-developer").appendChild(devBtn);

  // Pause
  $("btn-pause").addEventListener("click", () => {
    if (state === "play" || state === "collection") pauseGame();
    else if (state === "paused") resumeGame();
  });
  $("pause-resume").addEventListener("click", () => resumeGame(true));
  $("pause-guide").addEventListener("click", () => {
    openGuide("paused");
  });
  $("pause-restart").addEventListener("click", () => startRun(true));
  $("pause-menu").addEventListener("click", showMenu);
  pauseEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn || !pauseEl.contains(btn) || btn.disabled) return;
    if (btn.closest("#pause-guide")) return;
    playSfx("uiClick");
  });

  // HUD guide button pauses the run first
  $("btn-help").addEventListener("click", () => {
    if (state === "play" || state === "collection") { pauseGame(); openGuide("paused"); }
    else if (state === "paused") openGuide("paused");
    else if (state === "menu") openGuide("menu");
  });

  // Modal (guide / game over)
  $("btn-start").addEventListener("click", () => {
    if (state === "over") startRun();
    else if (state === "victory") {
      if (starterRewardAvailable() && hardwareStorageAvailable && openStarterSelection()) return;
      const next = nextCampaignLevel();
      if (next) {
        launchCampaignLevel(next.id);
      } else {
        returnToCampaign();
      }
    }
    else if (state === "guide") closeGuide();
  });
  $("replay-level").addEventListener("click", replayCampaignLevel);
  $("concept-continue").addEventListener("click", closeConcept);
  $("menu-reset-campaign").addEventListener("click", () => requestDevReset("campaign"));
  $("menu-reset-concepts").addEventListener("click", () => requestDevReset("concepts"));
  $("dev-reset-cancel").addEventListener("click", cancelDevReset);
  $("dev-reset-confirm").addEventListener("click", confirmDevReset);
  $("btn-modal-menu").addEventListener("click", showMenu);
  document.querySelectorAll(".guide-nav-item").forEach(btn => {
    btn.addEventListener("click", () => {
      selectGuideTab(btn.dataset.guideTab);
      playSfx("guideClack");
    });
  });

  $("btn-mute").addEventListener("click", () => {
    if (state === "play" || state === "collection") openSettings(state);
    else if (state === "paused") openSettings("paused");
    else if (state === "menu") openSettings("menu");
  });

  for (const [id, key] of [["vol-master", "master"], ["vol-music", "music"], ["vol-sfx", "sfx"]]) {
    $(id).addEventListener("input", (e) => {
      audioSettings[key] = Math.max(0, Math.min(100, Number(e.target.value) || 0));
      saveAudioSettings();
      syncAudioSettingsUi();
      syncActiveAudioVolumes();
      playVolumePreview(key);
    });
  }
  $("settings-mute").addEventListener("click", () => {
    setMuted(!muted);
    if (!muted) playSfx("uiClick");
  });
  $("settings-close").addEventListener("click", closeSettings);

  // Auto-pause when the tab loses focus
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseGame();
  });

  window.addEventListener("keydown", (e) => {
    const k = e.key;
    if (e.repeat && (k === "Escape" || k.toLowerCase() === "p" || k === "Enter")) {
      if (k === "Enter" && state === "hardware") e.preventDefault();
      return;
    }
    if (state === "collection") {
      if (k === "Escape" || k.toLowerCase() === "p") { e.preventDefault(); pauseGame(); }
      return;
    }
    if (state === "starter") {
      if (k === "Escape") { e.preventDefault(); returnToCampaign(); }
      if (k === "Tab") {
        const controls = [$("starter-menu"), ...starterCards.values(), $("starter-confirm"), $("starter-campaign")].filter(control => !control.disabled);
        const index = controls.indexOf(document.activeElement);
        if (index < 0 || (e.shiftKey && index === 0) || (!e.shiftKey && index === controls.length - 1)) {
          e.preventDefault(); controls[e.shiftKey ? controls.length - 1 : 0].focus();
        }
      }
      return;
    }
    if (state === "hardware") {
      if (gpuPurchaseContext) {
        if (k === "Escape") { e.preventDefault(); closeGpuPurchase(); }
        if (k === "Tab") {
          e.preventDefault();
          (document.activeElement === $("purchase-cancel") ? $("purchase-confirm") : $("purchase-cancel")).focus();
        }
        return;
      }
      if (k === "Escape") {
        e.preventDefault();
        if (inspectedGpuId) closeGpuInspection(); else visitMenuTemporarily();
        return;
      }
      if (k === "Tab") {
        const controls = (inspectedGpuId ? [$("inspection-close"), $("inspection-action")] :
          [$("hardware-back"), $("integrated-status"), ...(!$("starter-pending").hidden ? [$("starter-pending")] : []), ...[...hardwareCards.values()].flatMap(card => [card.querySelector(".hardware-action"), card.querySelector(".hardware-inspect")])]).filter(control => !control.disabled);
        const index = controls.indexOf(document.activeElement);
        if (index < 0 || (e.shiftKey && index === 0) || (!e.shiftKey && index === controls.length - 1)) {
          e.preventDefault(); controls[e.shiftKey ? controls.length - 1 : 0].focus();
        }
      }
      return;
    }
    if (k.toLowerCase() === "a") {
      if (state !== "play" || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.isComposing ||
        e.target.isContentEditable || e.target.closest?.('input, textarea, select, [contenteditable], [role="textbox"]')) return;
      e.preventDefault(); toggleAutoDispatch(); return;
    }
    // Native button activation takes priority over screen-level Enter shortcuts.
    if (k === "Enter" && e.target.closest?.("button")) return;

    if (state === "dev-reset") {
      if (k === "Escape") { e.preventDefault(); cancelDevReset(); }
      if (k === "Tab") { e.preventDefault(); (document.activeElement === $("dev-reset-cancel") ? $("dev-reset-confirm") : $("dev-reset-cancel")).focus(); }
      return;
    }
    if (state === "settings") {
      if (k === "Tab") {
        const controls = [$("vol-master"), $("vol-music"), $("vol-sfx"), $("settings-mute"), $("settings-close")];
        const index = controls.indexOf(document.activeElement);
        if (index < 0 || (e.shiftKey && index === 0) || (!e.shiftKey && index === controls.length - 1)) {
          e.preventDefault(); controls[e.shiftKey ? controls.length - 1 : 0].focus();
        }
      }
      if (k === "Escape") { e.preventDefault(); closeSettings(); }
      return;
    }
    if (state === "concept") {
      if (k === "Tab") { e.preventDefault(); $("concept-continue").focus(); }
      if (k === "Enter" || k === "Escape") { e.preventDefault(); closeConcept(); }
      return;
    }

    if (state === "reward") {
      if (k === "Enter" || k === "Escape") { e.preventDefault(); continueUnitReward(); }
      return;
    }

    if (state === "campaign") {
      if (k === "Escape") { e.preventDefault(); visitMenuTemporarily(); playSfx("screenChange"); }
      return;
    }

    if (state === "menu") {
      if (k === "Escape") { e.preventDefault(); returnFromTemporaryMenu(); }
      if (menuReturnContext && k === "Tab") {
        const controls = [...$("context-menu").querySelectorAll("button")].filter(b => !b.disabled && !b.hidden && !b.parentElement.hidden);
        const index = controls.indexOf(document.activeElement);
        if (index < 0 || (e.shiftKey && index === 0) || (!e.shiftKey && index === controls.length - 1)) {
          e.preventDefault(); controls[e.shiftKey ? controls.length - 1 : 0]?.focus();
        }
      }
      if (k === "Enter" && !menuReturnContext && (e.target === document.body || e.target === $("menu-play"))) { e.preventDefault(); showCampaign(); playSfx("altPlay"); }
      return;
    }
    if (state === "guide") {
      const reader = document.querySelector(".guide-reader");
      const isArrow = k === "ArrowDown" || k === "ArrowUp" || k === "ArrowRight" || k === "ArrowLeft";
      if (isArrow && document.activeElement !== reader) {
        e.preventDefault();
        const items = [...document.querySelectorAll(".guide-nav-item")];
        const idx = items.findIndex(btn => btn.classList.contains("active"));
        const delta = (k === "ArrowDown" || k === "ArrowRight") ? 1 : -1;
        const next = (idx + delta + items.length) % items.length;
        selectGuideTab(items[next].dataset.guideTab);
        items[next].focus();
        playSfx("guideClack");
        return;
      }
      if (k === "Escape") { e.preventDefault(); closeGuide(); }
      return;
    }
    if (state === "over") {
      if (k === "Enter") { e.preventDefault(); startRun(); }
      else if (k === "Escape") { e.preventDefault(); returnToCampaign(); }
      return;
    }
    if (state === "victory") {
      if (k === "Enter") { e.preventDefault(); $("btn-start").click(); }
      else if (k === "Escape") { e.preventDefault(); continueVictoryToCampaign(); }
      return;
    }
    if (state === "paused") {
      if (k === "Escape" || k === "p" || k === "P" || k === "Enter") { e.preventDefault(); resumeGame(); }
      return;
    }

    // state === "play"
    if (k === "Escape" || k === "p" || k === "P") { e.preventDefault(); pauseGame(); return; }
    if (k >= "1" && k <= "5") selectLane(Number(k) - 1, true);
    else if (e.code === "Space") { e.preventDefault(); dispatchSquad(true); }
  });

  const fpsInterval = 1000 / 60;
  let then = performance.now();

  function loop(now) {
    requestAnimationFrame(loop);
    updatePassiveFlops(now);
    const elapsed = now - then;
    if (elapsed > fpsInterval) {
      then = now - (elapsed % fpsInterval);
      update();
      draw();
      if (state === "guide") {
        guideAnimFrame++;
        drawGuideUnitSprites();
      }
      if (state === "reward") {
        rewardAnimFrame++;
        drawRewardUnitSprite();
      }
    }
  }

  if (new URLSearchParams(window.location.search).has("renderDev")) {
    window.renderTaskDev = Object.freeze({
      // Invoke in the console while paused: renderTaskDev.preview()
      preview() {
        if (state === "play") pauseGame();
        const preview = document.createElement("canvas");
        preview.width = 600; preview.height = 100;
        preview.style.maxWidth = "100%"; preview.style.height = "auto";
        const output = preview.getContext("2d");
        output.fillStyle = "#08120e"; output.fillRect(0, 0, 600, 100);
        output.fillStyle = "#d49a45"; output.font = "10px monospace";
        output.fillText("DEVELOPMENT ONLY // RESOLUTION LADDER", 10, 12);
        RESOLUTION_LAYERS.slice().reverse().forEach((layer, i) => {
          output.save(); output.translate(50 + i * 100, 55);
          drawRenderTask(createWorkload("render-task", 2, 0, 0, 1, 1, layer.id), true, output);
          output.restore();
        });
        preview.title = "DEVELOPMENT ONLY: Render Task resolution ladder";
        document.getElementById("pause").querySelector(".pause-box").appendChild(preview);
        return preview;
      }
    });
  }

  renderTierCards();
  renderSystemUpgrades();
  updateHud();
  renderBest();
  updateHardwareNavigation();
  syncAudioSettingsUi();
  syncGameplayInput();
  requestAnimationFrame(loop);
})();