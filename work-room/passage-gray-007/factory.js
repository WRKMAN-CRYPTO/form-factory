import {frame,pair} from '../../modules/aperture-passage.js';
const A=frame([[-1,0,1],[1,0,1],[1,0,-1],[-1,0,-1]]),B=frame([[-1,4,-1],[1,4,-1],[1,4,1],[-1,4,1]]),P=pair(A,B);
export function factory(){let items=[],next=1,clock=0,completed=0;function feed(){items.push({id:next++,w:0,p:[0,4,0],v:[0,0,0],stage:0,history:[0]})}
function step(dt){clock+=dt;for(const b of items){let left=dt;while(left>1e-10&&b.stage<3){if(b.wait>0){let t=Math.min(left,b.wait);b.wait-=t;left-=t;if(b.wait<=1e-10){b.stage=2;b.p=[0,2,0];b.v=[0,0,0]}continue}
let t=2*b.p[1]/(Math.sqrt(b.v[1]**2+19.62*b.p[1])-b.v[1]);if(t>left){b.p[1]+=b.v[1]*left-4.905*left*left;b.v[1]-=9.81*left;break}
b.p[1]=0;b.v[1]-=9.81*t;left-=t;
if(b.w===2){b.stage=3;completed++;break}if(b.w===1&&b.stage===1){b.p=[0,0,0];b.v=[0,0,0];b.wait=.7;continue}
const before=Math.hypot(...b.v);b.p=P.point(b.p);b.v=P.vector(b.v);b.w++;b.history.push(b.w);b.error=Math.max(b.error||0,Math.abs(before-Math.hypot(...b.v)));
if(b.w===1){b.stage=1;/* receiving fixture catches cargo; processing begins at floor, not at portal */}else b.stage=2;

}
}}
return {items,feed,step,get completed(){return completed},get clock(){return clock}}}
