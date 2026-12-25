// Tree production cartridge: original WORK ROOM generator and immutable parent exports.
import './tree-colony-001/form.js';
import './tree-colony-001/tree.js';
import './tree-colony-001/bloodlines.js';
import {batchRecipe,digest,same} from './batch.js';
const T=globalThis.Tree,Studio=globalThis.FORM.studio;
export const TREE_FAMILIES=Object.freeze(globalThis.TreeBloodlines.map(p=>Object.freeze({...p,genome:Object.freeze({...p.genome})})));
export const TREE_MACHINES=Object.freeze(TREE_FAMILIES.map(p=>Object.freeze({id:p.family+'-v1',name:p.family[0].toUpperCase()+p.family.slice(1)+' nursery',kind:'production',version:1,family:p.family})));
export const TREE_BLUEPRINTS=Object.freeze(TREE_MACHINES.map(m=>Object.freeze({id:m.family+'-tree-shipment-v1',machineId:m.id,version:1,kind:'production',maxQuantity:20,defaultQuantity:20,family:m.family})));
export const parentFor=family=>TREE_FAMILIES.find(p=>p.family===family);
export function validTree(family,quantity){return !!parentFor(family)&&Number.isInteger(quantity)&&quantity>=1&&quantity<=20}
export function treeRecipe(order,index){
 if(!validTree(order.family,order.quantity)||!Number.isInteger(order.seed)||order.seed<0||order.seed>0xffffffff||!Number.isInteger(index)||index<0||index>=order.quantity)throw Error('Invalid tree recipe');
 return {family:order.family,index,seed:(order.seed+Math.imul(index,0x9e3779b9))>>>0};
}
// Quantize positions, not topology, to avoid insignificant engine-specific trig rounding.
function meshDigest(model){
 const lines=model.obj.split('\n').map(line=>line.startsWith('v ')?'v '+line.slice(2).split(' ').map(x=>Math.round(Number(x)*1e5)).join(' '):line);
 return digest([lines,model.mtl]);
}
export function materializeTree(r){
 const p=parentFor(r.family);if(!p||!Number.isInteger(r.seed)||r.seed<0||r.seed>0xffffffff)throw Error('Invalid tree specimen');
 // Preserve depth and branch seed. The selected family never changes. Bounded retry
 // uses the same seed schedule on worker and coordinator; only valid geometry can ship.
 for(let attempt=0;attempt<4;attempt++){
  const generation=(r.seed+Math.imul(attempt,19391))>>>0;
  const g={...T.children(p.genome,generation,.15)[1],depth:p.genome.depth};
  try{
   const model=T.make(Studio,g,{seed:p.seed}),i=model.inspection;
   if(i.triangles<1||i.triangles>1000||i.edge_errors||i.orientation_errors||i.degenerate_triangles||!i.bounds_m.flat().every(Number.isFinite)||!model.foliageTriangles)throw Error('Geometry rejected');
   const item={...r,attempt,genome:model.genome,meshSeed:p.seed,triangles:i.triangles,skeletonTriangles:model.skeletonTriangles,foliageTriangles:model.foliageTriangles,digest:meshDigest(model)};
   return {item,model};
  }catch(e){if(attempt===3)throw Error('No valid tree after four attempts: '+e.message)}
 }
}
export const manufactureTree=(order,index)=>materializeTree(treeRecipe(order,index)).item;
export const treeBatch=batchRecipe('specimens',manufactureTree);
export function treeArtifact(cp,order){return {format:'tree-shipment-v1',generator:T.VERSION,mutation:.15,family:order.family,quantity:order.quantity,seed:order.seed,parent:structuredClone(parentFor(order.family)),specimens:structuredClone(cp.specimens)}}
export function expandTreeShipment(a){
 if(a.format!=='tree-shipment-v1'||!validTree(a.family,a.quantity)||!same(a.parent,parentFor(a.family))||a.generator!==T.VERSION||a.mutation!==.15||!Array.isArray(a.specimens)||a.specimens.length!==a.quantity)throw Error('Invalid tree shipment');
 return {...a,specimens:a.specimens.map((item,i)=>{const full=materializeTree(treeRecipe(a,i));if(!same(item,full.item))throw Error('Tree specimen mismatch');return {...item,model:full.model}})};
}
