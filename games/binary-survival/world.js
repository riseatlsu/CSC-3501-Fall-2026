/* Bitbound's handcrafted, asset-free pixel world. Coordinates use a 1100 × 660 stage. */
(function (root) {
  'use strict';
  const W = 1100, H = 660;
  const PALETTES = [
    { sky:'#071f25', ground:'#17372e', grass:'#27523a', light:'#457246', shade:'#102a27', path:'#76744d', edge:'#444e37', gold:'#e4c677', glow:'#bfe99a', water:'#125159', brick:'#53604b' },
    { sky:'#17172d', ground:'#2c2943', grass:'#41415c', light:'#77708a', shade:'#211d35', path:'#777080', edge:'#484357', gold:'#c9ace7', glow:'#bc9cf5', water:'#383e67', brick:'#62617c' },
    { sky:'#101f32', ground:'#24364a', grass:'#354d62', light:'#66869a', shade:'#162838', path:'#687d8b', edge:'#3a5167', gold:'#edb76b', glow:'#7de0e5', water:'#163f57', brick:'#516b80' }
  ];
  const DIR = { north:[550,104], south:[550,550], west:[100,330], east:[1000,330] };
  const OPP = {north:'south',south:'north',east:'west',west:'east'};
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const hash = s => { let n=2166136261; for (const ch of String(s)) n=Math.imul(n^ch.charCodeAt(0),16777619); return n>>>0; };
  const random = seed => () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  function rect(c,x,y,w,h,color) { c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
  function poly(c,points,color) { c.fillStyle=color; c.beginPath(); points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])); c.closePath(); c.fill(); }
  function line(c,points,color,width=3) { c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke(); }
  function label(c,text,x,y,color='#e9e4c8',size=12,align='center') { c.font=`${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;c.textAlign=align;c.textBaseline='middle';c.fillStyle='#091c24';c.fillText(text,x+1,y+2);c.fillStyle=color;c.fillText(text,x,y); }
  function shadow(c,x,y,w=44) { rect(c,x-w/2,y-4,w,8,'#091d2580');rect(c,x-w/2+8,y-8,w-16,16,'#091d2540'); }
  function tile(c,x,y,p,size=28) { rect(c,x,y,size,size,p.edge);rect(c,x+2,y+2,size-4,size-5,p.path);rect(c,x+3,y+3,size-8,2,'#ffffff13');rect(c,x+size-9,y+size-8,4,3,'#081c2522'); }
  function tree(c,x,y,p,scale=1,variant=0) {
    c.save();c.translate(x,y);c.scale(scale,scale);shadow(c,0,2,70);
    rect(c,-7,-45,14,49,'#30372b');rect(c,-3,-40,5,38,'#7a7351');rect(c,6,-30,13,7,'#343e2d');
    poly(c,[[-43,-43],[-43,-65],[-29,-65],[-29,-85],[-14,-85],[-14,-100],[9,-100],[9,-91],[27,-91],[27,-76],[41,-76],[41,-51],[30,-51],[30,-37],[-25,-37],[-25,-43]],p.shade);
    poly(c,[[-36,-55],[-36,-68],[-20,-68],[-20,-85],[-6,-85],[-6,-96],[8,-96],[8,-83],[25,-83],[25,-66],[33,-66],[33,-51],[12,-51],[12,-43],[-18,-43],[-18,-55]],p.grass);
    rect(c,-17,-78,23,9,p.light);rect(c,-27,-62,19,7,p.light);rect(c,6,-65,19,6,p.light);rect(c,-9,-48,17,4,p.light);
    line(c,[[-3,-4],[-3,-35],[8,-35],[8,-57],[19,-57]],p.glow,2);rect(c,17,-59,5,5,p.gold);
    if(variant%3===0){rect(c,-24,-61,5,5,p.gold);rect(c,7,-80,4,4,p.gold);}
    c.restore();
  }
  function crystal(c,x,y,p,s=1) { shadow(c,x,y,30*s);poly(c,[[x-12*s,y-8*s],[x-9*s,y-32*s],[x,y-49*s],[x+11*s,y-30*s],[x+10*s,y-7*s],[x,y]],p.glow);poly(c,[[x,y-49*s],[x+11*s,y-30*s],[x+10*s,y-7*s],[x,y]],p.water);line(c,[[x,y-43*s],[x-2*s,y-10*s]],'#defaf0',2); }
  function lantern(c,x,y,p) { rect(c,x-3,y-32,6,34,p.edge);rect(c,x-9,y-41,18,14,'#172b31');rect(c,x-5,y-38,10,8,p.gold);rect(c,x-12,y-43,24,3,p.brick); }
  function tower(c,x,y,p,s=1) {
    c.save();c.translate(x,y);c.scale(s,s);shadow(c,0,0,100);
    rect(c,-45,-136,90,136,p.shade);rect(c,-39,-132,78,125,p.brick);
    for(let row=0;row<7;row++){rect(c,-38,-123+row*17,76,2,p.edge);for(let j=0;j<3;j++)rect(c,-29+j*29+(row%2)*12,-121+row*17,2,14,p.edge);}
    rect(c,-51,-144,102,17,p.edge);for(let i=0;i<4;i++)rect(c,-49+i*28,-158,20,23,p.brick);
    rect(c,-13,-100,26,49,p.shade);rect(c,-7,-94,14,36,p.glow);rect(c,-1,-94,3,36,p.edge);rect(c,-7,-76,14,3,p.edge);
    rect(c,-16,-34,32,34,p.shade);rect(c,-10,-29,20,29,p.water);rect(c,26,-112,6,59,p.gold);rect(c,27,-106,19,32,p.water);rect(c,31,-100,10,4,p.glow);
    c.restore();
  }
  function knight(c,x,y,t=0,opts={}) {
    const walk=opts.walk&&!opts.reduced?Math.sin(t*11):0, bob=opts.reduced?0:Math.sin(t*3)*1.5;
    c.save();c.translate(x,y+bob);c.scale(.8,.8);if(opts.facing<0)c.scale(-1,1);shadow(c,0,2,48);
    c.fillStyle='#e7cb831a';c.strokeStyle='#f1d58eaa';c.lineWidth=1.5;c.beginPath();c.ellipse(0,3,29,10,0,0,Math.PI*2);c.fill();c.stroke();
    const cape=opts.rank>1?'#ce526b':'#ae354d', armor=opts.rank>1?'#eff2e4':'#d6e1e3';
    poly(c,[[-19,-59],[17,-59],[20,-33],[28,-28],[29,-4],[17,8],[-17,8],[-31,-10],[-30,-37],[-19,-41]],'#07131d');
    poly(c,[[-16,-39],[-5,-40],[8,-31],[10,-4],[-11,-6],[-19,-10]],cape);
    rect(c,-11,-14+walk*2,9,17,'#20313b');rect(c,4,-14-walk*2,9,17,'#20313b');rect(c,-13,0+walk*2,13,5,'#c2c6ac');rect(c,3,-walk*2,15,5,'#c2c6ac');
    rect(c,-14,-38,29,25,'#253f4b');rect(c,-10,-37,22,19,armor);rect(c,-10,-36,5,16,'#dfdfc5');rect(c,-11,-18,26,5,'#665940');rect(c,-1,-18,6,5,'#e7c978');
    rect(c,-16,-56,33,24,'#20313b');rect(c,-12,-57,26,21,armor);rect(c,-10,-60,21,5,'#f7f7e7');rect(c,-9,-49,26,10,'#071c29');rect(c,-3,-48,6,5,'#9bffe1');rect(c,8,-48,6,5,'#9bffe1');rect(c,-2,-59,5,12,'#f2ce7c');
    rect(c,10,-32,12,10,armor);rect(c,18,-29,6,15,'#3e4f4d');
    c.save();c.translate(23,-22);if(opts.attack&&!opts.reduced)c.rotate(-0.95+opts.attack*1.5);rect(c,-4,-31,9,36,'#173942');rect(c,-2,-33,6,32,'#ecfff3');rect(c,4,-29,2,26,opts.swordRank>0?'#83fbdc':'#91e7dc');rect(c,-8,-3,18,4,'#f0cb75');rect(c,-2,1,5,9,'#746446');if(opts.swordRank>0){rect(c,-3,-37,8,6,'#b8f3e1');rect(c,-10,-5,5,5,'#f3d88e');rect(c,7,-5,5,5,'#f3d88e');}if(opts.swordRank>1)rect(c,0,-25,2,18,'#ffffff');c.restore();
    poly(c,[[-27,-33],[-13,-35],[-7,-29],[-10,-11],[-18,-5],[-28,-14]],'#253c43');poly(c,[[-24,-30],[-14,-31],[-11,-27],[-14,-13],[-18,-10],[-24,-16]],opts.shield?'#a6e4d7':'#bdab6c');rect(c,-19,-28,3,14,'#f5df9e');rect(c,-23,-23,11,3,'#f5df9e');
    if(opts.rank>0){rect(c,-15,-39,8,7,'#e7c978');rect(c,9,-39,8,7,'#e7c978');}
    c.restore();
  }
  function enemy(c,name,x,y,t,p,opts={}) {
    const n=name.toLowerCase(), bob=opts.reduced?0:Math.sin(t*3+hash(n)%7)*3;
    c.save();c.translate(x,y+bob);if(opts.hit)c.globalAlpha*=.72;shadow(c,0,0,62);
    if(/slime/.test(n)){
      poly(c,[[-31,-8],[-29,-27],[-17,-43],[12,-47],[28,-31],[34,-9],[24,1],[-21,1]],'#76b994');poly(c,[[-23,-13],[-21,-29],[-10,-37],[5,-37],[13,-26],[18,-9]],'#a9dcac');rect(c,-14,-24,6,8,'#152d31');rect(c,10,-24,6,8,'#152d31');rect(c,-2,-10,8,3,'#31574b');rect(c,-17,-34,9,4,'#e1f0c8');
    }else if(/wisp|spirit|specter|ghost/.test(n)){
      poly(c,[[-24,-17],[-27,-40],[-15,-59],[5,-66],[23,-49],[25,-25],[12,-9],[7,-16],[-1,-7],[-10,-16],[-18,-9]],'#453b68');poly(c,[[-18,-24],[-18,-42],[-8,-55],[8,-54],[18,-40],[15,-24],[3,-16]],p.glow);rect(c,-11,-38,6,6,'#24303f');rect(c,7,-38,6,6,'#24303f');rect(c,-2,-25,6,3,'#ffffff');
    }else if(/bat|moth|wing/.test(n)){
      const f=opts.reduced?0:Math.sin(t*8)*8;poly(c,[[-9,-28],[-49,-47-f],[-63,-23],[-43,-25],[-29,-10],[-13,-17]],p.grass);poly(c,[[9,-28],[49,-47-f],[63,-23],[43,-25],[29,-10],[13,-17]],p.light);rect(c,-14,-43,28,29,p.shade);rect(c,-11,-52,7,15,p.light);rect(c,5,-52,7,15,p.light);rect(c,-9,-35,5,5,p.gold);rect(c,5,-35,5,5,p.gold);
    }else if(/beetle|bug|crawler|spider/.test(n)){
      for(let i=0;i<3;i++){line(c,[[-16,-25+i*9],[-32,-30+i*11],[-39,-19+i*11]],p.gold,4);line(c,[[16,-25+i*9],[32,-30+i*11],[39,-19+i*11]],p.gold,4);}
      poly(c,[[-24,-12],[-27,-31],[-17,-48],[14,-48],[26,-32],[23,-11],[10,-3],[-12,-3]],p.shade);rect(c,-20,-36,39,23,p.grass);rect(c,-13,-44,25,9,p.light);rect(c,-1,-42,3,34,p.gold);rect(c,-16,-18,8,5,p.glow);rect(c,8,-18,8,5,p.glow);
    }else{
      const heavy=/golem|sentinel|warden|guardian|knight/.test(n), k=heavy?1.2:1;c.scale(k,k);
      rect(c,-22,-16,13,18,p.shade);rect(c,9,-16,13,18,p.shade);rect(c,-25,-2,18,6,p.brick);rect(c,7,-2,19,6,p.brick);
      rect(c,-28,-47,55,32,p.shade);rect(c,-23,-44,45,25,p.brick);rect(c,-17,-42,10,18,p.light);rect(c,-5,-37,12,12,p.glow);rect(c,-2,-34,6,6,p.gold);
      rect(c,-19,-68,39,27,p.shade);rect(c,-15,-66,30,20,p.grass);rect(c,-12,-57,27,7,'#142735');rect(c,-9,-55,7,3,p.gold);rect(c,5,-55,7,3,p.gold);rect(c,-4,-72,8,9,p.gold);
      rect(c,-34,-43,10,27,p.brick);rect(c,27,-43,10,27,p.brick);rect(c,36,-49,5,51,'#9d9674');rect(c,30,-53,17,12,p.gold);
    }
    c.restore();
  }
  function dragon(c,x,y,t,p,phase=0,reduced=false,hit=false) {
    c.save();c.translate(x,y);if(hit)c.globalAlpha*=.72;const flap=reduced?0:Math.sin(t*2)*7;shadow(c,0,48,230);
    const plate=['#497d76','#6b5c8c','#447d97'][phase]||'#447d97', bright=['#a5d8ad','#d1b5f0','#9fe8e9'][phase]||'#9fe8e9';
    poly(c,[[-20,-55],[-65,-120-flap],[-139,-160-flap],[-119,-111],[-158,-73],[-106,-78],[-90,-39],[-53,-52]],'#102c39');
    poly(c,[[-27,-60],[-68,-113-flap],[-127,-146-flap],[-105,-111],[-140,-82],[-103,-88],[-86,-51],[-55,-61]],plate);
    line(c,[[-25,-56],[-68,-113-flap],[-128,-145-flap]],bright,4);line(c,[[-67,-112-flap],[-104,-87]],bright,3);
    poly(c,[[28,-58],[77,-123-flap],[153,-146-flap],[132,-98],[164,-62],[113,-70],[92,-28],[57,-48]],'#102c39');
    poly(c,[[37,-62],[79,-115-flap],[140,-134-flap],[120,-99],[148,-72],[110,-79],[91,-41],[59,-57]],plate);line(c,[[36,-60],[80,-116-flap],[140,-134-flap]],bright,4);
    poly(c,[[36,17],[84,23],[112,3],[137,9],[118,33],[81,46],[31,38]],plate);line(c,[[48,28],[84,34],[114,18],[130,16]],'#dca86b',5);
    poly(c,[[-49,-41],[-34,-73],[20,-79],[55,-43],[53,12],[32,44],[-27,45],[-52,16]],'#142e3b');
    poly(c,[[-41,-38],[-29,-65],[17,-70],[45,-39],[43,9],[25,35],[-23,36],[-42,11]],plate);
    for(let i=0;i<5;i++){rect(c,-15,-48+i*15,39,10,i%2?bright:'#d6ba80');rect(c,-11,-45+i*15,31,3,'#f1e2b8');}
    poly(c,[[-30,19],[-53,33],[-59,55],[-20,55],[-13,45],[-17,24]],plate);poly(c,[[24,20],[44,33],[53,54],[16,54],[9,44]],plate);
    for(let i=0;i<3;i++){rect(c,-57+i*12,50,8,9,'#ece2bd');rect(c,19+i*12,49,8,10,'#ece2bd');}
    poly(c,[[-31,-58],[-50,-81],[-84,-89],[-109,-76],[-110,-46],[-91,-32],[-56,-35],[-37,-19]],'#102b35');
    poly(c,[[-35,-61],[-54,-76],[-82,-81],[-101,-70],[-102,-50],[-87,-40],[-57,-43],[-41,-28]],plate);
    poly(c,[[-55,-78],[-48,-109],[-72,-88]],'#e3c98c');poly(c,[[-81,-81],[-85,-104],[-97,-79]],'#e3c98c');
    rect(c,-91,-68,30,11,'#132936');rect(c,-88,-65,19,6,'#f9c866');rect(c,-81,-65,5,6,'#fff3bf');rect(c,-107,-52,32,9,'#193541');rect(c,-101,-49,6,10,'#eadbb5');rect(c,-86,-49,6,9,'#eadbb5');
    line(c,[[40,-47],[65,-29],[63,7],[47,24]],'#d29d62',6);line(c,[[42,-47],[67,-29],[65,7],[49,24]],'#f2ca80',2);
    for(let i=0;i<3;i++){rect(c,25+i*7,-71+i*14,8,8,bright);rect(c,27+i*7,-69+i*14,3,3,'#ffffff');}
    if(phase===2){poly(c,[[-111,-50],[-126,-59],[-136,-51],[-153,-59],[-143,-41],[-121,-40]],'#e69251');rect(c,-132,-50,17,5,'#ffe2a0');}
    c.restore();
  }

  class World {
    constructor(canvas,callbacks={}) {
      this.canvas=canvas;this.ctx=canvas.getContext('2d');this.callbacks=callbacks;this.region=-1;this.room=null;this.run=null;
      this.x=550;this.y=420;this.vx=0;this.vy=0;this.facing=1;this.walking=false;this.entities=[];this.obstacles=[];this.exitLatch=false;this.elapsed=0;
      const doc=canvas.ownerDocument||root.document;this.background=doc.createElement('canvas');this.background.width=W;this.background.height=H;
      this.setScene(-1,null,null);
    }
    setScene(region,room,run) {
      this.region=region;this.room=room;this.run=run;this.palette=PALETTES[Math.max(0,region)]||PALETTES[0];this.entities=[];this.obstacles=[];this.exitLatch=false;
      this.vx=0;this.vy=0;this.walking=false;
      if(region<0){
        this.entities=[
          {id:'forge',type:'forge',name:'Ember Forge',detail:'Permanent equipment',x:754,y:290},
          {id:'abilities',type:'abilities',name:'Rune Workshop',detail:'Upgrade your abilities',x:925,y:396},
          {id:'training',type:'training',name:'Training Grounds',detail:'Practice without risk',x:344,y:318},
          {id:'journal',type:'journal',name:'The Archivist',detail:'Your field journal',x:720,y:475},
          {id:'portal',type:'portal',name:'The Wilds Gate',detail:'Begin an expedition',x:548,y:170},
          {id:'caretaker',type:'npc',name:'Keeper Byte',detail:'A little wisdom for the road',x:420,y:468}
        ];this.x=550;this.y=420;
      }else{
        this.x=Number.isFinite(run?.x)?clamp(run.x,110,990):550;this.y=Number.isFinite(run?.y)?clamp(run.y,115,545):440;
        if(room&&room.type!=='entrance')this.entities.push({...room,x:room.type==='treasure'?(hash(room.id+run?.id)%2?490:610):550,y:310,name:room.name||room.type});
      }
      this.paintBackground();
      const rng=random(hash(`${region}:${room?.id||'outpost'}:motes`));this.motes=Array.from({length:26},()=>({x:110+rng()*880,y:110+rng()*420,phase:rng()*6.28,size:rng()>.75?4:2}));
    }
    position(){return {x:this.x,y:this.y};}
    setPosition(x,y){if(Number.isFinite(x)&&Number.isFinite(y)){this.x=clamp(x,96,1004);this.y=clamp(y,100,554);}this.vx=0;this.vy=0;this.exitLatch=true;}
    isCleared(){return !!this.run?.cleared?.includes(this.room?.id);}
    isLocked(connection){return !!connection.requiresClear&&!this.isCleared();}
    nearby(){
      let nearest=null,distance=86;
      for(const entity of this.entities){const d=Math.hypot(entity.x-this.x,entity.y-this.y);if(d<distance){distance=d;nearest=entity;}}
      return nearest;
    }
    interact(){const e=this.nearby();if(e){this.callbacks.interact?.(e);return e;}return null;}
    blocked(x,y){return x<96||x>1004||y<102||y>554||this.obstacles.some(o=>x+11>o.x&&x-11<o.x+o.w&&y+4>o.y&&y-8<o.y+o.h);}
    update(dt,keys=new Set(),enabled=true){
      dt=clamp(dt>2?dt/1000:dt,0,.1);this.elapsed+=dt;this.walking=false;
      if(!enabled){this.vx=0;this.vy=0;return;}
      let dx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
      let dy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
      const length=Math.hypot(dx,dy),rate=length?18:26,decay=Math.exp(-rate*dt);
      if(length){dx/=length;dy/=length;if(dx)this.facing=Math.sign(dx);}
      const tx=dx*180,ty=dy*180;
      // Integrate exponential acceleration exactly; collision substeps prevent tunneling.
      const moveX=tx*dt+(this.vx-tx)*(1-decay)/rate,moveY=ty*dt+(this.vy-ty)*(1-decay)/rate;
      this.vx=tx+(this.vx-tx)*decay;this.vy=ty+(this.vy-ty)*decay;
      const steps=Math.max(1,Math.ceil(Math.max(Math.abs(moveX),Math.abs(moveY))/5));
      const beforeX=this.x,beforeY=this.y;
      for(let i=0;i<steps;i++){
        if(!this.blocked(this.x+moveX/steps,this.y))this.x+=moveX/steps;else this.vx=0;
        if(!this.blocked(this.x,this.y+moveY/steps))this.y+=moveY/steps;else this.vy=0;
      }
      this.walking=Math.hypot(this.x-beforeX,this.y-beforeY)>.01;
      const connections=this.room?.connections||[];let inExit=false;
      for(const connection of connections){const [ex,ey]=DIR[connection.direction];if(Math.hypot(this.x-ex,this.y-ey)<34){inExit=true;if(!this.exitLatch&&!this.isLocked(connection)){this.exitLatch=true;this.callbacks.exit?.(connection.id);return;}}}
      if(!inExit)this.exitLatch=false;
    }
    paintBackground(){
      const c=this.background.getContext('2d'),p=this.palette,rng=random(hash(`${this.region}:${this.room?.id||'home'}`));
      c.imageSmoothingEnabled=false;rect(c,0,0,W,H,p.sky);rect(c,64,78,972,520,p.shade);rect(c,80,92,940,486,p.ground);
      for(let i=0;i<2000;i++){const x=84+Math.floor(rng()*232)*4,y=96+Math.floor(rng()*119)*4;rect(c,x,y,rng()>.75?8:4,rng()>.7?4:2,[p.grass,p.light,p.shade][Math.floor(rng()*3)]+'65');}
      // A continuous cross-shaped route keeps every randomized connection reachable.
      for(let x=102;x<1000;x+=28)for(let y=300;y<384;y+=28)tile(c,x,y,p);
      for(let x=508;x<592;x+=28)for(let y=104;y<550;y+=28)tile(c,x,y,p);
      for(let x=430;x<654;x+=28)for(let y=244;y<440;y+=28)tile(c,x,y,p);
      // Thin embedded traces give ancient masonry its computational identity.
      line(c,[[110,354],[384,354],[384,414],[470,414],[470,494],[530,494]],p.gold+'65',2);
      line(c,[[990,326],[720,326],[720,270],[625,270],[625,184],[567,184]],p.glow+'60',2);
      for(const [x,y] of [[384,354],[470,414],[720,326],[625,270]]){rect(c,x-5,y-5,10,10,p.edge);rect(c,x-2,y-2,4,4,p.glow);}
      if(this.region<0)this.paintOutpost(c,p,rng);else this.paintRegion(c,p,rng);
      // Quiet side framing leaves the compact HUD floating over the world.
      rect(c,0,69,56,531,'#071c24');rect(c,1044,69,56,531,'#071c24');rect(c,56,84,8,501,'#102e32');rect(c,1036,84,8,501,'#102e32');
      for(let y=100;y<586;y+=48){rect(c,28,y,4,13,'#30514e');rect(c,1068,y,4,13,'#30514e');}
      for(const [x,y,sx,sy] of [[70,80,1,1],[1030,80,-1,1],[70,590,1,-1],[1030,590,-1,-1]]){line(c,[[x+sx*26,y],[x,y],[x,y+sy*26]],'#7e8864',3);rect(c,x-2,y-2,5,5,p.gold);}
      if(this.region>=0)for(const connection of this.room?.connections||[])this.paintDoor(c,connection,false);
    }
    paintRegion(c,p,rng){
      if(this.region===0){
        // A data stream is crossed by a broad timber bridge, never a hidden wall.
        for(let x=85;x<1016;x+=8){rect(c,x,184+Math.floor(Math.sin(x*.018)*5)*2,8,35,p.water);if(x%24===5)rect(c,x,197,10,2,'#5ca49a');}
        const broken=this.room?.type==='puzzle'&&!this.isCleared();
        for(let y=180;y<226;y+=8){if(broken&&y>188&&y<212)continue;rect(c,497,y,108,7,'#a79b64');rect(c,500,y,102,2,'#c6b77b');}rect(c,490,176,6,54,'#344b3d');rect(c,606,176,6,54,'#344b3d');
        if(broken)label(c,'REPAIR REQUIRED',550,202,p.gold,9);
        for(const [x,y,s] of [[150,208,1.25],[265,178,1],[398,187,.95],[724,180,1],[854,193,1.2],[969,207,1],[161,508,1.1],[283,535,1.2],[407,560,.9],[711,553,1],[854,542,1.2],[971,505,1]]){tree(c,x,y,p,s,Math.floor(rng()*3));this.obstacles.push({x:x-24*s,y:y-18,w:48*s,h:28});}
        for(let i=0;i<35;i++){const x=120+rng()*850,y=rng()>.5?450+rng()*90:240+rng()*35;if(Math.abs(x-550)<100)continue;rect(c,x,y,2,9,p.light);rect(c,x-3,y-1,8,4,i%3?'#c3c878':'#e6b57e');}
        tower(c,895,270,p,.55);
      }else if(this.region===1){
        for(const [x,y,w,h]of [[118,180,300,58],[681,178,294,63],[133,435,270,86],[716,440,252,78]]){poly(c,[[x+20,y],[x+w-30,y],[x+w,y+20],[x+w-14,y+h-9],[x+28,y+h],[x,y+h-22],[x,y+17]],p.water);for(let i=0;i<8;i++)rect(c,x+25+rng()*(w-70),y+12+rng()*(h-25),18,2,'#8e8cb658');this.obstacles.push({x:x+14,y:y+9,w:w-28,h:h-18});}
        for(const [x,y]of [[161,166],[305,170],[773,159],[941,177],[152,557],[354,565],[751,564],[929,553]]){tree(c,x,y,p,.8,1);crystal(c,x+28,y+5,p,.65);}
        for(let i=0;i<70;i++){const x=100+rng()*900,y=rng()>.5?440+rng()*120:125+rng()*120;if(Math.abs(x-550)<100)continue;rect(c,x,y,2,12,p.light);rect(c,x-3,y+3,3,6,p.grass);if(i%4===0){rect(c,x-6,y-4,15,7,p.gold);rect(c,x-2,y-6,7,3,'#e0c8e9');}}
        tower(c,864,277,p,.6);
      }else{
        for(const x of [166,325,766,925]){tower(c,x,233,p,.75);this.obstacles.push({x:x-35,y:203,w:70,h:32});}
        for(const [x,y] of [[165,484],[327,511],[770,510],[930,483]]){rect(c,x-36,y-45,72,51,p.shade);rect(c,x-32,y-48,64,40,p.brick);for(let j=0;j<4;j++){rect(c,x-28+j*16,y-43,9,26,p.water);rect(c,x-25+j*16,y-40,3,18,p.glow);}rect(c,x-38,y-7,76,10,p.edge);this.obstacles.push({x:x-36,y:y-30,w:72,h:32});}
        for(const x of [116,414,687,983]){line(c,[[x,130],[x,267],[x+20,267]],p.glow+'60',3);rect(c,x-6,128,12,12,p.gold);}
        for(const [x,y] of [[230,267],[862,266],[232,550],[865,549]]){crystal(c,x,y,p,.8);lantern(c,x+28,y,p);}
      }
      for(const [x,y]of [[463,261],[638,261],[462,442],[637,442]])lantern(c,x,y,p);
      if(this.room?.type==='boss'){rect(c,437,253,224,119,p.shade);rect(c,447,263,204,99,p.edge);for(let x=451;x<650;x+=25)rect(c,x,269,20,86,p.path);line(c,[[475,315],[507,283],[588,283],[619,315],[588,347],[507,347],[475,315]],p.gold,3);}
    }
    paintOutpost(c,p,rng){
      // Town structures sit right of the title screen, while the square stays walkable.
      for(const [x,y,s]of [[145,196,1.2],[257,178,.95],[392,159,.8],[659,146,.8],[984,189,1.2],[150,520,1.2],[275,554,1],[889,559,1],[990,516,1.1]])tree(c,x,y,p,s,1);
      tower(c,898,252,p,1.12);tower(c,651,231,p,.66);
      rect(c,684,170,135,87,'#192f32');rect(c,691,176,121,75,'#556252');
      poly(c,[[670,175],[700,139],[798,139],[829,175]],'#303c3c');poly(c,[[680,168],[706,144],[792,144],[818,168]],'#a17c50');
      for(let x=694;x<810;x+=20)rect(c,x,157,14,4,'#d1ac70');rect(c,729,196,43,61,'#172f31');rect(c,736,207,29,36,'#a04f36');rect(c,744,219,14,24,'#efb362');
      rect(c,870,313,115,58,'#192f32');rect(c,875,317,105,48,'#465a52');poly(c,[[858,317],[875,291],[978,291],[997,317]],'#374f53');for(let x=875;x<984;x+=20)rect(c,x,294,10,23,'#789588');
      rect(c,691,398,62,45,'#253d3b');rect(c,696,402,52,36,'#78684d');rect(c,701,405,8,28,'#b78e63');rect(c,713,405,8,28,'#a4bd99');rect(c,725,405,8,28,'#c6ac79');rect(c,737,405,6,28,'#859bb1');
      for(const [x,y]of [[303,257],[372,259]]){rect(c,x-4,y-31,8,55,'#7c7453');rect(c,x-21,y-19,42,8,'#a99563');rect(c,x-12,y-39,24,21,'#8b8963');rect(c,x-5,y-34,10,7,'#d8c791');}
      for(const [x,y]of [[640,366],[806,371],[436,253],[465,505],[800,512]])lantern(c,x,y,p);
      for(let i=0;i<24;i++){const x=100+rng()*900,y=450+rng()*110;if(Math.abs(x-550)<110)continue;rect(c,x,y,3,9,p.light);rect(c,x-3,y-2,9,4,p.gold);}
      this.obstacles.push({x:686,y:180,w:131,h:79},{x:860,y:169,w:78,h:85},{x:872,y:320,w:110,h:51},{x:691,y:403,w:62,h:37});
      label(c,'THE LANTERN OUTPOST',795,110,'#c9cda1',13);
    }
    paintDoor(c,connection,locked){
      const [x,y]=DIR[connection.direction],p=this.palette,horizontal=connection.direction==='east'||connection.direction==='west';
      c.save();c.translate(x,y);if(horizontal)c.rotate(Math.PI/2);
      rect(c,-46,-8,92,24,p.shade);rect(c,-42,-4,84,16,p.path);rect(c,-49,-18,13,35,p.brick);rect(c,36,-18,13,35,p.brick);rect(c,-46,-18,7,7,p.gold);rect(c,39,-18,7,7,p.gold);
      if(locked){for(let i=-28;i<=28;i+=14)rect(c,i,-5,5,14,'#c7a16d');line(c,[[-33,1],[33,1]],'#e8c48a',3);}
      c.restore();
      const sy=connection.direction==='north'?27:connection.direction==='south'?-27:0,sx=connection.direction==='west'?62:connection.direction==='east'?-62:0;
      label(c,locked?'SEALED':connection.direction==='north'?'↑':connection.direction==='south'?'↓':connection.direction==='west'?'←':'→',x+sx,y+sy,locked?'#d9b181':p.glow,locked?10:19);
    }
    draw(time=0,options={}){
      const c=this.ctx,p=this.palette,t=options.reducedMotion?0:time/1000;c.save();c.setTransform(this.canvas.width/W,0,0,this.canvas.height/H,0,0);c.imageSmoothingEnabled=false;c.drawImage(this.background,0,0);
      if(options.battle)this.drawBattle(c,t,options,time);else{
        for(const connection of this.room?.connections||[])this.paintDoor(c,connection,this.isLocked(connection));
        for(const mote of this.motes){const a=options.reducedMotion ? .35 : .3+Math.sin(t*1.4+mote.phase)*.25;c.globalAlpha=a;rect(c,mote.x+Math.sin(t*.4+mote.phase)*7,mote.y-Math.sin(t*.6+mote.phase)*9,mote.size,mote.size,p.glow);}c.globalAlpha=1;
        const sorted=[...this.entities.map(e=>({y:e.y,entity:e})),{y:this.y,player:true}].sort((a,b)=>a.y-b.y);
        for(const item of sorted){if(item.player)knight(c,this.x,this.y,t,{walk:this.walking,facing:this.facing,reduced:options.reducedMotion,rank:options.run?.armorRank||options.run?.equipmentRank||0,swordRank:options.run?.swordRank||0});else this.drawEntity(c,item.entity,t,options);}
        const close=this.nearby();if(close){const cleared=this.run?.cleared?.includes(close.id);const text=cleared?'✓ '+close.name:close.name;const width=Math.min(290,text.length*7.2+35);rect(c,close.x-width/2,close.y+27,width,28,'#091d29e8');rect(c,close.x-width/2,close.y+27,3,28,p.gold);label(c,text,close.x,close.y+41,cleared?'#9ebda6':'#e9dfbc',12);}
      }
      c.restore();
    }
    drawEntity(c,e,t,options){
      const p=this.palette,cleared=this.run?.cleared?.includes(e.id),near=this.nearby()?.id===e.id;
      if(near){line(c,[[e.x-25,e.y+9],[e.x-32,e.y+9],[e.x-32,e.y+2]],p.gold,2);line(c,[[e.x+25,e.y+9],[e.x+32,e.y+9],[e.x+32,e.y+2]],p.gold,2);}
      if(e.type==='portal'){
        shadow(c,e.x,e.y,106);rect(c,e.x-49,e.y-82,18,87,p.brick);rect(c,e.x+31,e.y-82,18,87,p.brick);rect(c,e.x-40,e.y-96,80,20,p.brick);rect(c,e.x-25,e.y-76,50,76,p.water);rect(c,e.x-19,e.y-69,38,66,p.glow+'44');
        for(let i=0;i<5;i++){const yy=e.y-12-((t*17+i*14)%62);rect(c,e.x-13+i%3*9,yy,4,4,p.glow);}rect(c,e.x-8,e.y-91,16,8,p.gold);label(c,'EXPEDITION',e.x,e.y+21,p.gold,11);
      }else if(e.type==='forge'){
        shadow(c,e.x,e.y,60);rect(c,e.x-23,e.y-26,46,10,'#8c9b92');poly(c,[[e.x-30,e.y-38],[e.x+28,e.y-38],[e.x+20,e.y-27],[e.x-18,e.y-27]],'#b5c1ae');rect(c,e.x-10,e.y-25,20,19,'#5d7169');rect(c,e.x-23,e.y-7,46,8,'#78887a');label(c,'FORGE',e.x,e.y+17,p.gold,10);
      }else if(e.type==='abilities'){
        crystal(c,e.x,e.y,p,.85);rect(c,e.x-26,e.y-2,52,8,p.brick);label(c,'RUNES',e.x,e.y+20,p.gold,10);
      }else if(e.type==='journal'||e.type==='npc'){
        shadow(c,e.x,e.y,35);poly(c,[[e.x-10,e.y-35],[e.x+10,e.y-35],[e.x+18,e.y],[e.x-18,e.y]],e.type==='journal'?'#729b91':'#a18c68');rect(c,e.x-10,e.y-54,20,21,'#c7b38d');rect(c,e.x-15,e.y-56,30,7,'#43675d');rect(c,e.x-8,e.y-65,16,12,'#43675d');rect(c,e.x-5,e.y-45,3,3,'#243738');rect(c,e.x+5,e.y-45,3,3,'#243738');if(e.type==='journal'){rect(c,e.x+4,e.y-27,17,16,'#d7c792');rect(c,e.x+11,e.y-26,2,13,'#7c7c5d');}
      }else if(e.type==='training'){
        rect(c,e.x-4,e.y-40,8,44,'#8c7951');rect(c,e.x-25,e.y-34,50,8,'#a99665');rect(c,e.x-14,e.y-57,28,26,'#b2a478');rect(c,e.x-9,e.y-52,18,16,'#635f48');rect(c,e.x-4,e.y-48,8,8,'#e1c77f');label(c,'PRACTICE',e.x,e.y+19,p.gold,10);
      }else if(e.type==='treasure'){
        shadow(c,e.x,e.y,56);rect(c,e.x-25,e.y-28,50,31,'#4a4036');rect(c,e.x-22,e.y-25,44,25,'#b38f51');rect(c,e.x-25,e.y-(cleared?48:38),50,15,'#c1a76b');rect(c,e.x-18,e.y-35,5,34,'#ead291');rect(c,e.x+13,e.y-35,5,34,'#ead291');rect(c,e.x-5,e.y-18,10,11,cleared?'#524c40':'#f5df97');
      }else if(e.type==='safe'){
        shadow(c,e.x,e.y,57);rect(c,e.x-27,e.y-7,54,13,p.brick);rect(c,e.x-18,e.y-33,36,27,p.edge);crystal(c,e.x,e.y-24,p,.65);label(c,cleared?'RESTORED':'CHECKPOINT',e.x,e.y+24,p.glow,10);
      }else if(e.type==='event'){
        enemy(c,'wisp',e.x,e.y,t,p,{reduced:options.reducedMotion});label(c,cleared?'A FRIEND FOUND':'LOST COURIER',e.x,e.y+24,p.gold,10);
      }else if(e.type==='puzzle'){
        shadow(c,e.x,e.y,62);rect(c,e.x-30,e.y-53,60,50,p.edge);rect(c,e.x-24,e.y-47,48,33,'#102c36');rect(c,e.x-34,e.y-3,68,10,p.brick);label(c,cleared?'✓':'01',e.x,e.y-30,cleared?'#b7d8a2':p.glow,20);rect(c,e.x-16,e.y-10,7,3,p.gold);rect(c,e.x+9,e.y-10,7,3,p.gold);
      }else if(e.type==='combat'||e.type==='boss'){
        if(cleared){rect(c,e.x-3,e.y-45,6,48,p.brick);poly(c,[[e.x+3,e.y-44],[e.x+29,e.y-44],[e.x+21,e.y-28],[e.x+3,e.y-28]],p.glow);label(c,'CLEARED',e.x,e.y+20,p.glow,10);}
        else if(e.type==='boss'&&this.region===2){c.save();c.translate(e.x,e.y);c.scale(.5,.5);dragon(c,0,-20,t,p,0,options.reducedMotion);c.restore();}
        else{enemy(c,e.enemies?.[0]||'Sentinel',e.x,e.y,t,p,{reduced:options.reducedMotion});label(c,e.type==='boss'?'REGION GUARDIAN':'ENCOUNTER',e.x,e.y+24,p.gold,10);}
      }
    }
    drawBattle(c,t,options,time){
      const p=this.palette,b=options.battle===true?options.run?.battle:options.battle;if(!b)return;
      // Keep the knight left of the enlarged command panel, with a high-contrast stage.
      rect(c,65,80,585,514,p.sky+'c9');poly(c,[[87,413],[155,340],[530,340],[643,408],[620,520],[115,520]],p.shade);poly(c,[[109,411],[168,357],[520,357],[620,411],[600,496],[130,496]],p.ground);
      for(let x=135;x<600;x+=39){line(c,[[x,388],[x-20,484]],p.edge,1);}for(const y of [399,428,463,489])line(c,[[130,y],[607,y]],p.edge,1);
      line(c,[[104,415],[160,350],[526,350],[632,409]],p.gold+'70',2);
      const a=options.animation,progress=a?clamp((time-a.start)/a.duration,0,1):1,active=!!a&&progress<1,type=a?.type||'',reduced=options.reducedMotion;
      const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
      const impact=a?.impactAt??.42,approach=ease(progress/impact),recovery=ease((progress-impact)/(1-impact));
      const motion=progress<impact?approach:1-recovery,hit=active&&progress>=impact;
      const playerTarget=a?.target==='player',playerStrike=active&&!playerTarget&&['attack','partial','chain','miss'].includes(type);
      const enemyStrike=active&&type==='hit'&&playerTarget,playerHit=enemyStrike&&hit;
      const enemies=b.enemies||[],isDragon=this.region===2&&(this.room?.type==='boss'||enemies.some(e=>/dragon|nullwyrm/i.test(e.name)));
      const enemyX=i=>isDragon?448:enemies.length===1?461:enemies.length===2?425+i*123:398+i*83;
      const enemyY=i=>isDragon?360:enemies.length===1?416:405+(i%2)*32;
      const targetIndex=Number.isInteger(a?.target)?a.target:enemies.findIndex(e=>e.id===a?.target);
      const playerLunge=reduced?0:playerStrike?motion*32:playerHit?-(1-recovery)*9:0;
      c.save();if(playerHit)c.globalAlpha=.75+.25*recovery;
      c.translate(164+playerLunge,426);c.scale(1.65,1.65);
      knight(c,0,0,t,{facing:1,attack:playerStrike?motion:0,rank:options.run?.armorRank||options.run?.equipmentRank||0,swordRank:options.run?.swordRank||0,reduced,shield:active&&type==='shield'&&playerTarget});c.restore();
      enemies.forEach((e,i)=>{
        // Presentation life outlives a lethal hit only until its defeat event finishes.
        if(e.presentationLife==='removed'||(!e.presentationLife&&e.hp<=0))return;
        const dying=type==='enemyDefeat'&&targetIndex===i&&e.presentationLife==='dying',appearing=active&&type==='phase';
        const dissolve=dying?ease(progress):0,opacity=dying?1-dissolve:appearing?ease(progress):1;
        const struck=playerStrike&&hit&&targetIndex===i,recoil=struck&&!reduced?(1-recovery)*13:0;
        const lunge=enemyStrike&&a.source===i&&!reduced?-motion*28:0;
        const x=enemyX(i),y=enemyY(i),scale=isDragon?1:enemies.length>2?1.18:1.45;
        c.save();c.globalAlpha=opacity;
        c.save();c.translate(x+recoil+lunge,y+(reduced?0:dissolve*18));
        c.scale(scale,scale*(reduced?1:1-dissolve*.65));
        if(isDragon)dragon(c,0,0,t,p,b.phase||0,reduced,struck);
        else enemy(c,e.name||'Sentinel',0,0,t,p,{reduced,hit:struck});
        c.restore();
        const barY=isDragon?463:485+(i%2)*23,w=isDragon?170:enemies.length>2?73:100;
        rect(c,x-w/2,barY,w,7,'#10252e');rect(c,x-w/2+1,barY+1,(w-2)*clamp(e.hp/(e.maxHp||1),0,1),5,p.gold);
        label(c,e.name,x,barY+20,'#d9dfcf',isDragon?13:10);
        if(isDragon)label(c,['UNSIGNED CORE','TWO’S COMPLEMENT CORE','FLOATING-POINT CORE'][b.phase||0]||'DRAGON CORE',435,171,p.gold,12);
        c.restore();
        if(dying&&!reduced){
          c.save();c.globalAlpha=(1-progress)*.8;
          for(let j=0;j<12;j++){const angle=j*2.4;rect(c,x+Math.cos(angle)*(15+progress*58),y-38+Math.sin(angle)*progress*48-progress*25,3,3,p.glow);}
          c.restore();
        }
      });
      label(c,'THE BINARY KNIGHT',169,483,'#d7dfc8',11);
      if(active){
        const ex=playerTarget?164:enemyX(Math.max(0,targetIndex)),ey=playerTarget?366:enemyY(Math.max(0,targetIndex))-48;
        const lift=reduced?0:ease(progress)*30;
        if(type==='charge'){
          c.save();c.globalAlpha=.35+motion*.4;c.fillStyle=isDragon?'#f7ad61':p.glow;c.beginPath();c.arc(ex-25,ey-25,reduced?15:12+motion*17,0,Math.PI*2);c.fill();c.restore();
        }else if(type==='shield'||type==='status'){
          c.save();c.strokeStyle='#a2e4d8';c.lineWidth=4;c.globalAlpha=.8*(1-ease(progress));c.beginPath();c.ellipse(ex,ey+8,48,65,0,0,Math.PI*2);c.stroke();c.restore();
        }else if(type==='heal'||type==='enemyHeal'){
          for(let i=0;i<3;i++){const x=ex-22+i*22,y=ey+28-lift-(i%2)*18;rect(c,x-2,y-7,4,14,'#b6e7a6');rect(c,x-7,y-2,14,4,'#b6e7a6');}
          if(hit)label(c,`+${a.amount}`,ex,ey-40-lift,'#b6e7a6',22);
        }else if(type==='miss'&&hit)label(c,a.defend?'GUARD FAILED':'MISS',ex,ey-45-lift,'#d7c3bb',a.defend?16:22);
        else if(type==='defeat')rect(c,80,90,560,460,`rgba(12,22,32,${ease(progress)*.5})`);
        else if((playerStrike||enemyStrike)&&hit){
          c.save();c.globalAlpha=1-recovery;
          if(isDragon&&enemyStrike&&!reduced){
            poly(c,[[345,308],[270,290-motion*15],[190,330],[234,341],[176,363],[302,344]],'#e9864e');
            poly(c,[[339,314],[265,313],[207,344],[285,333]],'#ffe2a0');
          }else if(!reduced)poly(c,[[ex-39,ey+25],[ex+33,ey-52],[ex+14,ey-13],[ex+46,ey-22],[ex-27,ey+43]],'#f4dda0');
          label(c,a.amount?String(a.amount):'BLOCKED',ex,ey-45-lift,'#f0d48c',a.amount?25:16);c.restore();
        }
        if(type==='corruption'){for(let i=0;i<9;i++)rect(c,103+i*57,244+(i%3)*36,29,5,'#bb8ed5');}
      }
      label(c,'THINK. CHOOSE. STRIKE.',341,557,'#91aaa0',11);
    }
    static makeRooms(region,rng=Math.random){
      region=clamp(Math.floor(region),0,2);
      const curricula=[
        [['digits','encodeSmall'],['encodeSmall','decodeSmall'],['encode','decode'],['missing'],['addition','unsignedRange']],
        [['signedPositive','twos'],['twos','signedDecode'],['twos','signedDecode'],['signedRange'],['signedPositive','twos','signedRange']],
        [['fraction','normalize'],['normalize','exponent'],['fractionField','sign'],['ieee'],['parity','ieee']]
      ];
      const names=[
        ['Mossbyte Crossing','The Binary Bridge','Copperleaf Hollow','The Missing Rune','Adderroot Grove'],
        ['The Inverted Fen','Mirrorwater Lock','Complement Mire','The Boundary Obelisk','Signkeeper Hollow'],
        ['Mantissa Approach','The Bias Engine','Fractionwork Hall','The Floating Gate','Parity Bastion']
      ];
      const enemies=[['Bit Slime','Byte Beetle','Carry Bug'],['Sign Wisp','Mirror Bat','Complement Golem'],['Clockwork Warden','Exponent Sentinel','Parity Guardian']];
      const prefix=`r${region}-`,rooms=[];
      const add=(id,type,name,kinds=[],foes=[])=>{const room={id:prefix+id,type,name,kinds,enemies:foes,connections:[]};rooms.push(room);return room;};
      const entrance=add('entrance','entrance',['Binary Wilds · Trailhead','Mirror Marsh · Landing','Floating Citadel · Gatehouse'][region]);
      // Lesson order never shuffles. Layout and encounter placement do, so novelty cannot skip prerequisites.
      const types=rng()<.5?['combat','puzzle','combat','puzzle','combat']:['combat','puzzle','puzzle','combat','combat'];let ci=0,pi=0;
      const chain=[entrance];
      for(let i=0;i<5;i++){
        const type=types[i],index=type==='combat'?ci++:pi++;
        const foes=type==='combat'?[enemies[region][index],...(index===2?[enemies[region][Math.floor(rng()*3)]]:[])]:[];
        chain.push(add(`${type}-${index}`,type,names[region][i],curricula[region][i].slice(),foes));
      }
      chain.push(add('safe','safe',['The Lantern Spring','The Quiet Causeway','The Cooling Chamber'][region]));
      chain.push(add('boss','boss',['The Gatekeeper','The Mirror Knight','Nullwyrm'][region],region===0?['encode','decode','addition','unsignedRange']:region===1?['twos','signedDecode','signedRange']:['encode','decode','unsignedRange','twos','signedDecode','signedRange','exponent','fractionField','ieee'],[['The Gatekeeper'],['The Mirror Knight'],['Nullwyrm']][region]));
      const connect=(a,b,branch=false)=>{const available=Object.keys(DIR).filter(d=>!a.connections.some(c=>c.direction===d)&&!b.connections.some(c=>c.direction===OPP[d]));const direction=available[Math.min(available.length-1,Math.floor(rng()*available.length))];a.connections.push({id:b.id,label:b.name,direction,requiresClear:!branch&&['combat','puzzle'].includes(a.type),optional:branch});b.connections.push({id:a.id,label:a.name,direction:OPP[direction],requiresClear:false,optional:branch});};
      for(let i=1;i<chain.length;i++)connect(chain[i-1],chain[i]);
      const treasure=add('treasure','treasure',['A Forgotten Cache','The Sunken Strongbox','The Royal Datavault'][region]);connect(entrance,treasure,true);
      const event=add('event','event',['The Lost Courier','A Lantern in the Mist','The Last Automaton'][region],['parity']);connect(chain[1+Math.floor(rng()*3)],event,true);
      const optional=add('optional','combat',['Optional · Beetle Burrow','Optional · Mirror Duel','Optional · Archive Sentinel'][region],[['decodeSmall'],['signedPositive'],['fraction']][region],[enemies[region][Math.floor(rng()*3)]]);
      optional.optional=true;
      connect(treasure,optional,true);
      return rooms;
    }
  }
  root.World=World;
  if(typeof module!=='undefined'&&module.exports)module.exports=World;
})(typeof globalThis!=='undefined'?globalThis:window);
