// FACTORY-002: deterministic state transitions; bounded prime artifact validation.
import {PRIME_MACHINE,PRIME_BLUEPRINT,validLimit,startCheckpoint,verifyPrimeList} from "../machines/prime.js?v=2.1";
import {cartridge} from "../machines/production.js?v=6";
export const VERSION = 2;
export const LEASE_MS = 30000;
export const TEST_MACHINE = Object.freeze({id:'protocol-fixture',name:'Protocol fixture',kind:'test',version:1});
export const TEST_BLUEPRINT = Object.freeze({id:'receipt-v1',machineId:TEST_MACHINE.id,version:1,kind:'test',expected:'FORM-001 HANDSHAKE'});
export function initialState(stationId) {
  return {version:VERSION, station:{id:stationId,name:'Local browser station'}, workers:[], machines:[{...TEST_MACHINE},{...PRIME_MACHINE}], blueprints:[{...TEST_BLUEPRINT},{...PRIME_BLUEPRINT}], orders:[], products:[], events:[], next:1};
}
const demand=(ok,msg)=>{if(!ok)throw new Error(msg)};
const record=(s,now,type,detail)=>s.events.push({id:s.next++,at:now,type,detail});
export function sweep(s, now) {
  for(const o of s.orders) {
    if(o.lease && o.lease.until<=now && o.status!=='delivered'){
      record(s,now,'lease.expired',o.id+' · '+o.lease.workerId);
      o.status='queued'; o.lease=null; o.receipt=null;
      // The checkpoint stays with the order. Inspection never carries over.
    }
  }
  for(const w of s.workers) {
    if(w.active && now-w.lastSeen>=LEASE_MS){
      w.active=false; record(s,now,'worker.offline',w.id);
    }
  }
}
export function transition(s,command,now=Date.now()) {
  // Additive migration retains all 001 orders, receipts, events and station identity.
  // A v1 tab will refuse this new version rather than accidentally claiming production.
  if(s.version===1){
    s.version=VERSION;s.machines.push({...PRIME_MACHINE});s.blueprints.push({...PRIME_BLUEPRINT});
    for(const w of s.workers)w.machineId=TEST_MACHINE.id;
  }
  demand(s.version===VERSION,'Unsupported protocol version');
  sweep(s,now);
  const {type,workerId,orderId,token}=command;
  const worker=()=>{const w=s.workers.find(w=>w.id===workerId);demand(w?.active,'Clock in first');return w;};
  const own=()=>{
    worker(); const o=s.orders.find(o=>o.id===orderId);
    demand(o?.lease && o.lease.workerId===workerId && o.lease.token===token && o.lease.until>now,'Lease lost or stale. Refresh before continuing.');
    return o;
  };
  const release=w=>{
    for(const o of s.orders.filter(o=>o.lease?.workerId===w.id)){
      o.status='queued';o.lease=null;o.receipt=null;record(s,now,'order.released',o.id);
    }
  };
  switch(type){
    case 'snapshot':return null;
    case 'register': {
      demand(typeof workerId==='string'&&workerId.length>0&&workerId.length<=100,'Invalid worker ID');
      const machineId=command.machineId||TEST_MACHINE.id;
      demand(s.machines.some(m=>m.id===machineId),'Unknown machine');
      let w=s.workers.find(w=>w.id===workerId);
      if(w){demand(!w.active||w.machineId===machineId,'Clock out before changing machine');w.machineId=machineId;if(!w.active)record(s,now,'worker.online',w.id);w.active=true;w.lastSeen=now;}
      else {w={id:workerId,stationId:s.station.id,machineId,active:true,lastSeen:now};s.workers.push(w);record(s,now,'worker.online',w.id);}
      return w.id;
    }
    case 'heartbeat':{
      const w=worker();w.lastSeen=now;
      for(const o of s.orders.filter(o=>o.lease?.workerId===w.id))o.lease.until=now+LEASE_MS;
      return null;
    }
    case 'clockOut':{
      const w=worker();release(w);w.active=false;record(s,now,'worker.offline',w.id);return null;
    }
    case 'createTestOrder':{
      demand(s.orders.length<200,'Test ledger full (200 orders).');
      const o={id:'test-'+s.next++,kind:'test',machineId:TEST_MACHINE.id,machineVersion:TEST_MACHINE.version,blueprintId:TEST_BLUEPRINT.id,blueprintVersion:TEST_BLUEPRINT.version,status:'queued',attempts:0,checkpoint:null,lease:null,receipt:null,createdAt:now};
      s.orders.push(o);record(s,now,'order.queued',o.id);return o.id;
    }
    case 'createPrimeOrder':{
      demand(validLimit(command.limit),'Prime limit must be an integer from 100 to 100000');
      demand(s.orders.length<200&&s.orders.filter(o=>o.kind==='production').length<50,'Local ledger capacity reached');
      const o={id:'prime-'+s.next++,kind:'production',machineId:PRIME_MACHINE.id,machineVersion:1,blueprintId:PRIME_BLUEPRINT.id,blueprintVersion:1,limit:command.limit,status:'queued',attempts:0,checkpoint:null,lease:null,receipt:null,createdAt:now};
      s.orders.push(o);record(s,now,'order.queued',o.id);return o.id;
    }
    case 'createGrassOrder':
    case 'createTreeOrder':
    case 'createPerceptionOrder':{
      const c=cartridge(type==='createGrassOrder'?'grass-v1':type==='createTreeOrder'?command.family+'-v1':'perception-'+command.perception+'-v1');
      demand(c&&s.machines.some(m=>m.id===c.machine.id)&&(type==='createGrassOrder'||type==='createTreeOrder'&&c.machine.family||type==='createPerceptionOrder'&&c.machine.perception),'Production recipe not installed');
      demand(type!=='createPerceptionOrder'||command.perception===c.machine.perception,'Invalid Perception version');
      demand(c.valid(command),c.error);
      demand(s.orders.length<200,'Local ledger capacity reached');
      const id=s.next++,o={id:c.machine.id.replace('-v1','')+'-'+id,kind:'production',machineId:c.machine.id,machineVersion:c.machine.version,blueprintId:c.blueprint.id,blueprintVersion:c.blueprint.version,...c.fields(command),seed:Math.imul(id,0x85ebca6b)>>>0,status:'queued',attempts:0,checkpoint:null,lease:null,receipt:null,createdAt:now};
      s.orders.push(o);record(s,now,'order.queued',o.id);return o.id;
    }
    case 'claim':{
      const w=worker();
      demand(!s.orders.some(o=>o.lease?.workerId===w.id),'One order per worker');
      const o=s.orders.find(o=>o.status==='queued'&&o.machineId===(w.machineId||TEST_MACHINE.id));demand(o,'No queued '+(cartridge(w.machineId)?w.machineId.replace('-v1',''):w.machineId===PRIME_MACHINE.id?'prime':'test')+' order');
      o.attempts++;o.status=o.kind==='production'&&o.checkpoint?'manufacturing':'claimed';o.lease={workerId:w.id,token:o.id+':'+o.attempts,until:now+LEASE_MS};w.lastSeen=now;
      record(s,now,'order.claimed',o.id+' · '+w.id);return o.id;
    }
    case 'checkpoint':{
      const o=own();demand(o.status==='claimed'||o.status==='manufacturing','Checkpoint unavailable in this state');
      const c=cartridge(o.machineId);
      if(c){
        const cp=command.checkpoint,prev=o.checkpoint||c.start();
        demand(c.validCheckpoint(cp,prev,o),'Invalid '+o.machineId.replace('-v1','')+' checkpoint or shipment manifest');
        o.checkpoint={next:cp.next,[c.field]:structuredClone(cp[c.field]),computeMs:cp.computeMs,at:now};
        o.status='manufacturing';record(s,now,'order.checkpoint',o.id+' · '+cp.next+'/'+o.quantity+' '+c.unit);
      }else if(o.kind==='production'){
        const cp=command.checkpoint,prev=o.checkpoint||startCheckpoint();
        demand(cp&&Number.isInteger(cp.next)&&cp.next>prev.next&&cp.next<=Math.min(o.limit+1,prev.next+5000),'Invalid checkpoint cursor');
        demand(Array.isArray(cp.primes)&&cp.primes.length<=o.limit&&cp.primes.length>=prev.primes.length&&cp.primes.every((n,i)=>Number.isInteger(n)&&n>=2&&n<cp.next&&(i===0||n>cp.primes[i-1])),'Invalid checkpoint values');
        demand(prev.primes.every((n,i)=>cp.primes[i]===n),'Checkpoint prefix changed');
        demand(Number.isFinite(cp.computeMs)&&cp.computeMs>=prev.computeMs,'Invalid compute metric');
        o.checkpoint={next:cp.next,primes:cp.primes.slice(),computeMs:cp.computeMs,at:now};
        o.status='manufacturing';
        if(cp.next===o.limit+1||!prev.at)record(s,now,'order.checkpoint',o.id+' · '+(cp.next-1)+'/'+o.limit);
      }else{o.status='manufacturing';o.checkpoint={step:1,at:now};record(s,now,'order.checkpoint',o.id);}
      return o.id;
    }
    case 'inspect':{
      const o=own();demand(o.status==='manufacturing'&&o.checkpoint,'Checkpoint first');
      const c=cartridge(o.machineId);
      if(c){
        demand(c.verify(o.checkpoint,o),'Inspection rejected: incomplete or incorrect shipment');
        o.receipt=c.receipt;
      }else if(o.kind==='production'){
        demand(o.checkpoint.next===o.limit+1&&verifyPrimeList(o.checkpoint.primes,o.limit),'Inspection rejected: incomplete or incorrect prime artifact');
        o.receipt='PRIMES VERIFIED';
      }else{demand(o.checkpoint.step===1&&command.receipt===TEST_BLUEPRINT.expected,'Inspection rejected: invalid test receipt');o.receipt=command.receipt;}
      o.status='inspected';record(s,now,'order.inspected',o.id);return o.id;
    }
    case 'deliver':{
      // Idempotent for the same accepted lease, even after the lease was removed.
      const previous=s.products.find(p=>p.orderId===orderId);
      if(previous){demand(previous.workerId===workerId&&previous.claimToken===token,'Order already delivered by another claim');return previous.id;}
      const o=own(),c=cartridge(o.machineId);demand(o.status==='inspected'&&o.receipt===(c?c.receipt:o.kind==='production'?'PRIMES VERIFIED':TEST_BLUEPRINT.expected),'Inspection required');
      const p={id:(o.kind==='production'?'product-':'receipt-')+s.next++,kind:o.kind,orderId:o.id,stationId:s.station.id,workerId,claimToken:token,machineId:o.machineId,machineVersion:o.machineVersion,blueprintId:o.blueprintId,blueprintVersion:o.blueprintVersion,attempt:o.attempts,createdAt:now,receipt:o.receipt};
      if(c){
        p.artifact=c.artifact(o.checkpoint,o);p.count=o.quantity;p.computeMs=o.checkpoint.computeMs;
        o.checkpoint={next:o.checkpoint.next,computeMs:p.computeMs,count:p.count,at:o.checkpoint.at};
      }else if(o.kind==='production'){
        p.artifact={format:'prime-list-v1',from:2,to:o.limit,primes:o.checkpoint.primes.slice()};
        p.computeMs=o.checkpoint.computeMs;p.count=p.artifact.primes.length;
        o.checkpoint={next:o.checkpoint.next,computeMs:p.computeMs,count:p.count,at:o.checkpoint.at};
      }
      s.products.push(p);o.status='delivered';o.lease=null;record(s,now,o.kind==='production'?'product.delivered':'test.receipt.delivered',p.id+' · '+o.id);return p.id;
    }
    default:throw new Error('Unknown command');
  }
}
