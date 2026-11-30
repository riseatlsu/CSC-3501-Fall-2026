import {dffBlueprintMarkup} from './dff-construction-ui.js';
/** Registry diagrams shared by discovery and the Memory Core workstation. */
export function memoryBlueprintMarkup(id,{captured=false}={}){
 if(id==='bp.dff')return dffBlueprintMarkup();
 if(id!=='bp.dff'&&id!=='bp.reg4')return '';
 const reg=id==='bp.reg4';
 const block=(x,y,label)=>`<rect x="${x}" y="${y}" width="128" height="90" rx="5"/><text x="${x+64}" y="${y+38}" text-anchor="middle">${label}</text><text x="${x+13}" y="${y+62}">D</text><text x="${x+104}" y="${y+62}">Q</text><path d="M${x+45} ${y+90}l10 -12 10 12"/><text x="${x+76}" y="${y+81}" class="small">CLK</text>`;
 const body=reg?[0,1,2,3].map((i)=>{const x=42+i*173,bit=(10>>(3-i))&1;return `${block(x,55,'D FLIP-FLOP')}<path d="M${x+15} 15V55M${x+111} 145V183M${x+55} 145V205"/><text x="${x+35}" y="30">D${3-i}: ${bit}</text><text x="${x+92}" y="181">${captured?bit:0}</text>`;}).join('')+'<path d="M30 205H650"/><text x="30" y="234">SHARED CLOCK · FOUR BITS CAPTURE TOGETHER</text>':`${block(290,60,'D FLIP-FLOP')}<path d="M90 105H290M418 105H615M345 150V205"/><text x="90" y="88">D — DATA INPUT</text><text x="445" y="88">Q — STORED OUTPUT</text><text x="275" y="232">CLK — CLOCK INPUT</text>`;
 return `<svg class="memory-blueprint" viewBox="0 0 720 255" role="img" aria-label="${reg?'Four D flip-flops in parallel sharing a clock':'D flip-flop with Data, Clock and stored Q terminals'}"><rect class="registry-paper" x="2" y="2" width="716" height="251" rx="8"/>${body}</svg>`;
}
