import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {seed,dispatch,apply,projection} from '../network/core/engine.js';
import {perceptionBatch,materializePerception,verifyPerceptionShipment,PERCEPTION_SCENE,previewURL,profileDigest} from '../machines/perception.js';
import {same} from '../machines/batch.js';
const op={role:'operator'},a={role:'worker',stationId:'S-a'},b={role:'worker',stationId:'S-b'},wa='W-00000000-0000-4000-8000-000000000001',wb='W-00000000-0000-4000-8000-000000000002';
function memory(){let state=seed(),revision=0,now=1000;return {async read(){return {state:structuredClone(state),revision,now}},async write(r,s){if(r!==revision)return false;state=JSON.parse(JSON.stringify(s));revision++;return true},time(t){now=t},state(){return state}}}
const send=(db,actor,type,workerId,extra={})=>dispatch(db,actor,{type,workerId,...extra},workerId);
test('vendored Work Room genetics match pinned source byte-for-byte after restoring global export',()=>{
 const expected={'001':'5c7fc6598f9266ecba4bfa0ff79ebe9149dae278615ab30d5be49963f1678ac4','002':'ace006fa2d996851d47f7c3cde35ba96952a44d3cbca8e440c6b481d6cb22295'};
 for(const v of ['001','002']){const source=readFileSync(new URL('../machines/perception/profiles-'+v+'.js',import.meta.url),'utf8').replace('else root.Perception'+v+'=api','else root.Perception=api');assert.equal(createHash('sha256').update(source).digest('hex'),expected[v])}
});
test('Perception installs additively, without modifying old factory data',()=>{
 const old=seed();old.machines=old.machines.filter(x=>!x.perception);old.blueprints=old.blueprints.filter(x=>!x.perception);old.products=[{id:'existing',kind:'test'}];old.orders=[{id:'existing-order',status:'delivered'}];
 const state=apply(old,{type:'snapshot'},op,1000).state;
 assert.deepEqual(state.products,old.products);assert.deepEqual(state.orders,old.orders);assert.equal(state.machines.length,8);assert.equal(state.blueprints.length,8);
 assert.equal(apply(state,{type:'snapshot'},op,1000).changed,false);
 for(const c of [{type:'createPerceptionOrder',perception:'grass',quantity:1},{type:'createPerceptionOrder',perception:1,quantity:1},{type:'createPerceptionOrder',perception:'001',quantity:21},{type:'createTreeOrder',family:'perception-001',quantity:1}])assert.throws(()=>apply(state,c,op,1000));
});
for(const version of ['001','002'])test('Perception '+version+' bounded shipment, resume, independent inspection and idempotence',async()=>{
 const db=memory(),id=(await send(db,op,'createPerceptionOrder',null,{perception:version,quantity:20})).result;
 const machine='perception-'+version+'-v1';
 await send(db,a,'register',wa,{machineId:machine});await send(db,b,'register',wb,{machineId:'grass-v1'});
 await assert.rejects(send(db,b,'claim',wb),/No queued grass/);await assert.rejects(send(db,b,'createPerceptionOrder',wb,{perception:version,quantity:1}),/Worker command/);
 await send(db,b,'clockOut',wb);await send(db,b,'register',wb,{machineId:machine});
 const race=await Promise.allSettled([send(db,a,'claim',wa),send(db,b,'claim',wb)]);assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
 let order=db.state().orders[0],first=order.lease.workerId,second=first===wa?wb:wa,actor=first===wa?a:b,other=actor===a?b:a,own={orderId:id,token:order.lease.token};
 let cp=perceptionBatch.advance(perceptionBatch.start(),order);const forged=structuredClone(cp);forged.profiles[0].profile.ambient=1e6;forged.profiles[0].digest=profileDigest(forged.profiles[0].version,forged.profiles[0].profile);
 await assert.rejects(send(db,actor,'checkpoint',first,{...own,checkpoint:forged}),/Invalid .*checkpoint/);
 await send(db,actor,'checkpoint',first,{...own,checkpoint:cp});
 assert.equal(projection(db.state(),op).orders[0].checkpoint.profiles,undefined);
 await send(db,actor,'clockOut',first);await send(db,other,'claim',second);
 order=db.state().orders[0];assert.equal(order.attempts,2);assert.equal(order.checkpoint.next,2);
 const fresh={orderId:id,token:order.lease.token};await assert.rejects(send(db,actor,'checkpoint',first,{...own,checkpoint:cp}));await assert.rejects(send(db,other,'inspect',second,fresh),/incomplete/);
 cp=order.checkpoint;while(cp.next<order.quantity){cp=perceptionBatch.advance(cp,order);await send(db,other,'checkpoint',second,{...fresh,checkpoint:cp})}
 await send(db,other,'inspect',second,fresh);const pid=(await send(db,other,'deliver',second,fresh)).result;assert.equal((await send(db,other,'deliver',second,fresh)).result,pid);
 const product=db.state().products[0],art=product.artifact;assert.equal(db.state().products.length,1);assert.equal(product.count,20);assert.equal(verifyPerceptionShipment(art),art);assert.deepEqual(art.scene,PERCEPTION_SCENE);
 assert.equal(new Set(art.profiles.map(x=>x.digest)).size,20);assert.equal(new Set(art.profiles.map(x=>x.parent)).size,version==='001'?4:6);assert.equal(art.profiles.filter(x=>x.donor).length,version==='001'?0:10);
 for(const item of art.profiles){assert.ok(same(item,materializePerception(item)));if(item.donor)assert.notEqual(item.parent,item.donor);const preview=JSON.parse(decodeURIComponent(new URL(previewURL(item)).hash.slice(9)));assert.equal(preview.digest,item.digest);assert.deepEqual(preview.profile,item.profile)}
 let wrong=structuredClone(art);wrong.scene.seed=78;assert.throws(()=>verifyPerceptionShipment(wrong));
 wrong=structuredClone(art);wrong.profiles[1].profile.name='forgery';assert.throws(()=>verifyPerceptionShipment(wrong));
 assert.equal(projection(db.state(),op).products[0].artifact.profiles,undefined);assert.equal(projection(db.state(),op).products[0].artifact.perception,version);assert.equal(projection(db.state(),a,wa).products.length,0);
});
test('10000 parameter-safe deterministic profiles across both kernels',()=>{
 for(const version of ['001','002'])for(let seed=0;seed<250;seed++)for(let index=0;index<20;index++){
  const r={perception:version,index,seed:(Math.imul(seed,0x85ebca6b)+Math.imul(index,0x9e3779b9))>>>0},item=materializePerception(r),p=globalThis['Perception'+version];assert.deepEqual(item.profile,p.normalize(item.profile));assert.deepEqual(item,materializePerception(r));if(item.donor)assert.notEqual(item.parent,item.donor);
 }
});
