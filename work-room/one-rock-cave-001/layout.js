export const center=z=>2.8*Math.sin(z*.13);
export const width=z=>2.5+3.5*Math.exp(-((z+23)**2)/65);
export function layout(seed=77){let state=seed>>>0;const r=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296),out=[];const add=(x,y,z,scale,angle,tilt,roll)=>out.push({x,y,z,scale,angle,tilt,roll});for(let z=8;z>=-48;z-=3){let x=center(z),w=width(z);add(x,-2.1,z,4, r()*6.28,0,0);add(x,5.5,z,4,r()*6.28,Math.PI,0);for(const side of [-1,1]){add(x+side*(w+1.6),1.6,z,3.5,0,(r()-.5)*.2,side*Math.PI/2);add(x+side*(w+.7),.3,z,1.4,r()*6.28,(r()-.5)*.6,side*.8);add(x+side*(w+.5),3.8,z,1.6,r()*6.28,Math.PI,side*.6)}}return out}
export function allowed(x,z){return z>=-43&&z<=5&&Math.abs(x-center(z))<width(z)*.45}
