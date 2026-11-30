import {circuitHintDefinition,circuitHintView,hintMessage,inspectCircuitHint,nextCircuitHintLevel} from './circuit-hints.js';
import {conversationMarkup} from './dialogue-presentation.js';

/** The existing HINT action owns its explanation and the live, non-blocking board guidance. */
export class CircuitHintUI{
 constructor({host,id,getWorld,getEditor,send,persist,practice=false}){
  Object.assign(this,{host,id,getWorld,getEditor,send,persist,practice});this.guide=circuitHintDefinition(getWorld(),id);this.view=circuitHintView(getWorld(),id);
  this.strip=host.ownerDocument.createElement('div');this.strip.className='circuit-hint-guidance';this.strip.hidden=true;
  this.strip.innerHTML='<p role="status" aria-live="polite"></p><button type="button" data-circuit-hint="toggle">HIDE HINTS</button>';
  host.querySelector('.repair-instructions').append(this.strip);this.strip.querySelector('button').onclick=()=>this.show(this.view.level,!this.view.visible);this.render();
 }
 show(level,visible=true){
  if(!this.guide){this.strip.hidden=false;this.strip.querySelector('p').textContent=hintMessage(null,0);this.strip.querySelector('button').hidden=true;return false;}
  if(this.practice)this.view={unlocked:Math.max(this.view.unlocked,level),level,visible};
  else{const r=this.send({type:'SET_CIRCUIT_HINT',puzzleId:this.id,view:{level,visible}});if(!r.ok)return false;this.view=circuitHintView(this.getWorld(),this.id);this.persist();}
  this.render();if(level===1&&visible)this.explain();return true;
 }
 next(){
  const analysis=inspectCircuitHint(this.guide,this.getEditor()?.circuit),view={...this.view,unlocked:Math.max(this.view.unlocked,this.currentLevel||0)};
  const level=nextCircuitHintLevel(view,analysis);
  if(this.view.visible&&this.view.level===4&&level===4){this.render();return true;}
  return this.show(level);
 }
 explain(){
  if(this.dialogue)return;const doc=this.host.ownerDocument,dialogue=doc.createElement('div');dialogue.className='circuit-hint-dialogue';
  dialogue.innerHTML='<section class="paper-window centered-conversation equipment-introduction" role="dialog" aria-modal="true" aria-labelledby="circuit-hint-title"><div class="kicker">G.R.E.G. / CIRCUIT GUIDANCE · HINT 1 OF 4</div><h2 id="circuit-hint-title">Let’s work through it.</h2>'+conversationMarkup('G.R.E.G.',hintMessage(this.guide,1))+'<div class="window-actions"><button class="brass-button" data-circuit-hint="continue">CONTINUE</button></div></section>';
  const button=dialogue.querySelector('button'),close=()=>{dialogue.remove();this.dialogue=null;this.host.querySelector('[data-action="hint"]')?.focus({preventScroll:true});};
  button.onclick=close;dialogue.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){e.preventDefault();button.focus();}};
  this.host.append(dialogue);this.dialogue=dialogue;button.focus({preventScroll:true});
 }
 update(analysis,level){
  this.currentLevel=level;const active=level>0,visible=this.view.visible;
  this.host.querySelector('[data-action="hint"] span').textContent=active?'HINT '+level+'/4':'HINT';
  this.strip.hidden=!active;this.strip.parentElement.classList.toggle('has-circuit-hints',active);
  const stage={1:'SOLUTION',2:'COMPONENTS',3:'WIRING',4:analysis?.wiringReady?'READY TO TEST':'TROUBLESHOOTING'}[level];
  const message=!visible?'Guidance hidden; unlocked hints remain available.':level===1?'Continue building, then request the next hint for placement or wiring guidance.':level===2?hintMessage(this.guide,2)+' '+(analysis?.componentMessage||''):analysis?.message||hintMessage(this.guide,level);
  this.strip.dataset.hintStage=String(level);this.strip.querySelector('p').textContent='G.R.E.G. · '+stage+': '+message;this.strip.querySelector('button').textContent=visible?'HIDE HINTS':'SHOW HINTS';
 }
 render(){
  const editor=this.getEditor();
  if(editor){editor.hint={guide:this.guide,...this.view,onUpdate:(analysis,level)=>this.update(analysis,level)};editor.render();}
  else this.update(null,this.view.level);
 }
}
