// FORM grass shipment cartridge. Recipes are lossless: seed + fixed parameters + immutable meshes.
import {batchRecipe,digest,same} from './batch.js';
export {digest};
import './grass-colony-001/colony.js';
import './grass-colony-001/bloodlines.js';
const C=globalThis.Colony,B=globalThis.Bloodlines;
export const GRASS_MACHINE=Object.freeze({id:'grass-v1',name:'Grass nursery',kind:'production',version:1});
export const GRASS_BLUEPRINT=Object.freeze({id:'grass-colony-shipment-v1',machineId:GRASS_MACHINE.id,version:1,kind:'production',maxQuantity:20,defaultQuantity:20,minTufts:40,maxTufts:900,defaultTufts:520});
export const BLOODLINES=Object.freeze(B.map(x=>Object.freeze({...x,genome:Object.freeze({...x.genome})})));
export const validGrass=(q,n)=>Number.isInteger(q)&&q>=1&&q<=20&&Number.isInteger(n)&&n>=40&&n<=900;
export function recipe(order,index){
 if(!validGrass(order.quantity,order.tufts)||!Number.isInteger(order.seed)||order.seed<0||order.seed>0xffffffff||!Number.isInteger(index)||index<0||index>=order.quantity)throw Error('Invalid grass recipe');
 // Distinct seeds (odd multiplier), five controlled patch strengths across one shipment.
 return {index,seed:(order.seed+Math.imul(index,0x9e3779b9))>>>0,count:order.tufts,patch:[.45,.6,.75,.9,1][index%5],mode:'mix'};
}
export function materialize(r){const placements=C.generate(r),stats=C.stats(placements);return {version:C.VERSION,areaMeters:[4,4],...r,placements,stats,digest:digest(placements)}}
export function manufacture(order,index){const {placements,...item}=materialize(recipe(order,index));return item}
export const {start:grassStart,advance:grassAdvance,validCheckpoint:validGrassCheckpoint,verify:verifyGrass}=batchRecipe('colonies',manufacture);
export function grassArtifact(cp,order){return {format:'grass-colony-shipment-v1',generator:C.VERSION,quantity:order.quantity,tufts:order.tufts,seed:order.seed,bloodlines:BLOODLINES,colonies:cp.colonies.map(x=>structuredClone(x))}}
export function expandShipment(artifact){
 if(artifact.format!=='grass-colony-shipment-v1'||!validGrass(artifact.quantity,artifact.tufts)||artifact.colonies.length!==artifact.quantity)throw Error('Invalid grass shipment');
 const colonies=artifact.colonies.map((item,i)=>{const expected=manufacture(artifact,i);if(!same(item,expected))throw Error('Shipment recipe mismatch');const full=materialize(recipe(artifact,i));return full});
 return {...artifact,colonies};
}
