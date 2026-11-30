// Balance version 3 applies only to new claims/purchases. Historical receipts stay exact.
export const ECONOMY_VERSION=3;
export const NO_HINTS_BONUS=50;
export const noHintsCredits=base=>base>0?NO_HINTS_BONUS:0;
// Preserve the ledger's historical milestone fields; new repairs have no extra milestone payout.
export const MILESTONE_REWARDS=Object.freeze({});
export const PUZZLE_REWARDS=Object.freeze(Object.fromEntries([
 ['ventilation',250],['security',250],['alarm',325],['scrubber',325],['safetycutoff',325],
 ['nandnot',400],['nandand',400],['nandor',400],['sensordiff',500],['xorfab',500],
 ['cryo_signed',500],['hull',500],['pressure_width',500],['log_overflow',500],
 ['navbits',600],['trajectory',600],['ripple_adder',600],['twos_complement',0],['addsub',750],
 ['float_nav',750],['mux',750],['alu',750],['memory',750],['reactor',750],['flightmemory',750],
 ['array_recovery',750],['first_instruction',750],['flight_program',0],['override',750],
].map(([id,base],index)=>[id,Object.freeze({id,number:index+1,base,milestone:null})])));
// Simple palette swaps → themed suits → premium materials → animated special finishes.
export const COSMETIC_PRICE_PAIRS=Object.freeze([
 ['regular','standard',0],['navy','deepsea',250],['pink','rose',400],['plumber','redline',600],
 ['miner','orebot',750],['scout','scoutsignal',1000],['speedster','velocity',1250],['hazmat','caution',1500],
 ['nebula','void',2000],['shadow','stealth',2500],['ranger','guardian',3000],['gold','gilded',4000],
 ['prismatic','spectrum',6000],['galaxy','cosmos',7500],
].map(Object.freeze));
export const COSMETIC_PRICES=Object.freeze(Object.fromEntries(['engineer','greg'].map((character,index)=>[character,Object.freeze(Object.fromEntries(COSMETIC_PRICE_PAIRS.map(pair=>[pair[index],pair[2]])))])));
// Actual playable campaign budget, excluding archived/planned puzzles and uncredited tutorials.
const campaignRepairs=['ventilation','security','alarm','scrubber','safetycutoff','nandnot','nandand','nandor','sensordiff','xorfab','cryo_signed','hull','pressure_width','navbits','trajectory','ripple_adder','addsub','float_nav'];
export function campaignEconomyTotals(ids=campaignRepairs){
 const rewards=ids.map(id=>PUZZLE_REWARDS[id]).filter(Boolean),base=rewards.reduce((n,r)=>n+r.base,0),noHints=rewards.reduce((n,r)=>n+noHintsCredits(r.base),0),milestones=0;
 return Object.freeze({base,noHints,milestones,maximum:base+noHints,allHints:base});
}
