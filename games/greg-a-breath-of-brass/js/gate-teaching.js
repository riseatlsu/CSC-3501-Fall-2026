import {TYPES} from './simulator.js';
import {truthIndicator} from './truth-table-view.js';
import {REPAIRS} from './repairs.js';
import {PUZZLE_COPY} from './dialogue-copy.js';

// Static dialogue references. P01 teaches construction first; its guided live test is deferred.
const types={ventilation:'NOT',security:'AND',alarm:'OR',scrubber:'NOR',safetycutoff:'NAND',nandnot:'NOT',nandand:'AND',nandor:'OR',sensordiff:'XOR',xorfab:'XOR',hull:'VOTER',navbits:'HALF_ADDER',override:'AUTHORITY',alu:'MODE'};
export const gateLesson=id=>{const key=id?.replace(/^problem-/,'');return types[key]?{type:types[key],messages:PUZZLE_COPY[key].intro}:null;};
export function gateRows(type){
 const gate=TYPES[type];if(!gate||gate.sequential||gate.inputs.length>2||gate.inputs.some(p=>p.width!==1)||gate.outputs.length!==1||gate.outputs[0].width!==1)return [];
 return Array.from({length:2**gate.inputs.length},(_,i)=>{const inputs=gate.inputs.map((_,bit)=>(i>>(gate.inputs.length-bit-1))&1);return {inputs,output:gate.compute(inputs)[0]};});
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function table(labels,rows,{highlight=null,outputStart=labels.length-1}={}){
 return `<table class="dialogue-truth-table" aria-label="Required equipment behavior"><caption>REQUIRED BEHAVIOR</caption><thead><tr>${labels.map((l,j)=>`<th scope="col"${j===outputStart?' class="truth-output-column"':''}>${esc(l)}</th>`).join('')}</tr></thead><tbody>${rows.map((row,i)=>`<tr class="${(highlight?highlight.includes(i):row.slice(outputStart).some(Boolean))?'truth-high':'truth-low'}">${row.map((value,j)=>{const output=j>=outputStart,binary=value===0||value===1;return `<${j?'td':'th scope="row"'}${j===outputStart?' class="truth-output-column"':''}>${binary?truthIndicator(value,{output,step:output?i:undefined}):esc(value)}</${j?'td':'th'}>`;}).join('')}</tr>`).join('')}</tbody></table>`;
}
export function compactTruthTable(type,{labels=null}={}){const rows=gateRows(type);return rows.length?table(labels||(type==='NOT'?['A','OUT']:['A','B','OUT']),rows.map(r=>[...r.inputs,r.output])):'';}
export function gateDialogueVisual(id,index){
 const key=id?.replace(/^problem-/,''),lesson=gateLesson(id);if(!lesson||key==='ventilation'||index!==2)return '';
 const spec=REPAIRS[key],labels=[...spec.inputs,...spec.outputs].map(n=>n.label);let visual;
 if(key==='hull')visual=table(['SENSORS ON','ALARM'],[[0,0],[1,0],[2,1],[3,1]]);
 else if(key==='alu')visual=table(['MODE','REQUIRED OUTPUT'],[[0,'A + B (lowest four bits)'],[1,'A XOR B (bit by bit)']]);
 else if(key==='navbits'||key==='override'){
  const rows=[0,1,2,3].map(bits=>{const input=Object.fromEntries(spec.inputs.map((n,i)=>[n.id,(bits>>(1-i))&1]));return [...Object.values(input),...Object.values(spec.expected(input))];});
  visual=table(labels,rows,{highlight:key==='navbits'?[3]:[2,3],outputStart:2});
 }else visual=compactTruthTable(lesson.type,{labels});
 return `<div class="gate-teaching-visual">${visual}</div>`;
}
