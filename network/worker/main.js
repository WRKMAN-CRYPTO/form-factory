import {call,newWorkerId,configure,connected,setWorkerId} from '../client.js?v=5';
import {TEST_BLUEPRINT,TEST_MACHINE} from '../../coordinator/protocol.js?v=6.1';
import {PRIME_MACHINE,startCheckpoint,advance} from '../../machines/prime.js?v=2.1';
import {cartridge} from '../../machines/production.js?v=6';
const $=id=>document.getElementById(id),workerId=newWorkerId();
setWorkerId(workerId);
const selected=new URLSearchParams(location.search).get('machine'),prime=selected==='prime',c=cartridge(selected+'-v1'),automatic=prime||!!c,machineId=c?c.machine.id:prime?PRIME_MACHINE.id:TEST_MACHINE.id,productName=c?c.unit+' shipment':'prime list';
let active=false,order=null,busy=false,lastBeat=0,ready=false,paused=false,queued=0,lastPoll=0;
$('machineLabel').textContent=c?c.machine.perception?'P'+c.machine.perception:selected.toUpperCase():prime?'PRIME':'TEST';
$('modeTitle').textContent=c?c.machine.name+' · automatic':prime?'Prime foundry · automatic':'Protocol fixture · manual';
$('modeDetail').textContent=c?'Clock in once. This worker manufactures seeded FORM '+c.unit+' in small batches, checkpoints each batch, and delivers a verified shipment.':prime?'Clock in once. This worker claims, computes, inspects and delivers queued prime orders automatically while the browser can run.':'Manual test orders only. No production output.';
function render(s){
  active=!!s.workers.find(w=>w.id===workerId)?.active;
  order=s.orders.find(o=>o.lease?.workerId===workerId)||null;
  queued=s.orders.filter(o=>o.status==='queued'&&o.machineId===machineId).length;
  $('identity').textContent=s.station.id+' · '+workerId;
  $('queued').textContent=queued;$('lease').textContent=order?Math.max(0,Math.ceil((order.lease.until-Date.now())/1000))+' s':'—';
  $('state').textContent=!active?'Offline':paused?'Paused':!order?'Idle':({claimed:'Order claimed',manufacturing:automatic?'Manufacturing':'Checkpoint saved',inspected:'Inspection passed'}[order.status]||order.status);
  $('detail').textContent=!active?'Clock in to register this worker.':paused?'Clock out to release the order and retry.':!order?'Waiting for a queued '+(c?selected:prime?'prime':'test')+' order.':order.status==='claimed'?(automatic?'Manufacturing '+productName+'.':'Save a protocol checkpoint.'):order.status==='manufacturing'?(c?'Manufacturing '+c.unit+'; checkpoints are saved.':prime?'Testing integer candidates; checkpoints are saved.':'Validate the fixed test receipt.'):'Deliver the inspected '+(automatic?'product':'protocol receipt')+'.';
  $('statusLamp').textContent=active?(order?'BUSY':'ONLINE'):'OFFLINE';$('statusLamp').classList.toggle('good',active);
  $('workerLamp').classList.toggle('on',active&&!!order);
  const done=order?({claimed:1,manufacturing:2,inspected:3}[order.status]||0):0;
  [...$('steps').children].forEach((el,i)=>{el.classList.toggle('done',i<done);el.classList.toggle('current',active&&i===done);});
  const progress=order&&c?' · '+(order.checkpoint?.next||0)+'/'+order.quantity+' '+c.unit:order&&prime?' · '+Math.min(100,Math.floor(((order.checkpoint?.next||2)-2)/(order.limit-1)*100))+'% · '+(order.checkpoint?.primes?.length||0).toLocaleString()+' primes':'';
  $('orderDetail').textContent=order?order.id+' · attempt '+order.attempts+progress+(order.checkpoint?' · checkpoint saved':''):'No order assigned.';
  $('action').textContent=!active?'Clock in':automatic?(paused?'Paused':'Automatic shift running'):!order?'Claim test order':order.status==='claimed'?'Save checkpoint':order.status==='manufacturing'?'Inspect test receipt':'Deliver test receipt';
  $('action').disabled=!ready||(automatic&&active)||(active&&!order&&queued===0);$('out').disabled=!active;
}
async function run(command={type:'snapshot'}){
  if(busy||!connected())return;
  busy=true;$('action').disabled=true;$('out').disabled=true;
  try{const {state,result}=await call(command);lastPoll=Date.now();ready=true;render(state);$('connection').textContent='Ledger connected · '+state.station.id;
    if(['register','heartbeat'].includes(command.type))lastBeat=Date.now();
    if(command.type==='deliver')$('feedback').textContent='Delivered '+result+(automatic?' (verified product).':' (test only).');
    else if(!['snapshot','heartbeat','checkpoint'].includes(command.type))$('feedback').textContent='';
  }catch(e){
    $('feedback').textContent=e.message;$('connection').textContent='Coordinator: '+(e.message||e.name);
    // An ordinary empty-queue race isn't a machine fault.
    if(automatic&&!/No queued|Clock in first|Lease lost/.test(e.message))paused=true;
    if(/No queued|Clock in first|Lease lost/.test(e.message)){try{const {state}=await call();ready=true;render(state)}catch{paused=true;ready=false}}else{paused=true;ready=false;}
  }finally{busy=false;}
}
function own(type,extra={}){return {type,workerId,orderId:order.id,token:order.lease.token,...extra}}
$('action').onclick=()=>{
  if(!active){paused=false;return run({type:'register',workerId,machineId});}
  if(automatic)return;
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
  if(!automatic)return Date.now()-lastPoll>=6000?run():undefined;
  if(!order)return queued?run({type:'claim',workerId}):Date.now()-lastPoll>=6000?run():undefined;
  if(order.status==='inspected')return run(own('deliver'));
  if(c){const cp=order.checkpoint||c.start();if(cp.next===order.quantity)return run(own('inspect'));try{return run(own('checkpoint',{checkpoint:c.advance(cp,order)}))}catch(e){paused=true;$('feedback').textContent=e.message;return run()}}
  const cp=order.checkpoint||startCheckpoint();
  if(cp.next===order.limit+1)return run(own('inspect'));
  try{return run(own('checkpoint',{checkpoint:advance(cp,order.limit)}));}
  catch(e){paused=true;$('feedback').textContent=e.message;return run();}
}
configure(()=>{paused=false;run()});setInterval(tick,automatic?500:1000);
