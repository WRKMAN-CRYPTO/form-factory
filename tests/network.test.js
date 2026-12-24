import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,dispatch,authorize,projection} from '../network/core/engine.js';
import {advance,startCheckpoint} from '../machines/prime.js';
const op={role:'operator'}, a={role:'worker',stationId:'S-a'}, b={role:'worker',stationId:'S-b'};
const wa='W-00000000-0000-4000-8000-000000000001',wb='W-00000000-0000-4000-8000-000000000002';
function memory(){let state=seed(),revision=0,now=1000;return {async read(){return {state:structuredClone(state),revision,now}},async write(rev,next){if(rev!==revision)return false;state=next;revision++;return true},time(t){now=t},state(){return state}}}
const send=(store,actor,type,workerId,extra={})=>dispatch(store,actor,{type,workerId,...extra},workerId);
test('network roles and station credentials',()=>{
 assert.throws(()=>authorize('Bearer bad',{worker:'good'},'a'.repeat(64)),/Access code/);
 assert.notEqual(authorize('Bearer good',{worker:'good'},'a'.repeat(64)).stationId,authorize('Bearer good',{worker:'good'},'b'.repeat(64)).stationId);
});
test('CAS prevents duplicate claim, checks station, rejects stale lease, resumes and delivers once',async()=>{
 const db=memory();
 await send(db,op,'createPrimeOrder',null,{limit:10000});
 await send(db,a,'register',wa,{machineId:'prime-v1'});
 await send(db,b,'register',wb,{machineId:'prime-v1'});
 const race=await Promise.allSettled([send(db,a,'claim',wa),send(db,b,'claim',wb)]);
 assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
 const old=db.state().orders[0],winner=old.lease.workerId===wa?a:b,loser=winner===a?b:a,first=old.lease.workerId,second=first===wa?wb:wa;
 const own={orderId:old.id,token:old.lease.token};
 await assert.rejects(send(db,loser,'heartbeat',first),/another station/);
 await assert.rejects(send(db,a,'createPrimeOrder',wa,{limit:100}),/Worker command/);
 await send(db,winner,'checkpoint',first,{...own,checkpoint:advance(startCheckpoint(),10000)});
 db.time(32000);
 await send(db,loser,'register',second,{machineId:'prime-v1'});
 await send(db,loser,'claim',second);
 const order=db.state().orders[0];
 assert.equal(order.attempts,2);assert.equal(order.checkpoint.next,2002);
 const fresh={orderId:order.id,token:order.lease.token};
 await assert.rejects(send(db,winner,'checkpoint',first,{...own,checkpoint:advance(order.checkpoint,10000)}));
 let cp=order.checkpoint;
 while(cp.next<=10000){cp=advance(cp,10000);await send(db,loser,'checkpoint',second,{...fresh,checkpoint:cp})}
 await send(db,loser,'inspect',second,fresh);await send(db,loser,'deliver',second,fresh);await send(db,loser,'deliver',second,fresh);
 assert.equal(db.state().products.length,1);assert.equal(db.state().products[0].count,1229);
 assert.equal(db.state().products[0].stationId,loser.stationId);
 assert.equal(projection(db.state(),op).products[0].artifact.primes,undefined);
 assert.equal(projection(db.state(),winner,first).products.length,0);
});
