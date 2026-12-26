// Mesh deformation adapter; no claim of FORM construction recipe compatibility.
(function(root){
'use strict';
function registerVigil(registry,kernel){
 const normalize=g=>{if(!Array.isArray(g)||g.length!==kernel.keys.length||g.some((v,i)=>!Number.isFinite(v)||v<kernel.ranges[i][0]||v>kernel.ranges[i][1]))throw Error('Invalid Vigil genome');return g.slice()};
 const breed=(g,seed,spread)=>{if(!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isFinite(spread)||spread<0||spread>.65)throw Error('Invalid breeding options');return kernel.breed(normalize(g),seed,spread)};
 const generate=g=>{g=normalize(g);return {version:kernel.VERSION,parent:'Last Vigil',genome:g,keys:kernel.keys.slice(),obj:kernel.mesh(g),mtl:kernel.mtl}};
 const inspect=a=>{const {v,f}=kernel.parse(a.obj);return {vertices:v.length,triangles:f.length,finite:v.every(p=>p.length===3&&p.every(Number.isFinite)),validIndices:f.every(t=>t.i.length===3&&t.i.every(i=>Number.isInteger(i)&&i>=0&&i<v.length)),degenerateTriangles:f.filter(t=>{const [a,b,c]=t.i.map(i=>v[i]);if(!a||!b||!c)return true;const u=b.map((x,i)=>x-a[i]),w=c.map((x,i)=>x-a[i]);return Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])<=1e-12}).length}};
 const restore=r=>{if(r.parent!=='Last Vigil'||![1,kernel.VERSION].includes(r.version))throw Error('Vigil record mismatch');const a=generate(r.genome);if((r.obj!==undefined&&r.obj!==a.obj)||(r.mtl!==undefined&&r.mtl!==a.mtl))throw Error('Vigil artifact mismatch');return a};
 return registry.register({id:'sword',version:kernel.VERSION,lifecycle:'experimental',capabilities:{founders:()=>breed(kernel.base,731,.28),constraints:()=>Object.fromEntries(kernel.keys.map((k,i)=>[k,kernel.ranges[i].slice()])),normalize,breed,generate,inspect,restore}});
}
const api={registerVigil};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FormVigil=api;
})(globalThis);
