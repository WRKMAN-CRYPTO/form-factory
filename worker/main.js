import {call,newWorkerId} from '../coordinator/local.js';
import {TEST_BLUEPRINT} from '../coordinator/protocol.js';
const $=id=>document.getElementById(id),workerId=newWorkerId();
let active=false,order=null,busy=false,lastBeat=0,ready=false;
function render(s){
  active=!!s.workers.find(w=>w.id===workerId)?.active;
  order=s.orders.find(o=>o.lease?.workerId===workerId)||null;
  const q=s.orders.filter(o=>o.status==='queued').length;
  $('identity').textContent=s.station.id+' · '+workerId;
  $('queued').textContent=q;
  $('lease').textContent=order?Math.max(0,Math.ceil((order.lease.until-Date.now())/1000))+' s':'—';
  $('state').textContent=!active?'Offline':!order?'Idle':({claimed:'Order claimed',manufacturing:'Checkpoint saved',inspected:'Inspection passed'}[order.status]||order.status);
  $('detail').textContent=!active?'Clock in to register this worker.':!order?'Waiting for a queued test order.':order.status==='claimed'?'Save a protocol checkpoint.':order.status==='manufacturing'?'Validate the fixed test receipt.':'Deliver the inspected protocol receipt.';
  $('statusLamp').textContent=active?(order?'BUSY':'ONLINE'):'OFFLINE';$('statusLamp').classList.toggle('good',active);
  $('workerLamp').classList.toggle('on',active);
  const done=order?({claimed:1,manufacturing:2,inspected:3}[order.status]||0):0;
  [...$('steps').children].forEach((el,i)=>{el.classList.toggle('done',i<done);el.classList.toggle('current',active&&i===done);});
  $('orderDetail').textContent=order?order.id+' · attempt '+order.attempts+(order.checkpoint?' · checkpoint saved':''):'No order assigned.';
  $('action').textContent=!active?'Clock in':!order?'Claim test order':order.status==='claimed'?'Save checkpoint':order.status==='manufacturing'?'Inspect test receipt':'Deliver test receipt';
  $('action').disabled=!ready||(active&&!order&&q===0);$('out').disabled=!active;
}
async function run(command={type:'snapshot'}){
  if(busy)return;
  busy=true;$('action').disabled=true;$('out').disabled=true;
  try{const {state,result}=await call(command);ready=true;render(state);
    if(['register','heartbeat'].includes(command.type))lastBeat=Date.now();
    if(command.type==='deliver')$('feedback').textContent='Delivered '+result+' (test only).';
    else if(!['snapshot','heartbeat'].includes(command.type))$('feedback').textContent='';
  }catch(e){
    $('feedback').textContent=e.message;
    try{const {state}=await call();ready=true;render(state);}catch{ready=false;}
  }finally{busy=false;}
}
$('action').onclick=()=>{
  if(!active)return run({type:'register',workerId});
  if(!order)return run({type:'claim',workerId});
  const type={claimed:'checkpoint',manufacturing:'inspect',inspected:'deliver'}[order.status];
  if(type)run({type,workerId,orderId:order.id,token:order.lease.token,receipt:TEST_BLUEPRINT.expected});
};
$('out').onclick=()=>run({type:'clockOut',workerId});
run();setInterval(()=>run(active&&Date.now()-lastBeat>=5000?{type:'heartbeat',workerId}:{type:'snapshot'}),1000);
