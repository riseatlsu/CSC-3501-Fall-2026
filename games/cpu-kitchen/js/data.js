/* =========================================================
   CPU Kitchen: Build the Kitchen · data.js
   The game's content: CPU parts (with prices), the
   instructions ("orders"), and the 7 guided levels.
   Change this file to add a level or tweak prices.
   ========================================================= */
'use strict';

/* ---------- CPU parts ---------- */
const PARTS = {
  PC:    { emoji: '🔢', name: 'Program Counter', nick: 'order number', role: 'Points to the next ticket', price: 2 },
  MEM:   { emoji: '🥫', name: 'Memory (RAM)', nick: 'pantry', role: 'Stores tickets + ingredients', price: 3 },
  IR:    { emoji: '📌', name: 'Instruction Register', nick: 'ticket rail', role: 'Holds the current ticket', price: 2 },
  CU:    { emoji: '👨‍🍳', name: 'Control Unit', nick: 'head chef', role: 'Reads the ticket, gives orders', price: 3 },
  REG:   { emoji: '🥣', name: 'Registers', nick: 'bowls', role: 'Super-fast storage', price: 2 },
  ALU:   { emoji: '🔥', name: 'ALU', nick: 'stove', role: 'Does the math', price: 3 },
  CACHE: { emoji: '🧊', name: 'Cache', nick: 'fridge', role: 'Fast copy of memory', price: 3 },
};
const BELT_PRICE = 1;
const FLOOR_TILES = 9;  // a 3 × 3 kitchen floor (the biggest kitchen needs 7 parts)
const MEM_TRIP = 10;   // a trip into memory for data is slow

/* ---------- Instructions (orders) ---------- */
const O = {
  fetch: () => ({ op: 'FETCH' }),
  add: (rd, rs, rt) => ({ op: 'ADD', rd, rs, rt }),
  load: (rd, addr) => ({ op: 'LOAD', rd, addr }),
  store: (rs, addr) => ({ op: 'STORE', rs, addr }),
  jump: (t) => ({ op: 'JUMP', t }),
  beq: (rs, rt, t) => ({ op: 'BEQ', rs, rt, t }),                    // branch if equal
  loadOff: (rd, off, base) => ({ op: 'LOADO', rd, off, base }),    // load with an offset: rd = memory[base + off]
};
/* Short names for messages ("an ADD", "a BEQ", "an offset LOAD"). */
const OP_NAME = { FETCH: 'ticket', ADD: 'ADD', LOAD: 'LOAD', STORE: 'STORE', JUMP: 'JUMP', BEQ: 'BEQ', LOADO: 'offset LOAD' };
const aOrder = (o) => (/^[AEIOU]|^offset/.test(OP_NAME[o.op]) ? 'an ' : 'a ') + OP_NAME[o.op];
function fmt(o) {
  switch (o.op) {
    case 'FETCH': return 'Read ticket #0';
    case 'ADD': return `ADD R${o.rd}, R${o.rs}, R${o.rt}`;
    case 'LOAD': return `LOAD R${o.rd}, [${o.addr}]`;
    case 'STORE': return `STORE R${o.rs}, [${o.addr}]`;
    case 'BEQ': return `BEQ R${o.rs}, R${o.rt}, ${o.t}`;
    case 'LOADO': return `LOAD R${o.rd}, ${o.off}(R${o.base})`;
    default: return `JUMP ${o.t}`;
  }
}
function meaning(o) {
  switch (o.op) {
    case 'FETCH': return 'fetch it and decode it';
    case 'ADD': return `R${o.rd} = R${o.rs} + R${o.rt}`;
    case 'LOAD': return `R${o.rd} = memory [${o.addr}]`;
    case 'STORE': return `memory [${o.addr}] = R${o.rs}`;
    case 'BEQ': return `if R${o.rs} = R${o.rt}, next ticket is #${o.t}`;
    case 'LOADO': return `R${o.rd} = memory [R${o.base} + ${o.off}]`;
    default: return `next ticket is #${o.t}`;
  }
}

/* ---------- Levels ---------- */
const LEVELS = [
  {
    title: 'Take the Order', short: 'Fetch & decode',
    goal: 'Get ticket #0 from memory and let the chef read it.',
    parts: ['PC', 'MEM', 'IR', 'CU'], budget: 15, par: 13, orders: [O.fetch()],
    hint: 'Follow the ticket: 🔢 Program Counter → 🥫 Memory → 📌 Instruction Register → 👨‍🍳 Control Unit.',
    path: '🔢 PC → 🥫 Memory → 📌 IR → 👨‍🍳 Control Unit',
    learn: 'Every instruction starts with <b>fetch & decode</b>: the PC says which ticket is next, memory hands it over, the IR holds it, and the Control Unit reads it.',
  },
  {
    title: 'First Dish', short: 'ADD with the ALU',
    intro: { tag: 'ALU', title: '🔥 New: the ALU and 🥣 Registers', text: '<b>Registers</b> are tiny, super-fast storage inside the CPU: R1, R2, R3… The <b>ALU</b> (Arithmetic Logic Unit) is the part that does math.<br><br><code>ADD R1, R2, R3</code> means <b>R1 = R2 + R3</b>. Where are R2 and R3 kept, and which part can add them?' },
    goal: 'Serve the ADD order.',
    parts: ['PC', 'MEM', 'IR', 'CU', 'REG', 'ALU'], budget: 22, par: 20, orders: [O.add(1, 2, 3)],
    hint: 'After decoding, the chef tells the 🥣 Registers to send R2 and R3 to the 🔥 ALU. The answer goes back to the Registers.',
    path: '👨‍🍳 CU → 🥣 Registers → 🔥 ALU → 🥣 Registers',
    learn: 'ADD never touches memory. Its numbers live in the <b>registers</b>, the <b>ALU</b> adds them, and the answer goes back into a register.',
  },
  {
    title: 'Pantry Run', short: 'LOAD & STORE',
    intro: { tag: 'LOAD & STORE', title: '🥫 New: LOAD and STORE', text: 'Registers are fast but tiny, so most data lives in <b>memory</b>.<br><br><b>LOAD</b> copies a value <b>from memory into a register</b>. <b>STORE</b> copies a register <b>back into memory</b>. Same two parts, opposite directions.<br><br>Memory is slow: every trip costs <b>10 clock cycles</b> 🐢.' },
    goal: 'Serve all three orders: load, add, store.',
    parts: ['PC', 'MEM', 'IR', 'CU', 'REG', 'ALU'], budget: 24, par: 22, orders: [O.load(1, 10), O.add(3, 1, 2), O.store(3, 11)],
    hint: 'LOAD: the chef asks 🥫 Memory, which sends the value to the 🥣 Registers. STORE goes the other way: 🥣 Registers → 🥫 Memory.',
    path: 'LOAD: CU → Memory → Registers · STORE: CU → Registers → Memory',
    learn: 'Different instructions take <b>different paths</b> through the CPU. LOAD moves data memory → register, STORE moves register → memory, and ADD stays between the registers and the ALU.',
  },
  {
    title: 'Rush Hour', short: 'The cache',
    intro: { tag: 'Cache', title: '🧊 New: the cache', text: 'A <b>cache</b> is a small, fast copy of memory kept close to the CPU.<br><br>The first time a value is needed, it isn\'t there yet: a <b>miss</b>, so it\'s fetched from memory (10 cycles) and a copy is kept. After that, asking for the same value is a <b>hit</b>: just 1 cycle ⚡.<br><br>This level has a <b>clock-cycle limit</b>, and all three orders want the same value…' },
    goal: 'Serve all three LOADs in <b>30 clock cycles or less</b>.',
    parts: ['PC', 'MEM', 'IR', 'CU', 'REG', 'ALU', 'CACHE'], budget: 22, par: 21, limit: 30,
    orders: [O.load(1, 10), O.load(2, 10), O.load(3, 10)],
    hint: 'All three orders want the same value, [10]. Put the 🧊 Cache between the chef, Memory, and the Registers: only the first LOAD has to go all the way to memory. (No ALU needed!)',
    path: 'CU → 🧊 Cache → (only on a miss: 🥫 Memory) → 🥣 Registers',
    learn: 'A <b>cache</b> keeps a fast copy of recently used data. The first LOAD is a <b>miss</b> (slow trip to memory). The next two are <b>hits</b> (fast!).',
  },
  {
    title: 'Full Menu', short: 'Everything + JUMP',
    intro: { tag: 'JUMP', title: '🔢 New: JUMP', text: 'Normally the <b>Program Counter</b> just moves on to the next ticket.<br><br><b>JUMP</b> changes the Program Counter on purpose, so a different ticket comes next. That\'s how a program goes back and repeats. JUMP doesn\'t need any data: the Control Unit just has to reach the PC.' },
    goal: 'Serve the whole menu in <b>40 clock cycles or less</b>.',
    parts: ['PC', 'MEM', 'IR', 'CU', 'REG', 'ALU', 'CACHE'], budget: 26, par: 23, limit: 40,
    orders: [O.load(1, 10), O.add(3, 1, 2), O.store(3, 11), O.jump(0)],
    hint: 'JUMP changes which ticket comes next, so the chef needs a belt back to the 🔢 Program Counter.',
    path: 'JUMP: 👨‍🍳 CU → 🔢 Program Counter',
    learn: 'You built a whole CPU datapath! <b>JUMP</b> works by changing the <b>Program Counter</b>, so the CPU can go back and repeat instructions.',
  },
  {
    title: 'If This, Then That', short: 'BEQ: branches',
    intro: { tag: 'BEQ', title: '🔀 New: BEQ (branch if equal)', text: 'This is how a CPU makes decisions.<br><br><code>BEQ R1, R2, 0</code> means: <b>if R1 equals R2, jump to ticket #0</b>, otherwise keep going. To decide, two registers have to be <b>compared</b> (which part does math?), and the answer has to be able to <b>change the Program Counter</b>.<br><br>Every <code>if</code> and loop in a program becomes a branch like this.' },
    goal: 'Serve the menu, including two <b>BEQ</b> (branch if equal) orders.',
    parts: ['PC', 'MEM', 'IR', 'CU', 'REG', 'ALU', 'CACHE'], budget: 23, par: 21,
    orders: [O.add(1, 2, 3), O.beq(1, 2, 0), O.beq(2, 2, 0)],
    hint: 'BEQ asks the 🥣 Registers for two values, the 🔥 ALU compares them, and the ALU\'s answer tells the 🔢 Program Counter whether to jump.',
    path: 'BEQ: 👨‍🍳 CU → 🥣 Registers → 🔥 ALU → 🔢 Program Counter',
    learn: '<b>Branches</b> are how a CPU makes decisions. The <b>ALU</b> compares two registers, and its answer changes the <b>Program Counter</b>: jump if they\'re equal, keep going if not. Every <code>if</code> and loop in a program works this way.',
  },
  {
    title: 'Smart Pantry', short: 'Address math',
    intro: { tag: 'Address math', title: '🧮 New: calculating an address', text: '<code>LOAD R1, 8(R3)</code> means: load from memory address <b>R3 + 8</b>.<br><br>Memory can\'t be read until that address is worked out, and working it out is an addition. So this LOAD needs a stop at the part that adds <b>before</b> it reaches memory.<br><br>That\'s how a program reads <code>array[i]</code>: the same instruction, a different address each time.' },
    goal: 'Serve the menu. One LOAD has to <b>calculate</b> its address first.',
    parts: ['PC', 'MEM', 'IR', 'CU', 'REG', 'ALU', 'CACHE'], budget: 24, par: 22,
    orders: [O.loadOff(1, 8, 3), O.add(3, 1, 2), O.store(3, 11)],
    hint: '<code>LOAD R1, 8(R3)</code> means "go to address R3 + 8". The 🥣 Registers send R3 to the 🔥 ALU, which adds 8, and only then can 🥫 Memory be read.',
    path: 'LOAD 8(R3): 👨‍🍳 CU → 🥣 Registers → 🔥 ALU → 🥫 Memory → 🥣 Registers',
    learn: 'Real CPUs (like MIPS from the textbook) <b>calculate addresses with the ALU</b>: base register + offset. That\'s how a program reads <code>array[i]</code>: same code, different address each time.',
  },
];

/* ---------- Recipe Book ----------
   One page per instruction type: the path it takes through the CPU.
   `level` is the index of the level that unlocks it. `path` lists the parts in order
   (the same paths routeFor in kitchen.js uses). */
const RECIPES = [
  { level: 0, name: 'Fetch & decode', ex: 'every order', path: ['PC', 'MEM', 'IR', 'CU'],
    why: 'Every instruction starts here. The PC says which ticket is next, memory hands it over, the IR holds it, and the Control Unit reads it.' },
  { level: 1, name: 'ADD', ex: 'ADD R1, R2, R3', path: ['CU', 'REG', 'ALU', 'REG'],
    why: 'Math never touches memory. The registers send two numbers to the ALU, and the answer goes back into a register.' },
  { level: 2, name: 'LOAD', ex: 'LOAD R1, [10]', path: ['CU', 'MEM', 'REG'],
    why: 'Copies a value from memory into a register. Memory is slow: 10 cycles.' },
  { level: 2, name: 'STORE', ex: 'STORE R1, [11]', path: ['CU', 'REG', 'MEM'],
    why: 'The opposite of LOAD: copies a register back into memory.' },
  { level: 3, name: 'LOAD with a cache', ex: 'LOAD R1, [10] twice', path: ['CU', 'CACHE', 'REG'], miss: true,
    why: 'Check the cache first. A hit takes 1 cycle. A miss makes the slow trip to memory and keeps a copy for next time.' },
  { level: 4, name: 'JUMP', ex: 'JUMP 0', path: ['CU', 'PC'],
    why: 'Changes the Program Counter, so a different ticket comes next. That\'s how programs repeat.' },
  { level: 5, name: 'BEQ (branch)', ex: 'BEQ R1, R2, 0', path: ['CU', 'REG', 'ALU', 'PC'],
    why: 'The ALU compares two registers. If they\'re equal, the PC jumps. Every if and loop works this way.' },
  { level: 6, name: 'Offset LOAD', ex: 'LOAD R1, 8(R3)', path: ['CU', 'REG', 'ALU', 'MEM', 'REG'],
    why: 'The ALU adds base register + offset to work out the address first. That\'s how programs read array[i].' },
];
