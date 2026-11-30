import {dffConstructionReady,dffConstructionCommand,validateDffConstruction} from './dff-construction.js';
import {awardMemoryCredits} from './credits.js';
import {installFabricated} from './fabrication.js';
import {step,evaluate} from './simulator.js';

export const DFF_BLUEPRINT='bp.dff';
export const REG4_BLUEPRINT='bp.reg4';
export const MEMORY_ACTIVITY='memory.dff';
export {DFF_PICKUP} from './memory-pickup.js';
const wire=(from,to,input=0)=>({id:from+'-'+to+'-'+input,from,to,out:0,in:input});
export const DFF_EXPERIMENT=Object.freeze({nodes:[{id:'DATA',type:'INPUT',label:'DATA',width:1},{id:'CLK',type:'INPUT',label:'CLOCK',width:1,role:'clock'},{id:'memory',type:'DFF'},{id:'Q',type:'OUTPUT',label:'Q',width:1}],wires:[wire('DATA','memory'),wire('CLK','memory',1),wire('memory','Q')]});
export const freshMemoryLesson=()=>({version:2,engaged:false,completion:null,stage:0,data:0,clock:0,state:{memory:{q:0,clock:0}},complete:false});
export const memoryRestored=w=>w.foundation?.dataInspector?.dff?.complete===true&&(w.foundation.dataInspector.dff.version===1||w.foundation.dataInspector.dff.engaged===true);
export const memoryLesson=w=>w.foundation.dataInspector.dff||freshMemoryLesson();
export const memoryOutput=s=>evaluate(DFF_EXPERIMENT,{DATA:s.data,CLK:s.clock},s.state).outputs.Q;
/** Every visible value comes from the game's DFF evaluator, including held-HIGH tests. */
export function advanceMemoryLesson(current,action){
 const s=structuredClone(current);if(s.complete)return {state:s,duplicate:true};
 const expected=s.stage%2===0?'data':'pulse';if(action!==expected)throw Error(expected==='data'?'Change DATA and observe Q before pulsing the clock.':'Pulse the clock to capture the data.');
 if(action==='data'){
  s.data=s.stage===0?1:0;s.state=step(DFF_EXPERIMENT,{DATA:s.data,CLK:s.clock},s.state).state;
 }else{
  // Reset LOW, then create exactly one rising edge. Leave HIGH so the next
  // DATA change visibly demonstrates that HIGH is not a transparent latch.
  s.state=step(DFF_EXPERIMENT,{DATA:s.data,CLK:0},s.state).state;s.clock=1;
  s.state=step(DFF_EXPERIMENT,{DATA:s.data,CLK:1},s.state).state;
 }
 s.stage++;s.complete=s.stage===4;return {state:s,completed:s.complete};
}
export function memoryLessonCommand(w,c,transactionId){
 if(w.room!=='memorycore'||!w.foundation.blueprints.acquired[DFF_BLUEPRINT])throw Error('Collect the D flip-flop blueprint on the Memory Core floor beside the workstation.');
 if(!memoryRestored(w)&&!w.machines.float_nav?.certified)throw Error('Test and engage the XOR4 ALU workstation before starting the D flip-flop experiment.');
 if(c.action.startsWith('construction-'))return dffConstructionCommand(w,c,transactionId);
 if(!dffConstructionReady(w))throw Error('Build and test the master/slave circuit using the D flip-flop blueprint first.');

 const current=memoryLesson(w);
 if(c.action==='engage'){
  if(memoryRestored(w))return {duplicate:true};
  if(!current.complete||!w.foundation.dataInspector.dffConstruction?.verified)throw Error('Finish construction and all four observations first.');
  const next={...current,engaged:true,completion:{transactionId}};w.foundation.dataInspector.dff=next;
  w.foundation.blueprints.acquired[REG4_BLUEPRINT]={id:REG4_BLUEPRINT,version:1,transactionId};
  w.foundation.curriculum.concepts[MEMORY_ACTIVITY]=true;
  const reward=awardMemoryCredits(w,transactionId);next.completion.reward=reward;installFabricated(w,MEMORY_ACTIVITY,transactionId);
  return {completed:true,reward};
 }
 const prepared=current.version===1&&!current.complete?{...current,version:2,engaged:false,completion:null,legacyConstruction:true}:current;
 const r=advanceMemoryLesson(prepared,c.action);if(r.duplicate)return r;
 w.foundation.dataInspector.dff=r.state;return {experimentComplete:r.completed||false};
}

export function validateMemoryLesson(w){
 validateDffConstruction(w);
 const s=w.foundation.dataInspector.dff;if(!s)return;
 const expected=[[0,0,0],[1,0,0],[1,1,1],[0,1,1],[0,1,0]][s.stage];
 if(![1,2].includes(s.version)||s.version===2&&(typeof s.engaged!=='boolean'||s.engaged&&(!s.complete||typeof s.completion?.transactionId!=='string'))||!Number.isInteger(s.stage)||!expected||s.complete!==(s.stage===4)||s.data!==expected[0]||s.clock!==expected[1]||s.state?.memory?.q!==expected[2]||s.state?.memory?.clock!==s.clock||!w.foundation.blueprints.acquired[DFF_BLUEPRINT]||(s.complete&&(s.version===1||s.engaged)&&(!w.foundation.blueprints.acquired[REG4_BLUEPRINT]||w.foundation.curriculum.concepts[MEMORY_ACTIVITY]!==true)))throw Error('The Memory Core lesson checkpoint needs recovery.');
}
export function registerCapture(data,state={}){
 const nodes=[{id:'CLK',type:'INPUT',label:'CLOCK',width:1}],wires=[];
 for(let i=0;i<4;i++){nodes.push({id:'D'+i,type:'INPUT',label:'D'+i,width:1},{id:'F'+i,type:'DFF'},{id:'Q'+i,type:'OUTPUT',label:'Q'+i,width:1});wires.push(wire('D'+i,'F'+i),wire('CLK','F'+i,1),wire('F'+i,'Q'+i));}
 const graph={nodes,wires},inputs=Object.fromEntries([['CLK',0],...[0,1,2,3].map(i=>['D'+i,(data>>i)&1])]);
 const low=step(graph,inputs,state);return step(graph,{...inputs,CLK:1},low.state);
}
