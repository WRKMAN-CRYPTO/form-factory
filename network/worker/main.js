import {call,newWorkerId,configure,connected,setWorkerId} from '../client.js?v=3';
import {TEST_BLUEPRINT,TEST_MACHINE} from '../../coordinator/protocol.js?v=2.1';
import {PRIME_MACHINE,startCheckpoint,advance} from '../../machines/prime.js?v=2.1';
const $=id=>document.getElementById(id),workerId=newWorkerId();
setWorkerId(workerId);
const prime=new URLSearchParams(location.search).get('machine')==='prime',machineId=prime?PRIME_MACHINE.id:TEST_MACHINE.id;
let active=false,order=null,busy=false,lastBeat=0,ready=false,paused=false,queued=0,lastPoll=0;
$('machineLabel').textContent=prime?'PRIME':'TEST';
$('modeTitle').textContent=prime?'Prime foundry · automatic':'Protocol fixture · manual';
$('modeDetail').textContent=prime?'Clock in once. This worker claims, computes, inspects and delivers queued prime orders automatically while the browser can run.':'Manual test orders only. No production output.';
function render(s){
  active=!!s.workers.find(w=>w.id===workerId)?.active;
  order=s.orders.find(o=>o.lease?.workerId===workerId)||null;
  queued=s.orders.filter(o=>o.status==='queued'&&o.machineId===machineId).length;
  $('identity').textContent=s.station.id+' · '+workerId;
  $('queued').textContent=queued;$('lease').textContent=order?Math.max(0,Math.ceil((order.lease.until-Date.now())/1000))+' s':'—';
  $('state').textContent=!active?'Offline':paused?'Paused':!order?'Idle':({claimed:'Order claimed',manufacturing:prime?'Manufacturing':'Checkpoint saved',inspected:'Inspection passed'}[order.status]||order.status);
  $('detail').textContent=!active?'Clock in to register this worker.':paused?'Clock out to release the order and retry.':!order?'Waiting for a queued '+(prime?'prime':'test')+' order.':order.status==='claimed'?(prime?'Generating prime list.':'Save a protocol checkpoint.'):order.status==='manufacturing'?(prime?'Testing integer candidates; checkpoints are saved.':'Validate the fixed test receipt.'):'Deliver the inspected '+(prime?'product':'protocol receipt')+'.';
  $('statusLamp').textContent=active?(order?'BUSY':'ONLINE'):'OFFLINE';$('statusLamp').classList.toggle('good',active);
  $('workerLamp').classList.toggle('on',active&&!!order);
  const done=order?({claimed:1,manufacturing:2,inspected:3}[order.status]||0):0;
  [...$('steps').children].forEach((el,i)=>{el.classList.toggle('done',i<done);el.classList.toggle('current',active&&i===done);});
  const progress=order&&prime?' · '+Math.min(100,Math.floor(((order.checkpoint?.next||2)-2)/(order.limit-1)*100))+'% · '+(order.checkpoint?.primes?.length||0).toLocaleString()+' primes':'';
  $('orderDetail').textContent=order?order.id+' · attempt '+order.attempts+progress+(order.checkpoint?' · checkpoint saved':''):'No order assigned.';
  $('action').textContent=!active?'Clock in':prime?(paused?'Paused':'Automatic shift running'):!order?'Claim test order':order.status==='claimed'?'Save checkpoint':order.status==='manufacturing'?'Inspect test receipt':'Deliver test receipt';
  $('action').disabled=!ready||(prime&&active)||(active&&!order&&queued===0);$('out').disabled=!active;
}
async function run(command={type:'snapshot'}){
  if(busy||!connected())return;
  busy=true;$('action').disabled=true;$('out').disabled=true;
  try{const {state,result}=await call(command);lastPoll=Date.now();ready=true;render(state);$('connection').textContent='Ledger connected · '+state.station.id;
    if(['register','heartbeat'].includes(command.type))lastBeat=Date.now();
    if(command.type==='deliver')$('feedback').textContent='Delivered '+result+(prime?' (verified product).':' (test only).');
    else if(!['snapshot','heartbeat','checkpoint'].includes(command.type))$('feedback').textContent='';
  }catch(e){
    $('feedback').textContent=e.message;$('connection').textContent='Coordinator: '+(e.message||e.name);
    // An ordinary empty-queue race isn't a machine fault.
    if(prime&&!/No queued|Clock in first|Lease lost/.test(e.message))paused=true;
    if(/No queued|Clock in first|Lease lost/.test(e.message)){try{const {state}=await call();ready=true;render(state)}catch{paused=true;ready=false}}else{paused=true;ready=false;}
  }finally{busy=false;}
}
function own(type,extra={}){return {type,workerId,orderId:order.id,token:order.lease.token,...extra}}
$('action').onclick=()=>{
  if(!active){paused=false;return run({type:'register',workerId,machineId});}
  if(prime)return;
  if(!order)return run({type:'claim',workerId});
  const type={claimed:'checkpoint',manufacturing:'inspect',inspected:'deliver'}[order.status];
  if(type)run(own(type,{receipt:TEST_BLUEPRINT.expected}));
};
$('out').onclick=()=>{paused=false;run({type:'clockOut',workerId})};
async function tick(){
  if(busy||!connected())return;
  if(paused)return;
  if(active&&Date.now()-lastBeat>=10000)return run({type:'heartbeat',workerId});
  if(paused)return;
  if(!active)return;
  if(!prime)return Date.now()-lastPoll>=6000?run():undefined;
  if(!order)return queued?run({type:'claim',workerId}):Date.now()-lastPoll>=6000?run():undefined;
  if(order.status==='inspected')return run(own('deliver'));
  const cp=order.checkpoint||startCheckpoint();
  if(cp.next===order.limit+1)return run(own('inspect'));
  try{return run(own('checkpoint',{checkpoint:advance(cp,order.limit)}));}
  catch(e){paused=true;$('feedback').textContent=e.message;return run();}
}
configure(()=>{paused=false;run()});setInterval(tick,prime?500:1000);
