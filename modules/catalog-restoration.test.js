import {createCatalog} from './catalog.js';
import {restoreArtifact} from './artifact-contract.js';
export function testCatalogRestoration(registry=createCatalog(),restore=restoreArtifact){
 const results=[];
 for(const e of registry.discover({lifecycle:'all'})){
  const f=e.capabilities;
  if(!f.restore){results.push({id:e.id,version:e.version,status:'service-only'});continue}
  const samples=e.id==='world'?[f.generate(77,.5),f.generate(77,1),f.generate(123,1.5)]:f.founders().map(g=>f.generate(g));
  for(const [i,payload] of samples.entries()){
   const record=JSON.parse(JSON.stringify({schema:'artifact-001',id:e.id+'-'+i,name:'Regression specimen',module:e.id,version:e.version,payload,dependencies:e.dependencies}));
   if(JSON.stringify(payload)!==JSON.stringify(restore(registry,record)))throw Error('Round trip mismatch '+e.id+' '+e.version+' specimen '+i);
  }
  results.push({id:e.id,version:e.version,status:'pass',samples:samples.length});
 }
 return results;
}
