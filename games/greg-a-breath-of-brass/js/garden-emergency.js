import {servicePending,serviceState} from './curriculum-profile.js';
import {cameraFromActor} from './exploration.js';
export const GARDEN_EXIT_TRIGGER_X=1248,WORKSHOP_STOP_X=1315,SCRUBBER_CAMERA_X=510;
// Geometric compatibility helper for tooling; only the explicit exit interaction starts an event.
export const approachingWorkshop=(w,actor)=>w.room==='life'&&actor.walking&&actor.x>=GARDEN_EXIT_TRIGGER_X&&actor.target>=WORKSHOP_STOP_X&&actor.target>actor.x;
const smooth=p=>p*p*(3-2*p);
/** Camera-only presentation. The engineer and companion keep their world coordinates. */
export class GardenEmergency{
 constructor({animations,warning,slam=()=>{},opening=()=>{},finished=()=>{}}){Object.assign(this,{animations,warning,slam,opening,finished});this.phase=null;}
 get active(){return !!this.phase;}
 start(w){if(this.active||!servicePending(w)||w.room!=='life')return false;const a=this.animations;a.actor.target=a.actor.x;a.actor.walking=false;a.cameraOverrideActive=true;this.doorFrom=a.gardenDoorOverride??a.campaignDoor??1;a.gardenDoorOverride=this.doorFrom;a.gardenStress=Math.max(.6,a.gardenStress||0);this.room=w.room;this.phase='sealing';this.elapsed=0;this.from=a.cameraX;this.to=SCRUBBER_CAMERA_X;this.duration=Math.max(.15,Math.min(1.1,Math.abs(this.to-this.from)/600));return true;}
 tick(dt,w,reduced=false){
  if(!this.active)return;if(w.room!==this.room||(this.phase.startsWith('restore-')?!serviceState(w)?.applied:!servicePending(w))){this.cancel();return;}if(this.phase==='warning')return;
  this.elapsed+=Math.max(0,dt);
  if(this.phase==='sealing'){
   const p=Math.min(1,this.elapsed/(reduced?.06:.22));
   this.animations.gardenDoorOverride=this.doorFrom*(1-smooth(p));
   if(p===1){this.phase='outbound';this.elapsed=0;this.slam();}
   return;
  }
  if(this.phase==='restore-opening'){
   const p=Math.min(1,this.elapsed/(reduced?.08:.5));this.animations.gardenDoorOverride=smooth(p);
   if(p===1){this.animations.campaignDoor=1;this.phase='restore-hold';this.elapsed=0;}return;
  }
  if(this.phase==='restore-hold'){
   if(this.elapsed>=(reduced?.08:.3)){this.phase='restore-return';this.elapsed=0;this.from=this.animations.cameraX;this.to=cameraFromActor(w,this.animations.actor.x);this.duration=1.1;}return;
  }
  if(this.phase==='reveal'){if(this.elapsed>=(reduced ? .15 : .4)){this.phase='warning';this.warning();}return;}
  const p=Math.min(1,this.elapsed/(reduced?Math.min(.2,this.duration):this.duration));this.animations.cameraX=this.from+(this.to-this.from)*smooth(p);
  if(p<1)return;if(this.phase==='outbound'){this.phase='reveal';this.elapsed=0;}else if(this.phase==='restore-pan'){this.phase='restore-opening';this.elapsed=0;this.opening();}else{const after=this.onRestored;this.cancel();this.finished();after?.();}
 }
 restore(w,after=()=>{}){
  if(this.active||w.room!=='life'||!serviceState(w)?.applied)return false;
  const a=this.animations;a.actor.target=a.actor.x;a.actor.walking=false;a.cameraOverrideActive=true;a.gardenDoorOverride=0;this.room=w.room;this.phase='restore-pan';this.elapsed=0;this.from=a.cameraX;this.to=cameraFromActor(w,WORKSHOP_STOP_X);this.duration=Math.max(.15,Math.min(1.1,Math.abs(this.to-this.from)/600));this.onRestored=after;return true;
 }
 returnToEngineer(w){if(this.phase!=='warning')return;this.phase='return';this.elapsed=0;this.from=this.animations.cameraX;this.to=cameraFromActor(w,this.animations.actor.x);this.duration=1.2;}
 cancel(){this.phase=null;this.onRestored=null;this.animations.cameraOverrideActive=false;delete this.animations.gardenDoorOverride;}
}
