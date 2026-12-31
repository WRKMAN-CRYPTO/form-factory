import {founder,generate as mesh} from '../work-room/geological-founder-001/founder.js';
export const VERSION='geology-001';
export function restore(p){if(!p||!Number.isSafeInteger(p.seed)||p.seed<0||p.seed>4294967295||!p.genome||!Object.keys(founder).every(k=>Number.isFinite(p.genome[k])&&p.genome[k]>=0&&p.genome[k]<=1))throw Error('Invalid geological recipe');return {genome:Object.fromEntries(Object.keys(founder).map(k=>[k,p.genome[k]])),seed:p.seed}}
export function generate(g=founder,seed=77){const p=restore({genome:g,seed});return mesh(p.genome,p.seed)}
export function registerGeology(r){return r.register({id:'geology',version:VERSION,lifecycle:'experimental',capabilities:{founders:()=>[{...founder}],generate,restore}})}

import {breed,generate as descendantMesh} from './geology-bloodline.js';
export function registerGeologyBloodline(r){return r.register({id:'geology',version:'geology-002',lifecycle:'experimental',capabilities:{founders:()=>[{...founder}],breed,restore,generate:(g=founder,seed=77)=>{const p=restore({genome:g,seed});return descendantMesh(p.genome,p.seed)}}})}
