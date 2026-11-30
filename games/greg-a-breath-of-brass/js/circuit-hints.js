import {matchBlueprint,matchesGuideWire} from './blueprint-overlay.js';
import {functionalSignature} from './circuit-revision.js';
import {testCircuit} from './validator.js';
import {ports} from './simulator.js';
import {puzzleBrief} from './puzzle-explanations.js';
import {aluSolution} from './alu-foundation.js';
import {subtractorSolution} from './subtractor.js';
import {rippleSolution} from './ripple-adder.js';
import {GUIDE_SHEETS} from './blueprints.js';
import {REPAIRS} from './repairs.js';
import {createCircuit} from './puzzles.js';
import {isEarly,serviceState} from './curriculum-profile.js';
import {getPlayablePuzzle} from './puzzle-definitions.js';
import {isDataConsole} from './data-consoles.js';

const fromSheet=key=>({nodes:structuredClone(GUIDE_SHEETS[key].nodes),wires:structuredClone(GUIDE_SHEETS[key].wires)});
function construction(id){
 const graph={nodes:[],wires:[]};let serial=0;
 const wire=(from,to,input=0,out=0)=>graph.wires.push({from,to,in:input,out});
 const gate=(type,...sources)=>{const id='hint-'+(++serial);graph.nodes.push({id,type,x:300,y:240});sources.forEach((source,index)=>wire(source,id,index));return id;};
 if(id==='ventilation')wire(gate('NOT','A'),'Y');
 else if(id==='security')wire(gate('AND','A','B'),'Y');
 else if(id==='alarm')wire(gate('OR','A','B'),'Y');
 else if(id==='scrubber')return fromSheet('nor');
 else if(id==='safetycutoff')return fromSheet('nand');
 else if(id==='xorfab')return fromSheet('xor');
 else if(id==='navbits')return fromSheet('halfadder');
 else if(id==='demorgan'){const a=gate('NOT','A'),b=gate('NOT','B');wire(gate('AND',a,b),'Y');}
 else if(id==='nandnot')wire(gate('NAND','A','A'),'Y');
 else if(id==='nandand'){const n=gate('NAND','A','B');wire(gate('NAND',n,n),'Y');}
 else if(id==='nandor'){const a=gate('NAND','A','A'),b=gate('NAND','B','B');wire(gate('NAND',a,b),'Y');}
 else if(id==='sensordiff')wire(gate('XOR','A','B'),'Y');
 else if(id==='hull'){const ab=gate('AND','A','B'),ac=gate('AND','A','C'),bc=gate('AND','B','C');wire(gate('OR',gate('OR',ab,ac),bc),'Y');}
 else if(id==='firewall'){const a=gate('NOT','A'),b=gate('NOT','B');wire(gate('OR',a,b),'Y');wire(gate('AND',a,b),'Z');}
 else if(id==='trajectory'){const p=gate('XOR','A','B');wire(gate('XOR',p,'I'),'S');wire(gate('OR',gate('AND','A','B'),gate('AND',p,'I')),'C');}
 else if(id==='memory'){wire(gate('DFF','A','K'),'Y');wire(gate('DFF','B','K'),'Z');}
 else if(id==='reactor'){const low=gate('DFF'),high=gate('DFF');wire('K',low,1);wire('K',high,1);wire(gate('NOT',low),low);wire(gate('XOR',low,high),high);wire(low,'L');wire(high,'H');}
 else if(id==='alu'){const add=gate('ADD4','A','B'),xor=gate('XOR4','A','B');wire(gate('MUX4',add,xor,'M'),'Y');}
 else if(id==='flightmemory'){const sum=gate('XOR','A','B'),carry=gate('AND','A','B');wire(gate('DFF',gate('AND',sum,'E'),'K'),'S');wire(gate('DFF',gate('AND',carry,'E'),'K'),'C');}
 else if(id==='override'){wire(gate('AND','E','R'),'T');wire(gate('AND','E',gate('NOT','R')),'M');}
 else return null;
 return graph;
}

/** Advisory constructions only. Never returns live nodes or inventory identifiers. */
export function circuitHintDefinition(w,id){
 if(!getPlayablePuzzle(id,w)||!REPAIRS[id]||isDataConsole(id,w.circuits?.[id]))return null;
 const service=isEarly(w)&&id==='scrubber'&&serviceState(w)?.triggered,existing=isEarly(w)&&id==='sensordiff'&&w.foundation.curriculum.xorUseVersion!==1;
 const graph=id==='float_nav'?aluSolution():id==='addsub'?subtractorSolution():id==='ripple_adder'?rippleSolution():construction(service?'demorgan':id);if(!graph)return null;if(['ripple_adder','addsub','float_nav'].includes(id))graph.nodes=graph.nodes.filter(n=>!n.fixed&&!n.equipment);if(id==='float_nav')graph.wires=graph.wires.filter(w=>!w.panelInternal);
 const spec=REPAIRS[id],key=service?'service.scrubber.demorgan':id+(existing?':installed-xor':'');
 const counts={};for(const n of graph.nodes)counts[n.type]=(counts[n.type]||0)+1;
 return {id:key,key,puzzleId:id,...(id==='float_nav'?{fixedIds:['Abus','Bbus','Cbus','adder']} : {}),name:spec.title,commutativeInputs:true,behavior:puzzleBrief(id,w)?.behavior||spec.problem,validationSpec:{...spec,...(service?{gates:['NOT','AND']}:{} )},inputs:spec.inputs.map(n=>n.id),outputs:spec.outputs.map(n=>n.id),...graph,counts,stages:[],existing};
}
export function hintExampleGraph(w,id){if(id==='float_nav')return aluSolution();if(id==='addsub')return subtractorSolution();if(id==='ripple_adder')return rippleSolution();const guide=circuitHintDefinition(w,id);if(!guide)return null;const graph=createCircuit(REPAIRS[id]);graph.nodes.push(...structuredClone(guide.nodes));graph.wires=guide.wires.map((wire,index)=>({...wire,id:'hint-wire-'+index}));return graph;}
const numbers=['zero','one','two','three','four','five','six','seven','eight'];
const constructions={nandnot:'Connect the input to both NAND terminals: NAND of a signal with itself is its opposite.',nandor:'Invert each input with a tied-input NAND, then combine the two inverted signals in the final NAND. This produces OR behavior.',xorfab:'Share the first NAND result between two branches, one for each input. The final NAND combines those branches to produce XOR.',scrubber:'Combine the warnings with OR, then invert the result with NOT. The scrubber runs only when both warnings are off.',safetycutoff:'Combine the two healthy signals with AND, then invert the result with NOT to create the inhibit signal.',hull:'An AND gate detects each pair of damage reports. OR combines those pair results, so any two reports trigger the alarm.',navbits:'XOR gives the SUM bit; AND gives the CARRY when both input bits are one.',trajectory:'XOR combines the input sum with carry-in. AND detects the two ways a carry can occur, and OR combines those carries.',addsub:'NOT4 flips B. The four Full Adders add A, the inverted B, and the fixed carry-in of one, performing two’s-complement subtraction.',float_nav:'FAN4 expands SUB into a mask for XOR4. With SUB off, B passes unchanged. With SUB on, XOR4 flips B and the same SUB signal supplies carry-in one to ADD4C.'};
const reasons={NOT:'NOT reverses its input.',AND:'AND turns on only when both inputs are on.',OR:'OR turns on when either input is on.',NAND:'NAND reverses AND; tying its inputs together makes an inverter.',NOR:'NOR reverses OR.',XOR:'XOR turns on when its inputs differ.',DFF:'DFF captures data on a rising clock edge and holds it between edges.',FA1:'Each Full Adder adds two bits and an incoming carry, producing SUM and COUT.',NOT4:'NOT4 flips all four bits.',XOR4:'XOR4 conditionally flips each bit when SUB is on.',FAN4:'FAN4 expands the one-bit control into a four-bit mask.',ADD4C:'ADD4C adds A, B and carry-in.',MUX4:'MUX4 selects which calculated result reaches the output.'};
export function hintMessage(guide,level){
 if(!guide)return 'No verified construction guide is available for this panel.';
 if(level===1){
  if(guide.puzzleId==='nandand')return 'The damaged AND gate needs replacing. We can recreate its behavior using two NAND gates. The first combines POWER and RELEASE. The second reverses that result, giving us the same behavior as an AND gate.';
  const parts=Object.entries(guide.counts).map(([type,n])=>(numbers[n]||n)+' '+type+' component'+(n===1?'':'s')).join(', '),why=Object.keys(guide.counts).map(type=>reasons[type]).filter(Boolean).join(' ');
  return (guide.behavior||guide.name)+" Use "+parts+". "+(guide.existing?'Keep the installed equipment; remove the extra inverter and reconnect the sensors.':guide.key==='service.scrubber.demorgan'?'Invert each warning with NOT, then combine them with AND. Both inverted warnings must be one, reproducing the original NOR behavior.':constructions[guide.puzzleId]||why);
 }
 return ({2:'Yellow outlines show the missing components. Matching gates count anywhere; remove red components with the trash can.',3:'Follow the yellow connections. They are guides only; connect the real terminals yourself. Red wires need correcting.',4:'Inspect the highlighted parts and connections, then use TEST & ENGAGE.'})[level]||'';
}
const analysisCache=new WeakMap();
/** Advisory only: never creates wires, consumes stock, or certifies a repair. */
export function inspectCircuitHint(guide,graph){
 if(!guide||!graph)return null;
 const signature=functionalSignature(graph),cached=analysisCache.get(graph);if(cached?.guide===guide&&cached.signature===signature)return cached.result;
 const progress=matchBlueprint(guide,graph),matched=new Set(guide.nodes.map(n=>progress.map[n.id]).filter(Boolean));
 const parts=graph.nodes.filter(n=>!n.fixed&&!n.equipment&&!n.panelBus),missingRoles=guide.nodes.filter(n=>!progress.map[n.id]);
 let incorrectNodes=parts.filter(n=>n.faulty||!matched.has(n.id));
 const used=new Set(guide.outputs.map(id=>progress.map[id]).filter(Boolean));for(let i=0;i<graph.nodes.length;i++)for(const wire of graph.wires)if(used.has(wire.to))used.add(wire.from);
 const unused=parts.filter(n=>!used.has(n.id));
 let behaviorPass=false;
 if(guide.validationSpec&&parts.length){try{const contributing={...graph,nodes:graph.nodes.filter(n=>n.fixed||['INPUT','OUTPUT'].includes(n.type)||used.has(n.id)),wires:graph.wires.filter(w=>used.has(w.from)&&used.has(w.to))};behaviorPass=testCircuit(guide.validationSpec,contributing).pass===true;}catch{}}
 const alternative=behaviorPass&&!parts.some(n=>n.faulty&&used.has(n.id))&&(!progress.complete||incorrectNodes.length>0||missingRoles.length>0);
 if(alternative)incorrectNodes=unused;
 const incorrectNodeIds=new Set(incorrectNodes.map(n=>n.id)),matchedWireIds=new Set(),incorrectWireIds=new Set(),missingWires=[];
 guide.wires.forEach((wire,index)=>{
  if(progress.connected[index]){for(const real of graph.wires)if(matchesGuideWire(guide,graph,progress.map,wire,real,progress.inputMap))matchedWireIds.add(real.id);}
  else missingWires.push({...wire,in:progress.inputMap?.[wire.to]?.[wire.in]??wire.in});
 });
 for(const wire of graph.wires)if(!wire.panelInternal){if(alternative){if(!used.has(wire.from)||!used.has(wire.to))incorrectWireIds.add(wire.id);else matchedWireIds.add(wire.id);}else if(!matchedWireIds.has(wire.id))incorrectWireIds.add(wire.id);}
 const componentsReady=(alternative||missingRoles.length===0)&&incorrectNodes.length===0,wiringReady=componentsReady&&(alternative||!missingWires.length)&&!incorrectWireIds.size;
 const roleName=id=>{const role=guide.nodes.find(n=>n.id===id),actual=graph.nodes.find(n=>n.id===(progress.map[id]||id));return role?role.type+' '+(guide.nodes.filter(n=>n.type===role.type).findIndex(n=>n.id===id)+1):actual?.label||id;};
 const connection=wire=>{const role=guide.nodes.find(n=>n.id===wire.to)||graph.nodes.find(n=>n.id===(progress.map[wire.to]||wire.to)),port=role&&ports(role).inputs[wire.in]?.name;return roleName(wire.from)+' → '+roleName(wire.to)+(port?' '+port:'');};
 const issues=[];
 if(incorrectNodes.length)issues.push('Remove '+incorrectNodes.map(n=>n.type+(n.faulty?' (burned)':' (extra or incorrect)')).join(', ')+' using the trash can.');
 if(missingRoles.length&&!alternative){const counts={};for(const n of missingRoles)counts[n.type]=(counts[n.type]||0)+1;issues.push('Missing: '+Object.entries(counts).map(([type,count])=>count+' '+type).join(', ')+'.');}
 const componentMessage=issues.join(' ');
 if(incorrectWireIds.size)issues.push(incorrectWireIds.size+' incorrect wire'+(incorrectWireIds.size===1?' is':'s are')+' red; select and delete or disconnect the highlighted terminal.');
 if(missingWires.length&&!alternative)issues.push('Connect '+missingWires.slice(0,2).map(connection).join('; ')+(missingWires.length>2?' (and '+(missingWires.length-2)+' more yellow paths)':'')+'.');
 const result={progress,missingRoles:alternative?[]:missingRoles,missingWires:alternative?[]:missingWires,incorrectNodeIds,incorrectWireIds,matchedWireIds,componentsReady,wiringReady,alternative,componentMessage,message:wiringReady?'The components and connections are ready. Use TEST & ENGAGE to validate every required test and apply the repair.':issues.join(' ')};
 analysisCache.set(graph,{guide,signature,result});return result;
}
export function adaptiveHintLevel(level,analysis){if(level<2||!analysis)return level;if(analysis.wiringReady)return 4;if(level===2&&analysis.componentsReady)return 3;return level;}
export function nextCircuitHintLevel(view,analysis){if(analysis?.wiringReady)return 4;if(analysis?.componentsReady)return Math.max(3,Math.min(4,view.unlocked+1));if(analysis?.incorrectNodeIds.size)return Math.max(2,Math.min(4,view.unlocked+1));return Math.min(4,view.unlocked+1);}
export function circuitHintView(w,id){const guide=circuitHintDefinition(w,id),saved=guide&&w.foundation.hintPreferences?.[guide.key];return saved?{...saved}:{unlocked:0,level:0,visible:true};}
export function setCircuitHintView(w,id,{level,visible=true}={}){
 const guide=circuitHintDefinition(w,id);if(!guide)throw Error('No implemented circuit guide exists for this panel.');
 if(!Number.isInteger(level)||level<0||level>4||typeof visible!=='boolean')throw Error('Invalid circuit hint level.');
 if(visible&&level>0){w.foundation.hintUsage??={version:0,revealed:{}};w.foundation.hintUsage.revealed[guide.key]=true;}
 const previous=circuitHintView(w,id);w.foundation.hintPreferences??={};w.foundation.hintPreferences[guide.key]={unlocked:Math.max(previous.unlocked,level),level,visible};
 return w.foundation.hintPreferences[guide.key];
}
