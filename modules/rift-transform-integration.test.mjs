// Run the actual Rift transform handlers and world draw dispatch with a mocked renderer/store.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as spatial from './spatial-composition.js';
const app=readFileSync(new URL('../work-room/w-gray-001/app.js',import.meta.url),'utf8');
const section=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)));
const ui=section("let selectedInstance=null,transformMode=", " let buildPage=");
const draw=section('function drawPlaced(', 'function applyWorldPerception(');
const harness=new Function('spatial',`
 let s={w:3},dirty=false,equipped='Transform',activeStatus='verified',composition=spatial.create(),picked=0,draws=[],saved=[],notice='';
 const imports=[{id:'mother',name:'Mother G6'},{id:'sword',name:'Venom Fang'}],cavernMeshes=new Map(),landscapeMeshes=new Map();
 const R={resize:()=>[400,600],clear(){},view(){},draw(mesh,o={},mode,id=0){draws.push({mesh,o,id})},read:()=>picked,finish(){},shadow(){}};
 const W={layer:()=>({look:'day'}),anchor:()=>({})},parts={avatar:'avatar'},camMode='First person',rooms={yard:'yard'},decor=[],window={riftLandscapeCamera:(w,c)=>c,RiftPortalUI:{draw(){}}};
 const model=()=> 'anchor',importModel=r=>r.id,camera=()=>({projection:'perspective'}),say=v=>notice=v,save=()=>{saved.push(JSON.stringify(composition));return Promise.resolve(true)};
 ${ui}
 ${draw}
 return {add:o=>composition=spatial.add(composition,o),pick:id=>{picked=id;pickPlaced(.5,.5)},selectAdjacent,selectedObject,transformRows,drawWorld,draws,saved,
 cavern:()=>cavernMeshes.set(3,{mesh:'cave',instances:[{}]}),landscape:()=>{cavernMeshes.clear();landscapeMeshes.set(3,{instances:[{mesh:'land',o:{}}]})},phase:w=>s.w=w,restore:()=>composition=spatial.normalize(JSON.parse(saved.at(-1)))};
`)(spatial);
harness.add({id:'a',artifactId:'mother',w:3});harness.add({id:'b',artifactId:'sword',w:3});harness.add({id:'c',artifactId:'mother',w:4});
harness.pick(0x400001);assert.equal(harness.selectedObject().id,'b');
assert.ok(harness.draws.some(d=>d.mesh==='sword'&&d.id===0x400001));
harness.transformRows()[5].run(.9);assert.equal(harness.selectedObject().x,.25);
harness.transformRows()[4].run();harness.transformRows()[5].run(.1);assert.equal(harness.selectedObject().x,.225);
harness.transformRows()[2].run(.5);harness.transformRows()[3].run();harness.transformRows()[5].run(.9);assert.ok(harness.selectedObject().q);
harness.transformRows()[2].run(.9);harness.transformRows()[3].run();harness.transformRows()[3].run();harness.transformRows()[5].run(.9);assert.deepEqual(harness.selectedObject().size,[1.05,1.05,1.05]);
const before=harness.selectedObject();harness.restore();assert.deepEqual(harness.selectedObject(),before);
harness.cavern();harness.draws.length=0;harness.pick(0x400000);assert.equal(harness.selectedObject().id,'a');assert.ok(harness.draws.some(d=>d.mesh==='cave'));assert.ok(harness.draws.some(d=>d.mesh==='mother'&&d.id===0x400000));
harness.landscape();harness.draws.length=0;harness.pick(0x400001);assert.equal(harness.selectedObject().id,'b');assert.ok(harness.draws.some(d=>d.mesh==='land'));assert.ok(harness.draws.some(d=>d.mesh==='sword'&&d.id===0x400001));
harness.phase(4);assert.equal(harness.selectedObject(),undefined);harness.selectAdjacent(.9);assert.equal(harness.selectedObject().id,'c');
harness.pick(100);assert.equal(harness.selectedObject(),undefined); // portal IDs never select a placed object
harness.selectAdjacent(.9);const original=harness.selectedObject();harness.transformRows()[6].run();
const clone=harness.selectedObject();assert.notEqual(clone.id,original.id);assert.deepEqual({...clone,id:original.id},original);
harness.transformRows()[2].run(.1);harness.transformRows()[5].run(.9);assert.notDeepEqual(harness.selectedObject(),clone);
harness.restore();assert.equal(harness.selectedObject().id,clone.id);harness.selectAdjacent(.1);assert.deepEqual(harness.selectedObject(),original);
console.log('Rift integration: selection IDs, menu changes, persistence round-trip, cavern/landscape drawing and W isolation passed (mocked renderer/store).');
