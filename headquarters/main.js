import {call} from '../coordinator/local.js';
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
  $('workers').textContent=online.length;$('queued').textContent=queued.length;$('claims').textContent=claims.length;$('receipts').textContent=s.products.length;
  $('fixtureLamp').classList.toggle('on',claims.length>0);
  $('fixtureStatus').textContent=claims.length?claims.length+' active test claim'+(claims.length===1?'':'s'):'Ready for protocol test';
  list('orders',s.orders.slice().reverse().map(o=>entry(o.id,o.lease?o.lease.workerId+' · attempt '+o.attempts:o.checkpoint?'Checkpoint saved · attempt '+o.attempts:'Attempt '+o.attempts,o.status,o.status==='delivered')),'No orders. Queue a test order to begin.');
  list('workerList',s.workers.slice().reverse().map(w=>entry(w.id,w.active?'Heartbeat '+new Date(w.lastSeen).toLocaleTimeString():'Last seen '+new Date(w.lastSeen).toLocaleTimeString(),w.active?(s.orders.some(o=>o.lease?.workerId===w.id)?'busy':'idle'):'offline',w.active)),'No workers clocked in.');
  list('products',s.products.slice().reverse().map(p=>entry(p.id,p.orderId+' · '+p.workerId+' · '+p.blueprintId+' · attempt '+p.attempt,'TEST',true)),'Nothing delivered yet.');
  list('events',s.events.slice(-12).reverse().map(e=>entry(e.type,e.detail,new Date(e.at).toLocaleTimeString())),'The shift log is empty.');
}
let busy=false;
async function refresh(command={type:'snapshot'}){
  if(busy)return;busy=true;$('create').disabled=true;
  try{const {state,result}=await call(command);render(state);if(result)$('feedback').textContent='Queued '+result;$('create').disabled=state.orders.length>=200;}
  catch(e){$('feedback').textContent='Coordinator: '+e.message;}
  finally{busy=false;}
}
$('create').onclick=()=>refresh({type:'createTestOrder'});
refresh();setInterval(refresh,1500);
