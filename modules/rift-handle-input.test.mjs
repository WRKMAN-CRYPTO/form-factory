// Execute the real Rift pointer handlers, frame gate and menu dispatch against an isolated scene.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as spatial from './spatial-composition.js';
import * as handles from './transform-handles.js';
const app=readFileSync(new URL('../work-room/w-gray-001/app.js',import.meta.url),'utf8');
const section=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
const pointer=section('function stopInput()', 'function paintJoystick(');
const selection=section('let selectedInstance=null,transformMode=', ' let buildPage=');
const frameSource=section('function frame(now)', 'async function startRift');
const tap=section('canvas.onpointerup=', 'function camera(');
const ui=section(' function abilityTap(', ' document.addEventListener(\'keydown\',e=>{if(e.key');
const layout=section(' function abilityLayout()', ' function phaseRows()');
const harness=new Function('spatial','handles',`
 let s={w:6,x:0,z:3},dirty=true,equipped='Transform',activeStatus='verified',composition=spatial.add(spatial.create(),{id:'a',artifactId:'venom',w:6}),notice='',canvasNotice='',noticeUntil=0;
 const imports=[{id:'venom',name:'Venom Fang'}],saved=[],listeners={},windowListeners={},captures=[],keys=new Set(['up']),bodyVelocity=[1,2],skipTap=new Set(),stick={id:8,x:1,z:1};
 let destination=[1,2],yaw=0,pitch=0,camMode='First person',last=0,bodyIndex=-1,walkTime=0,saveAt=0,wasNear=false,abilityOpen=false,serviceOpen=false,phaseOpen=false,phasePage=0,portalOpen=false,renderCount=0,lookCount=0,moveCount=0;
 const canvas={clientWidth:390,clientHeight:740,getBoundingClientRect:()=>({left:0,top:0,width:390,height:740}),addEventListener:(t,f)=>listeners[t]=f,setPointerCapture:id=>captures.push(id)};
 const input={stick,look:{id:9,x:20,y:20},reset(){stick.id=null;stick.x=stick.z=0;this.look=null},release(id){if(stick.id===id){stick.id=null;return true}if(this.look?.id===id){this.look=null;return true}return false},claimStick(id){stick.id=id;return true},claimLook(id,x,y){this.look={id,x,y};return true},updateStick(){},updateLook(){}};
 const window={addEventListener:(t,f)=>{(windowListeners[t]??=[]).push(f)},RiftPortalUI:{tick(){},draw(){}},RiftFactory:{active:()=>false}};
 const document={addEventListener(){},hidden:false},FormCamera={look(){lookCount++;return {yaw:99,pitch:99}},movement:()=>[1,1]},R={project:(x,y,z)=>[.45+x*.2+z*.1,.5-y*.15],finish(){}},W={near:()=>false};
 const say=t=>notice=t,save=()=>{saved.push(JSON.stringify({schema:'rift-state-001',world:s,composition,portals:{test:1},body:{kind:'classic'},environment:{caverns:[[6,'recipe']]}}));return Promise.resolve(true)},requestAnimationFrame=()=>{},render=()=>renderCount++,moveWorld=()=>{moveCount++;return s};
 ${pointer}
 ${selection}
 ${layout}
 ${ui}
 ${tap}
 ${frameSource}
 const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});
 selectedInstance='a';paintHandles(ctx);
 function dispatch(t,id,x,y){const e={type:t,pointerId:id,clientX:x,clientY:y,buttons:t==='pointerup'?0:1};if(t==='pointerup'||t==='pointercancel'){for(const f of windowListeners[t]||[])f(e);if(t==='pointerup')canvas.onpointerup(e)}else listeners[t]?.(e)}
 return {dispatch,frame,rects:transformRects,grips:()=>paintedHandles,object:selectedObject,mode:()=>transformMode,paint:()=>paintHandles(ctx),state:()=>({drag:handleDrag?.pointerId,look:input.look,stick:stick.id,destination,keys:keys.size,bodyVelocity:[...bodyVelocity],lookCount,moveCount,captures:[...captures],saved:[...saved],selectedInstance}),blur:()=>windowListeners.blur.forEach(f=>f())};
`)(spatial,handles);
const {dispatch,frame,state}=harness;
const x=harness.grips().find(h=>h.axis==='x').end;
dispatch('pointerdown',1,...x);
assert.equal(state().drag,1);assert.equal(state().look,null);assert.equal(state().stick,null);assert.equal(state().destination,null);assert.equal(state().keys,0);assert.deepEqual(state().bodyVelocity,[0,0]);
assert.ok(state().captures.includes(1));
dispatch('pointerdown',2,57,678);dispatch('pointermove',2,100,700);frame(100);
assert.equal(state().drag,1);assert.equal(state().moveCount,0);assert.equal(state().lookCount,0);
dispatch('pointermove',1,x[0]+39,x[1]);const near=harness.object().x;assert.ok(near>0);
dispatch('pointermove',1,x[0]+78,x[1]);assert.ok(Math.abs(harness.object().x-2*near)<1e-9); // from start, not cumulative
dispatch('pointerup',2,57,678);assert.equal(state().drag,1);
dispatch('pointerup',1,x[0]+78,x[1]);assert.equal(state().drag,undefined);assert.equal(state().saved.length,1);assert.equal(state().selectedInstance,'a');
assert.equal(JSON.parse(state().saved[0]).composition.instances[0].x,harness.object().x);
dispatch('pointerup',8,57,678);dispatch('pointerup',9,20,20);assert.equal(state().selectedInstance,'a');
// Direct mode menu: no cycling, and no camera claim from touches on the lower panel.
const mode=harness.rects()[2];dispatch('pointerdown',3,mode.x+mode.w*.5,mode.y+10);assert.equal(state().look,null);dispatch('pointerup',3,mode.x+mode.w*.5,mode.y+10);assert.equal(harness.mode(),'rotate');
harness.paint();const ring=harness.grips().find(h=>h.axis==='z');const p=ring.grip;assert.ok(p);
dispatch('pointerdown',4,...p);assert.equal(state().drag,4);const t=ring.gripSegment.tangent;dispatch('pointermove',4,p[0]+t[0]*15,p[1]+t[1]*15);assert.ok(harness.object().q);
dispatch('pointercancel',4,...p);assert.equal(state().drag,undefined);assert.equal(state().saved.length,2);
// Selection and persistence on actual bottom panel duplication.
const dup=harness.rects()[6],prior=harness.object();dispatch('pointerdown',5,dup.x+10,dup.y+10);dispatch('pointerup',5,dup.x+10,dup.y+10);assert.notEqual(harness.object().id,prior.id);assert.deepEqual({...harness.object(),id:prior.id},prior);
const checkpoint=JSON.parse(state().saved.at(-1));assert.equal(checkpoint.schema,'rift-state-001');assert.deepEqual(checkpoint.portals,{test:1});assert.deepEqual(checkpoint.environment.caverns,[[6,'recipe']]);assert.equal(checkpoint.composition.instances.length,2);
console.log('Rift actual handlers: pointer capture, second touch, old look/stick releases, frozen locomotion, non-accumulating drag, release/cancel save, direct mode and duplicate UI passed (mocked canvas/store).');
