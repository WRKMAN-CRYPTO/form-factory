import {frame} from '../../modules/aperture-passage.js';
import {advance} from '../../modules/passage-gravity.js';
import {embodied} from '../../modules/w-embodied.js';
const A=frame([[-1,0,1],[1,0,1],[1,0,-1],[-1,0,-1]]),B=frame([[-1,4,-1],[1,4,-1],[1,4,1],[-1,4,1]]),G=[[0,-9.81,0],[0,-9.81,0]];
export function machine(){
 const e=embodied();let open=false,items=[],next=1,finished=0,acc=0,auto=true,clock=0,peak=0;
 e.add('Receiver',1,'sensor',.5,.5,()=>!items.some(b=>b.w===1));
 e.add('Gate',0,'actuator',.5,.8,v=>open=v);e.graph.connect('Receiver','Gate');
 function feed(){items.push({id:next++,w:0,p:[0,3,0],v:[0,0,0],status:'queued'})}
 function clear(){let i=items.findIndex(b=>b.status==='landed');if(i>=0){items.splice(i,1);finished++}}
 function step(dt){clock+=dt;acc+=dt;while(acc>=.05){e.graph.tick();acc-=.05}
 // One upstream cargo at a time; the sensor sees the entire destination volume.
 let b=items.find(b=>b.w===0&&b.status!=='queued');
 if(!b){b=items.find(b=>b.status==='queued');if(b)b.status='fall'}
 const upstream=b;
 if(b){if(b.status==='waiting'&&open)b.status='fall';
 if(b.status==='fall'){let y=b.p[1]+b.v[1]*dt-4.905*dt*dt;if(!open&&y<=.12){b.p=[0,.12,0];b.v=[0,0,0];b.status='waiting'}else if(open){Object.assign(b,advance(b,dt,A,B,G));}else{b.p[1]=y;b.v[1]-=9.81*dt}}}
 for(let b of items){if(b.w!==1||b===upstream)continue;if(b.status==='landed'){b.age+=dt;continue}Object.assign(b,advance(b,dt,A,B,G));if(b.p[1]<=.12){b.p[1]=.12;b.v=[0,0,0];b.status='landed';b.age=0}}
 peak=Math.max(peak,items.filter(b=>b.w===1).length);
 if(auto&&items.some(b=>b.status==='landed'&&b.age>=1.2))clear()
 }
 return {e,feed,clear,step,get items(){return items},get open(){return open},get finished(){return finished},get fed(){return next-1},get peak(){return peak},get auto(){return auto},set auto(v){auto=!!v}}
}
