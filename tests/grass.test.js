import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {seed,dispatch,projection} from '../network/core/engine.js';
import {initialState} from '../coordinator/protocol.js';
import {BLOODLINES,grassStart,grassAdvance,verifyGrass,expandShipment,manufacture} from '../machines/grass.js';
const op={role:'operator'},a={role:'worker',stationId:'S-a'},b={role:'worker',stationId:'S-b'},wa='W-00000000-0000-4000-8000-000000000001',wb='W-00000000-0000-4000-8000-000000000002';
function jsonb(x){return Array.isArray(x)?x.map(jsonb):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,jsonb(x[k])])):x}
function memory(state=seed()){let rev=0,now=1000;return {async read(){return {state:structuredClone(state),revision:rev,now}},async write(r,s){if(r!==rev)return false;state=jsonb(s);rev++;return true},time(t){now=t},state(){return state}}}
const send=(db,actor,type,workerId,extra={})=>dispatch(db,actor,{type,workerId,...extra},workerId);
test('immutable original meshes and recipes retained',()=>{for(const b of BLOODLINES){const j=JSON.parse(readFileSync(new URL('../machines/grass-colony-001/'+b.source,import.meta.url))),sha=x=>createHash('sha256').update(x).digest('hex');assert.equal(sha(j.obj),b.objSha256);assert.equal(sha(JSON.stringify(j.recipe)),b.recipeSha256);assert.equal(j.inspection.triangles,704);assert.equal(j.inspection.edge_errors,0);assert.equal(j.inspection.orientation_errors,0);assert.equal(j.inspection.degenerate_triangles,0)}});
test('20 distinct verified colonies with compact reconstructable output; resume and exactly-once delivery',async()=>{
 const old=initialState('FORM-003');old.events.push({id:0,type:'existing'});const db=memory(old);
 await send(db,op,'snapshot',null);assert.equal(db.state().events[0].type,'existing');assert.ok(db.state().machines.some(m=>m.id==='grass-v1'));
 await assert.rejects(send(db,op,'createGrassOrder',null,{quantity:21,tufts:520}),/1–20/);
 const id=(await send(db,op,'createGrassOrder',null,{quantity:20,tufts:520})).result;
 await send(db,a,'register',wa,{machineId:'grass-v1'});await send(db,b,'register',wb,{machineId:'grass-v1'});
 const race=await Promise.allSettled([send(db,a,'claim',wa),send(db,b,'claim',wb)]);assert.equal(race.filter(r=>r.status==='fulfilled').length,1);
 let o=db.state().orders[0],winner=o.lease.workerId===wa?a:b,loser=winner===a?b:a,first=o.lease.workerId,second=first===wa?wb:wa,own={orderId:id,token:o.lease.token};
 await assert.rejects(send(db,winner,'deliver',first,own),/Inspection required/);
 let cp=grassAdvance(grassStart(),o);let bad=structuredClone(cp);bad.colonies[0].digest='bad';await assert.rejects(send(db,winner,'checkpoint',first,{...own,checkpoint:bad}),/Invalid grass checkpoint/);
 await send(db,winner,'checkpoint',first,{...own,checkpoint:cp});await send(db,winner,'clockOut',first);
 await send(db,loser,'claim',second);o=db.state().orders[0];assert.equal(o.checkpoint.next,2);assert.equal(o.attempts,2);let fresh={orderId:id,token:o.lease.token};
 await assert.rejects(send(db,winner,'checkpoint',first,{...own,checkpoint:cp}));
 await assert.rejects(send(db,loser,'inspect',second,fresh),/incomplete/);
 cp=o.checkpoint;while(cp.next<o.quantity){cp=grassAdvance(cp,o);await send(db,loser,'checkpoint',second,{...fresh,checkpoint:cp})}
 assert.ok(verifyGrass(db.state().orders[0].checkpoint,o));await send(db,loser,'inspect',second,fresh);
 const pid=(await send(db,loser,'deliver',second,fresh)).result;assert.equal((await send(db,loser,'deliver',second,fresh)).result,pid);
 const p=db.state().products[0];assert.equal(db.state().products.length,1);assert.equal(p.count,20);assert.equal(p.artifact.colonies.length,20);assert.equal(new Set(p.artifact.colonies.map(c=>c.digest)).size,20);
 const expanded=expandShipment(p.artifact);assert.equal(expanded.colonies.reduce((s,c)=>s+c.placements.length,0),10400);assert.ok(expanded.colonies.every(c=>c.stats.triangles===366080));assert.ok(JSON.stringify(p.artifact).length<30000);
 assert.equal(projection(db.state(),op).products[0].artifact.colonies,undefined);assert.equal(projection(db.state(),a,wa).products.length,0);
});
test('grass cannot claim prime work and order creation remains operator-only',async()=>{const db=memory();await send(db,op,'createPrimeOrder',null,{limit:100});await send(db,a,'register',wa,{machineId:'grass-v1'});await assert.rejects(send(db,a,'claim',wa),/No queued grass/);await assert.rejects(send(db,a,'createGrassOrder',wa,{quantity:2,tufts:40}),/Worker command/)});
