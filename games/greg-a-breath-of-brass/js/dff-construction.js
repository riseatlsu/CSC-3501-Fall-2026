import {TYPES,validate} from './simulator.js';
import {matchBlueprint} from './blueprint-overlay.js';
import {reconcileFabricatedEdit} from './fabrication.js';
import {cleanDffGraph as cleanLegacy,testDffConstruction as testLegacy,settleDffNetwork as settleLegacy} from './dff-construction-legacy.js';
export const DFF_BOARD={width:1200,height:600};
export const DFF_TYPES=Object.freeze(['AND','OR','NOT','NAND','NOR','XOR','XNOR']);
const gate=(id,type,x,y)=>({id,type,label:id,x,y,artStyle:'illustrated'});
const terminal=(id,type,label,x,y)=>({id,type,label,width:1,fixed:true,artStyle:'illustrated',moduleScale:1,x,y,...(id==='CLK'?{role:'clock'}:{})});
const gates=[gate('NC','NOT',235,475),gate('MD','AND',235,60),gate('MH','AND',235,265),gate('M','OR',440,160),gate('SD','AND',650,60),gate('SH','AND',650,330),gate('STORE','OR',865,205)];
const wire=(from,to,input=0)=>({id:'dff-'+from+'-'+to+'-'+input,from,to,out:0,in:input});
export const DFF_WIRES=Object.freeze([wire('CLK','NC'),wire('DATA','MD'),wire('NC','MD',1),wire('M','MH'),wire('CLK','MH',1),wire('MD','M'),wire('MH','M',1),wire('M','SD'),wire('CLK','SD',1),wire('STORE','SH'),wire('NC','SH',1),wire('SD','STORE'),wire('SH','STORE',1),wire('STORE','Q')]);
export const DFF_SHEET=Object.freeze({id:'dff-master-slave',puzzleId:'dff-construction',roleIdentity:true,name:'Positive-edge D flip-flop · master/slave',equation:'MASTER OPEN: CLK = 0 · SLAVE OPEN: CLK = 1',contexts:['dff-construction'],inputs:['DATA','CLK'],outputs:['Q'],nodes:gates,wires:DFF_WIRES,stages:[]});
export const DFF_GUIDANCE='Follow the yellow blueprint: place four AND gates, two OR gates and one NOT gate, then connect every yellow path. The two feedback loops store a bit; opposite clock phases make this a rising-edge D flip-flop.';
export const dffConstructionCircuit=()=>({nodes:[terminal('DATA','INPUT','DATA',20,95),terminal('CLK','INPUT','CLOCK',20,450),terminal('Q','OUTPUT','Q',1000,205)],wires:[],layout:{version:1,width:1200,height:600}});
export const dffSolution=()=>{const c=dffConstructionCircuit();c.nodes.push(...structuredClone(gates));c.wires=structuredClone(DFF_WIRES);return c;};
const fresh=()=>({version:2,graph:dffConstructionCircuit(),visible:true,verified:null});
export const dffConstructionState=w=>w.foundation.dataInspector.dffConstruction||fresh();
export const dffConstructionReady=w=>!!w.foundation.dataInspector.dffConstruction?.verified||w.foundation.dataInspector.dff?.version===1||w.foundation.dataInspector.dff?.legacyConstruction===true;
export function cleanDffGraph(graph){
 const base=dffConstructionCircuit();if(!graph||!Array.isArray(graph.nodes)||!Array.isArray(graph.wires)||graph.nodes.length>19||graph.wires.length>40)throw Error('Keep DATA, CLOCK and Q, and use the basic gates in the physical toolbox.');
 for(const fixed of base.nodes){const n=graph.nodes.find(n=>n.id===fixed.id);if(!n||n.type!==fixed.type||n.width!==1||!n.fixed)throw Error('Keep the fixed DATA, CLOCK and Q terminals.');}
 if(new Set(graph.nodes.map(n=>n.id)).size!==graph.nodes.length)throw Error('Duplicate component identity.');
 for(const n of graph.nodes.filter(n=>!base.nodes.some(f=>f.id===n.id))){if(!DFF_TYPES.includes(n.type)||n.fixed||n.equipment||n.instanceId||n.faulty||n.value!==undefined||!Number.isFinite(n.x)||!Number.isFinite(n.y)||n.x<185||n.x>DFF_BOARD.width-112||n.y<0||n.y>DFF_BOARD.height-84)throw Error('Use movable basic logic gates inside the board.');base.nodes.push({id:n.id,type:n.type,x:n.x,y:n.y,label:n.label||n.type,...(n.fabricatedId?{fabricatedId:n.fabricatedId}:{})});}
 base.wires=graph.wires.map((w,i)=>({id:w.id||'dff-player-'+i,from:w.from,to:w.to,out:w.out,in:w.in}));validate(base,{partial:true});return base;
}
/** Only this training rig settles combinational feedback; the general simulator is unchanged. */
export function settleDffNetwork(graph,inputs={},previous={}){
 if(graph.nodes.some(n=>n.id==='N9'))return settleLegacy(graph,inputs,previous);
 const {incoming}=validate(graph,{partial:true}),mapping=matchBlueprint(DFF_SHEET,graph).map;
 const values={...Object.fromEntries(graph.nodes.filter(n=>!n.fixed).map(n=>[n.id,0])),...previous,DATA:inputs.DATA??0,CLK:inputs.CLK??0};
 const order=['NC','MH','MD','M','SH','SD','STORE'].map(id=>graph.nodes.find(n=>n.id===mapping[id])).filter(Boolean);
 for(const n of graph.nodes.filter(n=>!n.fixed&&!order.includes(n)))order.push(n);
 for(let i=0;i<48;i++){let changed=false;for(const n of order){const args=TYPES[n.type].inputs.map((_,pin)=>{const w=incoming.get(n.id+':'+pin);return w?values[w.from]??null:null;}),v=args.includes(null)?null:TYPES[n.type].compute(args)[0];if(values[n.id]!==v){values[n.id]=v;changed=true;}}if(!changed){const q=incoming.get('Q:0'),output=q?values[q.from]??null:null;return {state:values,values:new Map([...Object.entries(values).map(([id,v])=>[id,[v]]),['Q',[output]]]),outputs:{Q:output}};}}
 throw Error('Feedback does not settle. Check the master/slave blueprint connections.');
}
export function testDffConstruction(graph){
 if(graph?.nodes?.some(n=>n.id==='N9'))return testLegacy(graph);
 try{const clean=cleanDffGraph(graph);validate(clean);const match=matchBlueprint(DFF_SHEET,clean);if(!match.complete||clean.nodes.length!==10||clean.wires.length!==DFF_WIRES.length)throw Error('Follow the complete master/slave blueprint, including both feedback paths.');
  let state={},rows=[],DATA=0,CLK=0,expected=0;for(let i=0;i<128;i++){const old=CLK;if(i%3)DATA^=1;else CLK^=1;if(!old&&CLK)expected=DATA;const r=settleDffNetwork(clean,{DATA,CLK},state);state=r.state;rows.push({inputs:{DATA,CLK},expected,actual:r.outputs.Q,pass:r.outputs.Q===expected});}return {pass:rows.every(r=>r.pass),rows,error:rows.every(r=>r.pass)?null:'Q must capture on rising edges and hold between them.'};
 }catch(e){return {pass:false,rows:[],error:e.message};}
}
export function dffConstructionCommand(w,c,transactionId){
 let s=structuredClone(dffConstructionState(w));
 if(c.action==='construction-open'){if(!w.foundation.dataInspector.dffConstruction&&w.foundation.dataInspector.dff?.version===1)s={...fresh(),graph:dffSolution(),verified:{transactionId:'legacy-memory-access'},historical:true};else if(s.version===1&&!s.verified)s={...fresh(),legacyDraft:s.graph};else if(w.foundation.dataInspector.dffConstruction)return {duplicate:true};}
 else if(c.action==='construction-edit'){if(s.verified)throw Error('The circuit is verified. Continue the memory observations.');const graph=cleanDffGraph(c.graph);reconcileFabricatedEdit(w,'memory.dff',graph,transactionId,{activity:true,before:s.graph,allowed:DFF_TYPES});s.graph=graph;}
 else if(c.action==='construction-guide'){if(typeof c.visible!=='boolean')throw Error('Choose whether to show the blueprint.');s.visible=c.visible;}
 else if(c.action==='construction-test'){const result=testDffConstruction(s.graph);if(result.pass&&!s.verified)s.verified={transactionId};w.foundation.dataInspector.dffConstruction=s;return {...result,constructionVerified:result.pass};}
 else throw Error('Unknown construction control.');w.foundation.dataInspector.dffConstruction=s;return {};
}
export function validateDffConstruction(w){const s=w.foundation.dataInspector.dffConstruction;if(!s)return;if(![1,2].includes(s.version)||typeof s.visible!=='boolean'||!w.foundation.blueprints.acquired['bp.dff'])throw Error('The DFF construction checkpoint needs recovery.');(s.version===1?cleanLegacy:cleanDffGraph)(s.graph);if(s.verified&&(typeof s.verified.transactionId!=='string'||!s.verified.transactionId||!testDffConstruction(s.graph).pass))throw Error('The DFF construction verification needs recovery.');}
