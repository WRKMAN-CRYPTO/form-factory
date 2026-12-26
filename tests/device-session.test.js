import test from 'node:test';
import assert from 'node:assert/strict';
import {authorizeRequest,deviceCommand,REMEMBER_SECONDS,SESSION_SECONDS} from '../network/core/device-session.js';
const keys={operator:'test-operator-not-production',worker:'test-worker-not-production'},station='a'.repeat(64),now=Date.UTC(2026,0,1);
const headers=(role,opts={})=>({'x-factory-role':role,'x-station-key':station,'content-type':'application/json',host:'example.test',origin:'https://example.test',...opts});
const login=(role,remember=true)=>deviceCommand(headers(role,{authorization:'Bearer '+keys[role]}),keys,{type:'connectDevice',remember},now);
const pair=session=>session.cookie.split(';')[0];
const status=(h,k=keys,t=now)=>deviceCommand(h,k,{type:'sessionStatus'},t);
test('separate remembered roles and station continuity, with no code or token returned in JSON',()=>{
 const operator=login('operator'),worker=login('worker'),cookie=pair(operator)+'; '+pair(worker);
 assert.match(operator.cookie,/^__Host-form_factory_operator=.*; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=2592000$/);
 assert.match(worker.cookie,/^__Host-form_factory_worker=/);
 assert.deepEqual(operator.data,{connected:true,role:'operator',remember:true,expiresAt:now+REMEMBER_SECONDS*1000});
 assert.deepEqual(status(headers('worker',{cookie})).data,worker.data);
 assert.deepEqual(authorizeRequest(headers('operator',{cookie}),keys,now),{role:'operator'});
 const actor=authorizeRequest(headers('worker',{cookie}),keys,now);
 assert.equal(actor.role,'worker');assert.match(actor.stationId,/^S-[a-f0-9]{24}$/);
 assert.deepEqual(actor,authorizeRequest({authorization:'Bearer '+keys.worker,'x-station-key':station},keys,now));
 assert.throws(()=>authorizeRequest(headers('operator',{cookie:pair(worker)}),keys,now),{status:401});
});
test('invalid code, cross-role, forged, expired, copied station and rotated keys fail closed',()=>{
 const op=login('operator'),cookie=pair(op);
 assert.throws(()=>deviceCommand(headers('operator',{authorization:'Bearer '+keys.worker}),keys,{type:'connectDevice',remember:true},now),{status:401});
 assert.throws(()=>deviceCommand(headers('worker',{authorization:'Bearer wrong'}),keys,{type:'connectDevice',remember:true},now),{status:401});
 assert.throws(()=>authorizeRequest(headers('operator',{cookie:cookie.slice(0,-1)+(cookie.endsWith('a')?'b':'a')}),keys,now),{status:401});
 assert.throws(()=>status(headers('operator',{cookie,'x-station-key':'b'.repeat(64)})),{status:401});
 assert.throws(()=>status(headers('operator',{cookie}),keys,now+REMEMBER_SECONDS*1000),{status:401});
 assert.throws(()=>status(headers('operator',{cookie}),{...keys,worker:'rotated'}),{status:401});
 assert.throws(()=>authorizeRequest(headers('operator',{cookie,authorization:'Bearer wrong'}),keys,now),{status:401});
});
test('non-remembered session expires, disconnect expires only selected role, cross-origin forbidden',()=>{
 const temp=login('worker',false);
 assert.equal(temp.data.expiresAt,now+SESSION_SECONDS*1000);
 assert.doesNotMatch(temp.cookie,/Max-Age/);
 const logout=deviceCommand(headers('operator'),keys,{type:'disconnectDevice'},now);
 assert.equal(logout.cookie,'__Host-form_factory_operator=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0');
 assert.equal(status(headers('worker',{cookie:pair(temp)})).data.connected,true);
 for(const type of ['connectDevice','sessionStatus','disconnectDevice']){
  assert.throws(()=>deviceCommand(headers('operator',{origin:'https://evil.example'}),keys,{type,remember:true},now),{status:403});
 }
 assert.throws(()=>status(headers('worker',{cookie:pair(temp),'content-type':'text/plain'})),{status:400});
 assert.throws(()=>status(headers('worker',{cookie:pair(temp),'sec-fetch-site':'cross-site'})),{status:403});
});
