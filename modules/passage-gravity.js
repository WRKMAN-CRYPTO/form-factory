// Constant acceleration, split at the exact plane intersection.
import {pair} from './aperture-passage.js';
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]);
export function advance(body,dt,entrance,exit,gravity,r=.12){
 const g=gravity[body.w],p=body.p,v=body.v;
 const at=t=>p.map((x,i)=>x+v[i]*t+.5*g[i]*t*t),vel=t=>v.map((x,i)=>x+g[i]*t);
 const plain={...body,p:at(dt),v:vel(dt)};
 if(body.w!==0)return plain;
 const z=dot(sub(p,entrance.origin),entrance.z),b=dot(v,entrance.z),a=.5*dot(g,entrance.z);
 if(z<=0)return plain;
 const roots=Math.abs(a)<1e-12?(b<0?[-z/b]:[]):b*b-4*a*z<0?[]:[(-b-Math.sqrt(b*b-4*a*z))/(2*a),(-b+Math.sqrt(b*b-4*a*z))/(2*a)];
 const t=roots.filter(t=>t>=0&&t<=dt&&b+2*a*t<0).sort((a,b)=>a-b)[0];
 if(t===undefined)return plain;
 const hit=at(t),d=sub(hit,entrance.origin);
 if(Math.abs(dot(d,entrance.x))+r>entrance.w/2||Math.abs(dot(d,entrance.y))+r>entrance.h/2)return plain;
 const P=pair(entrance,exit),before=vel(t),after=P.vector(before),out=P.point(hit),left=dt-t,h=gravity[1];
 return {...body,w:1,p:out.map((x,i)=>x+after[i]*left+.5*h[i]*left*left),v:after.map((x,i)=>x+h[i]*left),cross:{before,after,entry:hit,exit:out}};
}
