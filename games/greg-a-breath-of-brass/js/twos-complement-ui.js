import {PUZZLE_COPY} from './dialogue-copy.js';
import {DataConsoleUI} from './data-console-ui.js';
import {conversationMarkup} from './dialogue-presentation.js';
import {CONVERTER_SAMPLES,CONVERTER_DIALOGUE,converterSigned,converterAddition,converterGuide} from './twos-complement.js';
import {paintP01Guide} from './p01-guide-ui.js';
import {workbenchAction} from './workbench-controls.js';
import {binaryInputMarkup} from './binary-hardware.js';
import {inputSwitchTarget,animateInputSwitch,stopInputSwitchAnimations} from './input-switch.js';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const binary=n=>n.toString(2).padStart(4,'0'),number=n=>String(n).replace('-','−');
const button=(action,label,disabled=false)=>`<button class="brass-button" data-converter="${action}" ${disabled?'disabled':''}>${label}</button>`;
/** Existing equipment-panel lifecycle; all persistent edits and engagement use the command facade. */
export class TwosComplementUI extends DataConsoleUI{
 mount(){if(this.graph().configuration.step==='complete'&&!this.getWorld().machines[this.id].certified)this.result=this.test();super.mount();this.host.querySelector('.converter-dialog [data-converter="continue"]')?.focus({preventScroll:true});}
 render(){
  if(!this.active)return;stopInputSwitchAnimations(this.selectorAnimations);
  const c=this.graph().configuration,n=CONVERTER_SAMPLES[c.stage],installed=this.getWorld().machines[this.id].certified,dialogue=this.adding||c.step==='explained'?null:CONVERTER_DIALOGUE[c.step],result=this.result;
  const editable=!installed&&!dialogue&&!result&&!this.adding&&['invert','add'].includes(c.step),bits=this.previewBits??c.bits,finished=['explained','verify','complete'].includes(c.step)&&!this.adding;
  const guide=!installed&&!dialogue&&!result&&!this.adding?converterGuide(c):null;
  const verifyButton=workbenchAction('engage',{scope:'converter',action:'verify',label:'VERIFY RESULT',disabled:installed||!['explained','verify','complete'].includes(c.step)||this.adding}).replace('engage-action','converter-verify');
  const pointer=guide?.bit!==undefined?`<g class="converter-guide-pointer" aria-hidden="true" transform="translate(${63+(3-guide.bit)*200} 96)"><path d="M0 0l-7 9h4v12h6V9h4Z"/></g>`:'';
  const step=['intro0','intro1','transition','invert'].includes(c.step)?'1 · FLIP EVERY WORKING BIT':['inverted','add'].includes(c.step)?'2 · ADD 1':'3 · VERIFY THE SIGNED RESULT';
  const equation=this.adding?`${binary(n^15)} + 0001 → ${binary(bits)}`:finished?`${binary(n^15)} + 0001 = ${binary(c.bits)}`:`${binary(n)} → ${binary(bits)}`;
  const modules=[3,2,1,0].map((bit,i)=>`<g class="node fixed converter-bit-module ${((bits>>bit)&1)?'high':''}" data-converter-bit="${bit}" data-value="${(bits>>bit)&1}" transform="translate(${12+i*200} 5)">${binaryInputMarkup({id:'converter-bit-'+bit,label:'b'+bit,value:(bits>>bit)&1,key:bit,readOnly:!editable},this.art)}</g>`).join('');
  const trace=this.additionTrace||(finished?converterAddition(n^15):null),active=trace?.[this.additionIndex];
  const carry=trace?`<div class="converter-addition" aria-label="Add one from right to left"><div class="converter-carry-grid">${[3,2,1,0].map(bit=>{const t=trace[bit],done=!this.adding||this.additionIndex>=bit;return `<span data-addition-column="${bit}" class="${this.adding&&this.additionIndex===bit?'adding-column':''}"><small>b${bit}</small><strong>${done?`${t.input} + ${t.carryIn} = ${t.result}`:'·'}</strong><small>${done&&t.carryOut?bit===3?'DISCARD CARRY':'CARRY 1 → b'+(bit+1):' '}</small></span>`;}).join('')}</div></div>`:'<p class="converter-inversion-note">Match each working bit to the opposite of its original value.</p>';
  const popup=result?`<section class="console-result converter-result" role="dialog" aria-modal="true" aria-label="Converter verification"><h3>${result.pass?'CONVERTER VERIFIED':'VERIFICATION FAILED'}</h3><p>${result.rows?.filter(r=>r.pass).length||0}/${CONVERTER_SAMPLES.length} CONVERSIONS PASSED</p><p>${esc(result.pass?PUZZLE_COPY.twos_complement.completion:result.error||'Complete the physical conversions.')}</p><div class="window-actions">${result.pass&&!installed?button('engage','ENGAGE SYSTEM &amp; EXIT'):''}${button('review','REVIEW CONVERTER')}</div></section>`:'';
  this.host.innerHTML=`<section class="data-console converter-console" role="dialog" aria-modal="true" aria-label="Two's Complement Converter"><header class="console-title"><button class="console-close" data-converter="close" aria-label="Close converter">×</button><h2>Two's Complement Converter</h2><span class="system-status">P18 · ${installed?'CALIBRATED':(c.stage+1)+' / '+CONVERTER_SAMPLES.length+' · '+['GUIDED EXAMPLE','INDEPENDENT CONVERSION'][c.stage]}</span></header><main class="converter-machinery" ${dialogue||result?'inert aria-hidden="true"':''}><p class="converter-task">${installed?'NEGATION CALIBRATED':`CONVERT +${n} TO ${number(-n)} USING TWO'S COMPLEMENT.`}</p><section class="converter-original" aria-label="Read-only original number"><h3>ORIGINAL NUMBER <strong>+${n}</strong><small>READ ONLY</small></h3><div class="converter-original-binary" aria-label="Original binary ${binary(n)}">${[...binary(n)].map(bit=>`<span>${bit}</span>`).join('')}</div></section><section class="converter-working"><h3>WORKING BITS <small>${editable?'MANUAL SWITCHES':'STORED RESULT / READ ONLY'}</small></h3><svg class="board converter-working-board" viewBox="0 0 800 120" role="group" aria-label="Four physical working-bit switches, b3 through b0">${modules}${pointer}</svg></section>${carry}<div class="converter-reading"><p class="converter-equation" data-converter-equation>${equation}</p><div class="converter-output"><small>SIGNED RESULT</small><strong data-converter-value>${finished?number(converterSigned(c.bits)):'—'}</strong></div></div><div class="converter-operation">${button('add','ADD 1',installed||c.step!=='add'||this.adding)}</div></main><footer class="converter-footer" ${dialogue||result?'inert aria-hidden="true"':''}><div class="converter-coaching"><p class="converter-step" role="status">${installed?'SYSTEM ENGAGED':this.adding?'ADDING 1 · RIGHT TO LEFT':c.step==='complete'?'ALL CONVERSIONS VERIFIED':step}</p><p class="converter-feedback" role="status">${esc(this.adding?(active?`b${active.bit}: ${active.input} + ${active.carryIn} = ${active.result}${active.carryOut?' · carry 1 to the next position.':'.'}`:'Start at b0. Add 1 and pass any carry to the left.'):this.message||guide?.message||(installed?'Negation calibrated. The switches show the stored four-bit result.':c.step==='complete'?'Both conversions verified. Engage the system when ready.':finished?`The four-bit result ${binary(c.bits)} represents ${number(converterSigned(c.bits))}. Press VERIFY RESULT.`:c.stage===1?PUZZLE_COPY.twos_complement.other['Next stage']:'Flip every switch to the opposite bit, then add 1. Keep only four bits.'))}</p></div>${verifyButton}</footer>${dialogue?`<div class="converter-dialog-backdrop"><section class="paper-window centered-conversation equipment-introduction converter-dialog" role="dialog" aria-modal="true" aria-labelledby="converter-speaker"><button class="close-window" data-converter="close" aria-label="Close converter">×</button><div class="kicker">KESTREL / ARITHMETIC</div><h2 id="converter-speaker">G.R.E.G.</h2>${conversationMarkup('G.R.E.G.',dialogue)}<div class="window-actions">${button('continue','CONTINUE')}</div></section></div>`:''}${popup}</section>`;
  paintP01Guide(this.host,null,guide,{targetClass:'converter-guide-target'});
  this.host.onclick=e=>{const target=inputSwitchTarget(e);if(target){e.stopPropagation();this.toggle(Number(target.dataset.toggle.split('-').at(-1)));return;}const b=e.target.closest('[data-converter]');if(b&&!b.disabled){e.stopPropagation();if(e.detail>1)return;this.action(b.dataset.converter);}};
  this.host.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.close();return;}const target=inputSwitchTarget(e,true);if(target&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();if(!e.repeat)this.toggle(Number(target.dataset.toggle.split('-').at(-1)));return;}if(e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();}if(e.key==='Tab'){const root=this.host.querySelector('.converter-dialog,.converter-result')||this.host,items=[...root.querySelectorAll('button:not(:disabled),[data-toggle][tabindex="0"]')].filter(b=>!b.closest('[inert]')),i=items.indexOf(document.activeElement);if(e.shiftKey&&i<=0||!e.shiftKey&&i===items.length-1){e.preventDefault();items[e.shiftKey?items.length-1:0]?.focus();}}};
  this.host.querySelector(dialogue?'[data-converter="continue"]':result?'.converter-result button':guide?.selector||(editable?'[data-toggle]':`[data-converter="verify"]:not(:disabled),.console-close`))?.focus({preventScroll:true});
 }
 toggle(bit){
  const c=this.graph().configuration;if(!this.active||this.adding||this.result||CONVERTER_DIALOGUE[c.step]||this.getWorld().machines[this.id].certified||!['invert','add'].includes(c.step))return;
  const guide=converterGuide(c);if(guide?.bit!==undefined&&bit!==guide.bit){this.host.querySelector(guide.selector)?.focus({preventScroll:true});return;}
  const before=(c.bits>>bit)&1,r=this.control('toggle',bit);if(!r.ok){this.message=r.error;this.effect('S08');this.render();return;}
  this.message=null;this.result=null;this.additionTrace=null;this.persist();this.effect('switch');this.render();
  const knob=this.host.querySelector(`[data-converter-bit="${bit}"] .switch-knob`);animateInputSwitch(knob,before,1-before,this.reduced?.()?0:130,this.selectorAnimations);
  this.host.querySelector(converterGuide(this.graph().configuration)?.selector||`[data-toggle="converter-bit-${bit}"].mechanical-switch`)?.focus({preventScroll:true});
 }
 action(action){
  if(!this.active)return;
  if(action==='close'){this.close();return;}if(this.adding)return;
  if(action==='review'){this.result=null;this.render();return;}
  if(action==='engage'){const r=this.engage(this.result?.validationId);if(r.ok&&r.applied){this.persist();this.applied(r);return;}this.message=r.error;this.result=null;this.render();return;}
  if(action==='verify'&&this.graph().configuration.step==='complete'){this.result=this.test();this.persist();this.render();return;}
  if(action==='verify'&&this.graph().configuration.step==='explained'){const r=this.control('continue');if(!r.ok){this.message=r.error;this.render();return;}this.persist();}
  const before=structuredClone(this.graph().configuration),r=this.control(action);if(!r.ok){this.message=r.error;this.effect('S08');this.render();return;}
  this.message=null;this.persist();this.effect(action==='verify'?'S07':'S05');
  if(action==='add'){
   this.adding=true;this.previewBits=before.bits;this.additionTrace=converterAddition(before.bits);this.additionIndex=-1;this.render();const interval=this.reduced?.()?20:220;
   this.additionTrace.forEach((t,i)=>this.later(()=>{const old=this.previewBits;this.additionIndex=i;this.previewBits=t.word;this.render();if(!this.reduced?.())animateInputSwitch(this.host.querySelector(`[data-converter-bit="${t.bit}"] .switch-knob`),(old>>t.bit)&1,t.result,130,this.selectorAnimations);this.effect('clock');},80+i*interval));
   this.later(()=>{this.adding=false;this.previewBits=null;this.render();},100+4*interval);return;
  }
  if(this.graph().configuration.stage!==before.stage){this.additionTrace=null;this.additionIndex=null;}
  if(this.graph().configuration.step==='complete'){this.result=this.test();this.persist();if(this.result.pass)this.effect('S13');}
  this.render();
 }
}
