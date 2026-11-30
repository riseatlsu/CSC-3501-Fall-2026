import {PUZZLE_COPY} from './dialogue-copy.js';
import {decoderRegister,decoderRegisterHeading,decoderAssembly,decoderReadout} from './decoder-machinery.js';
import {decodeByte,bitWeights,DECODER_SAMPLES} from './data-consoles.js';
export function p11RegisterMarkup(mode,art,{flash=false,channel='temperature'}={}){return decoderRegister({bits:DECODER_SAMPLES[channel],count:8,mode,art,flash});}
export function p11DecoderMarkup(c,channel,{progress,locked=false,art,equipmentArt,flash=false,engaged=false,verified=false}){
 const temperature=channel==='temperature',mode=c[channel],raw=DECODER_SAMPLES[channel],value=decodeByte(raw,mode==='signed'),weights=bitWeights(mode==='signed');
 const output=decoderReadout({title:temperature?'CRYOGENIC TEMPERATURE':'MOTOR SPEED / RPM',value,unit:temperature?'°C':'RPM',equipmentArt,verified:verified||engaged,status:verified||engaged?'SENSOR VERIFIED':'AWAITING VERIFICATION',details:`<div class="p11-operating-range operating-range"><small>EXPECTED OPERATING RANGE</small><strong>${temperature?'−40°C to +60°C':'0–255 RPM'}</strong></div>`});
 return `<div class="decoder-stage-strip"><span>P11 / STAGE ${temperature?'A · CRYOGENIC SENSOR':'B · MOTOR SPEED'}</span><small>READ ONLY · FIXED EIGHT-BIT SENSOR SAMPLE</small></div><div class="decoder-body p11-binary-body p11-chain"><section class="p11-register">${decoderRegisterHeading({binary:raw.toString(2).padStart(8,'0')})}${p11RegisterMarkup(mode,art,{flash,channel})}<p class="weight-equation">${weights.filter((_,i)=>(raw>>(7-i))&1).map(w=>String(w).replace('-','−')).join(' + ')} = ${String(value).replace('-','−')}</p></section>${decoderAssembly({mode,scope:'console',locked,output})}</div>`;
}
export const p11GregMessage=(channel,message)=>message?.replace(/^G\.R\.E\.G\.:\s*/,'')||(channel==='temperature'?PUZZLE_COPY.cryo_signed.other['Stage A instruction']:PUZZLE_COPY.cryo_signed.other['Stage B transition']);
