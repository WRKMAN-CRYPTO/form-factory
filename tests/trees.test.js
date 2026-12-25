import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {seed,dispatch,projection,apply} from '../network/core/engine.js';
import {initialState} from '../coordinator/protocol.js';
import {TREE_FAMILIES,treeBatch,expandTreeShipment,materializeTree} from '../machines/trees.js';
const op={role:'operator'},a={role:'worker',stationId:'S-a'},b={role:'worker',stationId:'S-b'},wa='W-00000000-0000-4000-8000-000000000001',wb='W-00000000-0000-4000-8000-000000000002';
function jsonb(x){return Array.isArray(x)?x.map(jsonb):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,jsonb(x[k])])):x}
function memory(state=seed()){let rev=0,now=1000;return {async read(){return {state:structuredClone(state),revision:rev,now}},async write(r,s){if(r!==rev)return false;state=jsonb(s);rev++;return true},time(t){now=t},state(){return state}}}
const send=(db,actor,type,workerId,extra={})=>dispatch(db,actor,{type,workerId,...extra},workerId);
const sha=x=>createHash('sha256').update(x).digest('hex');
test('exact original tree exports and FORM source replay',()=>{
 for(const p of TREE_FAMILIES){const raw=readFileSync(new URL('../machines/tree-colony-001/'+p.source,import.meta.url)),m=JSON.parse(raw);assert.equal(sha(raw),p.fileSha256);assert.equal(sha(m.obj),p.objSha256);assert.equal(sha(JSON.stringify(m.recipe)),p.recipeSha256);assert.deepEqual(m.genome,p.genome);const s=globalThis.FORM.studio(m.palette);s.dispatch({op:'edit',commands:m.recipe});const i=s.dispatch({op:'inspect'});assert.equal(i.triangles,p.triangles);assert.equal(i.edge_errors+i.orientation_errors+i.degenerate_triangles,0);}
});
test('additive installation preserves old ledger and order caps',()=>{
 const old=initialState('FORM-003');old.products.push({id:'existing'});old.orders.push({id:'old',status:'delivered'});const result=apply(old,{type:'snapshot'},op,1000);assert.equal(result.state.products[0].id,'existing');assert.equal(result.state.orders[0].id,'old');assert.equal(result.state.machines.length,6);assert.equal(apply(result.state,{type:'snapshot'},op,1000).changed,false);
 const full={...result.state,orders:Array.from({length:20},(_,i)=>({id:String(i),status:'delivered'}))};assert.throws(()=>apply(full,{type:'createTreeOrder',family:'palm',quantity:1},op,1000),/ledger full/);
});
for(const parent of TREE_FAMILIES)test(parent.family+' shipment: resume, verification, deterministic reconstruction, exclusive delivery',async()=>{
 const family=parent.family,db=memory();
 await assert.rejects(send(db,op,'createTreeOrder',null,{family,quantity:21}),/1–20/);
 await assert.rejects(send(db,op,'createTreeOrder',null,{family:'grass',quantity:1}),/not installed/);
 const id=(await send(db,op,'createTreeOrder',null,{family,quantity:20})).result;
 await send(db,a,'register',wa,{machineId:family+'-v1'});
 await send(db,b,'register',wb,{machineId:'grass-v1'});
 await assert.rejects(send(db,b,'claim',wb),/No queued grass/);
 await assert.rejects(send(db,a,'createTreeOrder',wa,{family,quantity:1}),/Worker command/);
 await send(db,b,'clockOut',wb);await send(db,b,'register',wb,{machineId:family+'-v1'});
 const race=await Promise.allSettled([send(db,a,'claim',wa),send(db,b,'claim',wb)]);assert.equal(race.filter(r=>r.status==='fulfilled').length,1);
 let o=db.state().orders[0],winner=o.lease.workerId===wa?a:b,loser=winner===a?b:a,first=o.lease.workerId,second=first===wa?wb:wa,own={orderId:id,token:o.lease.token};
 let cp=treeBatch.advance(treeBatch.start(),o);const bad=structuredClone(cp);bad.specimens[0].digest='forged';await assert.rejects(send(db,winner,'checkpoint',first,{...own,checkpoint:bad}),/Invalid .* checkpoint/);
 await send(db,winner,'checkpoint',first,{...own,checkpoint:cp});await send(db,winner,'clockOut',first);
 await send(db,loser,'claim',second);o=db.state().orders[0];assert.equal(o.checkpoint.next,2);assert.equal(o.attempts,2);
 const fresh={orderId:id,token:o.lease.token};await assert.rejects(send(db,loser,'inspect',second,fresh),/incomplete/);
 await assert.rejects(send(db,winner,'checkpoint',first,{...own,checkpoint:cp}));
 cp=o.checkpoint;while(cp.next<o.quantity){cp=treeBatch.advance(cp,o);await send(db,loser,'checkpoint',second,{...fresh,checkpoint:cp})}
 await send(db,loser,'inspect',second,fresh);const pid=(await send(db,loser,'deliver',second,fresh)).result;assert.equal((await send(db,loser,'deliver',second,fresh)).result,pid);
 const product=db.state().products[0];assert.equal(product.count,20);const artifact=product.artifact;assert.equal(new Set(artifact.specimens.map(x=>x.digest)).size,20);assert.equal(new Set(artifact.specimens.map(x=>x.seed)).size,20);assert.ok(JSON.stringify(artifact).length<30000);
 const expanded=expandTreeShipment(artifact);
 for(const x of expanded.specimens){assert.equal(x.model.genome.family,family);assert.equal(x.model.genome.depth,parent.genome.depth);assert.ok(x.triangles<=1000);assert.equal(x.model.inspection.edge_errors+x.model.inspection.orientation_errors+x.model.inspection.degenerate_triangles,0);assert.equal(materializeTree(x).item.digest,x.digest)}
 assert.equal(projection(db.state(),op).products[0].artifact.specimens,undefined);assert.equal(projection(db.state(),op).products[0].artifact.family,family);assert.equal(projection(db.state(),a,wa).products.length,0);
});
