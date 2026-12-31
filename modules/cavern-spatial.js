// Adapt the original cave layout's X, Z, negative Y rotation order to FORM's quaternion convention.
import {restore,allowed,center} from './geological-recipes.js';
export {restore,allowed,center};
const mul=(a,b)=>[
 a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
 a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
 a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
 a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
];
export function orientation({angle,tilt,roll}){
 const x=tilt/2,y=-angle/2,z=roll/2;
 return mul(mul([0,Math.sin(y),0,Math.cos(y)],[0,0,Math.sin(z),Math.cos(z)]),[Math.sin(x),0,0,Math.cos(x)]);
}
export function transforms(result,w){
 return result.instances.map((p,i)=>({id:'cavern-'+w+'-'+i,artifactId:result.recipe.source.id,w,x:p.x,y:p.y,z:p.z,angle:0,scale:p.scale,q:orientation(p)}));
}
export function safePosition(x,z){
 return allowed(x,z)?{x,z}:{x:center(3),z:3};
}
export function move(s,x,z){
 // Small substeps keep a long click or custom locomotion from jumping through walls.
 const n=Math.max(1,Math.ceil(Math.hypot(x-s.x,z-s.z)/.08));
 let ox=s.x,oz=s.z;
 for(let i=0;i<n;i++){const nx=s.x+(x-s.x)*(i+1)/n,nz=s.z+(z-s.z)*(i+1)/n;if(allowed(nx,oz))ox=nx;if(allowed(ox,nz))oz=nz;}
 return {...s,x:ox,z:oz,heading:Math.hypot(ox-s.x,oz-s.z)>.0001?Math.atan2(ox-s.x,oz-s.z)*180/Math.PI:s.heading};
}
