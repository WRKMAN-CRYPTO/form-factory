// Visual genetics adapter: profiles are data, not meshes or executable shaders.
(function(root){
'use strict';
function registerVisual(registry,id,kernel,kind,{lifecycle='experimental'}={}){
 if(!['surface','perception'].includes(kind))throw Error('Unknown visual kind');
 const copy=x=>JSON.parse(JSON.stringify(x));
 const generate=g=>({version:kernel.VERSION,kind,profile:kernel.normalize(copy(g))});
 const capabilities={
  founders:(...args)=>copy(kernel.initial(...args)),constraints:()=>copy(kernel.ranges),
  normalize:g=>kernel.normalize(copy(g)),breed:(g,n,s)=>kernel.breed(copy(g),n,s),
  generate,[kind]:g=>generate(g).profile,
  restore:r=>{if(r.version!==kernel.VERSION||r.kind!==kind)throw Error('Visual record mismatch');return generate(r.profile)}
 };
 if(kernel.crossbreed)capabilities.crossbreed=(a,b,n,s)=>kernel.crossbreed(copy(a),copy(b),n,s);
 if(kernel.identity)capabilities.identity=g=>kernel.identity(copy(g));
 return registry.register({id,version:kernel.VERSION,lifecycle,capabilities});
}
const api={registerVisual};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FormVisual=api;
})(globalThis);
