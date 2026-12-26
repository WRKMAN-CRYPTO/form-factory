import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {deviceCommand,authorizeRequest} from '../network/core/device-session.js';
const source=readFileSync(new URL('../network/client.js',import.meta.url),'utf8').replace(/export const /g,'const ').replace(/export function /g,'function ').replace(/export async function /g,'async function ');
const keys={operator:'fake-hq',worker:'fake-worker'};
const local=new Map(),cookies=new Map();
function storage(map){return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}}
function page(role,legacy=null){
 const elements=Object.fromEntries(['accessForm','accessKey','rememberDevice','connectDevice','retryDevice','disconnect','deviceStatus','connection'].map(id=>[id,{hidden:id==='retryDevice',disabled:false,value:'',checked:true,textContent:'',addEventListener(name,fn){this[name]=fn}}]));
 const session=new Map(legacy?[[ 'form-003-'+role,legacy]]:[]);
 let calls=0,reloaded=false,actor;
 const context=vm.createContext({crypto:webcrypto,localStorage:storage(local),sessionStorage:storage(session),
  location:{pathname:role==='worker'?'/network/worker/':'/network/',reload(){reloaded=true}},
  document:{getElementById:id=>elements[id]},AbortSignal,
  fetch:async(_,opts)=>{
   const h=Object.fromEntries(Object.entries(opts.headers).map(([k,v])=>[k.toLowerCase(),v]));
   h.host='factory.test';h.origin='https://factory.test';h.cookie=[...cookies.values()].join('; ');
   const body=JSON.parse(opts.body);assert.equal(opts.credentials,'same-origin');
   try{
    const result=deviceCommand(h,keys,body.command);
    if(result){if(result.cookie){const pair=result.cookie.split(';')[0],name=pair.split('=')[0];if(result.cookie.includes('Max-Age=0'))cookies.delete(name);else cookies.set(name,pair)}return {ok:true,status:200,json:async()=>result.data}}
    actor=authorizeRequest(h,keys);assert.equal(h.authorization,undefined);return {ok:true,status:200,json:async()=>({state:{}})};
   }catch(e){return {ok:false,status:e.status||500,json:async()=>({error:e.message})}}
  }});
 const api=vm.runInContext(source+'\n;({configure,call,connected})',context);
 api.configure(()=>{calls++});
 return {elements,session,api,get calls(){return calls},get actor(){return actor},get reloaded(){return reloaded},
  async settle(){for(let i=0;i<20&&elements.accessKey.disabled;i++)await new Promise(r=>setImmediate(r));assert.equal(elements.accessKey.disabled,false)},
  async login(key,remember=true){elements.accessKey.value=key;elements.rememberDevice.checked=remember;await elements.accessForm.submit({preventDefault(){}})}};
}
test('client switches roles and machines using cookie only; forget one role; temporary legacy migration',async()=>{
 const hq=page('operator');await hq.settle();assert.equal(hq.api.connected(),false);
 await hq.login(keys.operator);assert.equal(hq.calls,1);assert.equal(hq.elements.accessKey.value,'');assert.equal(hq.session.size,0);
 const worker=page('worker');await worker.settle();assert.equal(worker.api.connected(),false);
 await worker.login(keys.worker);await worker.api.call();const actor=worker.actor;
 const other=page('worker');await other.settle();assert.equal(other.calls,1);await other.api.call();assert.deepEqual(other.actor,actor);
 const oldHQ=page('operator');await oldHQ.settle();assert.equal(oldHQ.calls,1);await oldHQ.api.call();
 await other.elements.disconnect.onclick();assert.equal(other.reloaded,true);
 const after=page('worker');await after.settle();assert.equal(after.api.connected(),false);
 const stillHQ=page('operator');await stillHQ.settle();assert.equal(stillHQ.api.connected(),true);
 const legacy=page('worker',keys.worker);await legacy.settle();assert.equal(legacy.api.connected(),true);assert.equal(legacy.session.size,0);assert.match(legacy.elements.deviceStatus.textContent,/Connected for this session/);
});
