// Replace these original temporary synth loops with your own loop-ready files, or null to disable.
// Paths are relative to js/, including when deployed in a nested GitHub Pages directory.
const temporary=(name,seconds)=>Object.freeze({src:'../assets/music/kestrel-'+name+'.wav',loopStart:.1,loopEnd:seconds+.1});
export const MUSIC_TRACKS=Object.freeze({exploration:temporary('exploration',32),emergency:temporary('emergency',80/3),ending:temporary('ending',20)});
export const MUSIC_LEVEL=.12;
export const MUSIC_FADE_SECONDS=1.2;

// Quiet continuous layers. Alarms deliberately use the separate sound-effects channel.
export const ROOM_AMBIENCE=Object.freeze({
 engine:{hull:47,fan:82,hum:.009,air:.012,noise:.014,filter:650},
 corridor:{hull:54,fan:108,hum:.005,air:.007,noise:.009,filter:450},
 life:{hull:42,fan:94,hum:.004,air:.012,noise:.012,filter:800},
 relay:{hull:60,fan:120,hum:.008,air:.004,noise:.005,filter:320},
 sensors:{hull:65,fan:130,hum:.005,air:.004,noise:.006,filter:1100},
 testbay:{hull:52,fan:104,hum:.006,air:.009,noise:.010,filter:650},
 computation:{hull:72,fan:144,hum:.004,air:.004,noise:.005,filter:1300},
 memorycore:{hull:68,fan:136,hum:.006,air:.007,noise:.008,filter:1700},
 flightdeck:{hull:40,fan:80,hum:.007,air:.005,noise:.007,filter:500},
});
