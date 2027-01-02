// Optical mapping only. Independent width/height ratios preserve normalized aperture coordinates.
import {frustum} from './aperture-passage.js';
export function opticalPair(a,b){
 const sx=b.w/a.w,sy=b.h/a.h,sz=Math.sqrt(sx*sy);
 const dot=(p,q)=>p.reduce((s,v,i)=>s+v*q[i],0);
 function point(p){const d=p.map((v,i)=>v-a.origin[i]),x=-dot(d,a.x)*sx,y=dot(d,a.y)*sy,z=-dot(d,a.z)*sz;return b.origin.map((v,i)=>v+x*b.x[i]+y*b.y[i]+z*b.z[i])}
 return {point,projection:(eye,near=.05,far=100)=>frustum(b,point(eye),near,far),ratios:[sx,sy,sz]};
}
