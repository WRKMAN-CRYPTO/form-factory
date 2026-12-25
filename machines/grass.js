// FORM grass shipment cartridge. Recipes are lossless: seed + fixed parameters + immutable meshes.
import './grass-colony-001/colony.js';
import './grass-colony-001/bloodlines.js';
const C=globalThis.Colony,B=globalThis.Bloodlines;
export const GRASS_MACHINE=Object.freeze({id:'grass-v1',name:'Grass nursery',kind:'production',version:1});
export const GRASS_BLUEPRINT=Object.freeze({id:'grass-colony-shipment-v1',machineId:GRASS_MACHINE.id,version:1,kind:'production',maxQuantity:20,defaultQuantity:20,minTufts:40,maxTufts:900,defaultTufts:520});
export const BLOODLINES=Object.freeze(B.map(x=>Object.freeze({...x,genome:Object.freeze({...x.genome})})));
export const validGrass=(q,n)=>Number.isInteger(q)&&q>=1&&q<=20&&Number.isInteger(n)&&n>=40&&n<=900;
export const grassStart=()=>({next:0,colonies:[],computeMs:0});
// Two deterministic 32-bit checksums for accidental corruption, NOT a cryptographic signature.
// Ledger inspection regenerates the complete placement list separately, not just its checksum.
export function digest(placements){let a=2166136261,b=0x9e3779b9;const s=JSON.stringify(placements);for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}
export function recipe(order,index){
 if(!validGrass(order.quantity,order.tufts)||!Number.isInteger(order.seed)||order.seed<0||order.seed>0xffffffff||!Number.isInteger(index)||index<0||index>=order.quantity)throw Error('Invalid grass recipe');
 // Distinct seeds (odd multiplier), five controlled patch strengths across one shipment.
 return {index,seed:(order.seed+Math.imul(index,0x9e3779b9))>>>0,count:order.tufts,patch:[.45,.6,.75,.9,1][index%5],mode:'mix'};
}
export function materialize(r){const placements=C.generate(r),stats=C.stats(placements);return {version:C.VERSION,areaMeters:[4,4],...r,placements,stats,digest:digest(placements)}}
export function manufacture(order,index){const {placements,...item}=materialize(recipe(order,index));return item}
export function grassAdvance(cp,order,budget=2){if(!Number.isInteger(budget)||budget<1||budget>3)throw Error('Invalid grass budget');const begin=performance.now(),colonies=cp.colonies.slice(),end=Math.min(order.quantity,cp.next+budget);for(let i=cp.next;i<end;i++)colonies.push(manufacture(order,i));return {next:end,colonies,computeMs:cp.computeMs+performance.now()-begin}}
function canonical(x){return Array.isArray(x)?x.map(canonical):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x}
function same(a,b){return JSON.stringify(canonical(a))===JSON.stringify(canonical(b))}
export function validGrassCheckpoint(cp,prev,order){
 if(!cp||!Number.isInteger(cp.next)||cp.next<=prev.next||cp.next>Math.min(order.quantity,prev.next+3)||!Array.isArray(cp.colonies)||cp.colonies.length!==cp.next||!Number.isFinite(cp.computeMs)||cp.computeMs<prev.computeMs||cp.computeMs>1e7)return false;
 return cp.colonies.every((x,i)=>i<prev.next?same(x,prev.colonies[i]):same(x,manufacture(order,i)));
}
export function verifyGrass(cp,order){return !!cp&&cp.next===order.quantity&&Array.isArray(cp.colonies)&&cp.colonies.length===order.quantity&&new Set(cp.colonies.map(x=>x.seed)).size===order.quantity&&cp.colonies.every((x,i)=>same(x,manufacture(order,i)))}
export function grassArtifact(cp,order){return {format:'grass-colony-shipment-v1',generator:C.VERSION,quantity:order.quantity,tufts:order.tufts,seed:order.seed,bloodlines:BLOODLINES,colonies:cp.colonies.map(x=>structuredClone(x))}}
export function expandShipment(artifact){
 if(artifact.format!=='grass-colony-shipment-v1'||!validGrass(artifact.quantity,artifact.tufts)||artifact.colonies.length!==artifact.quantity)throw Error('Invalid grass shipment');
 const colonies=artifact.colonies.map((item,i)=>{const expected=manufacture(artifact,i);if(!same(item,expected))throw Error('Shipment recipe mismatch');const full=materialize(recipe(artifact,i));return full});
 return {...artifact,colonies};
}
