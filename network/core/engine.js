import {createHash,timingSafeEqual} from 'node:crypto';
import {initialState,transition} from '../../coordinator/protocol.js?v=6';
import {cartridges} from '../../machines/production.js?v=6';
export const MAX_ORDERS=20,MAX_WORKERS=32;
function installCartridges(s){let changed=false;for(const c of cartridges){if(!s.machines.some(m=>m.id===c.machine.id)){s.machines.push({...c.machine});changed=true}if(!s.blueprints.some(b=>b.id===c.blueprint.id)){s.blueprints.push({...c.blueprint});changed=true}}return changed}
export const seed=()=>{const s=initialState('FORM-003');s.station.name='Network factory';installCartridges(s);return s};
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status})};
export function equal(a,b){return typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))}
export function stationId(secret){if(!/^[a-f0-9]{64}$/.test(secret||''))fail('Invalid station enrollment',401);return 'S-'+createHash('sha256').update(secret).digest('hex').slice(0,24)}
export function authorize(auth,keys,station){
 const key=auth?.startsWith('Bearer ')?auth.slice(7):'';
 if(keys.operator&&equal(key,keys.operator))return {role:'operator'};
 if(keys.worker&&equal(key,keys.worker))return {role:'worker',stationId:stationId(station)};
 fail('Access code required',401);
}
export function apply(state,command,actor,now){
 const s=structuredClone(state),cmd=structuredClone(command);
 const installed=installCartridges(s);
 if(!cmd||typeof cmd.type!=='string')fail('Command required');
 if(actor.role==='operator'){
  if(!['snapshot','createTestOrder','createPrimeOrder','createGrassOrder','createTreeOrder','createPerceptionOrder'].includes(cmd.type))fail('Operator command required',403);
  if(cmd.type!=='snapshot'&&s.orders.length>=MAX_ORDERS)fail('Commissioning ledger full (20 orders)');
 }else{
  if(!['snapshot','register','heartbeat','clockOut','claim','checkpoint','inspect','deliver'].includes(cmd.type))fail('Worker command required',403);
  if(cmd.type!=='snapshot'){
   if(!/^W-[a-f0-9-]{36}$/.test(cmd.workerId||''))fail('Invalid worker ID');
   const prior=s.workers.find(w=>w.id===cmd.workerId);
   if(prior&&prior.stationId!==actor.stationId)fail('Worker belongs to another station',403);
   if(cmd.type==='register'&&!prior&&s.workers.length>=MAX_WORKERS)fail('Commissioning worker limit reached');
  }
 }
 let result;try{result=transition(s,cmd,now)}catch(e){fail(e.message||"Command rejected")}
 if(cmd.type==='register')s.workers.find(w=>w.id===cmd.workerId).stationId=actor.stationId;
 if(cmd.type==='deliver'&&result){const product=s.products.find(p=>p.id===result);product.stationId=actor.stationId}
 s.events=s.events.slice(-100);
 return {state:s,result,changed:installed||cmd.type!=='snapshot'||state.next!==s.next};
}
export function projection(s,actor,workerId){
 const view={...s,events:actor.role==='operator'?s.events.slice(-12):[],products:[]};
 if(actor.role==='operator'){
  view.orders=s.orders.map(o=>({...o,checkpoint:o.checkpoint?{...o.checkpoint,primes:undefined,colonies:undefined,specimens:undefined,profiles:undefined}:null,lease:o.lease?{workerId:o.lease.workerId,until:o.lease.until}:null}));
  view.products=s.products.map(p=>({...p,claimToken:undefined,artifact:p.artifact?{format:p.artifact.format,from:p.artifact.from,to:p.artifact.to,quantity:p.artifact.quantity,tufts:p.artifact.tufts,family:p.artifact.family,perception:p.artifact.perception,version:p.artifact.version,seed:p.artifact.seed}:undefined}));
 }else{
  view.station={id:actor.stationId,name:'Network station'};
  view.workers=s.workers.filter(w=>w.id===workerId&&w.stationId===actor.stationId);
  view.orders=s.orders.filter(o=>o.status==='queued'||view.workers.some(w=>o.lease?.workerId===w.id)).map(o=>o.status==='queued'?{id:o.id,status:o.status,machineId:o.machineId}:o);
 }
 return view;
}
// Compare-and-swap; authoritative server time captured with every fresh read.
// A committed command is never automatically replayed after an uncertain transport failure.
export async function dispatch(store,actor,command,workerId){
 for(let attempt=0;attempt<6;attempt++){
  const row=await store.read();
  const {state,result,changed}=apply(row.state,command,actor,row.now);
  if(!changed||await store.write(row.revision,state))return {state:projection(state,actor,workerId),result};
 }
 fail('Ledger busy; refresh and retry',409);
}
