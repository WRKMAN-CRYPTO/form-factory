import {validateArtifact,restoreArtifact} from '../../modules/artifact-contract.js';
export const VERSION='shelf-002';
export function classifyShelf(records,registry){
 const imports=[],landscapes=[],perceptions=[],bodies=[],rejected=[];
 for(const raw of records){try{
  const r=validateArtifact(raw);
  if(r.module==='composition'){if(r.payload.geometry?.artifact?.obj&&r.payload.material?.profile)imports.push(r);else throw Error('Invalid composition');continue}
  if(!['world','perception','locomotion'].includes(r.module))continue;
  registry.check(r.module,r.version);
  for(const d of r.dependencies||[])registry.check(d.id,d.version);
  if(r.module==='world'){if(!r.payload.grid||!r.payload.trees)throw Error('Invalid world');landscapes.push(r)}
  else {r.payload=restoreArtifact(registry,r);(r.module==='locomotion'?bodies:perceptions).push(r)}
 }catch(e){rejected.push({id:raw?.id,reason:e.message})}}
 return {imports,landscapes,perceptions,bodies,rejected};
}
export function restoreLandscape(registry,record){return restoreArtifact(registry,record)}
