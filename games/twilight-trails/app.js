let levels = [
  {name:'The first cycle',short:'The first cycle',region:'THE CONTROL ROOM',title:'Wake the processor.',subtitle:'Every instruction takes a path.',objective:'Move a value into a register and watch one instruction travel through the CPU.',skill:'Instruction cycle',difficulty:'GENTLE',goal:'Write one instruction that stores a value.',brief:'A message for the CPU',description:'The processor is waiting. Write an instruction that places a value in a register. Run it to see the control unit fetch, decode, and execute your instruction.',hint:'Think about which instruction copies a value into a register.',briefHint:'The register is a small storage location inside the CPU. Choose a value and a register for it.',code:'// Put the value 1 in register R1\nMOV R1, 1',check:s=>/\bmov\s+r1\s*,\s*1\b/.test(s),feedback:'Fetched from instruction memory → decoded as MOV → executed. R1 now holds 1.',stages:['FETCH','DECODE','EXECUTE'],readout:'R1 ← 1'},
  {name:'The silver register',short:'The silver register',region:'THE ALU CHAMBER',title:'Let the ALU add.',subtitle:'Registers hold the values. The ALU does the work.',objective:'Give the ALU a value from a register, combine it with another register value, and save the result.',skill:'Registers + ALU',difficulty:'WANDERING',goal:'Use registers and the ALU to calculate a result.',brief:'Two values, one answer',description:'The ALU works with values supplied by registers. Prepare a value, then use the ALU to combine register inputs and save the result somewhere new.',hint:'An arithmetic instruction reads its inputs from registers and writes its answer to a destination register.',briefHint:'Plan the steps: prepare an input value, perform an arithmetic operation, then keep its result.',code:'// Load a value, then add it to itself\nMOV R1, 4\nADD R2, R1, R1',check:s=>{const mov=s.search(/\bmov\s+r1\s*,\s*4\b/),add=s.search(/\badd\s+r2\s*,\s*r1\s*,\s*r1\b/);return mov>=0&&add>mov},feedback:'The ALU read both inputs from R1, added 4 + 4, and wrote 8 back to R2.',stages:['FETCH','DECODE','EXECUTE','WRITEBACK'],readout:'R1 ← 4   ·   R2 ← 8'},
  {name:'The memory store',short:'Save for later',region:'THE MEMORY STORE',title:'Save a value, bring it back.',subtitle:'Registers are quick. Memory keeps data for later.',objective:'Put a value in a register, save it to memory, then load it back into another register.',skill:'Memory read + write',difficulty:'TWISTING',goal:'Store a value, then load it from memory.',brief:'A note for the journey',description:'Registers are small storage spaces inside the CPU. Main memory can hold data between operations. Move a value from a register into memory, then retrieve it into a different register.',hint:'A store copies register data out to memory. A load brings memory data into a register.',briefHint:'Think about the order: create the value first, store it at an address, then read that same address.',code:'// Save a value to memory, then load it back\nMOV R1, 7\nSTORE R1, [0x10]\nLOAD R2, [0x10]',check:s=>{const mov=s.search(/\bmov\s+r1\s*,\s*7\b/),store=s.search(/\bstore\s+r1\s*,\s*\[0x10\]/),load=s.search(/\bload\s+r2\s*,\s*\[0x10\]/);return mov>=0&&store>mov&&load>store},feedback:'R1 was written to memory at 0x10, then read back into R2. The data survived the trip outside the CPU registers.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'MEM[0x10] → R2'},
  {name:'Memory in the mist',short:'Cache the trail',region:'THE CACHE FOREST',title:'Find the cached path.',subtitle:'Nearby memory can save a long trip.',objective:'Read from one memory location twice and observe how the cache changes the second access.',skill:'Cache hit + miss',difficulty:'WANDERING',goal:'Compare two reads from the same memory location.',brief:'A faster way to remember',description:'The cache keeps recently used memory nearby. Read a location, then access it again and compare the two trips.',hint:'A cache miss brings data closer; a later access to that data may be quicker.',briefHint:'Keep the location consistent so you can compare the first and second access.',code:'// First access: miss, fetch block from memory\nLOAD R1, [0x10]\n// Second access: hit in the cache\nLOAD R1, [0x10]',check:s=>(s.match(/\bload\s+r1\s*,\s*\[0x10\]/g)||[]).length>=2,feedback:'First load: cache miss, block fetched from main memory. Second load: cache hit, value returned faster.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'0x10 · MISS → HIT'},
  {name:'A fork in the code',short:'Choose a branch',region:'THE BRANCHING RIDGE',title:'Choose the branch.',subtitle:'A decision can change the next instructions.',objective:'Set up a comparison so the processor chooses the cabin path when the values match.',skill:'Compare + branch',difficulty:'WILDER',goal:'Compare values and take a conditional branch.',brief:'Two paths at twilight',description:'The processor can compare register values and use the result to choose what happens next. Make the values match, then direct execution toward the cabin.',hint:'A comparison updates condition flags. A conditional branch checks those flags.',briefHint:'The comparison must happen after the values are prepared and before the path is chosen.',code:'// Set equal values and compare them\nMOV R1, 5\nMOV R2, 5\nCMP R1, R2\nBEQ cabin',check:s=>{const r1=s.search(/\bmov\s+r1\s*,\s*5\b/),r2=s.search(/\bmov\s+r2\s*,\s*5\b/),cmp=s.search(/\bcmp\s+r1\s*,\s*r2\b/),branch=s.search(/\bbeq\s+cabin\b/);return r1>=0&&r2>r1&&cmp>r2&&branch>cmp},feedback:'CMP sets the equal flag. BEQ is taken; the processor redirects fetch and flushes instructions from the wrong path.',stages:['FETCH','DECODE','EXECUTE','FLUSH'],readout:'Z = 1   ·   BEQ TAKEN'},
  {name:'The last instruction',short:'Pipeline timing',region:'THE PIPELINE PASS',title:'Keep the pipeline moving.',subtitle:'Dependencies can make an instruction wait.',objective:'Write a short sequence that uses freshly loaded data safely before storing the result.',skill:'Pipeline + RAW hazard',difficulty:'UNTAMED',goal:'Avoid a data hazard in the pipeline.',brief:'A value still on its way',description:'A later instruction needs data that an earlier instruction is still fetching. Arrange your sequence so the data is ready before it is used, then store the result.',hint:'A RAW hazard happens when an instruction reads a value before an earlier instruction writes it.',briefHint:'Check the order carefully: the value must be loaded, become available, then be used before storing.',code:'// LOAD produces R1; the next ADD needs it\nLOAD R1, [0x10]\nNOP\nADD R2, R1, R3\nSTORE R2, [0x14]',check:s=>{const load=s.indexOf('load r1, [0x10]'),nop=s.indexOf('nop'),add=s.indexOf('add r2, r1, r3'),store=s.indexOf('store r2, [0x14]');return load>=0&&nop>load&&add>nop&&store>add},feedback:'The NOP creates one bubble. LOAD writes R1 before ADD reads it, resolving the RAW dependency.',stages:['FETCH','DECODE','STALL','EXECUTE','WRITEBACK'],readout:'RAW: R1   ·   1 BUBBLE'},
];

// Keep the original five CPU foundations, then add dedicated memory and
// pipeline chapters. The original load-use lesson becomes Pipeline stage 1.
const pipelineFoundation = levels.pop();
const chapterInfo = [
  {title:'CPU Foundations',topic:'Instruction cycle, registers, ALU, and control flow'},
  {title:'Memory & Storage',topic:'Addresses, reads and writes, locality, and cache behavior'},
  {title:'Pipeline & Performance',topic:'Pipeline hazards, forwarding, branch flushes, and throughput'}
];
const makeLesson = fields => ({region:'THE NIGHT TRAIL',difficulty:'WANDERING',stages:['FETCH','DECODE','EXECUTE','MEMORY','WRITEBACK'],...fields});
const chapterTwoLevels = [
 makeLesson({name:'Addressing the archive',short:'Find the address',region:'THE MEMORY ARCHIVE',title:'Read the right address.',subtitle:'Memory returns the value stored at an address.',objective:'Load the value held at address 0x20 into R1.',skill:'Memory addresses',goal:'Read from address 0x20 into R1.',brief:'A labeled drawer',description:'Each memory address identifies a location. Choose the load that reads the requested location into the requested register.',hint:'LOAD copies data from memory into a register.',briefHint:'Check both parts of the instruction: the destination register and the address.',code:'LOAD R1, [0x20]',check:s=>/\bload\s+r1\s*,\s*\[0x20\]/.test(s),feedback:'The address 0x20 selected the stored value, and the memory read placed it in R1.',readout:'MEM[0x20] → R1'}),
 makeLesson({name:'A round trip through memory',short:'Store, then load',region:'THE MEMORY ARCHIVE',title:'Write it, then read it.',subtitle:'A store saves a value; a load retrieves it.',objective:'Put 9 in R1, store it at 0x20, and load it into R2.',skill:'Memory read + write',goal:'Store and retrieve the same value.',brief:'Leave a note for later',description:'Follow the data from a register to memory and back into another register. The order matters: prepare the value, store it, then load it.',hint:'Use STORE to write register data and LOAD to read it back.',briefHint:'The store and load should use the same address.',code:'MOV R1, 9\nSTORE R1, [0x20]\nLOAD R2, [0x20]',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*9\b/),b=s.search(/\bstore\s+r1\s*,\s*\[0x20\]/),c=s.search(/\bload\s+r2\s*,\s*\[0x20\]/);return a>=0&&b>a&&c>b},feedback:'R1 was saved at 0x20, then the memory read restored that value in R2.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'MEM[0x20] = 9'}),
 makeLesson({name:'Nearby pages',short:'Read neighboring data',region:'THE MEMORY ARCHIVE',title:'Read nearby data.',subtitle:'Programs often work with neighboring addresses.',objective:'Load the values at 0x10 and 0x14 into R1 and R2.',skill:'Sequential access',goal:'Read two neighboring memory locations.',brief:'Two pages side by side',description:'Addresses 0x10 and 0x14 identify neighboring words. Read each into a different register so both values are available to the CPU.',hint:'Use two LOAD instructions with different destination registers.',briefHint:'The second address is the next word after 0x10.',code:'LOAD R1, [0x10]\nLOAD R2, [0x14]',check:s=>/\bload\s+r1\s*,\s*\[0x10\]/.test(s)&&/\bload\s+r2\s*,\s*\[0x14\]/.test(s),feedback:'Both neighboring words were fetched from memory into separate registers.',readout:'MEM[0x10, 0x14] → R1, R2'}),
 makeLesson({name:'The returning page',short:'Reuse cached data',region:'THE CACHE ARCHIVE',title:'Reuse a recent read.',subtitle:'A cache keeps recently used data close to the CPU.',objective:'Read address 0x10, access another address, then read 0x10 again.',skill:'Cache locality',goal:'Recognize a repeated memory access.',brief:'A familiar page',description:'The first access brings a memory block into cache. Reusing the same address can be served from that nearby copy.',hint:'Repeat the LOAD from 0x10 after the other instruction.',briefHint:'The repeated address is the key to observing reuse.',code:'LOAD R1, [0x10]\nLOAD R2, [0x20]\nLOAD R1, [0x10]',check:s=>{const a=s.indexOf('load r1, [0x10]'),b=s.indexOf('load r2, [0x20]'),c=s.lastIndexOf('load r1, [0x10]');return a>=0&&b>a&&c>b},feedback:'The later access reused the recently fetched 0x10 block. Nearby cache data avoids another trip to main memory.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'0x10 · REUSED'}),
 makeLesson({name:'Save the changed value',short:'Update stored data',region:'THE MEMORY ARCHIVE',title:'Keep the new value.',subtitle:'A later read sees the most recent store.',objective:'Store 3 at address 0x14, then load it into R2.',skill:'Memory updates',goal:'Read back the updated value.',brief:'Replace yesterday’s note',description:'Writing to an address changes the value held there. Load from that address afterward to confirm the update.',hint:'Store before you load.',briefHint:'Both instructions should use address 0x14.',code:'MOV R1, 3\nSTORE R1, [0x14]\nLOAD R2, [0x14]',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*3\b/),b=s.search(/\bstore\s+r1\s*,\s*\[0x14\]/),c=s.search(/\bload\s+r2\s*,\s*\[0x14\]/);return a>=0&&b>a&&c>b},feedback:'The store updated 0x14, and the following load returned the new value to R2.',stages:['FETCH','DECODE','MEMORY','WRITEBACK'],readout:'MEM[0x14] → R2 = 3'})
];
const chapterThreeLevels = [
 makeLesson({name:'Independent work',short:'Keep work moving',region:'THE PIPELINE PASS',title:'Overlap independent work.',subtitle:'A pipeline works on several instructions at once.',objective:'Load 2 and 3 into registers, then add them into R3.',skill:'Pipeline overlap',goal:'Keep independent instructions flowing.',brief:'Three instructions in motion',description:'While one instruction advances, later instructions can use other pipeline stages. Prepare two values, then add them.',hint:'The two MOV instructions do not depend on each other.',briefHint:'Place the ADD after both values have been prepared.',code:'MOV R1, 2\nMOV R2, 3\nADD R3, R1, R2',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*2\b/),b=s.search(/\bmov\s+r2\s*,\s*3\b/),c=s.search(/\badd\s+r3\s*,\s*r1\s*,\s*r2\b/);return a>=0&&b>a&&c>b},feedback:'The instructions overlap across fetch, decode, execute, memory, and writeback. R3 receives 5.',readout:'R3 ← 5'}),
 makeLesson({name:'Forward the result',short:'Forward a value',region:'THE PIPELINE PASS',title:'Pass data straight ahead.',subtitle:'Forwarding supplies a result before writeback.',objective:'Create 4 in R1, then use it immediately in an ADD to produce 8 in R2.',skill:'Data forwarding',goal:'Use a fresh result without waiting for writeback.',brief:'A shortcut between stages',description:'The pipeline can forward a result directly to the next instruction. That avoids waiting until the value is written back to the register file.',hint:'Put MOV before ADD and use R1 as both inputs.',briefHint:'This dependency is handled by forwarding in this model.',code:'MOV R1, 4\nADD R2, R1, R1',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*4\b/),b=s.search(/\badd\s+r2\s*,\s*r1\s*,\s*r1\b/);return a>=0&&b>a},feedback:'Forwarding sent the new R1 value directly to the ALU, so ADD did not need to wait for writeback.',readout:'FORWARD · R2 ← 8'}),
 makeLesson({name:'Clear the wrong path',short:'Flush a branch',region:'THE BRANCHING RIDGE',title:'Redirect after a branch.',subtitle:'A taken branch discards work from the wrong path.',objective:'Set equal values, compare them, then branch to cabin.',skill:'Branch flush',goal:'Make the CPU take the cabin branch.',brief:'The trail splits',description:'When BEQ is taken, instructions fetched from the old path must be flushed while the CPU redirects to the target.',hint:'CMP sets the equal flag before BEQ checks it.',briefHint:'Prepare both values, compare, then branch.',code:'MOV R1, 5\nMOV R2, 5\nCMP R1, R2\nBEQ cabin',check:s=>{const a=s.search(/\bmov\s+r1\s*,\s*5\b/),b=s.search(/\bmov\s+r2\s*,\s*5\b/),c=s.search(/\bcmp\s+r1\s*,\s*r2\b/),d=s.search(/\bbeq\s+cabin\b/);return a>=0&&b>a&&c>b&&d>c},feedback:'The equal flag was set, BEQ redirected fetch, and wrong-path instructions were flushed.',stages:['FETCH','DECODE','EXECUTE','FLUSH'],readout:'BEQ TAKEN · FLUSH'}),
 makeLesson({name:'Avoid the long wait',short:'Schedule around a load',region:'THE PIPELINE PASS',title:'Fill the load delay.',subtitle:'Independent work can keep the pipeline busy.',objective:'Load R1, do independent work, then use R1 in the ADD.',skill:'Hazard scheduling',goal:'Place useful work between a load and its dependent instruction.',brief:'Use the waiting time',description:'A load result may not be ready for the next instruction. Schedule an independent instruction in between so the pipeline can keep moving.',hint:'MOV R3, 2 is independent of the load into R1.',briefHint:'The ADD must come after both the load and the independent MOV.',code:'LOAD R1, [0x10]\nMOV R3, 2\nADD R2, R1, R3',check:s=>{const a=s.search(/\bload\s+r1\s*,\s*\[0x10\]/),b=s.search(/\bmov\s+r3\s*,\s*2\b/),c=s.search(/\badd\s+r2\s*,\s*r1\s*,\s*r3\b/);return a>=0&&b>a&&c>b},feedback:'The independent MOV filled the delay. Forwarding supplies the loaded value to ADD without an extra bubble.',readout:'LOAD · MOV · ADD'})
];
levels=[...levels,...chapterTwoLevels,pipelineFoundation,...chapterThreeLevels];
const stagesPerChapter=5;
const chapterStart=chapter=>chapter*stagesPerChapter;
const chapterOfLevel=index=>Math.floor(index/stagesPerChapter);

const $ = id => document.getElementById(id);
const storeKey = 'twilight-trails-cpu-progress-v1';
let progress = loadProgress();
let currentChapter = Math.min(progress.currentChapter,progress.unlockedChapters-1);
let currentLevel = chapterStart(currentChapter)+Math.min(progress.completedByChapter[currentChapter],stagesPerChapter-1);
let instructionChoices = [
  [{prompt:'Choose an instruction for the register.',answer:'MOV R1, 1',options:['MOV R1, 2','MOV R2, 1','ADD R1, R1, R1']}],
  [{prompt:'Choose how to prepare a register value.',answer:'MOV R1, 4',options:['MOV R2, 4','MOV R1, 2','LOAD R1, [0x10]']},{prompt:'Choose how the ALU combines register values.',answer:'ADD R2, R1, R1',options:['ADD R1, R2, R2','SUB R2, R1, R1','ADD R2, R1, R2']}],
  [{prompt:'Choose a value to put in a register.',answer:'MOV R1, 7',options:['MOV R1, 9','MOV R2, 7','LOAD R1, [0x10]']},{prompt:'Choose where to save that register value.',answer:'STORE R1, [0x10]',options:['STORE R1, [0x20]','STORE R2, [0x10]','LOAD R1, [0x10]']},{prompt:'Choose how to retrieve the value into another register.',answer:'LOAD R2, [0x10]',options:['LOAD R2, [0x20]','LOAD R1, [0x10]','STORE R2, [0x10]']}],
  [{prompt:'Choose the first memory access.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']},{prompt:'Choose the second memory access.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']}],
  [{prompt:'Choose the first value.',answer:'MOV R1, 5',options:['MOV R1, 3','MOV R2, 5','LOAD R1, [0x10]']},{prompt:'Choose the second value.',answer:'MOV R2, 5',options:['MOV R2, 8','MOV R1, 5','LOAD R2, [0x10]']},{prompt:'Choose how to compare the values.',answer:'CMP R1, R2',options:['ADD R1, R2, R1','CMP R2, R1','SUB R1, R2, R1']},{prompt:'Choose the path to take when they match.',answer:'BEQ cabin',options:['BNE cabin','BGT cabin','JMP cabin']}],
  [{prompt:'Choose the memory instruction that produces the needed value.',answer:'LOAD R1, [0x10]',options:['LOAD R3, [0x10]','LOAD R1, [0x14]','STORE R1, [0x10]']},{prompt:'The next step needs that value. How can you make it wait?',answer:'NOP',options:['ADD R2, R1, R3','MOV R1, 0','STORE R1, [0x10]']},{prompt:'Choose the instruction that uses the loaded value.',answer:'ADD R2, R1, R3',options:['ADD R3, R2, R1','ADD R2, R3, R3','SUB R2, R1, R3']},{prompt:'Choose where to store the result.',answer:'STORE R2, [0x14]',options:['STORE R1, [0x10]','STORE R2, [0x10]','LOAD R2, [0x14]']}]
];
const foundationChoices=instructionChoices;
const chapterTwoChoices=[
 [{prompt:'Choose the requested memory read.',answer:'LOAD R1, [0x20]',options:['LOAD R2, [0x20]','LOAD R1, [0x10]','STORE R1, [0x20]']}],
 [{prompt:'Prepare the value.',answer:'MOV R1, 9',options:['MOV R2, 9','MOV R1, 3','LOAD R1, [0x20]']},{prompt:'Save it at 0x20.',answer:'STORE R1, [0x20]',options:['STORE R1, [0x10]','STORE R2, [0x20]','LOAD R1, [0x20]']},{prompt:'Read it into R2.',answer:'LOAD R2, [0x20]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R2, [0x20]']}],
 [{prompt:'Read the first word.',answer:'LOAD R1, [0x10]',options:['LOAD R2, [0x10]','LOAD R1, [0x14]','STORE R1, [0x10]']},{prompt:'Read its neighbor.',answer:'LOAD R2, [0x14]',options:['LOAD R1, [0x14]','LOAD R2, [0x20]','STORE R2, [0x14]']}],
 [{prompt:'Read address 0x10.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']},{prompt:'Access another address.',answer:'LOAD R2, [0x20]',options:['LOAD R2, [0x10]','LOAD R1, [0x14]','STORE R2, [0x20]']},{prompt:'Reuse the first address.',answer:'LOAD R1, [0x10]',options:['LOAD R1, [0x20]','LOAD R2, [0x10]','STORE R1, [0x10]']}],
 [{prompt:'Put 3 in R1.',answer:'MOV R1, 3',options:['MOV R2, 3','MOV R1, 9','LOAD R1, [0x14]']},{prompt:'Update address 0x14.',answer:'STORE R1, [0x14]',options:['STORE R1, [0x10]','STORE R2, [0x14]','LOAD R1, [0x14]']},{prompt:'Read the updated value into R2.',answer:'LOAD R2, [0x14]',options:['LOAD R1, [0x14]','LOAD R2, [0x10]','STORE R2, [0x14]']}]
];
const chapterThreeChoices=[
 [{prompt:'Choose independent work for the first register.',answer:'MOV R1, 2',options:['MOV R2, 2','LOAD R1, [0x10]','ADD R1, R1, R1']},{prompt:'Prepare the second value.',answer:'MOV R2, 3',options:['MOV R1, 3','LOAD R2, [0x14]','ADD R2, R1, R1']},{prompt:'Add both values into R3.',answer:'ADD R3, R1, R2',options:['ADD R2, R1, R1','SUB R3, R1, R2','ADD R3, R2, R2']}],
 [{prompt:'Create the value that will be forwarded.',answer:'MOV R1, 4',options:['MOV R2, 4','MOV R1, 2','LOAD R1, [0x10]']},{prompt:'Use R1 immediately in the ALU.',answer:'ADD R2, R1, R1',options:['ADD R1, R2, R2','SUB R2, R1, R1','ADD R2, R1, R2']}],
 [{prompt:'Set the first value.',answer:'MOV R1, 5',options:['MOV R1, 3','MOV R2, 5','LOAD R1, [0x10]']},{prompt:'Set an equal value.',answer:'MOV R2, 5',options:['MOV R2, 8','MOV R1, 5','LOAD R2, [0x10]']},{prompt:'Compare the registers.',answer:'CMP R1, R2',options:['ADD R1, R2, R1','CMP R2, R1','SUB R1, R2, R1']},{prompt:'Take the path when equal.',answer:'BEQ cabin',options:['BNE cabin','BGT cabin','JMP cabin']}],
 [{prompt:'Load the value needed by the ADD.',answer:'LOAD R1, [0x10]',options:['LOAD R3, [0x10]','LOAD R1, [0x14]','STORE R1, [0x10]']},{prompt:'Schedule independent work.',answer:'MOV R3, 2',options:['MOV R1, 2','ADD R2, R1, R3','STORE R3, [0x10]']},{prompt:'Use both values in the ADD.',answer:'ADD R2, R1, R3',options:['ADD R3, R2, R1','ADD R2, R3, R3','SUB R2, R1, R3']}]
];
instructionChoices=[...foundationChoices.slice(0,5),...chapterTwoChoices,foundationChoices[5],...chapterThreeChoices];
let selectedChoices = [];
let activeOptions = [];
let exampleRevealed = false;
let audioContext = null;
let musicGain = null;
let effectsGain = null;
let soundOn = true;
let musicStep = 0;
let musicTimer = null;
const twilightChords = [
 [164.81,196,246.94,293.66], [130.81,164.81,196,246.94],
 [146.83,220,293.66,329.63], [110,164.81,196,246.94]
];
const twilightMelody = [329.63,392,493.88,392,329.63,293.66,246.94,293.66];

function ensureAudio(){
 const AudioContextClass=window.AudioContext||window.webkitAudioContext;
 if(!AudioContextClass)return false;
 if(audioContext)return true;
 audioContext=new AudioContextClass();
 const master=audioContext.createGain(); master.gain.value=.72; master.connect(audioContext.destination);
 musicGain=audioContext.createGain(); musicGain.gain.value=0; musicGain.connect(master);
 effectsGain=audioContext.createGain(); effectsGain.gain.value=.55; effectsGain.connect(master);
 const lowpass=audioContext.createBiquadFilter(); lowpass.type='lowpass'; lowpass.frequency.value=950; lowpass.connect(musicGain);
 // A slow, warm chord bed gives the forest a calm twilight mood.
 audioContext._twilightOscillators=[];
 twilightChords[0].forEach((frequency,index)=>{
   const oscillator=audioContext.createOscillator(), envelope=audioContext.createGain();
   oscillator.type=index===0?'triangle':'sine'; oscillator.frequency.value=frequency;
   oscillator.detune.value=index%2?3:-3; envelope.gain.value=index===0?.12:.075;
   oscillator.connect(envelope); envelope.connect(lowpass); oscillator.start(); audioContext._twilightOscillators.push(oscillator);
 });
 musicTimer=window.setInterval(tickMusic,1500);
 tickMusic();
 return true;
}
function tickMusic(){
 if(!audioContext||audioContext.state!=='running'||!soundOn)return;
 const now=audioContext.currentTime, chordIndex=Math.floor(musicStep/8)%twilightChords.length;
 if(musicStep%8===0){
   const chord=twilightChords[chordIndex];
   audioContext._twilightOscillators?.forEach((oscillator,index)=>oscillator.frequency.setTargetAtTime(chord[index],now,1.8));
 }
 const frequency=twilightMelody[musicStep%twilightMelody.length];
 const oscillator=audioContext.createOscillator(), envelope=audioContext.createGain(), filter=audioContext.createBiquadFilter();
 oscillator.type='sine'; oscillator.frequency.value=frequency;
 filter.type='lowpass'; filter.frequency.value=1800;
 envelope.gain.setValueAtTime(.0001,now); envelope.gain.exponentialRampToValueAtTime(.035,now+.035); envelope.gain.exponentialRampToValueAtTime(.0001,now+1.05);
 oscillator.connect(filter); filter.connect(envelope); envelope.connect(musicGain); oscillator.start(now); oscillator.stop(now+1.1);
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
  if(p?.version===3&&Array.isArray(p.completedByChapter))return {completedByChapter:[0,1,2].map(i=>Math.max(0,Math.min(5,p.completedByChapter[i]||0))),unlockedChapters:Math.max(1,Math.min(3,p.unlockedChapters||1)),currentChapter:Math.max(0,Math.min(2,p.currentChapter||0))};
  const legacy=Math.max(0,Math.min(6,p?.completed||0));
  return {completedByChapter:[Math.min(5,legacy),0,0],unlockedChapters:legacy>=5?2:1,currentChapter:0};
 }catch{return {completedByChapter:[0,0,0],unlockedChapters:1,currentChapter:0}}
}
function saveProgress(){progress.currentChapter=currentChapter;localStorage.setItem(storeKey,JSON.stringify({...progress,version:3}));}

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
 {rows:[{op:'MOV R1, 9',cells:pipe(0)},{op:'STORE R1, [0x20]',cells:pipe(1)},{op:'LOAD R2, [0x20]',cells:pipe(2)}],init:{reg:{R1:'—',R2:'—'},mem:{'0x20':'4'}},writes:[[5,'reg','R1','9'],[6,'mem','0x20','9'],[7,'reg','R2','9']],note:'The store updates address 0x20. The later load returns the new value.'},
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0)},{op:'LOAD R2, [0x14]',cells:pipe(1)}],init:{reg:{R1:'—',R2:'—'},mem:{'0x10':'A','0x14':'B'}},writes:[[5,'reg','R1','A'],[6,'reg','R2','B']],note:'The CPU read neighboring words into separate registers.'},
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R2, [0x20]',cells:pipe(1,['IF','ID','EX','MISS','MISS','MEM','WB'])},{op:'LOAD R1, [0x10]',cells:pipe(2,['IF','ID','EX','HOLD','HOLD','MEM','WB'])}],init:{reg:{R1:'—',R2:'—'},mem:{'0x10':'A','0x20':'B'},extra:{'Cache':'empty'}},extraTitle:'Cache',writes:[[4,'extra','Cache','0x10 miss'],[6,'reg','R1','A'],[7,'extra','Cache','0x20 miss'],[8,'reg','R2','B'],[9,'extra','Cache','0x10 hit'],[10,'reg','R1','A']],note:'The third access reuses address 0x10. The cached copy avoids a main-memory trip.'},
 {rows:[{op:'MOV R1, 3',cells:pipe(0)},{op:'STORE R1, [0x14]',cells:pipe(1)},{op:'LOAD R2, [0x14]',cells:pipe(2)}],init:{reg:{R1:'—',R2:'—'},mem:{'0x14':'8'}},writes:[[5,'reg','R1','3'],[6,'mem','0x14','3'],[7,'reg','R2','3']],note:'The new value replaces the old word at 0x14 and is then read back.'}
];
const chapterThreeTraces=[
 {rows:[{op:'MOV R1, 2',cells:pipe(0)},{op:'MOV R2, 3',cells:pipe(1)},{op:'ADD R3, R1, R2',cells:pipe(2)}],init:{reg:{R1:'—',R2:'—',R3:'—'},extra:{'ALU':'idle'}},extraTitle:'ALU',writes:[[5,'reg','R1','2'],[6,'reg','R2','3'],[6,'extra','ALU','2 + 3'],[7,'reg','R3','5']],note:'Independent instructions overlap in the pipeline while the ALU combines the two register values.'},
 {rows:[{op:'MOV R1, 4',cells:pipe(0)},{op:'ADD R2, R1, R1',cells:pipe(1)}],init:{reg:{R1:'—',R2:'—'},extra:{'Forwarding':'idle'}},extraTitle:'Forwarding',writes:[[4,'extra','Forwarding','R1 → ALU'],[5,'reg','R1','4'],[6,'reg','R2','8']],note:'Forwarding supplies the result to ADD before MOV writes it back.'},
 foundationTraces[4],
 {rows:[{op:'LOAD R1, [0x10]',cells:pipe(0)},{op:'MOV R3, 2',cells:pipe(1)},{op:'ADD R2, R1, R3',cells:pipe(2)}],init:{reg:{R1:'—',R2:'—',R3:'—'},mem:{'0x10':'5'},extra:{'Schedule':'ready'}},extraTitle:'Schedule',writes:[[5,'reg','R1','5'],[6,'reg','R3','2'],[7,'reg','R2','7']],note:'Independent work runs while LOAD advances. By the time ADD needs R1, forwarding can supply it.'}
];
traces=[...foundationTraces.slice(0,5),...chapterTwoTraces,foundationTraces[5],...chapterThreeTraces];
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

function renderRoute(){
  const offset=chapterStart(currentChapter),chapterProgress=progress.completedByChapter[currentChapter];
  moveRobot(chapterProgress);
  $('chapter-count').textContent=`CHAPTER ${currentChapter+1} · ${chapterInfo[currentChapter].title} · STAGE ${Math.min(currentLevel-offset+1,stagesPerChapter)} OF ${stagesPerChapter}`;
  $('level-list').innerHTML=levels.slice(offset,offset+stagesPerChapter).map((item,local)=>{const done=local<chapterProgress,unlocked=local<=chapterProgress,state=done?'complete':unlocked?'open':'locked',global=offset+local;return `<li class="${done?'done':''}"><button type="button" class="stop ${global===currentLevel?'selected':''} ${done?'completed':''}" data-level="${global}" ${unlocked?'':'disabled'} ${global===currentLevel?'aria-current="step"':''} aria-label="Chapter ${currentChapter+1}, stage ${local+1}: ${item.short}, ${state}"><i>${done?'✓':local+1}</i><span>${item.short}</span></button></li>`}).join('');
  $('level-list').querySelectorAll('.stop').forEach(button=>button.addEventListener('click',()=>{playSound('select');loadStage(Number(button.dataset.level))}));
  const total=progress.completedByChapter.reduce((sum,value)=>sum+value,0);
  $('progress-label').textContent=`${total} of ${levels.length} stages complete · Chapter ${currentChapter+1} of ${chapterInfo.length}`;
}
function loadStage(index){
  const chapter=chapterOfLevel(index);if(chapter>=progress.unlockedChapters)return;
  stopTimers(); currentLevel=index;currentChapter=chapter;progress.currentChapter=chapter;saveProgress();
  const level=levels[index];
  $('skill-label').textContent=level.skill;
  $('mission-title').textContent=level.title; $('brief-copy').textContent=level.description; $('brief-goal').textContent=level.objective;
  $('hint-text').textContent=level.hint; $('brief-hint').textContent=level.briefHint;
  $('level-name').textContent=level.name; $('level-subtitle').textContent=level.subtitle;
  document.querySelector('.hint').open=false; $('manual-code').open=false;
  prepareChoices(); resetCode(); renderRoute(); $('mission-scroll').scrollTop=0;
}
function setRunButton(label,disabled=false){ $('run-button').textContent=label; $('run-button').disabled=disabled; }
function say(message,kind=''){ $('console').className=`console ${kind}`; $('console').textContent=message; }
function resetMachine(){ stopTimers(); solved=false; hasRun=false; cycle=0; setRunButton('Run code'); renderMachine(); }
function resetCode(){ selectedChoices=Array(instructionChoices[currentLevel].length).fill(-1); exampleRevealed=false; $('code-editor').value=''; updateLines(); renderBuilder(); resetMachine(); say('Choose an instruction for each step, then run your code.'); }
// Any edit after a run clears the old result so the screen never shows stale state.
function edited(){ if(hasRun||solved||running){resetMachine();say('Program changed. Run it again to see the result.')} }

function prepareChoices(){
 activeOptions=instructionChoices[currentLevel].map(group=>{const options=[group.answer,...group.options];for(let i=options.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]]}return options});
}
function renderBuilder(){
 const groups=instructionChoices[currentLevel];
 $('instruction-builder').innerHTML=groups.map((group,i)=>`<fieldset class="choice-step ${selectedChoices[i]>=0?'filled':''}"><legend><i>${i+1}</i>${group.prompt}</legend><div>${activeOptions[i].map((option,j)=>`<button type="button" class="instruction-choice ${selectedChoices[i]===j?'chosen':''}" data-step="${i}" data-choice="${j}" aria-pressed="${selectedChoices[i]===j}"><code>${option}</code></button>`).join('')}</div></fieldset>`).join('');
 $('instruction-builder').querySelectorAll('.instruction-choice').forEach(button=>button.addEventListener('click',()=>{const step=Number(button.dataset.step),choice=Number(button.dataset.choice);selectedChoices[step]=choice;exampleRevealed=false;playSound('select');edited();renderBuilder();$('instruction-builder').querySelector(`[data-step="${step}"][data-choice="${choice}"]`).focus({preventScroll:true});$('code-editor').value=selectedChoices.map((c,i)=>c<0?'':activeOptions[i][c]).filter(Boolean).join('\n');updateLines()}));
}
function updateLines(){const n=$('code-editor').value.split('\n').length;$('line-numbers').innerHTML=Array.from({length:n},(_,i)=>i+1).join('<br>')}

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

function runCode(){
 if(running||solved)return;
 if(selectedChoices.some(choice=>choice<0)&&!$('manual-code').open&&!exampleRevealed){say('Choose one instruction for every step, or type your own code.','error');return}
 const code=$('code-editor').value.toLowerCase().replace(/\/\/.*$/gm,'');
 const attemptedLevel=currentLevel;
 resetMachine(); running=true; setRunButton('Running…',true);
 playSound('run'); say('Stepping through the processor…');
 if(window.matchMedia('(max-width: 900px)').matches)$('machine').scrollIntoView({behavior:reducedMotion.matches?'auto':'smooth',block:'start'});
 checkTimer=setTimeout(()=>{
   running=false;
   const level=levels[attemptedLevel];
   if(!level.check(code)){playSound('error');say('Not quite yet. Check each instruction and its order, then run again.','error');setRunButton('Run code');return}
   solved=true; playSound('success'); say(level.feedback,'success');
   const chapter=chapterOfLevel(attemptedLevel),localStage=attemptedLevel-chapterStart(chapter);
   if(localStage>=progress.completedByChapter[chapter]){
    progress.completedByChapter[chapter]=localStage+1;
    if(localStage===stagesPerChapter-1&&chapter<chapterInfo.length-1)progress.unlockedChapters=Math.max(progress.unlockedChapters,chapter+2);
    saveProgress();renderRoute();
   }
   const chapterComplete=localStage===stagesPerChapter-1;
   setRunButton(chapterComplete?'Chapter complete':'Next stage',chapterComplete);
   play();
   if(chapterComplete)finishTimer=setTimeout(()=>showChapterFinish(chapter),reducedMotion.matches?900:cycleCount()*750+1400);
 },450);
}
$('run-button').addEventListener('click',()=>{if(solved){loadStage(Math.min(currentLevel+1,levels.length-1));window.scrollTo({top:0});return}runCode()});
$('reset-code').addEventListener('click',resetCode);
$('show-solution').addEventListener('click',()=>{edited();exampleRevealed=true;$('manual-code').open=true;$('code-editor').value=levels[currentLevel].code;updateLines();say('Example revealed. Edit it or run it to see what the CPU does.');$('manual-code').scrollIntoView({block:'nearest'})});
$('code-editor').addEventListener('input',()=>{edited();updateLines()});
$('code-editor').addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();const a=e.target,s=a.selectionStart;a.setRangeText('    ',s,a.selectionEnd,'end');updateLines()}});
$('step-back').addEventListener('click',()=>{pause();cycle=Math.max(1,cycle-1);renderMachine()});
$('step-forward').addEventListener('click',()=>{pause();cycle=Math.min(cycleCount(),cycle+1);renderMachine()});
$('replay').addEventListener('click',play);
$('continue-chapter').addEventListener('click',()=>{const next=currentChapter+1;if(next<progress.unlockedChapters)loadChapter(next)});
$('restart-chapter').addEventListener('click',restartChapter);
$('guide-button').addEventListener('click',()=>$('guide-dialog').showModal());
$('close-guide').addEventListener('click',()=>$('guide-dialog').close());
$('guide-dialog').addEventListener('click',event=>{if(event.target===$('guide-dialog'))$('guide-dialog').close()});
$('sound-toggle').addEventListener('click',()=>setSound(!soundOn));
function requestRestart(){if(!$('restart-confirm').open){$('restart-confirm').showModal();$('restart-cancel').focus()}}
function loadChapter(chapter){if(chapter<0||chapter>=progress.unlockedChapters)return;if($('finish-dialog').open)$('finish-dialog').close();currentChapter=chapter;progress.currentChapter=chapter;saveProgress();loadStage(chapterStart(chapter));window.scrollTo({top:0,behavior:'smooth'})}
function restartChapter(){const chapter=currentChapter;progress.completedByChapter[chapter]=0;progress.currentChapter=chapter;if($('finish-dialog').open)$('finish-dialog').close();saveProgress();robotStop=null;loadStage(chapterStart(chapter));window.scrollTo({top:0,behavior:'smooth'})}
function showChapterFinish(chapter){
 currentChapter=chapter;progress.currentChapter=chapter;saveProgress();
 const final=chapter===chapterInfo.length-1;
 $('finish-eyebrow').textContent=final?'ALL CHAPTERS COMPLETE':`CHAPTER ${chapter+1} COMPLETE`;
 $('finish-title').textContent=final?'Congratulations, trailblazer!':`${chapterInfo[chapter].title} complete.`;
 $('finish-copy').textContent=final?'You completed all 15 stages across CPU foundations, memory and storage, and pipeline performance. You can revisit any unlocked chapter or replay this one.':`You finished all five stages in ${chapterInfo[chapter].title}. Continue forward, choose an unlocked chapter, or replay this chapter.`;
 $('finish-count').textContent='05';$('finish-summary-title').textContent=`Five stages · ${chapterInfo[chapter].title}`;$('finish-summary-topic').textContent=chapterInfo[chapter].topic;
 const next=$('continue-chapter');next.hidden=final;next.textContent=chapter===0?'Continue to Chapter 2 →':'Continue to Chapter 3 →';
 $('unlocked-chapters').innerHTML=`<span class="chapter-picker-label">CHOOSE AN UNLOCKED CHAPTER</span><div>${Array.from({length:progress.unlockedChapters},(_,i)=>`<button class="chapter-choice ${i===chapter?'current':''}" type="button" data-chapter="${i}" ${i===chapter?'aria-current="true"':''}>Chapter ${i+1}<small>${chapterInfo[i].title}</small></button>`).join('')}</div>`;
 $('unlocked-chapters').querySelectorAll('[data-chapter]').forEach(button=>button.addEventListener('click',()=>loadChapter(Number(button.dataset.chapter))));
 $('restart-chapter').textContent=`Restart Chapter ${chapter+1}`;
 if(!$('finish-dialog').open)$('finish-dialog').showModal();
}
function restartGame(){progress={completedByChapter:[0,0,0],unlockedChapters:1,currentChapter:0};saveProgress();if($('restart-confirm').open)$('restart-confirm').close();if($('finish-dialog').open)$('finish-dialog').close();robotStop=null;loadStage(0);window.scrollTo({top:0})}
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
