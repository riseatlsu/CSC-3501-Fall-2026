import {MUSIC_LEVEL,MUSIC_FADE_SECONDS} from './audio-config.js';

/** Optional, presentation-only music. No media element or second AudioContext. */
export class MusicPlayback{
 constructor(context,destination,tracks,{fetchAudio=globalThis.fetch,fade=MUSIC_FADE_SECONDS}={}){
  Object.assign(this,{context,destination,tracks,fetchAudio,fade});this.cache=new Map();this.voices=new Set();this.wanted=null;this.current=null;this.epoch=0;this.error=null;
 }
 async buffer(id){
  if(!this.cache.has(id))this.cache.set(id,(async()=>{
   try{const track=this.tracks[id],response=await this.fetchAudio.call(globalThis,new URL(typeof track==='string'?track:track.src,import.meta.url));if(!response.ok)throw Error('Music request returned '+response.status);return await this.context.decodeAudioData(await response.arrayBuffer());}
   catch(error){this.error='Optional '+id+' music unavailable: '+error.message;return null;}
  })());return this.cache.get(id);
 }
 async setTrack(id){
  id=this.tracks[id]?id:null;if(this.disposed||id===this.wanted)return;this.wanted=id;const epoch=++this.epoch;
  if(!id){for(const voice of this.voices)this.fadeOut(voice);this.current=null;return;}
  const buffer=await this.buffer(id);if(this.disposed||epoch!==this.epoch||!buffer)return;
  // Only the current and one retiring track can coexist, even during rapid room changes.
  for(const voice of this.voices)if(voice!==this.current)this.stopVoice(voice);
  if(this.current)this.fadeOut(this.current);
  let source,gain,voice;
  try{
   source=this.context.createBufferSource();gain=this.context.createGain();const now=this.context.currentTime;
   const track=this.tracks[id],start=typeof track==='object'?Math.max(0,Math.min(track.loopStart||0,buffer.duration)):0,end=typeof track==='object'?Math.min(track.loopEnd||buffer.duration,buffer.duration):buffer.duration;
   source.buffer=buffer;source.loop=true;source.loopStart=end>start?start:0;source.loopEnd=end>start?end:buffer.duration;source.connect(gain);gain.connect(this.destination);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(MUSIC_LEVEL,now+this.fade);
   voice={id,source,gain};this.current=voice;this.voices.add(voice);source.onended=()=>this.stopVoice(voice);source.start(0,source.loopStart);
  }catch(error){this.error='Optional '+id+' music unavailable: '+error.message;if(voice)this.stopVoice(voice);else{source?.disconnect();gain?.disconnect();}}
 }
 fadeOut(voice){
  if(voice.retiring)return;voice.retiring=true;const now=this.context.currentTime;
  voice.gain.gain.cancelAndHoldAtTime?.(now);voice.gain.gain.linearRampToValueAtTime(0,now+this.fade);try{voice.source.stop(now+this.fade+.02);}catch{}
 }
 stopVoice(voice){if(!this.voices.delete(voice))return;voice.source.onended=null;try{voice.source.stop();}catch{}voice.source.disconnect();voice.gain.disconnect();if(this.current===voice)this.current=null;}
 dispose(){this.disposed=true;this.epoch++;for(const voice of [...this.voices])this.stopVoice(voice);this.cache.clear();}
 status(){return {track:this.wanted,playing:this.voices.size,error:this.error};}
}
