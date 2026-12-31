import {layout,allowed,center,width} from '../work-room/one-rock-cave-001/layout.js';
export const VERSION='cavern-001';
export function restore(p){
 if(!p||p.recipe!==VERSION||!Number.isSafeInteger(p.seed)||p.seed<0||p.seed>4294967295||typeof p.source?.id!=='string'||!p.source.id||p.source.module!=='geology'||!['geology-001','geology-002'].includes(p.source.version))throw Error('Invalid cavern recipe');
 return {recipe:VERSION,seed:p.seed,source:{id:p.source.id,module:p.source.module,version:p.source.version}};
}
export function generate(registry,recipe,artifact){
 const p=restore(recipe);
 if(!artifact||artifact.schema!=='artifact-001'||artifact.id!==p.source.id||artifact.module!==p.source.module||artifact.version!==p.source.version)throw Error('Geological source mismatch');
 const g=registry.invoke(artifact.module,artifact.version,'restore',[artifact.payload]);
 const mesh=registry.invoke(artifact.module,artifact.version,'generate',[g.genome,g.seed]);
 const instances=layout(p.seed);
 return {recipe:p,mesh,instances,triangles:mesh.inspection.triangles*instances.length};
}
export {allowed,center,width};
