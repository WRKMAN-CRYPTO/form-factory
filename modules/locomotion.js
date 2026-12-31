import {founders,breed,cross} from '../work-room/locomotion-breed-001/genome.js?v=003';
export function restore(payload){
 const g=payload?.genome;
 if(!g||typeof g.name!=='string'||!Object.entries({speed:[2,9],accel:[1,25],brake:[.5,30],traction:[.5,20]}).every(([k,[a,b]])=>Number.isFinite(g[k])&&g[k]>=a&&g[k]<=b))throw Error('Invalid locomotion genome');
 return JSON.parse(JSON.stringify(payload));
}
export function registerLocomotion(r){
 return r.register({id:'locomotion',version:'locomotion-001',lifecycle:'experimental',capabilities:{founders:()=>JSON.parse(JSON.stringify(founders)),breed,cross,generate:g=>restore({genome:g,generation:0,parents:g.lineage||[]}),restore}});
}
