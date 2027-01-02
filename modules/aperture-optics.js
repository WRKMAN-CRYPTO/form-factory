// Optical mapping only: a rigid view through the source opening, clipped by the exit.
// Independent dimensions never scale the scene or the observer.
import {frustum} from './aperture-passage.js';
export function opticalPair(a,b){
 const dot=(p,q)=>p.reduce((s,v,i)=>s+v*q[i],0);
 const point=p=>{
  const d=p.map((v,i)=>v-a.origin[i]),x=-dot(d,a.x),y=dot(d,a.y),z=-dot(d,a.z);
  return b.origin.map((v,i)=>v+x*b.x[i]+y*b.y[i]+z*b.z[i]);
 };
 // The virtual screen has source dimensions in the destination's rigid frame.
 const screen={...b,w:a.w,h:a.h};
 // Clip in render-target UV, not by resizing its contents.
 const clip=[Math.min(1,b.w/a.w),Math.min(1,b.h/a.h)];
 return {point,projection:(eye,near=.05,far=100)=>{
  const mapped=point(eye),distance=-dot(mapped.map((v,i)=>v-b.origin[i]),b.z);
  if(!(distance>0))throw Error('Eye must be in front of source');
  return {...frustum(screen,mapped,Math.min(near,distance*.5),far),clip};
 },ratios:[b.w/a.w,b.h/a.h,1]};
}
