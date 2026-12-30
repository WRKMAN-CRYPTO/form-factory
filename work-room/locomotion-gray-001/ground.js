export const obstacles=[{x:0,z:-2,w:3,d:.3},{x:2.5,z:0,w:.7,d:.7},{x:-2.5,z:1,w:.7,d:.7}];
export function ground(x,z){return Math.max(0,Math.min(1.2,(z-0.5)*.4));}
export function blocked(x,z){return Math.abs(x)>4.7||Math.abs(z)>4.7||obstacles.some(o=>Math.abs(x-o.x)<o.w/2+.22&&Math.abs(z-o.z)<o.d/2+.22);}
export function step(p,x,z,dt){dt=Math.max(0,Math.min(.05,dt));const m=Math.max(1,Math.hypot(x,z));x=x/m*2.5*dt;z=z/m*2.5*dt;if(!blocked(p[0]+x,p[2]))p[0]+=x;if(!blocked(p[0],p[2]+z))p[2]+=z;const h=ground(p[0],p[2]);p[3]=(p[3]||0)-9.81*dt;p[1]+=p[3]*dt;if(p[1]<=h){p[1]=h;p[3]=0;}return p;}
