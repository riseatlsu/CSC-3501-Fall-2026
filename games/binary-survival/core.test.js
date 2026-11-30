/* Load world.js, questions.js, and core.js first; call runCoreTests() explicitly. */
(function (root) {
  'use strict';

  class MemoryStorage {
    constructor() { this.values = new Map(); }
    getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
    setItem(key, value) { this.values.set(key, String(value)); }
    removeItem(key) { this.values.delete(key); }
  }

  function runCoreTests() {
    if (!root.Bitbound || !root.World || !root.Education) throw new Error('Core tests require World, Education, and Bitbound.');
    const { Game, UPGRADES, PERKS, DRAGON_KINDS, SAVE_KEY, BACKUP_KEY, validateEnvelope } = root.Bitbound;
    const completed = [];
    const assert = (condition, message) => { if (!condition) throw new Error(message); };
    const equal = (actual, expected, message) => assert(actual === expected, `${message}: expected ${expected}, got ${actual}`);
    const test = (name, body) => {
      try { body(); completed.push(name); }
      catch (error) { throw new Error(`Core test "${name}" failed: ${error.message}`); }
    };
    const rng = () => 0.37;
    const make = (mode = 'practice') => {
      const storage = new MemoryStorage();
      const game = new Game(storage, rng);
      game.startRun(mode);
      return game;
    };
    const battle = (game, kinds = ['encode'], count = 1) => {
      const room = game.run.rooms.find(item => item.type === 'combat' && !game.run.cleared.includes(item.id));
      assert(room, 'fixture has an available combat room');
      room.kinds = kinds;
      room.enemies = Array.from({ length: count }, (_, index) => `Test Sentinel ${index + 1}`);
      assert(game.beginBattle(room), 'battle begins');
      return room;
    };
    const question = game => game.nextQuestion();
    const correct = q => Object.assign({}, q.expected);
    const wrong = q => Object.fromEntries(q.fields.map(field => [field.key, 'not-a-number']));
    const resolve = (game, answers, target = 0, ability = false) => {
      const q = question(game);
      const grade = game.submit(q, typeof answers === 'function' ? answers(q) : answers || correct(q), target, ability ? 'ability' : 'attack');
      assert(grade, 'answer accepted');
      const events = game.continueAnswer();
      return { q, grade, events };
    };
    const defend = (game, answers = correct) => {
      const q = question(game);
      const grade = game.submit(q, answers(q), 0, 'defend');
      assert(grade, 'defense answer accepted');
      return game.continueAnswer();
    };
    const clearCorruption = game => {
      if (game.run.battle && game.run.battle.corruptionPending) game.ignoreCorruption();
    };
    const takePerk = (game, id) => {
      game.run.battle = null;
      game.run.status = 'perk';
      game.run.regionsCompleted = game.run.region + 1;
      game.run.offeredPerks = [id, ...PERKS.filter(perk => perk.id !== id && !game.run.perks.includes(perk.id)).slice(0, 2).map(perk => perk.id)];
      assert(game.choosePerk(id), `${id} can be selected`);
    };
    const envelope = game => ({ version: root.Bitbound.VERSION, revision: game.revision, meta: game.meta, run: game.run });

    test('submission waits for Continue and blocks duplicates', () => {
      const game = make(); battle(game);
      const q = question(game);
      const before = JSON.stringify({ hp: game.run.hp, enemy: game.run.battle.enemies[0].hp, turn: game.run.battle.turn, score: game.run.score, shards: game.meta.shards, charges: game.run.charges });
      const grade = game.submit(q, correct(q), 0, 'ability');
      assert(grade.correct && grade.damage === 15, 'charged correct preview');
      equal(JSON.stringify({ hp: game.run.hp, enemy: game.run.battle.enemies[0].hp, turn: game.run.battle.turn, score: game.run.score, shards: game.meta.shards, charges: game.run.charges }), before, 'feedback has no combat or reward effects');
      equal(game.submit(q, correct(q)), null, 'duplicate submit blocked');
      equal(game.act('defend').length, 0, 'actions blocked during feedback');
      const events = game.continueAnswer();
      assert(events.some(item => item.type === 'attack') && events.some(item => item.type === 'hit'), 'ordered animation events returned');
      equal(game.run.charges, 1, 'charge spent once on commit');
      equal(game.run.battle.turn, 1, 'one enemy turn');
      equal(game.run.correct, 1, 'answer counted once');
      equal(game.continueAnswer().length, 0, 'repeat Continue inert');
    });

    test('ordinary accuracy earns score while only completed IEEE spells fund purchases', () => {
      const game = make(); battle(game, ['encode', 'ieee', 'ieee']);
      const price = UPGRADES.find(upgrade => upgrade.id === 'sword').costs[0];
      game.meta.shards = price - 1;
      game.run.battle.enemies[0].hp = game.run.battle.enemies[0].maxHp = 100;
      game.run.battle.corruptionUsed = true;
      resolve(game);
      equal(game.run.score, 100, 'ordinary accuracy still awards score');
      equal(game.run.streak, 1, 'ordinary accuracy still builds the streak');
      equal(game.meta.shards, price - 1, 'ordinary answer cannot fund the missing shard');
      resolve(game, q => ({ ...wrong(q), sign: q.expected.sign }));
      equal(game.meta.shards, price - 1, 'partial IEEE answer cannot fund the missing shard');
      resolve(game);
      const banked = game.meta.shards;
      game.continueAnswer();
      equal(game.meta.shards, banked, 'repeated Continue cannot duplicate the spell reward');
      game.abandon();
      assert(game.buyUpgrade('sword').ok, 'complete IEEE spell funds the remaining purchase cost');
      equal(game.meta.shards, banked - price, 'purchase preserves any earnings beyond its cost');
    });

    test('partial, wrong, correct and guarded target selection', () => {
      const game = make(); battle(game, ['ieee'], 2);
      game.run.battle.enemies.forEach(enemy => { enemy.hp = 20; enemy.maxHp = 20; });
      const q = question(game);
      const partial = wrong(q); partial.sign = q.expected.sign;
      const grade = game.submit(q, partial, 1);
      equal(grade.credit, 0.2, 'sign earns one fifth');
      equal(grade.damage, 2, 'partial damage scales with credit');
      game.continueAnswer();
      equal(game.run.partial, 1, 'partial tracked separately');
      equal(game.run.battle.enemies[0].hp, 20, 'other target untouched');
      equal(game.run.battle.enemies[1].hp, 18, 'selected target damaged');
      equal(game.submit(question(game), {}, 99), null, 'invalid target rejected');
      const miss = resolve(game, wrong);
      equal(miss.grade.damage, 0, 'wrong answer misses by default');
      equal(game.run.wrong, 1, 'wrong tracked');
    });

    test('every prescribed encounter kind survives excessive damage', () => {
      const game = make(); const room = battle(game, ['digits', 'encode', 'missing', 'addition', 'unsignedRange']);
      game.run.damage = 10000;
      const seen = [];
      while (game.run.battle) {
        clearCorruption(game);
        seen.push(game.questionKind());
        resolve(game, wrong);
        if (seen.length > 10) throw new Error('mandatory sequence did not progress');
        // A wrong answer still presents the ordinary concept, but cannot deal damage without this perk.
        if (!game.run.perks.includes('glancing')) game.run.perks.push('glancing');
      }
      equal(seen.join(','), room.kinds.join(','), 'all mandatory kinds answered before clear');
      assert(game.run.cleared.includes(room.id), 'encounter cleared');
    });

    test('boss core concepts require correct answers', () => {
      const game = make();
      game.run.rooms.filter(room => ['combat', 'puzzle'].includes(room.type)).forEach(room => game.run.cleared.push(room.id));
      const room = game.run.rooms.find(item => item.type === 'boss');
      room.kinds = ['encode', 'unsignedRange'];
      game.beginBattle(room); game.run.damage = 10000; game.run.perks.push('glancing');
      resolve(game, wrong);
      equal(game.questionKind(), 'encode', 'incorrect boss answer repeats concept');
      equal(game.run.battle.enemies[0].hp, 1, 'learning ward prevents death');
      resolve(game);
      equal(game.questionKind(), 'unsignedRange', 'correct advances boss concept');
      resolve(game);
      equal(game.run.status, 'perk', 'boss unlocks boon only after correct concepts');
      equal(game.run.offeredPerks.length, 3, 'three offers');
      equal(new Set(game.run.offeredPerks).size, 3, 'distinct offers');
      equal(game.choosePerk('not-offered'), false, 'unoffered perk rejected');
    });

    test('dragon final blow requires a correct full IEEE answer even after prior mastery', () => {
      const game = make();
      game.run.region = 2; game.makeRegion(); game.run.regionsCompleted = 2;
      game.run.rooms.filter(room => ['combat', 'puzzle'].includes(room.type)).forEach(room => game.run.cleared.push(room.id));
      game.beginBattle(game.run.rooms.find(room => room.type === 'boss'));
      game.run.battle.phase = 2; game.run.battle.phaseAnswered = DRAGON_KINDS[2].slice();
      game.run.battle.enemies[0].hp = 1; game.run.perks.push('glancing');
      resolve(game, wrong);
      equal(game.run.status, 'battle', 'wrong final blow cannot win despite prior concept mastery');
      equal(game.run.battle.enemies[0].hp, 1, 'final IEEE ward holds');
      for (let i = 0; i < 3 && game.run.battle; i += 1) {
        clearCorruption(game);
        resolve(game);
      }
      equal(game.run.status, 'victory', 'correct final IEEE wins');
    });

    test('boss prerequisites and puzzle progress cannot be bypassed', () => {
      const game = make();
      equal(game.beginBattle(game.run.rooms.find(room => room.type === 'boss')), false, 'boss locked before mandatory rooms');
      const room = game.run.rooms.find(item => item.type === 'puzzle');
      room.kinds = ['fraction', 'normalize'];
      equal(game.finishPuzzle(room.id), false, 'cannot complete an unanswered puzzle');
      let q = root.Education.generate('fraction', rng);
      let grade = game.submitPuzzle(room.id, q, correct(q));
      equal(grade.complete, false, 'first question not whole puzzle');
      equal(game.submitPuzzle(room.id, q, correct(q)), null, 'duplicate prior kind rejected');
      const restored = new Game(game.storage, rng);
      equal(restored.run.puzzleProgress[room.id].length, 1, 'puzzle position persisted');
      q = root.Education.generate('normalize', rng);
      restored.run.streak = 5;
      grade = restored.submitPuzzle(room.id, q, wrong(q));
      assert(!grade.complete && !restored.run.cleared.includes(room.id), 'incorrect repair leaves the gate closed');
      equal(restored.run.streak, 5, 'environmental repairs never alter offensive streak');
      equal(restored.run.puzzleProgress[room.id].length, 1, 'incorrect repair keeps current learning step');
      grade = restored.submitPuzzle(room.id, q, correct(q));
      assert(grade.complete && restored.run.cleared.includes(room.id), 'correct repair opens the gate');
      const shards = restored.meta.shards;
      equal(restored.finishPuzzle(room.id), false, 'puzzle reward one time');
      equal(restored.meta.shards, shards, 'puzzle repeat no rewards');
    });

    test('parity exploration retries safely and rewards once', () => {
      const game = make();
      const room = game.run.rooms.find(item => item.type === 'event');
      room.kinds = ['parity'];
      const q = root.Education.generate('parity', rng);
      const hp = game.run.hp;
      equal(game.submitPuzzle(room.id, q, wrong(q)).complete, false, 'wrong parity remains retryable');
      equal(game.run.hp, hp, 'no event damage');
      assert(game.submitPuzzle(room.id, q, correct(q)).complete, 'correct parity repairs event');
      const shards = game.meta.shards;
      equal(game.submitPuzzle(room.id, q, correct(q)), null, 'repeat event blocked');
      equal(game.meta.shards, shards, 'no duplicate event reward');
    });

    test('defense requires a fully correct answer and protects exactly one enemy turn', () => {
      for (const [outcome, rank, expectedLoss] of [['correct', 0, 8], ['correct', 3, 3], ['wrong', 3, 16], ['partial', 3, 16]]) {
        const game = make('gentle'); battle(game, ['ieee'], 2);
        const r = game.run, b = r.battle;
        r.hp = r.maxHp = 50; game.meta.upgrades.shield = rank; b.corruptionUsed = true;
        r.perks.push('glancing', 'edge', 'chain', 'cache'); r.cacheUses = 1; r.streak = 5; r.correctAttacks = 2;
        b.enemies.forEach((e, i) => { e.intent = { type: 'attack', label: 'Attack', damage: i ? 6 : 10 }; });
        const enemiesBefore = b.enemies.map(e => e.hp).join(',');
        const offensiveState = () => JSON.stringify([r.streak, r.score, game.meta.shards, r.correctAttacks, r.charges, r.cacheUses]);
        const before = offensiveState();
        equal(game.act('defend').length, 0, 'ungraded defense cannot consume or protect a turn');
        const q = question(game); game.hint(q);
        const answers = outcome === 'correct' ? correct(q) : wrong(q);
        if (outcome === 'partial') { answers.sign = q.expected.sign; answers.exponent = q.expected.exponent; }
        const grade = game.submit(q, answers, 99, 'defend');
        assert(grade && grade.defend, 'defense does not require an enemy target');
        equal(grade.damage, 0, 'defense never inherits sword or Glancing Blow damage');
        if (outcome === 'partial') equal(grade.credit, 0.6, 'meaningful partial credit still shown for learning');
        equal(r.hp, 50, 'grading leaves HP unchanged'); equal(b.turn, 0, 'feedback waits');
        equal(game.submit(q, answers, 0, 'defend'), null, 'duplicate submission blocked');
        const events = game.continueAnswer();
        equal(events[0].type, outcome === 'correct' ? 'shield' : 'miss', 'guard outcome precedes enemy attacks');
        equal(events.filter(e => e.type === 'hit').map(e => e.source).join(','), '0,1', 'enemies resolve in announced order');
        equal(r.hp, 50 - expectedLoss, 'only fully correct defense reduces both hits, including after a hint');
        equal(b.enemies.map(e => e.hp).join(','), enemiesBefore, 'no attack or chain damage');
        equal(offensiveState(), before, 'defense does not alter offensive combos, rewards, charges, or cache');
        equal(r[outcome === 'correct' ? 'correct' : outcome === 'partial' ? 'partial' : 'wrong'], 1, 'accuracy total includes defense');
        equal(game.continueAnswer().length, 0, 'double Continue cannot resolve again');
        b.enemies.forEach((e, i) => { e.intent = { type: 'attack', label: 'Attack', damage: i ? 6 : 10 }; });
        resolve(game, wrong);
        equal(r.hp, 50 - expectedLoss - 16, 'defense expires before the next enemy turn');
      }
    });

    test('defense feedback survives loading and Second Chance without duplicate turns', () => {
      const game = make('gentle'); battle(game, ['encode', 'decode']);
      game.run.perks.push('secondChance');
      game.run.battle.enemies[0].intent = { type: 'attack', label: 'Attack', damage: 10 };
      const q = question(game);
      game.submit(q, wrong(q), 0, 'defend');
      assert(validateEnvelope(envelope(game)), 'defense feedback is saveable');
      for (const change of [{defend:'yes'}, {ability:true}, {damage:10}]) {
        const damaged = JSON.parse(JSON.stringify(envelope(game)));
        Object.assign(damaged.run.battle.feedback, change);
        assert(!validateEnvelope(damaged), 'inconsistent defensive feedback rejected');
      }
      const resumed = new Game(game.storage, rng);
      assert(resumed.run.battle.feedback.defend, 'saved action remains defense, not attack');
      assert(resumed.retryAnswer(), 'Second Chance can retry failed defense');
      equal(JSON.stringify(resumed.nextQuestion()), JSON.stringify(q), 'retry retains original problem');
      equal(resumed.run.hp, 25, 'retry does not trigger enemies'); equal(resumed.run.wrong, 0, 'discarded attempt not counted');
      resumed.submit(q, correct(q), 0, 'defend');
      const confirmed = new Game(resumed.storage, rng);
      confirmed.continueAnswer();
      equal(confirmed.run.hp, 20, 'reloaded successful defense halves the ten-point hit');
      equal(confirmed.run.battle.turn, 1, 'one turn resolves');
      equal(confirmed.run.battle.answered[0], 'encode', 'solved defense advances learning progression');
      equal(confirmed.nextQuestion().kind, 'decode', 'next turn moves to the next required concept');
      equal(confirmed.continueAnswer().length, 0, 'saved resolution cannot replay');
    });

    test('defend, healing and all enemy intentions resolve synchronously', () => {
      const game = make('gentle'); battle(game, ['encode']);
      game.run.maxHp = 50; game.run.hp = 30;
      game.run.battle.enemies[0].intent = { type: 'attack', label: 'Attack', damage: 3 };
      const events = game.act('potion');
      equal(game.run.potions, 1, 'potion consumed');
      equal(game.run.hp, 47, 'heal then enemy attack');
      equal(events[0].type, 'heal', 'healing animates first');
      game.run.battle.enemies[0].intent = { type: 'attack', label: 'Attack', damage: 10 };
      game.meta.upgrades.shield = 3;
      defend(game);
      equal(game.run.hp, 45, 'rank3 shield reduces damage by exactly eighty percent');
      const b = game.run.battle;
      b.corruptionUsed = true;
      for (const type of ['charge', 'heavy', 'defend', 'repair', 'status']) {
        b.enemies[0].hp = 10;
        b.enemies[0].intent = { type, label: type, damage: type === 'heavy' ? 7 : 0 };
        const result = defend(game);
        assert(result.length >= 2, `${type} produces events`);
        if (type === 'charge') equal(b.enemies[0].charged, 2, 'charge stores energy');
        if (type === 'defend') equal(b.enemies[0].guard, 3, 'defend sets guard');
        if (type === 'repair') equal(b.enemies[0].hp, 15, 'repair heals enemy');
        if (type === 'status') equal(b.enemies[0].guard, 2, 'status penalty visible as absorption');
      }
    });

    test('corruption appears once at a turn boundary and repair is atomic', () => {
      const game = make(); battle(game);
      game.rng = () => 0;
      defend(game); defend(game); defend(game);
      assert(game.run.battle.corruptionPending, 'an eligible random event appears between turns');
      equal(game.submit(question(game), correct(question(game))), null, 'attack blocked until corruption decision');
      const q = root.Education.generate('parity', rng);
      const events = game.repairCorruption(q, correct(q));
      assert(events.some(item => item.type === 'shield'), 'repair yields shield');
      equal(game.repairCorruption(q, correct(q)).length, 0, 'repair cannot repeat');
      for (let i = 0; i < 7; i += 1) defend(game);
      equal(game.run.battle.corruptionPending, false, 'corruption does not reappear');
      assert(validateEnvelope(envelope(game)), 'post-corruption boundary saves');
    });

    test('wrong repair and ignore have distinct forgiving effects', () => {
      const game = make(); battle(game);
      game.run.battle.corruptionPending = true; game.run.battle.corruptionUsed = true;
      const q = root.Education.generate('parity', rng);
      const events = game.repairCorruption(q, wrong(q));
      equal(game.meta.shards, 0, 'wrong repair no reward');
      assert(events.some(item => item.type === 'restore'), 'wrong repairs backup');
      equal(game.run.battle.armor, 0, 'wrong repair grants no shield');
      const other = make(); battle(other);
      other.run.battle.corruptionPending = true; other.run.battle.corruptionUsed = true;
      const hp = other.run.hp;
      const turn = other.run.battle.turn;
      other.ignoreCorruption();
      equal(other.run.hp, hp, 'ignoring does not immediately advance combat');
      equal(other.run.battle.turn, turn, 'keep fighting preserves player action');
      equal(other.run.battle.enemies[0].guard, 3, 'ignored corruption grants temporary enemy armor');
      const answer = question(other);
      other.submit(answer, correct(answer));
      const hit = other.continueAnswer().find(event => event.type === 'attack');
      equal(hit.amount, 7, 'temporary enemy armor absorbs three damage');
      equal(other.run.battle.enemies[0].guard, 0, 'corruption armor expires on enemy turn');
      equal(other.ignoreCorruption().length, 0, 'ignore idempotent');
    });

    test('practice cannot die and other modes bank progress on defeat', () => {
      for (const mode of ['practice', 'gentle', 'classic']) {
        const game = make(mode); battle(game);
        game.reward('before-defeat', 7); game.learn('unsigned'); game.run.hp = 1;
        game.run.battle.enemies[0].intent = { type: 'attack', label: 'Attack', damage: 100 };
        defend(game);
        equal(game.run.status, mode === 'practice' ? 'battle' : 'defeat', `${mode} outcome`);
        equal(game.run.hp, mode === 'practice' ? 1 : 0, `${mode} HP floor`);
        equal(game.meta.shards, 7, 'shards remain banked');
        assert(game.meta.journal.includes('unsigned'), 'journal remains');
        assert(validateEnvelope(envelope(game)), 'terminal boundary validates');
      }
    });

    test('permanent purchases enforce funds, debit once, persist ranks and improve starting equipment', () => {
      let game = new Game(new MemoryStorage(), rng);
      game.startRun('gentle');
      const baseline = { ...game.run };
      game.abandon();
      for (const upgrade of UPGRADES) {
        for (const [rank, cost] of upgrade.costs.entries()) {
          game.meta.shards = cost - 1; game.save();
          equal(game.buyUpgrade(upgrade.id).ok, false, 'one shard short cannot purchase');
          equal(game.meta.shards, cost - 1, 'rejected purchase leaves bank intact');
          equal(game.meta.upgrades[upgrade.id], rank, 'rejected purchase leaves rank intact');
          game = new Game(game.storage, rng);
          equal(game.meta.shards, cost - 1, 'insufficient bank survives reload');
          equal(game.meta.upgrades[upgrade.id], rank, 'rejected rank survives reload');
          game.meta.shards = cost;
          assert(game.buyUpgrade(upgrade.id).ok, 'exact funds purchase the next rank');
          equal(game.meta.shards, 0, 'purchase debits exactly the current price');
          equal(game.meta.upgrades[upgrade.id], rank + 1, 'purchase adds exactly one rank');
          game = new Game(game.storage, rng);
          equal(game.meta.shards, 0, 'purchase debit persists');
          equal(game.meta.upgrades[upgrade.id], rank + 1, 'purchased rank persists');
        }
        game.meta.shards = upgrade.costs[upgrade.costs.length - 1];
        const before = JSON.stringify(game.meta);
        equal(game.buyUpgrade(upgrade.id).ok, false, 'rank cap enforced even with funds');
        equal(JSON.stringify(game.meta), before, 'capped purchase changes neither rank nor bank');
      }
      equal(game.buyUpgrade('unknown').ok, false, 'unknown upgrade rejected');
      game.startRun('gentle');
      for (const field of ['maxHp', 'damage', 'hints', 'potions', 'charges']) {
        assert(game.run[field] > baseline[field], `${field} improves with permanent equipment`);
      }
      assert(game.guidance(root.Education.generate('encode', rng)).includes('converting it back'), 'familiar highest guidance');
      const active = make('gentle');
      active.meta.shards = UPGRADES.find(upgrade => upgrade.id === 'sword').costs[0];
      const before = JSON.stringify(active.meta);
      equal(active.buyUpgrade('sword').ok, false, 'midrun buying prohibited despite affordable uncapped equipment');
      equal(JSON.stringify(active.meta), before, 'midrun rejection preserves permanent state');
      game.abandon();
      equal(game.run, null, 'abandon removes temporary state');
      game = new Game(game.storage, rng);
      for (const upgrade of UPGRADES) equal(game.meta.upgrades[upgrade.id], upgrade.costs.length, 'retirement and reload retain every purchased rank');
    });

    test('heart, restore, repair and regional refills apply once', () => {
      const heart = make(); const beforeHeart = heart.run.maxHp; heart.run.hp = 12; takePerk(heart, 'heart');
      equal(heart.run.maxHp - beforeHeart, 10, 'heart adds max HP'); equal(heart.run.hp, 22, 'heart heal');
      equal(heart.choosePerk('heart'), false, 'choice cannot apply twice');
      equal(heart.run.region, 1, 'choice advances region');
      equal(heart.run.hints, 3, 'regional hints refill'); equal(heart.run.charges, 2, 'regional charges refill');
      const restore = make(); restore.run.hp = 3; takePerk(restore, 'restore'); equal(restore.run.hp, restore.run.maxHp, 'restore full heal');
      const repair = make(); takePerk(repair, 'repair'); equal(repair.run.potions, 4, 'repair two potions');
    });

    test('Compiler’s Edge stacks with upgrades and charged attacks', () => {
      const game = make(); game.meta.upgrades.sword = 2; game.startRun(); takePerk(game, 'edge'); battle(game);
      const grade = game.submit(question(game), correct(question(game)), 0, 'ability');
      equal(grade.damage, Math.round(16 * 1.2 * 1.5), 'multiplicative edge and ability');
      game.run.charges = 0;
      game.run.battle.state = 'selection'; game.run.battle.feedback = null;
      equal(game.submit(question(game), correct(question(game)), 0, 'ability'), null, 'empty ability cannot fire');
    });

    test('Glancing Blow gives only wrong answers baseline damage', () => {
      const game = make(); takePerk(game, 'glancing'); battle(game);
      equal(resolve(game, wrong).grade.damage, 2, 'wrong glancing damage');
    });

    test('Second Chance retries same question once without a turn or charge', () => {
      const game = make(); takePerk(game, 'secondChance'); battle(game, ['encode', 'decode']);
      const q = question(game);
      game.submit(q, wrong(q), 0, 'ability');
      assert(game.run.battle.feedback.canRetry, 'retry advertised');
      assert(game.retryAnswer(), 'retry accepted');
      equal(game.run.charges, 2, 'retry did not consume ability'); equal(game.run.battle.turn, 0, 'retry did not advance enemy');
      equal(game.run.wrong, 0, 'retry not counted as committed miss');
      equal(game.nextQuestion(), game.run.battle.retryQuestion, 'retry returns the exact retained question');
      equal(game.run.questionHistory.length, 1, 'retry does not add another generated question');
      equal(game.act('defend').length, 0, 'cannot abandon retry into another action');
      const different = Object.assign({}, q, { prompt: q.prompt + ' changed' });
      equal(game.submit(different, correct(different)), null, 'retry cannot reroll question');
      game.submit(q, correct(q), 0, 'ability'); game.continueAnswer();
      equal(game.run.charges, 1, 'successful retry charge once');
      const next = question(game); game.submit(next, wrong(next));
      equal(game.run.battle.feedback.canRetry, false, 'retry consumed for battle');
      equal(game.retryAnswer(), false, 'second retry blocked');
    });

    test('Oracle hints last one region, repeat hints never spend twice', () => {
      const game = make(); battle(game);
      const q = question(game);
      assert(game.hint(q).ok && game.hint(q).ok, 'hint reusable');
      equal(game.run.hints, 2, 'identical question charged once');
      const restored = new Game(game.storage, rng);
      assert(restored.hint(q).ok, 'hint survives reload'); equal(restored.run.hints, 2, 'reloaded hint free');
      const oracle = make(); takePerk(oracle, 'oracle'); battle(oracle);
      oracle.run.hints = 0;
      assert(oracle.hint(question(oracle)).ok, 'oracle unlimited in next region');
      takePerk(oracle, 'repair'); battle(oracle); oracle.run.hints = 0;
      equal(oracle.hint(question(oracle)).ok, false, 'oracle expires after its region');
    });

    test('Parity Shield blocks exactly two damaging hits', () => {
      const game = make(); takePerk(game, 'parity'); battle(game);
      const hp = game.run.hp;
      for (let i = 0; i < 3; i += 1) {
        game.run.battle.enemies[0].intent = { type: 'attack', label: 'Attack', damage: 10 };
        defend(game);
      }
      equal(game.run.hp, hp - 5, 'only third hit damages'); equal(game.run.shieldHits, 0, 'two blocks consumed');
    });

    test('Memory Cache preserves one imperfect streak and combos stay untimed', () => {
      const game = make(); takePerk(game, 'cache'); battle(game, ['encode', 'decode', 'missing']);
      game.run.streak = 5;
      resolve(game, wrong); equal(game.run.streak, 5, 'first imperfect preserves streak');
      resolve(game, wrong); equal(game.run.streak, 0, 'next imperfect resets');
      game.run.streak = 4;
      resolve(game); equal(game.run.streak, 5, 'correct continues streak'); equal(game.run.score, 200, 'five-streak score multiplier');
      clearCorruption(game); game.run.streak = 7;
      resolve(game); equal(game.run.streak, 8, 'eighth full answer'); equal(game.run.score, 500, 'eight-streak triples score, not damage');
    });

    test('Chain Lightning and Debug Familiar have functional effects', () => {
      const game = make(); takePerk(game, 'chain'); battle(game, ['encode', 'decode', 'missing'], 2);
      game.run.correctAttacks = 2;
      const result = resolve(game);
      assert(result.events.some(item => item.type === 'chain' && item.target === 1 && item.amount === 5), 'chain hits another enemy');
      const solo = make(); takePerk(solo, 'chain'); battle(solo, ['encode', 'decode']); solo.run.correctAttacks = 2;
      assert(resolve(solo).events.some(item => item.type === 'chain' && item.target === 0), 'chain works on sole enemy');
      const debug = make(); takePerk(debug, 'debug');
      assert(debug.guidance(root.Education.generate('twos', rng)).length > 0, 'debug provides a solving step');
      equal(debug.run.hints, 3, 'guidance costs no hints');
    });

    test('treasure, checkpoints and arbitrary rewards are idempotent', () => {
      const game = make();
      const chest = game.run.rooms.find(room => room.type === 'treasure');
      assert(game.openChest(chest.id), 'chest opens'); const shards = game.meta.shards;
      equal(game.openChest(chest.id), false, 'chest cannot reopen'); equal(game.meta.shards, shards, 'chest rewards once');
      const safe = game.run.rooms.find(room => room.type === 'safe'); game.run.hp = 10;
      assert(game.checkpoint(safe.id).ok, 'checkpoint heals'); equal(game.run.hp, game.run.maxHp, 'checkpoint full heal');
      game.run.hp = 20; equal(game.checkpoint(safe.id), false, 'checkpoint once'); equal(game.run.hp, 20, 'no repeated heal');
      assert(game.reward('unique-test', 4), 'first reward'); equal(game.reward('unique-test', 4), false, 'duplicate reward');
      equal(game.reward('negative', -1), false, 'negative reward rejected');
      const missingHp = game.run.maxHp - game.run.hp;
      equal(game.heal(-10), 0, 'negative healing rejected'); equal(game.heal(999), missingHp, 'healing capped');
    });

    test('feedback save resumes exactly once with its question and charges', () => {
      const game = make(); battle(game, ['ieee', 'sign']);
      const q = question(game); game.submit(q, correct(q), 0, 'ability');
      assert(validateEnvelope(envelope(game)), 'feedback save validates');
      const resumed = new Game(game.storage, rng);
      equal(resumed.run.battle.state, 'feedback', 'feedback resumes'); equal(resumed.run.battle.question.prompt, q.prompt, 'same question resumes');
      resumed.continueAnswer();
      const committed = new Game(game.storage, rng);
      equal(committed.run.correct, 1, 'one committed answer'); equal(committed.run.charges, 1, 'one charge consumed'); equal(committed.meta.shards, resumed.meta.shards, 'earned reward survives reload');
      equal(committed.continueAnswer().length, 0, 'reload cannot replay feedback');
      equal(committed.meta.shards, resumed.meta.shards, 'repeated Continue cannot duplicate saved earnings');
      assert(validateEnvelope(envelope(committed)), 'resolved save validates');
    });

    test('recoverable atomic saves reject invalid structures and keep metadata paired', () => {
      const game = make(); game.reward('first', 5); game.save(); game.reward('second', 7); game.save();
      const backup = JSON.parse(game.storage.getItem(BACKUP_KEY));
      game.storage.setItem(SAVE_KEY, '{broken');
      const restored = new Game(game.storage, rng);
      equal(restored.meta.shards, backup.meta.shards, 'backup shards restored'); equal(restored.run.earned, backup.run.earned, 'matching backup run restored');
      assert(restored.notice.includes('recovered'), 'recovery explained');
      const bad = JSON.parse(JSON.stringify(envelope(game))); bad.run.hp = -5;
      equal(validateEnvelope(bad), false, 'negative HP rejected');
      bad.run.hp = bad.run.maxHp; bad.meta.upgrades.sword = 50;
      equal(validateEnvelope(bad), false, 'invalid upgrade rank rejected');
      const storage = new MemoryStorage(); storage.setItem(SAVE_KEY, JSON.stringify(bad));
      const fresh = new Game(storage, rng);
      equal(fresh.run, null, 'unrecoverable invalid run not loaded'); equal(fresh.meta.shards, 0, 'invalid shards not trusted');
      assert(fresh.notice.includes('invalid'), 'fresh recovery notice');
      equal(storage.getItem(SAVE_KEY), JSON.stringify(bad), 'invalid source retained until explicit mutation');
    });

    test('unavailable and full storage keep session playable', () => {
      const denied = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
      const game = new Game(denied, rng); game.startRun();
      assert(game.run && game.notice, 'denied storage warns but plays');
      const storage = new MemoryStorage(); const full = new Game(storage, rng); full.startRun();
      storage.setItem = () => { throw new Error('quota'); };
      full.reward('session-only', 5); equal(full.save(), false, 'quota failure reported'); equal(full.meta.shards, 5, 'session progress retained');
      assert(full.notice.includes('Saving failed'), 'quota notice');
    });

    test('complete campaign covers all regions and three gated dragon phases', () => {
      const game = make(); game.run.damage = 100000;
      const seen = new Set(); const phases = new Set();
      for (let region = 0; region < 3; region += 1) {
        equal(game.run.region, region, 'region order');
        const rooms = game.run.rooms.slice();
        const ordered = [...rooms.filter(room => room.type === 'combat' || room.type === 'puzzle'), ...rooms.filter(room => room.type === 'boss')];
        for (const room of ordered) {
          if (room.type === 'puzzle') {
            for (const kind of room.kinds) {
              seen.add(kind);
              const q = root.Education.generate(kind, rng);
              assert(game.submitPuzzle(room.id, q, correct(q)), 'campaign puzzle answer');
            }
            continue;
          }
          assert(game.beginBattle(room), 'campaign encounter starts');
          let safety = 0;
          while (game.run.battle) {
            if (++safety > 60) throw new Error('encounter failed to finish');
            clearCorruption(game);
            const kind = game.questionKind(); seen.add(kind);
            if (region === 2 && room.type === 'boss') phases.add(game.run.battle.phase);
            const target = game.run.battle.enemies.findIndex(enemy => enemy.hp > 0);
            if (region === 2 && room.type === 'boss' && game.run.battle.phase === 2 && kind === 'ieee') {
              if (!game.run.perks.includes('glancing')) game.run.perks.push('glancing');
              resolve(game, wrong, target);
              assert(game.run.battle && game.run.status === 'battle', 'wrong final IEEE cannot win');
              clearCorruption(game);
            }
            resolve(game, null, target);
            assert(validateEnvelope(envelope(game)), 'every stable campaign boundary validates');
          }
        }
        if (region < 2) {
          equal(game.run.status, 'perk', 'regional boss boon');
          const chosen = game.run.offeredPerks[0]; assert(game.choosePerk(chosen), 'advance with exactly one perk');
          equal(game.choosePerk(chosen), false, 'cannot double-advance');
        }
      }
      equal(game.run.status, 'victory', 'final victory'); equal(game.run.regionsCompleted, 3, 'all regions complete');
      equal(phases.size, 3, 'three dragon phases');
      for (const kind of ['digits', 'encodeSmall', 'decodeSmall', 'encode', 'decode', 'missing', 'addition', 'unsignedRange', 'twos', 'signedDecode', 'signedPositive', 'signedRange', 'fraction', 'normalize', 'exponent', 'fractionField', 'sign', 'ieee']) assert(seen.has(kind), `mandated concept ${kind}`);
      for (const kind of DRAGON_KINDS.flat()) assert(seen.has(kind), `dragon concept ${kind}`);
      assert(game.run.perks.length >= 2 && game.run.perks.length <= 3, 'two chosen perks and optional explicit glancing test fixture');
      const shards = game.meta.shards;
      equal(game.reward('victory', 25), false, 'victory reward once'); equal(game.meta.shards, shards, 'victory cannot duplicate shards');
      equal(game.continueAnswer().length, 0, 'terminal actions inert');
      const restored = new Game(game.storage, rng);
      equal(restored.run.status, 'victory', 'victory persisted');
    });

    test('healthy and wounded archetypes keep offense dominant with occasional gated support', () => {
      const rosters = [
        ['Bit Slime', 'Byte Beetle', 'Carry Bug', 'Test Sentinel'],
        ['Sign Wisp', 'Mirror Bat', 'Complement Golem'],
        ['Clockwork Warden', 'Exponent Sentinel', 'Parity Guardian']
      ];
      for (const mode of ['gentle', 'practice', 'classic']) {
        for (let region = 0; region < rosters.length; region += 1) {
          for (const boss of [false, true]) {
            const game = make(mode);
            game.run.region = region; game.makeRegion();
            if (boss) game.run.rooms.filter(room => ['combat', 'puzzle'].includes(room.type)).forEach(room => game.run.cleared.push(room.id));
            const room = game.run.rooms.find(item => item.type === (boss ? 'boss' : 'combat'));
            if (!boss) room.enemies = rosters[region].slice();
            assert(game.beginBattle(room), 'archetype encounter begins');
            const b = game.run.battle;
            b.corruptionUsed = true;
            game.run.maxHp = game.run.hp = 10000;
            for (const wounded of [false, true]) {
              b.turn = 0;
              b.enemies.forEach(enemy => { enemy.charged = 0; });
              const counts = b.enemies.map(() => ({ offense: 0, support: 0 }));
              for (let turn = 0; turn < 32; turn += 1) {
                b.enemies.forEach(enemy => { enemy.hp = wounded ? Math.floor(enemy.maxHp * 0.4) : enemy.maxHp; });
                game.setIntents();
                const plans = b.enemies.map(enemy => ({ ...enemy.intent }));
                b.enemies.forEach((enemy, index) => {
                  const type = enemy.intent.type;
                  const support = type === 'repair' || type === 'defend';
                  if (support) {
                    assert(wounded, `${enemy.name} never heals or guards while healthy`);
                    equal((turn + 1) % 4, 0, 'support is limited to every fourth turn');
                    equal(type, Math.floor(turn / 4) % 2 === 0 ? 'repair' : 'defend', 'support alternates repair and guard opportunities');
                    counts[index].support += 1;
                  }
                  if (enemy.charged) assert(['attack', 'heavy'].includes(type), 'stored charge always becomes a strike');
                  if (['attack', 'heavy', 'status'].includes(type)) counts[index].offense += 1;
                });
                const events = defend(game, wrong);
                plans.forEach((plan, index) => {
                  if (!wounded) assert(!events.some(item => item.source === index && ['enemyHeal', 'shield'].includes(item.type)), 'healthy enemies never execute support');
                  if (['attack', 'heavy'].includes(plan.type)) assert(events.some(item => item.type === 'hit' && item.source === index && item.amount > 0), 'offensive strike reaches the player');
                  if (plan.type === 'status') assert(events.some(item => item.type === 'status' && item.source === index), 'offensive status resolves');
                  if (plan.type === 'repair') {
                    const heal = events.find(item => item.type === 'enemyHeal' && item.source === index);
                    assert(heal && heal.amount > 0 && heal.amount <= 5, 'repair has bounded recovery');
                    assert(b.enemies[index].hp <= b.enemies[index].maxHp, 'repair cannot exceed maximum health');
                  }
                });
              }
              counts.forEach(count => {
                assert(count.offense > 16, 'strikes and status occupy a majority of turns');
                assert(count.support <= 8, 'support never occupies more than a quarter of turns');
              });
            }
            for (const turn of [3, 7]) {
              for (const charged of [0, 2]) {
                b.turn = turn;
                b.enemies.forEach(enemy => { enemy.hp = Math.floor(enemy.maxHp * 0.4) + 1; enemy.charged = charged; });
                game.setIntents();
                assert(b.enemies.every(enemy => !['repair', 'defend'].includes(enemy.intent.type)), 'just above forty percent cannot select support');
                b.enemies.forEach(enemy => { enemy.maxHp = 100; enemy.hp = 40; });
                game.setIntents();
                const expected = turn === 3 ? 'repair' : 'defend';
                b.enemies.forEach(enemy => {
                  if (charged) assert(['attack', 'heavy'].includes(enemy.intent.type), 'charge overrides both support opportunities');
                  else equal(enemy.intent.type, expected, 'at forty percent both support kinds are available');
                });
                const events = defend(game, wrong);
                b.enemies.forEach((enemy, index) => {
                  if (charged) {
                    assert(events.some(item => item.type === 'hit' && item.source === index && item.amount > 0), 'charged enemy strikes instead of supporting');
                    equal(enemy.charged, 0, 'strike consumes stored charge');
                  } else {
                    assert(events.some(item => item.source === index && item.type === (expected === 'repair' ? 'enemyHeal' : 'shield')), 'selected support actually resolves');
                  }
                });
              }
            }
          }
        }
      }
    });

    test('saved plans remain frozen through feedback and resume current selection rules afterward', () => {
      for (const type of ['repair', 'defend', 'attack']) {
        const game = make(); battle(game);
        const b = game.run.battle, enemy = b.enemies[0];
        b.corruptionUsed = true;
        enemy.hp = enemy.maxHp - 1;
        enemy.intent = { type, label: 'Previously saved plan', damage: type === 'attack' ? 4 : 0 };
        game.save();
        const loaded = new Game(game.storage, () => { throw new Error('reload must not reroll plans'); });
        equal(JSON.stringify(loaded.run.battle.enemies[0].intent), JSON.stringify(enemy.intent), 'selection reload retains the pending legacy plan');
        const q = question(game);
        game.submit(q, wrong(q), 0, 'defend');
        const frozen = JSON.stringify(game.run.battle);
        const restored = new Game(game.storage, () => { throw new Error('feedback reload must not reroll plans'); });
        equal(JSON.stringify(restored.run.battle), frozen, 'question, grade, health and plan remain frozen in feedback');
        const events = restored.continueAnswer();
        const outcome = events.find(item => item.source === 0 && item.type === (type === 'repair' ? 'enemyHeal' : type === 'defend' ? 'shield' : 'hit'));
        assert(outcome, 'Continue executes the saved plan even when current health rules would not select it');
        if (type === 'repair') {
          equal(outcome.amount, 1, 'legacy repair is capped by missing health');
          equal(restored.run.battle.enemies[0].hp, enemy.maxHp, 'legacy repair does not overheal');
        }
        if (type === 'attack') equal(outcome.amount, enemy.intent.damage, 'saved attack damage is authoritative');
        assert(!['repair', 'defend'].includes(restored.run.battle.enemies[0].intent.type), 'next healthy turn uses aggressive selection rules');
        equal(restored.continueAnswer().length, 0, 'reloaded feedback commits only once');
      }
    });

    test('all three dragon phases require their concepts before victory in either mode', () => {
      for (const mode of ['gentle', 'classic']) {
        const game = make(mode);
        game.run.region = 2; game.makeRegion();
        game.run.rooms.filter(room => ['combat', 'puzzle'].includes(room.type)).forEach(room => game.run.cleared.push(room.id));
        assert(game.beginBattle(game.run.rooms.find(item => item.type === 'boss')), 'dragon encounter begins');
        const b = game.run.battle;
        game.run.damage = 10000; game.run.maxHp = 1000; game.run.hp = 1000; b.corruptionUsed = true;
        for (let phase = 0; phase < DRAGON_KINDS.length; phase += 1) {
          equal(b.phase, phase, 'dragon phase order');
          for (const kind of DRAGON_KINDS[phase]) {
            equal(game.questionKind(), kind, 'required dragon question precedes phase transition');
            resolve(game);
          }
        }
        equal(game.run.status, 'victory', 'three gated phases end in victory');
      }
    });

    test('first sword and armor purchases visibly improve combat without bypassing lessons', () => {
      const encounter = upgrade => {
        const game = new Game(new MemoryStorage(), rng);
        if (upgrade) {
          game.meta.shards = UPGRADES.find(item => item.id === upgrade).costs[0];
          assert(game.buyUpgrade(upgrade).ok, 'first-rank purchase available with exact funds');
        }
        game.startRun('gentle');
        const room = game.run.rooms.find(item => item.type === 'combat');
        room.enemies = ['Byte Beetle']; room.kinds = ['digits', 'encodeSmall'];
        game.beginBattle(room); game.run.battle.corruptionUsed = true;
        return game;
      };
      const baseline = encounter();
      equal(baseline.run.hp, baseline.run.maxHp, 'unupgraded run begins fully healed');
      const vitality = encounter('armor');
      equal(vitality.run.hp, vitality.run.maxHp, 'health purchase starts the next run fully healed');
      assert(vitality.run.maxHp > baseline.run.maxHp, 'health purchase increases capacity, not only current HP');
      const sword = encounter('sword');
      const finish = game => {
        const seen = [];
        for (let i = 0; i < 10 && game.run.battle; i += 1) {
          seen.push(game.questionKind()); resolve(game);
        }
        equal(game.run.status, 'explore', 'controlled encounter completed');
        equal(seen.slice(0, 2).join(','), 'digits,encodeSmall', 'upgrades preserve mandatory sequence');
        return seen.length;
      };
      const baselineTurns = finish(baseline);
      assert(finish(sword) < baselineTurns, 'one sword rank defeats the same beetle in fewer answers');
      const survival = game => {
        let turns = 0;
        while (game.run.battle && turns < 20) {
          game.run.battle.enemies[0].intent = { type: 'attack', label: 'Controlled attack', damage: 10 };
          resolve(game, wrong); turns += 1;
        }
        equal(game.run.status, 'defeat', 'finite controlled survivability fixture');
        return turns;
      };
      assert(survival(encounter('armor')) > survival(encounter()), 'one armor rank survives more identical enemy attacks');
    });

    test('imperfect expeditions accumulate an affordable upgrade across retirement and reload', () => {
      let game = make();
      const price = UPGRADES.find(upgrade => upgrade.id === 'sword').costs[0];
      while (game.meta.shards < price) {
        if (!game.run) game.startRun('practice');
        const bankBefore = game.meta.shards;
        game.run.damage = 10000; game.run.perks.push('glancing');
        for (const room of game.run.rooms.filter(item => item.type === 'combat' && !item.optional)) {
          game.beginBattle(room);
          while (game.run.battle) {
            clearCorruption(game);
            resolve(game, wrong, game.run.battle.enemies.findIndex(enemy => enemy.hp > 0));
          }
          assert(!game.beginBattle(room), 'cleared encounter cannot be farmed');
        }
        for (const room of game.run.rooms.filter(item => item.type === 'puzzle')) {
          for (const kind of room.kinds) {
            const q = game.nextQuestion(kind);
            game.submitPuzzle(room.id, q, correct(q));
          }
        }
        game.openChest(game.run.rooms.find(room => room.type === 'treasure').id);
        equal(game.meta.shards, bankBefore + game.run.earned, 'all earnings add to the existing bank');
        assert(game.run.earned > 0, 'each expedition makes progress toward affordability');
        const banked = game.meta.shards;
        game.abandon();
        game = new Game(game.storage, rng);
        equal(game.meta.shards, banked, 'retiring and loading retain every earned shard');
        if (banked < price) {
          assert(!game.buyUpgrade('sword').ok, 'insufficient accumulated earnings cannot buy an upgrade');
          equal(game.meta.shards, banked, 'failed purchase does not debit the bank');
        }
      }
      const banked = game.meta.shards;
      assert(game.buyUpgrade('sword').ok, 'accumulated expeditions eventually fund the first upgrade');
      equal(game.meta.shards, banked - price, 'purchase charges the current price once');
      game.startRun('practice');
      equal(game.meta.upgrades.sword, 1, 'purchased rank survives the next run');
    });

    test('long encounters rotate learned problems instead of static introduction questions', () => {
      for (const [region, required, expected] of [
        [0, ['digits', 'encodeSmall'], ['encodeSmall', 'decodeSmall', 'placeValue', 'bitCount']],
        [0, ['encode', 'decode', 'missing', 'addition', 'unsignedRange'], ['encode', 'decode', 'missing', 'addition', 'unsignedCompare']],
        [1, ['twos', 'signedDecode', 'signedRange'], ['signedCompare', 'signedAdd']],
        [2, ['fraction', 'normalize', 'fractionField', 'sign', 'exponent', 'ieee'], ['fractionDecode', 'ieee']]
      ]) {
        const game = make(); game.run.region = region; game.makeRegion();
        battle(game, required); game.run.battle.corruptionUsed = true;
        const first = [];
        for (let i = 0; i < required.length; i += 1) first.push(resolve(game, wrong).q.kind);
        equal(first.join(','), required.join(','), 'initial required curriculum unchanged');
        const seen = new Set();
        for (let i = 0; i < 24; i += 1) {
          const q = resolve(game, wrong).q;
          assert(!['digits', 'unsignedRange', 'signedRange'].includes(q.kind), 'static introduction never recycled after requirements');
          seen.add(q.kind);
        }
        for (const kind of expected) assert(seen.has(kind), `${kind} joins the learned rotation`);
        if (region === 0 && required[0] === 'digits') equal([...seen].sort().join(','), expected.slice().sort().join(','), 'first room never jumps ahead to arithmetic or signed values');
      }
    });

    test('dragon mastered phases rotate relevant questions and IEEE returns every three answers', () => {
      const game = make(); game.run.region = 2; game.makeRegion();
      game.run.rooms.filter(room => ['combat', 'puzzle'].includes(room.type)).forEach(room => game.run.cleared.push(room.id));
      game.beginBattle(game.run.rooms.find(room => room.type === 'boss'));
      const b = game.run.battle; b.corruptionUsed = true;
      for (let phase = 0; phase < 3; phase += 1) {
        b.phase = phase; b.phaseAnswered = DRAGON_KINDS[phase].slice();
        const seen = [];
        for (let i = 0; i < 18; i += 1) seen.push(resolve(game, wrong).q.kind);
        assert(new Set(seen).size >= 5, 'mastered dragon phase has broad variety');
        assert(!seen.some(kind => ['digits', 'unsignedRange', 'signedRange'].includes(kind)), 'dragon stops repeating range trivia');
        if (phase === 2) {
          for (let i = 0; i <= seen.length - 3; i += 1) assert(seen.slice(i, i + 3).includes('ieee'), 'every three consecutive final-phase questions include full IEEE');
        }
      }
    });

    test('selection questions, hints and recent history survive reopening and reload', () => {
      const game = make(); battle(game, ['encode', 'encode']);
      const q = game.nextQuestion();
      equal(game.run.battle.state, 'selection', 'opening question does not force feedback');
      equal(game.nextQuestion(), q, 'same turn returns identical object');
      equal(game.run.questionHistory.length, 1, 'reopening does not add history');
      game.hint(q);
      const hinted = game.run.hints;
      assert(validateEnvelope(envelope(game)), 'generated selection save validates');
      const restored = new Game(game.storage, rng);
      const resumed = restored.nextQuestion();
      equal(JSON.stringify(resumed), JSON.stringify(q), 'same generated question restored');
      assert(restored.hint(resumed).free, 'restored hint is free');
      equal(restored.run.hints, hinted, 'restored hint does not recharge');
      const reroll = Object.assign({}, resumed, { prompt: resumed.prompt + ' changed' });
      equal(restored.submit(reroll, correct(reroll)), null, 'selection cannot submit a rerolled question');
      restored.submit(resumed, wrong(resumed)); restored.continueAnswer();
      equal(restored.run.battle.question, null, 'continue clears pending question');
      const next = restored.nextQuestion();
      equal(next.kind, q.kind, 'fixture repeats same kind on next turn');
      assert(next.prompt !== q.prompt, 'history avoids repeated problem despite constant RNG');
      equal(restored.run.questionHistory.length, 2, 'next question adds one history entry');
      const again = new Game(restored.storage, rng);
      equal(again.run.questionHistory.length, 2, 'recent history persisted');
      const parity = again.nextQuestion('parity');
      equal(parity.kind, 'parity', 'explicit environmental kind generated independently');
      equal(again.nextQuestion().prompt, next.prompt, 'parity does not overwrite pending battle question');
      for (let i = 0; i < 40; i += 1) again.nextQuestion('encode');
      equal(again.run.questionHistory.length, 32, 'persistent history bounded');
      assert(validateEnvelope(envelope(again)), 'bounded varied history validates');
    });

    test('training history is bounded and isolated when there is no run', () => {
      const game = new Game(new MemoryStorage(), rng);
      const first = game.nextQuestion('encode');
      const second = game.nextQuestion('encode');
      assert(first.prompt !== second.prompt, 'training avoids immediate repeated prompt');
      for (let i = 0; i < 40; i += 1) game.nextQuestion('decode');
      equal(game.trainingQuestionHistory.length, 32, 'in-memory history bounded');
      equal(game.run, null, 'training never creates a run');
      game.startRun();
      equal(game.run.questionHistory.length, 0, 'new run receives independent history');
    });

    test('legacy v1 selections, feedback and retries retain old stats and authoritative questions', () => {
      for (const state of ['selection', 'feedback', 'retry']) {
        const game = make(); battle(game, ['digits']);
        const b = game.run.battle;
        b.answered = ['digits']; b.questionIndex = 1;
        const legacy = root.Education.generate('digits', rng);
        b.question = legacy;
        game.run.perks.push('secondChance');
        if (state !== 'selection') game.submit(legacy, wrong(legacy));
        if (state === 'retry') game.retryAnswer();
        if (state === 'selection') b.question = null;
        delete game.run.questionHistory;
        if (b.feedback) delete b.feedback.defend;
        game.run.damage = 12; game.run.hp = 60; game.run.maxHp = 60;
        assert(validateEnvelope(envelope(game)), `old ${state} shape validates`);
        game.save();
        const restored = new Game(game.storage, rng);
        assert(restored.run, `old ${state} save loads`);
        equal(restored.run.damage, 12, 'active saved damage not retroactively changed');
        equal(restored.run.maxHp, 60, 'active saved HP not retroactively changed');
        if (state === 'feedback') {
          equal(restored.nextQuestion().kind, 'digits', 'old feedback question overrides new rotation');
          restored.continueAnswer();
        } else if (state === 'retry') {
          equal(restored.nextQuestion(), restored.run.battle.retryQuestion, 'old retry returns retained object');
          const q = restored.nextQuestion();
          assert(restored.submit(q, correct(q)), 'legacy retry accepted despite changed rotation');
          restored.continueAnswer();
        }
        const fresh = restored.nextQuestion();
        assert(fresh.kind !== 'digits', 'new turn uses learned rotation');
        assert(Array.isArray(restored.run.questionHistory), 'old run lazily acquires history');
        assert(validateEnvelope(envelope(restored)), 'migrated boundary validates');
      }
      const game = make();
      const invalid = JSON.parse(JSON.stringify(envelope(game)));
      invalid.run.questionHistory = [null];
      equal(validateEnvelope(invalid), false, 'invalid optional history rejected');
      invalid.run.questionHistory = Array.from({ length: 33 }, () => root.Education.generate('encode', rng));
      equal(validateEnvelope(invalid), false, 'oversized history rejected');
    });

    test('backing out into potion or corruption repair invalidates only the pending turn', () => {
      for (const action of ['potion', 'repair']) {
        const game = make(); battle(game, ['encode', 'decode']);
        const b = game.run.battle;
        b.corruptionUsed = true;
        const q = game.nextQuestion();
        game.hint(q);
        const index = b.questionIndex;
        const turn = b.turn;
        game.nextQuestion('signedAdd');
        equal(game.nextQuestion(), q, 'training while paused preserves offensive question');
        equal(b.answered.length, 0, 'generation does not imply mastery');
        if (action === 'potion') {
          game.run.hp = 20;
          game.act('potion');
        } else if (action === 'repair') {
          b.corruptionPending = true;
          const parity = game.nextQuestion('parity');
          game.repairCorruption(parity, correct(parity));
        }
        equal(b.question, null, 'turn-consuming action clears cached offensive question');
        equal(b.questionIndex, index, 'defensive actions do not advance question sequence');
        equal(b.answered.length, 0, 'defensive actions do not grant concept mastery');
        equal(b.turn, turn + 1, 'exactly one enemy turn passes');
        const restored = new Game(game.storage, rng);
        const next = restored.nextQuestion();
        equal(next.kind, q.kind, 'required concept remains pending');
        assert(next.prompt !== q.prompt, 'new turn after resume avoids prior problem');
        assert(validateEnvelope(envelope(restored)), 'regenerated selection remains saveable');
      }
    });

    return { passed: completed.length, total: completed.length, tests: completed };
  }

  root.runCoreTests = runCoreTests;
  if (typeof module !== 'undefined' && module.exports) module.exports = { runCoreTests, MemoryStorage };
})(globalThis);
