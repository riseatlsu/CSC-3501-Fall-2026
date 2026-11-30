import {evaluate} from './simulator.js';
import {truthIndicator} from './truth-table-view.js';
import {workbenchAction} from './workbench-controls.js';
import {pinPosition} from './editor.js';
import {p01ManualRequired,p01ManualTest,p01ManualPassed} from './p01-guide.js';
/** Decorative overlays only. All input, placement and wiring stay in the existing Editor. */
export function paintP01Guide(root,editor,step,{targetClass='p01-guide-target'}={}){
 const desired=new Set();if(step?.selector)for(const el of root.querySelectorAll(step.selector))desired.add(el);
 if(step?.hotspot){const el=root.querySelector('[data-hotspot="'+step.hotspot+'"]');if(el)desired.add(el);}
 if(step?.connection)for(const [id,side,index]of step.connection){const el=root.querySelector('#circuit-board [data-pin][data-id="'+id+'"][data-side="'+side+'"][data-index="'+index+'"]');if(el)desired.add(el);}
 for(const el of root.querySelectorAll('.'+targetClass))if(!desired.has(el))el.classList.remove(targetClass);for(const el of desired)el.classList.add(targetClass);
 if(step?.id==='engage'){const copy=root.querySelector('.diagnostic-outcome');if(copy)copy.textContent=step.message;}
 const brief=root.querySelector('.repair-brief'),coach=root.querySelector('#p01-guide-actions');if(brief&&editor){const wasGuided=brief.classList.contains('p01-guided');brief.dataset.normalFeedback??=brief.querySelector('#repair-feedback').textContent;brief.dataset.normalSpec??=brief.querySelector('.repair-spec').textContent;brief.classList.toggle('p01-guided',!!step);if(step){brief.dataset.guideStep=step.id;const feedback=brief.querySelector('#repair-feedback'),objective=brief.querySelector('.repair-spec');if(feedback.textContent!==step.message)feedback.textContent=step.message;objective.textContent=step.objective;let actions=coach;if(!actions){actions=document.createElement('span');actions.id='p01-guide-actions';brief.append(actions);}const key=step.id+!!step.continue;if(actions.dataset.step!==key){actions.dataset.step=key;actions.innerHTML=(step.continue?'<button data-action="p01-workspace-ready">CONTINUE</button>':'')+(step.id==='manual-testing'?'':'<button data-action="skip-p01-guide">SKIP GUIDED TUTORIAL</button>');}}else{if(wasGuided){brief.querySelector('#repair-feedback').textContent=brief.dataset.normalFeedback;brief.querySelector('.repair-spec').textContent=brief.dataset.normalSpec;}coach?.remove();delete brief.dataset.guideStep;}}
 if(!editor)return;const svg=editor.svg;let guide=svg.querySelector('[data-p01-decoration]');if(!step?.connection&&!step?.placement){guide?.remove();return;}if(!guide){guide=document.createElementNS('http://www.w3.org/2000/svg','g');guide.setAttribute('data-p01-decoration','');guide.setAttribute('aria-hidden','true');guide.style.pointerEvents='none';svg.append(guide);}
 if(step.connection){const points=step.connection.map(([id,side,index])=>{const node=editor.circuit.nodes.find(n=>n.id===id);return node&&pinPosition(node,side,index);});if(points.every(Boolean)){const[a,b]=points,d=Math.max(45,Math.abs(a.x-b.x)*.4),path='M'+a.x+','+a.y+' C'+(a.x+d)+','+a.y+' '+(b.x-d)+','+b.y+' '+b.x+','+b.y;if(guide.dataset.path!==path){guide.dataset.path=path;guide.innerHTML='<path class="p01-wire-guide" d="'+path+'"/>';}}}
 else if(step.placement){const view=editor.view||{x:0,y:0,width:editor.width,height:editor.height},x=view.x+view.width*.36,y=view.y+view.height*.3,w=view.width*.28,h=view.height*.35,key=[x,y,w,h].join(',');if(guide.dataset.path!==key){guide.dataset.path=key;guide.innerHTML='<rect class="p01-placement-guide" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="12"/><text class="p01-placement-label" x="'+(x+w/2)+'" y="'+(y+h/2)+'" text-anchor="middle">PLACE NOT HERE</text>';}}
}

// Place the small read-only table in open board space, away from every physical module.
function positionP01Table(table,wrap,editor){
 const board=wrap.getBoundingClientRect(),rect=table.getBoundingClientRect(),width=rect.width,height=rect.height;
 const obstacles=[...editor.svg.querySelectorAll('[data-node]')].map(n=>n.getBoundingClientRect());
 const candidates=[[.5,.21],[.5,.78],[.68,.21],[.34,.21],[.68,.78],[.34,.78]].map(([cx,cy],i)=>{
  const left=Math.max(10,Math.min(board.width-width-10,board.width*cx-width/2)),top=Math.max(10,Math.min(board.height-height-10,board.height*cy-height/2));
  const overlap=obstacles.reduce((sum,r)=>sum+Math.max(0,Math.min(board.left+left+width+10,r.right)-Math.max(board.left+left-10,r.left))*Math.max(0,Math.min(board.top+top+height+10,r.bottom)-Math.max(board.top+top-10,r.top)),0);
  return {left,top,score:overlap*100+i};
 });
 const chosen=candidates.sort((a,b)=>a.score-b.score)[0];table.style.left=chosen.left+'px';table.style.top=chosen.top+'px';
}
export function paintP01ManualTest(root,editor,w){
 const nav=root.querySelector('.workbench-actions'),wrap=editor?.svg.closest('.board-wrap'),m=p01ManualTest(w),active=!!editor&&p01ManualRequired(w)&&!!m;
 nav?.classList.toggle('p01-testing',active);editor?.svg.classList.toggle('p01-manual-board',active);
 if(!active){nav?.querySelector('.p01-manual-coach')?.remove();root.querySelector('.p01-floating-truth')?.remove();return;}
 let coach=nav.querySelector('.p01-manual-coach');if(!coach){coach=document.createElement('section');coach.className='p01-manual-coach';coach.setAttribute('aria-label','Guided manual circuit testing');nav.append(coach);}
 let table=wrap.querySelector('.p01-floating-truth');if(!table){table=document.createElement('section');table.className='p01-floating-truth';table.setAttribute('aria-label','Your observed truth table');wrap.append(table);}
 const passed=p01ManualPassed(w),index=m.rows[0]?.pass?1:0,input=editor.inputs.A??0,ready=!passed&&m.selected===index&&input===index,ticket=w.foundation.tested.ventilation;
 if(!m.rows[0]?.pass)table.dataset.secondShown='false';else if(input===1||m.rows[1])table.dataset.secondShown='true';
 const key=JSON.stringify([m,input,!!ticket?.pass,table.dataset.secondShown]);
 if(coach.dataset.view!==key){
  coach.dataset.view=key;
  const message=index===0?"When INHIBIT is OFF, its value is 0. The NOT gate flips that signal, producing 1, which turns the fan ON! Watch how this first row appears in our truth table.":input===0&&!passed?"Now click the switch to turn INHIBIT ON. Watch what happens to the fan!":"Now INHIBIT is 1, so the NOT gate produces 0 and turns the fan OFF. See how the second row appeared? That's our complete truth table!";
  const row=m.rows[index],failed=row&&!row.pass;
  coach.innerHTML=`<header><img src="./assets/sprites/greg-terminal.svg" alt="G.R.E.G."><strong>${passed?'BOTH STATES VERIFIED':'TEST YOUR CIRCUIT'}</strong></header><p class="p01-manual-instruction" aria-live="polite">${message}</p>${failed?`<p class="p01-manual-error" role="alert">FAN should be ${1-index}, but your circuit produces ${row.actual??'no valid signal'}. Check the NOT gate and wires, then test again.</p>`:''}${passed?workbenchAction('engage',{action:'p01-manual-engage'}):`<p class="p01-switch-help">${ready?'Test this input to record its result.':'Click INHIBIT to select '+index+'.'}<br>Enter or Space also flips the focused switch.</p><button class="brass-button" data-action="p01-test-state" ${ready?'':'disabled'}>TEST INHIBIT = ${index}</button>`}<small>${passed?'Both rows passed. Engage the system to apply your repair.':'The circuit stays live. Checks appear only after you test.'}</small>`;
  const previous=new Map([...table.querySelectorAll('[data-p01-test-row]')].map(el=>[Number(el.dataset.p01TestRow),el.classList.contains('pass')]));
  table.innerHTML=`<strong>YOUR TRUTH TABLE</strong><table class="dialogue-truth-table evaluated-truth-table" aria-label="INHIBIT and actual FAN observations"><thead><tr><th>INHIBIT</th><th class="truth-output-column">FAN</th><th aria-label="Test result">✓</th></tr></thead><tbody>${[0,...(table.dataset.secondShown==='true'?[1]:[])].map(i=>{
   const observed=m.rows[i];let actual=null;try{actual=evaluate(editor.circuit,{A:i},{},{partial:true}).outputs.Y??null;}catch{}
   const value=observed?observed.actual:actual,status=observed?(observed.pass?'pass':'fail'):'pending',reveal=!previous.has(i)||observed?.pass&&!previous.get(i);
   return `<tr data-p01-test-row="${i}" class="${input===i?'truth-current ':''}${status}${reveal?' p01-row-reveal':''}"><td>${truthIndicator(i)}</td><td class="truth-output-column">${truthIndicator(value,{output:true})}</td><td><span class="truth-result ${status}" role="img" aria-label="${observed?(observed.pass?'Test passed':'Test failed'):'Not tested yet'}">${observed?(observed.pass?'✓':'✕'):'·'}</span></td></tr>`;
  }).join('')}</tbody></table>`;
 }
 positionP01Table(table,wrap,editor);
}
