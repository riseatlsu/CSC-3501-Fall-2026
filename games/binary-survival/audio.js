/* Gentle procedural sound: no downloads, autoplay, or gameplay timing dependencies. */
(function (root) {
  'use strict';
  let context=null,master=null,music=null,musicBuffer=null,volume=.3;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function init(){
    if(context)return context;
    const AudioContext=root.AudioContext||root.webkitAudioContext;
    if(!AudioContext)return null;
    try{context=new AudioContext();master=context.createGain();master.gain.value=volume;master.connect(context.destination);return context;}catch(_){return null;}
  }
  function wake(){const ctx=init();if(ctx?.state==='suspended')ctx.resume().catch(()=>{});return ctx;}
  function tone(frequency,start,length,strength=.15,type='triangle',endFrequency=frequency){
    const oscillator=context.createOscillator(),gain=context.createGain();
    oscillator.type=type;oscillator.frequency.setValueAtTime(Math.max(20,frequency),start);oscillator.frequency.exponentialRampToValueAtTime(Math.max(20,endFrequency),start+length);
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(strength,start+.008);gain.gain.exponentialRampToValueAtTime(.0001,start+length);
    oscillator.connect(gain);gain.connect(master);oscillator.start(start);oscillator.stop(start+length+.015);
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
  }
  function noise(start,length,strength,cutoff=1500){
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*length),context.sampleRate),data=buffer.getChannelData(0);let seed=15731;
    for(let i=0;i<data.length;i++){seed=Math.imul(seed,1664525)+1013904223|0;data[i]=((seed>>>0)/2147483648-1)*(1-i/data.length);}
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();source.buffer=buffer;filter.type='lowpass';filter.frequency.value=cutoff;gain.gain.setValueAtTime(strength,start);gain.gain.exponentialRampToValueAtTime(.0001,start+length);
    source.connect(filter);filter.connect(gain);gain.connect(master);source.start(start);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
  }
  function buildMusic(){
    // Eight slow bars in D minor; the final bar resolves smoothly into the first.
    const rate=context.sampleRate,beat=.6,duration=beat*32,buffer=context.createBuffer(2,Math.round(rate*duration),rate);
    const left=buffer.getChannelData(0),right=buffer.getChannelData(1),midi=n=>440*Math.pow(2,(n-69)/12);
    const chords=[[50,57,62,65],[50,57,62,65],[46,53,58,62],[46,53,58,62],[53,60,65,69],[53,60,65,69],[48,55,60,64],[45,57,61,64]];
    function note(midiNote,start,seconds,amplitude,pan,pad=false){
      const offset=Math.round(start*rate),count=Math.min(Math.round(seconds*rate),left.length-offset),frequency=midi(midiNote),l=Math.sqrt((1-pan)*.5),r=Math.sqrt((1+pan)*.5);
      for(let i=0;i<count;i++){const t=i/rate,attack=Math.min(1,t/(pad ? .2 : .012)),release=Math.min(1,(seconds-t)/(pad ? .35 : .15)),decay=pad?1:Math.exp(-t*3.8);const wave=Math.sin(t*frequency*Math.PI*2)+Math.sin(t*frequency*Math.PI*4)*.2+Math.sin(t*frequency*Math.PI*6)*.06;const sample=wave*attack*release*decay*amplitude;left[offset+i]+=sample*l;right[offset+i]+=sample*r;}
    }
    for(let bar=0;bar<8;bar++){
      const chord=chords[bar],start=bar*beat*4;
      note(chord[0]-12,start,beat*3.85,.035,0,true);
      note(chord[2],start,beat*3.85,.011,-.65,true);note(chord[3],start,beat*3.85,.011,.65,true);
      const pattern=[0,2,1,3,2,1,3,2];for(let i=0;i<8;i++)note(chord[pattern[i]]+12,start+i*beat*.5,beat*.7,.025,i%2?.45:-.45);
      if(bar%2===1){note(chord[3]+12,start+beat,beat*1.6,.018,.2);note(chord[2]+12,start+beat*3,beat*.8,.015,-.2);}
    }
    return buffer;
  }
  function startMusic(){
    if(!wake()||music)return;
    if(!musicBuffer)musicBuffer=buildMusic();music=context.createBufferSource();music.buffer=musicBuffer;music.loop=true;music.connect(master);music.start();
  }
  function stopMusic(){if(music){music.stop();music.disconnect();music=null;}}
  function setVolume(value){const n=Number(value);if(!Number.isFinite(n))return;volume=clamp(n,0,1);if(master)master.gain.setTargetAtTime(volume,context.currentTime,.035);}
  function play(name,level=1){
    const key=String(name||'').toLowerCase().replace(/[ _-]/g,'');
    if(['music','ambience','outpostmusic'].includes(key)){startMusic();return;}
    if(key==='stopmusic'){stopMusic();return;}
    if(!wake())return;
    const amount=Number(level),v=Number.isFinite(amount)?clamp(amount,0,1):1;if(!v)return;
    const now=context.currentTime+.005;
    const note=(f,delay,duration,gain=.13,wave='triangle',end=f)=>tone(f,now+delay,duration,gain*v,wave,end);
    switch(key){
      case 'move':case 'movement':case 'step':case 'footstep':noise(now,.055,.045*v,500);break;
      case 'attack':case 'strike':case 'playerattack':case 'damage':
        noise(now,.12,.12*v,2400);note(680,0,.12,.07,'triangle',190);note(110,.055,.11,.12,'sine',55);break;
      case 'enemyattack':case 'hit':case 'hurt':
        noise(now,.16,.12*v,1000);note(170,0,.19,.14,'triangle',62);break;
      case 'miss':case 'wrong':case 'incorrect':
        note(294,0,.16,.09,'triangle',260);note(220,.13,.22,.08,'triangle',196);break;
      case 'partial':
        note(330,0,.18,.09);note(392,.12,.22,.1);break;
      case 'correct':case 'success':
        note(523.25,0,.15,.11);note(659.25,.09,.18,.1);note(783.99,.18,.3,.09);break;
      case 'shield':case 'defend':case 'block':
        note(196,0,.24,.1);note(392,.025,.35,.1,'sine');note(784,.05,.25,.06,'sine');break;
      case 'heal':case 'potion':case 'rest':
        [392,493.88,587.33,783.99].forEach((f,i)=>note(f,i*.1,.38,.085,'sine'));break;
      case 'corruption':case 'glitch':
        note(247,0,.1,.07,'square',261);note(349,.09,.08,.06,'triangle',330);note(233,.17,.13,.06,'square',247);break;
      case 'loot':case 'chest':case 'upgrade':case 'purchase':
        [659.25,783.99,1046.5].forEach((f,i)=>note(f,i*.085,.33,.095));break;
      case 'victory':case 'win':
        [392,523.25,659.25,783.99,1046.5].forEach((f,i)=>note(f,i*.14,.5,.1));[261.63,329.63,392].forEach(f=>note(f,.6,.9,.055,'sine'));break;
      case 'defeat':
        [392,349.23,293.66,261.63].forEach((f,i)=>note(f,i*.21,.5,.07,'sine'));break;
      case 'portal':case 'travel':case 'start':
        note(196,0,.6,.08,'sine',784);note(293.66,.12,.55,.06,'triangle',587.33);break;
      case 'select':case 'click':case 'confirm':case 'interact':
        note(587.33,0,.075,.065,'sine');note(783.99,.025,.09,.035,'sine');break;
      case 'unlock':break;
      default:note(440,0,.08,.045,'sine');
    }
  }
  const api={play,setVolume,startMusic,stopMusic,unlock:wake,get volume(){return volume;}};
  root.AudioSystem=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
