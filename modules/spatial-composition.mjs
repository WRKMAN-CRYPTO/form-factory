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
 if(raw.size!==undefined){
  if(!Array.isArray(raw.size)||raw.size.length!==3||!raw.size.every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid spatial size');
  result.size=[...raw.size];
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
// A clone shares its immutable artifact reference, never its mutable transform arrays.
export function duplicate(s,id,newId){
 const source=s.instances.find(i=>i.id===id);
 if(!source)throw Error('Unknown instance');
 return add(s,{...source,id:newId});
}
export function update(s,id,patch){
 if(!s.instances.some(i=>i.id===id))throw Error('Unknown instance');
 if('id' in patch||'artifactId' in patch)throw Error('Identity is immutable');
 return normalize({...s,instances:s.instances.map(i=>i.id===id?{...i,...patch}:i)});
}
export const remove=(s,id)=>normalize({...s,instances:s.instances.filter(i=>i.id!==id)});
export const atWorld=(s,w)=>s.instances.filter(i=>i.w===w);



// Absolute local-axis scale; legacy scalar and yaw remain valid without migration.
export const sizeOf=o=>o.size?[...o.size]:[o.scale,o.scale,o.scale];
export function orientationOf(o){
 if(o.q)return [...o.q];
 const h=(o.angle%360)*Math.PI/360;
 return [0,Math.sin(h),0,Math.cos(h)];
}
const multiply=(a,b)=>[
 a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
 a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
 a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
 a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
];
export function transform(s,id,mode,axis,delta){
 const o=s.instances.find(i=>i.id===id);
 if(!o||!Number.isFinite(delta))throw Error('Invalid transform target or step');
 const index=['x','y','z'].indexOf(axis);
 if(index<0&&!(mode==='scale'&&axis==='all'))throw Error('Invalid transform axis');
 if(mode==='translate')return update(s,id,{[axis]:o[axis]+delta});
 if(mode==='rotate'){
  const half=(delta%360)*Math.PI/360,inc=[0,0,0,Math.cos(half)];inc[index]=Math.sin(half);
  const q=multiply(inc,orientationOf(o)),n=Math.hypot(...q);
  return update(s,id,{q:q.map(v=>v/n)});
 }
 if(mode==='scale'){
  if(delta<=0)throw Error('Invalid scale factor');
  const size=sizeOf(o).map((v,i)=>axis==='all'||i===index?v*delta:v);
  if(size.some(v=>!Number.isFinite(v)||v<.001||v>1000))throw Error('Scale limit .001–1000');
  return update(s,id,{size});
 }
 throw Error('Unknown transform mode');
}
// CPU equivalent of the renderer's origin-pivot transform, useful for selection outlines.
export function point(o,p){
 const q=orientationOf(o),size=sizeOf(o),v=p.map((x,i)=>x*size[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const u=cross(q,v),t=cross(q,u.map((x,i)=>x+q[3]*v[i]));
 return v.map((x,i)=>x+2*t[i]+o[['x','y','z'][i]]);
}
