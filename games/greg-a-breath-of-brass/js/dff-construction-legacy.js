import {TYPES,validate} from './simulator.js';
export const DFF_BOARD={width:1280,height:600};
const nand=(id,x,y)=>({id,type:'NAND',label:id,equipment:true,artStyle:'illustrated',x,y});
const terminal=(id,type,label,x,y)=>({id,type,label,width:1,fixed:true,artStyle:'illustrated',moduleScale:.8,x,y,...(id==='CLK'?{role:'clock'}:{})});
const gates=[nand('N1',220,450),nand('N2',220,85),nand('N3',400,85),nand('N4',580,85),nand('N5',580,305),nand('N6',760,85),nand('N7',760,305),nand('N8',940,85),nand('N9',940,305)];
const w=(from,to,input=0)=>({id:'dff-'+from+'-'+to+'-'+input,from,to,out:0,in:input});
export const DFF_WIRES=Object.freeze([w('CLK','N1'),w('CLK','N1',1),w('DATA','N2'),w('N1','N2',1),w('N2','N3'),w('N1','N3',1),w('N2','N4'),w('N5','N4',1),w('N3','N5'),w('N4','N5',1),w('N4','N6'),w('CLK','N6',1),w('N5','N7'),w('CLK','N7',1),w('N6','N8'),w('N9','N8',1),w('N7','N9'),w('N8','N9',1),w('N8','Q')]);
export const DFF_SHEET=Object.freeze({id:'dff-nand',puzzleId:'dff-construction',name:'Positive-edge D flip-flop · nine NAND gates',equation:'MASTER: CLK = 0 · SLAVE: CLK = 1 · Q captures DATA on 0 → 1',contexts:['dff-construction'],inputs:['DATA','CLK'],outputs:['Q'],fixedIds:gates.map(n=>n.id),nodes:gates,wires:DFF_WIRES,stages:[{name:'N1 inverts CLOCK; N2–N5 form the master latch, open while CLOCK is LOW.',roles:['N1','N2','N3','N4','N5']},{name:'N6–N9 form the slave latch. It receives the held master bit when CLOCK rises.',roles:['N6','N7','N8','N9']}]});
export const DFF_GUIDANCE="This blueprint shows exactly how to connect the NAND gates. Follow the yellow connections to build the circuit. Once it's finished, we'll test how it remembers information!";
export const dffConstructionCircuit=()=>({nodes:[terminal('DATA','INPUT','DATA',24,85),terminal('CLK','INPUT','CLOCK',24,450),...structuredClone(gates),terminal('Q','OUTPUT','Q',1100,85)],wires:[]});
export const dffConstructionState=w=>w.foundation.dataInspector.dffConstruction||{version:1,graph:dffConstructionCircuit(),visible:true,verified:null};
// Existing experiment checkpoints retain their earned access; they never replay construction.
export const dffConstructionReady=w=>!!w.foundation.dataInspector.dffConstruction?.verified||w.foundation.dataInspector.dff?.version===1;
export function cleanDffGraph(graph){
 const clean=dffConstructionCircuit();if(!graph||!Array.isArray(graph.nodes)||graph.nodes.length!==clean.nodes.length||!Array.isArray(graph.wires)||graph.wires.length>19)throw Error('Use the nine preinstalled NAND gates and the DATA, CLOCK and Q terminals.');
 for(const n of clean.nodes){const actual=graph.nodes.find(x=>x.id===n.id);if(!actual||actual.type!==n.type||!!actual.fixed!==!!n.fixed||!!actual.equipment!==!!n.equipment||graph.nodes.filter(x=>x.id===n.id).length!==1)throw Error('Keep the installed NAND modules and fixed terminals.');if(!n.fixed){if(!Number.isFinite(actual.x)||!Number.isFinite(actual.y)||actual.x<185||actual.x>DFF_BOARD.width-112||actual.y<0||actual.y>DFF_BOARD.height-84)throw Error('Keep the NAND gate inside the board.');n.x=actual.x;n.y=actual.y;}}
 clean.wires=graph.wires.map((wire,i)=>({id:'dff-player-'+i,from:wire.from,to:wire.to,out:wire.out,in:wire.in}));validate(clean,{partial:true});return clean;
}
/** Feedback is confined to this physical NAND training rig. General circuit simulation is unchanged. */
export function settleDffNetwork(graph,inputs={},previous={}){
 const {incoming}=validate(graph,{partial:true}),values={...Object.fromEntries(gates.map(n=>[n.id,1])),N4:0,N5:1,N8:0,N9:1,...previous,DATA:inputs.DATA??0,CLK:inputs.CLK??0};
 for(let iteration=0;iteration<48;iteration++){
  let changed=false;
  for(const n of graph.nodes.filter(n=>n.type==='NAND')){const args=[0,1].map(pin=>{const source=incoming.get(n.id+':'+pin);return source?values[source.from]??null:null;}),value=args.some(v=>v===null)?null:TYPES.NAND.compute(args)[0];if(values[n.id]!==value){values[n.id]=value;changed=true;}}
  if(!changed){const q=incoming.get('Q:0');return {state:values,values:new Map([...Object.entries(values).map(([id,v])=>[id,[v]]),['Q',[q?values[q.from]??null:null]]]),outputs:{Q:q?values[q.from]??null:null}};}
 }
 throw Error('This NAND feedback network does not settle. Check the yellow feedback connections.');
}
const key=wire=>[wire.from,wire.out,wire.to,wire.in].join(':');
export function testDffConstruction(graph){
 try{
  const clean=cleanDffGraph(graph);validate(clean);if(clean.wires.map(key).sort().join('|')!==DFF_WIRES.map(key).sort().join('|'))throw Error('Some terminals differ from the blueprint. Follow every yellow connection, including both feedback paths.');
  const vectors=[[0,0,0],[1,0,0],[1,1,1],[0,1,1],[0,0,1],[0,1,0],[1,1,0],[1,0,0],[0,0,0],[1,0,0],[1,1,1],[0,1,1]];let state={},rows=[];
  for(const [DATA,CLK,expected]of vectors){const r=settleDffNetwork(clean,{DATA,CLK},state);state=r.state;rows.push({inputs:{DATA,CLK},expected,actual:r.outputs.Q,pass:r.outputs.Q===expected});}
  return {pass:rows.every(r=>r.pass),rows,error:rows.every(r=>r.pass)?null:'Q must capture DATA on the rising edge and hold it between edges.'};
 }catch(e){return {pass:false,rows:[],error:e.message};}
}
export function dffConstructionCommand(w,c,transactionId){
 const s=structuredClone(dffConstructionState(w));
 if(c.action==='construction-open'){if(w.foundation.dataInspector.dffConstruction)return {duplicate:true};}
 else if(c.action==='construction-edit'){if(s.verified)throw Error('This construction is verified. Continue to the clock experiment.');s.graph=cleanDffGraph(c.graph);}
 else if(c.action==='construction-guide'){if(typeof c.visible!=='boolean')throw Error('Choose whether to show the blueprint.');s.visible=c.visible;}
 else if(c.action==='construction-test'){const result=testDffConstruction(s.graph);if(result.pass&&!s.verified)s.verified={transactionId};w.foundation.dataInspector.dffConstruction=s;return {...result,constructionVerified:result.pass};}
 else throw Error('Unknown D flip-flop construction control.');
 w.foundation.dataInspector.dffConstruction=s;return {};
}
export function validateDffConstruction(w){const s=w.foundation.dataInspector.dffConstruction;if(!s)return;if(s.version!==1||typeof s.visible!=='boolean'||!w.foundation.blueprints.acquired['bp.dff'])throw Error('The DFF construction checkpoint needs recovery.');cleanDffGraph(s.graph);if(s.verified&&(typeof s.verified.transactionId!=='string'||!s.verified.transactionId||!testDffConstruction(s.graph).pass))throw Error('The DFF construction verification needs recovery.');}
