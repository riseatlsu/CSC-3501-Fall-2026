import {rippleWord} from './ripple-adder.js';
import {rippleBitFace} from './ripple-view.js';
import {mechanicalToggle} from './mechanical-toggle.js';
import {ALU_REGISTERS,ALU_PLACEMENTS,aluSize,aluPin} from './alu-foundation.js';
const binary=v=>Number.isInteger(v)?v.toString(2).padStart(4,'0'):'????';
const text=(x,y,content,size=13,color='#e9d3a3',extra='')=>`<text x="${x}" y="${y}" fill="${color}" text-anchor="middle" style="font:600 ${size}px monospace" ${extra}>${content}</text>`;
const word=(values,key)=>rippleWord(Object.fromEntries([...values].map(([id,v])=>[id,v[0]])),key);
export function aluRegisters(values,circuit){let s='<g class="alu-registers" pointer-events="none">';
 for(const [key,x,y]of ALU_REGISTERS){const v=word(values,key),output=key==='C',width=output?176:212;
  s+=`<g data-alu-register="${key}"><rect x="${x}" y="${y}" width="${width}" height="214" rx="9" fill="#293c4e" stroke="#ad955f" stroke-width="2"/><rect x="${x+7}" y="${y+171}" width="${width-14}" height="36" rx="4" fill="#0c1b2b" stroke="#627286"/>`;
  s+=text(x+(key==='A'?49:width/2),y+23,(output?'OUTPUT ':'INPUT ')+key,key==='A'?15:18);
  s+=text(x+width/2,y+191,binary(v),22,output?'#85d8ed':'#e5f4f5','data-binary="'+key+'"')+text(x+width/2,y+205,'DECIMAL: '+(v??'—'),13,'#bdd9de');
  if(output){s+=text(x+width/2,y+235,'SIGNED: '+(v===null?'—':v>7?'−'+(16-v):v),13,'#bcc8d2');s+=text(x+width/2,y+251,'same bits · signed view',9,'#8da3b3');}
  s+=text(x+(output?-24:238),y+91,'4-BIT',10,'#b6cfdd');
  for(let i=0;i<4;i++){const a=x+(output?0:158),b=x+(output?8:212),from=y+51+32*i,end=y+104;s+=`<path d="M${a} ${end} Q${b} ${end} ${b} ${from}" fill="none" stroke="${['#e8b94c','#61a8db','#bd82c6','#db795a'][i]}" stroke-width="2" opacity=".55"/>`;}
  s+='</g>';
 }
 const A=word(values,'A'),B=word(values,'B'),C=word(values,'C'),awire=circuit.wires.find(w=>w.to==='adder'&&w.in===0),bwire=circuit.wires.find(w=>w.to==='adder'&&w.in===1),bnode=circuit.nodes.find(n=>n.id===bwire?.from),cinWire=circuit.wires.find(w=>w.to==='adder'&&w.in===2),cin=values.get(cinWire?.from)?.[cinWire?.out],maskWire=bnode?.type==='XOR4'&&circuit.wires.find(w=>w.to===bnode.id&&w.in===1),mask=maskWire&&values.get(maskWire.from)?.[maskWire.out];
 const originalA=awire?.from==='Abus'&&awire.out===0,binput=bnode?.type==='XOR4'&&circuit.wires.find(w=>w.to===bnode.id&&w.in===0),originalB=bnode?.id==='Bbus'||binput?.from==='Bbus'&&binput.out===0,subtract=originalA&&originalB&&cin===1&&mask===15,add=originalA&&originalB&&cin===0&&(bnode?.id==='Bbus'||mask===0),equation=A===null||B===null||C===null?'CONNECT THE DATA PATH':add?`${A} + ${B} ${A+B>15?'≡':'='} ${C}`:subtract?`${A} − ${B} ${A<B?'≡':'='} ${C}`:'CHECK CONTROL AND CIN';
 const SUB=values.get('SUB')?.[0];
 s+=text(600,40,'SUB = '+(SUB??'—')+' · '+(SUB?'SUBTRACT SELECTED':'ADD SELECTED'),17)+text(600,77,equation,30,'#e5f4f5','data-alu-equation="true"')+text(600,102,'UNSIGNED VALUES · FOUR-BIT RESULT (MOD 16)',11,'#a7bdcb');
 s+=text(847,140,'A + B + CIN',16);
 for(const type of ['XOR4','FAN4'])if(!circuit.nodes.some(n=>n.type===type)){
  const {x,y}=ALU_PLACEMENTS[type],{w,h}=aluSize({aluModule:true,type});
  s+=`<g data-alu-slot="${type}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#15283c" fill-opacity=".6" stroke="#9a8963" stroke-dasharray="7 6"/>${text(x+w/2,(type==='XOR4'?y+h-66:y+h/2-10),'PLACE '+type,21)}${text(x+w/2,(type==='XOR4'?y+h-32:y+h/2+17),type==='XOR4'?'CONDITIONAL INVERTER':'1 BIT → 4-BIT MASK',11,'#a9bfce')}</g>`;
 }
 s+=`<g class="alu-operation-notes"><rect x="510" y="485" width="650" height="100" rx="7" fill="#192c3e" stroke="#586b7b"/>${text(835,509,'When SUB is OFF, the circuit adds A and B.',17)}${text(835,534,'When SUB is ON, the circuit flips every bit of B',17)}${text(835,556,"and adds one. That's two's complement — subtraction!",17)}${text(835,576,'FAN4 expands SUB for XOR4 · the same SUB branches to CIN',12,'#91b4c7')}</g>`;
 return s+'</g>';
}
export function aluModuleFace(n,values,circuit){const {w:width,h:height}=aluSize(n);
 const input=i=>{const w=circuit.wires.find(w=>w.to===n.id&&w.in===i);return w?values.get(w.from)?.[w.out]:null;},out=values.get(n.id)?.[0];
 let s=`<rect width="${width}" height="${height}" rx="8" fill="#22384d" stroke="#d1ac64" stroke-width="3"/><rect x="7" y="7" width="${width-14}" height="${height-14}" rx="5" fill="none" stroke="#617184"/>`;
 for(const [x,y]of [[13,13],[width-13,13],[13,height-13],[width-13,height-13]])s+=`<circle cx="${x}" cy="${y}" r="3" fill="#bd9b5e"/>`;
 s+=text(width/2,29,n.type,24);
 if(n.type==='ADD4C'){
  s+=text(width/2,48,'4 × FULL ADDER',12,'#b9ceda');
  for(let i=0;i<4;i++)s+=`<g transform="translate(${39+i*44},78)"><rect width="38" height="41" rx="3" fill="#ad8445" stroke="#f2d597"/>${text(19,17,'FA'+i,11,'#172b3d')}${text(19,34,'+',17,'#172b3d')}</g>`;
  s+=text(width/2,178,'A '+binary(input(0)),17,'#e5f4f5')+text(width/2,200,'B '+binary(input(1)),17,'#e5f4f5')+text(width/2,242,'CIN '+(input(2)??'—'),16,'#e5f4f5')+text(width/2,263,'SUM '+binary(out),15,'#85d8ed');
 }else if(n.type==='XOR4'){
  s+=text(width/2,47,'CONDITIONAL INVERTER',12,'#b9ceda');
  for(let i=0;i<4;i++){const value=input(1),b=input(0),v=out;s+=text(width/2,84+i*24,`${b==null?'?':(b>>i)&1}  ⊕  ${value==null?'?':(value>>i)&1}  →  ${v==null?'?':(v>>i)&1}`,16,v==null?'#8fa2b3':'#e8d39b');}
  s+=text(width/2,190,input(1)===0?'PASS B':input(1)===15?'INVERT B':'SUB 0: PASS · 1: INVERT',12);
 }else{
  s+=text(width/2,47,'SUB → MASK',13,'#b9ceda');
  s+=text(width/2,69,(input(0)??'?')+' → '+binary(out),20,'#e8d39b');
  s+=text(width/2,90,'0 → 0000 · 1 → 1111',11,'#b9ceda');
 }
 const labels=n.type==='ADD4C'?['A','B','CIN']:n.type==='XOR4'?['B','MASK']:['SUB'];
 for(const [side,names]of [['inputs',labels],['outputs',[n.type==='ADD4C'?'SUM':n.type==='XOR4'?'B′':'MASK']]])for(const [i,label]of names.entries()){
  const pin=aluPin({...n,x:0,y:0},side,i),left=side==='inputs';
  if(n.type!=='FAN4')s+=`<text x="${left?21:width-20}" y="${pin.y+6}" text-anchor="${left?'start':'end'}" class="alu-port-label" fill="#ffefc4" style="paint-order:stroke;stroke:#22384d;stroke-width:4px;font:bold 18px Arial">${label}</text>`;
 }
 return s;
}
export function aluBitFace(n,v){
 if(n.id!=='SUB')return `<g transform="scale(.85227 .85)">${rippleBitFace(n,v)}</g>`;
 const high=v===1;
 return `<g class="alu-sub-control"><rect width="228" height="122" rx="8" fill="#34495d" stroke="#d2b16c" stroke-width="3"/>${text(114,24,'SUB',23)}<g transform="translate(19 35) scale(1.55)">${mechanicalToggle(v)}</g><rect x="132" y="37" width="53" height="44" rx="4" fill="#102132"/>${text(158,70,v??'—',31,high?'#cce8be':'#c0d1df')}<rect class="mechanical-switch" data-toggle="SUB" x="12" y="31" width="111" height="55" fill="transparent" role="button" tabindex="0" aria-label="Toggle SUB. ${high?'ON: subtract':'OFF: add'}"/>${text(114,99,'SUB = 0 → ADD',16,high?'#91a5b5':'#f8e5bb')}${text(114,116,'SUB = 1 → SUBTRACT',16,high?'#f8e5bb':'#91a5b5')}</g>`;
}
export const aluCarryFace=()=>`<rect width="94" height="26" rx="3" fill="#162b3e" stroke="#7e8b91"/>${text(42,18,'CIN = 0',13)}`;
/** Four independently evaluated lanes share a cable, not a single boolean glow. */
export function aluBusCable(a,b,value,curve){let s=`<path d="${curve(a,b)}" fill="none" stroke="#111c2a" stroke-width="18"/>`;
 for(let i=0;i<4;i++){const dy=(i-1.5)*3.5,bit=value==null?null:(value>>i)&1;s+=`<path data-bus-lane="${i}" data-bit="${bit??'unknown'}" d="${curve({...a,y:a.y+dy},{...b,y:b.y+dy})}" fill="none" stroke="${['#edb84c','#62aee0','#c185d2','#e37e61'][i]}" stroke-width="2.6" opacity="${bit===null?.35:bit?.98:.55}"/>`;}
 return s;
}
