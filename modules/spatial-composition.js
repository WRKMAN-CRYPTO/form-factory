// Spatial instance contract; existing spatial.js registers generator adapters.
export const VERSION='spatial-001';
const nonempty=v=>typeof v==='string'&&v.trim().length>0;
export function instance(raw){
 if(!raw||!nonempty(raw.id)||!nonempty(raw.artifactId)||!Number.isSafeInteger(raw.w)||raw.w<0)throw Error('Invalid spatial identity');
 const {x=0,y=0,z=0,angle=0,scale=1}=raw;
 if(![x,y,z,angle,scale].every(Number.isFinite)||scale<=0)throw Error('Invalid spatial transform');
 const result={id:raw.id,artifactId:raw.artifactId,w:raw.w,x,y,z,angle,scale};
 if(raw.q!==undefined){
  if(!Array.isArray(raw.q)||raw.q.length!==4||!raw.q.every(Number.isFinite)||Math.abs(Math.hypot(...raw.q)-1)>1e-6)throw Error('Invalid spatial orientation');
  result.q=[...raw.q];
 }
 return result;
}
export function normalize(raw){
 if(raw?.schema!==VERSION||!Array.isArray(raw.instances))throw Error('Invalid spatial composition');
 const instances=raw.instances.map(instance),ids=new Set();
 for(const i of instances){if(ids.has(i.id))throw Error('Duplicate instance identity');ids.add(i.id)}
 return {schema:VERSION,instances};
}
export const create=()=>normalize({schema:VERSION,instances:[]});
export const add=(s,i)=>normalize({...s,instances:[...s.instances,i]});
export function update(s,id,patch){
 if(!s.instances.some(i=>i.id===id))throw Error('Unknown instance');
 if('id' in patch||'artifactId' in patch)throw Error('Identity is immutable');
 return normalize({...s,instances:s.instances.map(i=>i.id===id?{...i,...patch}:i)});
}
export const remove=(s,id)=>normalize({...s,instances:s.instances.filter(i=>i.id!==id)});
export const atWorld=(s,w)=>s.instances.filter(i=>i.w===w);

