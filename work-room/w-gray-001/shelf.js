import {validateArtifact,restoreArtifact} from '../../modules/artifact-contract.js';
export const VERSION='shelf-003';
export function classifyShelf(records,registry){
 const imports=[],landscapes=[],perceptions=[],bodies=[],rejected=[];
 for(const raw of records){try{
  const r=validateArtifact(raw);
  if(r.module==='composition'){if(r.payload.geometry?.artifact?.obj&&r.payload.material?.profile)imports.push(r);else throw Error('Invalid composition');continue}
  if(!['world','perception','locomotion','geology'].includes(r.module))continue;
  registry.check(r.module,r.version);
  for(const d of r.dependencies||[])registry.check(d.id,d.version);
  if(r.module==='geology'){const recipe=restoreArtifact(registry,r);const mesh=registry.invoke(r.module,r.version,'generate',[recipe.genome,recipe.seed]);const profile=hex=>Object.fromEntries(['red','green','blue'].map((k,i)=>[k,parseInt(hex.slice(1+i*2,3+i*2),16)/255]));r.payload={...recipe,geometry:{artifact:{obj:mesh.obj}},material:{profile:profile('#646c60')},regions:Object.fromEntries(Object.entries(mesh.palette).map(([k,v])=>[k,profile(v)]))};imports.push(r)}
  else if(r.module==='world'){if(!r.payload.grid||!r.payload.trees)throw Error('Invalid world');landscapes.push(r)}
  else {r.payload=restoreArtifact(registry,r);(r.module==='locomotion'?bodies:perceptions).push(r)}
 }catch(e){rejected.push({id:raw?.id,reason:e.message})}}
 return {imports,landscapes,perceptions,bodies,rejected};
}
export function restoreLandscape(registry,record){return restoreArtifact(registry,record)}
