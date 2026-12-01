// Simplified datapath diagram: main blocks, a few wires, live signal labels.
const BLOCKS=[['pc',20,150,60,60,'PC'],['im',120,130,100,100,'Instruction\nMemory'],['rf',300,100,120,160,'Registers'],['imm',300,290,120,40,'Immediate'],
 ['mRD',245,215,24,50,'',1],['mA',470,170,30,60,'',1],['alu',540,120,80,120,'ALU'],['dm',680,120,110,120,'Data\nMemory'],['mM',830,150,30,60,'',1],
 ['br',540,20,150,50,'Branch logic\n(Branch AND Zero)']];
const WIRES={pc_im:'80,180 120,180',im_rf:'220,150 300,150',im_rd:'220,240 245,240',mRD_rf:'269,240 300,240',im_imm:'170,230 170,310 300,310',
 rf_alu:'420,150 540,150',rf_mux:'420,190 470,190',imm_mux:'420,310 450,310 450,210 470,210',mux_alu:'500,200 540,200',
 alu_dm:'620,170 680,170',rf_dm:'420,250 650,250 650,210 680,210',alu_mM:'650,170 650,100 810,100 810,170 830,170',dm_mM:'790,190 830,190',
 mM_rf:'860,180 900,180 900,345 280,345 280,255 300,255',alu_br:'580,120 580,70',br_pc:'540,45 50,45 50,150'};
const SIGPOS={RegDst:[226,208],RegWrite:[300,92],ALUSrc:[452,162],ALUOp:[545,272],MemRead:[680,114],MemWrite:[680,272],MemtoReg:[815,142],Branch:[700,50]};
function buildDatapath(){
 let h='';for(const[id,p]of Object.entries(WIRES))h+=`<polyline id="w_${id}" class="wire" points="${p}"/>`;
 for(const[id,x,y,w,hh,t,m]of BLOCKS){h+=`<rect class="blk ${m?'mux':''}" x="${x}" y="${y}" width="${w}" height="${hh}" rx="${m?10:5}"/>`;
  const ls=t.split('\n');ls.forEach((l,i)=>h+=`<text class="lbl" x="${x+w/2}" y="${y+hh/2+4+(i-(ls.length-1)/2)*15}">${l}</text>`);}
 for(const[k,[x,y]]of Object.entries(SIGPOS))h+=`<text id="t_${k}" class="ctl" x="${x}" y="${y}"></text>`;
 const VP={A:[440,144],B:[424,184],imm:[310,282],res:[622,162],zero:[588,98],pcsrc:[700,68],mem:[796,232],wr:[560,338]};
 for(const[k,[x,y]]of Object.entries(VP))h+=`<text id="v_${k}" class="val" x="${x}" y="${y}"></text>`;
 h+=`<text class="note" x="490" y="372">Green wires carry data for this instruction. Red wires show where your settings broke something. Next PC is PC+4 unless the branch wire is green.</text>`;
 document.getElementById('dp').innerHTML=h;
}
function updateDatapath(L,s,bad){
 const r=sim(L,s),on={pc_im:1,im_rf:1,im_rd:1,im_imm:1,rf_alu:1,mux_alu:1,mRD_rf:s.RegWrite,mM_rf:s.RegWrite,rf_mux:!s.ALUSrc,imm_mux:s.ALUSrc,
  rf_dm:s.MemWrite,alu_dm:s.MemRead||s.MemWrite,alu_mM:!s.MemtoReg,dm_mM:s.MemtoReg&&s.MemRead,alu_br:s.Branch,br_pc:r.taken};
 for(const id in WIRES)document.getElementById('w_'+id).setAttribute('class','wire'+(on[id]?' on':'')+(bad[id]?' bad':''));
 for(const k of SIGS)document.getElementById('t_'+k).textContent=k+'='+(k==='ALUOp'?AOP[s[k]]:s[k]);
 const v=(k,t)=>document.getElementById('v_'+k).textContent=t;
 v('A',REGN[L.f.rs]+'='+r.A);v('B',REGN[L.f.rt]+'='+r.B);v('imm','imm='+(L.f.imm||0));v('res','ALU='+r.res);v('zero','Zero='+(r.zero?1:0));v('pcsrc','PCSrc='+(r.taken?1:0)+' ('+s.Branch+' AND '+(r.zero?1:0)+')');v('mem',s.MemRead?'mem='+r.md:'');v('wr',s.RegWrite?'write '+REGN[r.wr]+' ← '+r.wb:'no register written');
}
