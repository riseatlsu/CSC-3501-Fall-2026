import {arrangeCircuit} from './circuit-layout.js';
import {gateSymbol} from './panel-art.js';
import {inspectCircuitHint,adaptiveHintLevel} from './circuit-hints.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/** Guides share the editor's topology, dimensions, pins and curves; they never accept pointer events. */
export function circuitHintLayer(guide,graph,{level=0,visible=true,width=1200,height=600,pinPosition,size,curve,onUpdate}={}){
 const analysis=level>0&&guide?inspectCircuitHint(guide,graph):null;
 level=adaptiveHintLevel(level,analysis);onUpdate?.(analysis,level);
 const matchedWireIds=new Set(),incorrectWireIds=new Set(),incorrectNodeIds=new Set(),missingTerminals=new Set();
 if(!guide||!visible||level<2)return {markup:'',matchedWireIds,incorrectWireIds,incorrectNodeIds,missingTerminals};
 for(const id of analysis.matchedWireIds)matchedWireIds.add(id);for(const id of analysis.incorrectWireIds)incorrectWireIds.add(id);for(const id of analysis.incorrectNodeIds)incorrectNodeIds.add(id);
 const {progress}=analysis,fixed=graph.nodes.filter(n=>n.fixed),layout={nodes:[...structuredClone(fixed),...structuredClone(guide.nodes)],wires:structuredClone(guide.wires)};
 if(!['ripple_adder','addsub','float_nav','dff-construction'].includes(guide.puzzleId))arrangeCircuit(layout,width,height);
 const roles=guide.nodes.map(role=>{const actual=graph.nodes.find(n=>n.id===progress.map[role.id]);return {...(actual||layout.nodes.find(n=>n.id===role.id)),id:role.id,artStyle:'illustrated',matched:!!actual};});
 const node=id=>roles.find(n=>n.id===id)||graph.nodes.find(n=>n.id===progress.map[id]);
 let markup='<g class="circuit-hint-overlay" data-hint-level="'+level+'" data-hint-ready="'+analysis.wiringReady+'" pointer-events="none" aria-hidden="true">';
 if(level>=3&&!analysis.alternative)for(const [i,wire]of guide.wires.entries()){
  if(progress.connected[i])continue;
  const from=node(wire.from),to=node(wire.to),input=progress.inputMap?.[wire.to]?.[wire.in]??wire.in;if(!from||!to)continue;
  const a=pinPosition(from,'outputs',wire.out),b=pinPosition(to,'inputs',input);
  markup+='<path class="hint-ghost-wire" data-guide-from="'+esc(progress.map[wire.from]||wire.from)+'" data-guide-to="'+esc(progress.map[wire.to]||wire.to)+'" data-guide-in="'+input+'" data-guide-out="'+wire.out+'" d="'+curve(a,b)+'"/>';
  for(const [p,id,side,index]of [[a,wire.from,'outputs',wire.out],[b,wire.to,'inputs',input]]){
   markup+='<circle class="hint-terminal" cx="'+p.x+'" cy="'+p.y+'" r="14"/>';if(progress.map[id])missingTerminals.add(progress.map[id]+':'+side+':'+index);
  }
 }
 if(!analysis.alternative)for(const n of roles){const {w,h}=size(n);markup+='<g class="hint-placement '+(n.matched?'hint-existing':'hint-missing')+'" data-hint-role="'+esc(n.id)+'" data-hint-state="'+(n.matched?'present':'missing')+'" transform="translate('+n.x+' '+n.y+')"><rect class="hint-box" width="'+w+'" height="'+h+'" rx="5"/><path class="hint-corners" d="M0 12V0h12M'+(w-12)+' 0h12v12M'+w+' '+(h-12)+'v12h-12M12 '+h+'H0v-12"/>';
  if(!n.matched)markup+=gateSymbol(n.type,35,9,.9)+'<text class="hint-gate-label" x="'+w/2+'" y="'+(h-12)+'" text-anchor="middle">'+esc(n.type)+'</text>';
  markup+='</g>';
 }
 return {markup:markup+'</g>',matchedWireIds,incorrectWireIds,incorrectNodeIds,missingTerminals};
}
