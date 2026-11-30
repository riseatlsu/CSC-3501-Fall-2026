/* Bitbound's untimed, synchronous game rules. Rendering never advances these rules. */
(function (root) {
  'use strict';

  const SAVE_KEY = 'bitbound.save.v1';
  const BACKUP_KEY = 'bitbound.save.backup.v1';
  const VERSION = 1;
  const MODES = ['gentle', 'practice', 'classic'];
  const REGIONS = [
    { id: 'wilds', name: 'Binary Wilds', description: 'Discover place value and unsigned eight-bit numbers.' },
    { id: 'marsh', name: 'Mirror Marsh', description: 'Cross the signed boundary with two’s complement.' },
    { id: 'citadel', name: 'Floating Citadel', description: 'Assemble sign, biased exponent, and fraction.' }
  ];
  const UPGRADES = [
    { id: 'sword', name: 'Compiler Sword', description: '+3 base attack damage per rank.' },
    { id: 'armor', name: 'Firewall Vitality', description: '+12 permanent maximum HP per rank. Start future runs at 37 / 49 / 61 HP instead of 25.' },
    { id: 'shield', name: 'Reinforced Shield', description: 'After a fully correct Defend answer, reduce incoming damage by 50%, plus 10 percentage points per rank (maximum 80%).' },
    { id: 'lens', name: 'Debug Lens', description: '+1 hint charge per region per rank.' },
    { id: 'flask', name: 'Repair Flask', description: '+1 starting healing potion per rank.' },
    { id: 'core', name: 'Ability Core', description: '+1 charged attack per region per rank. Charged attacks deal 150% damage.' },
    { id: 'familiar', name: 'Memory Familiar', description: 'Adds increasingly detailed solving guidance, without using a hint.' }
  ].map(item => Object.assign(item, { costs: [40, 80, 120] }));
  const PERKS = [
    { id: 'heart', name: 'Heart Container', description: '+10 maximum HP and heal 10 HP.' },
    { id: 'edge', name: 'Compiler’s Edge', description: 'Multiply attack damage by 1.2.' },
    { id: 'glancing', name: 'Glancing Blow', description: 'A completely incorrect answer still deals 20% base damage.' },
    { id: 'secondChance', name: 'Second Chance', description: 'Once per battle, retry one incorrect answer before enemies act.' },
    { id: 'oracle', name: 'Oracle’s Whisper', description: 'Unlimited hints in the next region only.' },
    { id: 'parity', name: 'Parity Shield', description: 'Block the next two damaging hits.' },
    { id: 'restore', name: 'Restore Point', description: 'Restore all HP immediately.' },
    { id: 'cache', name: 'Memory Cache', description: 'Preserve your streak through one imperfect answer.' },
    { id: 'chain', name: 'Chain Lightning', description: 'Every third fully correct attack deals 50% base damage to another enemy, or the remaining enemy.' },
    { id: 'debug', name: 'Debug Familiar', description: 'Show a useful solving step for every question.' },
    { id: 'repair', name: 'Repair Kit', description: 'Gain two healing potions.' }
  ];
  const DRAGON_KINDS = [
    ['encode', 'decode', 'unsignedRange'],
    ['twos', 'signedDecode', 'signedRange'],
    ['exponent', 'fractionField', 'ieee']
  ];
  const KINDS = ['digits', 'encodeSmall', 'decodeSmall', 'encode', 'decode', 'missing', 'addition', 'unsignedRange', 'twos', 'signedDecode', 'signedPositive', 'signedRange', 'fraction', 'normalize', 'exponent', 'fractionField', 'sign', 'ieee', 'parity', 'placeValue', 'bitCount', 'unsignedCompare', 'signedCompare', 'signedAdd', 'fractionDecode'];
  const UNSIGNED_POOL = ['encode', 'decode', 'placeValue', 'missing', 'addition', 'unsignedCompare', 'bitCount'];
  const SIGNED_POOL = ['twos', 'signedDecode', 'signedPositive', 'signedCompare', 'signedAdd'];
  const FLOAT_POOL = ['exponent', 'fractionField', 'ieee', 'sign', 'fractionDecode', 'ieee', 'normalize', 'fraction', 'ieee'];
  const BALANCE = {
    startingHp: 25, swordPerRank: 3, armorPerRank: 12, basicAttack: [7, 8, 10], bossAttackBonus: 2,
    classicAttackBonus: 3, classicHpBonus: 10, classicBossHpBonus: 15,
    enemyLowHealthRatio: 0.4, enemySupportInterval: 4,
    bossHp: [70, 90], dragonHp: [85, 100, 115],
    rewards: { combat: [6, 8, 9], boss: [18, 23, 27], puzzle: 5, chest: 9, answer: 0, fullSpell: 2, corruption: 2, victory: 18 },
    archetypes: {
      'Bit Slime': { hp: 30, pattern: ['attack', 'attack', 'status', 'attack', 'charge', 'heavy'] },
      'Byte Beetle': { hp: 36, pattern: ['attack', 'charge', 'heavy', 'attack', 'attack', 'status'] },
      'Carry Bug': { hp: 40, pattern: ['attack', 'status', 'attack', 'charge', 'heavy', 'attack'] },
      'Sign Wisp': { hp: 36, pattern: ['status', 'attack', 'charge', 'heavy', 'attack', 'attack'] },
      'Mirror Bat': { hp: 40, pattern: ['attack', 'attack', 'charge', 'heavy', 'status', 'attack'] },
      'Complement Golem': { hp: 48, pattern: ['attack', 'charge', 'heavy', 'attack', 'status', 'attack'] },
      'Clockwork Warden': { hp: 44, pattern: ['attack', 'status', 'attack', 'attack', 'charge', 'heavy'] },
      'Exponent Sentinel': { hp: 50, pattern: ['charge', 'heavy', 'attack', 'status', 'attack', 'attack'] },
      'Parity Guardian': { hp: 56, pattern: ['status', 'attack', 'attack', 'charge', 'heavy', 'attack'] },
      'The Gatekeeper': { pattern: ['attack', 'charge', 'heavy', 'attack', 'attack', 'status'] },
      'The Mirror Knight': { pattern: ['attack', 'status', 'attack', 'charge', 'heavy', 'attack'] },
      'Nullwyrm': { pattern: ['attack', 'charge', 'heavy', 'attack', 'status', 'attack'] }
    }
  };
  const DEFAULT_PATTERN = ['attack', 'charge', 'heavy', 'attack', 'status', 'attack'];
  const clone = value => JSON.parse(JSON.stringify(value));
  const integer = (value, min = 0, max = 1000000000) => Number.isSafeInteger(value) && value >= min && value <= max;
  const strings = value => Array.isArray(value) && value.length <= 10000 && value.every(item => typeof item === 'string' && item.length <= 500);
  const unique = value => new Set(value).size === value.length;
  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  const event = (type, text, extra) => Object.assign({ type, text }, extra || {});

  function freshMeta() {
    return { shards: 0, upgrades: Object.fromEntries(UPGRADES.map(item => [item.id, 0])), journal: [], bestScore: 0, settings: { mode: 'gentle', volume: 0.3, reducedMotion: false } };
  }

  function validateQuestion(question) {
    return question && KINDS.includes(question.kind) && typeof question.prompt === 'string' && typeof question.concept === 'string' &&
      Array.isArray(question.fields) && question.fields.length > 0 && question.fields.length <= 8 &&
      question.fields.every(field => field && typeof field.key === 'string' && typeof field.label === 'string') &&
      question.expected && question.fields.every(field => typeof question.expected[field.key] === 'string');
  }

  function validateEnvelope(value) {
    if (!value || value.version !== VERSION || !integer(value.revision) || !value.meta) return false;
    const meta = value.meta;
    if (!integer(meta.shards) || !integer(meta.bestScore) || !strings(meta.journal) || !unique(meta.journal) || !meta.upgrades || !meta.settings) return false;
    if (!UPGRADES.every(item => integer(meta.upgrades[item.id], 0, 3))) return false;
    if (!MODES.includes(meta.settings.mode) || typeof meta.settings.volume !== 'number' || !Number.isFinite(meta.settings.volume) || meta.settings.volume < 0 || meta.settings.volume > 1 || typeof meta.settings.reducedMotion !== 'boolean') return false;
    if (value.run === null) return true;
    const run = value.run;
    if (!run || typeof run.id !== 'string' || !run.id || !MODES.includes(run.mode) || !integer(run.region, 0, 2) || !['explore', 'battle', 'perk', 'victory', 'defeat'].includes(run.status)) return false;
    for (const key of ['hp', 'maxHp', 'damage', 'potions', 'hints', 'charges', 'streak', 'bestStreak', 'score', 'correct', 'partial', 'wrong', 'earned', 'regionsCompleted', 'shieldHits', 'cacheUses', 'correctAttacks']) {
      if (!integer(run[key])) return false;
    }
    if (run.maxHp < 1 || run.hp > run.maxHp || run.damage < 1 || run.regionsCompleted > 3 || !integer(run.oracleRegion, -1, 2)) return false;
    if ((run.status === 'defeat') !== (run.hp === 0) || (run.mode === 'practice' && run.hp === 0)) return false;
    for (const key of ['perks', 'concepts', 'cleared', 'rewards', 'offeredPerks', 'hinted']) if (!strings(run[key]) || !unique(run[key])) return false;
    if (run.questionHistory !== undefined && (!Array.isArray(run.questionHistory) || run.questionHistory.length > 32 || !run.questionHistory.every(validateQuestion))) return false;
    if (!run.perks.every(id => PERKS.some(perk => perk.id === id)) || !run.offeredPerks.every(id => PERKS.some(perk => perk.id === id))) return false;
    if (run.status === 'perk' && (run.region === 2 || run.offeredPerks.length !== 3)) return false;
    if (run.status !== 'perk' && run.offeredPerks.length !== 0) return false;
    if (run.status === 'victory' && (run.region !== 2 || run.regionsCompleted !== 3)) return false;
    if (!Number.isFinite(run.x) || !Number.isFinite(run.y) || run.x < 0 || run.x > 1100 || run.y < 0 || run.y > 660) return false;
    if (!Array.isArray(run.rooms) || run.rooms.length < 1 || run.rooms.length > 40 || !unique(run.rooms.map(room => room && room.id))) return false;
    if (!run.rooms.every(room => room && typeof room.id === 'string')) return false;
    for (const room of run.rooms) {
      if (!room || typeof room.id !== 'string' || typeof room.name !== 'string' || !['entrance', 'combat', 'puzzle', 'treasure', 'safe', 'boss', 'event'].includes(room.type)) return false;
      if (!strings(room.kinds) || !room.kinds.every(kind => KINDS.includes(kind)) || !strings(room.enemies) || !Array.isArray(room.connections)) return false;
      if (!room.connections.every(link => link && run.rooms.some(other => other.id === link.id) && ['north', 'south', 'east', 'west'].includes(link.direction))) return false;
    }
    if (!run.rooms.some(room => room.id === run.roomId)) return false;
    if (!run.puzzleProgress || typeof run.puzzleProgress !== 'object' || Array.isArray(run.puzzleProgress)) return false;
    for (const [id, progress] of Object.entries(run.puzzleProgress)) {
      const room = run.rooms.find(item => item.id === id && ['puzzle', 'event'].includes(item.type));
      if (!room || !strings(progress) || progress.length > room.kinds.length || !progress.every((kind, index) => room.kinds[index] === kind)) return false;
    }
    if (run.battle === null) return run.status !== 'battle';
    const battle = run.battle;
    if (run.status !== 'battle' || !run.rooms.some(room => room.id === battle.roomId && ['combat', 'boss'].includes(room.type)) || !['selection', 'feedback'].includes(battle.state)) return false;
    for (const key of ['turn', 'questionIndex', 'phase', 'armor', 'correctInBattle']) if (!integer(battle[key], 0, key === 'phase' ? 2 : 1000000000)) return false;
    if (!strings(battle.answered) || !strings(battle.phaseAnswered) || !strings(battle.hinted)) return false;
    const room = run.rooms.find(item => item.id === battle.roomId);
    const dragon = run.region === 2 && room.type === 'boss';
    const required = dragon ? DRAGON_KINDS[battle.phase] : room.kinds;
    const answered = dragon ? battle.phaseAnswered : battle.answered;
    if (answered.length > required.length || !answered.every((kind, index) => required[index] === kind)) return false;
    if (!dragon && (battle.phase !== 0 || battle.phaseAnswered.length)) return false;
    // Pending questions from older saves remain authoritative even if the rotation has changed.
    if (battle.question !== null && !validateQuestion(battle.question)) return false;
    if (battle.retryQuestion !== null && (!battle.retryUsed || !validateQuestion(battle.retryQuestion) || battle.state !== 'selection' || JSON.stringify(battle.retryQuestion) !== JSON.stringify(battle.question))) return false;
    if (![battle.corruptionPending, battle.corruptionUsed, battle.retryUsed].every(item => typeof item === 'boolean')) return false;
    if (!Array.isArray(battle.enemies) || !battle.enemies.length || battle.enemies.length > 8) return false;
    for (const enemy of battle.enemies) {
      if (!enemy || typeof enemy.id !== 'string' || typeof enemy.name !== 'string' || !integer(enemy.hp) || !integer(enemy.maxHp, 1) || enemy.hp > enemy.maxHp || !integer(enemy.guard) || !integer(enemy.charged) || !enemy.intent || !['attack', 'heavy', 'charge', 'defend', 'repair', 'status'].includes(enemy.intent.type) || !integer(enemy.intent.damage) || typeof enemy.intent.label !== 'string') return false;
    }
    if (!battle.enemies.some(enemy => enemy.hp > 0)) return false;
    if (battle.state === 'feedback') {
      const grade = battle.feedback;
      if (!validateQuestion(battle.question) || !grade || typeof grade.credit !== 'number' || grade.credit < 0 || grade.credit > 1 || !Number.isFinite(grade.credit) || grade.correct !== (grade.credit === 1) || !integer(grade.damage) || !integer(grade.target, 0, battle.enemies.length - 1) || battle.enemies[grade.target].hp <= 0 || typeof grade.ability !== 'boolean' || typeof grade.canRetry !== 'boolean' || !Array.isArray(grade.parts)) return false;
      if ((grade.defend !== undefined && typeof grade.defend !== 'boolean') || (grade.defend && (grade.ability || grade.damage !== 0))) return false;
      if (!grade.parts.every(part => part && typeof part.key === 'string' && typeof part.correct === 'boolean' && typeof part.expected === 'string' && typeof part.entered === 'string') || typeof grade.explanation !== 'string') return false;
      if (battle.corruptionPending || (grade.ability && run.charges < 1) || (grade.canRetry && (battle.retryUsed || !run.perks.includes('secondChance') || grade.correct))) return false;
    } else if (battle.feedback !== null) return false;
    return true;
  }

  class Game {
    constructor(storage, rng = Math.random) {
      this.meta = freshMeta();
      this.run = null;
      this.notice = '';
      this.rng = rng;
      this.revision = 0;
      this.lastSaved = null;
      this.storage = null;
      this.trainingQuestionHistory = [];
      try {
        this.storage = storage === undefined ? root.localStorage : storage;
        if (!this.storage) this.notice = 'Saving is unavailable. Progress stays in this session only.';
        else this.load();
      } catch (_) {
        this.notice = 'Storage is unavailable. Progress stays in this session only.';
      }
    }

    load() {
      let primary;
      let backup;
      try {
        primary = this.storage.getItem(SAVE_KEY);
        backup = this.storage.getItem(BACKUP_KEY);
      } catch (_) {
        this.notice = 'Saved progress could not be read. Progress stays in this session only.';
        this.storage = null;
        return;
      }
      for (const [index, raw] of [primary, backup].entries()) {
        if (!raw) continue;
        try {
          const envelope = JSON.parse(raw);
          if (!validateEnvelope(envelope)) continue;
          this.meta = envelope.meta;
          this.run = envelope.run;
          this.revision = envelope.revision;
          this.lastSaved = raw;
          if (index === 1) this.notice = 'The latest save was damaged. Your previous complete save was recovered.';
          return;
        } catch (_) { /* Try the last complete backup without trusting partial data. */ }
      }
      if (primary || backup) this.notice = 'Saved data was invalid. A fresh journey is ready; the unreadable save has not been overwritten.';
    }

    save() {
      if (!this.storage) return false;
      try {
        const raw = JSON.stringify({ version: VERSION, revision: this.revision + 1, meta: this.meta, run: this.run });
        if (this.lastSaved) this.storage.setItem(BACKUP_KEY, this.lastSaved);
        this.storage.setItem(SAVE_KEY, raw);
        this.lastSaved = raw;
        this.revision += 1;
        return true;
      } catch (_) {
        this.notice = 'Saving failed. Your current progress is still available in this session; free storage to save again.';
        return false;
      }
    }

    startRun(mode = this.meta.settings.mode) {
      if (!MODES.includes(mode)) mode = 'gentle';
      if (!root.World || typeof root.World.makeRooms !== 'function') throw new Error('World.makeRooms must be loaded before starting a run.');
      const upgrades = this.meta.upgrades;
      this.meta.settings.mode = mode;
      this.run = {
        id: Date.now().toString(36) + '-' + Math.floor(this.rng() * 0x100000000).toString(36),
        mode, region: 0, roomId: '', x: 550, y: 480,
        hp: BALANCE.startingHp + upgrades.armor * BALANCE.armorPerRank, maxHp: BALANCE.startingHp + upgrades.armor * BALANCE.armorPerRank,
        armorRank: upgrades.armor, swordRank: upgrades.sword,
        damage: 10 + upgrades.sword * BALANCE.swordPerRank, potions: (mode === 'classic' ? 1 : 2) + upgrades.flask,
        hints: (mode === 'classic' ? 2 : 3) + upgrades.lens, charges: 2 + upgrades.core,
        perks: [], streak: 0, bestStreak: 0, score: 0, correct: 0, partial: 0, wrong: 0, earned: 0,
        regionsCompleted: 0, concepts: [], cleared: [], rewards: [], rooms: [], battle: null,
        status: 'explore', offeredPerks: [], shieldHits: 0, cacheUses: 0, oracleRegion: -1, correctAttacks: 0,
        puzzleProgress: {}, hinted: [], questionHistory: []
      };
      this.makeRegion();
      this.save();
      return this.run;
    }

    makeRegion() {
      const run = this.run;
      run.rooms = clone(root.World.makeRooms(run.region, this.rng));
      run.roomId = (run.rooms.find(room => room.type === 'entrance') || run.rooms[0]).id;
      run.x = 550;
      run.y = 480;
      run.puzzleProgress = {};
    }

    abandon() {
      this.run = null;
      this.save();
    }

    buyUpgrade(id) {
      if (this.run && !['victory', 'defeat'].includes(this.run.status)) return { ok: false, message: 'Return to the outpost before upgrading equipment.' };
      const upgrade = UPGRADES.find(item => item.id === id);
      if (!upgrade) return { ok: false, message: 'Unknown upgrade.' };
      const rank = this.meta.upgrades[id];
      if (rank >= upgrade.costs.length) return { ok: false, message: 'Already at maximum rank.' };
      const cost = upgrade.costs[rank];
      if (this.meta.shards < cost) return { ok: false, message: `You need ${cost - this.meta.shards} more shards.` };
      this.meta.shards -= cost;
      this.meta.upgrades[id] += 1;
      this.save();
      return { ok: true, message: `${upgrade.name} upgraded to rank ${rank + 1}.` };
    }

    reward(id, amount) {
      if (!this.run || typeof id !== 'string' || !id || !integer(amount) || this.run.rewards.includes(id)) return false;
      this.run.rewards.push(id);
      this.run.earned += amount;
      this.meta.shards += amount;
      return true;
    }

    heal(amount) {
      if (!this.run || !integer(amount) || this.run.status === 'defeat') return 0;
      const restored = Math.min(amount, this.run.maxHp - this.run.hp);
      this.run.hp += restored;
      return restored;
    }

    learn(concept) {
      if (typeof concept !== 'string' || !concept) return;
      if (!this.meta.journal.includes(concept)) this.meta.journal.push(concept);
      if (this.run && !this.run.concepts.includes(concept)) this.run.concepts.push(concept);
    }

    currentRoom() {
      return this.run && this.run.rooms.find(room => room.id === this.run.roomId);
    }

    beginBattle(room) {
      const run = this.run;
      if (!run || run.status !== 'explore' || !room) return false;
      room = run.rooms.find(item => item.id === room.id);
      if (!room || !['combat', 'boss'].includes(room.type) || run.cleared.includes(room.id)) return false;
      if (room.type === 'boss' && run.rooms.some(item => !item.optional && ['combat', 'puzzle'].includes(item.type) && !run.cleared.includes(item.id))) {
        this.notice = 'Clear the required encounters and learning puzzles before challenging this region’s guardian.';
        return false;
      }
      run.roomId = room.id;
      const boss = room.type === 'boss';
      const names = room.enemies.length ? room.enemies : [boss ? 'Circuit Guardian' : 'Bit Slime'];
      run.battle = {
        roomId: room.id, state: 'selection', enemies: names.map((name, index) => {
          const archetype = BALANCE.archetypes[name];
          const baseHp = boss ? (run.region === 2 ? BALANCE.dragonHp[0] : BALANCE.bossHp[run.region]) : archetype?.hp || 30 + run.region * 7;
          const hp = baseHp + (run.mode === 'classic' ? (boss ? BALANCE.classicBossHpBonus : BALANCE.classicHpBonus) : 0);
          return { id: `${room.id}:enemy:${index}`, name, hp, maxHp: hp, guard: 0, charged: 0, intent: { type: 'attack', label: 'Attack', damage: 0 } };
        }),
        turn: 0, questionIndex: 0, phase: 0, answered: [], phaseAnswered: [], armor: 0, correctInBattle: 0,
        feedback: null, question: null, hinted: [], retryUsed: false, retryQuestion: null,
        corruptionPending: false, corruptionUsed: false
      };
      run.status = 'battle';
      this.setIntents();
      this.save();
      return true;
    }

    isDragon() {
      const room = this.run && this.run.battle && this.run.rooms.find(item => item.id === this.run.battle.roomId);
      return Boolean(room && room.type === 'boss' && this.run.region === 2);
    }

    requiredKinds() {
      const battle = this.run && this.run.battle;
      if (!battle) return [];
      if (this.isDragon()) return DRAGON_KINDS[battle.phase];
      return this.run.rooms.find(room => room.id === battle.roomId).kinds;
    }

    questionKind() {
      const battle = this.run && this.run.battle;
      if (!battle) return null;
      const pending = battle.retryQuestion || battle.question;
      if (pending) return pending.kind;
      const kinds = this.requiredKinds();
      const answered = this.isDragon() ? battle.phaseAnswered : battle.answered;
      if (answered.length < kinds.length) return kinds[answered.length];
      const pool = this.questionPool();
      return pool[battle.questionIndex % pool.length];
    }

    questionPool() {
      const run = this.run;
      if (this.isDragon()) return [UNSIGNED_POOL, SIGNED_POOL, FLOAT_POOL][run.battle.phase];
      const introduced = new Set(this.requiredKinds());
      for (const room of run.rooms) {
        if (run.cleared.includes(room.id)) for (const kind of room.kinds) introduced.add(kind);
      }
      if (run.region === 0) {
        const pool = ['encodeSmall', 'decodeSmall', 'placeValue', 'bitCount'];
        if (introduced.has('encode') || introduced.has('decode')) pool.push('encode', 'decode', 'unsignedCompare');
        for (const kind of ['missing', 'addition']) if (introduced.has(kind)) pool.push(kind);
        return pool;
      }
      if (run.region === 1) {
        const pool = ['signedPositive', 'twos', 'signedAdd'];
        if (introduced.has('signedDecode')) pool.push('signedDecode', 'signedCompare');
        return pool;
      }
      const pool = ['fraction', 'fractionDecode', 'normalize'];
      for (const kind of ['exponent', 'fractionField', 'sign', 'ieee']) if (introduced.has(kind)) pool.push(kind);
      return pool;
    }

    nextQuestion(kind) {
      const battle = kind === undefined && this.run && this.run.battle;
      if (battle && (battle.retryQuestion || battle.question)) return battle.retryQuestion || battle.question;
      if (kind === undefined) kind = this.questionKind();
      if (!KINDS.includes(kind)) return null;
      const history = this.run ? (this.run.questionHistory || (this.run.questionHistory = [])) : this.trainingQuestionHistory;
      const question = root.Education.generateFresh(kind, history, this.rng);
      history.push(clone(question));
      if (history.length > 32) history.splice(0, history.length - 32);
      if (battle) battle.question = question;
      if (this.run) this.save();
      return question;
    }

    guidance(question) {
      if (!question) return '';
      const rank = this.meta.upgrades.familiar;
      if (!(this.run && this.run.perks.includes('debug')) && !rank) return '';
      let text = question.hint || 'Work from place values, and check each requested field before submitting.';
      if (rank >= 2) text += ' Check the required bit width and preserve leading zeroes.';
      if (rank >= 3) text += ' Verify your result by converting it back to the original value.';
      return text;
    }

    submit(question, answers, target = 0, action = 'attack') {
      const run = this.run;
      const battle = run && run.battle;
      if (!battle || run.status !== 'battle' || battle.state !== 'selection' || battle.corruptionPending || !validateQuestion(question) || question.kind !== this.questionKind()) return null;
      if (!['attack', 'ability', 'defend'].includes(action)) return null;
      const ability = action === 'ability';
      if (action === 'defend') target = battle.enemies.findIndex(enemy => enemy.hp > 0);
      if (!integer(target, 0, battle.enemies.length - 1) || battle.enemies[target].hp <= 0 || (ability && run.charges <= 0)) return null;
      const pending = battle.retryQuestion || battle.question;
      if (pending && JSON.stringify(question) !== JSON.stringify(pending)) return null;
      const grade = clone(root.Education.evaluate(question, answers));
      const base = run.damage * (run.perks.includes('edge') ? 1.2 : 1);
      const credit = grade.credit === 0 && run.perks.includes('glancing') ? 0.2 : grade.credit;
      grade.defend = action === 'defend';
      grade.damage = grade.defend ? 0 : Math.round(base * credit * (ability ? 1.5 : 1));
      grade.target = target;
      grade.ability = Boolean(ability);
      grade.canRetry = !grade.correct && run.perks.includes('secondChance') && !battle.retryUsed;
      battle.question = clone(question);
      battle.feedback = grade;
      battle.state = 'feedback';
      battle.retryQuestion = null;
      this.save();
      return grade;
    }

    retryAnswer() {
      const battle = this.run && this.run.battle;
      if (!battle || battle.state !== 'feedback' || !battle.feedback.canRetry || battle.retryUsed) return false;
      battle.retryUsed = true;
      battle.retryQuestion = clone(battle.question);
      battle.feedback = null;
      battle.state = 'selection';
      this.save();
      return true;
    }

    recordAnswer(question, grade, rewardId) {
      const run = this.run;
      this.learn(question.concept);
      if (grade.correct) {
        run.correct += 1;
        run.streak += 1;
        run.bestStreak = Math.max(run.bestStreak, run.streak);
        const multiplier = run.streak >= 8 ? 3 : run.streak >= 5 ? 2 : run.streak >= 3 ? 1.5 : 1;
        run.score += Math.round(100 * multiplier);
        const shards = question.kind === 'ieee' ? BALANCE.rewards.fullSpell : BALANCE.rewards.answer;
        if (shards > 0) this.reward(rewardId, shards);
      } else {
        if (grade.credit > 0) {
          run.partial += 1;
          run.score += Math.round(50 * grade.credit);
        } else run.wrong += 1;
        if (run.cacheUses > 0) run.cacheUses -= 1;
        else run.streak = 0;
      }
      this.meta.bestScore = Math.max(this.meta.bestScore, run.score);
    }

    continueAnswer() {
      const run = this.run;
      const battle = run && run.battle;
      if (!battle || run.status !== 'battle' || battle.state !== 'feedback') return [];
      const grade = battle.feedback;
      const question = battle.question;
      const events = [];
      if (grade.ability) run.charges -= 1;
      if (grade.defend) {
        this.learn(question.concept);
        run[grade.correct ? 'correct' : grade.credit > 0 ? 'partial' : 'wrong'] += 1;
      } else this.recordAnswer(question, grade, `answer:${battle.roomId}:${battle.questionIndex}`);
      const room = run.rooms.find(item => item.id === battle.roomId);
      const sequence = this.isDragon() ? battle.phaseAnswered : battle.answered;
      const required = this.requiredKinds();
      if (sequence.length < required.length && question.kind === required[sequence.length] && (room.type !== 'boss' || grade.correct)) sequence.push(question.kind);
      battle.questionIndex += 1;
      battle.state = 'selection';
      battle.feedback = null;
      battle.question = null;
      if (grade.defend) {
        events.push(grade.correct
          ? event('shield', `Answer verified: ${50 + this.meta.upgrades.shield * 10}% less damage this enemy turn.`, { target: 'player' })
          : event('miss', 'Guard failed: a fully correct answer is required. No Defend damage reduction this turn.', { target: 'player', defend: true, amount: 0 }));
        this.enemyTurn(events, grade.correct);
        this.save();
        return events;
      }
      if (grade.correct) {
        run.correctAttacks += 1;
        battle.correctInBattle += 1;
      }
      const finalIeee = question.kind === 'ieee' && grade.correct;
      this.hitEnemy(grade.target, grade.damage, events, grade.correct ? 'attack' : grade.credit > 0 ? 'partial' : 'miss', finalIeee);
      if (grade.correct && run.perks.includes('chain') && run.correctAttacks % 3 === 0) {
        let chainTarget = battle.enemies.findIndex((enemy, index) => enemy.hp > 0 && index !== grade.target);
        if (chainTarget < 0) chainTarget = battle.enemies.findIndex(enemy => enemy.hp > 0);
        if (chainTarget >= 0) this.hitEnemy(chainTarget, Math.round(run.damage * (run.perks.includes('edge') ? 1.2 : 1) * 0.5), events, 'chain', finalIeee);
      }
      if (!battle.enemies.some(enemy => enemy.hp > 0)) {
        if (this.isDragon() && battle.phase < 2) {
          battle.phase += 1;
          battle.phaseAnswered = [];
          battle.enemies.forEach(enemy => {
            enemy.maxHp = BALANCE.dragonHp[battle.phase] + (run.mode === 'classic' ? BALANCE.classicBossHpBonus : 0);
            enemy.hp = enemy.maxHp; enemy.guard = 0; enemy.charged = 0;
          });
          battle.turn += 1;
          this.setIntents();
          events.push(event('phase', battle.phase === 1 ? 'The dragon shifts to signed armor: use two’s complement.' : 'The dragon reveals its floating-point core.', { phase: battle.phase, enemies: clone(battle.enemies) }));
          this.save();
          return events;
        }
        this.completeBattle(events);
      } else this.enemyTurn(events);
      this.save();
      return events;
    }

    hitEnemy(target, amount, events, type, finalIeee = false) {
      const battle = this.run.battle;
      const enemy = battle.enemies[target];
      const dealt = Math.max(0, amount - (amount > 0 ? enemy.guard : 0));
      const required = this.requiredKinds();
      const sequence = this.isDragon() ? battle.phaseAnswered : battle.answered;
      const lastAlive = battle.enemies.filter(item => item.hp > 0).length === 1;
      const gated = sequence.length < required.length || (this.isDragon() && battle.phase === 2 && !finalIeee);
      const previous = enemy.hp;
      enemy.hp = Math.max(lastAlive && gated ? 1 : 0, enemy.hp - dealt);
      events.push(event(type, dealt > 0 ? `${enemy.name} takes ${previous - enemy.hp} damage.` : 'The strike misses. The explanation is yours to study.', { target, amount: previous - enemy.hp }));
      if (lastAlive && gated && enemy.hp === 1 && dealt >= previous) events.push(event('gate', 'Its learning ward holds. Complete the remaining concepts to break it.'));
      if (enemy.hp === 0) events.push(event('enemyDefeat', `${enemy.name} is defeated.`, { target }));
    }

    setIntents() {
      const run = this.run;
      const battle = run.battle;
      const boss = this.currentRoom()?.type === 'boss';
      battle.enemies.forEach(enemy => {
        const sequence = BALANCE.archetypes[enemy.name]?.pattern || DEFAULT_PATTERN;
        let type = enemy.charged > 0 ? 'heavy' : sequence[battle.turn % sequence.length];
        // Recovery is a rare low-health choice, never a way to cancel a charged strike.
        if (!enemy.charged && enemy.hp <= enemy.maxHp * BALANCE.enemyLowHealthRatio &&
            (battle.turn + 1) % BALANCE.enemySupportInterval === 0) {
          type = Math.floor(battle.turn / BALANCE.enemySupportInterval) % 2 === 0 ? 'repair' : 'defend';
        }
        const base = BALANCE.basicAttack[run.region] + (boss ? BALANCE.bossAttackBonus : 0) + (run.mode === 'classic' ? BALANCE.classicAttackBonus : 0);
        const damage = type === 'heavy' ? base + 2 + enemy.charged : type === 'attack' ? base + enemy.charged : 0;
        const labels = { attack: `Attack · ${damage} damage`, heavy: `Heavy strike · ${damage} damage`, charge: 'Charge · strengthen next strike', defend: 'Defend · block 3 damage next turn', repair: 'Repair · recover 5 HP', status: 'Static · weaken your next strike by 2' };
        if (this.isDragon()) {
          labels.charge = 'Charge corrupted fire · defend or heal before the next turn';
          labels.heavy = `Corrupted fire · ${damage} damage`;
        }
        enemy.intent = { type, label: labels[type], damage };
      });
    }

    enemyTurn(events, defend = false) {
      const run = this.run;
      const battle = run.battle;
      battle.question = null;
      for (let index = 0; index < battle.enemies.length; index += 1) {
        const enemy = battle.enemies[index];
        if (enemy.hp <= 0) continue;
        enemy.guard = 0;
        const intent = enemy.intent;
        if (intent.type === 'charge') {
          enemy.charged = 2;
          events.push(event('charge', `${enemy.name} stores energy for its next strike.`, { target: index, source: index }));
        } else if (intent.type === 'defend') {
          enemy.guard = 3;
          events.push(event('shield', `${enemy.name} guards against 3 damage.`, { target: index, source: index }));
        } else if (intent.type === 'repair') {
          const amount = Math.min(5, enemy.maxHp - enemy.hp);
          enemy.hp += amount;
          events.push(event('enemyHeal', `${enemy.name} repairs ${amount} HP.`, { target: index, source: index, amount }));
        } else if (intent.type === 'status') {
          // A visible enemy guard represents the static penalty; it never alters permanent attack stats.
          enemy.guard = 2;
          events.push(event('status', `${enemy.name}'s static will absorb 2 damage from your next strike.`, { target: index, source: index }));
        } else {
          let amount = intent.damage;
          enemy.charged = 0;
          if (defend) amount = Math.floor(amount * (50 - this.meta.upgrades.shield * 10) / 100);
          if (amount > 0 && run.shieldHits > 0) {
            run.shieldHits -= 1;
            events.push(event('shield', 'Parity Shield blocks this hit.', { amount: 0, target: 'player' }));
            amount = 0;
          } else if (amount > 0 && battle.armor > 0) {
            amount = Math.max(0, amount - battle.armor);
            battle.armor = 0;
            events.push(event('shield', 'Your temporary data shield absorbs the strike.', { target: 'player' }));
          }
          const oldHp = run.hp;
          run.hp = Math.max(run.mode === 'practice' ? 1 : 0, run.hp - amount);
          events.push(event('hit', `${enemy.name} deals ${oldHp - run.hp} damage.`, { amount: oldHp - run.hp, target: 'player', source: index }));
          if (run.hp === 0) {
            run.status = 'defeat';
            run.battle = null;
            events.push(event('defeat', 'Your journey ends here. Banked shards and learned concepts are safe.'));
            return;
          }
          if (run.mode === 'practice' && amount >= oldHp) events.push(event('practice', 'Practice protection keeps you standing. Take as much time as you need.'));
        }
      }
      battle.turn += 1;
      if (battle.turn >= 3 && !battle.corruptionUsed && this.rng() < 0.22) {
        battle.corruptionUsed = true;
        battle.corruptionPending = true;
        events.push(event('corruption', 'A packet was corrupted. Repair it for a shield, or keep fighting against 3 temporary enemy armor.'));
      }
      this.setIntents();
    }

    act(action) {
      const run = this.run;
      const battle = run && run.battle;
      if (!battle || run.status !== 'battle' || battle.state !== 'selection' || battle.corruptionPending || battle.retryQuestion) return [];
      const events = [];
      if (action === 'potion') {
        if (run.potions <= 0 || run.hp >= run.maxHp) return [];
        run.potions -= 1;
        const amount = this.heal(20);
        events.push(event('heal', `Your potion restores ${amount} HP.`, { target: 'player', amount }));
      } else return [];
      this.enemyTurn(events);
      this.save();
      return events;
    }

    hint(question) {
      const run = this.run;
      if (!run || !question || !['battle', 'explore'].includes(run.status)) return { ok: false, text: 'No question is active.' };
      const battle = run.battle;
      const key = `${battle ? battle.roomId + ':' + battle.questionIndex : run.roomId}:${question.kind}:${question.prompt}:${JSON.stringify(question.expected)}`;
      if (run.hinted.includes(key)) return { ok: true, text: question.hint || question.explanation, free: true };
      const free = run.oracleRegion === run.region;
      if (!free && run.hints <= 0) return { ok: false, text: 'No hint charges remain in this region. Your journal and familiar are always available.' };
      if (!free) run.hints -= 1;
      if (battle) battle.hinted.push(key);
      run.hinted.push(key);
      this.save();
      return { ok: true, text: question.hint || question.explanation, free };
    }

    repairCorruption(question, answers) {
      const run = this.run;
      const battle = run && run.battle;
      if (!battle || battle.state !== 'selection' || !battle.corruptionPending || !validateQuestion(question) || question.kind !== 'parity') return [];
      const grade = root.Education.evaluate(question, answers);
      this.learn(question.concept);
      battle.corruptionPending = false;
      const events = [];
      if (grade.correct) {
        battle.armor = Math.max(battle.armor, 10);
        const shards = BALANCE.rewards.corruption;
        this.reward(`corruption:${battle.roomId}`, shards);
        events.push(event('shield', `Packet repaired! Gain ${shards} Data Shard${shards === 1 ? '' : 's'} and a 10-point shield for the next damaging hit.`, { amount: 10, target: 'player' }));
      } else events.push(event('restore', `Backup restored safely. No bonus, and no extra penalty. ${grade.explanation || ''}`));
      this.enemyTurn(events);
      this.save();
      return events;
    }

    ignoreCorruption() {
      const battle = this.run && this.run.battle;
      if (!battle || battle.state !== 'selection' || !battle.corruptionPending) return [];
      battle.corruptionPending = false;
      battle.enemies.forEach(enemy => { if (enemy.hp > 0) enemy.guard = Math.max(enemy.guard, 3); });
      const events = [event('corruption', 'Keep fighting: enemies gain 3 armor until their next turn. Your action is still available.')];
      this.save();
      return events;
    }

    completeBattle(events) {
      const run = this.run;
      const room = run.rooms.find(item => item.id === run.battle.roomId);
      if (!run.cleared.includes(room.id)) run.cleared.push(room.id);
      const reward = room.type === 'boss' ? BALANCE.rewards.boss[run.region] : BALANCE.rewards.combat[run.region];
      this.reward(`clear:${room.id}`, reward);
      run.battle = null;
      run.status = 'explore';
      events.push(event('loot', `${room.name} cleared. Shards are already banked.`, { amount: reward }));
      if (room.type === 'boss') {
        run.regionsCompleted = Math.max(run.regionsCompleted, run.region + 1);
        if (run.region === 2) {
          run.status = 'victory';
          this.reward('victory', BALANCE.rewards.victory);
          events.push(event('victory', 'Nullwyrm’s armor shatters. Ada is free, and all three regions are restored!', { amount: BALANCE.rewards.victory }));
        } else {
          run.status = 'perk';
          const available = PERKS.filter(perk => !run.perks.includes(perk.id)).map(perk => perk.id);
          for (let i = available.length - 1; i > 0; i -= 1) {
            const j = Math.floor(this.rng() * (i + 1));
            [available[i], available[j]] = [available[j], available[i]];
          }
          run.offeredPerks = available.slice(0, 3);
          events.push(event('perk', 'Choose one temporary boon before entering the next region.'));
        }
      }
    }

    choosePerk(id) {
      const run = this.run;
      if (!run || run.status !== 'perk' || !run.offeredPerks.includes(id)) return false;
      run.perks.push(id);
      if (id === 'heart') { run.maxHp += 10; this.heal(10); }
      else if (id === 'restore') this.heal(run.maxHp);
      else if (id === 'parity') run.shieldHits += 2;
      else if (id === 'cache') run.cacheUses += 1;
      else if (id === 'repair') run.potions += 2;
      else if (id === 'oracle') run.oracleRegion = run.region + 1;
      run.region += 1;
      run.hints = (run.mode === 'classic' ? 2 : 3) + this.meta.upgrades.lens;
      run.charges = 2 + this.meta.upgrades.core;
      run.offeredPerks = [];
      run.status = 'explore';
      this.makeRegion();
      this.save();
      return true;
    }

    // Puzzles use the same authoritative evaluator, and cannot be cleared by simply closing their dialog.
    submitPuzzle(roomId, question, answers) {
      const run = this.run;
      if (!run || run.status !== 'explore' || run.cleared.includes(roomId) || !validateQuestion(question)) return null;
      const room = run.rooms.find(item => item.id === roomId && ['puzzle', 'event'].includes(item.type));
      if (!room) return null;
      const progress = run.puzzleProgress[roomId] || [];
      if (question.kind !== room.kinds[progress.length]) return null;
      const grade = clone(root.Education.evaluate(question, answers));
      this.learn(question.concept);
      if (grade.correct) {
        run.correct += 1;
        progress.push(question.kind);
      } else if (grade.credit > 0) run.partial += 1;
      else run.wrong += 1;
      run.puzzleProgress[roomId] = progress;
      grade.complete = progress.length === room.kinds.length;
      if (grade.complete) this.finishPuzzle(roomId);
      this.save();
      return grade;
    }

    finishPuzzle(roomId) {
      const run = this.run;
      if (!run || run.status !== 'explore' || run.cleared.includes(roomId)) return false;
      const room = run.rooms.find(item => item.id === roomId && ['puzzle', 'event'].includes(item.type));
      if (!room || (run.puzzleProgress[roomId] || []).length < room.kinds.length) return false;
      run.cleared.push(roomId);
      this.reward(`puzzle-clear:${roomId}`, BALANCE.rewards.puzzle);
      this.save();
      return true;
    }

    openChest(roomId) {
      const run = this.run;
      if (!run || run.status !== 'explore' || run.cleared.includes(roomId) || !run.rooms.some(room => room.id === roomId && room.type === 'treasure')) return false;
      run.cleared.push(roomId);
      this.reward(`chest:${roomId}`, BALANCE.rewards.chest);
      run.potions += 1;
      this.save();
      return true;
    }

    checkpoint(roomId) {
      const run = this.run;
      if (!run || run.status !== 'explore' || run.cleared.includes(roomId) || !run.rooms.some(room => room.id === roomId && room.type === 'safe')) return false;
      run.cleared.push(roomId);
      const amount = this.heal(run.maxHp);
      this.save();
      return { ok: true, amount };
    }
  }

  const api = { Game, UPGRADES, PERKS, REGIONS, MODES, DRAGON_KINDS, BALANCE, SAVE_KEY, BACKUP_KEY, VERSION, validateEnvelope };
  root.Bitbound = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
