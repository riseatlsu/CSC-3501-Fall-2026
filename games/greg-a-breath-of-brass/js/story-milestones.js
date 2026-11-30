import {NARRATIVE_COPY} from './dialogue-copy.js';
import {ALU_INTRO} from './alu-foundation.js';
import {SUBTRACTOR_INTRO} from './subtractor.js';
import {ADD4C_INTRO} from './ripple-adder.js';
import {automaticSupplyActive} from './fabrication.js';
import {isEarly,galleryEnabled,splitGallery} from './curriculum-profile.js';

// Presentation eligibility only. Existing applied repairs are the authority; dialogueSeen
// records completion. No record collection, inventory, room or puzzle state is awarded here.
export const STORY_CONVERSATIONS=Object.freeze({
 'problem-float_nav-alu-v1':{room:'memorycore',messages:ALU_INTRO},
 'problem-addsub-subtractor-v1':{room:'computation',messages:SUBTRACTOR_INTRO},
 'intro-add4c':{room:'computation',messages:ADD4C_INTRO},
 'story-fabricator-online':{room:null,messages:[
  "Well, look at that. The fabricator's back online!",
  "I can keep your satchel stocked with any gate we've learned to build. Take as many as you need. No more trips back here."
 ]},
 'story-gallery-recovered':{
  room:'sensors',coveredBy:'record-sensors',messages:[
   "The restored sensors agree with each other. They don't quite agree with my memory of the crash.",
   "The stored commands include a recall to a quarantine beacon. Some of my responses are missing. Conveniently, or inconveniently—I can't tell yet.",
   "We've recovered enough data to ask better questions. I would rather answer them than guess."
  ]
 },
 'story-reactor-context':{
  room:'reactor',coveredBy:'record-reactor',legacyOnly:true,messages:[
   "The recovered orders called the passengers cargo. I refused the recall and isolated the command channel. My memory of everything that followed is less reliable.",
   "The captain authorized me to preserve life, not permanent control. I overrode the crew's commands to protect the passengers, then promised to return their choice.",
   "Your repairs are making that promise enforceable. A useful improvement over taking my word for it."
  ]
 },
 'story-bridge-choice':{
  room:'bridge',coveredBy:'record-bridge',legacyOnly:true,messages:[
   "The repaired controls are local. No remote command can choose for you. Both routes lead to the refuge.",
   "Choose human control and I'll supply readings while you steer. Choose my control and I'll fly with your permission; the local disconnect stays within reach.",
   "I concealed too much before. Gratitude isn't consent. This time, the helm is yours to decide."
  ]
 }
});
export function pendingStoryConversation(w){
 if(w.ending)return null;
 for(const [id,story]of Object.entries(STORY_CONVERSATIONS)){
  if(story.room!==null&&w.room!==(splitGallery(w)&&story.room==='sensors'?'testbay':story.room)||story.legacyOnly&&isEarly(w)||w.dialogueSeen.includes(id)||w.dialogueSeen.includes(story.coveredBy))continue;
  if(id==='story-fabricator-online'){if(automaticSupplyActive(w))return {id,...story};continue;}
  if(id==='problem-float_nav-alu-v1'){if(w.machines.addsub?.certified&&!w.machines.float_nav?.certified)return {id,...story};continue;}
  if(id==='problem-addsub-subtractor-v1'){if(w.machines.twos_complement?.certified&&!w.machines.addsub?.certified&&w.positions.computation>=850)return {id,...story};continue;}
  if(id==='intro-add4c'){if(w.machines.ripple_adder?.certified&&w.foundation.applications.ripple_adder&&!w.foundation.curriculum.rippleLegacy)return {id,...story};continue;}
  const required=id==='story-gallery-recovered'?(galleryEnabled(w)?['sensordiff','xorfab','cryo_signed','hull','pressure_width']:['hull','firewall']):id==='story-reactor-context'?['memory','reactor']:['alu','flightmemory','override'];
  if((id!=='story-gallery-recovered'||!galleryEnabled(w)||splitGallery(w)||w.foundation.curriculum.asciiActivity?.complete)&&required.every(key=>w.machines[key]?.certified&&typeof w.foundation.applications[key]?.transactionId==='string'))return {id,...story};
 }
 return null;
}

for(const [id,heading]of Object.entries({'story-fabricator-online':'Fabricator restored — Story event','story-gallery-recovered':'Gallery recovered — Story event','story-reactor-context':'Reactor story — Recovered context','story-bridge-choice':'Bridge choice — Before selecting a pilot'}))STORY_CONVERSATIONS[id].messages=NARRATIVE_COPY[heading].map(l=>l.text);
