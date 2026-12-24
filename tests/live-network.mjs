// Explicit commissioning run against an EMPTY deployment; creates one real product.
import {advance,startCheckpoint} from '../machines/prime.js';
import {randomBytes,randomUUID} from 'node:crypto';
const keys=JSON.parse(process.env.FACTORY_TEST_KEYS||'{}');
const url=process.env.FACTORY_TEST_URL;
if(!url||!keys.operator||!keys.worker)throw Error('Set test URL and private access codes');
async function call(key,station,workerId,command){
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key,'X-Station-Key':station},body:JSON.stringify({workerId,command})});
 const text=await r.text();let data;try{data=JSON.parse(text)}catch{throw Error('Non-JSON response '+r.status+' '+text.slice(0,100))}return {status:r.status,data};
}
const op=(type,extra={})=>call(keys.operator,'',null,{type,...extra});
const idA='W-'+randomUUID(),idB='W-'+randomUUID(),stationA=randomBytes(32).toString('hex'),stationB=randomBytes(32).toString('hex');
const w=(id,type,extra={})=>call(keys.worker,id===idA?stationA:stationB,id,{type,workerId:id,...extra});
function check(r,expect=200){if(r.status!==expect)throw Error('HTTP '+r.status+' '+JSON.stringify(r.data));return r.data}
let denied=await call('wrong','',null,{type:'snapshot'});console.log('unauthorized',denied.status);check(denied,401);
let s=check(await op('snapshot'));console.log('initial orders',s.state.orders.length);
if(s.state.orders.length)throw Error('Not empty; stop before test');
let order=check(await op('createPrimeOrder',{limit:10000})).result;
await Promise.all([w(idA,'register',{machineId:'prime-v1'}),w(idB,'register',{machineId:'prime-v1'})]).then(x=>x.forEach(r=>check(r)));
let race=await Promise.all([w(idA,'claim'),w(idB,'claim')]);console.log('claim race statuses',race.map(x=>x.status));if(race.filter(x=>x.status===200).length!==1)throw Error('claim race failed');
let ix=race.findIndex(x=>x.status===200),winner=ix===0?idA:idB,loser=ix===0?idB:idA;
let o=race[ix].data.state.orders.find(x=>x.id===order),own={orderId:order,token:o.lease.token};
let cp=advance(startCheckpoint(),10000);check(await w(winner,'checkpoint',{...own,checkpoint:cp}));check(await w(winner,'clockOut'));
o=check(await w(loser,'claim')).state.orders.find(x=>x.id===order);console.log('reclaimed attempt',o.attempts,'cursor',o.checkpoint.next);if(o.attempts!==2||o.checkpoint.next!==2002)throw Error('resume failed');
let newOwn={orderId:order,token:o.lease.token};
cp=o.checkpoint;while(cp.next<=10000){cp=advance(cp,10000);check(await w(loser,'checkpoint',{...newOwn,checkpoint:cp}));}
check(await w(loser,'inspect',newOwn));let first=check(await w(loser,'deliver',newOwn)).result;let second=check(await w(loser,'deliver',newOwn)).result;if(first!==second)throw Error('duplicate product');check(await w(loser,'clockOut'));
s=check(await op('snapshot'));let product=check(await op('product',{id:first})).product;console.log('result',JSON.stringify({order,product:first,count:product.count,attempt:product.attempt,station:product.stationId,products:s.state.products.length,workersOnline:s.state.workers.filter(w=>w.active).length,actualPrimeCount:product.artifact.primes.length}));if(product.count!==1229||s.state.products.length!==1)throw Error('product mismatch');
