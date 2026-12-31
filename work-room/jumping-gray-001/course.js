export const obstacles=[{id:'Wall',x:0,z:-2,w:3,d:.65,h:1.25},{id:'East',x:2.5,z:-.7,w:1,d:1,h:1},{id:'West',x:-2.5,z:-.7,w:1,d:1,h:1}];
export function ground(x,z){return Math.max(0,Math.min(1.2,(z-.5)*.4))}
export function top(o){return ground(o.x,o.z)+o.h}
function inside(o,x,z,r=0){return Math.abs(x-o.x)<o.w/2+r&&Math.abs(z-o.z)<o.d/2+r}
export function blocked(x,z,y){return Math.abs(x)>4.7||Math.abs(z)>4.7||obstacles.some(o=>inside(o,x,z,.22)&&y<top(o)-.00001)}
export function support(x,z,y){let s={y:ground(x,z),id:'Ground'};for(const o of obstacles)if(inside(o,x,z)&&top(o)<=y+.00001&&top(o)>s.y)s={y:top(o),id:o.id};return s}
