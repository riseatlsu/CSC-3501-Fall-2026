import {moonScene} from './moon-scene.js';
import {memoryRestored} from './memory-lesson.js';
import {flightOperational} from './flight-program.js';
import {validateCredits} from './credits.js';

// One fixed, overscanned sky. Extra pinpoints appear only behind the mission debrief; every star shares the same world coordinates.
function launchStarfield(){
 let seed=0x4b455354;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const stars=Array.from({length:360},(_,index)=>{const x=-60+random()*600,y=-50+random()*370,r=.18+random()**2*.58,opacity=.25+random()*.5,color=random()<.18?'#e0d4bd':'#c5d8e6';return `<circle ${index>=110?'class="debrief-star" ':''}cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${(index>=110?r*.6:r).toFixed(2)}" fill="${color}" opacity="${(index>=110?opacity*.75:opacity).toFixed(2)}"/>`;}).join('');
 return `<svg class="launch-stars" viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g data-launch-stars>${stars}</g></svg>`;
}


/** Read-only summaries of committed records; no session timer or new analytics state. */
export function missionStatistics(w){
 if(!w?.foundation)return [];const f=w.foundation,stats=[],hasCircuit=graph=>graph?.wires?.length>0&&graph.nodes?.some(n=>!n.fixed&&!n.panelBus);
 if(w.machines&&w.circuits){
  const repaired=Object.keys(w.machines).filter(id=>w.machines[id]?.certified===true),systems=new Set(repaired);
  if(memoryRestored(w))systems.add('memory.dff');if(flightOperational(w))systems.add('flight_program');
  let circuits=repaired.filter(id=>hasCircuit(w.circuits[id])).length;
  // The current scrubber graph is the replacement; its original verified NOR is archived.
  for(const service of Object.values(f.services||{}))if(service.applied&&service.original?.certificate&&hasCircuit(service.original.graph))circuits++;
  const dff=f.dataInspector?.dffConstruction;if(memoryRestored(w)&&dff?.verified&&!dff.historical&&hasCircuit(dff.graph))circuits++;
  stats.push({id:'systems',label:'Systems Restored',value:systems.size},{id:'circuits',label:'Circuits Verified',value:circuits});
 }
 try{validateCredits(f.credits);stats.push({id:'credits',label:'Credits Earned',value:Object.values(f.credits.claims).filter(r=>r.kind==='earned').reduce((sum,r)=>sum+r.total,0)});}catch{/* Older, untracked balances are not fabricated. */}
 if(f.hintUsage?.version===1){const hinted=new Set(Object.entries(f.hintUsage.revealed||{}).filter(([,used])=>used===true).map(([id])=>id.split(':')[0]));stats.push({id:'hints',label:'Puzzles With Hints',value:hinted.size});}
 return stats;
}
const statMarkup=stats=>stats.length?`<section class="mission-statistics" aria-label="Mission statistics"><header><h2>MISSION STATISTICS</h2><small>RECORDED ENGINEERING ACTIVITY</small></header><dl style="--stat-count:${stats.length}">${stats.map((s,i)=>`<div class="mission-stat stat-${s.id}" style="--stat-index:${i}" data-mission-stat="${s.id}" data-value="${s.value}"><dt>${s.label}</dt><dd>${s.value.toLocaleString('en-US')}</dd></div>`).join('')}</dl></section>`:'';

/** Presentation only. Authoritative launch/completion receipts stay in the command system. */
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{const n=clamp(value);return n*n*(3-2*n);};
export class FlightLaunch{
 constructor(host,{assets,reduced,completed,mainMenu,close,effect,onView,getWorld=()=>null,finished=false}){Object.assign(this,{host,assets,reduced,completed,mainMenu,close,effect,onView,getWorld});this.elapsed=0;this.phase='';this.active=true;this.finished=finished;this.engineCue=false;}
 start(){
  this.host.innerHTML=`<section class="launch-sequence" role="dialog" aria-modal="true" aria-label="KESTREL launch sequence" tabindex="-1"><div class="launch-ignition" role="status"><div class="launch-checks" aria-hidden="true"><i></i><i></i><i></i></div><div><span>FLIGHT CONTROLS ONLINE</span><h2>ENGINES STARTING</h2><p>KESTREL / LAUNCH SEQUENCE</p></div></div><div class="launch-exterior" hidden>${launchStarfield()}<svg class="launch-moon" viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" role="img" aria-label="The lunar surface receding beneath the KESTREL"><g stroke-linejoin="round" stroke-linecap="round">${moonScene({near:false,sky:false,planet:false})}</g></svg><div class="launch-craft"><svg class="launch-exhaust" viewBox="0 0 480 270" aria-hidden="true"><defs><linearGradient id="launch-plume"><stop stop-color="#6aafdc" stop-opacity="0"/><stop offset=".65" stop-color="#8ed3e3" stop-opacity=".7"/><stop offset="1" stop-color="#fff0c9"/></linearGradient></defs><path d="M43 149Q-9 153-37 158Q0 165 43 166Z" fill="url(#launch-plume)"/><path d="M42 154-5 158 42 161Z" fill="#e4f7ed" opacity=".8"/></svg><img src="${this.assets.get('kestrelShip').src}" alt="The KESTREL lifting off and accelerating into space"></div><div class="launch-wide-caption" aria-hidden="true"><span>KESTREL</span><small>DEPARTURE / LUNAR ORBIT</small></div></div><div class="launch-credits" hidden><section class="mission-debrief" aria-labelledby="mission-complete-title"><header class="mission-heading"><small>KESTREL MISSION DEBRIEF</small><h1 id="mission-complete-title">MISSION COMPLETE</h1><p>KESTREL — SYSTEMS RESTORED</p></header><div data-mission-statistics></div><div class="launch-greg"><img src="./assets/sprites/greg-terminal.svg" alt="G.R.E.G."><div><p>You repaired the ship, built its computer, and programmed our escape. Not bad for someone who started with a single NOT gate.</p><p class="launch-final-line">Next time, let's try landing.</p></div></div><div class="mission-thanks"><strong>THANK YOU FOR PLAYING</strong><h2>G.R.E.G. — A Breath of Brass</h2><p>Design, engineering, and educational content<br>The G.R.E.G. project team</p></div><button class="brass-button" data-launch-menu>RETURN TO MAIN MENU</button></section></div></section>`;
  this.host.querySelector('[data-launch-menu]').onclick=()=>this.mainMenu();this.host.querySelector('.launch-sequence').focus();
  this.host.querySelector('.launch-sequence').classList.toggle('reduced',this.reduced());
  if(this.finished)this.showCredits();else{this.effect('energize',{volume:.8});this.effect('door',{volume:.5});this.phase='ignition';this.onView({time:0,lift:0,reduced:this.reduced()});}
 }
 dispose(){this.active=false;this.onView(null);}
 tick(dt){
  if(!this.active||this.finished)return;this.elapsed+=dt;const reduced=this.reduced(),t=this.elapsed,liftoff=reduced?1.2:2.6,space=reduced?2.8:8.2,wide=reduced?3.7:10.7,end=reduced?4.8:13.8;
  const root=this.host.querySelector('.launch-sequence');if(!root)return;
  root.classList.toggle('reduced',reduced);this.onView({time:t,lift:reduced?0:smooth((t-1.5)/6),reduced});
  root.style.setProperty('--launch-power',String(clamp(t/liftoff)));
  if(t>=.9&&!this.engineCue){this.engineCue=true;this.effect('S15',{volume:.65});this.effect('S10',{volume:.3,delayMs:500});}
  // Fixed camera orientation leaves the distant sky stationary. Camera lift moves near terrain; craft travel never moves stars.
  const travel=Math.max(0,t-liftoff);
  if(t>=liftoff&&this.phase==='ignition'){this.phase='liftoff';this.host.querySelector('.launch-exterior').hidden=false;root.classList.add('lifting');this.effect('energize',{volume:.9});}
  const reveal=t<liftoff?0:reduced?1:smooth(travel/.95),exterior=this.host.querySelector('.launch-exterior'),ignition=this.host.querySelector('.launch-ignition');
  exterior.style.opacity=String(t<liftoff?0:reveal);ignition.style.opacity=String(1-reveal);ignition.hidden=t>=liftoff&&reveal===1;
  if(t>=space&&this.phase==='liftoff'){this.phase='space';root.classList.add('accelerating');this.effect('unlock',{volume:.65});}
  if(t>=wide&&this.phase==='space'){this.phase='wide';root.classList.add('wide-shot');}
  const climb=smooth(travel/6.4),departure=smooth((t-7.5)/4),settle=smooth((t-wide)/(end-wide));
  const moon=this.host.querySelector('.launch-moon'),craft=this.host.querySelector('.launch-craft');
  moon.style.transform=reduced?'none':`translateY(${climb*87}%)`;moon.style.opacity=String(reduced?.18:1-smooth((travel-3)/3.4));
  craft.style.transform=reduced?'translate(8%, -5%) scale(.62)':`translate(${departure*22+settle*3}%,${-climb*6-departure*10}%) scale(${.94-climb*.09-departure*.43-settle*.04})`;
  root.setAttribute('data-launch-phase',this.phase);
  if(t>=end){const r=this.completed();if(r.ok){this.finished=true;this.showCredits();this.effect('S13',{volume:.7});}else{this.active=false;ignition.hidden=false;ignition.style.opacity='1';this.host.querySelector('.launch-ignition p').textContent=r.error||'Unable to save mission completion. Return to the Flight Deck and try again.';const back=document.createElement('button');back.className='brass-button';back.textContent='RETURN TO FLIGHT DECK';back.onclick=()=>this.close();ignition.append(back);}}
 }
 showCredits(){
  this.phase='complete';this.onView(null);
  this.host.querySelector('.launch-ignition').hidden=true;
  const exterior=this.host.querySelector('.launch-exterior');exterior.hidden=false;exterior.style.opacity='1';this.host.querySelector('.launch-moon').hidden=true;
  this.host.querySelector('.launch-craft').style.transform='translate(25%, -16%) scale(.38)';
  this.host.querySelector('[data-mission-statistics]').innerHTML=statMarkup(missionStatistics(this.getWorld()));
  this.host.querySelector('.launch-credits').hidden=false;
  const root=this.host.querySelector('.launch-sequence');root.classList.add('complete');root.setAttribute('data-launch-phase','complete');
  this.host.querySelector('[data-launch-menu]').focus({preventScroll:true});
 }
}
