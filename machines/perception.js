// FACTORY-006: exact Work Room optics kernels, namespaced for concurrent cartridges.
import './perception/profiles-001.js';
import './perception/profiles-002.js';
import {batchRecipe,canonical,digest,same} from './batch.js';
const kernels={'001':globalThis.Perception001,'002':globalThis.Perception002};
export const PERCEPTION_SCENE=Object.freeze({version:'world-gray-001',seed:77,density:1,triangles:488862});
export const PERCEPTION_MACHINES=Object.freeze(Object.keys(kernels).map(version=>Object.freeze({id:'perception-'+version+'-v1',name:'Perception '+version+' optics',kind:'production',version:1,perception:version})));
export const PERCEPTION_BLUEPRINTS=Object.freeze(PERCEPTION_MACHINES.map(m=>Object.freeze({id:'perception-'+m.perception+'-shipment-v1',machineId:m.id,version:1,kind:'production',perception:m.perception,maxQuantity:20,defaultQuantity:20})));
export const MUTATION=.25;
const own=(o,k)=>Object.hasOwn(o,k);
export function validPerception(version,quantity){return typeof version==='string'&&own(kernels,version)&&Number.isInteger(quantity)&&quantity>=1&&quantity<=20}
const uint=n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff;
export function perceptionRecipe(order,index){
 if(!validPerception(order.perception,order.quantity)||!uint(order.seed)||!Number.isInteger(index)||index<0||index>=order.quantity)throw Error('Invalid optics recipe');
 return {perception:order.perception,index,seed:(order.seed+Math.imul(index,0x9e3779b9))>>>0};
}
export function profileDigest(version,profile){return digest(canonical({version,scene:PERCEPTION_SCENE,profile}))}
export function materializePerception(r){
 if(!r||!validPerception(r.perception,1)||!uint(r.seed)||!Number.isInteger(r.index)||r.index<0||r.index>=20)throw Error('Invalid optics specimen');
 const p=kernels[r.perception],founders=r.perception==='001'?p.initial():p.founderNames.map((_,i)=>p.founder(i));
 const count=founders.length;
 // Rotate through every founder before repeating; seed selects rotation and exact mutation.
 const origin=(r.seed-Math.imul(r.index,0x9e3779b9))>>>0;
 const first=(origin%count+r.index)%count,parent=founders[first],generation=r.seed+1,slot=1+(r.seed>>>16)%3;
 // Every second full founder cycle in II is a cross; alternate by index as well
 // so that even smaller shipments can contain both types.
 const cross=r.perception==='002'&&(r.index+Math.floor(r.index/count))%2===1;
 const donorIndex=cross?(first+1+(origin>>>8)% (count-1)+Math.floor(r.index/count))%count:null;
 // Guarantee the donor is not the same founder (including after a wrap).
 const donor=cross?founders[donorIndex===first?(first+1)%count:donorIndex]:null;
 const profile=(cross?p.crossbreed(parent,donor,generation,MUTATION):p.breed(parent,generation,MUTATION))[slot];
 const name=parent.name.replace(/^[A-D] · /,'')+(donor?' × '+donor.name:'');
 const normalized=p.normalize({...profile,name});
 return {...r,version:p.VERSION,generation,slot,parent:parent.name,donor:donor?.name??null,donorWeight:donor?[.30,.50,.70][slot-1]:null,mutation:MUTATION,profile:normalized,digest:profileDigest(p.VERSION,normalized)};
}
export const manufacturePerception=(order,index)=>materializePerception(perceptionRecipe(order,index));
export const perceptionBatch=batchRecipe('profiles',manufacturePerception);
export function perceptionArtifact(cp,order){return {format:'perception-shipment-v1',version:kernels[order.perception].VERSION,perception:order.perception,quantity:order.quantity,seed:order.seed,mutation:MUTATION,scene:{...PERCEPTION_SCENE},profiles:structuredClone(cp.profiles)}}
export function verifyPerceptionShipment(a){
 if(!a||a.format!=='perception-shipment-v1'||!validPerception(a.perception,a.quantity)||!uint(a.seed)||a.version!==kernels[a.perception].VERSION||a.mutation!==MUTATION||!same(a.scene,PERCEPTION_SCENE)||!Array.isArray(a.profiles)||a.profiles.length!==a.quantity||!a.profiles.every((item,i)=>same(item,manufacturePerception(a,i))))throw Error('Invalid renderer shipment');
 return a;
}
export function previewURL(item){
 if(!same(item,materializePerception(item)))throw Error('Renderer recipe mismatch');
 const version=item.version,payload={version,scene:PERCEPTION_SCENE,profile:item.profile,digest:item.digest};
 // Only recipe data, no credentials, product ID or private ledger data.
 return 'https://forge-testbench.vercel.app/work-room/renderer-gray-'+item.perception+'/#factory='+encodeURIComponent(JSON.stringify(payload));
}
