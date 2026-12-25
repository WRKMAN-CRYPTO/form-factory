import {call,configure,connected} from './client.js?v=3';
import {expandShipment} from '../machines/grass.js';
const $=id=>document.getElementById(id),grassId='grass-v1',primeId='prime-v1';
function entry(title,detail,status,good=false){
 const li=document.createElement('div');li.className='entry';const data=document.createElement('div'),name=document.createElement('strong'),sub=document.createElement('small'),badge=document.createElement('span');
 name.textContent=title;sub.textContent=detail;data.append(name,sub);li.append(data);if(status){badge.className='chip'+(good?' good':'');badge.textContent=status;li.append(badge)}return li;
}
function list(id,items,message){if(items.length)$(id).replaceChildren(...items);else{const note=document.createElement('div');note.className='empty-note';note.textContent=message;$(id).replaceChildren(note)}}
function button(label,fn){const b=document.createElement('button');b.className='secondary download';b.textContent=label;b.onclick=fn;return b}
function download(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
async function fetchProduct(id,feedback){try{return (await call({type:'product',id})).product}catch(e){$(feedback).textContent=e.message;return null}}
function inspect(product){const a=product.artifact,el=$('shipmentInspect');el.hidden=false;const heading=document.createElement('h3');heading.textContent=product.id+' · '+a.quantity+' colonies';const note=document.createElement('p');note.className='muted';note.textContent='Machine inspection passed; select a colony to judge its appearance.';const rows=document.createElement('div');rows.className='rows';
 for(const item of a.colonies){const row=entry('Colony '+String(item.index+1).padStart(2,'0'),item.count+' tufts · '+Math.round(item.patch*100)+'% patchiness · seed '+item.seed,'VERIFIED',true);const link=document.createElement('a');link.className='button secondary';link.textContent='View ↗';link.href='grass-preview/?'+new URLSearchParams({seed:item.seed,count:item.count,patch:Math.round(item.patch*100),digest:item.digest});link.target='_blank';link.rel='noopener';row.append(link);rows.append(row)}
 el.replaceChildren(heading,note,button('Download all layouts',()=>{try{download({...product,artifact:expandShipment(a)},product.id+'-layouts')}catch(e){$('grassFeedback').textContent=e.message}}),button('Close inspection',()=>{el.hidden=true;el.replaceChildren()}),rows);
}
function render(s){
 const online=s.workers.filter(w=>w.active),queued=s.orders.filter(o=>o.status==='queued'),claims=s.orders.filter(o=>o.lease);
 $('station').textContent=s.station.id+' · '+s.station.name;$('online').textContent=online.length?'STATION ACTIVE':'STATION IDLE';
 $('workers').textContent=online.length;$('queued').textContent=queued.length;$('claims').textContent=claims.length;$('receipts').textContent=s.products.filter(p=>p.kind==='test').length;$('productionCount').textContent=s.products.filter(p=>p.kind==='production').length;
 for(const [id,m,label] of [['fixture','protocol-fixture','protocol tests'],['prime',primeId,'prime orders'],['grass',grassId,'grass shipments']]){const c=claims.filter(o=>o.machineId===m);$(id+'Lamp').classList.toggle('on',c.length>0);$(id+'Status').textContent=c.length?c.length+' active claim(s)':'Ready for '+label}
 list('orders',s.orders.slice().reverse().map(o=>{
 const detail=o.machineId===grassId?o.quantity+' colonies · '+(o.checkpoint?.next||0)+'/'+o.quantity+' made · attempt '+o.attempts:o.machineId===primeId?'2–'+o.limit.toLocaleString()+' · '+Math.min(100,Math.floor(((o.checkpoint?.next||2)-2)/(o.limit-1)*100))+'% · attempt '+o.attempts:o.lease?o.lease.workerId+' · attempt '+o.attempts:o.checkpoint?'Checkpoint saved · attempt '+o.attempts:'Attempt '+o.attempts;
 return entry(o.id,detail,o.status,o.status==='delivered') }),'No orders. Queue a shipment or test.');
 list('workerList',s.workers.slice().reverse().map(w=>entry(w.stationId.slice(0,14)+' · '+w.id.slice(0,10),(w.machineId===grassId?'Grass · ':w.machineId===primeId?'Prime · ':'Test · ')+(w.active?'Heartbeat ':'Last seen ')+new Date(w.lastSeen).toLocaleTimeString(),w.active?(s.orders.some(o=>o.lease?.workerId===w.id)?'busy':'idle'):'offline',w.active)),'No workers clocked in.');
 list('products',s.products.filter(p=>p.kind==='test').slice().reverse().map(p=>entry(p.id,p.orderId+' · '+p.workerId+' · '+p.blueprintId+' · attempt '+p.attempt,'TEST',true)),'Nothing delivered yet.');
 list('primeProducts',s.products.filter(p=>p.machineId===primeId).slice().reverse().map(p=>{const el=entry(p.id,p.count.toLocaleString()+' primes · 2–'+p.artifact.to.toLocaleString()+' · '+p.orderId,'',true);el.append(button('JSON ↓',async()=>{const product=await fetchProduct(p.id,'primeFeedback');if(product)download(product,p.id)}));return el}),'No prime products manufactured yet.');
 list('grassProducts',s.products.filter(p=>p.machineId===grassId).slice().reverse().map(p=>{const el=entry(p.id,p.count+' colonies · '+(p.count*p.artifact.tufts).toLocaleString()+' tufts · '+p.orderId,'',true);el.append(button('Inspect',async()=>{const product=await fetchProduct(p.id,'grassFeedback');if(product)inspect(product)}),button('Manifest ↓',async()=>{const product=await fetchProduct(p.id,'grassFeedback');if(product)download(product,p.id)}));return el}),'No grass shipments delivered yet.');
 list('events',s.events.slice(-12).reverse().map(e=>entry(e.type,e.detail,new Date(e.at).toLocaleTimeString())),'The shift log is empty.');
}
let busy=false,lastGood=null,pending=null;const createIds=['create','createPrime','createGrass'];
function controls(){const full=!lastGood||lastGood.orders.length>=20;for(const id of createIds){$(id).disabled=full;$(id).title=full&&lastGood?'Network pilot: 20 total orders':''}}
async function refresh(command={type:'snapshot'}){
 if(busy){if(command.type!=='snapshot'&&!pending){pending=command;createIds.forEach(id=>$(id).disabled=true)}return}
 busy=true;if(command.type!=='snapshot')createIds.forEach(id=>$(id).disabled=true);
 const feedback=command.type==='createGrassOrder'?'grassFeedback':command.type==='createPrimeOrder'?'primeFeedback':'feedback';
 try{const {state,result}=await call(command);render(state);lastGood=state;controls();$('connection').textContent='Ledger connected · '+state.orders.length+'/20 orders';if(result)$(feedback).textContent='Queued '+result}
 catch(e){lastGood=null;controls();$('connection').textContent='Ledger unavailable: '+(e.message||e.name)+'. Reconnect if paused.';if(command.type!=='snapshot')$(feedback).textContent='Order not confirmed. Check the queue before retrying.'}
 finally{busy=false;if(pending){const next=pending;pending=null;refresh(next)}}
}
$('create').onclick=()=>refresh({type:'createTestOrder'});
$('createPrime').onclick=()=>{if($('limit').reportValidity())refresh({type:'createPrimeOrder',limit:Number($('limit').value)})};
$('createGrass').onclick=()=>{if($('quantity').reportValidity()&&$('tufts').reportValidity())refresh({type:'createGrassOrder',quantity:Number($('quantity').value),tufts:Number($('tufts').value)})};
configure(refresh);setInterval(()=>{if(connected()&&!document.hidden)refresh()},10000);document.addEventListener('visibilitychange',()=>{if(connected()&&!document.hidden)refresh()});
