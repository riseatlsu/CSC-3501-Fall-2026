import {openDffSchematic} from './dff-construction-ui.js';
import {memoryLesson,memoryOutput,freshMemoryLesson,advanceMemoryLesson,registerCapture} from './memory-lesson.js';
import {memoryBlueprintMarkup} from './memory-blueprint.js';
import {binaryInputMarkup} from './binary-hardware.js';
import {nodeHousing,moduleFace,glassConduit} from './panel-art.js';

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const guidance=[
 'Set DATA to 1. Without a clock edge, Q should keep its stored 0.',
 'DATA is 1, but Q is still 0. Pulse the clock to store the new bit.',
 'Q captured 1 on the rising edge. The clock is now held HIGH. Change DATA to 0 and watch Q.',
 'DATA is 0, but Q still holds 1—even with CLK HIGH. Another pulse creates a fresh rising edge.',
 'Q captured 0 on the next rising edge. One flip-flop stores one bit. Four flip-flops can store a four-bit number. Together, they form a register.'
];
export class MemoryLessonUI{
 constructor(host,options){Object.assign(this,options);this.host=host;this.practice=memoryLesson(this.getWorld()).complete;this.s=this.practice?freshMemoryLesson():memoryLesson(this.getWorld());this.busy=false;this.timers=new Set();}
 mount(){this.render();}
 dispose(){this.host.querySelector('.dff-blueprint-dialog')?.close();this.disposed=true;for(const t of this.timers)clearTimeout(t);this.timers.clear();this.host.onclick=null;this.host.onkeydown=null;}
 later(fn,ms){const t=setTimeout(()=>{this.timers.delete(t);if(!this.disposed)fn();},ms);this.timers.add(t);}
 render(){
  const s=this.s,q=memoryOutput(s),done=s.complete&&this.showRegister;
  const wires='<g class="memory-data-wire">'+glassConduit('M216 177H385',{x:216,y:177},{x:385,y:177},{high:!!s.data,color:'#daac36'})+'</g>'+glassConduit('M615 177H784',{x:615,y:177},{x:784,y:177},{high:!!q,color:'#4e91bb'})+glassConduit('M500 338V260',{x:500,y:338},{x:500,y:260},{high:!!s.clock,color:'#aa80bd'})+(this.lastAction==='pulse'&&!this.reduced()?'<circle class="memory-pulse-dot" r="7" fill="#e5d3ff"><animateMotion dur=".3s" path="M500 338V260" fill="freeze"/></circle>':'');
  const output={id:'Q',label:'Q · STORED OUTPUT',type:'OUTPUT',fixed:true,width:1};
  this.host.innerHTML=`<section class="memory-experiment" role="dialog" aria-modal="true" aria-label="D flip-flop experiment"><header><div><small>KESTREL / MEMORY CORE ${this.practice?'· PRACTICE':''}</small><h2>${done?'FOUR-BIT REGISTER — REG4':'D FLIP-FLOP EXPERIMENT'}</h2></div><button class="brass-button subtle dff-schematic-button" data-memory="schematic">VIEW SCHEMATIC</button><button class="brass-button subtle" data-memory="close" aria-label="Close experiment">×</button></header><div class="memory-progress" aria-label="Completed observations">${[0,1,2,3].map(i=>`<span class="${s.stage>i?'observed':''}">${i+1} ${['DATA CHANGES','CAPTURE 1','Q HOLDS','CAPTURE 0'][i]}</span>`).join('')}</div><div class="memory-guidance"><img src="./assets/sprites/greg-terminal.svg" alt="G.R.E.G."><p aria-live="polite">${guidance[s.stage]}</p></div>${done?`${memoryBlueprintMarkup('bp.reg4',{captured:!!this.regCaptured})}<div class="memory-register-values">DATA: 1010 → Q: <strong>${this.regCaptured?'1010':'0000'}</strong></div><p>The memory blueprints are recorded. You can review the DFF schematic here. ${this.practice?'Practice complete.':'MEMORY CORE RESTORED · FLIGHT DECK UNLOCKED'}</p><div class="window-actions"><button class="brass-button" data-memory="register" ${this.regCaptured?'disabled':''}>PULSE SHARED CLOCK</button><button class="brass-button" data-memory="close">RETURN TO MEMORY CORE</button></div>`:`<svg class="board memory-experiment-board" viewBox="0 0 1000 370" role="group" aria-label="DATA input, preinstalled D flip-flop, and read-only Q output">${wires}<g class="node fixed" transform="translate(40 105)">${binaryInputMarkup({id:'DATA',label:'DATA · INPUT',value:s.data},this.art)}</g><g class="memory-blackbox"><rect x="385" y="70" width="230" height="190" rx="12"/><rect x="399" y="84" width="202" height="162" rx="8"/><text x="500" y="123" text-anchor="middle">D FLIP-FLOP</text><text x="405" y="178">D</text><text x="579" y="178">Q</text><text x="500" y="213" text-anchor="middle">STORES ONE BIT</text><path d="M482 259l18 -18 18 18"/></g><g class="node fixed" transform="translate(784 105)">${nodeHousing(output,176,108,this.art)+moduleFace(output,q,esc,{readOnly:true})}</g><text class="memory-clock-label" x="530" y="310">CLK: ${s.clock} ${s.clock?'· HELD HIGH':'· LOW'}</text></svg><div class="memory-experiment-controls"><button class="brass-button" data-memory="pulse" ${s.stage%2===0?'disabled':''}>▶ PULSE CLOCK</button><p>A pulse returns CLK to 0, then raises it to 1.<br>Only the 0 → 1 edge captures DATA.</p></div>`}</section>`;
  for(const input of this.host.querySelectorAll('[data-toggle]')){input.setAttribute('aria-disabled',String(s.stage%2===1||s.complete));input.setAttribute('tabindex',s.stage%2===1||s.complete?'-1':'0');}
  this.host.onclick=e=>{const action=e.target.closest('[data-memory]')?.dataset.memory;if(action==='schematic'){this.effect('click');openDffSchematic(this.host);return;}if(action==='close'){this.close();return;}if(action==='register'){if(this.regCaptured)return;const r=registerCapture(10);this.regCaptured=[3,2,1,0].map(i=>r.outputs['Q'+i]).join('')==='1010';this.render();this.effect('switch');return;}if(action==='pulse')this.act('pulse');else if(e.target.closest('[data-toggle]'))this.act('data');};
  this.host.onkeydown=e=>{if(e.target.closest('[data-toggle]')&&[' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)this.act('data');}};
 }
 act(action){
  if(this.busy||this.s.complete||action!==(this.s.stage%2===0?'data':'pulse'))return;
  let r;if(this.practice){r=advanceMemoryLesson(this.s,action);this.s=r.state;}else{r=this.send({type:'MEMORY_DFF_CONTROL',action});if(!r.ok)return;this.s=memoryLesson(this.getWorld());this.persist();}
  this.lastAction=action;this.render();this.effect('switch');
  if(!this.reduced()){
   this.busy=true;const wire=action==='data'?this.host.querySelector('.memory-experiment-board'):null;
   if(wire)wire.classList.add('memory-data-change');
   if(action==='pulse')this.host.querySelector('.memory-experiment')?.classList.add('memory-clock-pulse');
   this.later(()=>{this.busy=false;wire?.classList.remove('memory-data-change');this.host.querySelector('.memory-experiment')?.classList.remove('memory-clock-pulse');},420);
  }
  if(r.completed){this.restored?.();this.later(()=>{this.showRegister=true;this.lastAction=null;this.render();this.later(()=>{if(!this.regCaptured){const demo=registerCapture(10);this.regCaptured=demo.outputs.Q3===1&&demo.outputs.Q1===1;this.render();}},this.reduced()?0:850);},this.reduced()?0:700);}
 }
}
