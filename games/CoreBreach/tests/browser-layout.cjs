// Real Edge/Chromium layout check, no npm dependencies. Run: node tests/browser-layout.cjs
const fs=require('node:fs'); const path=require('node:path'); const http=require('node:http');
const {spawn}=require('node:child_process'); const os=require('node:os'); const assert=require('node:assert/strict');
(async()=>{
 const root=path.resolve(__dirname,'..');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'kernel-layout-'));
 const assetPaths=new Set(fs.readdirSync(path.join(root,'assets'),{recursive:true}).map(p=>'assets/'+p.replaceAll('\\','/')));
 let stationaryTestBuild=true; // Explicit opt-in only in the isolated test-served source.
 const missingAssets=[];
 const server=http.createServer((req,res)=>{
  if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return;}
  const asset=decodeURIComponent(req.url.split('?')[0]).slice(1);
  if(assetPaths.has(asset)&&fs.statSync(path.join(root,asset)).isFile()){res.setHeader('Content-Type',asset.endsWith('.png')?'image/png':asset.endsWith('.ogg')?'audio/ogg':'audio/wav');res.end(fs.readFileSync(path.join(root,asset)));return;}
  const file=({'/':'index.html','/game.js':'game.js','/style.css':'style.css'})[req.url];
  if(!file){missingAssets.push(req.url);res.writeHead(404);res.end();return;}
  let data=fs.readFileSync(path.join(root,file),'utf8');
  if(file==='game.js'&&stationaryTestBuild)data=data.replace('const ENABLE_STATIONARY_UNITS = false;','const ENABLE_STATIONARY_UNITS = true;');
  if(file==='game.js') data='window.requestAnimationFrame=()=>{};\n'+data.replace(/\}\)\(\);\s*$/,`window.audit={start(id){for(let n=1;n<=10;n++)completeCampaignLevel(n);pendingRewards=[];activeCampaignLevelId=id;startRun();muted=true;draw();},sync(){dispatchSquad(false);draw();},maxThermal(){flops=5000;for(let i=0;i<3;i++)purchaseSystemUpgrade("thermal-management");},
   labFixture(level, hardware={}, origin="menu", corrupt=false){
    localStorage.setItem(CAMPAIGN_KEY,JSON.stringify({version:1,completedLevels:Array.from({length:level},(_,i)=>i+1),highestUnlockedLevel:Math.min(10,level+1)}));
    localStorage.setItem(HARDWARE_KEY,corrupt?'{"version":99}':JSON.stringify({...createDefaultHardwareProgress(),...hardware}));
    campaignProgress=loadCampaignProgress();hardwareProgress=loadHardwareProgress();pendingRewards=[];campaignSector=1;selectedCampaignLevelId=1;activeCampaignLevelId=null;facilityActivationPending=false;
    localStorage.removeItem(CAMPAIGN_UNITS_KEY);unlockedCampaignUnitIds.clear();for(const id of loadCampaignUnits())unlockedCampaignUnitIds.add(id);
    if(origin==="campaign")showCampaign();else showMenu();
   },firstVictory(){unlockedCampaignUnitIds.clear();unlockedCampaignUnitIds.add('scalar-core');activeCampaignLevelId=1;startRun();muted=true;triggerVictory();},
   failHardware(value){this.storageWrite ||= Storage.prototype.setItem;const original=this.storageWrite;Storage.prototype.setItem=function(key,value){if(key===HARDWARE_KEY&&window.audit.hardwareFailure)throw Error('Test quota');return original.call(this,key,value);};this.hardwareFailure=value;},
   buy(id){flops=10000;purchaseSystemUpgrade(id);draw();},dev(value){campaignDev=value;},
   performance(){return {hardware:missionHardware,bwMax,bwRecovery,heatCooling,heatMax,thermal:getActiveConfig().mechanics.thermal};},
   openingStart(){this.labFixture(0,{});campaignDev=false;viewedConcepts.clear();activeCampaignLevelId=1;startRun();muted=true;draw();},integrationInfo(){return {images:[...Object.values(fighterSprites),SpiderBoss,HoverBoss].map(i=>({src:i.getAttribute('src'),width:i.naturalWidth,height:i.naturalHeight,ready:i.complete})),audio:{...audioSettings},flops,dev:campaignDev,stationary:ENABLE_STATIONARY_UNITS};},
   integrationBattle(level){this.labFixture(9,{ownedGpuIds:['fusion_e3'],equippedGpuId:'fusion_e3',starterSelectionCompleted:true,integratedGraphicsOwned:true});campaignDev=false;this.start(level);Object.keys(GPU_CONCEPTS).forEach(id=>viewedConcepts.add(id));autoDispatchEnabled=false;waveTimer=-100000;enemies=[];fighters=[];flops=5000;const units=getDeployableCampaignUnits().filter(u=>!u.stationary);units.forEach((u,i)=>{selectLane(getActiveLaneIndices()[i%getActiveLaneIndices().length]);selectedCampaignUnitId=u.id;dispatchSquad(true);const f=fighters.at(-1);if(f){f.x=250+(i%2)*120;}});selectLane(2);selectedCampaignUnitId='scalar-core';if(level===5){spawnBoss(5);const b=enemies.find(e=>e.bossId===5);b.x=740;b.lane=b.targetLane=b.spawnLane=2;b.y=2*LANE_H+LANE_H/2;}if(level===10){spawnBoss(10);for(let i=0;i<150;i++)update();}updateHud();draw();},
   cpuFixture(equipped){this.labFixture(9,{ownedGpuIds:equipped?['fusion_e3']:[],equippedGpuId:equipped?'fusion_e3':null,starterSelectionCompleted:true});this.start(9);enemies=[];fighters=[];autoDispatchEnabled=false;waveTimer=-100000;draw();},
   cpuHealth(hp){socketHp=hp;updateHud();draw();},
   cpuAssets(){return Object.values(CPU_SOCKET_ART).map(i=>({ready:i.complete,width:i.naturalWidth,src:i.src}));},
   enemyScene(mixed=false){this.integrationBattle(mixed?9:1);fighters=[];enemies=[];const ids=mixed?['8K','4K','2K','1080p','720p','WIREFRAME']:['720p','WIREFRAME'];ids.forEach((id,i)=>{const lane=getActiveLaneIndices()[i%getActiveLaneIndices().length];const e=createWorkload('render-task',lane,330+(i%3)*170,lane*LANE_H+LANE_H/2,1,1,id);if(mixed&&i%2){e.kind='flying';e.flying=true;e.y-=16;}enemies.push(e)});draw();},
   enemyAssets(){return Object.entries(RENDER_TASK_SPRITES).map(([id,s])=>({id,src:s.img.src,ready:s.img.complete,width:s.img.naturalWidth}));},
   rewardFixture(level){this.labFixture(level-1,{ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true});activeCampaignLevelId=level;startRun();triggerVictory();},
   rewardFrame(frame){rewardAnimFrame=frame;return drawRewardUnitSprite();},
   rewardLoading(mode){const id=pendingRewards[0].unitId;this.rewardOriginal ||= fighterSprites[id];fighterSprites[id]=mode==='ready'?this.rewardOriginal:{complete:mode==='failed',naturalWidth:0,naturalHeight:0};drawRewardUnitSprite();if(mode==='ready')this.rewardOriginal=null;},
   scalarPreview(){return drawUnitPreview(document.getElementById('reward-sprite'),'scalar-core',0,true);},
   integrationGuide(){guideAnimFrame+=8;drawGuideUnitSprites();},
   catalog(){return getGpuCatalog();},
   labArtwork(id){return gpuArtwork(getGpuById(id));},
   equipFixture(id){saveHardwareProgress({...getHardwareProgress(),ownedGpuIds:[id],equippedGpuId:id,starterSelectionCompleted:true});},
   currencyTokens(values){Object.keys(GPU_CONCEPTS).forEach(id=>viewedConcepts.add(id));values.forEach((value,i)=>spawnCryptoToken(value,400+i*160,220));draw();},
   generatorReward(){this.labFixture(5,{ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true});activeCampaignLevelId=6;startRun();pendingRewards=[];triggerVictory();},
   generatorStart(){this.labFixture(6,{ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true,integratedGraphicsOwned:true});activeCampaignLevelId=7;startRun();Object.keys(GPU_CONCEPTS).forEach(id=>viewedConcepts.add(id));waveTimer=-100000;autoDispatchEnabled=false;enemies=[];draw();},
   generatorStatus(){return {flops,bw:bwCurrent,crypto:hardwareProgress.cryptocurrency,entities:fighters.filter(f=>f.stationary).map(f=>({x:f.x,y:f.y,hp:f.hp,id:f.entityId,socket:f.socketId})),selected:selectedCampaignUnitId};},
   generatorAdvance(ms){updatePassiveFlops(passiveLastTime+ms);passiveLastTime=performance.now();draw();},
   generatorDestroy(){const g=fighters.filter(f=>f.stationary).at(-1);g.hp=1;enemies=[createWorkload('render-task',g.lane,g.x+26,g.y,1,0,'720p')];for(let i=0;i<6;i++)update();enemies=[];draw();},
   turretReward(){this.labFixture(7,{ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true});activeCampaignLevelId=8;startRun();pendingRewards=[];triggerVictory();},
   turretStart(){this.labFixture(8,{ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true,integratedGraphicsOwned:true});activeCampaignLevelId=9;startRun();Object.keys(GPU_CONCEPTS).forEach(id=>viewedConcepts.add(id));waveTimer=-100000;autoDispatchEnabled=false;enemies=[];draw();},
   turretAttack(){const t=fighters.filter(f=>f.unitId==='compute-turret').at(-1);enemies=[createWorkload('render-task',t.lane,t.x+28,t.y,1,0,'1080p')];const hp=enemies[0].hp;for(let i=0;i<28;i++)update();draw();return {hp,after:enemies[0].hp,x:t.x,damage:effectiveFriendlyDamage(24)};},
   socketStart(ig){this.labFixture(10,{ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true,integratedGraphicsOwned:ig});this.igStart(7);this.socketNext=0;},
   socketMode(mode){installationPreview=mode!=='hidden';stationaryPlacement=null;if(mode==='placement')beginStationaryPlacement('compute-generator',{nextEntityId:()=> 'TEST-'+(++this.socketNext),canDeploy:()=>true,deploy:()=>true});this.socketDraw();},
   socketDraw(){draw();ctx.save();ctx.setTransform(renderScaleX,0,0,renderScaleY,0,0);for(const s of installationSockets)if(s.entityId){ctx.fillStyle='#72559a';ctx.fillRect(s.x+4,s.y+4,20,20);ctx.fillStyle='#ffffff';ctx.font='bold '+Math.max(12,6*(window.devicePixelRatio||1)/Math.min(renderScaleX,renderScaleY))+'px monospace';ctx.textAlign='center';ctx.fillText('T',s.x+14,s.y+19);}ctx.restore();},
   socketInfo(){const r=canvas.getBoundingClientRect();return installationSockets.map(s=>({...s,cx:r.left+(s.x+s.width/2)*r.width/W,cy:r.top+(s.y+s.height/2)*r.height/H}));},
   socketToken(){const s=installationSockets[8];const t=spawnCryptoToken(5,s.x+14,s.y+14);draw();const g=cryptoTokenGeometry(t);return {x:g.x,y:g.y};},
   socketLabel(){const e=document.createElement('div');e.id='socket-test-label';e.textContent='TEST ONLY: socket preview / purple T = occupancy fixture';Object.assign(e.style,{position:'fixed',bottom:'0',left:'0',font:'10px monospace',background:'#10231b',color:'#fff',zIndex:'9999'});document.body.appendChild(e);},
   scalingScenario(level){this.igStart(level);const lane=getActiveLaneIndices()[0];enemies=[createWorkload('render-task',lane,600,lane*LANE_H+LANE_H/2,getActiveConfig().renderTasks.complexity,0,'4K')];selectLane(lane);dispatchSquad(true);draw();return {hp:enemies[0].hp,dmg:enemies[0].dmg,fighters:fighters.length};},
   scalingLayer(){const e=enemies[0];damageWorkload(e,e.hp-108*e.complexity);draw();return getWorkloadLayer(e).id;},
   igStart(level){this.start(level);Object.keys(GPU_CONCEPTS).forEach(id=>viewedConcepts.add(id));waveTimer=-100000;autoDispatchEnabled=false;enemies=[];fighters=[];draw();},
   igTrigger(){const lane=getActiveLaneIndices()[0];for(const x of [SOCKET_X,350,550]){const e=createWorkload('render-task',lane,x,lane*LANE_H+LANE_H/2,1,1,'4K');e.speed=0;addWorkload(e);}update();const e=createWorkload('render-task',lane,W+25,lane*LANE_H+LANE_H/2,1,1,'4K');addWorkload(e);draw();},
   igState(){return {guards:safeguards.map(s=>({lane:s.lane,state:s.state,x:s.x})),queued:deferredSpawns.length,enemies:enemies.map(e=>({x:e.x,hp:e.hp})),cpu:socketHp};},
   currencyTicks(n){for(let i=0;i<n;i++)update();draw();},
   currencyState(){return {state,activeLane,fighters:fighters.length,collected:missionCryptoCollected,tokens:cryptoTokens.map(t=>({...t})),wallet:hardwareProgress.cryptocurrency};},
   currencyGeometry(){return cryptoTokens.map(t=>cryptoTokenGeometry(t));},
   effectClock(on){
    if(on){this.realTimeout=window.setTimeout;this.realClearTimeout=window.clearTimeout;this.effectNow=0;this.effectNext=100000;this.effectTasks=new Map();
      window.setTimeout=(fn,ms)=>{const id=++this.effectNext;this.effectTasks.set(id,{fn,due:this.effectNow+ms});return id;};window.clearTimeout=id=>this.effectTasks.delete(id);
    }else{clearCryptoEffects();window.setTimeout=this.realTimeout;window.clearTimeout=this.realClearTimeout;}
   },
   effectAdvance(ms){this.effectNow+=ms;for(const [id,task] of [...this.effectTasks])if(task.due<=this.effectNow){this.effectTasks.delete(id);task.fn();}},
   effectFrame(ms){document.getElementById('crypto-effects').getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=ms;});},
   currencyEnd(win){if(win){enemies=[];waveSpawningDone=true;update();}else triggerGameOver();draw();},
   snapshot(){return {state,frame,flops,hardware:getHardwareProgress(),saved:JSON.stringify({...localStorage})};}
  };})();`);
  res.setHeader('Content-Type',file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html');res.end(data);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r)); const port=server.address().port;
 const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--disable-extensions','--no-first-run','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
 let ws;
 try {
  let debugPort;
  for(let i=0;i<100;i++){try{debugPort=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{await new Promise(r=>setTimeout(r,100));}}
  if(!debugPort)throw Error('Browser debug port unavailable');
  const tabs=await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
  ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
  let id=0;const pending=new Map(),errors=[];
  ws.addEventListener('message',e=>{const msg=JSON.parse(e.data);if(msg.method==='Log.entryAdded'&&msg.params.entry.level==='error')errors.push(msg.params.entry.text);if(msg.method==='Runtime.consoleAPICalled'&&msg.params.type==='error')errors.push('console.error');if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text);if(msg.id){const p=pending.get(msg.id);pending.delete(msg.id);msg.error?p.reject(Error(JSON.stringify(msg.error))):p.resolve(msg.result);}});
  const call=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
  const evaluate=async(expression)=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  await call('Runtime.enable');await call('Page.enable');await call('Log.enable');
  await call('Page.navigate',{url:`http://127.0.0.1:${port}/`});
  for(let i=0;i<100;i++){if(await evaluate('!!window.audit'))break;await new Promise(r=>setTimeout(r,50));}
  for(const [width,height] of [[1024,640],[1280,620],[1366,680],[1440,800],[1920,1080],[900,600],[390,700]]){
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await call('Emulation.setPageScaleFactor',{pageScaleFactor:1});
   let baselineSlots;
   for(const level of [1,5,10]){
    await evaluate(`audit.start(${level})`);
    const dims=await evaluate(`(()=>{const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}};return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,board:rect('board'),deck:rect('deck'),hud:rect('hud'),columns:[...document.querySelectorAll('#deck > *')].map(e=>({height:e.getBoundingClientRect().height,width:e.getBoundingClientRect().width,text:e.textContent.slice(0,50),children:[...e.children].map(c=>({class:c.className,height:c.getBoundingClientRect().height}))})),overflow:[...document.querySelectorAll('#deck button,#tier-cards .specs,#system-upgrades span')].filter(e=>e.getBoundingClientRect().width&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent)}})()`);
    const slots=await evaluate(`Array.from(document.querySelectorAll('#system-upgrades > button'),e=>{const r=e.getBoundingClientRect();return {id:e.dataset.upgradeId,x:r.x,y:r.y}})`);
    assert.deepEqual(slots.map(s=>s.id),['bus-width','memory-compression','warp-scheduler','compute-optimization','core-overclock','thermal-management']);
    if(width>=1000){if(!baselineSlots)baselineSlots=slots;else assert.deepEqual(slots,baselineSlots);}
    assert.equal(await evaluate(`document.getElementById('legacy-upgrades').hidden`),true);
    console.log(JSON.stringify({level,viewport:`${width}x${height}`,boardHeight:dims.board.height,controlsBottom:dims.deck.bottom,horizontalOverflow:dims.scrollWidth>width}));
    assert.ok(dims.scrollWidth<=width,`horizontal overflow ${width} level ${level}`);
    if(width>=1000){assert.ok(dims.deck.bottom<=height,`controls overflow ${width}x${height}, level ${level}`);assert.ok(dims.board.height>=220);assert.deepEqual(dims.overflow,[]);}
    if(width===1366&&level===10){await evaluate('audit.maxThermal();audit.sync()');const shot=await call('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(profile,'layout.png'),Buffer.from(shot.data,'base64'));console.log('SCREENSHOT '+path.join(profile,'layout.png'));}
   }
  }
  await evaluate(`document.getElementById('btn-help').click()`);
  assert.equal(await evaluate(`document.querySelector('.guide-nav-item.active').dataset.guideTab`),'overview');
  await evaluate(`document.querySelector('[data-guide-tab="upgrades"]').click()`);
  const guide=await evaluate(`(()=>{
   const pane=document.querySelector('.guide-pane.active');
   const entry=id=>pane.querySelector('[data-unlock-upgrade="'+id+'"]').textContent.replace(/\\s+/g,' ').trim();
   return {tab:pane.dataset.guidePane,current:document.querySelector('[data-guide-tab="upgrades"]').getAttribute('aria-current'),
    compression:entry('memory-compression'),compute:entry('compute-optimization')};
  })()`);
  assert.equal(guide.tab,'upgrades');assert.equal(guide.current,'page');
  assert.match(guide.compression,/-10% \/ -20% \/ -30% BW COST/);
  assert.match(guide.compute,/-10% \/ -20% \/ -30% FLOPS COST/);
  // Milestone 2 fixtures live only in this isolated profile and test-served script.
  const gpuIds=['vector_g1','buffer_m1','fusion_e1','vector_g2','buffer_m2','fusion_e2','vector_g3','buffer_m3','fusion_e3'];
  const shot=async(name)=>{const image=await call('Page.captureScreenshot',{format:'png'});const file=path.join(profile,name+'.png');fs.writeFileSync(file,Buffer.from(image.data,'base64'));console.log('SCREENSHOT '+file);};
  const press=async(key,code=key)=>{await call('Input.dispatchKeyEvent',{type:'keyDown',key,code,...(key==='Enter'?{windowsVirtualKeyCode:13,text:'\r'}:{})});await call('Input.dispatchKeyEvent',{type:'keyUp',key,code});};
  await evaluate('audit.labFixture(0)');
  assert.equal(await evaluate(`document.getElementById('menu-hardware').disabled`),true);
  await evaluate(`document.getElementById('menu-hardware').click()`);
  assert.equal(await evaluate('audit.snapshot().state'),'menu');
  await evaluate('audit.labFixture(0,{},"campaign")');
  assert.equal(await evaluate(`document.getElementById('campaign-facility-open').disabled`),true);
  let labCases=0;
  for(const [width,height] of [[1920,1080],[1366,680],[1024,640],[650,700],[481,700],[390,700]]) {
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   for(const level of [1,3,7]) {
    const owned=level===7, origin=level===3?'campaign':'menu';
    const fixture=owned?{cryptocurrency:900,ownedGpuIds:['vector_g1','buffer_m1','fusion_e1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true,integratedGraphicsOwned:true}:{};
    await evaluate(`audit.labFixture(${level},${JSON.stringify(fixture)},${JSON.stringify(origin)})`);
    const before=await evaluate('audit.snapshot()');
    await evaluate(`document.getElementById('${origin==='menu'?'menu-hardware':'campaign-facility-open'}').click()`);
    assert.equal(await evaluate('audit.snapshot().state'),'hardware');
    const layout=await evaluate(`(()=>{
     const lab=document.getElementById('hardware-lab'),cards=[...document.querySelectorAll('.hardware-card')];
     return {ids:cards.map(c=>c.dataset.gpuId),locked:cards.filter(c=>c.classList.contains('locked')).length,
      balance:document.getElementById('hardware-balance').textContent,starter:!document.getElementById('starter-pending').hidden,
      installed:document.getElementById('installed-title').textContent,integrated:document.getElementById('integrated-status').textContent,
      overflow:lab.scrollWidth>lab.clientWidth,
      clipped:cards.flatMap(c=>[c,...c.querySelectorAll('strong,button,dt,dd')]).filter(c=>c.scrollWidth>c.clientWidth+2).map(c=>c.textContent),
      rects:cards.map(c=>{const r=c.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};}),
      art:cards.map(c=>c.querySelector('svg')?.outerHTML)};
    })()`);
    assert.deepEqual(layout.ids,gpuIds);assert.equal(layout.locked,level===1?6:level===3?3:0);
    assert.equal(layout.balance,owned?'900':'0');assert.equal(layout.starter,!owned);
    assert.equal(layout.installed,owned?'Vector G1':'No dedicated GPU installed');
    assert.match(layout.integrated,owned?/INSTALLED/:/◈ 75/);
    assert.equal(layout.overflow,false,`Lab overflow ${width}`);assert.deepEqual(layout.clipped,[],`Clipped card ${width}`);
    assert.equal(await evaluate(`getComputedStyle(document.body).overflow`),'hidden');
    assert.equal(new Set(layout.art).size,9);
    if(width>480) for(let i=0;i<9;i+=3) assert.deepEqual(layout.rects.slice(i,i+3).map(r=>r.bottom-r.y),Array(3).fill(layout.rects[i].bottom-layout.rects[i].y));
    const feedback=await evaluate(`(()=>{
      const cards=[...document.querySelectorAll('.hardware-card')];
      const rects=()=>cards.map(c=>{const r=c.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
      const before=rects();
      for(const button of document.querySelectorAll('#hardware-lab .hardware-action'))if(!button.dataset.equipment&&!button.dataset.purchase)button.click();
      return {before,after:rects(),hidden:document.getElementById('hardware-inspection').hidden,
        messages:[...document.querySelectorAll('.hardware-card .hardware-action')].map(b=>b.textContent),
        clipped:[...document.querySelectorAll('#hardware-lab .hardware-action')].filter(b=>b.scrollWidth>b.clientWidth||b.scrollHeight>b.clientHeight).map(b=>b.textContent)};
    })()`);
    assert.deepEqual(feedback.before,feedback.after);assert.equal(feedback.hidden,true);assert.deepEqual(feedback.clipped,[],`Feedback clipped ${width}`);
    if(!owned) assert.equal(feedback.messages[0],'◈ 30');
    if(width===1366&&level===1) {
      await evaluate(`document.querySelector('.hardware-generation').scrollIntoView({block:'start'})`);await shot('hardware-insufficient');
      await new Promise(r=>setTimeout(r,1200));
      await evaluate(`document.querySelector('.hardware-card .hardware-action').click()`);
      await new Promise(r=>setTimeout(r,1000));
      assert.equal(await evaluate(`document.querySelector('.hardware-card .hardware-action').textContent`),'◈ 30');
      await new Promise(r=>setTimeout(r,1100));
      assert.equal(await evaluate(`document.querySelector('.hardware-card .hardware-action').textContent`),'◈ 30');
    }
    // Rerender the fixture to capture the resting UI and discard pending feedback.
    await evaluate(`document.getElementById('hardware-back').click();document.getElementById('${origin==='menu'?'menu-hardware':'campaign-facility-open'}').click()`);
    for(let i=0;i<layout.rects.length;i++)for(let j=i+1;j<layout.rects.length;j++){
     const a=layout.rects[i],b=layout.rects[j];assert.ok(a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y,'overlapping cards');
    }
    if(width===1366) await shot(`hardware-level-${level}`);
    if(width===390&&level===7) await shot('hardware-narrow');
    if(width===1366 || (width===390&&level===7)) {
     const row=level===1?0:level===3?1:2;
     await evaluate(`document.querySelectorAll('.hardware-generation')[${row}].scrollIntoView({block:'start'})`);
     await shot(width===1366?`hardware-level-${level}-catalog`:'hardware-narrow-catalog');
    }
    for(const gpuId of gpuIds){
     await evaluate(`(()=>{const card=document.querySelector('[data-gpu-id="${gpuId}"]');card.scrollIntoView({block:'center'});card.querySelector('.hardware-inspect').focus();})()`);
     const scroll=await evaluate(`document.getElementById('hardware-lab').scrollTop`);
     await evaluate(`document.querySelector('[data-gpu-id="${gpuId}"] .hardware-inspect').click()`);
     const inspection=await evaluate(`(()=>{const e=document.getElementById('hardware-inspection');return {hidden:e.hidden,inert:document.getElementById('hardware-lab').inert,overflow:e.scrollWidth>e.clientWidth,rows:document.querySelectorAll('#comparison-body tr').length,text:document.getElementById('comparison-body').textContent,close:document.getElementById('inspection-close').getBoundingClientRect().bottom};})()`);
     assert.equal(inspection.hidden,false);assert.equal(inspection.inert,true);assert.equal(inspection.overflow,false);assert.equal(inspection.rows,3);assert.ok(inspection.close<=height);
     if(gpuId==='fusion_e2') assert.match(inspection.text,/\+7.5%/);
     assert.doesNotMatch(inspection.text,/Higher by|Lower by|Same|percentage points/);
     assert.equal(await evaluate(`getComputedStyle(document.getElementById('hardware-lab')).overflowY`),'hidden');
     if(width===1366&&level===1&&gpuId==='fusion_e1')await shot('hardware-baseline-comparison');
     if(width===1366&&level===7&&gpuId==='fusion_e2')await shot('hardware-comparison');
     if(width===390&&level===7&&gpuId==='fusion_e2')await shot('hardware-comparison-narrow');
     if((width===1366||width===390)&&level===7&&gpuId==='fusion_e2') {
      await evaluate(`document.querySelector('.hardware-comparison').scrollIntoView({block:'start'})`);
      await shot(`hardware-comparison-details-${width}`);
     }
     const actionLayout=await evaluate(`(()=>{const b=document.getElementById('inspection-action');const before=b.getBoundingClientRect().height;if(!b.dataset.equipment&&!b.dataset.purchase)b.click();return {before,after:b.getBoundingClientRect().height,clipped:b.scrollWidth>b.clientWidth||b.scrollHeight>b.clientHeight};})()`);
     assert.equal(actionLayout.before,actionLayout.after);assert.equal(actionLayout.clipped,false);
     const actionDisabled=await evaluate(`document.getElementById('inspection-action').disabled`);
     await press('Tab');assert.equal(await evaluate('document.activeElement.id'),actionDisabled?'inspection-close':'inspection-action');
     await press('Tab');assert.equal(await evaluate('document.activeElement.id'),'inspection-close');
     await press('Escape');assert.equal(await evaluate(`document.getElementById('hardware-inspection').hidden`),true);
     assert.equal(await evaluate(`document.getElementById('hardware-lab').scrollTop`),scroll);
     assert.equal(await evaluate('document.activeElement.dataset.inspectGpu'),gpuId);
    }
    // Test gameplay shortcuts away from buttons: Space on a focused card correctly
    // activates inspection through native button behavior, and is not a leak.
    await evaluate(`document.getElementById('hardware-title').tabIndex=-1;document.getElementById('hardware-title').focus()`);
    for(const key of ['a','p','1',' '])await press(key);
    await evaluate(`document.getElementById('hardware-back').click()`);
    const after=await evaluate('audit.snapshot()');assert.equal(after.state,origin);
    assert.equal(after.saved,before.saved);assert.deepEqual(after.hardware,before.hardware);assert.equal(after.frame,before.frame);assert.equal(after.flops,before.flops);
    console.log(`HARDWARE PASS ${width}x${height} / cleared ${level}`);labCases++;
   }
  }
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:2200,deviceScaleFactor:1,mobile:false});
  await evaluate(`audit.labFixture(7);document.getElementById('menu-hardware').click()`);
  await shot('hardware-complete-catalog');
  await evaluate(`audit.labFixture(7,{},'menu',true);document.getElementById('menu-hardware').click()`);
  assert.equal(await evaluate(`document.getElementById('hardware-storage').hidden`),false);
  await evaluate(`document.querySelector('[data-gpu-id="vector_g3"] .hardware-inspect').click();document.getElementById('inspection-close').click();document.getElementById('hardware-back').click()`);
  assert.equal(await evaluate(`localStorage.getItem('kd_hardware_progress_v1')`),' {"version":99}'.trim());
  // First-clear rewards and victory results retain their established order.
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  await evaluate(`audit.labFixture(0);audit.firstVictory()`);
  assert.equal(await evaluate('audit.snapshot().state'),'reward');
  await evaluate(`document.getElementById('reward-continue').click()`);assert.equal(await evaluate('audit.snapshot().state'),'reward');
  await evaluate(`document.getElementById('reward-continue').click()`);assert.equal(await evaluate('audit.snapshot().state'),'victory');
  await evaluate(`document.getElementById('btn-start').click()`);assert.equal(await evaluate('audit.snapshot().state'),'starter');
  assert.equal(await evaluate(`document.getElementById('unit-reward').hidden&&document.getElementById('modal').hidden`),true);
  const reload=async()=>{await call('Page.reload');for(let i=0;i<100;i++){if(await evaluate('!!window.audit'))break;await new Promise(r=>setTimeout(r,50));}};
  // Real page reload with an unclaimed reward, followed by an advanced legacy fixture.
  await reload();await evaluate(`document.getElementById('menu-play').click();document.getElementById('campaign-starter').click()`);
  assert.equal(await evaluate('audit.snapshot().state'),'starter');
  let starterCases=0;
  for(const [width,height] of [[1920,1080],[1366,768],[390,700]])for(const gpuId of gpuIds.slice(0,3)) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate(`audit.labFixture(7,{cryptocurrency:73},'campaign')`);
    assert.equal(await evaluate(`document.documentElement.scrollWidth<=innerWidth`),true);
    await evaluate(`document.getElementById('campaign-starter').click()`);
    const before=await evaluate('audit.snapshot()');
    const layout=await evaluate(`(()=>{const s=document.getElementById('starter-selection'),cards=[...document.querySelectorAll('.starter-card')];return {
      ids:cards.map(c=>c.dataset.starterGpu),pressed:cards.map(c=>c.getAttribute('aria-pressed')),disabled:document.getElementById('starter-confirm').disabled,
      overflow:s.scrollWidth>s.clientWidth,clipped:cards.flatMap(c=>[c,...c.querySelectorAll('strong,dt,dd,span')]).filter(c=>c.scrollWidth>c.clientWidth+2).map(c=>c.textContent),
      rects:cards.map(c=>{const r=c.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};})};})()`);
    assert.deepEqual(layout.ids,gpuIds.slice(0,3));assert.deepEqual(layout.pressed,['false','false','false']);assert.equal(layout.disabled,true);assert.equal(layout.overflow,false);assert.deepEqual(layout.clipped,[]);
    for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){const a=layout.rects[i],b=layout.rects[j];assert.ok(a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y);}
    if(width===1366&&gpuId==='vector_g1')await shot('starter-no-selection');
    if(width===390&&gpuId==='vector_g1')await shot('starter-narrow');
    await press('Tab');assert.equal(await evaluate('document.activeElement.id'),'starter-menu');
    await press('Tab');assert.equal(await evaluate('document.activeElement.dataset.starterGpu'),'vector_g1');
    await press('Enter');assert.equal(await evaluate(`document.querySelector('[data-starter-gpu="vector_g1"]').getAttribute('aria-pressed')`),'true');
    if(width===1366&&gpuId==='vector_g1')await shot('starter-vector-selected');
    await evaluate(`document.querySelector('[data-starter-gpu="fusion_e1"]').click();document.querySelector('[data-starter-gpu="fusion_e1"]').focus()`);
    assert.equal(await evaluate(`document.querySelector('[data-starter-gpu="vector_g1"]').getAttribute('aria-pressed')`),'false');
    if(width===1366&&gpuId==='fusion_e1')await shot('starter-fusion-selected');
    assert.equal((await evaluate('audit.snapshot()')).saved,before.saved);
    await evaluate(`document.querySelector('[data-starter-gpu="${gpuId}"]').click();document.getElementById('starter-confirm').scrollIntoView({block:'center'});document.getElementById('starter-confirm').focus()`);
    assert.equal(await evaluate(`(()=>{const b=document.getElementById('starter-confirm'),r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&b.scrollWidth<=b.clientWidth&&b.scrollHeight<=b.clientHeight;})()`),true);
    await press('Enter');assert.equal(await evaluate('audit.snapshot().state'),'campaign');
    const claimed=await evaluate('audit.snapshot()');assert.deepEqual(claimed.hardware.ownedGpuIds,[gpuId]);assert.equal(claimed.hardware.equippedGpuId,gpuId);assert.equal(claimed.hardware.cryptocurrency,73);assert.equal(claimed.hardware.starterSelectionCompleted,true);
    await evaluate(`document.getElementById('starter-confirm').click();document.getElementById('campaign-facility-open').click()`);
    assert.equal(await evaluate(`document.getElementById('hardware-count').textContent`),'1 / 9 OWNED');assert.equal(await evaluate(`document.getElementById('starter-pending').hidden`),true);
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.hardware-card .hardware-action')].slice(0,3).map(b=>b.textContent)`),gpuIds.slice(0,3).map(id=>id===gpuId?'EQUIPPED':'◈ 30'));
    if(width===1366&&gpuId==='fusion_e1')await shot('starter-installed-lab');
    if(width===390&&gpuId==='fusion_e1') {await reload();await evaluate(`document.getElementById('menu-play').click()`);assert.equal(await evaluate(`document.getElementById('campaign-starter').hidden`),true);assert.equal((await evaluate('audit.snapshot()')).hardware.equippedGpuId,gpuId);}
    starterCases++;
  }
  // Failed writes leave the screen open and the old save intact, with a usable escape and retry.
  await evaluate(`audit.labFixture(7,{},'campaign');document.querySelector('[data-level-id="2"]').click();document.getElementById('campaign-deploy').click()`);
  assert.equal(await evaluate('audit.snapshot().state'),'campaign');
  assert.equal(await evaluate(`document.getElementById('campaign-deploy').disabled`),true);
  await evaluate(`document.getElementById('campaign-starter').click()`);
  const pendingSave=(await evaluate('audit.snapshot()')).saved;
  await evaluate(`document.querySelector('[data-starter-gpu="fusion_e1"]').click();audit.failHardware(true);document.getElementById('starter-confirm').click()`);
  assert.equal(await evaluate('audit.snapshot().state'),'starter');assert.equal((await evaluate('audit.snapshot()')).saved,pendingSave);assert.match(await evaluate(`document.getElementById('starter-error').textContent`),/could not be saved/);
  await evaluate(`document.getElementById('starter-error').scrollIntoView({block:'center'})`);await shot('starter-save-failure');
  await evaluate(`document.getElementById('starter-campaign').click();document.querySelector('[data-level-id="2"]').click();document.getElementById('campaign-deploy').click()`);
  assert.equal(await evaluate('audit.snapshot().state'),'play');
  await evaluate(`document.getElementById('btn-pause').click();document.getElementById('pause-campaign').click();document.getElementById('campaign-starter').click();audit.failHardware(false);document.querySelector('[data-starter-gpu="fusion_e1"]').click();document.getElementById('starter-confirm').click()`);
  assert.equal((await evaluate('audit.snapshot()')).hardware.equippedGpuId,'fusion_e1');
  let gpuCases=0;
  const cases=[{id:null,level:1,name:'Baseline',bw:80,cool:.16,shot:'gpu-baseline-level-1'},
    {id:'vector_g1',level:2,name:'Vector G1',bw:85,cool:.16,shot:'gpu-vector-gameplay'},
    {id:'buffer_m2',level:5,name:'Buffer M2',bw:120,cool:.16,shot:'gpu-buffer-gameplay'},
    {id:'fusion_e3',level:8,name:'Fusion E3',bw:115,cool:.208,shot:'gpu-fusion-thermal'},
    {id:'vector_g1',level:1,name:'Vector G1',bw:80,cool:.16,shot:'gpu-level-1-replay'},
    {id:'fusion_e1',level:2,name:'Fusion E1',bw:87.125,cool:.16,shot:'gpu-fractional-bw'}];
  for(const [width,height] of [[1366,768],[1024,640],[390,700]])for(const fixture of cases) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    const hardware=fixture.id?{ownedGpuIds:[fixture.id],equippedGpuId:fixture.id,starterSelectionCompleted:true}:{};
    await evaluate(`audit.labFixture(9,${JSON.stringify(hardware)});audit.start(${fixture.level})`);
    const saved=(await evaluate('audit.snapshot()')).saved;
    const layout=await evaluate(`(()=>{const boxes=[...document.querySelectorAll('#hud > *')].filter(e=>!e.hidden);return {
      gpu:document.getElementById('mission-gpu').textContent,bw:document.getElementById('bw-val').textContent,thermal:!document.getElementById('thermal-stat').hidden,
      overflow:document.documentElement.scrollWidth>innerWidth,
      clipped:[...document.querySelectorAll('#hud .val,#mission-gpu')].filter(e=>e.getBoundingClientRect().width&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent),
      deckBottom:document.getElementById('deck').getBoundingClientRect().bottom,
      rects:boxes.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};})};})()`);
    assert.equal(layout.gpu,`GPU: ${fixture.name}`);assert.equal(layout.bw,`0 / ${Number(fixture.bw.toFixed(2))} GB/s`);assert.equal(layout.thermal,fixture.level>=8);
    assert.equal(layout.overflow,false);assert.deepEqual(layout.clipped,[],`${width}/${fixture.id}`);
    for(let i=0;i<layout.rects.length;i++)for(let j=i+1;j<layout.rects.length;j++){const a=layout.rects[i],b=layout.rects[j];assert.ok(a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y);}
    if(width>=1000)assert.ok(layout.deckBottom<=height);
    const performance=await evaluate('audit.performance()');assert.ok(Math.abs(performance.bwMax-fixture.bw)<1e-8);assert.ok(Math.abs(performance.heatCooling-fixture.cool)<1e-8);
    await evaluate('audit.sync()');
    if(width===1366)await shot(fixture.shot);
    if(width===390&&fixture.id==='fusion_e3')await shot('gpu-narrow-gameplay');
    await evaluate(`audit.buy('bus-width');audit.sync()`);
    assert.equal(await evaluate(`document.getElementById('bw-val').textContent.split(' / ')[1]`),`${Number((fixture.bw+25).toFixed(2))} GB/s`);
    if(fixture.level>=8){await evaluate(`audit.buy('thermal-management')`);const p=await evaluate('audit.performance()');assert.ok(Math.abs(p.heatCooling-.298)<1e-8);assert.equal(p.heatMax,135);if(width===1366)await shot('gpu-upgrade-stacking');}
    assert.equal((await evaluate('audit.snapshot()')).saved,saved);gpuCases++;
  }
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  await evaluate(`audit.labFixture(7,{ownedGpuIds:['fusion_e3'],equippedGpuId:'fusion_e3',starterSelectionCompleted:true});document.getElementById('menu-hardware').click()`);
  assert.doesNotMatch(await evaluate(`document.getElementById('hardware-lab').textContent`),/bonuses are previews|do not affect gameplay/);
  assert.match(await evaluate(`document.querySelector('.lab-system').textContent`),/moving safeguard is fictional/);
  await evaluate(`document.querySelector('[data-gpu-id="fusion_e3"] .hardware-inspect').click()`);
  assert.match(await evaluate(`document.querySelector('.hardware-explanations').textContent`),/natural bandwidth recovery/);await shot('gpu-active-inspection');
  await evaluate(`audit.labFixture(1,{},'campaign');document.getElementById('campaign-starter').click()`);
  assert.doesNotMatch(await evaluate(`document.getElementById('starter-selection').textContent`),/previews|do not affect combat/);
  let facilityCases=0;
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  for(const [width,height] of [[1920,1080],[1366,768],[1024,640],[650,700],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    let stable;
    for(const stage of ['locked','pending','claimed']) {
      const hardware=stage==='claimed'?{ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true}:{};
      await evaluate(`audit.labFixture(${stage==='locked'?0:1},${JSON.stringify(hardware)},'campaign')`);
      const layout=await evaluate(`(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};},island=document.getElementById('campaign-facility-open'),nodes=[...document.querySelectorAll('.campaign-node')];return {
        island:rect(island),nodes:nodes.map(rect),reward:rect(document.getElementById('campaign-starter')),footer:rect(document.querySelector('.campaign-footer')),
        disabled:island.disabled,pending:!document.getElementById('campaign-starter').hidden,shortcut:!document.getElementById('campaign-hardware').hidden,
        status:document.getElementById('facility-status').textContent,lock:!document.getElementById('facility-lock').hidden,
        active:document.getElementById('campaign-facility').classList.contains('facility-active'),level2:nodes[1].className,
        route:getComputedStyle(nodes[1],'::before').borderRightColor,overflow:document.documentElement.scrollWidth>innerWidth,
        clipped:[...document.querySelectorAll('#campaign-facility button,#campaign-facility strong,#facility-status')].filter(e=>e.getBoundingClientRect().width&&e.scrollWidth>e.clientWidth+2).map(e=>e.textContent),
        headerNodes:document.querySelector('.campaign-header').contains(island)||document.querySelector('.campaign-header').contains(document.getElementById('campaign-starter'))};})()`);
      assert.equal(layout.disabled,stage==='locked');assert.equal(layout.pending,stage==='pending');assert.equal(layout.shortcut,false);assert.equal(layout.lock,stage==='locked');assert.equal(layout.active,stage!=='locked');
      assert.equal(layout.headerNodes,false);assert.equal(layout.overflow,false);assert.deepEqual(layout.clipped,[]);
      assert.match(layout.level2,stage==='claimed'?/available/:/locked/);
      if(!stable)stable={island:layout.island,nodes:layout.nodes,route:layout.route};else{assert.deepEqual(layout.island,stable.island,`Facility moved ${width}/${stage}`);assert.deepEqual(layout.nodes,stable.nodes,`Nodes moved ${width}/${stage}`);}
      if(stage==='pending')assert.equal(layout.route,stable.route);if(stage==='claimed')assert.notEqual(layout.route,stable.route);
      const rects=[...layout.nodes,layout.island,...(layout.pending?[layout.reward]:[]),layout.footer];
      for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i],b=rects[j];assert.ok(a.right<=b.x||b.right<=a.x||a.bottom<=b.y||b.bottom<=a.y,`Overlap ${width}/${stage}/${i}/${j}`);}
      if(width===1366)await shot(`facility-${stage}`);
      if(stage==='pending') {
        await evaluate(`document.querySelector('[data-level-id="2"]').click()`);assert.match(await evaluate(`document.getElementById('campaign-info').textContent`),/Choose your starter GPU/);
        assert.equal(await evaluate(`document.getElementById('campaign-deploy').disabled`),true);
        if(width===1366)await shot('facility-level-2-requirement');
        if(width===390){await evaluate(`document.getElementById('campaign-facility-open').scrollIntoView({block:'center'})`);await shot('facility-narrow');}
        await evaluate(`document.getElementById('campaign-facility-open').focus()`);await press('Enter');assert.equal(await evaluate('audit.snapshot().state'),'hardware');
        await evaluate(`document.getElementById('hardware-back').click()`);assert.equal(await evaluate('document.activeElement.id'),'campaign-facility-open');
        await press('Tab');assert.equal(await evaluate('document.activeElement.id'),'campaign-starter');await press('Enter');assert.equal(await evaluate('audit.snapshot().state'),'starter');
        await evaluate(`document.querySelector('[data-starter-gpu="fusion_e1"]').click();document.getElementById('starter-confirm').click()`);
        assert.equal(await evaluate(`document.querySelector('[data-level-id="2"]').classList.contains('available')`),true);
        assert.equal(await evaluate(`document.getElementById('campaign-starter').hidden`),true);
        assert.deepEqual(await evaluate(`(()=>{const r=document.getElementById('campaign-facility-open').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};})()`),stable.island);
      }
      facilityCases++;
    }
    await evaluate(`document.getElementById('campaign-next').click()`);assert.equal(await evaluate(`document.getElementById('campaign-facility').hidden`),true);assert.equal(await evaluate(`document.getElementById('campaign-hardware').hidden`),false);
    if(width===1366)await shot('facility-sector-2-shortcut');
    await evaluate(`document.getElementById('campaign-hardware').click();document.getElementById('hardware-back').click()`);
    assert.match(await evaluate(`document.getElementById('campaign-sector').textContent`),/02 \/ 02/);assert.equal(await evaluate('document.activeElement.id'),'campaign-hardware');
  }
  // Reproduce reset -> Developer completion -> notifications -> results -> starter.
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  await evaluate(`audit.dev(true);audit.labFixture(7,{cryptocurrency:88,ownedGpuIds:['fusion_e3'],equippedGpuId:'fusion_e3',starterSelectionCompleted:true,integratedGraphicsOwned:true});document.getElementById('menu-reset-campaign').click();document.getElementById('dev-reset-confirm').click()`);
  assert.equal(await evaluate(`document.getElementById('campaign-facility-open').disabled`),true);
  assert.deepEqual((await evaluate('audit.snapshot()')).hardware,{version:1,cryptocurrency:0,ownedGpuIds:[],equippedGpuId:null,starterSelectionCompleted:false,integratedGraphicsOwned:false});
  await evaluate(`document.getElementById('campaign-deploy').click();document.getElementById('btn-pause').click();document.getElementById('campaign-test-complete').click();document.getElementById('campaign-test-complete').click()`);
  assert.equal(await evaluate('audit.snapshot().state'),'reward');await evaluate(`document.getElementById('reward-continue').click()`);assert.equal(await evaluate('audit.snapshot().state'),'reward');
  await evaluate(`document.getElementById('reward-continue').click()`);assert.equal(await evaluate('audit.snapshot().state'),'victory');
  await evaluate(`document.getElementById('btn-start').click()`);assert.equal(await evaluate('audit.snapshot().state'),'starter');await shot('facility-developer-starter');
  await evaluate(`document.getElementById('starter-campaign').click()`);
  assert.equal(await evaluate(`document.getElementById('campaign-facility').classList.contains('facility-activating')`),true);
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.facility-platform')).animationDuration`),'1s');
  await shot('facility-activation');
  await new Promise(r=>setTimeout(r,1200));
  assert.equal(await evaluate(`document.getElementById('campaign-facility').classList.contains('facility-activating')`),false,JSON.stringify(await evaluate(`document.getElementById('campaign-facility').getAnimations({subtree:true}).map(a=>({name:a.animationName,state:a.playState,time:a.currentTime}))`)));
  await evaluate(`document.getElementById('campaign-menu').click();document.getElementById('menu-play').click()`);
  assert.equal(await evaluate(`document.getElementById('campaign-facility').classList.contains('facility-activating')`),false);
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await evaluate(`document.getElementById('campaign-facility').classList.add('facility-activating')`);
  assert.deepEqual(await evaluate(`[document.getElementById('campaign-starter'),document.querySelector('.facility-signal'),document.querySelector('.facility-platform')].map(e=>getComputedStyle(e).animationName)`),['none','none','none']);
  // Resize the same pending campaign, rather than rebuilding fixtures, to exercise observers.
  await evaluate(`audit.labFixture(1,{},'campaign')`);
  let alignmentCases=0;
  for(const [width,height] of [[1920,1080],[1280,720],[1024,640],[650,700],[390,700],[1600,900]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await new Promise(r=>setTimeout(r,60));
    let route;
    for(const selected of [1,2,1]) {
      await evaluate(`document.querySelector('[data-level-id="${selected}"]').click()`);
      const geometry=await evaluate(`(()=>{
        const path=document.getElementById('facility-route'),svg=document.getElementById('facility-circuit'),matrix=svg.getScreenCTM();
        const point=distance=>{const p=path.getPointAtLength(distance);return new DOMPoint(p.x,p.y).matrixTransform(matrix);};
        const start=point(0),end=point(path.getTotalLength()),first=document.querySelector('[data-level-id="1"] .island-art').getBoundingClientRect(),second=document.querySelector('[data-level-id="2"] .island-art').getBoundingClientRect(),platform=document.querySelector('.facility-platform').getBoundingClientRect();
        const composition=document.getElementById('campaign-composition').getBoundingClientRect(),map=document.querySelector('.campaign-map').getBoundingClientRect();
        return {start:[start.x,start.y],expectedStart:[first.left,first.top+first.height/2],end:[end.x,end.y],expectedEnd:[platform.left+platform.width/2,platform.top],
          center:(first.left+first.width/2+second.left+second.width/2)/2,facilityCenter:platform.left+platform.width/2,
          route:path.getAttribute('d'),overflow:document.documentElement.scrollWidth>innerWidth,centerDelta:(composition.top+composition.bottom-map.top-map.bottom)/2};})()`);
      for(let i=0;i<2;i++){assert.ok(Math.abs(geometry.start[i]-geometry.expectedStart[i])<1,`Start detached ${width}`);assert.ok(Math.abs(geometry.end[i]-geometry.expectedEnd[i])<1,`End detached ${width}`);}
      if(route)assert.equal(geometry.route,route,`Selection changed circuit ${width}`);else route=geometry.route;
      if(width>700)assert.ok(Math.abs(geometry.center-geometry.facilityCenter)<1,`Facility midpoint ${width}`);
      assert.ok(Math.abs(geometry.centerDelta)<1,`Composition not centered ${width}`);assert.equal(geometry.overflow,false);
      alignmentCases++;
    }
    if(width===1920)await shot('aligned-fullscreen-sized-pending');
    if(width===1280)await shot('aligned-windowed-pending');
    if(width===390){await evaluate(`document.getElementById('campaign-facility-open').scrollIntoView({block:'center'})`);await shot('aligned-narrow');}
  }
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
  await evaluate(`audit.labFixture(0,{},'campaign')`);await shot('aligned-locked');
  await evaluate(`audit.labFixture(1,{ownedGpuIds:['buffer_m1'],equippedGpuId:'buffer_m1',starterSelectionCompleted:true},'campaign')`);await shot('aligned-claimed');
  const clickPoint=async(x,y)=>{await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});};
  const equipmentFixture={cryptocurrency:123,ownedGpuIds:['buffer_m1','fusion_e3'],equippedGpuId:'buffer_m1',starterSelectionCompleted:true};
  let equipmentCases=0;
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate(`audit.labFixture(7,${JSON.stringify(equipmentFixture)});document.getElementById('menu-hardware').click();document.querySelector('[data-gpu-id="buffer_m1"]').scrollIntoView({block:'center'})`);
    const before=await evaluate('audit.snapshot()');
    const action=`document.querySelector('[data-gpu-id="buffer_m1"] .hardware-action')`;
    assert.equal(await evaluate(`${action}.getAttribute('aria-label')`),'Unequip Buffer M1');
    if(width===1366)await shot('equipment-installed');
    const position=await evaluate(`(()=>{const r=${action}.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',...position});
    assert.equal(await evaluate(`getComputedStyle(${action},'::after').content`),'"UNEQUIP"');
    await evaluate(`${action}.focus()`);assert.equal(await evaluate(`getComputedStyle(${action},'::after').content`),'"UNEQUIP"');
    if(width===1366)await shot('equipment-unequip-action');
    const heights=await evaluate(`[...document.querySelectorAll('.hardware-card')].map(c=>{const r=c.getBoundingClientRect();return [r.x,r.y,r.width,r.height];})`);
    await clickPoint(position.x,position.y);
    assert.equal((await evaluate('audit.snapshot()')).hardware.equippedGpuId,null);
    assert.equal(await evaluate(`document.getElementById('installed-title').textContent`),'No dedicated GPU installed');
    assert.equal(await evaluate(`${action}.textContent`),'EQUIP');
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.hardware-card')].map(c=>{const r=c.getBoundingClientRect();return [r.x,r.y,r.width,r.height];})`),heights);
    assert.deepEqual((await evaluate('audit.snapshot()')).hardware,{...before.hardware,equippedGpuId:null});
    if(width===1366)await shot('equipment-baseline');
    await reload();await evaluate(`document.getElementById('menu-hardware').click()`);assert.equal((await evaluate('audit.snapshot()')).hardware.equippedGpuId,null);
    await evaluate(`document.querySelector('[data-gpu-id="buffer_m1"] .hardware-inspect').scrollIntoView({block:'center'});document.querySelector('[data-gpu-id="buffer_m1"] .hardware-inspect').click()`);
    const scroll=await evaluate(`document.getElementById('hardware-lab').scrollTop`);
    const dialog=await evaluate(`(()=>{const r=document.getElementById('inspection-shell').getBoundingClientRect();return {width:r.width,x:r.x,y:r.y,height:r.height,centerX:r.x+r.width/2,centerY:r.y+r.height/2,overflow:document.getElementById('inspection-shell').scrollWidth>document.getElementById('inspection-shell').clientWidth};})()`);
    assert.ok(Math.abs(dialog.centerX-width/2)<1);assert.ok(Math.abs(dialog.centerY-height/2)<1);assert.equal(dialog.overflow,false);assert.ok(dialog.height<=height-48);
    if(width===1366){assert.equal(dialog.width,900);await shot('inspection-enlarged-baseline');}
    assert.equal(await evaluate(`document.getElementById('comparison-installed').textContent`),'Installed / Baseline');
    await evaluate(`document.getElementById('inspection-art').click();document.querySelector('.hardware-comparison').click()`);assert.equal(await evaluate(`document.getElementById('hardware-inspection').hidden`),false);
    await evaluate(`document.getElementById('inspection-action').focus();document.getElementById('inspection-action').click()`);
    assert.equal((await evaluate('audit.snapshot()')).hardware.equippedGpuId,'buffer_m1');assert.equal(await evaluate(`document.getElementById('hardware-inspection').hidden`),false);
    assert.equal(await evaluate(`document.getElementById('comparison-installed').textContent`),'Installed / Buffer M1');assert.equal(await evaluate('document.activeElement.id'),'inspection-action');
    if(width===1366)await shot('inspection-enlarged-installed');
    await evaluate(`document.getElementById('inspection-shell').scrollTop=10000`);
    assert.equal(await evaluate(`(()=>{const r=document.getElementById('inspection-close').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;})()`),true);
    // Backdrop must not activate a catalog card beneath it.
    await clickPoint(3,height/2);assert.equal(await evaluate(`document.getElementById('hardware-inspection').hidden`),true);
    assert.equal(await evaluate('document.activeElement.dataset.inspectGpu'),'buffer_m1');assert.equal(await evaluate(`document.getElementById('hardware-lab').scrollTop`),scroll);
    for(const dismissal of ['escape','close']) {
      await evaluate(`document.querySelector('[data-gpu-id="buffer_m1"] .hardware-inspect').click()`);
      if(dismissal==='escape')await press('Escape');else await evaluate(`document.getElementById('inspection-close').click()`);
      assert.equal(await evaluate(`document.getElementById('hardware-inspection').hidden`),true);assert.equal(await evaluate('document.activeElement.dataset.inspectGpu'),'buffer_m1');
    }
    // Emulated touch advertises Unequip without relying on hover.
    await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    assert.equal(await evaluate(`getComputedStyle(${action},'::after').content`),'"UNEQUIP"');
    await call('Emulation.setTouchEmulationEnabled',{enabled:false});
    await evaluate(`audit.failHardware(true);${action}.click()`);assert.equal((await evaluate('audit.snapshot()')).hardware.equippedGpuId,'buffer_m1');assert.match(await evaluate(`document.getElementById('hardware-equipment-error').textContent`),/could not be saved/);await evaluate('audit.failHardware(false)');
    equipmentCases++;
  }
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
  await evaluate(`audit.labFixture(1,${JSON.stringify(equipmentFixture)},'campaign');document.querySelector('[data-level-id="1"]').click();document.getElementById('campaign-deploy').click();audit.sync()`);
  assert.equal((await evaluate('audit.performance()')).bwMax,84);await shot('equipment-buffer-level-1');
  await evaluate(`document.getElementById('btn-pause').click();document.getElementById('pause-campaign').click();document.getElementById('campaign-facility-open').click();document.querySelector('[data-gpu-id="buffer_m1"] .hardware-action').click();document.getElementById('hardware-back').click();document.querySelector('[data-level-id="1"]').click();document.getElementById('campaign-deploy').click();audit.sync()`);
  assert.equal((await evaluate('audit.performance()')).bwMax,80);await shot('equipment-baseline-level-1');
  // Pause cleanup: only the completion action belongs to in-mission developer tools.
  for(const [width,height] of [[1920,1080],[1280,620],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    for(const dev of [false,true]) {
      await evaluate(`audit.dev(${dev});audit.start(1);document.getElementById('btn-pause').click()`);
      assert.equal(await evaluate(`document.getElementById('campaign-reset') || document.getElementById('concept-reset')`),null);
      const visible=await evaluate(`[...document.querySelectorAll('#pause button')].filter(b=>b.getClientRects().length).map(b=>b.id)`);
      assert.deepEqual(visible,['pause-resume','pause-guide','pause-restart','pause-campaign','pause-menu',...(dev?['campaign-test-complete']:[])]);
      assert.equal(await evaluate(`document.getElementById('pause-developer-tools').hidden`),!dev);
      if(!dev){await evaluate(`document.getElementById('campaign-test-complete').focus()`);assert.equal(await evaluate('document.activeElement.id'),'pause-resume');}
      assert.equal(await evaluate(`(()=>{const b=document.querySelector('.pause-box'),r=b.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&b.scrollWidth<=b.clientWidth;})()`),true);
      if(dev){await evaluate(`document.getElementById('campaign-test-complete').focus()`);assert.equal(await evaluate('document.activeElement.id'),'campaign-test-complete');}
      if(width===1920)await shot(dev?'pause-developer':'pause-normal');
    }
  }
  await call('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
  await evaluate(`document.getElementById('pause-menu').click();document.getElementById('menu-play').click();document.getElementById('campaign-menu').click();[...document.querySelectorAll('#context-menu button')].find(b=>b.textContent.startsWith('Dev Mode:')).click();[...document.querySelectorAll('#context-menu button')].find(b=>b.textContent.startsWith('Dev Mode:')).click()`);
  assert.equal(await evaluate(`document.getElementById('menu-dev-resets').hidden`),false);
  await shot('main-menu-developer');
  await evaluate(`document.getElementById('menu-reset-concepts').click()`);assert.equal(await evaluate('audit.snapshot().state'),'dev-reset');
  await evaluate(`document.getElementById('dev-reset-cancel').click()`);assert.equal(await evaluate('audit.snapshot().state'),'menu');
  await evaluate(`document.getElementById('menu-reset-concepts').click();document.getElementById('dev-reset-confirm').click()`);
  assert.deepEqual(await evaluate(`JSON.parse(localStorage.getItem('kd_gpu_concepts_v1')).viewed`),[]);
  console.log('PASS: 6 pause viewport/developer combinations; main-menu reset confirmation and cancellation');
  // Temporary menu visits restore context, while explicit navigation retires it.
  await reload();await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'menu');
  for(const [width,height] of [[1920,1080],[1280,620],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate(`audit.dev(false);audit.labFixture(7,${JSON.stringify(equipmentFixture)},'campaign');document.getElementById('campaign-next').click();document.querySelector('[data-level-id="7"]').click()`);
    if(width===1920)await shot('escape-campaign-before');
    await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'menu');
    assert.equal(await evaluate(`document.getElementById('menu-return-hint').textContent`),'ESC — Return to campaign');
    if(width===1920)await shot('escape-menu-campaign');
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',autoRepeat:true});
    await call('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape'});
    assert.equal(await evaluate('audit.snapshot().state'),'menu');
    await evaluate(`document.getElementById('context-guide').click()`);await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'menu');
    await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'campaign');
    assert.match(await evaluate(`document.getElementById('campaign-sector').textContent`),/02/);
    assert.equal(await evaluate(`document.querySelector('[data-level-id="7"]').getAttribute('aria-pressed') === 'true'`),true);
    await evaluate(`document.getElementById('campaign-hardware').click();document.querySelector('[data-gpu-id="buffer_m1"] .hardware-inspect').scrollIntoView({block:'center'});document.querySelector('[data-gpu-id="buffer_m1"] .hardware-inspect').click()`);
    const labScroll=await evaluate(`document.getElementById('hardware-lab').scrollTop`);
    await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'hardware');
    assert.equal(await evaluate('document.activeElement.dataset.inspectGpu'),'buffer_m1');
    if(width===1920)await shot('escape-lab-before');
    for(const dev of [true,false]) {
      await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'menu');
      await evaluate(`[...document.querySelectorAll('#context-menu button')].find(b=>b.textContent.startsWith('Dev Mode:')).click()`);
      assert.equal(await evaluate(`document.getElementById('menu-dev-resets').hidden`),!dev);
      assert.equal(await evaluate(`document.getElementById('menu-return-hint').textContent`),'ESC — Return to Hardware Lab');
      if(width===1920&&dev)await shot('escape-menu-lab-developer');
      await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'hardware');
      assert.equal(await evaluate(`document.getElementById('hardware-lab').scrollTop`),labScroll);
      assert.equal(await evaluate(`document.getElementById('installed-title').textContent`),'Buffer M1');
      if(width===1920&&dev)await shot('escape-lab-returned');
    }
    await evaluate(`document.getElementById('hardware-back').click()`);assert.equal(await evaluate('audit.snapshot().state'),'campaign');
    assert.match(await evaluate(`document.getElementById('campaign-sector').textContent`),/02/);
    for(let i=0;i<6;i++)await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'campaign');
    await press('Escape');await evaluate(`document.getElementById('menu-hardware').click();document.getElementById('hardware-back').click()`);
    assert.equal(await evaluate(`document.getElementById('menu-return-hint').hidden`),true);await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'menu');
    await evaluate(`audit.start(1)`);await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'paused');await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'play');
    await press('p');assert.equal(await evaluate('audit.snapshot().state'),'paused');await press('p');assert.equal(await evaluate('audit.snapshot().state'),'play');
    await press('Escape');await evaluate(`document.getElementById('pause-menu').click()`);await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'menu');
  }
  console.log('PASS: Escape restoration, Sector 2 selection, Lab origin/scroll, Developer toggles, inspection priority, repeat guard and mission exit across 3 viewports');
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate(`audit.dev(false);audit.labFixture(1);audit.start(1);audit.sync();audit.currencyTokens([5,15,50])`);
    assert.equal(await evaluate(`document.getElementById('crypto-balance').textContent`),'◈ 0');
    assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false);
    if(width===1366){await shot('crypto-level-1-hud');await shot('crypto-denominations');}
    if(width===390)await shot('crypto-narrow');
    const tokenPoint=async(index)=>evaluate(`(()=>{const t=audit.currencyState().tokens[${index}],r=document.getElementById('board').getBoundingClientRect();return {x:r.left+t.x/960*r.width,y:r.top+t.y/440*r.height};})()`);
    const before=await evaluate('audit.currencyState()');
    const p=await tokenPoint(0);
    if(width===390) {
      await call('Emulation.setTouchEmulationEnabled',{enabled:true});
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await call('Emulation.setTouchEmulationEnabled',{enabled:false});
    } else await clickPoint(p.x,p.y);
    await evaluate('audit.currencyTicks(0)');
    const after=await evaluate('audit.currencyState()');assert.equal(after.wallet,5);assert.equal(after.collected,5);assert.equal(after.activeLane,before.activeLane);assert.equal(after.fighters,before.fighters);
    if(width===1366)await shot('crypto-collected-feedback');
    await evaluate(`audit.failHardware(true)`);const p2=await tokenPoint(0);await clickPoint(p2.x,p2.y);
    assert.equal((await evaluate('audit.currencyState()')).wallet,5);assert.equal((await evaluate('audit.currencyState()')).tokens.length,2);
    assert.match(await evaluate(`document.getElementById('crypto-feedback').textContent`),/retry/);
    await evaluate('audit.failHardware(false)');await clickPoint(p2.x,p2.y);assert.equal((await evaluate('audit.currencyState()')).wallet,20);
    await evaluate('audit.currencyTicks(425)');if(width===1366)await shot('crypto-expiring');
    await press('Escape');const frozen=await evaluate('audit.currencyState().tokens[0].age');await evaluate('audit.currencyTicks(100)');assert.equal(await evaluate('audit.currencyState().tokens[0].age'),frozen);await press('Escape');
    await evaluate('audit.currencyEnd(true)');assert.equal(await evaluate('audit.currencyState().state'),'collection');
    const final=await tokenPoint(0);await clickPoint(final.x,final.y);
    assert.equal(await evaluate('audit.currencyState().state'),'victory');assert.equal(await evaluate('audit.currencyState().wallet'),70);
    assert.match(await evaluate(`document.getElementById('modal-summary').textContent`),/Crypto collected: \+◈ 70/);
    if(width===1366)await shot('crypto-victory');
    await evaluate(`audit.start(1);audit.currencyTokens([15])`);const defeat=await tokenPoint(0);await clickPoint(defeat.x,defeat.y);await evaluate('audit.currencyEnd(false)');
    assert.match(await evaluate(`document.getElementById('modal-summary').textContent`),/Crypto collected: \+◈ 15/);
    assert.match(await evaluate(`document.getElementById('modal-summary').textContent`),/Balance: ◈ 85/);
    if(width===1366)await shot('crypto-defeat');
    await evaluate(`document.getElementById('btn-modal-menu').click();document.getElementById('menu-hardware').click()`);
    assert.equal(await evaluate(`document.getElementById('hardware-balance').textContent`),'85');if(width===1366)await shot('crypto-lab-earned');
    for(const dev of [true,false]) {
      await press('Escape');await evaluate(`[...document.querySelectorAll('#context-menu button')].find(b=>b.textContent.startsWith('Dev Mode:')).click()`);await press('Escape');
      assert.equal(await evaluate(`document.getElementById('hardware-balance').textContent`),dev?'∞':'85');assert.equal(await evaluate('audit.currencyState().wallet'),85);
      if(width===1366)await shot(dev?'crypto-lab-unlimited':'crypto-lab-restored');
    }
    await reload();assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,85);
  }
  console.log('PASS: currency HUD, scaled collection input, failed-save retry, expiry warning, pause, victory/defeat earnings, reload and developer wallet display across 3 viewports');
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate(`audit.dev(false);audit.labFixture(7);audit.start(1);audit.currencyTokens([5]);audit.currencyTicks(12)`);
    const g=(await evaluate('audit.currencyGeometry()'))[0];assert.ok(Math.abs(g.halfHitbox-26.95)<.001);
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:g.x,y:g.y});assert.equal(await evaluate(`getComputedStyle(document.getElementById('board')).cursor`),'pointer');
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:g.x+g.halfHitbox+1,y:g.y});assert.notEqual(await evaluate(`getComputedStyle(document.getElementById('board')).cursor`),'pointer');
    await clickPoint(g.x+g.halfHitbox+1,g.y);assert.equal(await evaluate('audit.currencyState().wallet'),0);
    if(width===1366)await shot('polish-token-before');
    await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    await evaluate('audit.effectClock(true)');
    await clickPoint(g.x+g.halfHitbox-.5,g.y+g.halfHitbox-.5);
    await evaluate('audit.currencyTicks(0)');
    assert.equal(await evaluate(`document.querySelectorAll('.crypto-transfer').length`),1);
    assert.equal(await evaluate(`document.querySelectorAll('.crypto-spark').length`),6);
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.crypto-transfer')).animationDuration`),'0.5s');
    assert.equal(await evaluate('audit.currencyState().wallet'),5);assert.equal(await evaluate('audit.currencyState().tokens.length'),0);
    assert.equal(await evaluate(`document.getElementById('crypto-feedback').textContent`),'');
    assert.equal(await evaluate(`getComputedStyle(document.getElementById('crypto-effects')).pointerEvents`),'none');
    const destination=await evaluate(`(()=>{const e=document.querySelector('.crypto-collection'),w=document.getElementById('crypto-balance').getBoundingClientRect();return {x:parseFloat(e.style.left)+parseFloat(e.style.getPropertyValue('--dx')),y:parseFloat(e.style.top)+parseFloat(e.style.getPropertyValue('--dy')),wx:w.left+w.width/2,wy:w.top+w.height/2};})()`);
    assert.ok(Math.abs(destination.x-destination.wx)<1&&Math.abs(destination.y-destination.wy)<1);
    if(width===1366){await evaluate('audit.effectFrame(120)');await shot('polish-floating-amount');await evaluate('audit.effectFrame(260)');await shot('polish-transfer');}
    await evaluate(`audit.effectAdvance(500);document.getElementById('crypto-balance').getAnimations().forEach(a=>{a.pause();a.currentTime=100;})`);
    assert.equal(await evaluate(`document.getElementById('crypto-balance').classList.contains('crypto-wallet-pulse')`),true);
    if(width===1366)await shot('polish-wallet-highlight');
    await evaluate('audit.effectClock(false)');
    await evaluate(`document.getElementById('btn-pause').click();document.getElementById('pause-campaign').click()`);
    assert.equal(await evaluate(`document.getElementById('crypto-effects').childElementCount`),0);
    assert.equal(await evaluate(`document.getElementById('campaign-balance').textContent`),'◈ 5');
    if(width===1366)await shot('polish-campaign-sector-1');if(width===390)await shot('polish-campaign-narrow');
    await evaluate(`document.getElementById('campaign-next').click()`);assert.equal(await evaluate(`document.getElementById('campaign-balance').textContent`),'◈ 5');
    if(width===1366)await shot('polish-campaign-sector-2');
    const header=await evaluate(`(()=>{const w=document.querySelector('.campaign-wallet').getBoundingClientRect(),b=document.getElementById('campaign-menu').getBoundingClientRect(),t=document.getElementById('campaign-title').getBoundingClientRect();return {overflow:document.getElementById('campaign').scrollWidth>innerWidth,overlap:!(w.right<=b.left||w.left>=b.right||w.bottom<=b.top||w.top>=b.bottom),titleOverlap:!(w.right<=t.left||w.left>=t.right||w.bottom<=t.top||w.top>=t.bottom)};})()`);
    assert.deepEqual(header,{overflow:false,overlap:false,titleOverlap:false});
    for(const dev of [true,false]){await press('Escape');await evaluate(`[...document.querySelectorAll('#context-menu button')].find(b=>b.textContent.startsWith('Dev Mode:')).click()`);await press('Escape');assert.equal(await evaluate(`document.getElementById('campaign-balance').textContent`),dev?'◈ ∞':'◈ 5');if(width===1366&&dev)await shot('polish-campaign-unlimited');}
    await evaluate(`audit.start(1);audit.currencyTokens([15])`);const t=(await evaluate('audit.currencyGeometry()'))[0];await clickPoint(t.x,t.y);
    await evaluate(`audit.currencyEnd(true)`);if(width===1366)await shot('polish-victory');
    assert.match(await evaluate(`document.getElementById('modal-summary').textContent`),/Crypto collected: \+◈ 15.*Balance: ◈ 20/);
    await evaluate(`audit.start(1);audit.currencyEnd(false)`);if(width===1366)await shot('polish-defeat');
    assert.match(await evaluate(`document.getElementById('modal-summary').textContent`),/Crypto collected: \+◈ 0.*Balance: ◈ 20/);
  }
  await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await evaluate(`audit.start(1);audit.currencyTokens([5])`);const reduced=(await evaluate('audit.currencyGeometry()'))[0];await clickPoint(reduced.x,reduced.y);
  assert.equal(await evaluate(`document.querySelectorAll('.crypto-transfer,.crypto-spark').length`),0);
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.crypto-floating-amount')).animationName`),'none');
  await evaluate(`document.getElementById('btn-pause').click();document.getElementById('pause-restart').click()`);assert.equal(await evaluate(`document.getElementById('crypto-effects').childElementCount`),0);
  await call('Emulation.setEmulatedMedia',{features:[]});
  console.log('PASS: precise crypto hitboxes, pointer cursor, immediate save, transfer endpoints, wallet pulse, campaign header and results across 3 viewports; reduced motion and cleanup');
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    const fixture={cryptocurrency:700,ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true};
    await evaluate(`audit.dev(false);audit.labFixture(7,${JSON.stringify(fixture)});document.getElementById('menu-hardware').click();document.querySelector('[data-gpu-id="buffer_m1"]').scrollIntoView({block:'center'})`);
    const action=`document.querySelector('[data-gpu-id="buffer_m1"] .hardware-action')`;
    const cards=()=>evaluate(`[...document.querySelectorAll('.hardware-card')].map(c=>{const r=c.getBoundingClientRect();return [c.dataset.gpuId,r.x,r.y,r.width,r.height];})`);
    const beforeCards=await cards(),beforeScroll=await evaluate(`document.getElementById('hardware-lab').scrollTop`);
    assert.equal(await evaluate(`${action}.disabled`),false);if(width===1366)await shot('purchase-affordable');
    for(const cancel of ['button','escape','backdrop']) {
      await evaluate(`${action}.click()`);assert.equal(await evaluate('document.activeElement.id'),'purchase-cancel');
      await press('Tab');assert.equal(await evaluate('document.activeElement.id'),'purchase-confirm');await press('Tab');assert.equal(await evaluate('document.activeElement.id'),'purchase-cancel');
      if(cancel==='button')await evaluate(`document.getElementById('purchase-cancel').click()`);else if(cancel==='escape')await press('Escape');else await clickPoint(2,2);
      assert.equal(await evaluate(`document.getElementById('hardware-purchase').hidden`),true);assert.equal(await evaluate(`document.activeElement.closest('.hardware-card').dataset.gpuId`),'buffer_m1');
      assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,700);
    }
    await evaluate(`${action}.click()`);
    const dialog=await evaluate(`(()=>{const e=document.querySelector('.purchase-shell'),r=e.getBoundingClientRect();return {cx:r.x+r.width/2,cy:r.y+r.height/2,overflow:e.scrollWidth>e.clientWidth,button:document.getElementById('purchase-confirm').getBoundingClientRect().bottom};})()`);
    assert.ok(Math.abs(dialog.cx-width/2)<1&&Math.abs(dialog.cy-height/2)<1);assert.equal(dialog.overflow,false);assert.ok(dialog.button<=height);
    assert.deepEqual(await evaluate(`['purchase-current','purchase-price','purchase-remaining'].map(id=>document.getElementById(id).textContent)`),['◈ 700','◈ 30','◈ 670']);
    if(width===1366)await shot('purchase-confirmation');if(width===390)await shot('purchase-confirmation-narrow');
    if(width===390) {
      const p=await evaluate(`(()=>{const r=document.getElementById('purchase-confirm').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
      await call('Emulation.setTouchEmulationEnabled',{enabled:true});await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await call('Emulation.setTouchEmulationEnabled',{enabled:false});
    }else{await press('Tab');await press('Enter');}
    await evaluate(`document.getElementById('purchase-confirm').click()`);
    const bought=(await evaluate('audit.snapshot()')).hardware;assert.equal(bought.cryptocurrency,670);assert.equal(bought.equippedGpuId,'vector_g1');assert.equal(bought.ownedGpuIds.length,2);
    assert.equal(await evaluate(`document.getElementById('hardware-count').textContent`),'2 / 9 OWNED');assert.equal(await evaluate(`${action}.textContent`),'EQUIP');
    assert.deepEqual(await cards(),beforeCards);assert.equal(await evaluate(`document.getElementById('hardware-lab').scrollTop`),beforeScroll);
    if(width===1366)await shot('purchase-success');
    await evaluate(`${action}.click()`);assert.equal((await evaluate('audit.snapshot()')).hardware.equippedGpuId,'buffer_m1');if(width===1366)await shot('purchase-equipped');
    await evaluate(`document.querySelector('[data-gpu-id="fusion_e1"] .hardware-inspect').click();document.getElementById('inspection-action').click()`);
    await press('Escape');assert.equal(await evaluate(`document.getElementById('hardware-inspection').hidden`),false);assert.equal(await evaluate('document.activeElement.id'),'inspection-action');
    await evaluate(`document.getElementById('inspection-action').click();audit.failHardware(true);document.getElementById('purchase-confirm').click()`);
    assert.match(await evaluate(`document.getElementById('purchase-error').textContent`),/unchanged.*retry/);assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,670);
    await evaluate(`audit.failHardware(false);document.getElementById('purchase-confirm').click()`);
    assert.equal(await evaluate(`document.getElementById('hardware-inspection').hidden`),false);assert.equal(await evaluate(`document.getElementById('inspection-action').textContent`),'EQUIP');
    assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,640);assert.equal((await evaluate('audit.snapshot()')).hardware.equippedGpuId,'buffer_m1');
    await reload();assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,640);assert.equal((await evaluate('audit.snapshot()')).hardware.ownedGpuIds.length,3);
    await evaluate(`audit.labFixture(3,{cryptocurrency:250,ownedGpuIds:['vector_g1'],starterSelectionCompleted:true});document.getElementById('menu-hardware').click();document.querySelector('[data-gpu-id="vector_g2"]').scrollIntoView({block:'center'})`);
    assert.equal(await evaluate(`document.querySelector('[data-gpu-id="vector_g2"] .hardware-action').disabled`),false);assert.equal(await evaluate(`document.querySelector('[data-gpu-id="vector_g3"] .hardware-action').disabled`),true);if(width===1366)await shot('purchase-generation-2');
    await evaluate(`audit.labFixture(7,{cryptocurrency:650,ownedGpuIds:['vector_g1'],starterSelectionCompleted:true});document.getElementById('menu-hardware').click();document.querySelector('[data-gpu-id="vector_g3"]').scrollIntoView({block:'center'})`);
    if(width===1366)await shot('purchase-generation-3');
    await evaluate(`audit.labFixture(7,{cryptocurrency:0,ownedGpuIds:['vector_g1'],starterSelectionCompleted:true});document.getElementById('menu-hardware').click();document.querySelector('[data-gpu-id="buffer_m1"]').scrollIntoView({block:'center'})`);
    assert.equal(await evaluate(`${action}.disabled`),true);assert.match(await evaluate(`${action}.title`),/Insufficient/);if(width===1366)await shot('purchase-insufficient');
    await press('Escape');await evaluate(`[...document.querySelectorAll('#context-menu button')].find(b=>b.textContent.startsWith('Dev Mode:')).click()`);await press('Escape');
    for(const id of ['vector_g2','vector_g3']){
      await evaluate(`document.querySelector('[data-gpu-id="${id}"] .hardware-action').click()`);assert.equal(await evaluate(`document.getElementById('purchase-remaining').textContent`),'◈ ∞');
      if(width===1366&&id==='vector_g3')await shot('purchase-developer-confirmation');await evaluate(`document.getElementById('purchase-confirm').click()`);
    }
    assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,0);assert.equal((await evaluate('audit.snapshot()')).hardware.ownedGpuIds.length,3);
    if(width===1366)await shot('purchase-developer-owned');
    await press('Escape');await evaluate(`[...document.querySelectorAll('#context-menu button')].find(b=>b.textContent.startsWith('Dev Mode:')).click()`);await press('Escape');
    assert.equal(await evaluate(`document.getElementById('hardware-balance').textContent`),'0');if(width===1366)await shot('purchase-wallet-restored');
  }
  console.log('PASS: GPU purchase confirmation, three cancellation methods, keyboard/touch, stable card rectangles, storage retry, inspection integration, persistence, availability and unlimited spending across 3 viewports');
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    await evaluate(`audit.dev(false);audit.labFixture(1,{cryptocurrency:75,ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true});document.getElementById('menu-hardware').click()`);
    assert.equal(await evaluate(`document.getElementById('integrated-status').disabled`),false);
    await shot('ig-unowned-'+width);
    await evaluate(`document.getElementById('integrated-status').click()`);await shot('ig-confirmation-'+width);
    assert.deepEqual(await evaluate(`['purchase-current','purchase-price','purchase-remaining'].map(id=>document.getElementById(id).textContent)`),['◈ 75','◈ 75','◈ 0']);
    await evaluate(`document.getElementById('purchase-confirm').click()`);
    assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,0);
    assert.equal(await evaluate(`document.getElementById('integrated-status').textContent`),'INSTALLED');
    assert.equal(await evaluate(`document.querySelectorAll('.hardware-card').length`),9);
    assert.equal(await evaluate(`document.documentElement.scrollWidth>innerWidth`),false);
    await shot('ig-installed-'+width);
    await evaluate('audit.igStart(1)');assert.equal((await evaluate('audit.igState()')).guards.length,1);await shot('ig-ready-one-'+width);
    await evaluate('audit.igStart(3)');assert.equal((await evaluate('audit.igState()')).guards.length,5);await shot('ig-ready-five-'+width);
    await evaluate('audit.igTrigger()');let ig=await evaluate('audit.igState()');assert.equal(ig.guards[0].state,'sweeping');assert.equal(ig.cpu,100);assert.equal(ig.queued,1);await shot('ig-activation-'+width);
    await evaluate('audit.currencyTicks(30)');await shot('ig-moving-'+width);
    const movingState=await evaluate('audit.igState()');
    await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await evaluate('audit.currencyTicks(0)');assert.deepEqual(await evaluate('audit.igState()'),movingState);await shot('ig-reduced-motion-'+width);
    await press('Escape');await evaluate('audit.currencyTicks(20)');assert.deepEqual(await evaluate('audit.igState()'),movingState);await press('Escape');
    await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    await evaluate('audit.currencyTicks(20)');ig=await evaluate('audit.igState()');assert.equal(ig.enemies.length,1);await shot('ig-contact-'+width);
    await evaluate('audit.currencyTicks(130)');ig=await evaluate('audit.igState()');assert.equal(ig.guards[0].state,'spent');assert.equal(ig.queued,0);await shot('ig-spent-'+width);
    await evaluate('audit.currencyTicks(80)');await shot('ig-new-enemies-'+width);
    await press('Escape');await evaluate(`document.getElementById('pause-restart').click()`);ig=await evaluate('audit.igState()');assert.equal(ig.guards.filter(s=>s.state==='ready').length,5);await shot('ig-restored-'+width);
  }
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate(`audit.dev(false);audit.labFixture(1,{cryptocurrency:74,ownedGpuIds:['vector_g1'],starterSelectionCompleted:true});document.getElementById('menu-hardware').click()`);
    assert.equal(await evaluate(`document.getElementById('integrated-status').disabled`),true);await shot('ig-price-unaffordable-'+width);
    await evaluate(`audit.labFixture(1,{cryptocurrency:100,ownedGpuIds:['vector_g1'],starterSelectionCompleted:true});document.getElementById('menu-hardware').click();document.getElementById('integrated-status').click()`);
    assert.deepEqual(await evaluate(`['purchase-current','purchase-price','purchase-remaining'].map(id=>document.getElementById(id).textContent)`),['◈ 100','◈ 75','◈ 25']);await shot('ig-price-100-confirmation-'+width);
    await press('Escape');assert.equal(await evaluate('document.activeElement.id'),'integrated-status');assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,100);
    await evaluate(`audit.dev(true);audit.labFixture(1,{cryptocurrency:100,ownedGpuIds:['vector_g1'],starterSelectionCompleted:true});document.getElementById('menu-hardware').click();document.getElementById('integrated-status').click()`);
    assert.deepEqual(await evaluate(`['purchase-current','purchase-price','purchase-remaining'].map(id=>document.getElementById(id).textContent)`),['◈ ∞','◈ 75 / DEV: NO DEDUCTION','◈ ∞']);await shot('ig-price-developer-'+width);
    await evaluate(`document.getElementById('purchase-confirm').click()`);assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,100);assert.equal((await evaluate('audit.snapshot()')).hardware.integratedGraphicsOwned,true);
    await evaluate('audit.dev(false)');
  }
  console.log('PASS: Integrated Graphics purchase, 1/5 lanes, physical contact, deferred spawning, spent sockets and restart across 3 viewports, reduced-motion rendering and pause invariance; 36 screenshots');
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    for(const [level,hp,damage] of [[1,300,12],[4,300*(1.15*1.2),12*1.1],[8,300*(1.35*1.4),12*1.2]]) {
      await evaluate(`audit.dev(false);audit.labFixture(7,{ownedGpuIds:['vector_g1'],equippedGpuId:'vector_g1',starterSelectionCompleted:true,integratedGraphicsOwned:true})`);
      const scenario=await evaluate(`audit.scalingScenario(${level})`);assert.deepEqual(scenario,{hp,dmg:damage,fighters:1});
      assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);await shot('scaling-'+level+'-'+width);
      assert.equal(await evaluate('audit.scalingLayer()'),'1080p');await shot('scaling-layer-'+level+'-'+width);
      await press('Escape');const before=await evaluate('audit.snapshot().frame');await evaluate('audit.currencyTicks(30)');assert.equal(await evaluate('audit.snapshot().frame'),before);await press('Escape');
      await evaluate(`document.getElementById('btn-help').click()`);assert.equal(await evaluate('audit.snapshot().state'),'guide');await evaluate('audit.currencyTicks(30)');assert.equal(await evaluate('audit.snapshot().frame'),before);await press('Escape');
      await evaluate(`audit.igStart(${level});audit.igTrigger();audit.currencyTicks(180)`);assert.equal((await evaluate('audit.igState()')).guards[0].state,'spent');
      await press('Escape');await evaluate(`document.getElementById('pause-restart').click()`);assert.ok((await evaluate('audit.igState()')).guards.every(s=>s.state==='ready'));
      await evaluate('audit.labFixture(7)');assert.equal((await evaluate('audit.igState()')).guards.length,0);
    }
  }
  console.log('PASS: fixed workload scaling, layer visuals, deployment, pause/guide, safeguard, restart and exit across Levels 1/4/8 at 3 viewports');
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate('audit.dev(false);audit.socketStart(true)');await shot('sockets-hidden-'+width);
    await evaluate("audit.socketLabel();audit.socketMode('empty')");let sockets=await evaluate('audit.socketInfo()');assert.equal(sockets.length,15);await shot('sockets-empty-ig-'+width);
    const original=sockets.map(({cx,cy,...s})=>s);await evaluate("audit.socketMode('placement')");await shot('sockets-valid-'+width);
    await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:sockets[0].cx,y:sockets[0].cy});await evaluate('audit.socketDraw()');assert.equal(await evaluate(`document.getElementById('board').style.cursor`),'pointer');await shot('sockets-hover-'+width);
    const before=await evaluate('audit.snapshot()');
    if(width===390){await call('Emulation.setTouchEmulationEnabled',{enabled:true});await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sockets[0].cx,y:sockets[0].cy}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await call('Emulation.setTouchEmulationEnabled',{enabled:false});}
    else await clickPoint(sockets[0].cx,sockets[0].cy);
    await evaluate('audit.socketDraw()');assert.equal((await evaluate('audit.socketInfo()'))[0].entityId,'TEST-1');await shot('sockets-occupied-'+width);
    await clickPoint(sockets[0].cx,sockets[0].cy);assert.equal((await evaluate('audit.socketInfo()'))[0].entityId,'TEST-1');
    await clickPoint(sockets[4].cx,sockets[4].cy);await evaluate('audit.socketDraw()');await shot('sockets-mixed-'+width);
    const after=await evaluate('audit.snapshot()');assert.equal(after.flops,before.flops);assert.deepEqual(after.hardware,before.hardware);
    const saved=await evaluate('audit.socketInfo().map(({cx,cy,...s})=>s)');await call('Emulation.setDeviceMetricsOverride',{width:width+20,height,deviceScaleFactor:1,mobile:false});assert.deepEqual(await evaluate('audit.socketInfo().map(({cx,cy,...s})=>s)'),saved);await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    // Use real collection routing for a token overlapping an otherwise available socket.
    const tokenPoint=await evaluate('audit.socketToken()');await clickPoint(tokenPoint.x,tokenPoint.y);
    assert.equal((await evaluate('audit.socketInfo()'))[8].entityId,null);assert.equal((await evaluate('audit.currencyState()')).tokens.length,0);
    assert.equal((await evaluate('audit.snapshot()')).hardware.cryptocurrency,before.hardware.cryptocurrency+5);
    await evaluate('audit.socketStart(false);audit.socketMode("empty")');assert.deepEqual(await evaluate('audit.socketInfo().map(({cx,cy,...s})=>s)'),original);await shot('sockets-empty-no-ig-'+width);
    await evaluate('audit.sync();audit.currencyTicks(70);audit.socketDraw()');await shot('sockets-mobile-traverse-'+width);
    assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);await evaluate(`document.getElementById('socket-test-label').remove()`);
  }
  console.log('PASS: hidden installation foundation, 15 compact sockets, mouse/touch reservation, occupancy, resize identity and unchanged resources at 3 viewports');
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate('audit.dev(false);audit.generatorReward()');assert.equal(await evaluate(`document.getElementById('reward-name').textContent`),'COMPUTE GENERATOR');await shot('generator-unlock-'+width);
    await evaluate('audit.generatorStart()');assert.deepEqual(await evaluate(`[...document.querySelectorAll('#tier-cards [data-unit-id]')].map(e=>e.dataset.unitId)`),['scalar-core','rapid-core','vram-bulwark','raster-bomber','ray-core','compute-generator']);await shot('generator-roster-'+width);
    await evaluate(`document.querySelector('[data-unit-id="compute-generator"]').scrollIntoView({block:'center'})`);
    const card=await evaluate(`(()=>{const r=document.querySelector('[data-unit-id="compute-generator"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);await clickPoint(card.x,card.y);
    await evaluate(`document.getElementById('board').scrollIntoView({block:'center'});audit.currencyTicks(0)`);assert.equal((await evaluate('audit.generatorStatus()')).selected,'compute-generator');assert.equal(await evaluate(`document.getElementById('btn-dispatch').disabled`),true);await shot('generator-selected-'+width);
    const slots=await evaluate('audit.socketInfo()');const before=await evaluate('audit.generatorStatus()');
    if(width===390){await call('Emulation.setTouchEmulationEnabled',{enabled:true});await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:slots[0].cx,y:slots[0].cy}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await call('Emulation.setTouchEmulationEnabled',{enabled:false});}else await clickPoint(slots[0].cx,slots[0].cy);
    await evaluate('audit.currencyTicks(0)');let status=await evaluate('audit.generatorStatus()');assert.equal(status.entities.length,1);assert.equal(status.flops,before.flops-50);assert.equal(status.bw,12);await shot('generator-installed-'+width);
    await clickPoint(slots[0].cx,slots[0].cy);assert.equal((await evaluate('audit.generatorStatus()')).entities.length,1);await shot('generator-occupied-'+width);
    await clickPoint(slots[1].cx,slots[1].cy);await clickPoint(slots[2].cx,slots[2].cy);await evaluate('audit.currencyTicks(0)');assert.equal((await evaluate('audit.generatorStatus()')).entities.length,3);await shot('generator-three-'+width);
    const incomeBefore=await evaluate('audit.generatorStatus()');await evaluate('audit.generatorAdvance(3000)');status=await evaluate('audit.generatorStatus()');assert.equal(status.flops,incomeBefore.flops+20);assert.equal(status.crypto,incomeBefore.crypto);await shot('generator-income-'+width);
    await press('Escape');const paused=await evaluate('audit.generatorStatus().flops');await evaluate('audit.generatorAdvance(60000)');assert.equal(await evaluate('audit.generatorStatus().flops'),paused);await press('Escape');
    await evaluate('audit.generatorDestroy()');assert.equal((await evaluate('audit.generatorStatus()')).entities.length,2);assert.equal((await evaluate('audit.socketInfo()'))[2].entityId,null);await shot('generator-destroyed-'+width);await clickPoint(slots[2].cx,slots[2].cy);assert.equal((await evaluate('audit.generatorStatus()')).entities.length,3);await evaluate('audit.currencyTicks(0)');await shot('generator-reused-'+width);
    await evaluate(`document.querySelector('[data-unit-id="scalar-core"]').click()`);assert.equal(await evaluate(`document.getElementById('btn-dispatch').disabled`),false);await evaluate('audit.sync()');assert.equal((await evaluate('audit.generatorStatus()')).entities.length,3);
    assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
  }
  console.log('PASS: Generator unlock, six-card roster, mouse/touch installation, occupied rejection, additive income, pause, destruction/reuse and mobile selection at 3 viewports');
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate('audit.dev(false);audit.turretReward()');assert.equal(await evaluate(`document.getElementById('reward-name').textContent`),'COMPUTE TURRET');await shot('turret-unlock-'+width);
    const selectStationary=async(id)=>{
      await evaluate(`document.querySelector('[data-unit-id="${id}"]').scrollIntoView({block:'center'})`);
      const pos=await evaluate(`(()=>{const r=document.querySelector('[data-unit-id="${id}"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,scrollY};})()`);
      await clickPoint(pos.x,pos.y);assert.equal(await evaluate('scrollY'),pos.scrollY);
      assert.equal((await evaluate('audit.generatorStatus()')).selected,id);
      await evaluate(`document.getElementById('board').scrollIntoView({block:'center'});audit.currencyTicks(0)`);
    };
    for(const mix of [['compute-generator','compute-generator','compute-generator'],['compute-generator','compute-generator','compute-turret'],['compute-generator','compute-turret','compute-turret'],['compute-turret','compute-turret','compute-turret']]){
      await evaluate('audit.turretStart()');assert.deepEqual(await evaluate(`[...document.querySelectorAll('#tier-cards [data-unit-id]')].map(e=>e.dataset.unitId)`),['scalar-core','rapid-core','vram-bulwark','raster-bomber','ray-core','compute-generator','compute-turret']);
      if(mix[0]==='compute-turret'){
        await evaluate(`document.querySelector('[data-unit-id="compute-generator"]').focus()`);await press('Tab');assert.equal(await evaluate('document.activeElement.dataset.unitId'),'compute-turret');await shot('turret-roster-'+width);
      }
      for(let i=0;i<3;i++){
        await selectStationary(mix[i]);if(i===0&&mix[0]==='compute-turret')await shot('turret-selected-'+width);
        const slots=await evaluate('audit.socketInfo()');
        if(width===390&&i===0){await call('Emulation.setTouchEmulationEnabled',{enabled:true});await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:slots[i].cx,y:slots[i].cy}]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await new Promise(resolve=>setTimeout(resolve,350));await call('Emulation.setTouchEmulationEnabled',{enabled:false});}else await clickPoint(slots[i].cx,slots[i].cy);
        // Chromium may dispatch the compatibility click after touchEnd resolves.
        if(width===390&&i===0)for(let attempt=0;attempt<10;attempt++){if((await evaluate('audit.generatorStatus()')).entities.length===i+1)break;await new Promise(resolve=>setTimeout(resolve,50));}
        assert.equal((await evaluate('audit.generatorStatus()')).entities.length,i+1,JSON.stringify({width,mix,i,status:await evaluate('audit.generatorStatus()')}));await evaluate('audit.currencyTicks(0)');if(i===0&&mix[0]==='compute-turret')await shot('turret-installed-'+width);
      }
      const count=mix.filter(id=>id==='compute-turret').length;await shot('stationary-'+count+'-turrets-'+width);
      const slots=await evaluate('audit.socketInfo()'),before=await evaluate('audit.generatorStatus()');await clickPoint(slots[0].cx,slots[0].cy);assert.deepEqual(await evaluate('audit.generatorStatus()'),before);await shot('turret-occupied-'+count+'-'+width);
      if(count===3){
        const attack=await evaluate('audit.turretAttack()');assert.equal(attack.after,attack.hp-attack.damage);assert.equal(attack.x,234);await shot('turret-attack-'+width);
        await evaluate('audit.generatorDestroy()');assert.equal((await evaluate('audit.generatorStatus()')).entities.length,2);await shot('turret-destroyed-'+width);
        await selectStationary('compute-generator');const reuse=(await evaluate('audit.socketInfo()'))[2];await clickPoint(reuse.cx,reuse.cy);assert.equal((await evaluate('audit.generatorStatus()')).entities.length,3);await evaluate('audit.currencyTicks(0)');await shot('turret-replaced-generator-'+width);
      }
      assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
    }
  }
  console.log('PASS: Turret reward, seven-card roster/keyboard reachability, stable selection scroll, mouse/touch placement, four mixed configurations, occupied rejection, combat and Generator replacement at 3 viewports');
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]){
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate(`audit.labFixture(10,{},'campaign')`);
    assert.equal(await evaluate(`getComputedStyle(document.getElementById('facility-circuit')).display`),'block');await shot('freeze-sector1-'+width);
    await evaluate(`document.getElementById('campaign-next').click()`);
    assert.equal(await evaluate(`getComputedStyle(document.getElementById('facility-circuit')).display`),'none');
    assert.equal(await evaluate(`document.querySelectorAll('#campaign-nodes .campaign-node').length`),5);
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-level-id="7"]'),'::before').content`),'""');await shot('freeze-sector2-'+width);
    const models=[null,...await evaluate('audit.catalog().map(g=>g.id)')];
    for(const id of models){
      await evaluate(`audit.labFixture(10,${JSON.stringify({ownedGpuIds:[],starterSelectionCompleted:true,integratedGraphicsOwned:true})});`);
      if(id)await evaluate(`audit.equipFixture('${id}')`);
      await evaluate(`audit.start(${id?9:1});document.getElementById('board').scrollIntoView({block:'center'})`);
      assert.equal(await evaluate(`document.getElementById('motherboard-hardware').dataset.gpuId`),id||'baseline');
      assert.equal((await evaluate('audit.performance()')).hardware.id,id);
      const fit=await evaluate(`(()=>{const b=document.getElementById('board').getBoundingClientRect(),a=document.getElementById('motherboard-hardware').getBoundingClientRect();return {inside:a.left>=b.left+8*b.width/960&&a.right<=b.left+88*b.width/960&&a.top>=b.top&&a.bottom<=b.bottom,pointer:getComputedStyle(document.getElementById('motherboard-hardware')).pointerEvents};})()`);assert.equal(fit.inside,true);assert.equal(fit.pointer,'none');
      await shot('freeze-gpu-'+(id||'baseline')+'-'+width);
    }
    await evaluate('audit.turretStart()');await evaluate(`document.querySelector('[data-unit-id="compute-generator"]').click();document.getElementById('board').scrollIntoView({block:'center'})`);let s=(await evaluate('audit.socketInfo()'))[0];await clickPoint(s.cx,s.cy);
    await evaluate(`document.querySelector('[data-unit-id="compute-turret"]').click()`);s=(await evaluate('audit.socketInfo()'))[1];await clickPoint(s.cx,s.cy);await evaluate('audit.currencyTicks(0)');assert.equal((await evaluate('audit.generatorStatus()')).entities.length,2);await shot('freeze-gpu-stationary-'+width);
  }
  console.log('PASS: real Sector 1/2 SVG visibility, retained progression paths, baseline and nine shared GPU artworks within unchanged panel, snapshot IDs and IG/stationary coexistence at 3 viewports');
  stationaryTestBuild=false;await call('Page.reload',{ignoreCache:true});
  for(let i=0;i<100;i++){if(await evaluate('!!window.audit'))break;await new Promise(r=>setTimeout(r,50));}
  for(const [width,height] of [[1366,900],[1024,640],[390,700]]){
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    for(const id of [null,...await evaluate('audit.catalog().map(g=>g.id)')]){
      const fixture={ownedGpuIds:id?[id]:[],equippedGpuId:id,starterSelectionCompleted:!!id,integratedGraphicsOwned:!!id};
      await evaluate(`audit.labFixture(10,${JSON.stringify(fixture)});audit.dev(false);audit.start(${id?9:1});document.getElementById('board').scrollIntoView({block:'center'})`);
      assert.equal((await evaluate('audit.socketInfo()')).length,0);assert.equal(await evaluate(`document.querySelectorAll('#tier-cards [data-unit-id^="compute-"]').length`),0);
      assert.equal(await evaluate(`document.getElementById('motherboard-hardware').dataset.gpuId`),id||'baseline');
      await new Promise(r=>setTimeout(r,60));
      if(id){
        const comparison=await evaluate(`(()=>{const lab=document.createElement('div');lab.innerHTML=audit.labArtwork('${id}');const field=document.getElementById('motherboard-hardware-art');const fans=[...field.querySelectorAll('circle[r="5"]')];const bounds=field.getBoundingClientRect();return {lab:lab.querySelectorAll('circle[r="5"]').length,field:fans.length,circular:fans.every(f=>{const r=f.getBoundingClientRect();return Math.abs(r.width-r.height)<.1&&r.left>=bounds.left&&r.right<=bounds.right&&r.top>=bounds.top&&r.bottom<=bounds.bottom;})};})()`);
        assert.equal(comparison.field,comparison.lab);assert.equal(comparison.circular,true);console.log('FAN_COMPARISON '+JSON.stringify({id,width,...comparison}));
      }
      await shot('suspended-'+(id||'baseline')+'-'+width);
    }
    for(const level of [7,9]){
      await evaluate(`audit.start(${level});document.getElementById('board').scrollIntoView({block:'center'})`);
      assert.equal(await evaluate(`document.querySelectorAll('#tier-cards .unit-card').length`),5);assert.equal((await evaluate('audit.socketInfo()')).length,0);
      assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
      if(width>=1000){assert.equal(await evaluate(`document.getElementById('deck').getBoundingClientRect().bottom<=innerHeight`),true);assert.equal(await evaluate(`document.getElementById('tier-cards').scrollHeight>document.getElementById('tier-cards').clientHeight+1`),false);}
      await shot('suspended-level-'+level+'-'+width);
      await evaluate(`document.getElementById('btn-help').click();document.querySelector('[data-guide-tab="cores"]').click()`);
      assert.equal(await evaluate(`[...document.querySelectorAll('.manual-entry[data-unlock-unit^="compute-"]')].every(e=>getComputedStyle(e).display==='none')`),true);await press('Escape');
      const rect=await evaluate(`(()=>{const r=document.getElementById('board').getBoundingClientRect();return {x:r.left+162*r.width/960,y:r.top+44*r.height/440};})()`);
      await clickPoint(rect.x,rect.y);await press(' ');assert.equal((await evaluate('audit.generatorStatus()')).entities.length,0);
      await call('Emulation.setTouchEmulationEnabled',{enabled:true});await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[rect]});await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await new Promise(r=>setTimeout(r,350));await call('Emulation.setTouchEmulationEnabled',{enabled:false});assert.equal((await evaluate('audit.generatorStatus()')).entities.length,0);
    }
    await evaluate('audit.igStart(9);audit.igTrigger();audit.currencyTicks(28)');assert.ok((await evaluate('audit.igState()')).guards.some(g=>g.state==='sweeping'));assert.equal((await evaluate('audit.socketInfo()')).length,0);await shot('suspended-ig-sweeping-'+width);
  }
  console.log('PASS: default-off submission build, all nine tall GPU designs, baseline, hidden sockets/cards/guide, five-mobile roster and mouse/touch/keyboard compatibility at 3 viewports');

  // Opening guidance and input regression: actual DOM, default-off stationary build.
  for(const [width,height] of [[1920,1080],[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate('audit.openingStart();scrollTo(0,0)');
    await new Promise(r=>setTimeout(r,80));
    assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
    assert.equal(await evaluate('document.getElementById("btn-dispatch").textContent'),'Dispatch [Space]');
    await shot('m88-normal-'+width);
    await evaluate('audit.currencyTicks(90)');
    assert.equal(await evaluate('audit.snapshot().state'),'concept');
    assert.match(await evaluate('document.getElementById("concept-tip").textContent'),/Keep Auto Dispatch ON/);
    assert.match(await evaluate('document.getElementById("concept-explanation").textContent'),/number of pixels/);
    await shot('m88-opening-'+width);
    await evaluate('document.getElementById("concept-continue").click();document.getElementById("btn-help").click()');
    assert.match(await evaluate('document.querySelector("[data-guide-pane=overview]").innerText'),/Click or tap dropped cryptocurrency/);
    await shot('m88-crypto-guide-'+width);
    await evaluate('document.querySelector("[data-guide-tab=memory]").click()');
    assert.match(await evaluate('document.querySelector("[data-guide-pane=memory]").innerText'),/Click or tap/);
    await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'paused');
    await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'play');
    await evaluate('audit.sync();document.getElementById("btn-dispatch").scrollIntoView({block:"center"})');
    assert.equal(await evaluate('document.getElementById("btn-dispatch").textContent'),'Dispatch Now [Space]');
    assert.equal(await evaluate('document.getElementById("dispatch-cost").textContent'),'MANUAL BW // 12 \u2192 6');
    assert.equal(await evaluate('(()=>{const b=document.getElementById("btn-dispatch");return b.scrollWidth>b.clientWidth;})()'),false);
    await shot('m88-active-'+width);
    const before=await evaluate('audit.currencyState()');
    if(width===390){
      const point=await evaluate('(()=>{const r=document.getElementById("btn-dispatch").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
      await call('Emulation.setTouchEmulationEnabled',{enabled:true});
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await new Promise(r=>setTimeout(r,350));
      await call('Emulation.setTouchEmulationEnabled',{enabled:false});
    } else await press(' ','Space');
    assert.equal((await evaluate('audit.currencyState()')).fighters,before.fighters+1);
    assert.equal(await evaluate('document.getElementById("btn-dispatch").textContent'),'Dispatch [Space]');
    await evaluate('audit.sync();document.getElementById("btn-auto-dispatch").click();audit.currencyTicks(60)');
    assert.equal(await evaluate('document.getElementById("btn-dispatch").classList.contains("coalescing")'),false);
    assert.equal(await evaluate('document.getElementById("dispatch-cost").textContent'),'MANUAL BW // 12');
    assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
    await shot('m88-expired-'+width);
  }
  console.log('PASS: opening guidance, guide navigation, cost cue, keyboard/touch consumption and expiry at four viewports');

  // Integrated teammate interfaces, sprite sheets and asset loading on the default build.
  for(const [width,height] of [[1920,1080],[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate('audit.dev(false);audit.labFixture(9,{ownedGpuIds:["fusion_e3"],equippedGpuId:"fusion_e3",starterSelectionCompleted:true});scrollTo(0,0)');
    for(let attempt=0;attempt<100;attempt++){if((await evaluate('audit.integrationInfo()')).images.every(i=>i.ready&&i.width))break;await new Promise(r=>setTimeout(r,50));}
    const info=await evaluate('audit.integrationInfo()');assert.equal(info.images.length,7);assert.ok(info.images.every(i=>i.ready&&i.width>0));assert.equal(info.stationary,false);
    assert.equal(await evaluate('document.querySelectorAll("#arcade-cores span").length'),576);
    assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
    await shot('m91-arcade-main-menu-'+width);
    await evaluate('document.getElementById("menu-audio").click()');
    assert.equal(await evaluate('audit.snapshot().state'),'settings');
    assert.equal(await evaluate('document.getElementById("menu").hidden'),false);assert.equal(await evaluate('document.getElementById("menu").inert'),true);
    await evaluate('(()=>{const slider=document.getElementById("vol-sfx");slider.value="37";slider.dispatchEvent(new Event("input",{bubbles:true}));})()');
    assert.equal((await evaluate('audit.integrationInfo()')).audio.sfx,37);
    assert.equal(await evaluate('JSON.parse(localStorage.getItem("kd_audio_settings_v1")).sfx'),37);
    const settingsOverflow=await evaluate('(()=>{const b=document.querySelector(".settings-box");return b.scrollWidth>b.clientWidth+1;})()');
    assert.equal(settingsOverflow,false,'settings content overflow '+width);
    assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false,'settings page overflow '+width);
    await evaluate('document.getElementById("settings-close").focus()');await press('Tab','Tab');assert.equal(await evaluate('document.activeElement.id'),'vol-master');
    await shot('m91-audio-settings-'+width);await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'menu');
    await evaluate('document.getElementById("menu-guide").click();document.querySelector("[data-guide-tab=cores]").click();audit.integrationGuide()');
    assert.equal(await evaluate('[...document.querySelectorAll(".guide-unit-canvas")].filter(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v)).length'),5);
    await shot('m91-guide-sprites-'+width);await press('Escape');
    if(width===1920){
      await evaluate('document.getElementById("menu-play").click()');await shot('m91-campaign-sector1');
      await evaluate('document.getElementById("campaign-next").click()');assert.equal(await evaluate('getComputedStyle(document.getElementById("facility-circuit")).display'),'none');await shot('m91-campaign-sector2');
      await evaluate('document.getElementById("campaign-hardware").click()');assert.equal(await evaluate('audit.snapshot().state'),'hardware');await shot('m91-hardware-lab');
      await evaluate('audit.labFixture(1,{},"campaign");document.getElementById("campaign-starter").click()');assert.equal(await evaluate('audit.snapshot().state'),'starter');await shot('m91-starter-selection');
    }
    for(const level of [9,5,10]){
      await evaluate(`audit.integrationBattle(${level});scrollTo(0,0)`);
      assert.equal(await evaluate('document.querySelectorAll("#tier-cards .unit-card").length'),5);
      assert.equal(await evaluate('document.querySelectorAll("#system-upgrades > button").length'),6);
      assert.equal((await evaluate('audit.socketInfo()')).length,0);
      assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
      assert.equal(await evaluate('getComputedStyle(document.getElementById("motherboard-hardware")).pointerEvents'),'none');
      assert.ok(await evaluate('Number(getComputedStyle(document.getElementById("motherboard-hardware")).zIndex)>0'));
      await new Promise(r=>setTimeout(r,80)); // Allow the existing ResizeObserver to size decorative GPU artwork.
      assert.equal(await evaluate('[...document.querySelectorAll("#motherboard-hardware-art circle")].filter(c=>c.getAttribute("r")==="5").length'),2);
      await shot('m91-'+(level===9?'friendly-sprites':level===5?'legacy-processor':'cryptojacker')+'-'+width);
    }
    await evaluate('audit.openingStart();audit.currencyTokens([]);audit.sync();document.getElementById("btn-dispatch").scrollIntoView({block:"center"})');
    assert.equal(await evaluate('document.getElementById("btn-dispatch").textContent'),'Dispatch Now [Space]');await shot('m91-coalescing-'+width);
  }

  // Separate starter and contextual menu presentations, real input and focus.
  for(const [width,height] of [[1920,1080],[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await evaluate('audit.dev(false);audit.labFixture(7,{ownedGpuIds:["buffer_m1"],equippedGpuId:"buffer_m1",starterSelectionCompleted:true});scrollTo(0,0)');
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#menu button")].map(b=>b.id)'),['menu-play','menu-guide','menu-audio']);
    assert.equal(await evaluate('!!document.querySelector("#menu .arcade-keys")'),false);
    assert.equal(await evaluate('(()=>{const a=document.getElementById("menu-guide").getBoundingClientRect(),b=document.getElementById("menu-audio").getBoundingClientRect();return a.top===b.top&&a.width===b.width&&a.height===b.height})()'),true);
    await shot('m91a-starter-'+width);
    await evaluate('document.getElementById("menu-play").click();document.querySelector("[data-level-id=\\\"3\\\"]").click()');
    await press('Escape');
    assert.equal(await evaluate('document.getElementById("menu").hidden'),true);
    assert.equal(await evaluate('document.getElementById("campaign").hidden'),false);
    assert.equal(await evaluate('document.getElementById("campaign").inert'),true);
    assert.equal(await evaluate('document.getElementById("context-title").textContent'),'CAMPAIGN MENU');
    // Synchronize the real toggle after fixture changes; no navigation side effects.
    await evaluate('if(document.getElementById("menu-dev-mode").textContent.endsWith("ON")){document.getElementById("menu-dev-mode").click();document.getElementById("menu-dev-mode").click()}');
    for(const origin of ['campaign','hardware']) {
      if(origin==='hardware') {
        await evaluate('document.getElementById("menu-hardware").click();document.getElementById("hardware-lab").scrollTop=250');
        await press('Escape');
      }
      for(const enabled of [false,true]) {
        if(enabled)await evaluate('document.getElementById("menu-dev-mode").click()');
        assert.equal(await evaluate('document.getElementById("menu-dev-resets").hidden'),!enabled);
        assert.equal(await evaluate('document.getElementById("context-title").textContent'),origin==='campaign'?'CAMPAIGN MENU':'HARDWARE LAB MENU');
        assert.equal(await evaluate('document.getElementById("menu").hidden'),true);
        assert.equal(await evaluate('(()=>{const p=document.querySelector("#context-menu .pause-box");return p.scrollWidth<=p.clientWidth&&document.documentElement.scrollWidth<=innerWidth})()'),true);
        await shot('m91a-'+origin+'-dev-'+(enabled?'on':'off')+'-'+width);
      }
      await evaluate('document.getElementById("menu-reset-concepts").click()');
      await press('Escape');assert.equal(await evaluate('document.getElementById("context-menu").inert'),false);
      await evaluate('document.getElementById("context-guide").click()');
      assert.equal(await evaluate('document.getElementById("context-menu").inert'),true);
      await shot('m91a-'+origin+'-guide-'+width);await press('Escape');
      assert.equal(await evaluate('document.getElementById("context-menu").hidden'),false);
      await evaluate('document.getElementById("context-settings").click()');
      await shot('m91a-'+origin+'-settings-'+width);await press('Escape');
      await evaluate('document.getElementById("context-quit").focus()');await press('Tab');
      assert.equal(await evaluate('document.activeElement.id'),'context-return');
      await evaluate('document.getElementById("menu-dev-mode").click()');
      await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),origin);
      if(origin==='hardware')assert.equal(await evaluate('document.getElementById("hardware-lab").scrollTop'),250);
      else assert.equal(await evaluate('document.querySelector("[data-level-id=\\\"3\\\"]").getAttribute("aria-pressed")'),'true');
      await shot('m91a-'+origin+'-returned-'+width);
      await press('Escape');
    }
    await evaluate('document.getElementById("context-campaign").click()');assert.equal(await evaluate('audit.snapshot().state'),'campaign');
    await press('Escape');await evaluate('document.getElementById("context-quit").click()');await press('Escape');
    assert.equal(await evaluate('document.getElementById("menu").hidden'),false);
    assert.equal(await evaluate('document.getElementById("context-menu").hidden'),true);
    await evaluate('document.getElementById("menu-play").click()');await press('Escape');
    const returnPoint=await evaluate('(()=>{const r=document.getElementById("context-return").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    if(width===390){
      await call('Emulation.setTouchEmulationEnabled',{enabled:true});
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[returnPoint]});
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await call('Emulation.setTouchEmulationEnabled',{enabled:false});
    }else await clickPoint(returnPoint.x,returnPoint.y);
    assert.equal(await evaluate('audit.snapshot().state'),'campaign');
    await evaluate('audit.labFixture(0,{},"campaign")');await press('Escape');
    assert.equal(await evaluate('document.getElementById("menu-hardware").disabled'),true);
    assert.match(await evaluate('document.getElementById("menu-hardware").textContent'),/Complete Level 1/);
    await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'campaign');
    await evaluate('audit.start(1)');await press('Escape');await shot('m91a-simulation-paused-'+width);
    await press('Escape');assert.equal(await evaluate('audit.snapshot().state'),'play');
  }
  console.log('PASS: starter/context separation, developer layouts, exact returns, focus, locked background and screenshots at four viewports');

  const rewardIds=['rapid-core','vram-bulwark','raster-bomber','ray-core'];
  const rewardFiles=['rapidCore.png','vramBulwark.png','rayBomber.png','rayCore.png'];
  for(const [width,height] of [[1920,1080],[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    for(const level of [1,2,3,4,1]) {
      await evaluate('audit.rewardFixture('+level+')');
      const check=await evaluate(`(()=>{
        const canvas=document.getElementById('reward-sprite'),ctx=canvas.getContext('2d'),original=ctx.drawImage;
        let draw;ctx.drawImage=function(image,...args){draw={src:image.src,args};return original.call(this,image,...args)};
        audit.rewardFrame(0);const first=draw;audit.rewardFrame(8);const next=draw;ctx.drawImage=original;
        const r=canvas.getBoundingClientRect(),box=document.getElementById('reward-art').getBoundingClientRect();
        return {id:canvas.dataset.unitId,hidden:canvas.hidden,fallback:document.getElementById('reward-placeholder').hidden,first,next,
          pixels:ctx.getImageData(0,0,canvas.width,canvas.height).data.some((v,i)=>i%4===3&&v),
          centered:Math.abs((r.left+r.right)-(box.left+box.right))<2&&Math.abs((r.top+r.bottom)-(box.top+box.bottom))<2,
          overflow:document.documentElement.scrollWidth>innerWidth,sharp:getComputedStyle(canvas).imageRendering};
      })()`);
      assert.equal(check.id,rewardIds[level-1]);assert.equal(check.hidden,false);assert.equal(check.fallback,true);assert.equal(check.pixels,true);assert.equal(check.centered,true);assert.equal(check.overflow,false);assert.equal(check.sharp,'pixelated');
      assert.ok(check.first.src.endsWith(rewardFiles[level-1]));assert.notEqual(check.first.args[0],check.next.args[0]);
      assert.ok(check.first.args[6]<=312&&check.first.args[7]<=154);assert.ok(Math.abs(check.first.args[2]/check.first.args[3]-check.first.args[6]/check.first.args[7])<.00001);
      await shot('m92a-'+rewardIds[level-1]+'-'+width);
      await evaluate('audit.rewardLoading("loading")');assert.equal(await evaluate('document.getElementById("reward-sprite").hidden'),true);
      await evaluate('audit.rewardLoading("failed")');assert.equal(await evaluate('document.getElementById("reward-placeholder").hidden'),false);
      await evaluate('audit.rewardLoading("ready")');assert.equal(await evaluate('document.getElementById("reward-placeholder").hidden'),true);
      await press('Enter');assert.ok(['reward','victory'].includes(await evaluate('audit.snapshot().state')));
    }
    assert.equal(await evaluate('audit.scalarPreview()'),true);
  }
  console.log('PASS: all four mobile unlocks, repeated transitions, canonical frames, animation, loading/failure recovery and Scalar preview at four viewports');

  for(const [width,height] of [[1920,1080],[1366,900],[1024,640],[390,700]]) {
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    assert.ok((await evaluate('audit.enemyAssets()')).every(s=>s.ready&&s.width>0));
    for(const mixed of [false,true]) {
      await evaluate('audit.enemyScene('+mixed+')');
      assert.equal(await evaluate('document.documentElement.scrollWidth>innerWidth'),false);
      await shot('m93-'+(mixed?'mixed-flying':'early')+'-'+width);
    }
    assert.ok((await evaluate('audit.cpuAssets()')).every(i=>i.ready&&i.width>0));
    for(const equipped of [false,true]) {
      await evaluate('audit.cpuFixture('+equipped+')');
      const geometry=await evaluate('(()=>{const r=document.getElementById("board").getBoundingClientRect();return [r.x,r.y,r.width,r.height,document.getElementById("motherboard-hardware").innerHTML]})()');
      for(const [hp,key] of [[100,'ok'],[61,'ok'],[60,'hurt'],[31,'hurt'],[30,'crit'],[0,'crit'],[100,'ok']]) {
        await evaluate('audit.cpuHealth('+hp+')');
        const hud=await evaluate(`(()=>{const c=document.getElementById('cpu-socket-art'),r=c.getBoundingClientRect(),h=document.getElementById('hud').getBoundingClientRect(),v=document.getElementById('hp-val').getBoundingClientRect(),g=document.getElementById('motherboard-hardware').getBoundingClientRect();return {key:c.dataset.damageState,text:document.getElementById('hp-val').textContent,pixels:c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v),fits:r.left>=h.left&&r.right<=h.right&&r.top>=h.top&&r.bottom<=h.bottom,noTextOverlap:r.right<=v.left,noBoardOverlap:r.bottom<=g.top,pointer:getComputedStyle(c).pointerEvents,ratio:r.width/r.height,overflow:document.documentElement.scrollWidth>innerWidth}})()`);
        assert.equal(hud.key,key);assert.equal(hud.text,hp+'%');assert.equal(hud.pixels,true);assert.equal(hud.fits,true);assert.equal(hud.noTextOverlap,true);assert.equal(hud.noBoardOverlap,true);assert.equal(hud.pointer,'none');assert.ok(Math.abs(hud.ratio-52/220)<.002);assert.equal(hud.overflow,false);
        assert.deepEqual(await evaluate('(()=>{const r=document.getElementById("board").getBoundingClientRect();return [r.x,r.y,r.width,r.height,document.getElementById("motherboard-hardware").innerHTML]})()'),geometry);
        if([100,60,30].includes(hp))await shot('m93-cpu-'+key+'-'+(equipped?'gpu':'baseline')+'-'+width);
      }
    }
    for(const level of [5,10]) {await evaluate('audit.integrationBattle('+level+')');await shot('m93-boss-'+level+'-'+width);}
  }
  console.log('PASS: all six enemy sheets; CPU thresholds with baseline/equipped GPU at four viewports; HUD fits, geometry and GPU art unchanged');
  await reload();assert.equal((await evaluate('audit.integrationInfo()')).audio.sfx,37);
  assert.deepEqual(missingAssets,[]);
  console.log('PASS: integrated assets, arcade/menu, settings persistence, guide sprites, both bosses, default roster and coalescing at four viewports; no missing assets');
  assert.deepEqual(errors,[]);console.log(`PASS: 21 gameplay combinations; ${labCases} Hardware Lab combinations with all nine inspections each; ${starterCases} starter viewport/GPU combinations; ${gpuCases} equipped gameplay combinations; ${facilityCases} facility viewport/state combinations; ${alignmentCases} resize/selection alignment checks; ${equipmentCases} equipment/dialog viewports; Developer completion, motion, keyboard, touch, dismissal, recovery and storage; no JS exceptions`);
  await call('Browser.close');
 } finally {ws?.close();edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
