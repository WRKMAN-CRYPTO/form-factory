// Shared adapter for FORM geometry cartridges. Original kernels remain unchanged.
(function(root){
'use strict';
function registerGeometry(registry,id,kernel,studio,{lifecycle='experimental',seeded=false,familyFounders=false}={}){
 const copy=x=>JSON.parse(JSON.stringify(x));
 const founders=(family)=>copy(Array.isArray(kernel.initial)?kernel.initial:familyFounders?kernel.initial(family??kernel.FAMILIES[0]):kernel.initial());
 const generate=(genome,options={})=>{
  if(!seeded&&options.seed!==undefined&&options.seed!==kernel.SEED)throw Error('Generator uses fixed seed');
  return kernel.make(studio,kernel.normalize(copy(genome)),options);
 };
 return registry.register({id,version:kernel.VERSION,lifecycle,capabilities:{
  founders, constraints:()=>copy(kernel.limits), normalize:g=>kernel.normalize(copy(g)),
  breed:(g,generation,spread)=>kernel.children(copy(g),generation,spread),
  generate, inspect:artifact=>copy(artifact.inspection),
  restore:record=>{if(record.version!==kernel.VERSION)throw Error('Version mismatch');return generate(record.genome,{...record.options,seed:record.seed})}
 }});
}
const api={registerGeometry};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FormGeometry=api;
})(globalThis);
