/* Achievement definitions, persistent storage, and rendering. */
(()=>{
 const SAVE_KEY='cpuEscapeAchievements';

const definitions=Object.freeze([
 {
  id:'first-escape',
  name:'First Escape',
  description:'Complete your first level.',
  icon:'⚑',
  tier:'bronze',
  target:1
 },
 {
  id:'cpu-master',
  name:'CPU Master',
  description:'Complete all six CPU levels.',
  icon:'◆',
  tier:'platinum',
  target:6
 },
 {
  id:'perfect-processor',
  name:'Perfect Processor',
  description:'Complete a level with flawless manual answers.',
  icon:'◎',
  tier:'gold',
  target:1
 },
 {
  id:'star-collector',
  name:'Star Collector',
  description:'Earn all 18 stars.',
  icon:'★',
  tier:'gold',
  target:18
 },
 {
  id:'bug-destroyer',
  name:'Bug Destroyer',
  description:'Defeat all six unique bosses.',
  icon:'⚔',
  tier:'gold',
  target:6
 },
 {
  id:'knowledge-expert',
  name:'Knowledge Expert',
  description:'Answer 25 questions correctly without automation.',
  icon:'✦',
  tier:'gold',
  target:25
 },
 {
  id:'power-surge',
  name:'Power Surge',
  description:'Collect 10 ability power-ups.',
  icon:'ϟ',
  tier:'silver',
  target:10
 },
 {
  id:'redemption',
  name:'Redemption',
  description:'Correctly answer a recovery question.',
  icon:'↻',
  tier:'bronze',
  target:1
 },
 {
  id:'independent-thinker',
  name:'Independent Thinker',
  description:'Complete the story without skipped or automatic answers.',
  icon:'✓',
  tier:'platinum',
  target:1
 },
 {
  id:'system-overclock',
  name:'System Overclock',
  description:'Accumulate 10 minutes of active running time.',
  icon:'◷',
  tier:'silver',
  target:600
 }
].map(achievement=>Object.freeze(achievement)));
const rules=Object.freeze({
 'first-escape':stats=>stats.completedLevels>=1,

 'cpu-master':stats=>stats.completedLevels>=6,

 'perfect-processor':stats=>stats.perfectLevel===true,

 'star-collector':stats=>stats.totalStars>=18,

 'bug-destroyer':stats=>stats.bossesDefeated>=6,

 'knowledge-expert':stats=>stats.manualCorrect>=25,

 'power-surge':stats=>stats.powerUps>=10,

 'redemption':stats=>stats.recoveryCorrect===true,

 'independent-thinker':stats=>stats.independentCompletion===true,

 'system-overclock':stats=>stats.playTime>=600
});

 function load(){
  try{
   const saved=JSON.parse(
    localStorage.getItem(SAVE_KEY)||'[]'
   );

   return new Set(
    Array.isArray(saved)
     ? saved.filter(id=>definitions.some(a=>a.id===id))
     : []
   );
  }catch{
   return new Set();
  }
 }

 const unlocked=load();
 const BOSS_SAVE_KEY='cpuEscapeDefeatedBosses';

function loadDefeatedBosses(){
 try{
  const saved=JSON.parse(
   localStorage.getItem(BOSS_SAVE_KEY)||'[]'
  );

  return new Set(
   Array.isArray(saved)
    ? saved.filter(id=>
       Number.isInteger(id)&&id>=0&&id<6
      )
    : []
  );
 }catch{
  return new Set();
 }
}
function recordBossDefeat(stageIndex){
 if(!Number.isInteger(stageIndex)||
    stageIndex<0||
    stageIndex>=6){
  return [];
 }

 if(defeatedBosses.has(stageIndex))return [];

 defeatedBosses.add(stageIndex);

 try{
  localStorage.setItem(
   BOSS_SAVE_KEY,
   JSON.stringify([...defeatedBosses])
  );
 }catch{}

 return evaluate({
  bossesDefeated:defeatedBosses.size
 });
}
const defeatedBosses=loadDefeatedBosses();
const KNOWLEDGE_SAVE_KEY='cpuEscapeKnowledgeProgress';
const KNOWLEDGE_TARGET=definitions.find(
 achievement=>achievement.id==='knowledge-expert'
).target;

function loadKnowledgeProgress(){
 try{
  const saved=JSON.parse(
   localStorage.getItem(KNOWLEDGE_SAVE_KEY)||'0'
  );

  return Number.isInteger(saved)&&saved>=0
   ? Math.min(saved,KNOWLEDGE_TARGET)
   : 0;
 }catch{
  return 0;
 }
}
function recordAnswer({
 correct=false,
 skipped=false,
 automatic=false,
 recovery=false
}={}){
 if(skipped||automatic){
  levelEligibility.usedAssistance=true;
 if(storyEligible){
  setStoryEligibility(false);
 }
  return [];
 }

 if(!correct){
  levelEligibility.hasMistake=true;
  return [];
 }

 levelEligibility.hasManualAnswer=true;

 if(knowledgeProgress<KNOWLEDGE_TARGET){
  knowledgeProgress++;

  try{
   localStorage.setItem(
    KNOWLEDGE_SAVE_KEY,
    JSON.stringify(knowledgeProgress)
   );
  }catch{}
 }

 return evaluate({
  manualCorrect:knowledgeProgress,
  recoveryCorrect:recovery
 });

 if(!correct||skipped||automatic)return [];

 if(knowledgeProgress<KNOWLEDGE_TARGET){
  knowledgeProgress++;

  try{
   localStorage.setItem(
    KNOWLEDGE_SAVE_KEY,
    JSON.stringify(knowledgeProgress)
   );
  }catch{}
 }

 return evaluate({
  manualCorrect:knowledgeProgress,
  recoveryCorrect:recovery
 });
}
function recordLevelCompletion(stars){
 const perfectLevel=
  levelEligibility.hasManualAnswer&&
  !levelEligibility.hasMistake&&
  !levelEligibility.usedAssistance;

 const storyCompleted=
  Array.isArray(stars)&&
  stars.length===6&&
  stars.every(value=>
   Number.isInteger(value)&&value>=0&&value<=3
  );

 return evaluate({
  perfectLevel,
  independentCompletion:
   storyCompleted&&storyEligible
 });
}

let knowledgeProgress=loadKnowledgeProgress();
const ACTIVITY_SAVE_KEY='cpuEscapeAchievementActivity';
const POWER_UP_TARGET=10;
const PLAY_TIME_TARGET=600;

function loadActivity(){
 const defaults={powerUps:0,playTime:0};

 try{
  const saved=JSON.parse(
   localStorage.getItem(ACTIVITY_SAVE_KEY)||'null'
  );

  if(!saved||typeof saved!=='object')return defaults;

  return {
   powerUps:Number.isInteger(saved.powerUps)
    ? Math.min(POWER_UP_TARGET,Math.max(0,saved.powerUps))
    : 0,

   playTime:Number.isFinite(saved.playTime)
    ? Math.min(PLAY_TIME_TARGET,Math.max(0,saved.playTime))
    : 0
  };
 }catch{
  return defaults;
 }
}

const activity=loadActivity();
let unsavedPlayTime=0;

function saveActivity(){
 try{
  localStorage.setItem(
   ACTIVITY_SAVE_KEY,
   JSON.stringify(activity)
  );
  unsavedPlayTime=0;
 }catch{}
}
function recordPowerUp(){
 if(activity.powerUps>=POWER_UP_TARGET)return [];

 activity.powerUps++;
 saveActivity();

 return evaluate({
  powerUps:activity.powerUps
 });
}
function recordPlayTime(dt){
 if(!Number.isFinite(dt)||dt<=0)return [];
 if(activity.playTime>=PLAY_TIME_TARGET)return [];

 activity.playTime=Math.min(
  PLAY_TIME_TARGET,
  activity.playTime+dt
 );

 unsavedPlayTime+=dt;

 if(unsavedPlayTime>=5||
    activity.playTime>=PLAY_TIME_TARGET){
  saveActivity();
 }

 if(activity.playTime>=PLAY_TIME_TARGET){
  return evaluate({
   playTime:activity.playTime
  });
 }

 return [];
}
window.addEventListener('pagehide',saveActivity);
function createLevelEligibility(){
 return {
  hasManualAnswer:false,
  hasMistake:false,
  usedAssistance:false
 };
}

let levelEligibility=createLevelEligibility();
const STORY_ELIGIBILITY_KEY='cpuEscapeAchievementStory';

function loadStoryEligibility(){
 try{
  return JSON.parse(
   localStorage.getItem(STORY_ELIGIBILITY_KEY)||'false'
  )===true;
 }catch{
  return false;
 }
}

let storyEligible=loadStoryEligibility();

function setStoryEligibility(eligible){
 storyEligible=eligible===true;

 try{
  localStorage.setItem(
   STORY_ELIGIBILITY_KEY,
   JSON.stringify(storyEligible)
  );
 }catch{}
}

function beginStory(){
 setStoryEligibility(true);
}

function beginLevel(){
 levelEligibility=createLevelEligibility();
}

 function save(){
  try{
   localStorage.setItem(
    SAVE_KEY,
    JSON.stringify([...unlocked])
   );
  }catch{}
 }
const notificationQueue=[];
const NOTIFICATION_DURATION=4500;
let notificationActive=false;

function showAchievementNotification(achievement){
 notificationQueue.push(achievement);

 if(!notificationActive){
  displayNextNotification();
 }
}

function displayNextNotification(){
 const container=document.getElementById(
  'achievement-notifications'
 );

 if(!container||notificationQueue.length===0){
  notificationActive=false;
  return;
 }

 notificationActive=true;

 const achievement=notificationQueue.shift();

 const toast=document.createElement('div');
 toast.className='achievement-toast';
 toast.dataset.tier=achievement.tier;

 const icon=document.createElement('span');
 icon.className='achievement-toast-icon';
 icon.textContent=achievement.icon;
 icon.setAttribute('aria-hidden','true');

 const content=document.createElement('div');
 content.className='achievement-toast-content';

 const label=document.createElement('span');
 label.className='achievement-toast-label';
 label.textContent='ACHIEVEMENT UNLOCKED';

 const title=document.createElement('h3');
 title.textContent=achievement.name;

 const description=document.createElement('p');
 description.textContent=achievement.description;

 const tier=document.createElement('span');
 tier.className='achievement-toast-tier';
 tier.textContent=achievement.tier.toUpperCase()
  +' ACHIEVEMENT';

 const timer=document.createElement('div');
 timer.className='achievement-toast-timer';
 timer.setAttribute('aria-hidden','true');

 content.append(label,title,description,tier);
 toast.append(icon,content,timer);
 container.append(toast);

 setTimeout(()=>{
  toast.remove();
  notificationActive=false;
  displayNextNotification();
 },NOTIFICATION_DURATION);
}
function unlock(id){
 if(unlocked.has(id))return false;

 const achievement=definitions.find(
  item=>item.id===id
 );

 if(!achievement)return false;

 unlocked.add(id);
 save();

 showAchievementNotification(achievement);

 return true;
}
function evaluate(stats={}){
 if(!stats||typeof stats!=='object')return [];

 const newlyUnlocked=[];

 for(const achievement of definitions){
  if(unlocked.has(achievement.id))continue;

  const qualifies=rules[achievement.id];

  if(qualifies&&qualifies(stats)){
   if(unlock(achievement.id)){
    newlyUnlocked.push(achievement);
   }
  }
 }

 return newlyUnlocked;
}
const progression={
 completedLevels:0,
 totalStars:0
};

function evaluateProgression(stars){
 if(!Array.isArray(stars))return [];

 const validStars=stars.filter(
  value=>Number.isInteger(value)&&value>=0&&value<=3
 );

 const completedLevels=validStars.length;

 const totalStars=validStars.reduce(
  (total,value)=>total+value,0
 );

 progression.completedLevels=completedLevels;
 progression.totalStars=totalStars;

 return evaluate({
  completedLevels,
  totalStars
 });
}
 function isUnlocked(id){
  return unlocked.has(id);
 }

 function getAchievementProgress(achievement){
 if(isUnlocked(achievement.id)){
  return achievement.target;
 }

 const progress={
  'first-escape':progression.completedLevels,
  'cpu-master':progression.completedLevels,
  'star-collector':progression.totalStars,
  'bug-destroyer':defeatedBosses.size,
  'knowledge-expert':knowledgeProgress,
  'power-surge':activity.powerUps,
  'system-overclock':Math.floor(activity.playTime)
 };

 return Math.min(
  achievement.target,
  Math.max(0,progress[achievement.id]??0)
 );
}

function getAll(){
 return definitions.map(achievement=>({
  ...achievement,
  unlocked:isUnlocked(achievement.id),
  progress:getAchievementProgress(achievement)
 }));
}

 function getCount(){
  return unlocked.size;
 }

 function render(){
  const list=document.getElementById('achievement-list');
  const count=document.getElementById('achievement-count');
  const progress=document.getElementById('achievement-progress');

  if(!list||!count||!progress)return;

  count.textContent=`${getCount()} / ${definitions.length} Unlocked`;

  progress.max=definitions.length;
  progress.value=getCount();

  list.replaceChildren();

  getAll().forEach(achievement=>{
   const card=document.createElement('article');

   card.className=achievement.unlocked
    ? 'achievement-card unlocked'
    : 'achievement-card locked';
    card.dataset.tier=achievement.tier;

   const icon=document.createElement('span');
   icon.className='achievement-icon';
   icon.textContent=achievement.icon;
   icon.setAttribute('aria-hidden','true');
   const tier=document.createElement('span');
   tier.className='achievement-tier';
   tier.textContent=achievement.tier.toUpperCase();
   const title=document.createElement('h3');
   title.textContent=achievement.name;

   const description=document.createElement('p');
   description.textContent=achievement.description;

   const status=document.createElement('span');
   status.className='achievement-status';
   status.textContent=achievement.unlocked
    ? 'UNLOCKED'
    : 'LOCKED';

   const progressBar=document.createElement('progress');
progressBar.max=achievement.target;
progressBar.value=achievement.progress;

progressBar.setAttribute(
 'aria-label',
 `${achievement.name} progress`
);

const progressText=document.createElement('span');
progressText.className='achievement-progress-text';

if(achievement.id==='system-overclock'){
 const minutes=Math.floor(achievement.progress/60);
 const seconds=achievement.progress%60;

 progressText.textContent=
  `${minutes}:${String(seconds).padStart(2,'0')} / 10:00`;
}else{
 progressText.textContent=
  `${achievement.progress} / ${achievement.target}`;
}

card.append(
 icon,
 tier,
 title,
 description,
 progressBar,
 progressText,
 status
);
   list.append(card);
  });
 }

window.cpuAchievements=Object.freeze({
 reset(){
  unlocked.clear();defeatedBosses.clear();knowledgeProgress=0;
  activity.powerUps=0;activity.playTime=0;unsavedPlayTime=0;
  levelEligibility=createLevelEligibility();notificationQueue.length=0;
  try{
   localStorage.setItem(SAVE_KEY,'[]');
   localStorage.setItem(BOSS_SAVE_KEY,'[]');
   localStorage.setItem(KNOWLEDGE_SAVE_KEY,'0');
   localStorage.setItem(ACTIVITY_SAVE_KEY,JSON.stringify(activity));
  }catch{}
  setStoryEligibility(false);
 },
 unlock,
 isUnlocked,
 getAll,
 getCount,
 evaluate,
 evaluateProgression,
 recordBossDefeat,
 recordAnswer,
 beginLevel,
 beginStory,
 recordLevelCompletion,
 recordPowerUp,
 recordPlayTime,
 render
});
})();
