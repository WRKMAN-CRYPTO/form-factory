import assert from 'node:assert/strict';
import {frame,pair} from '../../modules/aperture-passage.js';
import {opticalPair} from '../../modules/aperture-optics.js';
const rect=(w,h,origin=[0,0,0],angle=0)=>{
 const c=Math.cos(angle),s=Math.sin(angle);
 return frame([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>[origin[0]+x*c,origin[1]+y,origin[2]-x*s]));
};
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, a+' != '+b);
function project(f,p){
 const d=sub(p,f.eye),z=dot(d,f.forward),rx=-dot(d,f.rightAxis),y=dot(d,f.up);
 return [(rx*f.near/z+f.right)/(f.right-f.left),(y*f.near/z-f.bottom)/(f.top-f.bottom)];
}
let count=0;
for(const [w,h] of [[2,2],[3,.65],[.65,3],[.025,.05],[.005,.005]])for(const [dw,dh] of [[2,2],[w,h],[.005,.005],[4,3]])for(const eye of [[0,0,4],[.15,.1,1],[0,0,.01]]) {
 const a=rect(w,h),b=rect(dw,dh,[12,3,7],.71),m=opticalPair(a,b),f=m.projection(eye);
 // Each source corner maps to the corresponding virtual pixel without scale.
 for(const [x,y,u,v] of [[-w/2,-h/2,0,0],[w/2,-h/2,1,0],[w/2,h/2,1,1],[-w/2,h/2,0,1]]){
  const p=project(f,m.point([x,y,0]));approx(p[0],u);approx(p[1],v);
 }
 // equal dimensions in destination stay equal in physical source-plane image.
 const position=(x,y,z)=>b.origin.map((n,i)=>n+b.x[i]*x+b.y[i]*y+b.z[i]*z);
 const p=project(f,position(0,0,2)),q=project(f,position(.1,0,2)),r=project(f,position(0,.1,2));
 approx(Math.abs(q[0]-p[0])*w,Math.abs(r[1]-p[1])*h);
 approx(f.clip[0],Math.min(1,dw/w));approx(f.clip[1],Math.min(1,dh/h));
 approx(Math.hypot(...sub(m.point([.5,.6,.7]),m.point([0,0,0]))),Math.hypot(.5,.6,.7));
 assert.ok(f.near>0&&f.near<eye[2]);
 assert.ok(dot(sub(position(0,0,-.1),f.clipPlane.origin),f.clipPlane.normal)<0);
 count++;
}
const a=rect(2,2),b=rect(2,2,[12,0,0]);assert.ok(pair(a,b).crossing([0,0,1],[0,0,-1],.2));assert.throws(()=>pair(a,rect(1,2)));assert.throws(()=>opticalPair(a,b).projection([0,0,0]));
console.log(count+' optical combinations passed; physical unequal-size rejection and crossing unchanged.');
