const $=id=>document.getElementById(id);
let li=0,sig={},fails=0,hints=0,solved=false,bad={},best=[],unlocked=1,ran=null;
const L=()=>LEVELS[li], gold=()=>Object.fromEntries(SIGS.map(k=>[k,GOLD[L().type][k]??0]));
const WHY={"RegWrite": ["This instruction must NOT change any register. Nothing should be saved.", "This instruction must save its answer into a register (the first operand)."], "ALUSrc": ["The calculator (ALU) must use two registers here, not a plain number.", "The calculator must add the plain number (the displacement) to the address in the register."], "ALUOp": ["The calculator must ADD here.", "The calculator must SUBTRACT here."], "MemRead": ["Only a load (mov reg, [address]) reads memory (RAM).", "A load must read memory (RAM)."], "MemWrite": ["Only a store (mov [address], reg) may write memory. Otherwise data gets overwritten!", "A store must write to memory (RAM)."], "MemtoReg": ["Save the calculator’s answer, not the value from memory.", "A load must save the value it read from memory."], "FlagsWrite": ["mov, store and je do not touch the flags. Leave FlagsWrite off.", "add, sub and cmp update the flags (like ZF = “the answer was zero”). Turn FlagsWrite on."], "Branch": ["This is not a jump, so Branch stays off.", "je is a jump: Branch on, so it can jump when ZF = 1."]};
const WIREMAP={RegWrite:['mM_rf'],ALUSrc:['rf_mux','imm_mux'],ALUOp:['rf_alu','mux_alu'],MemRead:['alu_dm','dm_mM'],MemWrite:['rf_dm'],MemtoReg:['alu_mM','dm_mM'],FlagsWrite:['alu_br'],Branch:['alu_br','br_pc']};
function wrongSigs(){const g=GOLD[L().type];return SIGS.filter(k=>g[k]!==null&&sig[k]!==g[k]);}
function load(i){li=i;const l=L();sig=l.preset?{...l.preset}:{...Z};if(l.lock)l.lock.forEach(k=>sig[k]=GOLD[l.type][k]??0);fails=0;hints=0;solved=false;bad={};ran=null;$('next').hidden=true;
 const f=l.f;$('instr').innerHTML=`<div class="eyebrow">Round ${i+1} / ${LEVELS.length} · ${l.title}</div><div class="asm">${l.asm}</div><div class="mono">instruction length ${f.len} byte${f.len>1?'s':''}${f.disp!=null?' · displacement '+f.disp:''}${f.rel!=null?' · jump offset '+f.rel+' bytes':''}</div><p><b>Goal:</b> ${l.goal}</p>${l.type==='je'?`<p class="mono">If taken: next PC = PC + length + offset = ${l.pc} + ${l.f.len} + ${l.f.rel} = ${l.pc+l.f.len+l.f.rel}. The jump happens only when Branch = 1 AND ZF = 1.</p>`:''}${l.bug||l.final?'':'<p class="tip">💡 '+NEED[l.type]+'</p>'}`;
 $('fb').innerHTML='<h3>Feedback</h3><p>Set the control signals, then press <b>Check Answer</b>. '+(l.bug?'This level starts <b>misconfigured</b> — diagnose it.':'')+'</p>';
 renderCtrl();renderPills();refresh();}
const OPT={"RegWrite": ["don’t save", "save answer"], "ALUSrc": ["use register", "use number"], "ALUOp": ["add", "subtract"], "MemRead": ["off", "read RAM"], "MemWrite": ["off", "write RAM"], "MemtoReg": ["ALU answer", "RAM value"], "FlagsWrite": ["keep flags", "update flags"], "Branch": ["off", "jump if ZF=1"]};
const btnTxt=k=>(k==='ALUOp'?'':sig[k]+' · ')+OPT[k][sig[k]];
const lk=k=>!!(L().lock&&L().lock.includes(k));
function renderCtrl(){$('ctrl').innerHTML='<div class="tiles">'+SIGS.map(k=>`<button class="tile ${sig[k]?'on':''} ${lk(k)?'locked':''}" ${lk(k)?'disabled':''} data-k="${k}"><small>${k}</small><b>${k==='ALUOp'?AOP[sig[k]]:sig[k]}</b><em>${lk(k)?'🔒 '+(DC(L().type,k)?'doesn’t matter':OPT[k][sig[k]]):OPT[k][sig[k]]}</em></button>`).join('')+'</div>';
 document.querySelectorAll('#ctrl button').forEach(b=>b.onclick=()=>{if(solved)return;const k=b.dataset.k;sig[k]=k==='ALUOp'?(sig[k]+1)%2:1-sig[k];bad={};ran=null;renderCtrl();refresh();});}
function renderPills(){$('pills').innerHTML=LEVELS.map((_,i)=>`<button class="pill ${i===li?'cur':''} ${best[i]?'done':''}" ${i>=unlocked?'disabled':''} data-i="${i}">${i+1}</button>`).join('');
 document.querySelectorAll('.pill').forEach(b=>b.onclick=()=>load(+b.dataset.i));$('score').textContent=best.reduce((a,b)=>a+(b||0),0);}
function stateHTML(){const l=L(),r=ran,R=r?r.R:l.regs,M=r?r.M:l.mem,g=sim(l,gold());
 let h='<h3>Processor state</h3><table><tr><th>Reg</th><th>Value</th></tr>';
 R.forEach((v,i)=>{const c=r&&v!==l.regs[i]?(v!==g.R[i]?'err':'chg'):'';h+=`<tr><td>${REGN[i]}</td><td class="${c}">${v}</td></tr>`;});{const zf=r?r.zero:(l.zf||0);h+=`<tr><td>ZF flag</td><td class="${r&&zf!==g.zero?'err':(r&&zf!==(l.zf||0)?'chg':'')}">${zf}</td></tr>`}
 h+='</table><h3 style="margin-top:10px">Data memory</h3><table><tr><th>Addr</th><th>Value</th></tr>';
 const ks=[...new Set([100,104,108,112,...Object.keys(l.mem),...Object.keys(M)].map(Number))].sort((a,b)=>a-b);
 ks.forEach(a=>{const v=M[a]??0,c=r&&v!==(l.mem[a]??0)?(v!==(g.M[a]??0)?'err':'chg'):'';h+=`<tr><td>${a}</td><td class="${c}">${v}</td></tr>`;});
 const pcv=r?r.pc:l.pc;return h+'</table>'+(l.type!=='je'?'':`<h3 style="margin-top:10px">PC</h3><div class="mono ${r&&pcv!==g.pc?'err':''}">${pcv}${r?' (next)':' (current)'}</div>`);}
function live(){const s=sig,f=L().f,r=sim(L(),s);
 $('live').innerHTML='<h3>What your settings do</h3><ul><li>ALU '+(s.ALUOp?'subtracts ':'adds ')+(r.an||'a register')+' and '+(s.ALUSrc?'the displacement/immediate ('+(f.disp||0)+')':(r.bn||'a second register'))+'</li><li>Memory: '+(s.MemWrite?'writes a value':s.MemRead?'reads a value':'not used')+'</li><li>'+(s.RegWrite?'Writes '+REGN[r.wr]+' (the first operand) with the '+(s.MemtoReg?'memory data':'ALU result'):'No register is written')+'</li><li>Flags: '+(s.FlagsWrite?'ZF is updated from the ALU result':'unchanged')+'</li><li>'+(s.Branch?'Jump: taken only if ZF = 1':'Next PC = PC + '+f.len+' (instruction length)')+'</li></ul>';}
function refresh(){live();updateDatapath(L(),sig,bad);$('state').innerHTML=stateHTML();}
function run(){if(solved)return;const l=L(),r=sim(l,sig),g=sim(l,gold()),w=wrongSigs();ran=r;bad={};const probs=[];
 r.R.forEach((v,i)=>{if(v!==g.R[i]){probs.push(`${REGN[i]} = ${v}, expected ${g.R[i]}${v!==l.regs[i]&&g.R[i]===l.regs[i]?' — <b>unintended register write</b>':''}`);bad.mM_rf=1;}});
 new Set([...Object.keys(r.M),...Object.keys(g.M)]).forEach(a=>{if((r.M[a]??0)!==(g.M[a]??0)){probs.push(`Mem[${a}] = ${r.M[a]??0}, expected ${g.M[a]??0}${a in r.M&&!(a in g.M)?' — <b>unintended memory write</b>':''}`);bad.rf_dm=1;}});
 if(r.pc!==g.pc){probs.push(`Next PC = ${r.pc}, expected ${g.pc}${r.zero?'':' (the ZF flag was 0)'}`);bad.br_pc=1;}
 if(r.zero!==g.zero){probs.push(`ZF flag = ${r.zero}, expected ${g.zero}`);bad.alu_br=1;}
 let h;
 if(!w.length){solved=true;const pts=Math.max(20,100-fails*20);best[li]=Math.max(best[li]||0,pts);unlocked=Math.max(unlocked,li+2);
  h=`<h3 class="okh">✔ Correct! +${pts} points</h3><p>${FLOW[l.type]}</p>`;
  if(li<LEVELS.length-1)$('next').hidden=false;else h+=`<p><b>🎉 Pathforge complete!</b> Final score: ${best.reduce((a,b)=>a+b,0)} / 800.</p>`;renderPills();}
 else{fails++;w.forEach(k=>WIREMAP[k].forEach(id=>bad[id]=1));h=`<h3 class="badh">✘ Not quite — ${w.length} signal${w.length>1?'s':''} wrong</h3>`;
  if(probs.length)h+='<p><b>What went wrong in the machine:</b></p><ul>'+probs.map(p=>`<li>${p}</li>`).join('')+'</ul>';
  else h+='<p>The final state happened to look right, but the control setting is still wrong for this instruction.</p>';
  h+='<p><b>Why these signals are wrong:</b></p><ul>'+w.map(k=>`<li><span class="tag">${k}=${k==='ALUOp'?AOP[sig[k]]:sig[k]}</span> ${WHY[k][GOLD[l.type][k]]}</li>`).join('')+'</ul>';}
 $('fb').innerHTML=h;refresh();}
function hint(){if(solved)return;const w=wrongSigs();if(!w.length){run();return;}hints++;$('fb').innerHTML=`<h3>💡 Hint</h3><p>Look closely at <span class="tag">${w[0]}</span>: ${WHY[w[0]][GOLD[L().type][w[0]]]}</p>`;}
$('run').onclick=run;$('hint').onclick=hint;$('reset').onclick=()=>load(li);$('next').onclick=()=>load(li+1);
$('helpBtn').onclick=()=>$('help').classList.remove('hide');$('closeHelp').onclick=()=>$('help').classList.add('hide');
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('help').classList.add('hide');if(e.key==='Enter'&&$('help').classList.contains('hide')){e.preventDefault();$('next').hidden?run():$('next').click();}});
buildDatapath();load(0);
