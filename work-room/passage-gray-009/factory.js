import {channel,sensor,actuator} from '../../modules/w-signal.js';
import {frame,pair} from '../../modules/aperture-passage.js';
const A=frame([[-1,0,1],[1,0,1],[1,0,-1],[-1,0,-1]]),B=frame([[-1,4,-1],[1,4,-1],[1,4,1],[-1,4,1]]),P=pair(A,B);
export function factory(){let items=[],next=1,completed=0,clock=0,capacity=3,service=1.8,hold=false;
const count=()=>items.filter(b=>b.w===1).length;let gate=false;const link=channel({source:'W1',destination:'W0'}),eye=sensor(count,capacity),motor=actuator(()=>link.read(),v=>gate=v);function sync(){link.publish(eye.sample());motor.update()}sync();
function feed(){items.push({id:next++,w:0,p:[0,4,0],v:[0,0,0],stage:0,history:[0]})}
function step(dt){clock+=dt;let active=items.find(b=>b.w===1&&b.state==='process');
for(const b of items){if(b.stage===3)continue;if(b.state==='queue')continue;
if(b.state==='process'){if(hold)continue;b.wait-=dt;if(b.wait<=0){b.stage=2;b.state='fall';b.p=[0,2,0];b.v=[0,0,0]}continue}
if(b.state==='ready')continue;
let y=b.p[1]+b.v[1]*dt-4.905*dt*dt;
if(y>0){b.p[1]=y;b.v[1]-=9.81*dt;continue}
let t=2*b.p[1]/(Math.sqrt(b.v[1]**2+19.62*b.p[1])-b.v[1]);b.v[1]-=9.81*t;b.p[1]=0;
if(b.w===0){b.state='ready';b.v=[0,0,0]}
else if(b.w===1&&b.stage===1){b.state='queue';b.v=[0,0,0]}
else if(b.w===1){b.p=P.point(b.p);b.v=P.vector(b.v);b.w=2;b.history.push(2)}
else{b.stage=3;completed++;b.v=[0,0,0]}
}
if(!items.some(b=>b.w===1&&b.state==='process')){let b=items.find(b=>b.w===1&&b.state==='queue');if(b){b.state='process';b.wait=service}}
sync();if(gate){let b=items.find(b=>b.w===0&&b.state==='ready');if(b){b.p=P.point(b.p);b.v=P.vector(b.v);b.w=1;b.stage=1;b.state='fall';b.history.push(1)}}sync();
}
return {items,feed,step,get completed(){return completed},get clock(){return clock},get capacity(){return capacity},get occupied(){return count()},get blocked(){return !gate},get connected(){return link.connected},set connected(v){link.connected=v;sync()},get sequence(){return link.sequence},get signal(){return link.read()},get hold(){return hold},set hold(v){hold=!!v},get waiting(){return items.filter(b=>b.state==='ready').length}}}
