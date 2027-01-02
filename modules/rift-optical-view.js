// Adapter for Rift's persisted endpoint geometry; never writes the link ledger.
import {frame} from './aperture-passage.js';
import {opticalPair} from './aperture-optics.js?v=019c';
export const VERSION='rift-optical-019d';
export const MIN=.005;
export function endpointFrame(e,back=false){
 const a=(e.angle||0)*Math.PI/180+(back?Math.PI:0),c=Math.cos(a),s=Math.sin(a);
 return frame([[-e.width/2,-e.height/2],[e.width/2,-e.height/2],[e.width/2,e.height/2],[-e.width/2,e.height/2]].map(([x,y])=>[e.x+x*c,e.y+y,e.z-x*s]));
}
export function opticalView(source,exit,cam){
 if(!source.optical||source.type!=='view-only'||!exit||cam?.projection!=='perspective')return null;
 const f=endpointFrame(source),delta=cam.center.map((v,i)=>v-f.origin[i]);
 const d=delta.reduce((sum,v,i)=>sum+v*f.z[i],0);
 if(Math.abs(d)<.0001)return null;
 const back=d<0;
 return {frustum:opticalPair(endpointFrame(source,back),endpointFrame(exit,back)).projection(cam.center),back};
}
export function monitorSize(e){
 if(!e.optical)return [192,192];
 const ratio=e.width/e.height;
 return [Math.max(1,Math.round(256*Math.min(1,ratio))),Math.max(1,Math.round(256*Math.min(1,1/ratio)))];
}
