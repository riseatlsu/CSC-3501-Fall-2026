import {PUZZLE_COPY} from './dialogue-copy.js';
// Fixed-width negation is separate from the earlier signed-interpretation lesson.
export const CONVERTER_ID='twos_complement';
export const CONVERTER_SAMPLES=Object.freeze([2,3]);
export const CONVERTER_DIALOGUE=Object.freeze({intro0:"Remember the NOT gate? It turns every 0 into a 1 and every 1 into a 0. We can do the same thing to all four bits of a number!",intro1:"To create a negative number using two's complement, we flip every bit, then add one.",transition:"Perfect! Now it's your turn. Remember: flip every bit, then add one. Let's see if you can do it yourself!",inverted:'Every bit is inverted. Now press ADD 1 to finish making the negative number.',explained:"1110 represents −2 in four-bit signed two's complement."});
/** Presentation-only guide, reconstructed from the existing conversion checkpoint. */
export function converterGuide(c){
 if(c.stage!==0)return null;
 if(c.step==='invert'){
  const bit=[3,2,1,0].find(bit=>((c.bits>>bit)&1)===((CONVERTER_SAMPLES[0]>>bit)&1));
  if(bit!==undefined){const value=(c.bits>>bit)&1;return {bit,selector:`[data-toggle="converter-bit-${bit}"].mechanical-switch`,message:`Click the highlighted b${bit} switch. Change ${value} to ${1-value}. We need to flip EVERY bit.`};}
 }
 if(['inverted','add'].includes(c.step))return {action:'add',selector:'[data-converter="add"]',message:"Every bit is flipped. That's one's complement; ADD 1 completes two's complement. Press the highlighted ADD 1 button."};
 if(['explained','verify'].includes(c.step))return {action:'verify',selector:'[data-converter="verify"]',message:CONVERTER_DIALOGUE.explained+' Press VERIFY RESULT to finish this conversion.'};
 return null;
}
export const converterSigned=bits=>bits>=8?bits-16:bits;
export const freshConverter=()=>({version:2,stage:0,step:'intro0',bits:2,proofs:[]});
export const completedConverter=()=>({version:2,stage:1,step:'complete',bits:13,proofs:[14,13]});
export const converterCircuit=()=>({nodes:[],wires:[],configuration:freshConverter()});
export function validateConverter(c){
 if(!c||c.version!==2||Object.keys(c).sort().join(',')!=='bits,proofs,stage,step,version'||![0,1].includes(c.stage)||!Array.isArray(c.proofs)||!Number.isInteger(c.bits)||c.bits<0||c.bits>15)throw Error('Invalid converter checkpoint.');
 const complete=c.step==='complete',priorIndependent=c.stage===0&&c.proofs.length===2&&c.proofs[0]===null&&c.proofs[1]===13;
 const validEvidence=complete?c.stage===1&&c.proofs.join(',')==='14,13':c.stage===0?priorIndependent||c.proofs.length===0:c.proofs.length===1&&c.proofs[0]===14;
 if(!validEvidence)throw Error('Invalid converter evidence.');
 const n=CONVERTER_SAMPLES[c.stage],allowed=c.stage===0?['intro0','intro1','invert','inverted','add','explained','verify']:['transition','invert','add','verify','complete'];
 const bits=['intro0','intro1','transition','invert'].includes(c.step)?n:['inverted','add'].includes(c.step)?n^15:(~n+1)&15;
 if(!allowed.includes(c.step)||(c.step==='invert'?c.bits===(n^15):bits!==c.bits))throw Error('Invalid converter sequence or register.');return true;
}
function validateLegacyConverter(c){
 if(!c||Object.keys(c).sort().join(',')!=='bits,proofs,stage,step'||!Number.isInteger(c.stage)||c.stage<0||c.stage>2||!Array.isArray(c.proofs)||c.proofs.length>3||!Number.isInteger(c.bits)||c.bits<0||c.bits>15)throw Error('Invalid converter checkpoint.');
 const samples=[3,5,2],n=samples[c.stage],expected=c.step==='complete'?3:c.stage;
 if(c.proofs.length!==expected||c.proofs.some((v,i)=>v!==((~samples[i]+1)&15)))throw Error('Invalid converter evidence.');
 const allowed=c.stage===0?['intro0','intro1','intro2','invert','inverted','add','explained','verify']:['invert','add','verify',...(c.stage===2?['complete']:[])];
 const bits=['intro0','intro1','intro2','invert'].includes(c.step)?n:['inverted','add'].includes(c.step)?n^15:(~n+1)&15;
 if(!allowed.includes(c.step)||(c.step==='invert'?c.bits===(n^15):bits!==c.bits))throw Error('Invalid converter sequence or register.');return true;
}
// Only earned legacy +3 evidence is carried forward; the removed +5 trial grants nothing.
export function migrateConverter(c){
 if(c.version===2){validateConverter(c);return structuredClone(c);}validateLegacyConverter(c);
 if(c.step==='complete')return completedConverter();
 if(c.stage===0)return freshConverter();
 const next={...freshConverter(),proofs:[null,13]};
 if(c.stage===2){next.bits=c.bits;next.step=c.step;}validateConverter(next);return next;
}
export function advanceConverter(current,action,bit){
 validateConverter(current);const c=structuredClone(current);
 if(c.step==='complete')throw Error('The converter is verified. Engage the system or close the panel.');
 if(action==='continue'){
  const next={intro0:'intro1',intro1:'invert',transition:'invert',inverted:'add',explained:'verify'}[c.step];
  if(!next)throw Error('Operate the physical converter control before continuing.');c.step=next;
 }else if(action==='toggle'){
  if(!['invert','add'].includes(c.step)||!Number.isInteger(bit)||bit<0||bit>3)throw Error('Use a working-bit switch before adding 1.');
  c.bits^=1<<bit;c.step=c.bits===(CONVERTER_SAMPLES[c.stage]^15)?'add':'invert';
 }else if(action==='add'){
  if(c.step!=='add')throw Error('Invert all four bits before adding 1.');c.bits=(c.bits+1)&15;c.step=c.stage===0?'explained':'verify';
 }else if(action==='verify'){
  if(c.step!=='verify'||converterSigned(c.bits)!==-CONVERTER_SAMPLES[c.stage])throw Error('Complete inversion and addition before verifying the result.');
  c.proofs[c.stage]=c.bits;if(c.stage===1||c.proofs[1]===13)Object.assign(c,completedConverter());else{c.stage=1;c.bits=3;c.step='transition';}
 }else throw Error('Unknown converter control.');validateConverter(c);return c;
}
export function converterAddition(bits){
 if(!Number.isInteger(bits)||bits<0||bits>15)throw Error('Use a four-bit value.');
 let carry=1,word=bits;return Array.from({length:4},(_,bit)=>{const input=(bits>>bit)&1,carryIn=carry,sum=input+carry;carry=sum>>1;word=(word&~(1<<bit))|((sum&1)<<bit);return {bit,input,carryIn,result:sum&1,carryOut:carry,word};});
}
export function converterTest(c){
 try{validateConverter(c);const rows=CONVERTER_SAMPLES.map((n,i)=>({inputs:{positive:n},expected:{value:-n},actual:{value:Number.isInteger(c.proofs[i])?converterSigned(c.proofs[i]):null},pass:Number.isInteger(c.proofs[i])&&converterSigned(c.proofs[i])===-n,label:'Negate +'+n}));return {rows,pass:c.step==='complete'&&rows.every(r=>r.pass),error:c.step==='complete'?null:'Complete both physical conversions before engagement.'};}
 catch(e){return {pass:false,rows:[],error:e.message};}
}
export const CONVERTER_SPEC={id:CONVERTER_ID,room:'computation',title:"Two's Complement Converter",short:"two's complement converter",plate:'COMPUTATION LAB / P18',inputs:[],outputs:[],gates:[],source:{},spec:'Invert all four bits, then add 1 · signed range −8 to +7',problem:'Manually flip all four working-bit switches, then press ADD 1 to make the negative number.',explanation:"In four-bit two's complement, negate a value by inverting every bit and adding 1, discarding carry beyond four bits. +2: 0010 → 1101 → 1110 = −2. The signed range is −8 to +7. The most negative value, −8, has no positive counterpart in this width.",hints:['Invert every bit first.','Add 1 only after inversion. Keep four bits; discard any extra carry.'],restored:'Negation calibrated. Build subtraction by adding a negative value at P19.'};
