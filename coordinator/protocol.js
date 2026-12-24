// FACTORY-001: pure, deterministic state transitions. No machine execution.
export const VERSION = 1;
export const LEASE_MS = 30000;
export const TEST_MACHINE = Object.freeze({id:'protocol-fixture',name:'Protocol fixture',kind:'test',version:1});
export const TEST_BLUEPRINT = Object.freeze({id:'receipt-v1',machineId:TEST_MACHINE.id,version:1,kind:'test',expected:'FORM-001 HANDSHAKE'});
export function initialState(stationId) {
  return {version:VERSION, station:{id:stationId,name:'Local browser station'}, workers:[], machines:[{...TEST_MACHINE}], blueprints:[{...TEST_BLUEPRINT}], orders:[], products:[], events:[], next:1};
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
      let w=s.workers.find(w=>w.id===workerId);
      if(w){if(!w.active)record(s,now,'worker.online',w.id);w.active=true;w.lastSeen=now;}
      else {w={id:workerId,stationId:s.station.id,active:true,lastSeen:now};s.workers.push(w);record(s,now,'worker.online',w.id);}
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
    case 'claim':{
      const w=worker();
      demand(!s.orders.some(o=>o.lease?.workerId===w.id),'One order per worker');
      const o=s.orders.find(o=>o.status==='queued');demand(o,'No queued test order');
      o.attempts++;o.status='claimed';o.lease={workerId:w.id,token:o.id+':'+o.attempts,until:now+LEASE_MS};w.lastSeen=now;
      record(s,now,'order.claimed',o.id+' · '+w.id);return o.id;
    }
    case 'checkpoint':{
      const o=own();demand(o.status==='claimed'||o.status==='manufacturing','Checkpoint unavailable in this state');
      o.status='manufacturing';o.checkpoint={step:1,at:now};record(s,now,'order.checkpoint',o.id);return o.id;
    }
    case 'inspect':{
      const o=own();demand(o.status==='manufacturing'&&o.checkpoint?.step===1,'Checkpoint first');
      demand(command.receipt===TEST_BLUEPRINT.expected,'Inspection rejected: invalid test receipt');
      o.status='inspected';o.receipt=command.receipt;record(s,now,'order.inspected',o.id);return o.id;
    }
    case 'deliver':{
      // Idempotent for the same accepted lease, even after the lease was removed.
      const previous=s.products.find(p=>p.orderId===orderId);
      if(previous){demand(previous.workerId===workerId&&previous.claimToken===token,'Order already delivered by another claim');return previous.id;}
      const o=own();demand(o.status==='inspected'&&o.receipt===TEST_BLUEPRINT.expected,'Inspection required');
      const p={id:'receipt-'+s.next++,kind:'test',orderId:o.id,stationId:s.station.id,workerId,claimToken:token,machineId:o.machineId,machineVersion:o.machineVersion,blueprintId:o.blueprintId,blueprintVersion:o.blueprintVersion,attempt:o.attempts,createdAt:now,receipt:o.receipt};
      s.products.push(p);o.status='delivered';o.lease=null;record(s,now,'test.receipt.delivered',p.id+' · '+o.id);return p.id;
    }
    default:throw new Error('Unknown command');
  }
}
