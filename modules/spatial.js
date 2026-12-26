// Spatial adapters. World output is a scene description, not a single mesh.
(function(root){
'use strict';
function registerCorridor(registry,kernel,studio){
 const generate=g=>kernel.make(studio,kernel.normalize(g));
 return registry.register({id:'corridor',version:kernel.VERSION,lifecycle:'experimental',capabilities:{
 founders:()=>kernel.initial(),constraints:()=>JSON.parse(JSON.stringify(kernel.ranges)),
 normalize:g=>kernel.normalize(g),breed:(g,n,s)=>kernel.breed(g,n,s),
 generate,architecture:g=>generate(g),inspect:a=>({geometry:a.inspection,clearance:a.clearance}),
 restore:r=>{if(r.version!==kernel.VERSION||r.seed!==kernel.SEED)throw Error('Corridor record mismatch');return generate(r.genome)}
 }});
}
function registerWorld(registry,kernel,rock,colony){
 registry.register({id:'grass-field',version:colony.VERSION,lifecycle:'experimental',capabilities:{field:(...a)=>colony.field(...a)}});
 const generate=(seed=77,density=1)=>kernel.generate(seed,density);
 return registry.register({id:'world',version:kernel.VERSION,lifecycle:'experimental',
 dependencies:[{id:'rock',version:rock.VERSION},{id:'grass-field',version:colony.VERSION}],
 capabilities:{generate,environment:generate,inspect:w=>({size:w.size,terrainTriangles:w.terrainTriangles,counts:w.counts}),
 restore:r=>{if(r.version!==kernel.VERSION)throw Error('World record mismatch');return generate(r.seed,r.density)}}
 });
}
const api={registerCorridor,registerWorld};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FormSpatial=api;
})(globalThis);
