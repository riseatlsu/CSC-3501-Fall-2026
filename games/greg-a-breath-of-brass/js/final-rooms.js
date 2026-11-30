import {DFF_PICKUP} from './memory-pickup.js';
import {doorHotspot} from './room-door-layout.js';

// Physical scenery and interaction anchors. Gameplay uses the existing stable repair IDs.
const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
export const FINAL_ROOMS=freeze({
 memorycore:{title:'The memory core',subtitle:'DECK 00 / DIGITAL STORAGE',width:960,spawn:70,
  objective:'Restore the XOR4 ALU, then use the D flip-flop testing station to restore the memory racks.',
  hotspots:[doorHotspot(42,'back','Return to the Computation Lab',88),
   {id:'memory-racks',label:'Binary memory racks',x:115,y:63,w:180,h:48,walk:171},
   {id:'repair-float_nav',label:'P20 · XOR4 ALU workstation',x:116,y:126,w:183,h:79,walk:221},
   {id:'clock-generator',label:'Clock generator',x:326,y:93,w:75,h:105,walk:365},
   DFF_PICKUP,
   {id:'dff-workstation',label:'D flip-flop testing station',x:433,y:126,w:155,h:78,walk:509},
   {id:'memory-expansion',label:'Reinforced memory banks and cooling equipment',x:770,y:67,w:93,h:138,walk:797},
   doorHotspot(918,'forward','Flight Deck entrance',889)],
  stops:[{id:'entrance',label:'Computation Lab',x:70},{id:'alu',label:'XOR4 ALU workstation',x:221},{id:'clock',label:'Clock generator',x:365},{id:'dff',label:'D flip-flop workstation',x:509},{id:'banks',label:'Memory banks',x:797},{id:'exit',label:'Flight Deck',x:889}]},
 flightdeck:{title:'The flight deck',subtitle:'DECK 00 / FLIGHT COMMAND',width:1104,spawn:70,
  objective:'Program the flight computer, restore flight controls, and launch the KESTREL.',
  hotspots:[doorHotspot(42,'back','Return to the Memory Core',88),
   {id:'flight-computer',label:'Flight-computer terminal',x:775,y:133,w:153,h:72,walk:838},
   {id:'launch-control',label:'LAUNCH control',x:955,y:149,w:88,h:56,walk:977}],
  stops:[{id:'entrance',label:'Memory Core',x:70},{id:'window',label:'Forward observation',x:560},{id:'computer',label:'Flight computer',x:838},{id:'launch',label:'Launch control',x:977}]},
});
export const finalRoomEnvironment=w=>FINAL_ROOMS[w?.room]||null;
export const FINAL_INTERACTIONS=freeze({
 'memory-racks':{title:'Binary storage racks',text:'Rows of memory cells hold their states while clock pulses travel through the core. These indicators are environmental instrumentation; they do not change your circuits.'},
 'memory-expansion':{title:'Reinforced memory banks',text:'Shielded storage banks, a protected timing bus, and coolant lines keep the memory cells stable. The ALU calculates a result; clocked memory keeps it.'},
 'clock-generator':{title:'Clock generator',text:'The timing bus is running. This generator supplies the clock for the D flip-flop experiment. A rising edge captures data; a steady HIGH clock does not capture it again.'},
 'dff-workstation':{title:'D flip-flop testing station',text:'A data input, a clock socket, and a stored-output display are ready on the bench. Collect the floor blueprint, build its master/slave circuit, and test the resulting D flip-flop with DATA and CLOCK.'},
 'observation-window':{title:'The moon outside',text:'Beyond the glass, the crater basin stretches out beneath a quiet sky. The KESTREL rests on the surface, awaiting a working flight program and the crew’s launch command.'},
 'captains-chair':{title:'The captain’s chair',text:'An unobstructed view of the surface, with navigation readouts on either side. The chair awaits a flight-ready crew.'},
 'flight-computer':{title:'Flight-computer terminal',text:'Build instructions that move numbers into registers and use the ALU to calculate a result.'},
 'launch-control':{title:'LAUNCH · flight controls',text:'Program the flight computer to enable this control, then start the KESTREL launch sequence.'},
});
