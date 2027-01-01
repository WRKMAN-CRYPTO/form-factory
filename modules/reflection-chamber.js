import {frame,pair} from './aperture-passage.js';
export function chamber(h=5,g=9.81){
 const A=frame([[-1,0,1],[1,0,1],[1,0,-1],[-1,0,-1]]);
 const B=frame([[-1,h,-1],[1,h,-1],[1,h,1],[-1,h,1]]);
 const C=frame([[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]);
 const loop=pair(A,B),exit=pair(A,C);
 function step(s,dt,release=false){
 let {p,v,w,loops}=s,remaining=dt,launch=s.launch,events=0;
 while(remaining>1e-12){
 if(w===1){p=p.map((x,i)=>x+v[i]*remaining+(i===1?-.5*g*remaining**2:0));v=v.map((x,i)=>x+(i===1?-g*remaining:0));break}
 const t=2*p[1]/(Math.sqrt(v[1]**2+2*g*p[1])-v[1]);
 if(t>remaining){p=p.map((x,i)=>x+v[i]*remaining+(i===1?-.5*g*remaining**2:0));v=v.map((x,i)=>x+(i===1?-g*remaining:0));break}
 if(++events>100000)throw Error('Event budget exceeded');
 p=[0,0,0];v=[0,v[1]-g*t,0];remaining-=t;
 const P=release?exit:loop,before=Math.hypot(...v);p=P.point(p);v=P.vector(v);
 if(release){w=1;launch={before,after:Math.hypot(...v),velocity:v.slice()}}else loops++;
 }
 return {p,v,w,loops,launch,events};
 }
 return {step,initial:()=>({p:[0,h,0],v:[0,0,0],w:0,loops:0}),h,g};
}
