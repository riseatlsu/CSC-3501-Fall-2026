import {DFF_PICKUP} from './memory-pickup.js';
import {flightOperational,flightMissionComplete} from './flight-program.js';
import {memoryRestored,memoryLesson,memoryOutput} from './memory-lesson.js';
import {FINAL_ROOMS} from './final-rooms.js';
import {WALK_FLOOR} from './room-door-layout.js';

const ink='#101925',brass='#b39058',cyan='#81cfdf';
const lighting=new WeakMap();
function box(c,x,y,w,h,fill,r=3,line=1.5){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();c.lineWidth=line;c.strokeStyle=ink;c.stroke();}
function line(c,points,color,width=1){c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function plate(r,x,y,w,h,fill='#344354'){
 const c=r.ctx;box(c,x,y,w,h,fill,3,2);line(c,[[x+3,y+h-3],[x+3,y+3],[x+w-3,y+3]],'#7d8b98',.6);
 for(const [bx,by]of [[x+5,y+5],[x+w-5,y+5],[x+5,y+h-5],[x+w-5,y+h-5]]){r.lamp(bx,by,.8,false);line(c,[[bx-.5,by+.3],[bx+.5,by-.3]],'#8996a3',.35);}
}
function pipe(r,points,color,width=5){line(r.ctx,points,ink,width+3);line(r.ctx,points,color,width);line(r.ctx,points.map(([x,y])=>[x,y-1]),'#c9d4d128',.8);}
function glow(c,x,y,r,color,strength=.12){c.save();const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');c.globalAlpha=strength;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}
function shell(r,width,back){
 const c=r.ctx,g=c.createLinearGradient(0,34,0,205);g.addColorStop(0,'#151f2e');g.addColorStop(.7,back);g.addColorStop(1,'#172332');r.rect(0,0,width,270,'#0c1421');r.rect(0,34,width,171,g);
 for(let x=0;x<width;x+=96){r.rect(x,44,1,160,'#42506055');r.rect(x+2,45,1,159,'#101924');for(const y of [51,191])r.lamp(x+7,y,.7,false);}
 plate(r,0,29,width,13,'#293746');r.rect(0,42,width,2,'#a18250');
 r.rect(0,205,width,33,'#3e4450');r.rect(0,205,width,2,'#131e2b');r.rect(0,208,width,1,'#6e7680');
 for(const y of [220,234])line(c,[[0,y],[width,y]],'#242e3c',.8);
 for(let x=-80;x<width+80;x+=80)line(c,[[x+18,208],[x,237]],'#252f3c',.75);
 r.rect(0,238,width,32,'#131d2a');r.rect(0,239,width,3,'#4b5460');
 for(let x=10;x<width;x+=110){pipe(r,[[x,252],[x+72,252],[x+84,264]],'#39495a',4);r.rect(x+20,247,4,10,brass);}
}
function vent(r,x,y,w,t){plate(r,x,y,w,15,'#253344');for(let i=0;i<6;i++)r.rect(x+5+i*(w-10)/6,y+4,2.8,7,'#101a27');r.lamp(x+w-6,y+5,1,true,cyan);}
function rack(r,x,y,w,rows,t,index,online){
 const c=r.ctx;plate(r,x,y,w,205-y,'#2b394a');r.rect(x+5,y+6,w-10,205-y-12,'#101d2b');r.rect(x+7,y+9,w-14,9,'#52627b');r.text('MEM '+String(index).padStart(2,'0'),x+w/2,y+15,'#d9e2e8',3.5,'center');
 for(let row=0;row<rows;row++){
  const yy=y+23+row*14;box(c,x+8,yy,w-16,11,'#25394e',1,.65);r.rect(x+11,yy+3,12,4,'#101d2a');
  for(let bit=0;bit<6;bit++){const on=online&&((row*13+bit*7+index+Math.floor(t*.65))%5)>1,xx=x+28+bit*5.1;r.lamp(xx,yy+4.5,.95,on,on?'#70c7db':'#26384a');}
  r.text(((row*23+index*9)%256).toString(2).padStart(8,'0'),x+11,yy+9.2,'#83aabb',2.3);r.rect(x+w-10,yy+3,2,5,'#a68b60');
 }
 vent(r,x+7,188,w-14,t);pipe(r,[[x+w*.5,58],[x+w*.5,y-5]],'#4d7185',3);
}
function memoryCore(r,w,a,t){
 const c=r.ctx;shell(r,960,'#1b2b3b');
 pipe(r,[[83,47],[114,47],[114,55],[661,55],[661,67]],'#446c85',6);
 pipe(r,[[102,62],[102,75],[312,75],[312,184],[324,184]],'#527884',5);
 for(let i=0;i<3;i++)pipe(r,[[292+i*7,63],[307+i*7,63],[307+i*7,111],[418+i*7,111],[418+i*7,146]],['#4e657c','#9b7e50','#314b69'][i],3.6);
 for(const [x,i,width]of [[115,1,84],[209,2,84],[607,3,68],[682,4,68]])rack(r,x,68,width,7,t,i,memoryRestored(w));
 // Arithmetic control is the first workstation, mounted in front of the storage racks.
 const aluOnline=w.machines.float_nav?.certified===true;
 r.sign('XOR4 / SHARED ALU',121,114,173);plate(r,116,128,183,77,'#3a4f62');
 plate(r,124,137,167,42,'#122638');
 for(const [x,label,color,value]of [[139,'A',cyan,'0101'],[173,'B',cyan,'0011'],[263,'C',aluOnline?cyan:'#617a8b',aluOnline?['C3','C2','C1','C0'].map(id=>w.machines.float_nav.outputs?.[id]??0).join(''):'----']]){
  box(c,x-10,145,22,24,'#22394c',2,.7);r.text(label,x+1,154,'#d5c6a4',4.2,'center');r.text(value,x+1,165,color,2.8,'center');
 }
 box(c,199,143,39,28,'#ad905c',3,1);r.text('ALU',218,154,'#172536',4.6,'center');r.text('ADD / SUB',218,164,'#172536',2.7,'center');
 line(c,[[151,157],[163,157]],cyan,1);line(c,[[185,157],[199,157]],'#b99c61',1);line(c,[[238,157],[253,157]],aluOnline?cyan:'#526a7f',1.2);
 r.text('SUB',140,193,'#d7c398',3.6);box(c,154,184,23,12,'#152739',3,.7);r.lamp(160,190,2.8,true,cyan);
 for(let i=0;i<5;i++)r.rect(190+i*8,187,4,7,'#152538');r.lamp(281,190,2,true,aluOnline?cyan:'#d7a85c');
 pipe(r,[[299,166],[311,166],[311,198],[326,198]],'#49738a',3);
 // The retired service doorway is now a shielded storage/cooling assembly.
 rack(r,770,68,83,7,t,5,memoryRestored(w));r.sign('MEM / ECC',775,48,73);
 pipe(r,[[755,63],[762,63],[762,192],[768,192]],'#527c91',4);
 pipe(r,[[856,70],[865,70],[865,199],[850,199]],'#577383',4);
 for(const yy of [97,157]){plate(r,859,yy,12,19,'#3b4f61');r.lamp(865,yy+8,2,true,cyan);}
 for(const yy of [81,180]){line(c,[[758,yy],[766,yy]],brass,2.4);}
 // The clock is a physical timing tower, separate from the DFF bench.
 plate(r,326,95,75,110,'#344658');r.sign('CLOCK',333,83,61);plate(r,334,105,59,45,'#1a293b');
 line(c,[[340,135],[347,135],[347,118],[361,118],[361,135],[375,135],[375,118],[387,118]],cyan,1.3);
 const phase=t%1;r.lamp(341+phase*45,142,1.2,true,cyan);r.text('TIMING BUS',363,158,'#b6c8d5',3.2,'center');
 for(let i=0;i<5;i++){box(c,337+i*10,167,6,21,'#121f2e',2,.65);r.rect(339+i*10,174+(Math.sin(t*2+i)*2),2,9,'#75a6ba');}vent(r,334,191,59,t);
 pipe(r,[[400,119],[418,119],[418,156],[437,156]],'#467c9c',4);
 // Enlarged service bench: D/CLK at the left, a central storage module, Q at the right.
 r.sign('D FLIP-FLOP / TEST STATION',438,105,145);plate(r,433,127,155,78,'#46576b');plate(r,443,136,135,44,'#172b3e');
 r.text('D',450,149,cyan,5,'center');r.text('CLK',454,165,'#ddbf7d',3.4,'center');
 box(c,482,141,43,31,'#b39761',3,1.5);r.text('D',489,151,'#1a2636',5);r.text('Q',518,151,'#1a2636',5);r.text('DFF',504,166,'#152436',4.8,'center');
 line(c,[[461,148],[482,148]],'#698fa6',1.5);line(c,[[462,163],[480,163],[480,162],[482,162]],'#c2a666',1.2);line(c,[[525,148],[544,148]],cyan,1.5);
 box(c,545,140,25,32,'#0d1c2a',2,.9);r.text('Q',557,149,'#a5c4d1',3.2,'center');r.text(String(memoryOutput(memoryLesson(w))),557,164,cyan,10,'center');
 r.text(memoryRestored(w)?'MEMORY CORE / ONLINE':'EXPERIMENT / READY',510,190,'#d3c7ab',3.4,'center');
 for(let i=0;i<3;i++)r.lamp(448+i*8,196,1.2,true,i===0?cyan:'#ddb773');
 pipe(r,[[588,181],[599,181],[599,203],[675,203],[675,188]],'#4e6b83',3.6);
 if(!w.foundation.blueprints.acquired['bp.dff']){
  const p=DFF_PICKUP;c.save();c.shadowColor='#e0bd6c';c.shadowBlur=3;
  box(c,p.x,p.y,p.w,p.h,'#d6c393',2,.8);c.shadowBlur=0;r.rect(p.x+2,p.y+2,p.w-4,p.h-4,'#254258');
  r.text('DFF',p.x+p.w/2,p.y+9,'#f5dfad',5,'center');r.text('BLUEPRINT',p.x+p.w/2,p.y+16,'#b8d9e3',2.7,'center');c.restore();
 }
 // Pulses are presentation only; they never simulate or advance a puzzle clock.
 for(let i=0;i<(memoryRestored(w)?4:0);i++){const x=120+((t*37+i*150)%560);r.rect(x,53,5,2,'#91d2df');}
 for(const x of [154,250,645,735])glow(c,x,122,52,'#58a9d5',.08);
 r.sign('STORAGE / 16 BANKS',122,47,170);r.text('CLOCKED MEMORY / KESTREL',510,72,'#829caf',4,'center');
 r.shipDoor(42,{amount:1,label:'COMPUTATION'});r.shipDoor(918,{amount:a.campaignDoor,released:!!a.campaignDoorTarget,label:'FLIGHT DECK'});
}
function panorama(r,lift=0){
 const c=r.ctx,x=165,y=51,width=852,height=104;
 c.save();c.beginPath();c.roundRect(x,y,width,height,15);c.clip();const sky=c.createLinearGradient(0,y,0,y+height);sky.addColorStop(0,'#070e1c');sky.addColorStop(1,'#293447');r.rect(x,y,width,height,sky);
 let seed=5267;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<75;i++){const xx=x+random()*width,yy=y+3+random()*50,size=.25+random()*.5;c.globalAlpha=.3+random()*.5;r.rect(xx,yy,size,size,'#c5d2d9');}c.globalAlpha=1;
 c.save();c.translate(0,lift*24);
 const terrain=(points,color)=>{c.beginPath();points.forEach(([xx,yy],i)=>i?c.lineTo(xx,yy):c.moveTo(xx,yy));c.lineTo(x+width,y+height);c.lineTo(x,y+height);c.closePath();c.fillStyle=color;c.fill();};
 terrain([[165,114],[208,98],[230,103],[260,86],[309,112],[356,100],[415,118],[463,94],[506,111],[565,99],[623,117],[693,93],[747,105],[809,92],[865,112],[925,96],[1017,118]],'#424c5c');
 terrain([[165,134],[230,121],[308,133],[399,123],[480,136],[560,121],[639,132],[726,119],[822,130],[919,118],[1017,136]],'#777783');
 terrain([[165,149],[275,136],[415,148],[527,140],[654,147],[802,135],[909,144],[1017,137]],'#999092');
 for(const [cx,cy,rx]of [[328,140,36],[707,144,51],[927,132,25]]){c.beginPath();c.ellipse(cx,cy,rx,rx*.14,-.05,0,Math.PI*2);c.fillStyle='#515767';c.fill();c.strokeStyle='#b1a39d';c.lineWidth=1.1;c.stroke();}
 for(let i=0;i<16;i++){const xx=180+(i*59)%815,yy=137+(i*13)%19;line(c,[[xx,yy],[xx+3,yy-2],[xx+7,yy+1]],'#575d6c',1.1);}
 // Long contours and crater shelves give the basin depth without crowding the sky.
 for(const [xx,yy,rx]of [[218,132,21],[474,145,27],[616,134,18],[838,145,33]]){c.beginPath();c.ellipse(xx,yy,rx,rx*.1,-.08,0,Math.PI);c.strokeStyle='#c6b8aa66';c.lineWidth=.75;c.stroke();line(c,[[xx-rx,yy],[xx-rx*.6,yy+2],[xx+rx*.8,yy+1]],'#454e6044',.7);}
 line(c,[[180,149],[240,143],[311,148],[386,143],[451,150]],'#d1bba059',.6);line(c,[[755,150],[799,145],[871,151],[935,143],[1002,147]],'#dfc7aa42',.7);
 c.restore();
 // A distant neighboring planet ties the view to the ship's existing lunar setting.
 c.beginPath();c.arc(861,76,15,0,Math.PI*2);c.fillStyle='#a19ca7';c.fill();line(c,[[847,73],[874,79]],'#d6c2b0',2);c.restore();
 c.beginPath();c.roundRect(x,y,width,height,15);c.strokeStyle=ink;c.lineWidth=9;c.stroke();c.strokeStyle='#9b9c98';c.lineWidth=2.2;c.stroke();
 for(const xx of [380,800]){line(c,[[xx,53],[xx+7,153]],'#121e2e',5);line(c,[[xx+1,53],[xx+8,153]],'#747c87',1);}
 line(c,[[184,62],[244,145]],'#e9e3db16',5);line(c,[[994,61],[947,146]],'#e9e3db10',3);
 // A recessed canopy surround makes the glazing part of the ship, rather than a wall poster.
 line(c,[[154,150],[154,61],[169,45],[1011,45],[1028,61],[1028,151]],'#0a1421',6);
 line(c,[[155,148],[155,62],[170,47],[1009,47],[1025,62]],'#637284',1.2);
 line(c,[[172,157],[1010,157]],'#a48c60',1);line(c,[[175,160],[1006,160]],'#111f30',3);
 for(const xx of [177,366,789,1005]){box(c,xx,46,9,6,'#34465a',1,.7);r.lamp(xx+4,49,.6,false);}
}
function instrument(r,x,y,w,h,t,online,kind=0){
 const c=r.ctx;box(c,x,y,w,h,'#0c1c2b',2,.9);c.save();c.beginPath();c.rect(x+2,y+2,w-4,h-4);c.clip();
 const color=online?'#77c6d9':'#425b70';c.globalAlpha=online?.84+Math.sin(t*.8+kind)*.08:.6;
 for(let i=1;i<5;i++)line(c,[[x+i*w/5,y+3],[x+i*w/5,y+h-3]],'#3e647429',.5);
 for(let i=1;i<4;i++)line(c,[[x+3,y+i*h/4],[x+w-3,y+i*h/4]],'#3e647429',.5);
 if(kind%3===0){const cx=x+w*.5,cy=y+h*.48;c.beginPath();c.ellipse(cx,cy,w*.32,h*.28,-.2,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=.6;c.stroke();line(c,[[cx-3,cy],[cx+3,cy],[cx,cy-3],[cx,cy+3]],color,.6);r.lamp(cx+Math.cos(t*.22)*w*.3,cy+Math.sin(t*.22)*h*.27,.8,online,color);}
 else if(kind%3===1){const points=Array.from({length:18},(_,i)=>[x+3+i*(w-6)/17,y+h*.55+Math.sin(i*.48+t*.5)*h*.13+Math.sin(i*1.2)*h*.06]);line(c,points,color,.65);line(c,[[x+4,y+h*.25],[x+w-4,y+h*.25]],'#bb9d6670',.5);}
 else for(let i=0;i<7;i++){const height=(.25+Math.sin(i*1.7+t*.4)**2*.4)*h;r.rect(x+4+i*(w-9)/7,y+h-3-height,(w-12)/10,height,color);}
 c.restore();
}
function console(r,x,y,w,label,t,online){
 const c=r.ctx,face=c.createLinearGradient(x,y,x,205);face.addColorStop(0,'#4a5b70');face.addColorStop(.3,'#35485e');face.addColorStop(1,'#1d2d40');plate(r,x,y,w,205-y,face);
 line(c,[[x+4,y+4],[x+w-4,y+4]],'#9ba6aa',.7);r.text(label,x+9,y+6,online?'#9fbfc9':'#6c7e90',2.25);
 const count=w>120?3:2,screenW=(w-20-(count-1)*5)/count;
 for(let i=0;i<count;i++)instrument(r,x+10+i*(screenW+5),y+10,screenW,17,t,online,i);
 for(let i=0;i<Math.floor((w-20)/8);i++){const xx=x+11+i*8;box(c,xx,y+32,5,3,i%5?'#425b70':'#b89962',.5,.4);if(i%4===0)r.lamp(xx+2, y+37,.65,online,cyan);}
 line(c,[[x+8,199],[x+w-8,199]],'#0d1b2a',1);for(let i=0;i<6;i++)r.rect(x+w-27+i*2.5,200,1,2,'#78818b');
}
function flightDeck(r,w,a,t,reduced){
 const c=r.ctx;shell(r,1104,'#253345');panorama(r,a.launchView?.lift||0);
 const online=flightOperational(w),mode=online?'normal':'emergency',target=mode==='normal'?1:0,last=lighting.get(r)||{blend:0,time:a.time};const blend=reduced?target:last.blend+(target-last.blend)*(1-Math.exp(-3*Math.max(0,a.time-last.time)));lighting.set(r,{blend,time:a.time});
 // Overhead instruments occupy the window frame rather than filling the open cockpit.
 for(const [i,x]of [438,508,578].entries()){pipe(r,[[x+25,43],[x+25,53]],'#4e5e70',3);plate(r,x,53,57,23,'#2a3b50');instrument(r,x+4,57,49,14,t,online,i);r.text(['NAV','ORBIT','SYSTEMS'][i],x+28,74,'#99b2c1',2.3,'center');}
 console(r,225,166,185,'NAVIGATION / COURSE MONITOR',t,online);console(r,650,169,91,'ATTITUDE',t,online);
 // Captain's chair: separate seat, back, armrests and a grounded pedestal.
 box(c,583,190,31,8,'#1b2738',3,1.4);pipe(r,[[599,195],[599,203]],'#6c7a87',4);box(c,577,202,45,3,'#263444',1,1);
 box(c,573,151,47,40,'#182536',6,2);box(c,578,155,37,29,'#596777',5,.9);line(c,[[583,159],[610,159],[611,176]],'#97a2aa',.8);box(c,573,182,49,12,'#394c63',4,1.4);
 for(const xx of [566,620]){box(c,xx,176,7,17,'#29394e',2,1);r.rect(xx+1,177,5,3,brass);}line(c,[[585,159],[585,177],[608,177],[608,159]],'#283a50',.8);line(c,[[583,188],[612,188]],'#76828b',.65);
 // The flight terminal has substantial cabinetry and an independent interaction hotspot.
 plate(r,775,133,153,72,'#3f5066');r.sign('FLIGHT COMPUTER',787,120,129);plate(r,786,141,130,39,'#142335');r.text('KESTREL / FLIGHT SYSTEMS',851,151,'#c6d6df',3.8,'center');r.text(online?'FLIGHT COMPUTER ONLINE':'PROGRAM REQUIRED',851,164,cyan,4.3,'center');
 r.text(flightMissionComplete(w)?'FLIGHT / SYSTEMS RESTORED':a.launchView?'ENGINES / STARTING':'LUNAR SURFACE / LANDED',851,173,'#a1b7c5',2.8,'center');for(let i=0;i<12;i++)box(c,788+i*10.2,186,7,5,i%4?'#53657b':'#bb9d64',.7,.5);
 // A visibly mechanical, guarded launch button. Its flight-program interlock is authoritative.
 plate(r,955,149,88,56,'#4c4b4f');r.sign('LAUNCH',961,136,76);box(c,968,161,61,27,'#592f33',5,1.5);box(c,974,165,49,18,online?'#548563':'#a84f49',4,1);line(c,[[978,168],[1017,168]],'#e1a18b',.8);r.text('LAUNCH',999,177,'#ffddbd',6.1,'center');r.text(online?'READY / LAUNCH':'CONTROL / LOCKED',999,198,'#d3bd94',3,'center');
 line(c,[[965,158],[1032,158],[1032,191]],'#b4c9d94d',2);plate(r,1013,92,28,27,'#334255');for(let i=0;i<3;i++){r.lamp(1021+i*6,101,1,online,i===2?'#dfbe84':cyan);r.rect(1019+i*6,108,3,5,'#21364a');}
 r.shipDoor(42,{amount:1,label:'MEMORY CORE'});pipe(r,[[85,56],[115,56],[115,185],[157,185]],'#4a6277',5);
 for(const x of [115,432,750,1059]){const color=blend>.5?'#e7c78c':'#cd6a61';r.rect(x,45,18,3,color);glow(c,x+9,61,40,color,.08+.1*(1-blend));}
 c.save();c.globalAlpha=(1-blend)*.055;r.rect(0,43,1104,162,'#b6484e');c.restore();
 line(c,[[186,207],[1042,207]],blend>.5?'#688ca0':'#a66d63',1);
 if(online){r.text('COURSE LOCKED',236,198,'#a2c9c7',2.5);r.text('NAV / ONLINE',659,201,'#a2c9c7',2.2);for(let i=0;i<5;i++)r.lamp(460+i*40,69,1.4,true,'#97d9c2');}
 // Low foreground rails and console undersides leave the walking surface and both characters clear.
 for(const x of [184,1053]){pipe(r,[[x,172],[x-10,180],[x-10,201]],'#3d536a',3);line(c,[[x-10,181],[x-8,201]],'#9a8b6b',.6);}
 for(const x of [206,462,762,1000]){plate(r,x,243,59,18,'#243448');for(let i=0;i<7;i++)r.rect(x+7+i*6,249,3,6,'#101e2d');line(c,[[x+5,246],[x+54,246]],'#758394',.6);}
 if(a.launchView){const level=Math.min(1,a.launchView.time/2.6);for(const x of [225,650,775]){glow(c,x+40,165,42,cyan,.035+level*.08);line(c,[[x+10,202],[x+67,202]],'#83d6d9',.5+level*.7);}}
 r.canvas.dataset.flightOperational=String(online);r.canvas.dataset.flightLighting=mode;r.canvas.dataset.flightLightingBlend=blend.toFixed(3);
}
/** Uses exactly the same world coordinate system, floor, camera and characters as other rooms. */
export function drawFinalRoom(r,w,a,{reduced=false}={}){
 const env=FINAL_ROOMS[w.room],c=r.ctx,cam=a.cameraX||0,t=reduced?0:a.time;c.save();c.translate(-cam,0);
 if(w.room==='flightdeck'&&a.launchView&&!reduced)c.translate(Math.sin(a.time*41)*.35,Math.cos(a.time*33)*.22);
 if(w.room==='memorycore')memoryCore(r,w,a,t);else flightDeck(r,w,a,t,reduced);
 c.fillStyle='#0c162685';c.beginPath();c.ellipse(a.actor.x,WALK_FLOOR,7,1.5,0,0,Math.PI*2);c.fill();r.engineer(a);c.restore();
 Object.assign(r.canvas.dataset,{environment:w.room,worldWidth:String(env.width),cameraX:cam.toFixed(3),worldX:a.actor.x.toFixed(3),previewOnly:'false'});
}
