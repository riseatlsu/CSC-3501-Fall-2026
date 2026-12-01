// Level data + golden (correct) control-signal tables (Patterson & Hennessy single-cycle control table).
const SIGS=['RegDst','RegWrite','ALUSrc','ALUOp','MemRead','MemWrite','MemtoReg','Branch'];
const REGN=['$zero','$s0','$s1','$s2','$t0','$t1','$t2'];
const BASE=[0,100,7,5,0,42,0];
const GOLD={ // null = don't care
 R:  {RegDst:1,   RegWrite:1,ALUSrc:0,ALUOp:2,MemRead:0,MemWrite:0,MemtoReg:0,   Branch:0},
 lw: {RegDst:0,   RegWrite:1,ALUSrc:1,ALUOp:0,MemRead:1,MemWrite:0,MemtoReg:1,   Branch:0},
 sw: {RegDst:null,RegWrite:0,ALUSrc:1,ALUOp:0,MemRead:0,MemWrite:1,MemtoReg:null,Branch:0},
 beq:{RegDst:null,RegWrite:0,ALUSrc:0,ALUOp:1,MemRead:0,MemWrite:0,MemtoReg:null,Branch:1}};
const FLOW={
 R:'R-type: read rs and rt, the ALU combines two registers (ALUSrc=0, funct picks the operation), and the ALU result returns to rd (RegDst=1, MemtoReg=0). Memory is untouched.',
 lw:'lw: ALU adds base register + sign-extended offset (ALUSrc=1, ALUOp=00); data memory is read (MemRead=1) and the loaded word is written to rt (RegDst=0, MemtoReg=1).',
 sw:'sw: ALU computes the address (base + offset); rt is the store data. MemWrite=1 writes memory and RegWrite=0 keeps the register file unchanged.',
 beq:'beq: the ALU subtracts rs−rt (ALUOp=01) and Zero is ANDed with Branch to form PCSrc; if taken, PC = PC+4 + offset×4. Nothing is written to registers or memory.'};
const AOP=['00','01','10']; // ALUOp encodings: add, subtract, use funct
const DC=(t,k)=>GOLD[t][k]===null; // don't-care signal for this instruction type
const Z={RegDst:0,RegWrite:0,ALUSrc:0,ALUOp:0,MemRead:0,MemWrite:0,MemtoReg:0,Branch:0};
const LEVELS=[
 {title:'R-type: add',type:'R',asm:'add $t0, $s1, $s2',f:{rs:2,rt:3,rd:4,funct:'add'},regs:BASE,mem:{},pc:400,goal:'$t0 ← $s1 + $s2',lock:['ALUOp','MemRead','MemWrite','MemtoReg','Branch']},
 {title:'Load word',type:'lw',asm:'lw $t0, 4($s0)',f:{rs:1,rt:4,imm:4},regs:BASE,mem:{104:99},pc:400,goal:'$t0 ← Mem[$s0 + 4]',lock:['ALUOp','MemWrite','Branch']},
 {title:'Store word',type:'sw',asm:'sw $t1, 8($s0)',f:{rs:1,rt:5,imm:8},regs:BASE,mem:{104:99},pc:400,goal:'Mem[$s0 + 8] ← $t1 (no register may change)',lock:['RegDst','MemtoReg','ALUOp','Branch']},
 {title:'Branch taken',type:'beq',asm:'beq $s1, $s1, 3',f:{rs:2,rt:2,imm:3},regs:BASE,mem:{},pc:400,goal:'The registers are equal, so the processor must branch',lock:['RegDst','MemtoReg','MemRead','MemWrite']},
 {title:'Bug: lazy load',type:'lw',asm:'lw $t0, 4($s0)',f:{rs:1,rt:4,imm:4},regs:BASE,mem:{104:99},pc:400,goal:'Fix the misconfigured signals so $t0 receives Mem[$s0+4]',
  preset:{...Z,RegWrite:1,MemRead:1},bug:true},
 {title:'Bug: rogue store',type:'sw',asm:'sw $t1, 8($s0)',f:{rs:1,rt:5,imm:8},regs:BASE,mem:{104:99},pc:400,goal:'Store $t1 without corrupting any register',
  preset:{...Z,RegDst:1,RegWrite:1,ALUSrc:1,MemWrite:1},bug:true},
 {title:'Bug: blind branch',type:'beq',asm:'beq $s1, $s2, 3',f:{rs:2,rt:3,imm:3},regs:[0,100,7,7,0,42,0],mem:{},pc:400,goal:'$s1 = $s2, so the branch must be taken — without writing registers',
  preset:{...Z,RegWrite:1,Branch:1},bug:true},
 {title:'Final: sub',type:'R',asm:'sub $t1, $s1, $s2',f:{rs:2,rt:3,rd:5,funct:'sub'},regs:BASE,mem:{},pc:400,goal:'$t1 ← $s1 − $s2. All 8 signals are yours, with no tips.',final:true}];
const NEED={R:'Read two registers, add them in the ALU, and write the answer into rd. Memory is not used.',
 lw:'The ALU adds register + offset to make an address, memory is read, and the loaded value goes into rt.',
 sw:'The ALU makes the address and memory is written. No register should change.',
 beq:'The ALU subtracts the two registers. If the result is 0, branch. Nothing is written.'};
