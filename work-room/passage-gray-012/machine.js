import {frame} from '../../modules/aperture-passage.js';
import {advance} from '../../modules/passage-gravity.js';
import {embodied} from '../../modules/w-embodied.js';
const A=frame([[-1,0,1],[1,0,1],[1,0,-1],[-1,0,-1]]),B=frame([[-1,4,-1],[1,4,-1],[1,4,1],[-1,4,1]]),G=[[0,-9.81,0],[0,-9.81,0]];
export function machine(){
 const e=embodied();let open=false,body=null,passed=0,blocked=0,acc=0;
 e.add('Eye',2,'sensor',.2,.5,()=>{let o=e.objects.get('Eye');return o.w===2&&Math.hypot(o.x-.75,o.y-.5)<.18});
 e.add('Aperture',0,'actuator',.5,.8,v=>open=v);e.graph.connect('Eye','Aperture');
 function drop(){body={w:0,p:[0,3,0],v:[0,0,0],status:'fall'}}
 function step(dt){acc+=dt;while(acc>=.05){e.graph.tick();acc-=.05}if(!body||body.status!=='fall')return;
 if(body.w===0&&!open){let y=body.p[1]+body.v[1]*dt-4.905*dt*dt;if(y<=.12){body={...body,p:[0,.12,0],v:[0,0,0],status:'blocked'};blocked++;return}body={...body,p:[0,y,0],v:[0,body.v[1]-9.81*dt,0]};return}
 let old=body.w;body=advance(body,dt,A,B,G);if(old===0&&body.w===1)passed++;if(body.w===1&&body.p[1]<=.12){body.p[1]=.12;body.v=[0,0,0];body.status='landed'}}
 function release(){if(body?.status==='blocked')body.status='fall'}
 return {e,drop,step,release,get body(){return body},get open(){return open},get passed(){return passed},get blocked(){return blocked}}
}
