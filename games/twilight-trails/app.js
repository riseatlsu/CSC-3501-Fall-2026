let levels = [
  {name:'The first cycle',short:'The first cycle',region:'THE CONTROL ROOM',title:'Wake the processor.',subtitle:'Every instruction takes a path.',objective:'Use MOV to put the value 1 into register R1.',skill:'Instruction cycle',difficulty:'GENTLE',goal:'Put 1 in R1 using MOV.',brief:'A message for the CPU',description:'The processor is waiting. Write an instruction that places a value in a register. Run it to see the control unit fetch, decode, and execute your instruction.',hint:'Example: MOV R3, 2 puts 2 into R3. Match the register and value in your task.',briefHint:'Registers are named storage spots inside the CPU. Which one does the goal ask you to change?',code:'// Put the value 1 in register R1\nMOV R1, 1',check:s=>/\bmov\s+r1\s*,\s*1\b/.test(s),feedback:'Fetched from instruction memory → decoded as MOV → executed. R1 now holds 1.',stages:['FETCH','DECODE','EXECUTE'],readout:'R1 ← 1'},
  {name:'The silver register',short:'The silver register',region:'THE ALU CHAMBER',title:'Let the ALU add.',subtitle:'Registers hold the values. The ALU does the work.',objective:'Put 4 in R1, then add R1 to itself to produce 8 in R2.',skill:'Registers + ALU',difficulty:'WANDERING',goal:'Produce 8 in R2 by adding R1 to itself after putting 4 in R1.',brief:'Two values, one answer',description:'The ALU works with values supplied by registers. Prepare a value, then use the ALU to combine register inputs and save the result somewhere new.',hint:'Example: MOV R1, 3 followed by ADD R2, R1, R1 adds a prepared value to itself. Adapt the value and destination to your goal.',briefHint:'Check that the arithmetic instruction reads the register you prepared and writes to the requested result register.',code:'// Load a value, then add it to itself\nMOV R1, 4\nADD R2, R1, R1',check:s=>{const mov=s.search(/\bmov\s+r1\s*,\s*4\b/),add=s.search(/\badd\s+r2\s*,\s*r1\s*,\s*r1\b/);return mov>=0&&add>mov},feedback:'The ALU read both inputs from R1, added 4 + 4, and wrote 8 back to R2.',stages:['FETCH','DECODE','EXECUTE','WRITEBACK'],readout:'R1 ← 4   ·   R2 ← 8'},
  {name:'The memory store',short:'Save for later',region:'THE MEMORY STORE',title:'Save a value, bring it back.',subtitle:'Registers are quick. Memory keeps data for later.',objective:'Trace the value 7 from R1 through memory address 0x10 and back into R2.',skill:'Memory read + write',difficulty:'TWISTING',goal:'Finish with the original value 7 in R2 after retrieving it from 0x10.',brief:'A note for the journey',description:'Registers are small storage spaces inside the CPU. Main memory preserves data between operations. Complete the transfer so the original value reaches a different register.',hint:'Example: MOV R3, 2; STORE R3, [0x20]; LOAD R4, [0x20] saves a value and reads it back. Match the value, address, and destination named in this stage.',briefHint:'The value must return from the same address where it was saved, and R2 must be different from its source register.',code:'// Save a value to memory, then load it back\nMOV R1, 7\nSTORE R1, [0x10]\nLOAD R2, [0x10]',check:s=>{const mov=s.search(/\bmov\s+r1\s*,\s*7\b/),store=s.search(/\bstore\s+r1\s*,\s*\[0x10\]/),load=s.search(/\bload\s+r2\s*,\s*\[0x10\]/);return mov>=0&&store>mov&&load>store},feedback:'R1 was written to memory at 0x10, then read back into R2. The data survived the trip outside the CPU registers.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'MEM[0x10] → R2'},
  {name:'Memory in the mist',short:'Cache the trail',region:'THE CACHE FOREST',title:'Find the cached path.',subtitle:'Nearby memory can save a long trip.',objective:'Read address 0x10 into R1 twice and compare the cache results.',skill:'Cache hit + miss',difficulty:'WANDERING',goal:'Read 0x10 into R1 twice: first a miss, then a hit.',brief:'A faster way to remember',description:'The cache keeps recently used memory nearby. Read a location, then access it again and compare the two trips.',hint:'Example: read [0x20], access [0x30], then read [0x20] again. Watch how reusing an address changes the later access.',briefHint:'Use the same location for both reads, with another memory access between them.',code:'// First access: miss, fetch block from memory\nLOAD R1, [0x10]\n// Second access: hit in the cache\nLOAD R1, [0x10]',check:s=>(s.match(/\bload\s+r1\s*,\s*\[0x10\]/g)||[]).length>=2,feedback:'First load: cache miss, block fetched from main memory. Second load: cache hit, value returned faster.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'0x10 · MISS → HIT'},
  {name:'A fork in the code',short:'Choose a branch',region:'THE BRANCHING RIDGE',title:'Choose the branch.',subtitle:'A decision can change the next instructions.',objective:'Compare R1 = 5 with R2 = 5 and take the cabin path when they match.',skill:'Compare + branch',difficulty:'WILDER',goal:'Recreate the equal comparison of 5 and 5, then route execution to cabin.',brief:'Two paths at twilight',description:'The processor can compare register values and use the result to choose what happens next. Make the values match, then direct execution toward the cabin.',hint:'Example: compare two equal registers, then use BEQ to take a path. What comparison and branch match your goal?',briefHint:'Set both values before comparing them; place the branch after the comparison.',code:'// Set equal values and compare them\nMOV R1, 5\nMOV R2, 5\nCMP R1, R2\nBEQ cabin',check:s=>{const r1=s.search(/\bmov\s+r1\s*,\s*5\b/),r2=s.search(/\bmov\s+r2\s*,\s*5\b/),cmp=s.search(/\bcmp\s+r1\s*,\s*r2\b/),branch=s.search(/\bbeq\s+cabin\b/);return r1>=0&&r2>r1&&cmp>r2&&branch>cmp},feedback:'CMP sets the equal flag. BEQ is taken; the processor redirects fetch and flushes instructions from the wrong path.',stages:['FETCH','DECODE','EXECUTE','FLUSH'],readout:'Z = 1   ·   BEQ TAKEN'},
  {name:'A value on the way',short:'Pipeline timing',region:'THE PIPELINE PASS',title:'Keep the pipeline moving.',subtitle:'Dependencies can make an instruction wait.',objective:'Trace the value read from 0x10 through a one-cycle load-use delay, calculate with R3, and save the result at 0x14.',skill:'Pipeline + RAW hazard',difficulty:'UNTAMED',goal:'Use the value from 0x10 in the calculation, then save R2 at 0x14 after resolving the load-use hazard.',brief:'A value still on its way',description:'A later instruction needs data that an earlier instruction is still fetching. Arrange your sequence so the data is ready before it is used, then store the result.',hint:'Example: LOAD R4, [0x20], independent work, then ADD R5, R4, R6. Keep useful work between a load and its dependent use.',briefHint:'The source is at 0x10 and the result belongs at 0x14. Find an instruction that can run while the load finishes.',code:'// LOAD produces R1; the next ADD needs it\nLOAD R1, [0x10]\nNOP\nADD R2, R1, R3\nSTORE R2, [0x14]',check:s=>{const load=s.indexOf('load r1, [0x10]'),nop=s.indexOf('nop'),add=s.indexOf('add r2, r1, r3'),store=s.indexOf('store r2, [0x14]');return load>=0&&nop>load&&add>nop&&store>add},feedback:'The NOP creates one bubble. LOAD writes R1 before ADD reads it, resolving the RAW dependency.',stages:['FETCH','DECODE','STALL','EXECUTE','WRITEBACK'],readout:'RAW: R1   ·   1 BUBBLE'},
];

// Keep the original five CPU foundations, then add dedicated memory and
// pipeline chapters. The original load-use lesson becomes Pipeline stage 1.
const pipelineFoundation = levels.pop();
const chapterInfo = [
  {title:'CPU Basics',topic:'CPU components and the fetch-decode-execute cycle',story:'Restore the cabin signal console by routing instructions through the right CPU components.',reward:'Signal restored: the console shows how the instruction moved through the processor.',artifact:{icon:'◈',name:'Processor Core',description:'The CPU’s control center, where instructions are fetched, decoded, and carried out.'}},
  {title:'Moving Data',topic:'Registers, loads, stores, and memory addresses',story:'Carry a distress message from a CPU register to the cabin’s memory, then retrieve the right value.',reward:'Message delivered: the value reached its memory address and returned to the CPU.',artifact:{icon:'◇',name:'Memory Crystal',description:'A record of data traveling between fast CPU registers and addressed memory.'}},
  {title:'Memory Speed',topic:'Cache hits, misses, and locality',story:'Find a shortcut through Cache Forest by reusing nearby data on the ranger’s map.',reward:'Shortcut marked: the cache keeps reused data closer to the processor.',artifact:{icon:'✦',name:'Cache Shard',description:'A trace of nearby and repeated data access turning a cache miss into a hit.'}},
  {title:'Pipeline Challenges',topic:'Instruction overlap, hazards, forwarding, and branch flushes',story:'Guide the supply convoy over Pipeline Pass by keeping independent work moving and handling dependencies.',reward:'Convoy through: the instruction sequence shows how the pipeline keeps useful work moving.',artifact:{icon:'⚙',name:'Pipeline Gear',description:'A reminder that instruction overlap needs careful scheduling around dependencies.'}},
  {title:'CPU Capstone',topic:'Integrate cache, pipeline, ALU, memory, and branch behavior',story:'Rebuild the emergency beacon by loading readings, combining them, and storing the final signal.',reward:'Beacon online: the full data path delivered its result to memory.',artifact:{icon:'✧',name:'Trail Beacon',description:'The completed data path: cache, pipeline, ALU, memory, and branch working together.'} }
];
const makeLesson = fields => ({region:'THE NIGHT TRAIL',difficulty:'WANDERING',stages:['FETCH','DECODE','EXECUTE','MEMORY','WRITEBACK'],...fields});
const chapterTwoLevels = [
 makeLesson({name:'Addressing the archive',short:'Find the address',region:'THE MEMORY ARCHIVE',title:'Read the right address.',subtitle:'Memory returns the value stored at an address.',objective:'Load the value held at address 0x20 into R1.',skill:'Memory addresses',goal:'Read from address 0x20 into R1.',brief:'A labeled drawer',description:'Each memory address identifies a location. Choose the load that reads the requested location into the requested register.',hint:'Example: LOAD R3, [0x14] reads address 0x14 into R3. Match both the address and destination your task asks for.',briefHint:'A load names where the value comes from and which register receives it. Check both against the goal.',code:'LOAD R1, [0x20]',check:s=>/\bload\s+r1\s*,\s*\[0x20\]/.test(s),feedback:'The address 0x20 selected the stored value, and the memory read placed it in R1.',readout:'MEM[0x20] → R1'}),
 makeLesson({name:'A round trip through memory',short:'Store, then load',region:'THE MEMORY ARCHIVE',title:'Write it, then read it.',subtitle:'A store saves a value; a load retrieves it.',objective:'Put 6 in R3, store it at 0x24, and load it into R4.',skill:'Memory read + write',goal:'Store 6 at 0x24 and retrieve it into R4.',brief:'Leave a note for later',description:'Follow the data from a register to memory and back into another register. The order matters: prepare the value, store it, then load it.',hint:'Example: store R3 at [0x24], then load from [0x24] into R4. Keep the write before the read.',briefHint:'Pick one address for both operations, and use a different destination register for the load.',code:'MOV R3, 6\nSTORE R3, [0x24]\nLOAD R4, [0x24]',check:s=>{const a=s.search(/\bmov\s+r3\s*,\s*6\b/),b=s.search(/\bstore\s+r3\s*,\s*\[0x24\]/),c=s.search(/\bload\s+r4\s*,\s*\[0x24\]/);return a>=0&&b>a&&c>b},feedback:'R3 was saved at 0x24, then the memory read restored 6 in R4.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'MEM[0x24] = 6 → R4'}),
 makeLesson({name:'Nearby pages',short:'Read neighboring data',region:'THE MEMORY ARCHIVE',title:'Read nearby data.',subtitle:'Programs often work with neighboring addresses.',objective:'Load the values at 0x10 and 0x14 into R1 and R2.',skill:'Sequential access',goal:'Read two neighboring memory locations.',brief:'Two pages side by side',description:'Addresses 0x10 and 0x14 identify neighboring words. Read each into a different register so both values are available to the CPU.',hint:'Example: load [0x20] into R3 and [0x24] into R4. These are neighboring word addresses.',briefHint:'Neighboring words are four bytes apart in this game’s examples. Use consecutive addresses and separate registers.',code:'LOAD R1, [0x10]\nLOAD R2, [0x14]',check:s=>/\bload\s+r1\s*,\s*\[0x10\]/.test(s)&&/\bload\s+r2\s*,\s*\[0x14\]/.test(s),feedback:'Both neighboring words were fetched from memory into separate registers.',readout:'MEM[0x10, 0x14] → R1, R2'}),
 makeLesson({name:'The returning page',short:'Reuse cached data',region:'THE CACHE ARCHIVE',title:'Reuse a recent read.',subtitle:'A cache keeps recently used data close to the CPU.',objective:'Read address 0x10, access another address, then read 0x10 again.',skill:'Cache locality',goal:'Recognize a repeated memory access.',brief:'A familiar page',description:'The first access brings a memory block into cache. Reusing the same address can be served from that nearby copy.',hint:'Example: read [0x20], read [0x30], then revisit [0x20]. Compare the first and last accesses.',briefHint:'The middle access should use a different location so the repeated read stands out.',code:'LOAD R1, [0x10]\nLOAD R2, [0x20]\nLOAD R1, [0x10]',check:s=>{const a=s.indexOf('load r1, [0x10]'),b=s.indexOf('load r2, [0x20]'),c=s.lastIndexOf('load r1, [0x10]');return a>=0&&b>a&&c>b},feedback:'The later access reused the recently fetched 0x10 block. Nearby cache data avoids another trip to main memory.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'0x10 · REUSED'}),
 makeLesson({name:'Save the changed value',short:'Update stored data',region:'THE MEMORY ARCHIVE',title:'Keep the new value.',subtitle:'A later read sees the most recent store.',objective:'Put 3 in R1, store it at 0x14, read it into R2, then add R1 and R2 into R3.',skill:'Memory updates + ALU',goal:'Update 0x14, retrieve the new value, and calculate the result in R3.',brief:'Replace yesterday’s note',description:'Writing changes the value at a memory address. A later read should retrieve that new value for another operation.',hint:'Trace the data from the register to memory, back to a register, and then through the ALU.',briefHint:'The write must happen before the read; the calculation needs both the original and retrieved values.',code:'MOV R1, 3\nSTORE R1, [0x14]\nLOAD R2, [0x14]\nADD R3, R1, R2',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*3\b/),b=s.search(/\bstore\s+r1\s*,\s*\[0x14\]/),c=s.search(/\bload\s+r2\s*,\s*\[0x14\]/),d=s.search(/\badd\s+r3\s*,\s*r1\s*,\s*r2\b/);return a>=0&&b>a&&c>b&&d>c},feedback:'R1 changed memory at 0x14. The load returned 3 to R2, and the ALU combined both values into R3 = 6.',stages:['FETCH','DECODE','MEMORY','EXECUTE','WRITEBACK'],readout:'MEM[0x14] = 3 · R3 ← 6'})
];
const chapterThreeLevels = [
 makeLesson({name:'Independent work',short:'Keep work moving',region:'THE PIPELINE PASS',title:'Overlap independent work.',subtitle:'A pipeline works on several instructions at once.',objective:'Load 2 and 3 into registers, then add them into R3.',skill:'Pipeline overlap',goal:'Keep independent instructions flowing.',brief:'Three instructions in motion',description:'A CPU core moves each instruction through fetch, decode, execute, memory, and writeback. The pipeline overlaps different instructions across those stages. Prepare two values, then add them.',hint:'Example: prepare R4 and R5 independently, then add them into R6. Independent setup work can overlap.',briefHint:'Before adding, make sure each input register has its value.',code:'MOV R1, 2\nMOV R2, 3\nADD R3, R1, R2',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*2\b/),b=s.search(/\bmov\s+r2\s*,\s*3\b/),c=s.search(/\badd\s+r3\s*,\s*r1\s*,\s*r2\b/);return a>=0&&b>a&&c>b},feedback:'The instructions overlap across fetch, decode, execute, memory, and writeback. R3 receives 5.',readout:'R3 ← 5'}),
 makeLesson({name:'Forward the result',short:'Forward a value',region:'THE PIPELINE PASS',title:'Pass data straight ahead.',subtitle:'Forwarding supplies a result before writeback.',objective:'Create 4 in R1, then use it immediately in an ADD to produce 8 in R2.',skill:'Data forwarding',goal:'Use a fresh result without waiting for writeback.',brief:'A shortcut between stages',description:'The pipeline can forward a result directly to the next instruction. That avoids waiting until the value is written back to the register file.',hint:'Example: MOV R3, 6 then ADD R4, R3, R3. The pipeline can forward a fresh result to the next instruction.',briefHint:'Forwarding can send a result straight to the next operation before register writeback.',code:'MOV R1, 4\nADD R2, R1, R1',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*4\b/),b=s.search(/\badd\s+r2\s*,\s*r1\s*,\s*r1\b/);return a>=0&&b>a},feedback:'Forwarding sent the new R1 value directly to the ALU, so ADD did not need to wait for writeback.',readout:'FORWARD · R2 ← 8'}),
 makeLesson({name:'Clear the wrong path',short:'Flush a branch',region:'THE BRANCHING RIDGE',title:'Redirect after a branch.',subtitle:'A taken branch discards work from the wrong path.',objective:'Set R1 and R2 to 5, compare them, then use BEQ to take cabin.',skill:'Branch flush',goal:'Take the cabin path after the equal comparison.',brief:'The trail splits',description:'A conditional branch changes the instruction path. The processor must discard work fetched from the path it did not take.',hint:'Example: compare two different values, then use BNE for a path taken when they differ. Choose the condition your goal describes.',briefHint:'The branch checks the flags from the most recent comparison, so keep those instructions in order.',code:'MOV R1, 5\nMOV R2, 5\nCMP R1, R2\nBEQ cabin',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*5\b/),b=s.search(/\bmov\s+r2\s*,\s*5\b/),c=s.search(/\bcmp\s+r1\s*,\s*r2\b/),d=s.search(/\bbeq\s+cabin\b/);return a>=0&&b>a&&c>b&&d>c},feedback:'The equal flag was set, BEQ redirected fetch, and wrong-path instructions were flushed.',stages:['FETCH','DECODE','EXECUTE','FLUSH'],readout:'BEQ TAKEN · FLUSH'}),
 makeLesson({name:'Avoid the long wait',short:'Schedule around a load',region:'THE PIPELINE PASS',title:'Fill the load delay.',subtitle:'Independent work can keep the pipeline busy.',objective:'Load R1 from 0x20, prepare 1 in R5 while the load advances, add into R6, then store the result at 0x24.',skill:'Hazard scheduling',goal:'Schedule independent work before the dependent ADD, then deliver its result to memory.',brief:'Use the waiting time',description:'A load brings data from the memory hierarchy into a CPU register. If the next instruction needs that value too soon, the pipeline waits. Schedule independent work between them, then save the completed result.',hint:'Trace where the loaded value comes from, what independent work can happen during the delay, and where the final value must go.',briefHint:'The load must produce R1 before ADD uses it; the store must follow the calculation.',code:'LOAD R1, [0x20]\nMOV R5, 1\nADD R6, R1, R5\nSTORE R6, [0x24]',check:s=>{const a=s.search(/\bload\s+r1\s*,\s*\[0x20\]/),b=s.search(/\bmov\s+r5\s*,\s*1\b/),c=s.search(/\badd\s+r6\s*,\s*r1\s*,\s*r5\b/),d=s.search(/\bstore\s+r6\s*,\s*\[0x24\]/);return a>=0&&b>a&&c>b&&d>c},feedback:'MOV R5, 1 fills time while LOAD fetches the value. ADD writes 6 to R6, then STORE delivers it to 0x24.',readout:'MEM[0x24] ← R6 = 6'})
];
const stagesPerChapter=5;
const chapterStart=chapter=>chapter*stagesPerChapter;
const chapterOfLevel=index=>Math.floor(index/stagesPerChapter);

const $ = id => document.getElementById(id);
const storeKey = 'twilight-trails-test5-progress-v1';
let progress = loadProgress();
let currentChapter = Math.min(progress.currentChapter,progress.unlockedChapters-1);
let currentLevel = chapterStart(currentChapter)+Math.min(progress.completedByChapter[currentChapter],stagesPerChapter-1);
let instructionChoices = [
  [{prompt:'Choose an instruction for the register.',answer:'MOV R1, 1',options:['MOV R1, 2','MOV R2, 1','ADD R1, R1, R1']}],
  [{prompt:'Choose how to prepare a register value.',answer:'MOV R1, 4',options:['MOV R2, 4','MOV R1, 2','LOAD R1, [0x10]']},{prompt:'Choose how the ALU combines register values.',answer:'ADD R2, R1, R1',options:['ADD R1, R2, R2','SUB R2, R1, R1','ADD R2, R1, R2']}],
  [{prompt:'Choose a value to put in a register.',answer:'MOV R1, 7',options:['MOV R1, 9','MOV R2, 7','LOAD R1, [0x10]']},{prompt:'Choose where to save that register value.',answer:'STORE R1, [0x10]',options:['STORE R1, [0x20]','STORE R2, [0x10]','LOAD R1, [0x10]']},{prompt:'Choose how to retrieve the value into another register.',answer:'LOAD R2, [0x10]',options:['LOAD R2, [0x20]','LOAD R1, [0x10]','STORE R2, [0x10]']}],
  [{prompt:'Choose the first memory access.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']},{prompt:'Choose the second memory access.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']}],
  [{prompt:'Choose the first value.',answer:'MOV R1, 5',options:['MOV R1, 3','MOV R2, 5','LOAD R1, [0x10]']},{prompt:'Choose the second value.',answer:'MOV R2, 5',options:['MOV R2, 8','MOV R1, 5','LOAD R2, [0x10]']},{prompt:'Choose how to compare the values.',answer:'CMP R1, R2',options:['ADD R1, R2, R1','CMP R1, R1','SUB R1, R2, R1']},{prompt:'Choose the path to take when they match.',answer:'BEQ cabin',options:['BNE cabin','BGT cabin','JMP cabin']}],
  [{prompt:'Choose the memory instruction that produces the needed value.',answer:'LOAD R1, [0x10]',options:['LOAD R3, [0x10]','LOAD R1, [0x14]','STORE R1, [0x10]']},{prompt:'The next step needs that value. How can you make it wait?',answer:'NOP',options:['ADD R2, R1, R3','MOV R1, 0','STORE R1, [0x10]']},{prompt:'Choose the instruction that uses the loaded value.',answer:'ADD R2, R1, R3',options:['ADD R3, R2, R1','ADD R2, R3, R3','SUB R2, R1, R3']},{prompt:'Choose where to store the result.',answer:'STORE R2, [0x14]',options:['STORE R1, [0x10]','STORE R2, [0x10]','LOAD R2, [0x14]']}]
];
const foundationChoices=instructionChoices;
const chapterTwoChoices=[
 [{prompt:'Choose the requested memory read.',answer:'LOAD R1, [0x20]',options:['LOAD R2, [0x20]','LOAD R1, [0x10]','STORE R1, [0x20]']}],
 [{prompt:'Prepare 6 in R3.',answer:'MOV R3, 6',options:['MOV R4, 6','MOV R3, 9','LOAD R3, [0x24]']},{prompt:'Save it at 0x24.',answer:'STORE R3, [0x24]',options:['STORE R3, [0x20]','STORE R4, [0x24]','LOAD R3, [0x24]']},{prompt:'Read it into R4.',answer:'LOAD R4, [0x24]',options:['LOAD R3, [0x24]','LOAD R4, [0x20]','STORE R4, [0x24]']}],
 [{prompt:'Read the first word.',answer:'LOAD R1, [0x10]',options:['LOAD R2, [0x10]','LOAD R1, [0x14]','STORE R1, [0x10]']},{prompt:'Read its neighbor.',answer:'LOAD R2, [0x14]',options:['LOAD R1, [0x14]','LOAD R2, [0x20]','STORE R2, [0x14]']}],
 [{prompt:'Read address 0x10.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']},{prompt:'Access another address.',answer:'LOAD R2, [0x20]',options:['LOAD R2, [0x10]','LOAD R1, [0x14]','STORE R2, [0x20]']},{prompt:'Reuse the first address.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']}],
 [{prompt:'Put 3 in R1.',answer:'MOV R1, 3',options:['MOV R2, 3','MOV R1, 9','LOAD R1, [0x14]']},{prompt:'Update address 0x14.',answer:'STORE R1, [0x14]',options:['STORE R1, [0x10]','STORE R2, [0x14]','LOAD R1, [0x14]']},{prompt:'Read the updated value into R2.',answer:'LOAD R2, [0x14]',options:['LOAD R1, [0x14]','LOAD R2, [0x10]','STORE R2, [0x14]']},{prompt:'Add the original and retrieved values into R3.',answer:'ADD R3, R1, R2',options:['ADD R2, R1, R1','SUB R3, R1, R2','ADD R3, R2, R2']}]
];
const chapterThreeMemoryLevels = [
 makeLesson({name:'Cold start',short:'First cache read',region:'THE CACHE FOREST',title:'Fetch the first copy.',subtitle:'A cache miss brings data closer to the CPU.',objective:'Read address 0x10 and identify the first access as a miss.',skill:'Cache miss',goal:'Read address 0x10.',brief:'The first trip',description:'The CPU checks its small, fast cache before RAM. If the requested data is not there, the read misses and brings a copy into cache.',hint:'Example: a first read from [0x20] can miss. Use the address named in this task.',briefHint:'This stage starts with an empty cache, so the first read must fetch its data from RAM.',code:'LOAD R1, [0x10]',check:s=>/\bload\s+r1\s*,\s*\[0x10\]/.test(s),feedback:'The first read missed in cache. The CPU fetched the word from RAM and kept a nearby copy.',readout:'0x10 · MISS'}),
 makeLesson({name:'A familiar address',short:'Cache reuse',region:'THE CACHE FOREST',title:'Read it again.',subtitle:'Recently used data may be waiting in cache.',objective:'Read address 0x10 twice and compare the accesses.',skill:'Cache hit',goal:'Access the same address twice.',brief:'A shorter return trip',description:'After the first miss, the cache holds a copy of the requested word. Repeating the same address can be a hit, avoiding another RAM access.',hint:'Example: load [0x20] twice. Keep the address identical for both reads.',briefHint:'The cache is warmed by the first read; the repeated address should reuse that copy.',code:'LOAD R1, [0x10]\nLOAD R1, [0x10]',check:s=>(s.match(/\bload\s+r1\s*,\s*\[0x10\]/g)||[]).length>=2,feedback:'The first load missed and filled the cache. The second load hit and reused the cached word.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'0x10 · MISS → HIT'}),
 makeLesson({name:'Nearby words',short:'Use locality',region:'THE CACHE FOREST',title:'Use nearby data.',subtitle:'Neighboring words may share a fetched cache block.',objective:'Read 0x10, its neighbor 0x14, then 0x10 again.',skill:'Spatial locality',goal:'Observe miss → neighbor hit → repeat hit.',brief:'Two words, one neighborhood',description:'Programs often use nearby addresses. In this game’s cache model, reading a word also brings its neighboring word into the same block.',hint:'Read [0x10], then neighboring [0x14], then revisit [0x10].',briefHint:'Use a new destination register for each load so you can track all three values.',code:'LOAD R1, [0x10]\nLOAD R2, [0x14]\nLOAD R3, [0x10]',check:s=>{const a=s.indexOf('load r1, [0x10]'),b=s.indexOf('load r2, [0x14]'),c=s.indexOf('load r3, [0x10]');return a>=0&&b>a&&c>b},feedback:'The first 0x10 read misses; its neighbor at 0x14 and the repeated 0x10 read hit in the fetched block.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'0x10 · MISS → 0x14 · HIT → 0x10 · HIT'}),
 makeLesson({name:'Return after another read',short:'Keep useful data close',region:'THE CACHE FOREST',title:'Reuse a cached word.',subtitle:'An intervening read does not always evict a recent word.',objective:'Read 0x10, access 0x20, then reuse 0x10.',skill:'Temporal locality',goal:'Return to a recently used address.',brief:'A familiar trail',description:'Caches keep copies of recently used data, subject to their capacity. This simplified cache holds both blocks while you access another address.',hint:'Example: read [0x20], then [0x30], then revisit [0x20].',briefHint:'The first and last loads should use the same address; the middle load should use another.',code:'LOAD R1, [0x10]\nLOAD R2, [0x20]\nLOAD R1, [0x10]',check:s=>{const a=s.indexOf('load r1, [0x10]'),b=s.indexOf('load r2, [0x20]'),c=s.lastIndexOf('load r1, [0x10]');return a>=0&&b>a&&c>b},feedback:'The final access reused the cached 0x10 block. The 0x20 access did not evict it in this model.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'0x10 · REUSED'}),
 makeLesson({name:'Keep the hot word',short:'Follow a hot address',region:'THE CACHE FOREST',title:'Find the repeated word.',subtitle:'Frequent reuse makes cache hits valuable.',objective:'Read 0x10 three times with other addresses between accesses.',skill:'Cache reuse',goal:'Recognize repeated accesses in a trace.',brief:'A well-traveled path',description:'A hot word is used repeatedly. Track its first miss and later hits while other addresses are read.',hint:'Example pattern: A, B, A, C, A. Use 0x10 for A and different addresses for B and C.',briefHint:'Place a different address between each read of 0x10.',code:'LOAD R1, [0x10]\nLOAD R2, [0x20]\nLOAD R1, [0x10]\nLOAD R3, [0x30]\nLOAD R1, [0x10]',check:s=>{const a=s.indexOf('load r1, [0x10]'),b=s.indexOf('load r2, [0x20]'),c=s.indexOf('load r1, [0x10]',a+1),d=s.indexOf('load r3, [0x30]'),e=s.lastIndexOf('load r1, [0x10]');return a>=0&&b>a&&c>b&&d>c&&e>d},feedback:'The first 0x10 read misses; later 0x10 reads hit while the block remains cached. The other loads test locality.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'0x10 · MISS → HIT → HIT'})
];
const capstoneLevels = [
 makeLesson({name:'Prepare and calculate',short:'Run the ALU path',region:'THE CPU TRAILHEAD',title:'Calculate with registers.',subtitle:'The CPU reads operands, uses the ALU, and writes a result.',objective:'Put 2 in R1, then add R1 to itself into R2.',skill:'Register + ALU path',goal:'Calculate 4 using the ALU.',brief:'Two steps to a result',description:'Prepare an operand in a CPU register, then send it to the ALU. The result returns to a destination register.',hint:'Example: MOV R3, 3 followed by ADD R4, R3, R3. Use the value and destination named in this task.',briefHint:'MOV prepares the source register; ADD reads it twice and writes the result elsewhere.',code:'MOV R1, 2\nADD R2, R1, R1',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*2\b/),b=s.search(/\badd\s+r2\s*,\s*r1\s*,\s*r1\b/);return a>=0&&b>a},feedback:'R1 holds 2. The ALU adds 2 + 2 and writes 4 to R2.',stages:['FETCH','DECODE','EXECUTE','WRITEBACK'],readout:'R2 ← 4'}),
 makeLesson({name:'Save and retrieve',short:'Round-trip a value',region:'THE CPU TRAILHEAD',title:'Send data through memory.',subtitle:'A store writes a word; a load reads it back.',objective:'Store 7 at 0x10, then load it into R2.',skill:'Load + store',goal:'Retrieve the value you stored.',brief:'A complete memory trip',description:'Follow one value from a register to RAM and back. The store and load must use the same address.',hint:'Example: MOV R3, 4; STORE R3, [0x20]; LOAD R4, [0x20]. Adapt the value, address, and destination.',briefHint:'Create the value first, store it, then load that same address into another register.',code:'MOV R1, 7\nSTORE R1, [0x10]\nLOAD R2, [0x10]',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*7\b/),b=s.search(/\bstore\s+r1\s*,\s*\[0x10\]/),c=s.search(/\bload\s+r2\s*,\s*\[0x10\]/);return a>=0&&b>a&&c>b},feedback:'The store placed 7 at 0x10, and the load returned that word to R2.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'MEM[0x10] → R2 = 7'}),
 makeLesson({name:'Follow the cached path',short:'Revisit a word',region:'THE CPU TRAILHEAD',title:'Reuse a memory block.',subtitle:'A repeated address can turn a miss into a hit.',objective:'Read 0x10, access 0x20, then read 0x10 again.',skill:'Cache reuse',goal:'Identify the reused access.',brief:'Read, detour, return',description:'The first read can bring a block into cache. After a different access, return to the first address and observe reuse.',hint:'Example: load [0x20], load [0x30], then revisit [0x20].',briefHint:'Use one address for the first and last loads, with a different address between them.',code:'LOAD R1, [0x10]\nLOAD R2, [0x20]\nLOAD R1, [0x10]',check:s=>{const a=s.indexOf('load r1, [0x10]'),b=s.indexOf('load r2, [0x20]'),c=s.lastIndexOf('load r1, [0x10]');return a>=0&&b>a&&c>b},feedback:'The first 0x10 access misses; the last can hit because its block is still cached.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'0x10 · MISS → HIT'}),
 makeLesson({name:'Schedule the load',short:'Avoid a load stall',region:'THE CPU TRAILHEAD',title:'Keep the pipeline moving.',subtitle:'Independent work can run while a load finishes.',objective:'Load R1 from 0x20, set R5 to 1 before using the loaded value, add into R6, then store R6 at 0x24.',skill:'Load-use scheduling',goal:'Schedule independent work before the dependent ADD, then store its result.',brief:'Use the waiting time',description:'A load may not produce its value in time for the next instruction. Independent work gives the value time to arrive before it is used.',hint:'Find the dependency, place independent work while the load advances, then send the result to memory.',briefHint:'The load must produce R1 before ADD uses it; the store must follow the calculation.',code:'LOAD R1, [0x20]\nMOV R5, 1\nADD R6, R1, R5\nSTORE R6, [0x24]',check:s=>{const a=s.search(/\bload\s+r1\s*,\s*\[0x20\]/),b=s.search(/\bmov\s+r5\s*,\s*1\b/),c=s.search(/\badd\s+r6\s*,\s*r1\s*,\s*r5\b/),d=s.search(/\bstore\s+r6\s*,\s*\[0x24\]/);return a>=0&&b>a&&c>b&&d>c},feedback:'Independent work fills the load delay. The ALU writes 6 to R6, then the store delivers it to 0x24.',readout:'MEM[0x24] ← R6 = 6'}),
 makeLesson({name:'Complete the route',short:'Rebuild the beacon',region:'THE CPU TRAILHEAD',title:'Rebuild the beacon.',subtitle:'Use cache behavior, scheduling, arithmetic, memory, and a branch together.',objective:'Read 4 from 0x10 and 6 from neighboring 0x14. Schedule independent instructions around the cache miss and load-use dependency, store their sum at 0x18, then branch to cabin when it equals 10.',skill:'CPU cache + pipeline + ALU + branch capstone',goal:'Predict the access results, explain the scheduling, find the stored sum, and forecast the branch.',brief:'Restore the beacon signal',description:'The beacon needs a sum from memory. Interleave independent work while the first cache block arrives, leave room for the second load before the ALU uses it, store the result, then compare it with the target.',hint:'The first load misses and fetches a block containing the neighboring word. Give that miss time to finish; after the second load, use independent work before ADD reads its result.',briefHint:'Track when each load completes, which instructions can move independently, the final memory value, and the flag produced by CMP.',code:'LOAD R1, [0x10]\nMOV R4, 10\nLOAD R2, [0x14]\nMOV R5, 1\nADD R3, R1, R2\nSTORE R3, [0x18]\nCMP R3, R4\nBEQ cabin',check:s=>{const a=s.search(/\bload\s+r1\s*,\s*\[0x10\]/),m=s.search(/\bmov\s+r4\s*,\s*10\b/),b=s.search(/\bload\s+r2\s*,\s*\[0x14\]/),n=s.search(/\bmov\s+r5\s*,\s*1\b/),c=s.search(/\badd\s+r3\s*,\s*r1\s*,\s*r2\b/),d=s.search(/\bstore\s+r3\s*,\s*\[0x18\]/),e=s.search(/\bcmp\s+r3\s*,\s*r4\b/),f=s.search(/\bbeq\s+cabin\b/);return a>=0&&m>a&&b>m&&n>b&&c>n&&d>c&&e>d&&f>e},feedback:'The first load misses and fills a block containing 0x14, so the neighbor hits after the miss completes. MOVs occupy independent slots while data arrives. ADD computes 10; STORE writes it to 0x18; CMP sets equality and BEQ takes cabin.',stages:['FETCH','DECODE','EXECUTE','MEMORY','WRITEBACK'],readout:'MISS → HIT · MEM[0x18] = 10 · BEQ TAKEN'})
];
levels=[...levels,...chapterTwoLevels,...chapterThreeMemoryLevels,pipelineFoundation,...chapterThreeLevels,...capstoneLevels];
const chapterThreeChoices=[
 [{prompt:'Choose independent work for the first register.',answer:'MOV R1, 2',options:['MOV R2, 2','LOAD R1, [0x10]','ADD R1, R1, R1']},{prompt:'Prepare the second value.',answer:'MOV R2, 3',options:['MOV R1, 3','LOAD R2, [0x14]','ADD R2, R1, R1']},{prompt:'Add both values into R3.',answer:'ADD R3, R1, R2',options:['ADD R2, R1, R1','SUB R3, R1, R2','ADD R3, R2, R2']}],
 [{prompt:'Create the value that will be forwarded.',answer:'MOV R1, 4',options:['MOV R2, 4','MOV R1, 2','LOAD R1, [0x10]']},{prompt:'Use R1 immediately in the ALU.',answer:'ADD R2, R1, R1',options:['ADD R1, R2, R2','SUB R2, R1, R1','ADD R2, R1, R2']}],
 [{prompt:'Set the first value.',answer:'MOV R1, 5',options:['MOV R1, 3','MOV R2, 5','LOAD R1, [0x10]']},{prompt:'Set an equal value.',answer:'MOV R2, 5',options:['MOV R2, 8','MOV R1, 5','LOAD R2, [0x10]']},{prompt:'Compare the registers.',answer:'CMP R1, R2',options:['ADD R1, R2, R1','CMP R1, R1','SUB R1, R2, R1']},{prompt:'Take the path when equal.',answer:'BEQ cabin',options:['BNE cabin','BGT cabin','JMP cabin']}],
 [{prompt:'Load the value from 0x20.',answer:'LOAD R1, [0x20]',options:['LOAD R1, [0x10]','LOAD R5, [0x20]','STORE R1, [0x20]']},{prompt:'Schedule independent work in R5.',answer:'MOV R5, 1',options:['MOV R1, 1','ADD R6, R1, R5','STORE R5, [0x20]']},{prompt:'Add into R6.',answer:'ADD R6, R1, R5',options:['ADD R5, R6, R1','ADD R6, R5, R5','SUB R6, R1, R5']},{prompt:'Store the result in R6 at 0x24.',answer:'STORE R6, [0x24]',options:['STORE R5, [0x24]','STORE R6, [0x20]','LOAD R6, [0x24]']}]
];
const memorySpeedChoices=[
 [{prompt:'Read the address for the first time.',answer:'LOAD R1, [0x10]',options:['LOAD R2, [0x10]','LOAD R1, [0x20]','STORE R1, [0x10]']}],
 [{prompt:'Make the first read.',answer:'LOAD R1, [0x10]',options:['LOAD R2, [0x10]','LOAD R1, [0x20]','STORE R1, [0x10]']},{prompt:'Read the same address again.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']}],
 [{prompt:'Read 0x10.',answer:'LOAD R1, [0x10]',options:['LOAD R2, [0x10]','LOAD R1, [0x14]','STORE R1, [0x10]']},{prompt:'Read neighboring 0x14.',answer:'LOAD R2, [0x14]',options:['LOAD R1, [0x14]','LOAD R2, [0x20]','STORE R2, [0x14]']},{prompt:'Revisit 0x10.',answer:'LOAD R3, [0x10]',options:['LOAD R3, [0x20]','LOAD R1, [0x10]','STORE R3, [0x10]']}],
 [{prompt:'Read 0x10.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']},{prompt:'Access another address.',answer:'LOAD R2, [0x20]',options:['LOAD R2, [0x10]','LOAD R1, [0x14]','STORE R2, [0x20]']},{prompt:'Return to 0x10.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']}],
 [{prompt:'Read the hot word.',answer:'LOAD R1, [0x10]',options:['LOAD R2, [0x10]','LOAD R1, [0x20]','STORE R1, [0x10]']},{prompt:'Read another word.',answer:'LOAD R2, [0x20]',options:['LOAD R2, [0x30]','LOAD R1, [0x20]','STORE R2, [0x20]']},{prompt:'Reuse the hot word.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']},{prompt:'Read a third word.',answer:'LOAD R3, [0x30]',options:['LOAD R3, [0x20]','LOAD R1, [0x30]','STORE R3, [0x30]']},{prompt:'Reuse the hot word again.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x30]','LOAD R2, [0x10]','STORE R1, [0x10]']}]
];
const capstoneChoices=[
 [{prompt:'Prepare the operand.',answer:'MOV R1, 2',options:['MOV R2, 2','MOV R1, 4','LOAD R1, [0x10]']},{prompt:'Add it to itself.',answer:'ADD R2, R1, R1',options:['ADD R1, R2, R2','SUB R2, R1, R1','ADD R2, R1, R2']}],
 [{prompt:'Prepare the value.',answer:'MOV R1, 7',options:['MOV R2, 7','MOV R1, 5','LOAD R1, [0x10]']},{prompt:'Store it at 0x10.',answer:'STORE R1, [0x10]',options:['STORE R1, [0x14]','STORE R2, [0x10]','LOAD R1, [0x10]']},{prompt:'Load it into R2.',answer:'LOAD R2, [0x10]',options:['LOAD R1, [0x10]','LOAD R2, [0x14]','STORE R2, [0x10]']}],
 memorySpeedChoices[3].map(group=>({...group,options:[...group.options]})),
 [{prompt:'Load the value from 0x20 into R1.',answer:'LOAD R1, [0x20]',options:['LOAD R1, [0x10]','LOAD R5, [0x20]','STORE R1, [0x20]']},{prompt:'While the load completes, prepare 1 in R5.',answer:'MOV R5, 1',options:['MOV R1, 1','ADD R6, R1, R5','STORE R5, [0x20]']},{prompt:'Add R1 and R5 into R6.',answer:'ADD R6, R1, R5',options:['ADD R5, R6, R1','ADD R6, R5, R5','SUB R6, R1, R5']},{prompt:'Store the result in R6 at 0x24.',answer:'STORE R6, [0x24]',options:['STORE R5, [0x24]','STORE R6, [0x20]','LOAD R6, [0x24]']}],
 [{prompt:'Start by reading the 4 stored at 0x10 into R1.',answer:'LOAD R1, [0x10]',options:['LOAD R3, [0x10]','LOAD R1, [0x14]','STORE R1, [0x10]']},{prompt:'While that miss is being serviced, prepare the target value 10 in R4.',answer:'MOV R4, 10',options:['MOV R1, 10','MOV R4, 1','STORE R4, [0x10]']},{prompt:'Read the neighboring word, 6, into R2 after the block arrives.',answer:'LOAD R2, [0x14]',options:['LOAD R1, [0x14]','LOAD R2, [0x10]','STORE R2, [0x14]']},{prompt:'Give the second load time to reach R2 with independent work.',answer:'MOV R5, 1',options:['MOV R2, 1','ADD R3, R1, R2','STORE R5, [0x10]']},{prompt:'Combine the two loaded operands in R3.',answer:'ADD R3, R1, R2',options:['ADD R2, R1, R2','SUB R3, R1, R2','ADD R3, R2, R2']},{prompt:'Preserve the computed sum at 0x18.',answer:'STORE R3, [0x18]',options:['STORE R2, [0x18]','STORE R3, [0x14]','LOAD R3, [0x18]']},{prompt:'Set the condition flag by comparing the sum with its target.',answer:'CMP R3, R4',options:['CMP R1, R2','ADD R3, R3, R4','CMP R4, R1']},{prompt:'Choose the branch that reaches cabin only when the values match.',answer:'BEQ cabin',options:['BNE cabin','BGT cabin','JMP cabin']}]
];
instructionChoices=[...foundationChoices.slice(0,5),...chapterTwoChoices,...memorySpeedChoices,foundationChoices[5],...chapterThreeChoices,...capstoneChoices];
const challengeFormats={
 0:{tag:'OUTPUT FORECAST',heading:'Predict the register result',prompts:['Which final register state meets the wake-up requirement?'],labels:[['R1 = 1','R1 = 2','R2 = 1','R1 stays unchanged']]},
 4:{tag:'BRANCH OUTCOME',heading:'Build and predict the branch'},
 9:{tag:'MEMORY CHECKPOINT',heading:'Trace the updated value'},
 14:{tag:'CACHE TRACE',heading:'Classify the memory accesses'},
 19:{tag:'HAZARD DIAGNOSIS',heading:'Diagnose the pipeline hazard'},
 24:{tag:'CPU CAPSTONE',heading:'Predict, schedule, and trace the full route'}
};
const initialChoices=instructionChoices;
Object.entries(challengeFormats).forEach(([stage,format])=>{
 const groups=initialChoices[Number(stage)];
 groups.forEach((group,index)=>{if(format.prompts?.[index])group.prompt=format.prompts[index];if(format.labels?.[index])group.displayOptions=format.labels[index]});
});
const uniqueChoicePrompts=[
 ['Which output leaves R1 holding 1?'],
 ['Put 4 in R1.','Add R1 to itself and write the result into R2.'],
 ['Put 7 in R1.','Store R1 at address 0x10.','Load address 0x10 into R2.'],
 ['Load address 0x10 into R1 for the first access.','Load address 0x10 into R1 again.'],
 ['Put 5 in R1.','Put 5 in R2.','Compare R1 with R2.','After the comparison, branch to cabin only if the values are equal.'],
 ['Load address 0x20 into R1.'],
 ['Put 6 in R3.','Store R3 at address 0x24.','Load address 0x24 into R4.'],
 ['Load address 0x10 into R1.','Load neighboring address 0x14 into R2.'],
 ['Load address 0x10 into R1.','Load address 0x20 into R2.','Read address 0x10 into R1 again.'],
 ['Put 3 in R1.','Store R1 at address 0x14.','Load address 0x14 into R2.','Add R1 and R2 into R3.'],
 ['Read address 0x10 into R1 for its first access.'],
 ['Read address 0x10 into R1 for its first access.','Read address 0x10 into R1 again.'],
 ['Read address 0x10 into R1.','Read neighboring address 0x14 into R2.','Read address 0x10 into R3.'],
 ['Read address 0x10 into R1.','Read address 0x20 into R2.','Read address 0x10 into R1 again.'],
 ['Read address 0x10 into R1.','Read address 0x20 into R2.','Read address 0x10 into R1 again.','Read address 0x30 into R3.','Read address 0x10 into R1 a third time.'],
 ['Load address 0x10 into R1.','Insert a NOP directly after the load.','Add R1 and R3 into R2 after the NOP.','Store R2 at address 0x14.'],
 ['Put 2 in R1.','Put 3 in R2.','Add R1 and R2 into R3.'],
 ['Put 4 in R1.','Add R1 to itself and write the result into R2.'],
 ['Put 5 in R1.','Put 5 in R2.','Compare R1 with R2.','After the comparison, branch to cabin only if the values are equal.'],
 ['Load address 0x20 into R1.','While the load completes, put 1 in R5.','Add R1 and R5 into R6.','Store R6 at address 0x24.'],
 ['Put 2 in R1.','Add R1 to itself and write the result into R2.'],
 ['Put 7 in R1.','Store R1 at address 0x10.','Load address 0x10 into R2.'],
 ['Read address 0x10 into R1.','Read address 0x20 into R2.','Read address 0x10 into R1 again.'],
 ['Load address 0x20 into R1.','While the load completes, put 1 in R5.','Add R1 and R5 into R6.','Store R6 at address 0x24.'],
 ['Load address 0x10 into R1.','Load address 0x14 into R2.','Set R4 to 1 as independent work after both loads.','Add R1 and R2 into R3.','Store R3 at address 0x18.']
];
const learnerQuestions=[
 ['Which final register state meets the wake-up requirement?'],
 ['What value must be ready before R2 can hold twice that amount?','Which operation would produce that doubled result in R2?'],
 ['Which choice creates the starting value in R1?','Which choice saves that value at the address named in the goal?','How can the saved value reach R2?'],
 ['How should the first access establish a cache entry for this address?','Which later access would test whether that entry is reused?'],
 ['What first operand does this comparison need?','Which second assignment would make the operands equal?','Which instruction records how the operands compare?','Which branch follows the equal result toward the cabin?'],
 ['Which read would retrieve the requested word into its destination register?'],
 ['What instruction creates the value that must be saved?','Which memory location should receive that value?','How can the saved word be brought back to the requested register?'],
 ['Which first read establishes the memory block?','What neighboring access would test spatial locality?'],
 ['Which access starts the cache trail?','What detour would make the later reuse observable?','How can the processor check whether the original block remains available?'],
 ['Which operation establishes the value that will be updated?','What action changes the contents of the target location?','How can the processor retrieve the updated word?','Which ALU result should be written to R3?'],
 ['The cache begins empty. Which read would cause its first lookup to miss?'],
 ['Which access fills the initially empty cache?','What later request would test reuse of that same word?'],
 ['Which access begins the block fetch?','How can the CPU test whether the neighboring word arrived with it?','Which later read confirms the first word is still cached?'],
 ['Which request establishes the first cache entry?','What different block should be accessed next?','How can the CPU test whether the first block survived the detour?'],
 ['Which address begins the trace?','What second address creates a detour?','Which request tests reuse after that detour?','What third address extends the trace?','How can the final request test continued reuse of the first address?'],
 ['Which read supplies the R1 value needed by the later calculation?','What can occupy the following pipeline slot without using the unavailable R1 value?','Which operation combines the loaded R1 value and the existing R3 value?','Where should the calculated R2 value be saved?'],
 ['Which initial register state supplies the first ALU input?','What supplies the second ALU input?','What operation creates the requested combined result?'],
 ['Which starting value lets the immediate ALU operation reach the target?','How can the ALU use that value to form the requested output?'],
 ['Which value should the first setup place in R1 for this comparison?','What should R2 contain to match R1?','How does the CPU set condition flags from these inputs?','Which branch responds to the equal flag by taking its path?'],
 ['Which read supplies the value used by the later calculation?','What independent operation can keep another pipeline stage busy?','Which calculation combines the loaded and prepared values?','Where should the completed result be written?'],
 ['Which register value is needed as the ALU input?','How can the ALU turn that input into the requested result?'],
 ['What prepares the value before it leaves the CPU?','Which operation preserves it at the target address?','How can that saved word return to a register?'],
 ['Which access begins the cache trail?','What detour should occur before returning?','Which access checks whether the first word is still cached?'],
 ['Which read supplies the operand?','What independent work can proceed while memory responds?','Which ALU operation combines the two available values?','How can the computed result reach the requested memory location?'],
 ['What operation brings the word stored at 0x10 into R1?','How can the target value be prepared while the first cache miss is serviced?','What operation brings the neighboring word at 0x14 into R2?','What independent instruction gives the second load time to finish before the ALU reads R2?','How can the ALU combine R1 and R2 into R3?','How is the computed result preserved at 0x18?','How can the processor set the equality flag for the sum and target?','Which branch uses that equality flag to reach cabin?']
];
instructionChoices.forEach((groups,stage)=>groups.forEach((group,step)=>{group.prompt=learnerQuestions[stage][step]}));
// Focus each stage on its execution choices and a separate reasoning check.
const sequenceTrials={};
const checkpointChallenges={
 0:{title:'RESULT FORECAST',questions:[{prompt:'After the instruction runs, which register state should appear?',choices:['R1 = 1','R1 = 2','R2 = 1','R1 unchanged'],answer:0,explanation:'MOV copies the immediate value 1 into its destination, R1.'}]},
 1:{title:'ALU FORECAST',questions:[{prompt:'If R1 holds 4, what value does ADD write to R2?',choices:['4','8','16'],answer:1,explanation:'ADD reads R1 twice, so the ALU computes 4 + 4 = 8.'}]},
 2:{title:'MEMORY FORECAST',questions:[{prompt:'After storing 7 at 0x10 and loading that address into R2, what does R2 hold?',choices:['0','7','10','Unknown'],answer:1,explanation:'STORE writes 7 to address 0x10; LOAD reads that same word into R2.'}]},
 3:{title:'CACHE FORECAST',questions:[{prompt:'With an initially empty cache, what happens on the first and repeated reads of 0x10?',choices:['MISS → HIT','HIT → MISS','MISS → MISS'],answer:0,explanation:'The first access fetches the block; the later read reuses the cached copy.'}]},
 4:{title:'BRANCH FORECAST',questions:[{prompt:'CMP finds equal values. What happens when BEQ executes?',choices:['It takes the cabin path','It falls through','It takes cabin only when values differ'],answer:0,explanation:'CMP sets the equal flag. BEQ branches when that flag is set.'}]},
 5:{title:'MEMORY FORECAST',questions:[{prompt:'The trace shows 9 stored at 0x20. After LOAD R1, [0x20], what is R1?',choices:['4','9','20','Unchanged'],answer:1,explanation:'A load uses the bracketed address to choose a memory word; the value 9 is copied into R1.'}]},
 6:{title:'ROUND-TRIP FORECAST',questions:[{prompt:'After storing 6 at 0x24 and loading that address into R4, what is in R4?',choices:['0','4','6','24'],answer:2,explanation:'The load reads the value most recently written to the same address.'}]},
 7:{title:'REGISTER FORECAST',questions:[{prompt:'The word at 0x14 is loaded by the second read. Which register receives it?',choices:['R1','R2','R3','R4'],answer:1,explanation:'In LOAD R2, [0x14], the register after LOAD is the destination.'}]},
 8:{title:'CACHE TRACE',questions:[{prompt:'Starting with an empty cache, what is the result of accesses 0x10, 0x20, then 0x10?',choices:['MISS → MISS → HIT','MISS → HIT → MISS','HIT → MISS → HIT'],answer:0,explanation:'The first two addresses are different blocks in this model; the final access reuses the cached 0x10 block.'}]},
 9:{title:'MEMORY RESULT',questions:[{prompt:'After storing 3, loading it back, and adding the two register values, what is R3?',choices:['3','6','9','Unchanged'],answer:1,explanation:'R1 remains 3 and the load puts 3 in R2, so the ALU computes 3 + 3 = 6.'}]},
 10:{title:'CACHE CHECK',questions:[{prompt:'The cache begins empty. What happens on the first read of 0x10?',choices:['MISS','HIT'],answer:0,explanation:'No block is cached yet, so the CPU must fetch it from memory.'}]},
 11:{title:'CACHE CHECK',questions:[{prompt:'What happens on the first read of 0x10?',choices:['MISS','HIT'],answer:0,explanation:'The initially empty cache does not contain this block.'},{prompt:'What happens when 0x10 is read again after the fill?',choices:['MISS','HIT'],answer:1,explanation:'The first read filled the cache, so the repeated address hits.'}]},
 12:{title:'SPATIAL LOCALITY',questions:[{prompt:'What happens on the first read of 0x10?',choices:['MISS','HIT'],answer:0,explanation:'The cache begins empty.'},{prompt:'After that block has finished loading, what happens on the neighboring read at 0x14?',choices:['MISS','HIT'],answer:1,explanation:'The model fetches 0x10 and 0x14 in the same block; the trace waits for the fill before issuing the neighbor read.'},{prompt:'What happens on the later read of 0x10?',choices:['MISS','HIT'],answer:1,explanation:'The same filled block still contains 0x10.'}]},
 13:{title:'CACHE TRACE',questions:[{prompt:'First access to 0x10?',choices:['MISS','HIT'],answer:0,explanation:'The cache starts empty.'},{prompt:'Access to the different block at 0x20?',choices:['MISS','HIT'],answer:0,explanation:'The 0x10 block does not contain 0x20.'},{prompt:'Return to 0x10 after both fills?',choices:['MISS','HIT'],answer:1,explanation:'This simplified cache retains the 0x10 block while the other block is accessed.'}]},
 14:{title:'CACHE TRACE',questions:[{prompt:'First read of 0x10?',choices:['MISS','HIT'],answer:0,explanation:'The cache begins empty.'},{prompt:'Read of the separate block at 0x20?',choices:['MISS','HIT'],answer:0,explanation:'The requested block is not present.'},{prompt:'Return to 0x10?',choices:['MISS','HIT'],answer:1,explanation:'The 0x10 block remains cached.'},{prompt:'Read of the separate block at 0x30?',choices:['MISS','HIT'],answer:0,explanation:'The 0x30 block has not yet been read.'},{prompt:'Final read of 0x10?',choices:['MISS','HIT'],answer:1,explanation:'The simplified cache retains the earlier 0x10 block.'}]},
 15:{title:'DEPENDENCY CHECK',questions:[{prompt:'Why does the trace place NOP between LOAD and ADD?',choices:['R1 must arrive before ADD uses it','NOP changes the value in R1','ADD should execute before the load'],answer:0,explanation:'LOAD creates R1. Without enough time or forwarding, the dependent ADD must wait; NOP occupies a pipeline slot.'}]},
 16:{title:'ALU FORECAST',questions:[{prompt:'The registers begin empty. After setting R1 to 2 and R2 to 3, what does ADD place in R3?',choices:['2','3','5','6'],answer:2,explanation:'ADD combines both source registers: 2 + 3 = 5.'}]},
 17:{title:'FORWARDING CHECK',questions:[{prompt:'MOV creates 4 in R1 immediately before ADD reads it. What is R2?',choices:['4','8','16'],answer:1,explanation:'Forwarding supplies the fresh R1 result to the ALU; ADD computes 4 + 4 = 8 without waiting for register writeback.'}]},
 18:{title:'BRANCH FORECAST',questions:[{prompt:'R1 and R2 both contain 5. What does CMP set, and what does BEQ do?',choices:['Equal flag set; branch taken','Equal flag clear; branch taken','Equal flag set; branch falls through'],answer:0,explanation:'CMP finds equal operands and sets the equal flag. BEQ takes its target when that flag is set.'}]},
 19:{title:'HAZARD DIAGNOSIS',questions:[{prompt:'Why can MOV R5, 1 run between the load and the ADD?',choices:['It is independent of R1, so the load can advance','It changes the value being loaded into R1','It makes the ADD run before the load'],answer:0,explanation:'MOV writes R5 and does not need the pending R1 value, so it fills a slot while the load progresses.'},{prompt:'What pipeline problem does this spacing avoid?',choices:['A load-use RAW stall','A cache hit','A branch flush'],answer:0,explanation:'The dependent ADD reads R1 after independent work gives LOAD time to produce it, avoiding the immediate load-use stall.'}]},
 20:{title:'ALU FORECAST',questions:[{prompt:'If R1 holds 2, what value does the self-add place in R2?',choices:['2','4','8'],answer:1,explanation:'The ALU adds 2 + 2 and writes 4 to R2.'}]},
 21:{title:'MEMORY FORECAST',questions:[{prompt:'After 7 is stored at 0x10 and loaded into R2, what does R2 hold?',choices:['0','7','10'],answer:1,explanation:'The load retrieves the word saved at the same address.'}]},
 22:{title:'CACHE FORECAST',questions:[{prompt:'What pattern do accesses 0x10, 0x20, 0x10 produce in the simplified cache?',choices:['MISS → MISS → HIT','MISS → HIT → MISS','HIT → MISS → HIT'],answer:0,explanation:'The first two accesses fetch separate blocks. The last access reuses the retained 0x10 block.'}]},
 23:{title:'PIPELINE FORECAST',questions:[{prompt:'The load returns 5 and independent work sets R5 to 1. What does the ADD store in R6?',choices:['5','6','10'],answer:1,explanation:'The ALU adds the loaded 5 and the prepared 1, producing 6.'},{prompt:'Why is independent work placed between LOAD and ADD?',choices:['It gives the loaded value time to arrive','It changes memory address 0x20','It forces ADD to run before LOAD'],answer:0,explanation:'The intervening MOV does not depend on R1, so the load can progress before ADD needs R1.'}]},
 24:{title:'CAPSTONE FORECAST',questions:[{prompt:'After the first miss has filled the block, how do reads at 0x10 and neighboring 0x14 resolve?',choices:['MISS → HIT','HIT → MISS','MISS → MISS','HIT → HIT'],answer:0,explanation:'The first access fetches the shared block. The trace holds the neighboring request until the fill completes, so 0x14 hits.'},{prompt:'What independent work is scheduled after the second load before ADD?',choices:['MOV R5, 1','Another LOAD R2, [0x14]','STORE R3, [0x18]'],answer:0,explanation:'MOV R5, 1 does not use R2, giving the second load time to deliver its value before ADD.'},{prompt:'What value is written to memory at 0x18?',choices:['4','6','10','14'],answer:2,explanation:'The loaded values are 4 and 6, so ADD produces 10 and STORE writes 10 at 0x18.'},{prompt:'After CMP compares the sum with 10, what does BEQ do?',choices:['Take cabin because the values match','Fall through even though the values match','Take cabin because the values differ'],answer:0,explanation:'R3 and R4 both hold 10. CMP sets equality and BEQ takes the cabin path.'}]}
};
function accessChoiceLabel(instruction){
 const line=instruction.toUpperCase(),load=line.match(/^LOAD\s+(R\d+)\s*,\s*(\[0X[\dA-F]+\])$/),store=line.match(/^STORE\s+(R\d+)\s*,\s*(\[0X[\dA-F]+\])$/);
 if(load)return `READ ${load[2]} → ${load[1]}`;
 if(store)return `WRITE ${store[1]} → ${store[2]}`;
 return line;
}
instructionChoices.forEach((groups,stage)=>{if(stage>=10&&stage<=14)groups.forEach(group=>{group.displayOptions=[group.answer,...group.options].map(accessChoiceLabel)})});
let sequenceOrder=[];
let selectedChoices = [];
let activeOptions = [];
let activeLabels = [];
let checkpointResponses=[];
let failedAttempts = 0;
let hintsUsed = 0;
let audioContext = null;
let musicGain = null;
let effectsGain = null;
let soundOn = true;
let musicStep = 0;
let musicTimer = null;
let musicBuses = [];
let activeMusicChapter = null;
const chapterMusic = [
 {voice:'sine',cutoff:1500,decay:.62,chords:[[261.63,329.63,392],[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66]],melody:[392,440,523.25,440,392,329.63,349.23,392]},
 {voice:'triangle',cutoff:1900,decay:.52,chords:[[293.66,369.99,440],[246.94,293.66,369.99],[196,246.94,293.66],[220,293.66,369.99]],melody:[440,587.33,493.88,369.99,440,493.88,587.33,493.88]},
 {voice:'sine',cutoff:2300,decay:.48,chords:[[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66],[164.81,196,246.94]],melody:[659.25,523.25,587.33,783.99,659.25,587.33,523.25,440]},
 {voice:'triangle',cutoff:1250,decay:.55,chords:[[164.81,196,246.94],[146.83,174.61,220],[130.81,164.81,196],[146.83,185,220]],melody:[329.63,329.63,392,349.23,293.66,293.66,349.23,392]},
 {voice:'sine',cutoff:1750,decay:.68,chords:[[196,246.94,329.63],[164.81,220,293.66],[174.61,220,261.63],[196,246.94,293.66]],melody:[392,523.25,659.25,587.33,440,523.25,392,329.63]}
];

function changeMusicTheme(chapter){
 const next=Math.max(0,Math.min(chapterMusic.length-1,chapter));
 if(activeMusicChapter===next)return;
 if(audioContext&&musicBuses.length){
  const now=audioContext.currentTime,fade=2.8;
  try{musicBuses.forEach((bank,index)=>{const gain=bank.gain.gain;gain.cancelScheduledValues(now);gain.setValueAtTime(gain.value,now);gain.linearRampToValueAtTime(index===next?1:0,now+fade)})}catch(error){console.warn('Chapter music fade was skipped.',error)}
 }
 activeMusicChapter=next;musicStep=0;
}

function ensureAudio(){
 const AudioContextClass=window.AudioContext||window.webkitAudioContext;
 if(!AudioContextClass)return false;
 if(audioContext)return true;
 audioContext=new AudioContextClass();
 const master=audioContext.createGain(); master.gain.value=.72; master.connect(audioContext.destination);
 musicGain=audioContext.createGain(); musicGain.gain.value=0; musicGain.connect(master);
 effectsGain=audioContext.createGain(); effectsGain.gain.value=.55; effectsGain.connect(master);
 musicBuses=chapterMusic.map((theme,index)=>{
   const bus=audioContext.createGain(),filter=audioContext.createBiquadFilter();
   bus.gain.value=index===currentChapter?1:0;bus.connect(musicGain);filter.type='lowpass';filter.frequency.value=theme.cutoff;filter.connect(bus);
   theme.chords[0].forEach((frequency,voice)=>{
     const oscillator=audioContext.createOscillator(),level=audioContext.createGain();
     oscillator.type=voice===0?'triangle':'sine';oscillator.frequency.value=frequency;oscillator.detune.value=voice===1?2:-2;
     level.gain.value=voice===0?.012:.006;oscillator.connect(level);level.connect(filter);oscillator.start();
     (theme.oscillators||= []).push(oscillator);
   });
   return {gain:bus,filter};
 });
 activeMusicChapter=currentChapter;
 musicTimer=window.setInterval(tickMusic,950);
 tickMusic();
 return true;
}
function tickMusic(){
 if(!audioContext||audioContext.state!=='running'||!soundOn)return;
 const now=audioContext.currentTime,themeIndex=activeMusicChapter??currentChapter,theme=chapterMusic[themeIndex],bank=musicBuses[themeIndex],chordIndex=Math.floor(musicStep/4)%theme.chords.length;
 if(musicStep%4===0){
   const chord=theme.chords[chordIndex];
   theme.oscillators.forEach((oscillator,index)=>oscillator.frequency.setTargetAtTime(chord[index],now,1.8));
 }
 const frequency=theme.melody[musicStep%theme.melody.length];
 const oscillator=audioContext.createOscillator(), envelope=audioContext.createGain(), filter=audioContext.createBiquadFilter();
 oscillator.type=theme.voice; oscillator.frequency.value=frequency;
 filter.type='lowpass'; filter.frequency.value=theme.cutoff;
 envelope.gain.setValueAtTime(.0001,now); envelope.gain.exponentialRampToValueAtTime(.075,now+.035); envelope.gain.exponentialRampToValueAtTime(.0001,now+theme.decay);
 oscillator.connect(filter); filter.connect(envelope); envelope.connect(bank.gain); oscillator.start(now); oscillator.stop(now+theme.decay+.05);
 musicStep++;
}

function setSound(enabled){
 soundOn=enabled;
 const button=$('sound-toggle');
 if(enabled&&ensureAudio()){
   audioContext.resume().then(()=>{
     if(!soundOn)return;
     musicGain.gain.setTargetAtTime(.42,audioContext.currentTime,.8);
     $('sound-label').textContent='Sound on';
   }).catch(()=>{$('sound-label').textContent='Tap for sound'});
   if(audioContext.state!=='running')$('sound-label').textContent='Tap for sound';
 }else if(!enabled&&audioContext){
   musicGain.gain.setTargetAtTime(0,audioContext.currentTime,.25);
 }
 button?.setAttribute('aria-pressed',String(soundOn));
 button?.setAttribute('aria-label',soundOn?'Turn sound off':'Turn sound on');
 if(!soundOn)$('sound-label').textContent='Sound off';
}
function playSound(kind){
 if(!soundOn||!audioContext||audioContext.state!=='running')return;
 const notes={select:[587.33],run:[392,523],success:[523.25,659.25,783.99],error:[220,196]};
 (notes[kind]||[]).forEach((frequency,index)=>{
   const oscillator=audioContext.createOscillator(),gain=audioContext.createGain(),start=audioContext.currentTime+index*.11;
   oscillator.type=kind==='error'?'triangle':'sine'; oscillator.frequency.setValueAtTime(frequency,start);
   gain.gain.setValueAtTime(.0001,start); gain.gain.exponentialRampToValueAtTime(kind==='success'?.055:.026,start+.04);
   gain.gain.exponentialRampToValueAtTime(.0001,start+.32); oscillator.connect(gain); gain.connect(effectsGain);
   oscillator.start(start); oscillator.stop(start+.34);
 });
}

function loadProgress(){
 try{
  const p=JSON.parse(localStorage.getItem(storeKey));
  if(p?.version===5&&Array.isArray(p.completedByChapter)){
   const completedByChapter=Array.from({length:5},(_,i)=>Math.max(0,Math.min(5,p.completedByChapter[i]||0)));
   const artifacts=Array.isArray(p.artifacts)?p.artifacts.filter(i=>Number.isInteger(i)&&i>=0&&i<5):completedByChapter.map((count,i)=>count===5?i:-1).filter(i=>i>=0);
   return {completedByChapter,unlockedChapters:Math.max(1,Math.min(5,p.unlockedChapters||1)),currentChapter:Math.max(0,Math.min(4,p.currentChapter||0)),markers:p.markers||{},starsByStage:Array.from({length:levels.length},(_,i)=>Math.max(0,Math.min(3,Number(p.starsByStage?.[i])||0))),artifacts:[...new Set(artifacts)]};
  }
  const legacy=Math.max(0,Math.min(6,p?.completed||0));
  const completedByChapter=[Math.min(5,legacy),0,0,0,0];
  return {completedByChapter,unlockedChapters:legacy>=5?2:1,currentChapter:0,markers:{},starsByStage:Array(levels.length).fill(0),artifacts:legacy>=5?[0]:[]};
 }catch{return {completedByChapter:[0,0,0,0,0],unlockedChapters:1,currentChapter:0,markers:{},starsByStage:Array(levels.length).fill(0),artifacts:[]}}
}
function saveProgress(){progress.currentChapter=currentChapter;localStorage.setItem(storeKey,JSON.stringify({...progress,version:5}));}
function awardMarker(stage,name){progress.markers||={};progress.markers[stage]=[...new Set([...(progress.markers[stage]||[]),name])];saveProgress()}
function totalStars(){return (progress.starsByStage||[]).reduce((sum,value)=>sum+(Number(value)||0),0)}
function renderWorldScore(){const relics=progress.artifacts?.length||0;$('world-score').textContent=`★ ${totalStars()}/75 · Relics ${relics}/5`; $('world-score').setAttribute('aria-label',`View relic collection. ${relics} of 5 relics recovered.`)}
function renderRelicCollection(){
 $('relic-list').innerHTML=chapterInfo.map((chapter,index)=>{const found=progress.artifacts?.includes(index);return `<article class="relic-card ${found?'collected':'uncollected'}"><span class="relic-card-icon" aria-hidden="true">${chapter.artifact.icon}</span><span><b>${chapter.artifact.name}</b><small>${chapter.title}</small></span><p>${chapter.artifact.description}</p><strong>${found?'Recovered':'Not recovered'}</strong></article>`}).join('');
}
function referenceCycles(stage){return Math.max(...traces[stage].rows.map(row=>row.cells.length))}
function missionRules(stage){return {budget:instructionChoices[stage].length,cycleTarget:referenceCycles(stage)}}
function estimatedCycles(stage,instructionCount){return referenceCycles(stage)+instructionCount-traces[stage].rows.length}
function clearRunScore(){ $('run-score').textContent=''; }

// --- Execution traces -------------------------------------------------------
// One row per instruction. `cells` lists what it does in cycle 1, 2, 3...
// IF ID EX MEM WB = normal stage, MISS = waiting on main memory,
// HOLD = stalled behind that miss, BUBBLE:xx = a NOP, FLUSH = discarded.
// `writes` are state changes that become visible in a given cycle.
const pipe = (start, stages=['IF','ID','EX','MEM','WB']) => [...Array(start).fill(''), ...stages];
let traces = [
  {rows:[{op:'MOV R1, 1',cells:pipe(0)}],
   init:{reg:{R1:'—'}}, writes:[[5,'reg','R1','1']],
   note:'One instruction passes through all five stages. R1 changes at writeback.'},
  {rows:[{op:'MOV R1, 4',cells:pipe(0)},{op:'ADD R2, R1, R1',cells:pipe(1)}],
   init:{reg:{R1:'—',R2:'—'},extra:{'ALU':'idle'}}, extraTitle:'ALU', writes:[[4,'extra','ALU','4 + 4'],[5,'reg','R1','4'],[6,'reg','R2','8']],
   note:'ADD needs R1 before MOV has written it back. Forwarding sends the 4 straight to the ALU, so there is no stall.'},
  {rows:[{op:'MOV R1, 7',cells:pipe(0)},{op:'STORE R1, [0x10]',cells:pipe(1)},{op:'LOAD R2, [0x10]',cells:pipe(2)}],
   init:{reg:{R1:'—',R2:'—'},mem:{'0x10':'—'}}, writes:[[5,'reg','R1','7'],[5,'mem','0x10','7'],[7,'reg','R2','7']],
   note:'STORE writes memory in its MEM stage. LOAD reads the same address one cycle later.'},
  {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R1, [0x10]',cells:pipe(1,['IF','ID','EX','HOLD','HOLD','MEM','WB'])}],
   init:{reg:{R1:'—'},mem:{'0x10':'x'},extra:{'0x10':'empty'}}, extraTitle:'Cache', writes:[[4,'extra','0x10','miss'],[6,'extra','0x10','x'],[7,'reg','R1','x'],[7,'extra','0x10','hit: x'],[8,'reg','R1','x']],
   note:'x is the value already in memory. The two extra miss cycles are illustrative; real miss penalties are much longer.'},
  {rows:[{op:'MOV R1, 5',cells:pipe(0)},{op:'MOV R2, 5',cells:pipe(1)},{op:'CMP R1, R2',cells:pipe(2)},{op:'BEQ cabin',cells:pipe(3)},{op:'wrong path 1',cells:pipe(4,['IF','ID','FLUSH'])},{op:'wrong path 2',cells:pipe(5,['IF','FLUSH'])},{op:'cabin: (target)',cells:pipe(6)}],
   init:{reg:{R1:'—',R2:'—'},extra:{Z:'—'}}, extraTitle:'Flags', writes:[[5,'reg','R1','5'],[5,'extra','Z','1'],[6,'reg','R2','5']],
   note:'This model resolves the branch in EX, so the two instructions fetched after BEQ are flushed.'},
  {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0)},{op:'NOP',cells:pipe(1,['IF','ID','BUBBLE:EX','BUBBLE:MEM','BUBBLE:WB'])},{op:'ADD R2, R1, R3',cells:pipe(2)},{op:'STORE R2, [0x14]',cells:pipe(3)}],
   init:{reg:{R1:'—',R2:'—',R3:'y'},mem:{'0x10':'x','0x14':'—'},extra:{'R1 to ALU':'waiting'}}, extraTitle:'Forwarding', writes:[[5,'reg','R1','x'],[5,'extra','R1 to ALU','forwarded'],[7,'reg','R2','x+y'],[7,'mem','0x14','x+y']],
   note:'x and y are values that already exist. With forwarding, one NOP is enough for LOAD to pass x to ADD.'},
];
const foundationTraces=traces;
const chapterTwoTraces=[
 {rows:[{op:'LOAD R1, [0x20]',cells:pipe(0)}],init:{reg:{R1:'—'},mem:{'0x10':'4','0x20':'9'}},writes:[[5,'reg','R1','9']],note:'The address 0x20 selects one word in memory. Its value is written to R1.'},
 {rows:[{op:'MOV R3, 6',cells:pipe(0)},{op:'STORE R3, [0x24]',cells:pipe(1)},{op:'LOAD R4, [0x24]',cells:pipe(2)}],init:{reg:{R3:'—',R4:'—'},mem:{'0x24':'2'}},writes:[[5,'reg','R3','6'],[6,'mem','0x24','6'],[7,'reg','R4','6']],note:'R3 is stored at 0x24, then the memory read returns 6 into R4.'},
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0)},{op:'LOAD R2, [0x14]',cells:pipe(1)}],init:{reg:{R1:'—',R2:'—'},mem:{'0x10':'A','0x14':'B'}},writes:[[5,'reg','R1','A'],[6,'reg','R2','B']],note:'The CPU read neighboring words into separate registers.'},
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R2, [0x20]',cells:pipe(1,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R1, [0x10]',cells:pipe(2,['IF','ID','EX','HOLD','HOLD','MEM','WB'])}],init:{reg:{R1:'—',R2:'—'},mem:{'0x10':'A','0x20':'B'},extra:{'Cache':'empty'}},extraTitle:'Cache',writes:[[4,'extra','Cache','0x10 miss'],[6,'reg','R1','A'],[7,'extra','Cache','0x20 miss'],[8,'reg','R2','B'],[9,'extra','Cache','0x10 hit'],[10,'reg','R1','A']],note:'The third access reuses address 0x10. The cached copy avoids a main-memory trip.'},
 {rows:[{op:'MOV R1, 3',cells:pipe(0)},{op:'STORE R1, [0x14]',cells:pipe(1)},{op:'LOAD R2, [0x14]',cells:pipe(2)},{op:'ADD R3, R1, R2',cells:pipe(3)}],init:{reg:{R1:'—',R2:'—',R3:'—'},mem:{'0x14':'8'},extra:{'ALU':'idle'}},extraTitle:'ALU',writes:[[5,'reg','R1','3'],[6,'mem','0x14','3'],[7,'reg','R2','3'],[7,'extra','ALU','3 + 3'],[8,'reg','R3','6']],note:'The new value replaces the old word at 0x14, is read back, then added to the original register value.'}
];
const chapterThreeTraces=[
 {rows:[{op:'MOV R1, 2',cells:pipe(0)},{op:'MOV R2, 3',cells:pipe(1)},{op:'ADD R3, R1, R2',cells:pipe(2)}],init:{reg:{R1:'—',R2:'—',R3:'—'},extra:{'ALU':'idle'}},extraTitle:'ALU',writes:[[5,'reg','R1','2'],[6,'reg','R2','3'],[6,'extra','ALU','2 + 3'],[7,'reg','R3','5']],note:'Independent instructions overlap in the pipeline while the ALU combines the two register values.'},
 {rows:[{op:'MOV R1, 4',cells:pipe(0)},{op:'ADD R2, R1, R1',cells:pipe(1)}],init:{reg:{R1:'—',R2:'—'},extra:{'Forwarding':'idle'}},extraTitle:'Forwarding',writes:[[4,'extra','Forwarding','R1 → ALU'],[5,'reg','R1','4'],[6,'reg','R2','8']],note:'Forwarding supplies the result to ADD before MOV writes it back.'},
 foundationTraces[4],
 {rows:[{op:'LOAD R1, [0x20]',cells:pipe(0)},{op:'MOV R5, 1',cells:pipe(1)},{op:'ADD R6, R1, R5',cells:pipe(2)},{op:'STORE R6, [0x24]',cells:pipe(3)}],init:{reg:{R1:'—',R5:'—',R6:'—'},mem:{'0x20':'5','0x24':'—'},extra:{'Schedule':'ready'}},extraTitle:'Schedule',writes:[[5,'reg','R1','5'],[6,'reg','R5','1'],[7,'reg','R6','6'],[7,'mem','0x24','6']],note:'Independent MOV R5, 1 runs while LOAD fetches 5 from 0x20. ADD writes 6 to R6, then STORE delivers it to 0x24.'},
];
traces=[...foundationTraces.slice(0,5),...chapterTwoTraces,foundationTraces[5],...chapterThreeTraces];
const memorySpeedTraces=[
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0,['IF','ID','EX','MISS','MISS','MEM','WB'])}],init:{reg:{R1:'—'},mem:{'0x10':'A'},extra:{'Cache':'empty'}},extraTitle:'Cache',writes:[[4,'extra','Cache','miss'],[6,'extra','Cache','0x10 = A'],[7,'reg','R1','A']],note:'The first access misses, so the word is fetched from RAM and copied into cache.'},
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R1, [0x10]',cells:pipe(1,['IF','ID','EX','HOLD','HOLD','MEM','WB'])}],init:{reg:{R1:'—'},mem:{'0x10':'A'},extra:{'Cache':'empty'}},extraTitle:'Cache',writes:[[4,'extra','Cache','miss'],[6,'extra','Cache','0x10 = A'],[8,'extra','Cache','hit'],[9,'reg','R1','A']],note:'The first load fills cache. The second load finds the same word there.'},
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R2, [0x14]',cells:pipe(1,['IF','ID','EX','HOLD','HOLD','MEM','WB'])},{op:'LOAD R3, [0x10]',cells:pipe(2,['IF','ID','EX','HOLD','HOLD','MEM','WB'])}],init:{reg:{R1:'—',R2:'—',R3:'—'},mem:{'0x10':'A','0x14':'B'},extra:{'Cache block':'empty'}},extraTitle:'Cache',writes:[[4,'extra','Cache block','miss · fetching 0x10–0x14'],[6,'extra','Cache block','both words cached; 0x14 hit'],[6,'reg','R2','B'],[7,'reg','R1','A'],[7,'extra','Cache block','0x10 hit'],[7,'reg','R3','A']],note:'The first access to 0x10 misses; its neighbor at 0x14 and the repeat access to 0x10 hit in the same cache block.'},
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R2, [0x20]',cells:pipe(1,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R1, [0x10]',cells:pipe(2)}],init:{reg:{R1:'—',R2:'—'},mem:{'0x10':'A','0x20':'B'},extra:{'Cache':'empty'}},extraTitle:'Cache',writes:[[4,'extra','Cache','0x10 miss'],[7,'extra','Cache','0x20 miss · 0x10 retained'],[9,'extra','Cache','0x10 hit'],[10,'reg','R1','A']],note:'The 0x10 block remains cached while 0x20 is accessed, so the return to 0x10 hits.'},
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R2, [0x20]',cells:pipe(1,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R1, [0x10]',cells:pipe(2)},{op:'LOAD R3, [0x30]',cells:pipe(3,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R1, [0x10]',cells:pipe(4)}],init:{reg:{R1:'—',R2:'—',R3:'—'},mem:{'0x10':'A','0x20':'B','0x30':'C'},extra:{'Cache':'empty'}},extraTitle:'Cache',writes:[[4,'extra','Cache','0x10 miss'],[8,'extra','Cache','0x10 hit'],[10,'extra','Cache','0x30 miss · 0x10 retained'],[12,'extra','Cache','0x10 hit'],[13,'reg','R1','A']],note:'The first 0x10 access misses; both later accesses hit because the simplified cache retains the block.'}
];
const capstoneTraces=[
 {rows:[{op:'MOV R1, 2',cells:pipe(0)},{op:'ADD R2, R1, R1',cells:pipe(1)}],init:{reg:{R1:'—',R2:'—'},extra:{'ALU':'idle'}},extraTitle:'ALU',writes:[[5,'reg','R1','2'],[5,'extra','ALU','2 + 2'],[6,'reg','R2','4']],note:'MOV places 2 in R1; the ALU adds it to itself and writes 4 to R2.'},
 {rows:[{op:'MOV R1, 7',cells:pipe(0)},{op:'STORE R1, [0x10]',cells:pipe(1)},{op:'LOAD R2, [0x10]',cells:pipe(2)}],init:{reg:{R1:'—',R2:'—'},mem:{'0x10':'4'}},writes:[[5,'reg','R1','7'],[6,'mem','0x10','7'],[7,'reg','R2','7']],note:'The store writes 7 at 0x10; the later load returns it to R2.'},
 memorySpeedTraces[3],
 {rows:[{op:'LOAD R1, [0x20]',cells:pipe(0)},{op:'MOV R5, 1',cells:pipe(1)},{op:'ADD R6, R1, R5',cells:pipe(2)},{op:'STORE R6, [0x24]',cells:pipe(3)}],init:{reg:{R1:'—',R5:'—',R6:'—'},mem:{'0x20':'5','0x24':'—'},extra:{'Schedule':'ready'}},extraTitle:'Schedule',writes:[[5,'reg','R1','5'],[6,'reg','R5','1'],[7,'reg','R6','6'],[7,'mem','0x24','6']],note:'Independent MOV R5, 1 runs while LOAD fetches 5 from 0x20. ADD writes 6 to R6, then STORE delivers it to 0x24.'},
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'MOV R4, 10',cells:pipe(1)},{op:'LOAD R2, [0x14]',cells:pipe(2,['IF','ID','EX','HOLD','HOLD','MEM','WB'])},{op:'MOV R5, 1',cells:pipe(3)},{op:'ADD R3, R1, R2',cells:pipe(4,['IF','ID','HOLD','HOLD','HOLD','EX','MEM','WB'])},{op:'STORE R3, [0x18]',cells:pipe(5,['IF','ID','EX','HOLD','HOLD','MEM','WB'])},{op:'CMP R3, R4',cells:pipe(6,['IF','ID','HOLD','HOLD','EX','MEM','WB'])},{op:'BEQ cabin',cells:pipe(7,['IF','ID','HOLD','HOLD','EX','FLUSH'])},{op:'wrong path',cells:pipe(8,['IF','ID','FLUSH'])},{op:'wrong path',cells:pipe(9,['IF','FLUSH'])},{op:'cabin: (target)',cells:pipe(12)}],init:{reg:{R1:'—',R2:'—',R3:'—',R4:'—',R5:'—'},mem:{'0x10':'4','0x14':'6','0x18':'—'},extra:{'Cache':'empty','ALU':'idle','Z':'—'}},extraTitle:'Cache + ALU + flags',writes:[[4,'extra','Cache','0x10 miss'],[6,'extra','Cache','block 0x10–0x14 filled'],[6,'reg','R4','10'],[7,'reg','R1','4'],[8,'extra','Cache','0x14 hit'],[8,'reg','R5','1'],[9,'reg','R2','6'],[10,'extra','ALU','4 + 6'],[12,'reg','R3','10'],[13,'mem','0x18','10'],[11,'extra','Z','1']],note:'The first load misses and fills the block containing 0x14. The held neighbor access reaches memory after the fill and hits. MOV instructions keep work independent; the second load-use delay is shown before ADD. The sum 10 is forwarded to STORE, CMP sets equality, and BEQ takes cabin while wrong-path work is flushed.'},
];
traces=[...foundationTraces.slice(0,5),...chapterTwoTraces,...memorySpeedTraces,foundationTraces[5],...chapterThreeTraces,...capstoneTraces];
const pipelineTakeaways=[
 'MOV carries the immediate value directly to R1, so this instruction needs no data-memory access or ALU calculation.',
 'Forwarding sends the 4 produced by MOV to ADD before writeback; the ALU computes 4 + 4 and writes 8 to R2 without waiting.',
 'STORE writes R1 into memory word 0x10, and LOAD reads that same word into R2, preserving the value across a trip through memory.',
 'The first request for 0x10 fetches its block; the repeated request can reuse that cached copy and returns the same value with a hit.',
 'CMP sets the equal flag because both operands are 5; BEQ takes the cabin target and flushes the two younger wrong-path instructions.',
 'Address 0x20 selects the word whose stored value is 9; LOAD copies that value into R1 while the source memory word remains unchanged.',
 'The independent MOV instructions prepare 2 and 3 in separate registers; ADD uses both values and writes their sum, 5, to R3.',
 'Forwarding supplies MOV’s value 4 to the following ADD before register writeback, allowing the self-add to produce 8 in R2 without a stall.',
 'CMP finds the two 5s equal and sets Z; BEQ uses that flag to redirect execution, while fetched instructions on the wrong path are flushed.',
 'MOV R5, 1 does not depend on the pending load, so it fills useful pipeline time; ADD computes 5 + 1 = 6 and STORE saves 6 at 0x24.',
 'MOV places 2 in R1, and ADD reads that same register twice, so the ALU result is 4 in R2.',
 'STORE replaces the old word at 0x10 with 7; the later LOAD reads 7 from that address into R2.',
 'Addresses 0x10 and 0x20 are separate blocks in this model, so both first accesses miss; returning to 0x10 hits its retained block.',
 'The request for 0x30 fetches another block, while the simplified cache keeps 0x10 available for the final hit.',
 'The first cache miss delays the load result; the repeated request waits for that fill, then hits and returns A to R1.',
 'The first access misses and fills the block containing both 0x10 and 0x14; the neighbor and later repeat hit after the fill completes.',
 'R1 and R2 receive distinct neighboring words, A and B, so the processor can keep both values available at once.',
 'The 0x10 and 0x20 requests miss on separate blocks; because this model retains both, the final 0x10 request hits.',
 'After 0x30 incurs its own miss, the retained 0x10 block still serves the last request as a hit.',
 'The NOP separates LOAD from the dependent ADD; forwarding supplies the loaded operand, and STORE writes the resulting sum to 0x14.',
 'The two MOVs establish 2 and 3 in separate registers; overlapping stages let ADD combine them into 5 in R3.',
 'The ALU receives 4 through forwarding before MOV writes it back, then computes 4 + 4 = 8 for R2.',
 'The first 0x10 access misses, 0x20 misses as a different block, and the final 0x10 access hits because its block remains cached.',
 'While LOAD returns 5 from 0x20, independent MOV sets R5 to 1; ADD produces 6 and STORE writes it to 0x24.',
 'The first load misses and fetches the block containing 0x14, so that neighbor hits; the sum 4 + 6 = 10 is stored at 0x18, CMP sets Z, and BEQ takes cabin while wrong-path work is flushed.'
];
traces.forEach((trace,index)=>{if(pipelineTakeaways[index])trace.note=`${trace.note} ${pipelineTakeaways[index]}`});
const normalizeInstruction=instruction=>instruction.toLowerCase().replace(/\s+/g,'').trim();
const stageAnswerIntegrity=levels.map((level,stage)=>{
 const expected=level.code.split(/\r?\n/).map(line=>line.replace(/\/\/.*$/,'').trim()).filter(Boolean),groups=instructionChoices[stage]||[],answers=groups.map(group=>group.answer);
 const issues=[];
 if(groups.length!==expected.length)issues.push(`expected ${expected.length} answer groups, found ${groups.length}`);
 if(answers.length!==expected.length||answers.some((answer,index)=>normalizeInstruction(answer)!==normalizeInstruction(expected[index]||'')))issues.push('answer choices do not match the lesson sequence');
 if(!level.check(expected.join('\n').toLowerCase()))issues.push('the lesson sequence fails its own answer checker');
 const trace=traces[stage]?.rows?.map(row=>row.op)||[];
 const branchTrace=level.skill.toLowerCase().includes('branch'),traceMismatch=trace.length<expected.length||trace.slice(0,expected.length).some((op,index)=>normalizeInstruction(op)!==normalizeInstruction(expected[index]||''))||(!branchTrace&&trace.length!==expected.length);
 if(traceMismatch)issues.push('pipeline trace does not match the lesson sequence');
 if(learnerQuestions[stage]?.length!==groups.length)issues.push('question count does not match answer groups');
 if(learnerQuestions[stage]?.some(question=>!question.trim().endsWith('?')))issues.push('a step prompt is not phrased as a question');
 if(sequenceTrials[stage]&&sequenceTrials[stage].length!==groups.length)issues.push('route-order puzzle does not match answer groups');
 const checkpoint=checkpointChallenges[stage];
 if(!checkpoint?.questions.length)issues.push('stage has no prediction check');
 if(checkpoint?.questions.some(question=>!Array.isArray(question.choices)||question.answer<0||question.answer>=question.choices.length))issues.push('prediction answer key is out of range');
 if(checkpoint?.questions.some(question=>!question.explanation))issues.push('prediction is missing its teaching explanation');
 return issues.length?`Stage ${stage+1}: ${issues.join('; ')}`:'';
});
const invalidStages=stageAnswerIntegrity.map((issue,stage)=>issue?{stage,issue}:null).filter(Boolean);
if(invalidStages.length)console.error('Twilight Trails content alignment errors',invalidStages);
const stationX = {IF:11, ID:30, EX:50, MEM:70, WB:88};
const stationY = {IF:46, ID:50, EX:38, MEM:51, WB:36};
const stationOf = cell => ({MISS:'MEM',HOLD:'EX'}[cell] || cell.replace('BUBBLE:',''));
const cellText = cell => cell.startsWith('BUBBLE') ? '○' : ({MISS:'miss',HOLD:'wait',FLUSH:'✕'}[cell] || cell);
const cellKind = cell => cell.startsWith('BUBBLE') ? 'bubble' : cell==='MISS'||cell==='FLUSH' ? 'bad' : cell==='HOLD' ? 'bubble' : cell.toLowerCase();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let solved = false;
let running = false;
let cycle = 0;
let hasRun = false;
let playTimer = null;
let checkTimer = null;
let finishTimer = null;
const cycleCount = () => Math.max(...traces[currentLevel].rows.map(row=>row.cells.length));
function stopTimers(){ clearInterval(playTimer); clearTimeout(checkTimer); clearTimeout(finishTimer); playTimer=null; running=false; }

// --- Journey robot -----------------------------------------------------------
// He stands one step farther down the road for every stage completed.
let robotStop = null;
let robotX = 0;
let robotFrame = null;
const robotStopX = stop => 40 + stop * (915 / stagesPerChapter);
function placeRobot(x){
  const path=$('trail-path');
  // The trail only runs left to right, so search along it for this x position.
  let low=0, high=path.getTotalLength();
  for(let i=0;i<20;i++){const mid=(low+high)/2;if(path.getPointAtLength(mid).x<x)low=mid;else high=mid}
  const point=path.getPointAtLength(low);
  $('robot').setAttribute('transform',`translate(${point.x} ${point.y+3})`);
  robotX=x;
}
function moveRobot(stop){
  if(stop===robotStop)return;
  // Walk forward only. First load and restarts place him immediately.
  const walk=robotStop!==null&&stop>robotStop&&!reducedMotion.matches;
  robotStop=stop; cancelAnimationFrame(robotFrame); $('robot').classList.remove('walking');
  const to=robotStopX(stop);
  if(!walk){placeRobot(to);return}
  const from=robotX, duration=2400; let began=null;
  $('robot').classList.add('walking');
  const step=time=>{
    began??=time;
    const t=Math.min(1,(time-began)/duration);
    placeRobot(from+(to-from)*(t<.5?2*t*t:1-2*(1-t)*(1-t)));
    if(t<1)robotFrame=requestAnimationFrame(step); else $('robot').classList.remove('walking');
  };
  robotFrame=requestAnimationFrame(step);
}

// ---------- Stage landmarks ----------
// Every stage picks five landmarks, one for each pipeline station, so the map
// always shows the idea the current stage is teaching.
const landmarkLib={
  post:{name:'Signpost',desc:'Fetch follows the sign to the next instruction.',halo:-34},
  scroll:{name:'Instruction scroll',desc:'Fetch reads the next instruction from the scroll.',halo:-40},
  mailbox:{name:'Address mailbox',desc:'Fetch and load look up a memory address.',halo:-42},
  hitmiss:{name:'HIT / MISS boards',desc:'The cache either has the data (hit) or does not (miss).',halo:-40},
  fork:{name:'Branch signpost',desc:'A branch chooses the next instruction or jumps elsewhere.',halo:-44},
  lantern:{name:'Decode lantern',desc:'Decode lights up what the instruction asks for.',halo:-52},
  regs:{name:'Register shelf',desc:'Decode reads values from registers; writeback saves them.',halo:-34},
  gear:{name:'Decoder gears',desc:'Decode turns the instruction into control signals.',halo:-40},
  gate:{name:'Stall gate',desc:'The gate holds work back until its data is ready.',halo:-44},
  fire:{name:'Execute fire',desc:'Execute does the work.',halo:-30},
  alu:{name:'ALU stone',desc:'The ALU adds, subtracts, and compares.',halo:-34},
  cart:{name:'Data cart',desc:'A load or store carries a value toward memory.',halo:-34},
  sleds:{name:'Overlap sleds',desc:'Stages overlap so several instructions run at once.',halo:-34},
  bypass:{name:'Forwarding bridge',desc:'Forwarding passes a result straight on, skipping the wait.',halo:-48},
  hourglass:{name:'Stall hourglass',desc:'A dependency makes an instruction wait.',halo:-44},
  wrongpath:{name:'Wrong-path sign',desc:'A taken branch drops work from the wrong path.',halo:-40},
  hotlamp:{name:'Hot brazier',desc:'Data reused often stays hot in the cache.',halo:-60},
  lake:{name:'Memory lake',desc:'Memory keeps values until they are needed.',halo:-8},
  drawers:{name:'Address drawers',desc:'Each drawer is one memory address.',halo:-40},
  tiers:{name:'Cache tiers',desc:'L1 is fastest; RAM is largest and slowest.',halo:-44},
  books:{name:'Neighbor books',desc:'Nearby addresses arrive together in one block.',halo:-34},
  cabin:{name:'Writeback cabin',desc:'Writeback delivers the result to its destination.',halo:-24},
  beacon:{name:'Result beacon',desc:'The finished result lights the beacon.',halo:-52}
};
// IF, ID, EX, MEM, WB for each of the 25 stages
const stageLandmarks=[
  'post lantern fire lake cabin','scroll regs alu lake cabin','scroll regs cart drawers cabin','hitmiss lantern cart tiers cabin','fork regs alu lake cabin',
  'mailbox lantern cart drawers regs','scroll regs cart drawers cabin','post gear cart books cabin','hitmiss lantern cart tiers regs','scroll regs cart drawers cabin',
  'hitmiss gear cart tiers cabin','hitmiss lantern cart tiers regs','post gear cart books cabin','hitmiss regs hotlamp tiers cabin','mailbox lantern hotlamp tiers beacon',
  'scroll gate hourglass lake cabin','scroll lantern sleds lake cabin','scroll regs bypass lake cabin','fork gate wrongpath lake cabin','scroll gate sleds drawers cabin',
  'scroll regs alu lake beacon','mailbox regs cart drawers beacon','hitmiss lantern cart tiers beacon','scroll gate sleds drawers beacon','post gear alu tiers beacon'
].map(row=>row.split(' '));
const landmarkStations=['IF','ID','EX','MEM','WB'];
const landmarkSpots={IF:[100,270],ID:[300,300],EX:[500,250],MEM:[700,282],WB:[900,248]};
let landmarkStage=-1;
function renderLandmarks(){
  if(landmarkStage===currentLevel)return;
  landmarkStage=currentLevel;
  const layer=$('landmark-layer'),ids=stageLandmarks[currentLevel]||stageLandmarks[0];
  const active=new Set([...layer.querySelectorAll('.landmark.active')].map(el=>el.dataset.st));
  layer.innerHTML=ids.map((id,i)=>{
    const st=landmarkStations[i],[x,y]=landmarkSpots[st],lm=landmarkLib[id];
    return `<g class="landmark ${active.has(st)?'active':''}" data-st="${st}" data-sym="${id}" transform="translate(${x} ${y})"><ellipse class="halo" cy="${lm.halo}" rx="82" ry="62" fill="url(#warm)"/><g class="sym-wrap"><g class="sym-enter" style="animation-delay:${i*90}ms"><use href="#sym-${id}"/></g></g></g>`;
  }).join('');
}
function renderMapKey(){
  const ids=stageLandmarks[currentLevel]||stageLandmarks[0];
  $('map-key').innerHTML='<b>MAP KEY</b>'+ids.map((id,i)=>`<span class="key-chip" title="${landmarkLib[id].desc}"><i>${landmarkStations[i]}</i>${landmarkLib[id].name}</span>`).join('')+`<span class="key-note">${landmarkLib[ids[2]].desc} ${landmarkLib[ids[3]].desc}</span>`;
}

// ---------- Motion and particles ----------
const fxOn=()=>!reducedMotion.matches;
let robotFxTimer=0,trailFx=0;
function setRobot(state,ms=0){
  const r=$('robot');['working','cheer','oops'].forEach(c=>r.classList.remove(c));clearTimeout(robotFxTimer);
  if(!state)return;
  r.classList.add(state);
  if(ms)robotFxTimer=setTimeout(()=>r.classList.remove(state),ms);
}
function robotPoint(){
  const r=$('robot').getBoundingClientRect(),l=$('fx-layer').getBoundingClientRect();
  if(!l.width)return {x:50,y:70};
  return {x:(r.left+r.width/2-l.left)/l.width*100,y:(r.top+r.height*.38-l.top)/l.height*100};
}
function spawn(kind,x,y,vars={},life=1300){
  const layer=$('fx-layer');if(!layer||!fxOn())return;
  const el=document.createElement('i');el.className=`fx-p fx-${kind}`;
  el.style.setProperty('--x',x+'%');el.style.setProperty('--y',y+'%');
  for(const k in vars)el.style.setProperty('--'+k,vars[k]);
  layer.appendChild(el);setTimeout(()=>el.remove(),life);
}
const rnd=(a,b)=>a+Math.random()*(b-a);
const fxColors=['#ffd166','#74dcc0','#f4bfd0','#b3a5e0','#8fc7e8','#f08a58'];
function burst(x,y,count,kinds=['star','dot']){
  for(let i=0;i<count;i++){
    const ang=rnd(0,Math.PI*2),dist=rnd(4,11);
    spawn(kinds[i%kinds.length],x,y,{dx:Math.cos(ang)*dist+'cqw',dy:Math.sin(ang)*dist-3+'cqw',rot:rnd(-240,240)+'deg',c:fxColors[i%fxColors.length],s:rnd(7,13)+'px',dur:rnd(.8,1.3)+'s',fall:'3cqw'},1500);
  }
}
function firework(x,y){
  const c=fxColors[Math.floor(Math.random()*fxColors.length)];
  spawn('ring',x,y,{c,dur:'.9s'},1000);
  for(let i=0;i<16;i++){const ang=i/16*Math.PI*2;spawn('dot',x,y,{dx:Math.cos(ang)*9+'cqw',dy:Math.sin(ang)*9+'cqw',c,s:'6px',dur:'1.1s',fall:'4cqw',rot:'0deg'},1400)}
}
function confetti(n){
  for(let i=0;i<n;i++)spawn('confetti',rnd(4,96),-4,{dx:rnd(-6,6)+'cqw',dy:rnd(20,32)+'cqw',rot:rnd(-540,540)+'deg',c:fxColors[i%fxColors.length],s:rnd(6,10)+'px',dur:rnd(1.6,2.6)+'s',fall:'0cqw'},2800);
}
function skyLanterns(n){
  for(let i=0;i<n;i++)setTimeout(()=>spawn('lantern',rnd(55,96),rnd(70,88),{dx:rnd(-8,8)+'cqw',dy:rnd(-34,-26)+'cqw',dur:rnd(4.2,5.6)+'s',rot:'0deg',fall:'0cqw'},6000),i*260);
}
function startRunFx(){
  setRobot('working');
  if(!fxOn())return;
  clearInterval(trailFx);
  trailFx=setInterval(()=>{
    const spark=document.querySelector('.trail-spark'),l=$('fx-layer').getBoundingClientRect(),sp=spark.getBoundingClientRect();
    if(!l.width||!sp.width)return;
    spawn('glint',(sp.left+sp.width/2-l.left)/l.width*100,(sp.top+sp.height/2-l.top)/l.height*100,{dx:rnd(-2,2)+'cqw',dy:rnd(0,3)+'cqw',s:rnd(4,8)+'px',dur:'.7s',c:'#ffe29a',rot:'0deg',fall:'0cqw'},800);
  },85);
}
function stopRunFx(){clearInterval(trailFx);$('robot').classList.remove('working')}
function celebrate(stars,chapterDone){
  const scene=$('scene');
  scene.classList.remove('fx-cheer');void scene.offsetWidth;scene.classList.add('fx-cheer');setTimeout(()=>scene.classList.remove('fx-cheer'),1700);
  setRobot('cheer',1800);
  document.querySelectorAll('.landmark').forEach((el,i)=>{
    el.classList.remove('cheer');void el.getBoundingClientRect();el.style.setProperty('--d',i*120+'ms');el.classList.add('cheer');
    setTimeout(()=>el.classList.remove('cheer'),1700+i*120);
  });
  if(!fxOn())return;
  const p=robotPoint();burst(p.x,p.y-6,16,['star','dot']);
  const shows=stars>=3?4:stars===2?2:1;
  for(let i=0;i<shows;i++)setTimeout(()=>firework(rnd(14,86),rnd(12,34)),350+i*430);
  if(stars>=3)confetti(28);
  if(chapterDone)skyLanterns(10);
}
function failFx(){
  setRobot('oops',1200);
  document.querySelectorAll('.landmark').forEach((el,i)=>{el.classList.remove('shiver');void el.getBoundingClientRect();el.style.setProperty('--d',i*60+'ms');el.classList.add('shiver');setTimeout(()=>el.classList.remove('shiver'),900)});
  if(!fxOn())return;
  const p=robotPoint();
  spawn('ring',p.x,p.y,{c:'#f39481',dur:'.8s'},900);
  for(let i=0;i<7;i++)spawn('dust',p.x+rnd(-3,3),p.y+4,{dx:rnd(-6,6)+'cqw',dy:rnd(-5,-1)+'cqw',s:rnd(10,18)+'px',dur:rnd(.8,1.2)+'s',rot:'0deg',fall:'0cqw'},1300);
  for(let i=0;i<5;i++)spawn('dot',p.x,p.y-2,{dx:rnd(-8,8)+'cqw',dy:rnd(-9,-3)+'cqw',c:'#f39481',s:'5px',dur:'.8s',fall:'5cqw',rot:'0deg'},1000);
}
function checkpointComplete(stage=currentLevel){const questions=checkpointChallenges[stage]?.questions||[];return questions.length===0||(checkpointResponses.length===questions.length&&checkpointResponses.every(value=>value>=0))}
function checkpointCorrect(stage=currentLevel){const questions=checkpointChallenges[stage]?.questions||[];return questions.every((question,index)=>checkpointResponses[index]===question.answer)}
function updateReady(){
  const btn=$('run-button');if(!btn)return;
 const ready=!solved&&!running&&!hasRun&&Array.isArray(selectedChoices)&&selectedChoices.length>0&&selectedChoices.every(c=>c>=0)&&checkpointComplete();
  btn.classList.toggle('ready',ready);
}
let justCleared=-1;
function renderRoute(){
  const offset=chapterStart(currentChapter),chapterProgress=progress.completedByChapter[currentChapter];
  moveRobot(chapterProgress);
  document.body.dataset.chapter=currentChapter+1;
  renderLandmarks();
  $('chapter-menu-current').textContent=`${currentChapter+1} · ${chapterInfo[currentChapter].title}`;
  renderMapKey();
  const menu=$("chapter-menu-list");
  menu.innerHTML=chapterInfo.map((chapter,index)=>{const done=progress.completedByChapter[index],unlocked=index<progress.unlockedChapters,complete=done===stagesPerChapter,status=unlocked?(complete?`✓ ${done}/${stagesPerChapter}`:`${done}/${stagesPerChapter}`):'🔒',ariaStatus=complete?'complete':unlocked?`${done} of ${stagesPerChapter} stages complete`:'locked';return `<li><button type="button" class="chapter-menu-item ${index===currentChapter?'current':''}" data-chapter="${index}" ${unlocked?'':'disabled'} aria-label="Chapter ${index+1}, ${chapter.title}, ${ariaStatus}" ${index===currentChapter?'aria-current="step"':''}><span class="chapter-menu-row"><span class="chapter-menu-title">${index+1}. ${chapter.title}</span><span class="chapter-menu-status" aria-hidden="true">${status}</span></span>${index===currentChapter?`<span class="chapter-menu-topic">${chapter.topic}</span>`:''}</button></li>`}).join("");
  $('chapter-count').textContent=`CHAPTER ${currentChapter+1} · ${chapterInfo[currentChapter].title} · STAGE ${Math.min(currentLevel-offset+1,stagesPerChapter)} OF ${stagesPerChapter}`;
  $('level-list').innerHTML=levels.slice(offset,offset+stagesPerChapter).map((item,local)=>{const done=local<chapterProgress,unlocked=local<=chapterProgress,state=done?'complete':unlocked?'open':'locked',global=offset+local,stars=progress.starsByStage?.[global]||0,starLabel=done?`${'★'.repeat(stars)}<span class="empty">${'☆'.repeat(3-stars)}</span>`:'';return `<li class="${done?'done':''}"><button type="button" class="stop ${global===currentLevel?'selected':''} ${done?'completed':''} ${global===justCleared?'just-cleared':''}" data-level="${global}" ${unlocked?'':'disabled'} ${global===currentLevel?'aria-current="step"':''} aria-label="Chapter ${currentChapter+1}, stage ${local+1}: ${item.short}, ${state}${done?`, ${stars} of 3 stars`:''}"><i>${done?'✓':local+1}</i><span>${item.short}</span>${done?`<small class="stop-stars">${starLabel}</small>`:''}</button></li>`}).join('');
  $('level-list').querySelectorAll('.stop').forEach(button=>button.addEventListener('click',()=>{playSound('select');loadStage(Number(button.dataset.level))}));
  const total=progress.completedByChapter.reduce((sum,value)=>sum+value,0);
  $('progress-label').textContent=`${total} of ${levels.length} stages complete · Chapter ${currentChapter+1} of ${chapterInfo.length}`;
  renderWorldScore();
}
function loadStage(index){
  const chapter=chapterOfLevel(index);if(chapter>=progress.unlockedChapters)return;
  stopTimers();changeMusicTheme(chapter);currentLevel=index;currentChapter=chapter;progress.currentChapter=chapter;saveProgress();
  const level=levels[index];
  sequenceOrder=sequenceTrials[index]?.slice()||instructionChoices[index].map((_,step)=>step);
  $('skill-label').textContent=level.skill;
  $('mission-title').textContent=level.title; $('brief-copy').textContent=level.description; $('brief-goal').textContent=level.objective;
  clearRunScore();
  $('story-copy').textContent=`${chapterInfo[chapter].story} Current stop: ${level.brief}.`;
  failedAttempts=0;hintsUsed=0;
  const format=challengeFormats[index],isTrial=!!sequenceTrials[index];document.body.dataset.interaction=format?.tag|| (isTrial?'ROUTE ORDER':'INSTRUCTION PICK');$('format-tag').textContent=isTrial?'ROUTE ORDER':format?.tag||'INSTRUCTION PICK';$('challenge-heading').textContent=isTrial?'Arrange the instruction route':format?.heading||'Build the instruction route';
  $('hint-text').textContent=''; $('brief-hint').textContent=level.briefHint; $('hint-label').textContent='Conceptual nudge';
  $('hint-panel').hidden=true; $('hint-button').setAttribute('aria-expanded','false'); $('hint-button').textContent='Need a hint?';
  $('marker-status').textContent='';
  $('level-name').textContent=level.name; $('level-subtitle').textContent=level.subtitle;
  prepareChoices(); resetCode(); renderRoute();
  $('mission-scroll').scrollTop=0;
}
function setRunButton(label,disabled=false){ $('run-button').textContent=label; $('run-button').disabled=disabled; updateReady(); }
function say(message,kind=''){ $('console').className=`console ${kind}`; $('console').textContent=message; }
function setStoryComplete(complete){
 const card=$('story-card');
 card.classList.toggle('complete',complete);
 $('story-state').textContent=complete?'MARKER RESTORED':'IN PROGRESS';
 $('story-result').textContent=complete?chapterInfo[currentChapter].reward:'';
 $('story-result').hidden=!complete;
 $('scene').classList.toggle('mission-cleared',complete);
}
function resetMachine(){ stopTimers(); stopRunFx(); solved=false; hasRun=false; cycle=0; $('scene').classList.remove('map-running','wrong-answer','rewarding');$('reward-burst').textContent=''; setRunButton('Run code'); setStoryComplete(false); $('run-score').textContent=''; $('execution-debrief').hidden=true; $('execution-debrief').open=false; $('debrief-steps').replaceChildren(); $('debrief-state').textContent=''; $('debrief-note').textContent=''; $('debrief-cycles').textContent=''; renderMachine(); }
function resetCode(){ sequenceOrder=sequenceTrials[currentLevel]?.slice()||instructionChoices[currentLevel].map((_,step)=>step);selectedChoices=Array(instructionChoices[currentLevel].length).fill(-1);checkpointResponses=Array(checkpointChallenges[currentLevel]?.questions.length||0).fill(-1); $('code-editor').value=''; renderBuilder(); resetMachine(); say(sequenceTrials[currentLevel]?'Choose the actions, then arrange their execution order.':checkpointChallenges[currentLevel]?'Build the route, answer its prediction, then run it.':'Choose the response for each step, then run the route.'); }
// Any edit after a run clears the old result so the screen never shows stale state.
function edited(){ if(hasRun||solved||running){resetMachine();say('Program changed. Run it again to see the result.')} }

function prepareChoices(){
 const groups=instructionChoices[currentLevel];
 const shuffled=groups.map(group=>{const options=[group.answer,...group.options].map((code,i)=>({code,label:group.displayOptions?.[i]||code}));for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]]}return options});
 activeOptions=shuffled.map(group=>group.map(option=>option.code));activeLabels=shuffled.map(group=>group.map(option=>option.label));
}
function syncCodeEditor(){
 $('code-editor').value=sequenceOrder.map(step=>selectedChoices[step]<0?'':activeOptions[step][selectedChoices[step]]).filter(Boolean).join('\n');
}
function moveInstruction(position,delta){
 const next=position+delta;if(next<0||next>=sequenceOrder.length)return;
 [sequenceOrder[position],sequenceOrder[next]]=[sequenceOrder[next],sequenceOrder[position]];
 syncCodeEditor();playSound('select');renderBuilder();
 $('instruction-builder').querySelector(`[data-order-position="${next}"][data-order-delta="${delta}"]`)?.focus({preventScroll:true});
}
function renderBuilder(){
 updateReady();
 const groups=instructionChoices[currentLevel];
 const complete=selectedChoices.every(choice=>choice>=0);
 const orderPanel=sequenceTrials[currentLevel]&&complete?`<section class="sequence-puzzle" aria-labelledby="sequence-puzzle-title"><div class="sequence-puzzle-head"><b id="sequence-puzzle-title">ORDER THE INSTRUCTIONS</b><span>Arrange the route, then run it.</span></div><ol>${sequenceOrder.map((step,position)=>{const label=activeLabels[step][selectedChoices[step]];return `<li><code>${label}</code><span><button type="button" data-order-position="${position}" data-order-delta="-1" aria-label="Move ${label} earlier" ${position===0?'disabled':''}>↑</button><button type="button" data-order-position="${position}" data-order-delta="1" aria-label="Move ${label} later" ${position===sequenceOrder.length-1?'disabled':''}>↓</button></span></li>`}).join('')}</ol></section>`:'';
 const checkpoint=checkpointChallenges[currentLevel],checkpointPanel=checkpoint?`<section class="checkpoint-card" aria-labelledby="checkpoint-title"><div class="checkpoint-head"><b id="checkpoint-title">${checkpoint.title}</b><span>Predict first · then unlock the instruction choices.</span></div><ol>${checkpoint.questions.map((question,q)=>`<li class="${question.choices.length>2?'checkpoint-wide-options':''}"><p>${question.prompt}</p><div class="checkpoint-options">${question.choices.map((choice,j)=>`<button type="button" class="checkpoint-choice ${checkpointResponses[q]===j?'chosen':''}" data-checkpoint-question="${q}" data-checkpoint-choice="${j}" aria-pressed="${checkpointResponses[q]===j}">${choice}</button>`).join('')}</div></li>`).join('')}</ol></section>`:'';
 const accessMode=currentLevel>=10&&currentLevel<=14;
 const choicesReady=!checkpoint||checkpointComplete(currentLevel);
 const choicePanel=choicesReady?groups.map((group,i)=>`<fieldset class="choice-step ${selectedChoices[i]>=0?'filled':''}"><legend><i>${i+1}</i>${group.prompt}</legend><div>${activeOptions[i].map((option,j)=>`<button type="button" class="instruction-choice ${accessMode?'access-choice ':''}${selectedChoices[i]===j?'chosen':''}" data-step="${i}" data-choice="${j}" aria-pressed="${selectedChoices[i]===j}"><code>${activeLabels[i][j]}</code></button>`).join('')}</div></fieldset>`).join('')+orderPanel:`<p class="prediction-unlock-note">Answer each prediction above to reveal this stage’s instruction choices.</p>`;
 $('instruction-builder').innerHTML=checkpointPanel+choicePanel;
 $('instruction-builder').querySelectorAll('.instruction-choice').forEach(button=>button.addEventListener('click',()=>{const step=Number(button.dataset.step),choice=Number(button.dataset.choice);selectedChoices[step]=choice;playSound('select');edited();syncCodeEditor();renderBuilder();$('instruction-builder').querySelector(`[data-step="${step}"][data-choice="${choice}"]`)?.focus({preventScroll:true})}));
 $('instruction-builder').querySelectorAll('[data-order-position]').forEach(button=>button.addEventListener('click',()=>moveInstruction(Number(button.dataset.orderPosition),Number(button.dataset.orderDelta))));
 $('instruction-builder').querySelectorAll('[data-checkpoint-question]').forEach(button=>button.addEventListener('click',()=>{const question=Number(button.dataset.checkpointQuestion),choice=Number(button.dataset.checkpointChoice);checkpointResponses[question]=choice;playSound('select');renderBuilder();$('instruction-builder').querySelector(`[data-checkpoint-question="${question}"][data-checkpoint-choice="${choice}"]`)?.focus({preventScroll:true})}));
}
function stageOutcome(chapter){return ['CPU ONLINE','DATA SECURED','CACHE ROUTE OPEN','PIPELINE CLEAR','BEACON CHARGED'][chapter]||'ROUTE CLEARED'}

// Draw the scene, state panel and timing chart for the current cycle.
function renderMachine(){
 const trace=traces[currentLevel], total=cycleCount();
 const now=trace.rows.map((row,i)=>({i,op:row.op,cell:hasRun?(row.cells[cycle-1]||''):''})).filter(item=>item.cell);
 const busy=new Set(now.map(item=>stationOf(item.cell)).filter(name=>name in stationX));
 document.querySelectorAll('.landmark,.station').forEach(el=>el.classList.toggle('active',busy.has(el.dataset.st)));

 // Lanterns are reused between cycles so CSS can animate them along the trail.
 const layer=$('packets'), keep=new Set(), stacked={}; let flushed=0;
 now.forEach(item=>{
   const flush=item.cell==='FLUSH';
   const station=flush ? ['IF','ID'][flushed++] : stationOf(item.cell);
   const level=stacked[station]=(stacked[station]||0)+1;
   let el=layer.querySelector(`[data-row="${item.i}"]`);
   if(!el){el=document.createElement('div');el.dataset.row=item.i;el.innerHTML='<i></i><code></code>';layer.append(el)}
   el.className=`packet ${cellKind(item.cell)}`; el.querySelector('i').textContent=item.i+1; el.querySelector('code').textContent=flush?'flushed':item.op;
   el.style.left=`${stationX[station]}%`; el.style.top=`${stationY[station]-(level-1)*12}%`;
   keep.add(el);
 });
 [...layer.children].forEach(el=>{if(!keep.has(el))el.remove()});

 const values={reg:{...trace.init.reg},mem:{...trace.init.mem},extra:{...trace.init.extra}}, fresh=new Set();
 if(hasRun)trace.writes.forEach(([at,group,key,value])=>{if(at<=cycle){values[group][key]=value;if(at===cycle)fresh.add(group+key)}});
 const cells=group=>Object.entries(values[group]).map(([key,value])=>`<div class="cell ${fresh.has(group+key)?'fresh':''}"><span>${key}</span><b>${value}</b></div>`).join('')||'<p>Not used in this stage</p>';
 $('registers').innerHTML=cells('reg'); $('memory').innerHTML=cells('mem');
 $('extra-box').hidden=!trace.extraTitle; $('extra-title').textContent=trace.extraTitle||''; $('extra').innerHTML=cells('extra');
 document.querySelector('.state').classList.toggle('two',!trace.extraTitle);

 // The chart stays hidden until a correct run so it never gives away the answer.
 if(!hasRun){
   $('timing-body').innerHTML='<p class="timing-empty">Run a correct program to see each instruction move through the pipeline, cycle by cycle.</p>';
   $('timing-note').textContent='';
 }else{
   const cols=Array.from({length:total},(_,i)=>i+1);
   $('timing-body').innerHTML=`<table style="--cols:${total}"><thead><tr><th scope="col">Instruction</th>${cols.map(c=>`<th scope="col" class="${c===cycle?'current':''}"><button type="button" data-cycle="${c}" aria-label="Show cycle ${c}">${c}</button></th>`).join('')}</tr></thead><tbody>${trace.rows.map((row,i)=>`<tr><th scope="row"><i>${i+1}</i><code>${row.op}</code></th>${cols.map(c=>{const cell=c<=cycle?row.cells[c-1]||'':'';return `<td class="${c===cycle?'current':''}">${cell?`<span class="${cellKind(cell)}" title="${cell.replace(':',' in ')}">${cellText(cell)}</span>`:''}</td>`}).join('')}</tr>`).join('')}</tbody></table>`;
   $('timing-body').querySelectorAll('[data-cycle]').forEach(button=>button.addEventListener('click',()=>{const c=Number(button.dataset.cycle);pause();cycle=c;renderMachine()}));
   $('timing-note').textContent=cycle===total?trace.note:'';
 }
 $('stepper').hidden=!hasRun; $('cycle-label').textContent=hasRun?`Cycle ${cycle} of ${total}`:'';
 $('step-back').disabled=cycle<=1; $('step-forward').disabled=cycle>=total;
 $('cpu-readout').textContent=!hasRun?'CPU idle':cycle===total?levels[currentLevel].readout:`Cycle ${cycle}`;
}
function pause(){clearInterval(playTimer);playTimer=null}
function play(){
 pause(); hasRun=true;
 if(reducedMotion.matches){cycle=cycleCount();renderMachine();return}
 cycle=1; renderMachine();
 playTimer=setInterval(()=>{if(cycle>=cycleCount()){pause();return}cycle++;renderMachine()},750);
}

function debriefInstruction(text){
 const line=text.trim(),mov=line.match(/^mov\s+(r\d+)\s*,\s*(-?\d+)$/i),load=line.match(/^load\s+(r\d+)\s*,\s*\[(0x[\da-f]+|\d+)\]$/i),store=line.match(/^store\s+(r\d+)\s*,\s*\[(0x[\da-f]+|\d+)\]$/i),alu=line.match(/^(add|sub)\s+(r\d+)\s*,\s*(r\d+)\s*,\s*(r\d+)$/i),cmp=line.match(/^cmp\s+(r\d+)\s*,\s*(r\d+)$/i),branch=line.match(/^(beq|bne|bgt)\s+([\w.]+)$/i);
 if(mov)return {op:'MOV',reads:[],writes:[mov[1].toUpperCase()],run:(r,m)=>{r[mov[1].toUpperCase()]=Number(mov[2]);return `${mov[1].toUpperCase()} receives ${mov[2]}. MOV copies the immediate value into a register.`}};
 if(load)return {op:'LOAD',reads:[],writes:[load[1].toUpperCase()],run:(r,m,cache)=>{const address=load[2].toUpperCase(),block=Math.floor(Number(address)/8),hit=cache.has(block),value=m[address]??'an unspecified value';cache.add(block);r[load[1].toUpperCase()]=value;return `${load[1].toUpperCase()} reads ${value} from memory at ${address}; this access is a cache ${hit?'hit':'miss'} in the simplified 8-byte-block model.`}};
 if(store)return {op:'STORE',reads:[store[1].toUpperCase()],writes:[],run:(r,m)=>{const address=store[2].toUpperCase(),value=r[store[1].toUpperCase()]??'an unknown register value';m[address]=value;return `STORE writes ${value} from ${store[1].toUpperCase()} to memory at ${address}.`}};
 if(alu)return {op:alu[1].toUpperCase(),reads:[alu[3].toUpperCase(),alu[4].toUpperCase()],writes:[alu[2].toUpperCase()],run:(r)=>{const a=r[alu[3].toUpperCase()],b=r[alu[4].toUpperCase()],numeric=typeof a==='number'&&typeof b==='number',value=numeric?(alu[1].toLowerCase()==='add'?a+b:a-b):`${a??alu[3].toUpperCase()} ${alu[1].toLowerCase()} ${b??alu[4].toUpperCase()}`;r[alu[2].toUpperCase()]=value;return `The ALU reads ${a??alu[3].toUpperCase()} and ${b??alu[4].toUpperCase()}, ${alu[1].toLowerCase()}s them, and writes ${value} to ${alu[2].toUpperCase()}.`}};
 if(cmp)return {op:'CMP',reads:[cmp[1].toUpperCase(),cmp[2].toUpperCase()],writes:[],run:(r,m,cache,flags)=>{const a=r[cmp[1].toUpperCase()],b=r[cmp[2].toUpperCase()];flags.equal=a!==undefined&&b!==undefined&&a===b;return `CMP compares ${cmp[1].toUpperCase()} (${a??'unknown'}) with ${cmp[2].toUpperCase()} (${b??'unknown'}); the equal flag is ${flags.equal?'set':'not set'}.`}};
 if(branch)return {op:branch[1].toUpperCase(),reads:[],writes:[],run:(r,m,cache,flags)=>{const taken=branch[1].toLowerCase()==='beq'?flags.equal:branch[1].toLowerCase()==='bne'?!flags.equal:false;return `${branch[1].toUpperCase()} ${taken?'takes':'does not take'} the ${branch[2]} path based on the comparison flag.`}};
 if(/^nop$/i.test(line))return {op:'NOP',reads:[],writes:[],run:()=> 'NOP changes no register or memory value; it occupies a pipeline slot so earlier work can advance.'};
 return {op:line.split(/\s+/)[0]?.toUpperCase()||'?',reads:[],writes:[],run:()=> 'This instruction is shown in the selected sequence but is outside the simplified execution model.'};
}
function renderAttemptDebrief(code,stage,cycles,isCorrect,budgetExceeded=false,interactionError=''){
 const panel=$('execution-debrief'),steps=$('debrief-steps');steps.replaceChildren();panel.hidden=false;panel.open=!isCorrect;
 const lines=code.split('\n').map(line=>line.trim()).filter(Boolean),groups=instructionChoices[stage];
 if(!isCorrect){
  $('debrief-heading').textContent='CHECK THIS STEP';$('debrief-cycles').textContent='';
  if(interactionError==='checkpoint'){
   const questions=checkpointChallenges[stage]?.questions||[];questions.forEach((question,index)=>{if(checkpointResponses[index]===question.answer)return;const item=document.createElement('li'),label=document.createElement('code'),why=document.createElement('p');label.textContent=question.prompt;why.textContent=`Expected prediction: ${question.choices[question.answer]}. ${question.explanation}`;item.append(label,why);steps.append(item)});$('debrief-state').textContent='Your instruction sequence was valid; the prediction needs another look.';$('debrief-note').textContent='Use the trace explanation to connect the expected outcome with the instruction or data dependency that caused it.';return;
  }
  const required=groups.find(group=>!lines.some(line=>line.toLowerCase()===group.answer.toLowerCase()));
  const item=document.createElement('li'),label=document.createElement('code'),why=document.createElement('p');
  if(required){label.textContent=required.prompt;why.textContent='This step does not match the task yet. Check the instruction type, register, address, and order against the goal, then try again.'}
  else if(budgetExceeded){label.textContent='Instruction budget';why.textContent='Your sequence is longer than this stage allows. Remove an unnecessary instruction; each extra instruction also adds to the estimated cycle count.'}
  else {label.textContent='Check instruction order';why.textContent='The required operations appear in your code, but the sequence does not meet the task. Check that values are prepared before use, a store happens before its matching load, and comparisons happen before their branch.'}
  item.append(label,why);steps.append(item);$('debrief-state').textContent='';$('debrief-note').textContent='Use the step prompt to locate the mismatch. The feedback waits until the map animation finishes.';return;
 }
 $('debrief-heading').textContent='WHAT YOUR PROGRAM DID';$('debrief-cycles').textContent=`${lines.length} instruction${lines.length===1?'':'s'} · about ${cycles} cycles`;
 const registers={};Object.entries(traces[stage].init.reg||{}).forEach(([key,value])=>{const number=Number(value);registers[key]=Number.isFinite(number)&&String(value).trim()!==''?number:undefined});
 const memory={};Object.entries(traces[stage].init.mem||{}).forEach(([key,value])=>{const number=Number(value);memory[key.toUpperCase()]=Number.isFinite(number)&&String(value).trim()!==''?number:value});
 const cache=new Set(),flags={equal:false};let hits=0,misses=0;const descriptions=[];
 lines.forEach((line,index)=>{
  const instruction=debriefInstruction(line),item=document.createElement('li'),op=document.createElement('code'),why=document.createElement('p');
  const cacheBefore=cache.size;op.textContent=line;why.textContent=instruction.run(registers,memory,cache,flags);if(instruction.op==='LOAD'){if(cache.size===cacheBefore)hits++;else misses++}
  item.append(op,why);steps.append(item);descriptions.push({instruction,index});
 });
 const changes=[...Object.entries(registers).filter(([,value])=>value!==undefined).map(([key,value])=>`${key} = ${value}`),...Object.entries(memory).map(([key,value])=>`MEM[${key}] = ${value}`)];
 $('debrief-state').textContent=changes.length?`State after this run · ${changes.join(' · ')}`:'No modeled register or memory values changed.';
 const loadCount=lines.filter(line=>/^load\b/i.test(line)).length,cacheSummary=loadCount?`${misses} cache miss${misses===1?'':'es'} and ${hits} cache hit${hits===1?'':'s'} occurred in the simplified cache model.`:'This sequence did not read from memory, so there was no cache access.';
 let note=`Your selected instruction order produced the result shown above. ${cacheSummary}`;
 for(let i=1;i<descriptions.length;i++){
  const previous=descriptions[i-1].instruction,current=descriptions[i].instruction,shared=current.reads.find(register=>previous.writes.includes(register));
  if(shared&&previous.op==='LOAD'){note+=` ${current.op} reads ${shared} immediately after LOAD; the lesson’s pipeline trace illustrates the resulting data dependency.`;break}
  if(current.reads.some(register=>descriptions.slice(0,i).some(({instruction})=>instruction.op==='LOAD'&&instruction.writes.includes(register)))){note+=' Independent work between a LOAD and its later use gives the value time to arrive before it is needed.';break}
 }
 if(lines.some(line=>/^beq\b/i.test(line)))note+=' A taken branch redirects instruction fetch; the branch lesson shows the wrong-path instructions being flushed.';
 (checkpointChallenges[stage]?.questions||[]).forEach(question=>{note+=` Prediction confirmed: ${question.choices[question.answer]}. ${question.explanation}`});
 note+=' The timing chart is the lesson’s reference trace; this debrief explains the choices selected above.';
 $('debrief-note').textContent=note;
}

function showWrongAnswer(message,budgetExceeded=false,code='',interactionError=''){
 failFx();
 const scene=$('scene');scene.classList.remove('map-running','wrong-answer');void scene.offsetWidth;scene.classList.add('wrong-answer');
 setRunButton('Checking route…',true);say('The trail marker pauses at a fork…');
 checkTimer=setTimeout(()=>{
  scene.classList.remove('wrong-answer');running=false;failedAttempts++;playSound('error');setRunButton('Run code');
  if(budgetExceeded){$('run-score').textContent=message;renderAttemptDebrief(code,currentLevel,0,false,true);say(message,'error');return}
  renderAttemptDebrief(code,currentLevel,0,false,false,interactionError);
  if(failedAttempts>=4){hintsUsed=Math.max(1,hintsUsed);showStrongerHint();say(message,'error')}
  else say(message,'error');
 },reducedMotion.matches?350:760);
}

function runCode(){
 if(running||solved)return;
 if(stageAnswerIntegrity[currentLevel]){console.error(stageAnswerIntegrity[currentLevel]);say('This stage has a content setup issue. Please reload and report the stage.','error');return}
 if(selectedChoices.some(choice=>choice<0)){say('Choose one instruction for every step, then run the sequence.','error');return}
 if(!checkpointComplete()){say('Answer the prediction card before running this route.','error');return}
 const code=$('code-editor').value.toLowerCase().replace(/\/\/.*$/gm,'');
 const instructionCount=code.split('\n').map(line=>line.trim()).filter(line=>line&&!line.startsWith('//')).length;
 const attemptedLevel=currentLevel;
 const rules=missionRules(attemptedLevel);
 resetMachine(); running=true; setRunButton('Running…',true);
 setRunButton('Following trail…',true);startRunFx();playSound('run');say('The trail marker is following your route…');
 if(window.matchMedia('(max-width: 900px)').matches)$('machine').scrollIntoView({behavior:reducedMotion.matches?'auto':'smooth',block:'start'});
 checkTimer=setTimeout(()=>{
   $('scene').classList.remove('map-running');stopRunFx();
   const level=levels[attemptedLevel];
   if(instructionCount>rules.budget){showWrongAnswer(`Instruction budget exceeded: ${instructionCount}/${rules.budget}. Shorten the sequence and try again.`,true,code);return}
   if(!level.check(code)){showWrongAnswer('Not quite yet. Check each instruction and its order, then try again.',false,code);return}
   if(!checkpointCorrect(attemptedLevel)){showWrongAnswer('The instruction route is valid. Revisit the prediction card and try again.',false,code,'checkpoint');return}
   running=false;
   const cycles=estimatedCycles(attemptedLevel,instructionCount),onPace=cycles<=rules.cycleTarget;
   const starsThisRun=1+(onPace?1:0)+(failedAttempts===0?1:0),oldBest=progress.starsByStage[attemptedLevel]||0,bestStars=Math.max(oldBest,starsThisRun),newStars=bestStars-oldBest;
   progress.starsByStage[attemptedLevel]=bestStars;
   const badges=[];
   if(failedAttempts===0){awardMarker(attemptedLevel,'First try');badges.push('First try')}
   if(onPace){awardMarker(attemptedLevel,'Pace');badges.push('Pace')}
   if(hintsUsed===0){awardMarker(attemptedLevel,'No hint');badges.push('No hint')}
   saveProgress();
   solved=true; playSound('success'); say(`${level.feedback} · ${'★'.repeat(starsThisRun)}${'☆'.repeat(3-starsThisRun)} stars this run.`,'success'); setStoryComplete(true);
   $('run-score').textContent=`Stage cleared · ${'★'.repeat(bestStars)}${'☆'.repeat(3-bestStars)} best stars · ${instructionCount}/${rules.budget} instructions · ${cycles}/${rules.cycleTarget} cycles${badges.length?` · ${badges.join(' + ')}`:''}.`;
   const burst=$('reward-burst');burst.textContent=`${stageOutcome(chapterOfLevel(attemptedLevel))} · ${newStars?`+${newStars} ★`:`BEST · ${'★'.repeat(bestStars)}`}`;$('scene').classList.remove('rewarding');void $('scene').offsetWidth;$('scene').classList.add('rewarding');
   renderAttemptDebrief(code,attemptedLevel,cycles,true);
   $('marker-status').textContent=badges.length?`BADGES · ${badges.join(' · ')}`:`Best score: ${bestStars}/3 trail stars`;
   const chapter=chapterOfLevel(attemptedLevel),localStage=attemptedLevel-chapterStart(chapter);
   if(localStage>=progress.completedByChapter[chapter]){
    progress.completedByChapter[chapter]=localStage+1;
    if(localStage===stagesPerChapter-1&&chapter<chapterInfo.length-1)progress.unlockedChapters=Math.max(progress.unlockedChapters,chapter+2);
    saveProgress();
   }
   if(localStage===stagesPerChapter-1){progress.artifacts||=[];if(!progress.artifacts.includes(chapter))progress.artifacts.push(chapter);saveProgress()}
   justCleared=attemptedLevel;celebrate(starsThisRun,localStage===stagesPerChapter-1);setTimeout(()=>{justCleared=-1},1700);
   renderRoute();
   const chapterComplete=localStage===stagesPerChapter-1;
   setRunButton(chapterComplete?'Chapter complete':'Next stage',chapterComplete);
   play();
   if(chapterComplete)finishTimer=setTimeout(()=>showChapterFinish(chapter),reducedMotion.matches?900:cycleCount()*750+1400);
 },reducedMotion.matches?300:1850);
 $('scene').classList.add('map-running');
}
$('run-button').addEventListener('click',()=>{if(solved){loadStage(Math.min(currentLevel+1,levels.length-1));window.scrollTo({top:0});return}runCode()});
$('reset-code').addEventListener('click',resetCode);
function showStrongerHint(){
 const chapter=chapterOfLevel(currentLevel);
 const hints=[
  'Compare each instruction with the goal: identify the required input, operation, and destination, then check that values are ready before they are used.',
  'Trace the data direction. A read brings a memory value into a register; a write sends a register value to memory. Check that the same location is used where the task requires it.',
  'Track address reuse in order. Distinguish first access from repeated or neighboring accesses, and watch how the cache model handles each one.',
  'Follow dependencies between instructions. Find which operation produces each needed value, then consider whether independent work can keep the pipeline moving.',
  'Work backward from the requested final state. Check where each input comes from, how the result is calculated, and whether it reaches the required destination.'
 ];
 $('hint-label').textContent='Strategy hint';$('hint-text').textContent=hints[chapter];$('brief-hint').textContent='Use the stage goal to choose the specific values and instructions.';$('hint-panel').hidden=false;$('hint-button').setAttribute('aria-expanded','true');$('hint-button').textContent='Hide hint'
}
function toggleHint(){if($('hint-panel').hidden){hintsUsed++;if(failedAttempts>=4)showStrongerHint();else if(hintsUsed===1){$('hint-label').textContent='Conceptual nudge';$('hint-text').textContent='';$('brief-hint').textContent=levels[currentLevel].briefHint;$('hint-panel').hidden=false}else{$('hint-label').textContent='Comparable example';$('hint-text').textContent=levels[currentLevel].hint;$('brief-hint').textContent='Adapt the pattern to the values and registers in your goal.';$('hint-panel').hidden=false}$('hint-button').textContent='Hide hint';$('hint-button').setAttribute('aria-expanded','true')}else{$('hint-panel').hidden=true;$('hint-button').setAttribute('aria-expanded','false');$('hint-button').textContent=hintsUsed===1?'Show example hint':'Need a hint?'}}
$('hint-button').addEventListener('click',toggleHint);
$('step-back').addEventListener('click',()=>{pause();cycle=Math.max(1,cycle-1);renderMachine()});
$('step-forward').addEventListener('click',()=>{pause();cycle=Math.min(cycleCount(),cycle+1);renderMachine()});
$('replay').addEventListener('click',play);
$('continue-chapter').addEventListener('click',event=>{event.preventDefault();const next=Number($('finish-dialog').dataset.chapter)+1;if(next<progress.unlockedChapters)loadChapter(next)});
$('restart-chapter').addEventListener('click',restartChapter);
$('guide-button').addEventListener('click',()=>$('guide-dialog').showModal());
$('close-guide').addEventListener('click',()=>$('guide-dialog').close());
$('guide-dialog').addEventListener('click',event=>{if(event.target===$('guide-dialog'))$('guide-dialog').close()});
$('objective-button').addEventListener('click',()=>$('objective-dialog').showModal());
$('close-objective').addEventListener('click',()=>$('objective-dialog').close());
$('objective-dialog').addEventListener('click',event=>{if(event.target===$('objective-dialog'))$('objective-dialog').close()});
$('world-score').addEventListener('click',()=>{renderRelicCollection();$('relic-dialog').showModal()});
$('view-finale-relics').addEventListener('click',()=>{renderRelicCollection();$('relic-dialog').showModal()});
$('close-relics').addEventListener('click',()=>$('relic-dialog').close());
$('relic-dialog').addEventListener('click',event=>{if(event.target===$('relic-dialog'))$('relic-dialog').close()});
$('review-current-chapter').addEventListener('click',()=>openResultReview(false));
$('review-all-chapters').addEventListener('click',()=>openResultReview(true));
document.querySelectorAll('[data-review-category]').forEach(tab=>tab.addEventListener('click',()=>{reviewCategory=tab.dataset.reviewCategory;document.querySelectorAll('[data-review-category]').forEach(item=>item.setAttribute('aria-selected',String(item===tab)));renderResultReview()}));
$('close-review').addEventListener('click',()=>$('review-dialog').close());
$('review-dialog').addEventListener('click',event=>{if(event.target===$('review-dialog'))$('review-dialog').close()});
$('sound-toggle').addEventListener('click',()=>setSound(!soundOn));
function requestRestart(){if(!$('restart-confirm').open){$('restart-confirm').showModal();$('restart-cancel').focus()}}
function loadChapter(chapter){if(chapter<0||chapter>=progress.unlockedChapters)return;if($('review-dialog').open)$('review-dialog').close();if($('finish-dialog').open)$('finish-dialog').close();$('chapter-menu').open=false;currentChapter=chapter;progress.currentChapter=chapter;saveProgress();loadStage(chapterStart(chapter));window.scrollTo({top:0,behavior:'smooth'})}
function bindChapterPicker(container){container.addEventListener('click',event=>{const button=event.target instanceof Element?event.target.closest('button[data-chapter]'):null;if(!button||!container.contains(button)||button.disabled)return;event.preventDefault();loadChapter(Number(button.dataset.chapter))})}
bindChapterPicker($('chapter-menu-list'));
bindChapterPicker($('unlocked-chapters'));
function restartChapter(){const chapter=currentChapter,start=chapterStart(chapter);progress.completedByChapter[chapter]=0;progress.currentChapter=chapter;if($('finish-dialog').open)$('finish-dialog').close();saveProgress();robotStop=null;loadStage(start);window.scrollTo({top:0,behavior:'smooth'})}
let reviewChapter=0,reviewAllChapters=false,reviewCategory='registers';
const chapterPrinciples=[
 'Instructions are fetched and decoded, then use register, ALU, memory, and flag results as needed. The branch stage shows how equality in the flags can redirect the next instruction.',
 'STORE copies a register value into an addressed memory word; LOAD copies the word at that address into a register. Using the same address completes a round trip.',
 'A cache miss fetches a whole block; a later request to the same or neighboring word can hit while that block remains cached.',
 'Pipeline stages overlap, but a data dependency can make a consumer wait. Forwarding or independent work helps keep the pipeline moving; a taken branch flushes wrong-path work.',
 'Trace each value from its memory source through registers and the ALU to its destination. CMP sets the equality flag, and BEQ takes its target when the flag is set.'
];
const reviewEscape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function reviewValues(trace,group){const values={...(trace.init?.[group]||{})};(trace.writes||[]).forEach(([,kind,key,value])=>{if(kind===group)values[key]=value});return values}
function reviewStageContent(stage,category){
 const trace=traces[stage];
 if(category==='registers'){
  const values=reviewValues(trace,'reg'),shown=Object.entries(values).filter(([,value])=>value!=='—');
  return shown.length?`<p>${shown.map(([key,value])=>`<code>${reviewEscape(key)} = ${reviewEscape(value)}</code>`).join(' · ')}</p>`:'<p class="review-empty">No register result was recorded in this stage.</p>';
 }
 if(category==='memory'){
  const values=reviewValues(trace,'mem'),shown=Object.entries(values).filter(([,value])=>value!=='—');
  const memoryLine=shown.length?`<p><b>Memory:</b> ${shown.map(([key,value])=>`<code>MEM[${reviewEscape(key)}] = ${reviewEscape(value)}</code>`).join(' · ')}</p>`:'';
  const extras=reviewValues(trace,'extra'),cacheEntries=Object.entries(extras).filter(([key])=>/cache|^0x[\da-f]+$/i.test(key));
  const cacheLine=cacheEntries.length?`<p><b>Cache:</b> ${cacheEntries.map(([key,value])=>`<code>${reviewEscape(key)} = ${reviewEscape(value)}</code>`).join(' · ')}</p>`:'';
  return memoryLine+cacheLine||'<p class="review-empty">No memory or cache result was recorded in this stage.</p>';
 }
 if(category==='flags'){
  const values=reviewValues(trace,'extra'),flags=Object.entries(values).filter(([key,value])=>/^(Z|N|C|V|ZERO|NEGATIVE|CARRY|OVERFLOW)$/i.test(key)&&value!=='—');
  return flags.length?`<p>${flags.map(([key,value])=>`<code>${reviewEscape(key)} = ${reviewEscape(value)}</code>`).join(' · ')}</p>`:'<p class="review-empty">No condition flags were changed in this stage.</p>';
 }
 const rows=trace.rows||[],total=Math.max(0,...rows.map(row=>row.cells.length));
 if(!rows.length)return '<p class="review-empty">No pipeline timing was recorded in this stage.</p>';
 const columns=Array.from({length:total},(_,cycle)=>`<th scope="col">${cycle+1}</th>`).join('');
 const timingRows=rows.map((row,index)=>`<tr><th scope="row"><small>${index+1}</small><code>${reviewEscape(row.op)}</code></th>${Array.from({length:total},(_,cycle)=>{const cell=row.cells[cycle]||'';return `<td>${cell?`<span class="${cellKind(cell)}">${reviewEscape(cellText(cell))}</span>`:''}</td>`}).join('')}</tr>`).join('');
 return `<div class="review-timing-wrap" role="region" aria-label="Pipeline timing by cycle" tabindex="0"><table class="review-timing"><thead><tr><th scope="col">Instruction</th>${columns}</tr></thead><tbody>${timingRows}</tbody></table></div><p class="review-pipeline-explanation">${reviewEscape(trace.note||'')}</p>`;
}
function renderResultReview(){
 const chapters=reviewAllChapters?chapterInfo.map((_,index)=>index):[reviewChapter];
 $('review-results').setAttribute('aria-labelledby',`review-tab-${reviewCategory}`);
 $('review-results').innerHTML=chapters.map(chapter=>`<section class="review-chapter">${reviewAllChapters?`<h3>Chapter ${chapter+1} · ${reviewEscape(chapterInfo[chapter].title)}</h3>`:''}<aside class="review-principle"><b>PRINCIPLE TO REMEMBER</b><p>${reviewEscape(chapterPrinciples[chapter])}</p></aside>${Array.from({length:stagesPerChapter},(_,local)=>{const stage=chapterStart(chapter)+local;return `<details class="review-stage" ${reviewAllChapters?'':'open'}><summary><small>STAGE ${local+1}</small>${reviewEscape(levels[stage].name)}</summary><div class="review-stage-body">${reviewStageContent(stage,reviewCategory)}</div></details>`}).join('')}</section>`).join('');
}
function openResultReview(allChapters){
 reviewAllChapters=allChapters;reviewChapter=Number($('finish-dialog').dataset.chapter)||0;reviewCategory='registers';
 $('review-title').textContent=allChapters?'All chapter results':`${chapterInfo[reviewChapter].title} · Results`;
 $('review-intro').textContent=allChapters?'Review the recorded register values, memory and cache state, condition flags, and pipeline timing from every chapter.':'Review the recorded register values, memory and cache state, condition flags, and pipeline timing from this chapter’s five stages.';
 document.querySelectorAll('[data-review-category]').forEach(tab=>tab.setAttribute('aria-selected',String(tab.dataset.reviewCategory===reviewCategory)));
 renderResultReview();$('review-dialog').showModal();
}
function showChapterFinish(chapter){
 currentChapter=chapter;progress.currentChapter=chapter;saveProgress();
 const final=chapter===chapterInfo.length-1;
 $('finish-dialog').dataset.chapter=String(chapter);$('review-current-chapter').textContent=final?'Review Chapter 5 results':'Review chapter results';$('review-all-chapters').hidden=!final;
 const chapterData=chapterInfo[chapter],chapterStars=progress.starsByStage.slice(chapterStart(chapter),chapterStart(chapter)+stagesPerChapter).reduce((sum,value)=>sum+(Number(value)||0),0);
 $('finish-eyebrow').textContent=final?'ALL CHAPTERS COMPLETE':`CHAPTER ${chapter+1} COMPLETE`;
 $('finish-title').textContent=final?'Congratulations, trailblazer!':`${chapterInfo[chapter].title} complete.`;
 $('finish-copy').textContent=final?`You completed the whole trail and collected all five relics. You earned ${totalStars()} of 75 stars; revisit any unlocked chapter to improve your score.`:`You cleared all five stages and recovered the ${chapterData.artifact.name}. Continue along the trail or revisit an unlocked chapter to earn more stars.`;
 $('artifact-icon').textContent=chapterData.artifact.icon;$('artifact-name').textContent=chapterData.artifact.name;
 $('finish-count').textContent=`${chapterStars}/15`;$('finish-summary-title').textContent=`Trail stars · ${chapterData.title}`;$('finish-summary-topic').textContent=chapterData.topic;
 const next=$('continue-chapter');next.hidden=final;next.textContent=`Continue to Chapter ${chapter+2} →`;
 $('unlocked-chapters').innerHTML=`<span class="chapter-picker-label">CHOOSE AN UNLOCKED CHAPTER</span><div>${Array.from({length:progress.unlockedChapters},(_,i)=>`<button class="chapter-choice ${i===chapter?'current':''}" type="button" data-chapter="${i}" ${i===chapter?'aria-current="true"':''}>Chapter ${i+1}<small>${chapterInfo[i].title}</small></button>`).join('')}</div>`;
 $('restart-chapter').textContent=`Restart Chapter ${chapter+1}`;
 if(!$('finish-dialog').open)$('finish-dialog').showModal();
}
function restartGame(){progress={completedByChapter:[0,0,0,0,0],unlockedChapters:1,currentChapter:0,markers:{},starsByStage:Array(levels.length).fill(0),artifacts:[]};saveProgress();if($('restart-confirm').open)$('restart-confirm').close();if($('finish-dialog').open)$('finish-dialog').close();robotStop=null;loadStage(0);window.scrollTo({top:0})}
$('restart-top').addEventListener('click',requestRestart);
$('restart-cancel').addEventListener('click',()=>$('restart-confirm').close());
$('restart-confirm-button').addEventListener('click',restartGame);
$('finish-dialog').addEventListener('cancel',event=>event.preventDefault());
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&!document.querySelector('dialog[open]')){e.preventDefault();if(!solved)runCode()}});
loadStage(currentLevel);
setSound(true);
const resumeAudio=()=>{if(soundOn&&audioContext?.state==='suspended')audioContext.resume().then(()=>{if(soundOn)$('sound-label').textContent='Sound on'}).catch(()=>{})};
document.addEventListener('pointerdown',resumeAudio,{passive:true});
document.addEventListener('keydown',resumeAudio);
