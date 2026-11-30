import {rippleAdd} from './simulator.js';
import {memoryRestored} from './memory-lesson.js';

export const FLIGHT_PROGRAM_ID='flight_program';
export const OPERATIONS=Object.freeze(['MOV','ADD','SUB']);
export const REGISTERS=Object.freeze(['R0','R1','R2']);
export const emptyInstruction=()=>({op:null,dst:null,left:null,right:null,value:null});
export const FLIGHT_DEMO=Object.freeze([
 {op:'MOV',dst:'R0',value:3,text:'MOV stores a number in a register. Execute MOV R0, 3 to put 3 in R0.'},
 {op:'MOV',dst:'R1',value:2,text:'Another register can hold a different number. Execute MOV R1, 2 to put 2 in R1.'},
 {op:'ADD',dst:'R2',left:'R0',right:'R1',text:'ADD sends two register values to the ALU. It adds them and stores the result in the destination register, R2.'},
 {op:'SUB',dst:'R2',left:'R0',right:'R1',text:'SUB subtracts the second source from the first. R0 minus R1 is 3 minus 2. Execute it and watch R2.'}
]);
// Presentation sandbox examples. Keep the v1 FLIGHT_DEMO above for existing saved checkpoints.
export const FLIGHT_INTRO_DEMO=Object.freeze([
 {op:'MOV',dst:'R0',value:6,text:'MOV stores the value 6 in register R0. The destination register comes first, followed by the number to store.'},
 {op:'MOV',dst:'R1',value:2,text:'MOV R1, 2 stores 2 in R1. Each register can remember its own four-bit number.'},
 {op:'ADD',dst:'R2',left:'R0',right:'R1',text:'ADD takes the numbers stored in R0 and R1, adds them together, and stores the answer in R2.'},
 {op:'SUB',dst:'R2',left:'R0',right:'R1',text:'SUB works similarly, but subtracts the second number from the first. The result is stored in R2.'}
]);
export const freshFlightProgram=()=>({version:1,puzzleId:FLIGHT_PROGRAM_ID,phase:'demo',demoIndex:0,program:Array.from({length:3},emptyInstruction),pc:0,registers:[0,0,0],trace:[],completion:null,launch:'ready'});
export const flightProgram=w=>w.foundation.processor?.puzzleId===FLIGHT_PROGRAM_ID?w.foundation.processor:freshFlightProgram();
export const flightOperational=w=>!!flightProgram(w).completion;
export const flightMissionComplete=w=>flightOperational(w)&&flightProgram(w).launch==='complete';
export function instructionText(i){return i.op==='MOV'?`MOV ${i.dst||'_'}, ${i.value??'_'}`:`${i.op||'_'} ${i.dst||'_'}, ${i.left||'_'}, ${i.right||'_'}`;}
export function validateInstruction(i){
 if(!OPERATIONS.includes(i?.op)||!REGISTERS.includes(i.dst))throw Error('Choose an operation and a destination register for this line.');
 if(i.op==='MOV'){if(!Number.isInteger(i.value)||i.value<0||i.value>15)throw Error('MOV needs a whole number from 0 to 15.');}
 else if(!REGISTERS.includes(i.left)||!REGISTERS.includes(i.right))throw Error('ADD and SUB need two source registers.');
 return i;
}
/** Instruction execution uses the existing four-bit ripple adder, including two’s-complement subtraction. */
export function executeInstruction(registers,instruction){
 const i=validateInstruction(instruction),next=[...registers],dst=REGISTERS.indexOf(i.dst),a=registers[REGISTERS.indexOf(i.left)],b=registers[REGISTERS.indexOf(i.right)];
 const value=i.op==='MOV'?i.value:rippleAdd(a,i.op==='SUB'?(~b)&15:b,i.op==='SUB'?1:0)[0];next[dst]=value;
 return {registers:next,write:i.dst,value,op:i.op,expression:i.op==='MOV'?`${i.value} → ${i.dst}`:`${a} ${i.op==='ADD'?'+':'−'} ${b} = ${value}`,sources:i.op==='MOV'?[]:[a,b]};
}
export function executeProgram(program){let registers=[0,0,0];const trace=[];for(const instruction of program){const r=executeInstruction(registers,instruction);registers=r.registers;trace.push(r);}return {registers,trace};}
export function programMeetsGoal(program){
 try{
  if(program.length!==3)return false;const {registers,trace}=executeProgram(program),[a,b,c]=program;
  const moves=[a,b].every(i=>i.op==='MOV')&&[a,b].some(i=>i.dst==='R0'&&i.value===3)&&[a,b].some(i=>i.dst==='R1'&&i.value===2);
  return moves&&c.op==='ADD'&&c.dst==='R2'&&new Set([c.left,c.right]).size===2&&[c.left,c.right].every(r=>['R0','R1'].includes(r))&&registers.join(',')==='3,2,5'&&trace[2].value===5;
 }catch{return false;}
}
const verifiedState=s=>s.phase==='challenge'&&s.pc===3&&s.trace.length===3&&s.registers.join(',')==='3,2,5'&&programMeetsGoal(s.program);
export const flightProgramVerified=w=>verifiedState(flightProgram(w));
export function flightProgramCommand(w,c,transactionId){
 if(w.room!=='flightdeck'||!memoryRestored(w)||!w.machines.addsub?.certified)throw Error('Restore the Computation Lab and Memory Core, then use the Flight Deck computer.');
 const s=structuredClone(flightProgram(w));let result={};
 if(c.action==='launch'||c.action==='finish-launch'){
  if(!s.completion)throw Error('Program the flight computer before launching.');
  if(c.action==='launch'){if(s.launch!=='ready')return {duplicate:true};s.launch='launching';}
  else{if(s.launch==='complete')return {duplicate:true};if(s.launch!=='launching')throw Error('Start the launch sequence first.');s.launch='complete';if(!w.flags.includes('voyage_complete'))w.flags.push('voyage_complete');w.foundation.endingHistory=[...new Set([...w.foundation.endingHistory,'flight-program'])];}
 }else if(c.action==='demo-step'){
  if(s.phase!=='demo'||s.demoIndex>=FLIGHT_DEMO.length)throw Error('The demonstration is complete. Build your own program next.');
  const r=executeInstruction(s.registers,FLIGHT_DEMO[s.demoIndex]);s.registers=r.registers;s.demoIndex++;result={execution:r};
 }else if(c.action==='begin'||c.action==='finish-introduction'){
  if(s.phase!=='demo'||c.action==='begin'&&s.demoIndex!==4)throw Error('Execute each demonstrated instruction first.');
  s.phase='challenge';s.demoIndex=4;s.registers=[0,0,0];s.program=Array.from({length:3},emptyInstruction);s.pc=0;s.trace=[];
 }else{
  if(s.phase!=='challenge')throw Error('Finish the short guided demonstration first.');
  if(c.action==='edit'){
   if(!Number.isInteger(c.line)||c.line<0||c.line>2)throw Error('Choose one of the three program lines.');
   const i=s.program[c.line];if(c.slot==='op'){if(c.value!==null&&!OPERATIONS.includes(c.value))throw Error('Use MOV, ADD or SUB.');i.op=c.value;}
   else if(['dst','left','right'].includes(c.slot)){if(c.value!==null&&!REGISTERS.includes(c.value))throw Error('Use R0, R1 or R2.');i[c.slot]=c.value;}
   else if(c.slot==='value'){if(c.value!==null&&(!Number.isInteger(c.value)||c.value<0||c.value>15))throw Error('Enter a whole number from 0 to 15.');i.value=c.value;}
   else throw Error('Unknown instruction slot.');
   s.pc=0;s.registers=[0,0,0];s.trace=[];
  }else if(c.action==='run-start'){
   s.program.forEach(validateInstruction);s.pc=0;s.registers=[0,0,0];s.trace=[];
  }else if(c.action==='engage'){
   if(s.completion)return {duplicate:true};
   if(!flightProgramVerified(w))throw Error('Execute and verify the correct program before engaging the flight computer.');
   s.completion={program:structuredClone(s.program),registers:[...s.registers],transactionId};w.foundation.curriculum.completed[FLIGHT_PROGRAM_ID]=true;result.completed=true;
  }else if(c.action==='step'){
   if(s.pc>=3)throw Error('Program finished. TEST & ENGAGE starts again from zero.');
   const r=executeInstruction(s.registers,s.program[s.pc]);s.registers=r.registers;s.trace.push(r);s.pc++;result={execution:r};
   if(s.pc===3)result.pass=verifiedState(s);
  }else throw Error('Unknown flight-computer action.');
 }
 w.foundation.processor=s;return result;
}
export function validateFlightProgram(w){
 const s=w.foundation.processor;if(!s||s.puzzleId!==FLIGHT_PROGRAM_ID)return;
 const fail=()=>{throw Error('The flight-computer checkpoint needs recovery.');};
 if(s.version!==1||!['demo','challenge'].includes(s.phase)||!Number.isInteger(s.demoIndex)||s.demoIndex<0||s.demoIndex>4||!Array.isArray(s.program)||s.program.length!==3||!Array.isArray(s.registers)||s.registers.length!==3||s.registers.some(v=>!Number.isInteger(v)||v<0||v>15)||!Number.isInteger(s.pc)||s.pc<0||s.pc>3||!Array.isArray(s.trace)||!['ready','launching','complete'].includes(s.launch))fail();
 for(const i of s.program){if(!i||!(i.op===null||OPERATIONS.includes(i.op))||['dst','left','right'].some(k=>i[k]!==null&&!REGISTERS.includes(i[k]))||!(i.value===null||Number.isInteger(i.value)&&i.value>=0&&i.value<=15))fail();}
 let result;if(s.phase==='demo'){if(s.pc||s.trace.length||s.completion)fail();result=executeProgram(FLIGHT_DEMO.slice(0,s.demoIndex));}
 else{if(s.demoIndex!==4||s.trace.length!==s.pc)fail();result=executeProgram(s.program.slice(0,s.pc));if(JSON.stringify(result.trace)!==JSON.stringify(s.trace))fail();}
 if(result.registers.join(',')!==s.registers.join(','))fail();
 if(s.completion&&(!programMeetsGoal(s.completion.program)||s.completion.registers?.join(',')!=='3,2,5'||typeof s.completion.transactionId!=='string'||!w.foundation.curriculum.completed[FLIGHT_PROGRAM_ID]||!memoryRestored(w)))fail();
 if(s.launch!=='ready'&&!s.completion)fail();
}
