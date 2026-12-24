import {call,configure,connected} from './client.js?v=3';
const $=id=>document.getElementById(id);
function entry(title,detail,status,good=false){
  const li=document.createElement('div');li.className='entry';
  const data=document.createElement('div'),name=document.createElement('strong'),sub=document.createElement('small'),badge=document.createElement('span');
  name.textContent=title;sub.textContent=detail;data.append(name,sub);li.append(data);
  if(status){badge.className='chip'+(good?' good':'');badge.textContent=status;li.append(badge);}
  return li;
}
function list(id,items,message){
  if(items.length)$(id).replaceChildren(...items);
  else{const note=document.createElement('div');note.className='empty-note';note.textContent=message;$(id).replaceChildren(note);}
}
function render(s){
  const online=s.workers.filter(w=>w.active),queued=s.orders.filter(o=>o.status==='queued'),claims=s.orders.filter(o=>o.lease);
  $('station').textContent=s.station.id+' · '+s.station.name;
  $('online').textContent=online.length?'STATION ACTIVE':'STATION IDLE';
  $('workers').textContent=online.length;$('queued').textContent=queued.length;$('claims').textContent=claims.length;$('receipts').textContent=s.products.filter(p=>p.kind==='test').length;$('productionCount').textContent=s.products.filter(p=>p.kind==='production').length;
  const testClaims=claims.filter(o=>o.kind==='test'),primeClaims=claims.filter(o=>o.kind==='production');
  $('fixtureLamp').classList.toggle('on',testClaims.length>0);
  $('primeLamp').classList.toggle('on',primeClaims.length>0);
  $('primeStatus').textContent=primeClaims.length?primeClaims.length+' active claim(s)':'Ready for prime orders';
  $('fixtureStatus').textContent=testClaims.length?testClaims.length+' active test claim'+(testClaims.length===1?'':'s'):'Ready for protocol test';
  list('orders',s.orders.slice().reverse().map(o=>{
    const detail=o.kind==='production'?'2–'+o.limit.toLocaleString()+' · '+Math.min(100,Math.floor(((o.checkpoint?.next||2)-2)/(o.limit-1)*100))+'% · attempt '+o.attempts:o.lease?o.lease.workerId+' · attempt '+o.attempts:o.checkpoint?'Checkpoint saved · attempt '+o.attempts:'Attempt '+o.attempts;
    return entry(o.id,detail,o.status,o.status==='delivered');
  }),'No orders. Queue a prime or test order.');
  list('workerList',s.workers.slice().reverse().map(w=>entry(w.stationId.slice(0,14)+" · "+w.id.slice(0,10),(w.machineId==='prime-v1'?'Prime · ':'Test · ')+(w.active?'Heartbeat ':'Last seen ')+new Date(w.lastSeen).toLocaleTimeString(),w.active?(s.orders.some(o=>o.lease?.workerId===w.id)?'busy':'idle'):'offline',w.active)),'No workers clocked in.');
  list('products',s.products.filter(p=>p.kind==='test').slice().reverse().map(p=>entry(p.id,p.orderId+' · '+p.workerId+' · '+p.blueprintId+' · attempt '+p.attempt,'TEST',true)),'Nothing delivered yet.');
  list('primeProducts',s.products.filter(p=>p.kind==='production').slice().reverse().map(p=>{
    const el=entry(p.id,p.count.toLocaleString()+' primes · 2–'+p.artifact.to.toLocaleString()+' · '+p.orderId+' · '+p.workerId,'',true);
    const button=document.createElement('button');button.className='secondary download';button.textContent='JSON ↓';
    button.onclick=async()=>{let product;try{({product}=await call({type:"product",id:p.id}))}catch(e){$("primeFeedback").textContent=e.message;return}const url=URL.createObjectURL(new Blob([JSON.stringify(product,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=p.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};el.append(button);return el;
  }),'No products manufactured yet.');
  list('events',s.events.slice(-12).reverse().map(e=>entry(e.type,e.detail,new Date(e.at).toLocaleTimeString())),'The shift log is empty.');
}
let busy=false,lastGood=null,pending=null;
function controls(){
  const full=!lastGood||lastGood.orders.length>=20;
  const primeFull=full||lastGood.orders.filter(o=>o.kind==='production').length>=20;
  $('create').disabled=full;$('createPrime').disabled=primeFull;
  $('create').title=full&&lastGood?'Network pilot: 20 total orders':'';
  $('createPrime').title=primeFull&&lastGood?'Network pilot: 20 total orders':'';
}
async function refresh(command={type:'snapshot'}){
  if(busy){if(command.type!=='snapshot'&&!pending){pending=command;$('create').disabled=true;$('createPrime').disabled=true;}return;}
  busy=true;
  if(command.type!=='snapshot'){$('create').disabled=true;$('createPrime').disabled=true;}
  try{
    const {state,result}=await call(command);render(state);lastGood=state;controls();
    const primes=state.orders.filter(o=>o.kind==='production').length;
    $('connection').textContent='Ledger connected · '+state.orders.length+'/20 orders · '+primes+' prime orders';
    if(result)$(command.type==='createPrimeOrder'?'primeFeedback':'feedback').textContent='Queued '+result;
  }catch(e){
    lastGood=null;controls();
    $('connection').textContent='Ledger unavailable: '+(e.message||e.name)+'. Reconnect if paused.';
    if(command.type!=='snapshot')$('primeFeedback').textContent='Order not confirmed. Check the queue before retrying.';
  }finally{busy=false;if(pending){const next=pending;pending=null;refresh(next);}}
}
$('create').onclick=()=>refresh({type:'createTestOrder'});
$('createPrime').onclick=()=>{if(!$('limit').reportValidity())return;refresh({type:'createPrimeOrder',limit:Number($('limit').value)})};
configure(refresh);setInterval(()=>{if(connected()&&!document.hidden)refresh()},10000);
document.addEventListener('visibilitychange',()=>{if(connected()&&!document.hidden)refresh()});
