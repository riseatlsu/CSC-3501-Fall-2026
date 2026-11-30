import {conversationMarkup} from './dialogue-presentation.js';
import {completionEmblem} from './completion-visual.js';
import {workbenchAction,workbenchTrash} from './workbench-controls.js';
import {flightProgram,FLIGHT_DEMO,FLIGHT_INTRO_DEMO,executeInstruction,OPERATIONS,REGISTERS,instructionText,flightProgramVerified,flightOperational} from './flight-program.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const registerDisplays=(values,write)=>REGISTERS.map((r,n)=>`<div class="flight-register ${write===r?'register-write':''}" data-register="${r}"><strong>${r}</strong><span>${values[n]}</span><small>${values[n].toString(2).padStart(4,'0')}</small></div>`).join('');
export class FlightProgramUI{
 constructor(host,options){Object.assign(this,options);this.host=host;this.timers=new Set();this.selection=null;this.selectedSlot=null;this.message='';this.busy=false;}
 mount(){this.resultVisible=flightProgramVerified(this.getWorld())&&!flightOperational(this.getWorld());this.render();}
 dispose(){this.disposed=true;for(const t of this.timers)clearTimeout(t);this.timers.clear();for(const key of ['onclick','onkeydown','onchange','ondragstart','ondragover','ondragleave','ondragend','ondrop'])this.host[key]=null;}
 later(fn,ms){const t=setTimeout(()=>{this.timers.delete(t);if(!this.disposed)fn();},ms);this.timers.add(t);}
 command(fields){const r=this.send({type:'FLIGHT_PROGRAM_CONTROL',...fields});if(!r.ok)this.message=r.error;else this.persist();return r;}
 slot(line,slot,value,label){const kind=slot==='op'?'operation':'register',selected=this.selectedSlot?.line===line&&this.selectedSlot.slot===slot;return `<button draggable="${!!value&&!this.busy}" aria-pressed="${selected}" title="${value?'Drag to the trash, or select and click the trash':'Choose a matching block from the toolbox'}" class="flight-slot ${kind} ${value?'filled':''} ${selected?'selected':''}" data-flight-line="${line}" data-flight-slot="${slot}" aria-label="Line ${line+1} ${label}${value?': '+value:''}" ${this.busy?'disabled':''}>${esc(value||label)}</button>`;}
 line(i,n,s){return `<div class="flight-line ${this.executing===n?'executing':''}" data-program-line="${n}"><span class="flight-line-number">${n+1}</span><div class="flight-line-body"><div class="flight-slots">${this.slot(n,'op',i.op,'OP')}${this.slot(n,'dst',i.dst,'destination')}<span>,</span>${i.op==='MOV'?`<input data-flight-number="${n}" type="number" inputmode="numeric" min="0" max="15" step="1" value="${i.value??''}" placeholder="0–15" aria-label="Line ${n+1} number from 0 to 15" ${this.busy?'disabled':''}>`:i.op?`${this.slot(n,'left',i.left,'source 1')}<span>,</span>${this.slot(n,'right',i.right,'source 2')}`:'<small>Choose an operation, then fill its operands.</small>'}</div><code>${esc(instructionText(i))}</code></div></div>`;}
 render(){
  if(this.reviewIntroduction||flightProgram(this.getWorld()).phase==='demo'){this.renderIntroduction();return;}
  const s=flightProgram(this.getWorld()),demo=s.phase==='demo',current=FLIGHT_DEMO[s.demoIndex];
  this.resultVisible=!!this.resultVisible&&flightProgramVerified(this.getWorld());
  const popup=this.resultVisible?`<section class="console-result flight-program-result" role="dialog" aria-modal="true" aria-labelledby="flight-result-title" data-popup-kind="verification-results" data-popup-pagination="none"><h3 id="flight-result-title">FLIGHT COMPUTER ONLINE</h3>${completionEmblem()}<p class="flight-verification-score"><strong>PROGRAM VERIFIED — R2 = 5</strong></p><p>Excellent work! You've written your first program! The MOV instructions stored numbers in the registers, and the ADD instruction told the ALU to calculate their sum and save the result.</p><p>That's how programming works: instructions tell the computer's hardware what to do!</p>${this.engagementError?`<p class="flight-result-error" role="alert">${esc(this.engagementError)}</p>`:''}<div class="window-actions"><button class="brass-button verification-engage" data-flight-action="engage">ENGAGE SYSTEM &amp; EXIT</button><button class="brass-button subtle" data-flight-action="review">REVIEW PROGRAM</button></div></section>`:'';
  this.host.innerHTML=`<section class="flight-program-window ${this.reduced()?'reduced-motion':''}" role="dialog" aria-modal="true" aria-labelledby="flight-program-title"><header><div><small>KESTREL / FLIGHT COMPUTER · FOUR-BIT CPU</small><h2 id="flight-program-title">${demo?'Instructions, registers & the ALU':'Program the Flight Computer'}</h2></div><div class="flight-header-tools"><button class="brass-button subtle" data-flight-action="instructions" ${this.busy?'disabled':''}>INSTRUCTIONS</button><button class="brass-button subtle" data-flight-action="close" aria-label="Close flight computer">×</button></div></header><div class="flight-program-body"><div class="flight-registers" aria-label="Live register values">${registerDisplays(s.registers,this.write)}<div class="flight-alu ${this.alu?'alu-active':''}"><strong>ALU</strong><span>${esc(this.expression||'READY')}</span><small>4 BITS · VALUES WRAP AT 16</small></div></div><div class="flight-greg"><img src="./assets/sprites/greg-terminal.svg" alt="G.R.E.G."><p>${demo?esc(current?.text||'SUB stored 1 in R2. Instructions tell registers and the ALU what to do, one step at a time. Now build your own three-line program.'):'Store 3 in R0 and 2 in R1. Then use the ALU to ADD those numbers together and store the answer in R2.'}</p></div>${demo?`<div class="flight-demo" aria-label="Guided instruction demonstration">${FLIGHT_DEMO.map((i,n)=>`<div class="${s.demoIndex>n?'demo-done':s.demoIndex===n?'demo-current':''}"><span>${n+1}</span><code>${esc(instructionText(i))}</code><small>${s.demoIndex>n?'EXECUTED':s.demoIndex===n?'NEXT':''}</small></div>`).join('')}</div>`:`<div class="flight-builder"><aside class="flight-palette"><h3>OPERATION BLOCKS</h3>${OPERATIONS.map(value=>this.block('operation',value)).join('')}<h3>REGISTER BLOCKS</h3>${REGISTERS.map(value=>this.block('register',value)).join('')}<p>Drag a block into a matching slot, or click a block and then its slot.</p><div class="flight-palette-tools">${workbenchTrash({scope:'flight-action',action:'trash',label:'Remove selected instruction block',title:'Drag an installed block here, or select it and click',disabled:this.busy})}<p class="flight-selected" aria-live="polite">${this.selectedSlot?'Line '+(this.selectedSlot.line+1)+' block selected':this.selection?esc(this.selection.value)+' selected':'Select or drag an installed block to remove it.'}</p></div></aside><div class="flight-program-lines">${s.program.map((i,n)=>this.line(i,n,s)).join('')}</div></div>`}<div class="flight-feedback ${s.completion?'flight-success':''}" role="status" aria-live="polite">${esc(this.message||(s.completion?'FLIGHT COMPUTER ONLINE. Instructions control the registers; ADD tells the ALU to calculate with their stored values. Flight controls and LAUNCH are ready.':demo?'Execute each instruction and watch the destination register.':'MOV loads a number. ADD and SUB calculate with two source registers. STEP executes one line; TEST & ENGAGE starts again from zero.'))}</div></div><footer class="flight-controls">${demo?`<button class="brass-button" data-flight-action="${current?'demo-step':'begin'}" ${this.busy?'disabled':''}>${current?'▶ EXECUTE INSTRUCTION':'BUILD YOUR PROGRAM'}</button>`:`<button class="brass-button subtle" data-flight-action="step" ${this.busy||s.pc===3?'disabled':''}>STEP</button>${workbenchAction('engage',{scope:'flight-action',action:'run',disabled:this.busy})}<small>${s.pc} / 3 EXECUTED</small>`}<button class="brass-button subtle" data-flight-action="close">RETURN TO FLIGHT DECK</button></footer>${popup}</section>`;
  if(this.resultVisible)for(const child of this.host.querySelector('.flight-program-window').children)if(!child.classList.contains('flight-program-result'))child.inert=true;
  this.bind();if(this.resultVisible)this.host.querySelector('[data-flight-action="engage"]')?.focus({preventScroll:true});
 }

 renderIntroduction(){
  const intro=this.introduction??={page:0,registers:[0,0,0],write:null,busy:false},page=intro.page,current=FLIGHT_INTRO_DEMO[page-1],done=page===5;
  const message=page===0?"We've built circuits that calculate numbers and remember information. Now let's tell them what to do! Registers are tiny storage spaces inside the computer. R0, R1, and R2 each hold a four-bit number.":done?"Perfect! Now you're ready to write your own program. Use these instructions to bring the Flight Computer online!":current.text;
  const operands=current?`<div class="flight-intro-instruction"><code>${esc(instructionText(current))}</code><small>${current.op==='MOV'?'DESTINATION REGISTER, NUMBER':'DESTINATION REGISTER, SOURCE 1, SOURCE 2'}</small></div>`:'';
  this.host.innerHTML=`<section class="paper-window centered-conversation equipment-introduction flight-introduction ${this.reduced()?'reduced-motion':''}" role="dialog" aria-modal="true" aria-labelledby="flight-intro-title" data-intro-page="${page}"><button class="close-window" data-flight-intro="close" aria-label="${this.reviewIntroduction?'Return to program':'Close programming introduction'}">×</button><div class="kicker">KESTREL / PROGRAMMING BASICS ${this.reviewIntroduction?'· REVIEW':''}</div><h2 id="flight-intro-title">G.R.E.G.</h2>${conversationMarkup('G.R.E.G.',message)}${operands}<div class="flight-registers" aria-label="Demonstration registers — separate from your program">${registerDisplays(intro.registers,intro.write)}</div><p class="flight-intro-note" role="status">${intro.write?`${intro.write} now holds ${intro.registers[REGISTERS.indexOf(intro.write)]}.`:current?'The destination comes first. Press CONTINUE to execute this instruction.':done?'Your program uses its own registers and instruction lines.':'Each display shows a decimal value and its four stored bits.'}</p><div class="window-actions">${done?workbenchAction('engage',{scope:'flight-intro',action:'start',label:this.reviewIntroduction?'RETURN TO PROGRAM':'START PROGRAMMING',disabled:intro.busy}):`<button class="brass-button" data-flight-intro="continue" ${intro.busy?'disabled':''}>CONTINUE</button>`}</div></section>`;
  for(const key of ['onchange','ondragstart','ondragover','ondragleave','ondragend','ondrop'])this.host[key]=null;
  this.host.onclick=e=>{const action=e.target.closest('[data-flight-intro]')?.dataset.flightIntro;if(!action)return;e.stopPropagation();
   if(action==='close'){this.introduction=null;if(this.reviewIntroduction){this.reviewIntroduction=false;this.render();this.host.querySelector('[data-flight-action="instructions"]')?.focus({preventScroll:true});}else this.close();return;}
   if(intro.busy||e.detail>1)return;
   if(action==='start'){
    if(!done)return;if(!this.reviewIntroduction){const r=this.command({action:'finish-introduction'});if(!r.ok){this.renderIntroduction();return;}this.resetExecutionView();}
    this.reviewIntroduction=false;this.introduction=null;this.render();return;
   }
   if(action==='continue'){
    this.effect('click');if(page===0){intro.page=1;this.renderIntroduction();return;}
    if(!current)return;const r=executeInstruction(intro.registers,current);intro.registers=r.registers;intro.write=r.write;intro.busy=true;this.effect(current.op==='MOV'?'switch':'energize');this.renderIntroduction();
    this.later(()=>{if(this.introduction!==intro)return;intro.write=null;intro.busy=false;intro.page++;this.renderIntroduction();},this.reduced()?120:650);
   }
  };
  this.host.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.host.querySelector('[data-flight-intro="close"]')?.click();return;}if(e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();}if(e.key==='Tab'){const items=[...this.host.querySelectorAll('.flight-introduction button:not(:disabled)')],i=items.indexOf(document.activeElement);if(e.shiftKey&&i<=0||!e.shiftKey&&i===items.length-1){e.preventDefault();items[e.shiftKey?items.length-1:0]?.focus();}}};
  if(!intro.busy)this.host.querySelector('.window-actions button')?.focus({preventScroll:true});
 }
 block(kind,value){return `<button class="flight-block ${kind} ${this.selection?.value===value?'selected':''}" draggable="${!this.busy}" data-flight-kind="${kind}" data-flight-block="${value}" aria-pressed="${this.selection?.value===value}" ${this.busy?'disabled':''}>${value}</button>`;}
 bind(){
  this.host.onclick=e=>{const action=e.target.closest('[data-flight-action]')?.dataset.flightAction;if(action==='close'){this.close();return;}if(this.busy)return;
   if(action==='instructions'){this.reviewIntroduction=true;this.introduction=null;this.render();return;}
   if(this.resultVisible){if(e.detail>1)return;if(action==='review'){this.resultVisible=false;this.render();this.host.querySelector('[data-flight-action="run"]')?.focus({preventScroll:true});}else if(action==='engage'){const r=this.command({action:'engage'});if(r.ok){if(r.completed){this.effect('repair');this.completed?.();}this.close();}else{this.engagementError=r.error;this.render();}}return;}
   const block=e.target.closest('[data-flight-block]'),slot=e.target.closest('[data-flight-slot]');
   if(action==='trash'){this.removeInstalled(this.selectedSlot);return;}
   if(block){this.selectedSlot=null;this.selection={kind:block.dataset.flightKind,value:block.dataset.flightBlock};this.render();return;}
   if(slot){if(this.selection)this.place(slot,this.selection);else if(slot.classList.contains('filled')){this.selectedSlot={line:Number(slot.dataset.flightLine),slot:slot.dataset.flightSlot};this.render();this.host.querySelector(`[data-flight-line="${this.selectedSlot.line}"][data-flight-slot="${this.selectedSlot.slot}"]`)?.focus({preventScroll:true});}else this.place(slot,null);return;}
   if(action==='run'){const r=this.command({action:'run-start'});if(!r.ok){this.render();return;}this.message='Running from R0 = R1 = R2 = 0.';this.running=true;this.executeNext();}
   else if(action==='step'||action==='demo-step')this.executeNext(action);
   else if(action==='begin'){this.command({action:'begin'});this.expression='READY';this.write=null;this.alu=false;this.render();}
  };
  this.host.onkeydown=e=>{if(!this.resultVisible)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.resultVisible=false;this.render();this.host.querySelector('[data-flight-action="run"]')?.focus();}else if(e.key==='Tab'){const items=[...this.host.querySelectorAll('.flight-program-result button:not(:disabled)')],i=items.indexOf(document.activeElement);if(e.shiftKey&&i<=0||!e.shiftKey&&i===items.length-1){e.preventDefault();items[e.shiftKey?items.length-1:0]?.focus();}}else if(e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();}};
  this.host.onchange=e=>{if(e.target.matches('[data-flight-number]')&&!this.busy&&!this.resultVisible){const raw=e.target.value;this.message='';this.command({action:'edit',line:Number(e.target.dataset.flightNumber),slot:'value',value:raw===''?null:Number(raw)});this.selectedSlot=null;this.resetExecutionView();this.render();}};
  this.host.ondragstart=e=>{
   const b=e.target.closest('[data-flight-block],.flight-slot.filled');if(!b||this.busy||this.resultVisible){e.preventDefault();return;}
   const installed=b.matches('.flight-slot'),origin=installed?{line:Number(b.dataset.flightLine),slot:b.dataset.flightSlot}:null;
   const payload={kind:installed?(origin.slot==='op'?'operation':'register'):b.dataset.flightKind,value:installed?flightProgram(this.getWorld()).program[origin.line][origin.slot]:b.dataset.flightBlock,origin};
   this.draggedSlot=origin;if(installed){this.selection=null;this.selectedSlot=origin;b.classList.add('selected');}
   e.dataTransfer.setData('application/x-greg-instruction',JSON.stringify(payload));e.dataTransfer.effectAllowed='copyMove';
  };
  this.host.ondragover=e=>{const trash=e.target.closest('[data-flight-action="trash"]');if(this.busy)return;if(trash&&this.draggedSlot){e.preventDefault();e.dataTransfer.dropEffect='move';trash.classList.add('drag-over');}else if(e.target.closest('[data-flight-slot]')){e.preventDefault();e.dataTransfer.dropEffect='copy';}};
  this.host.ondragleave=e=>{const trash=e.target.closest('[data-flight-action="trash"]');if(trash&&!trash.contains(e.relatedTarget))trash.classList.remove('drag-over');};
  this.host.ondragend=()=>{this.draggedSlot=null;this.host.querySelector('.board-trash')?.classList.remove('drag-over');};
  this.host.ondrop=e=>{
   const trash=e.target.closest('[data-flight-action="trash"]'),slot=e.target.closest('[data-flight-slot]');if(this.busy||this.resultVisible||!trash&&!slot)return;e.preventDefault();
   try{const payload=JSON.parse(e.dataTransfer.getData('application/x-greg-instruction'));if(trash){if(payload.origin&&this.draggedSlot)this.removeInstalled(payload.origin,payload.value);}else this.place(slot,payload);}catch{this.message='Use an operation or register block from this toolbox.';this.render();}
   this.draggedSlot=null;this.host.querySelector('.board-trash')?.classList.remove('drag-over');
  };
  this.host.querySelector('.board-trash')?.classList.toggle('has-selection',!!this.selectedSlot);
 }
 place(slot,block){if(!block){this.message='Select a block in the toolbox first, then click its slot.';this.render();return;}const kind=slot.dataset.flightSlot==='op'?'operation':'register';if(block.kind!==kind){this.message=kind==='operation'?'This slot needs MOV, ADD or SUB.':'This slot needs R0, R1 or R2.';this.render();return;}this.message='';const r=this.command({action:'edit',line:Number(slot.dataset.flightLine),slot:slot.dataset.flightSlot,value:block.value});if(r.ok){this.selection=null;this.selectedSlot=null;this.resetExecutionView();}this.render();}
 resetExecutionView(){this.resultVisible=false;this.engagementError=null;this.executing=null;this.write=null;this.alu=false;this.expression='READY';}
 removeInstalled(target,expectedValue){
  if(this.busy)return;
  const value=target&&flightProgram(this.getWorld()).program[target.line]?.[target.slot];
  if(!target||!['op','dst','left','right'].includes(target.slot)||!value){this.message='Select an installed block, then click the trash can.';this.render();return;}
  if(expectedValue!==undefined&&value!==expectedValue)return;
  const r=this.command({action:'edit',line:target.line,slot:target.slot,value:null});
  if(r.ok){this.message='Block removed. Choose a replacement from the toolbox.';this.selection=null;this.selectedSlot=null;this.resetExecutionView();this.effect('switch');}
  this.render();
 }
 executeNext(action='step'){
  const before=flightProgram(this.getWorld()),r=this.command({action});if(!r.ok){this.running=false;this.busy=false;this.render();return;}
  this.executing=before.pc;this.write=r.execution?.write;this.alu=r.execution?.op!=='MOV';this.expression=r.execution?.expression;this.effect(this.alu?'energize':'switch');
  const s=flightProgram(this.getWorld());
  if(r.pass===false)this.message=`Program finished: R0=${s.registers[0]}, R1=${s.registers[1]}, R2=${s.registers[2]}. Check the MOV values, then use ADD with R0 and R1 to calculate R2.`;
  else if(r.pass){this.message='PROGRAM VERIFIED — R2 = 5. Engage the system to bring the flight computer online.';}
  else this.message=r.execution?`${instructionText(action==='demo-step'?FLIGHT_DEMO[before.demoIndex]:before.program[before.pc])} · ${this.expression}`:'';
  this.busy=true;this.render();this.later(()=>{this.busy=false;this.write=null;this.alu=false;if(this.running&&s.pc<3)this.executeNext();else{this.running=false;if(r.pass){this.resultVisible=true;this.effect('S07',{diagnostic:'success'});}this.render();}},this.reduced()?160:620);
 }
}
