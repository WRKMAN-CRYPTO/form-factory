import {circuit} from './w-circuit.js';
export function embodied(){
 const graph=circuit(),objects=new Map();
 function add(id,w,kind,x,y,fn){if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isSafeInteger(w)||w<0)throw Error('Invalid position');graph.add(id,w,kind,fn);objects.set(id,{id,w,x,y,kind})}
 function move(id,w,x,y){const o=objects.get(id);if(!o||!Number.isSafeInteger(w)||w<0||!Number.isFinite(x)||!Number.isFinite(y))throw Error('Invalid move');Object.assign(o,{w,x,y});graph.nodes.get(id).w=w}
 return {graph,objects,add,move,snapshot:()=>({objects:[...objects.values()].map(o=>({...o})),links:graph.snapshot().links})}
}
