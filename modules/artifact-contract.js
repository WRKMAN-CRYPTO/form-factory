// Portable artifact envelope. No storage, renderer or generator dependencies.
const token=s=>typeof s==='string'&&s.trim().length>0;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function validateArtifact(r){
 if(!object(r)||r.schema!=='artifact-001'||!['id','name','module','version'].every(k=>token(r[k]))||!object(r.payload))throw Error('Invalid artifact record');
 if(r.dependencies!==undefined&&(!Array.isArray(r.dependencies)||r.dependencies.some(d=>!object(d)||!token(d.id)||!token(d.version))))throw Error('Invalid artifact dependencies');
 return JSON.parse(JSON.stringify(r));
}
export function restoreArtifact(registry,record){
 const r=validateArtifact(record);
 registry.check(r.module,r.version);
 for(const d of r.dependencies||[])registry.check(d.id,d.version);
 return registry.invoke(r.module,r.version,'restore',[r.payload],{restore:true});
}
