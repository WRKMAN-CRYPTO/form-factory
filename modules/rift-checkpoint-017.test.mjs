import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as spatial from './spatial-composition.js';
const app=readFileSync(new URL('../work-room/w-gray-001/app.js',import.meta.url),'utf8');
const saveSource=app.slice(app.indexOf('function save(){'),app.indexOf('\n\nfunction model('));
const saved016={schema:'rift-state-001',world:{version:'form-w-001',w:6,x:1,z:2},body:{kind:'artifact',id:'runner'},composition:{schema:'spatial-001',instances:[{id:'old',artifactId:'venom',w:6,x:1,y:2,z:3,angle:25,scale:1.2,q:[0,0,0,1],size:[1,2,3]},{id:'legacy',artifactId:'wall',w:5,x:0,y:0,z:0,angle:90,scale:2}]},portals:{links:[{id:'window',type:'view-only',to:5}],cargo:[{id:'cube'}]},environment:{landscapes:[[5,'world']],perceptions:[[6,'look']],caverns:[[6,'cave']]}};
const run=new Function('spatial','record',`
 const s=record.world,activeBody=record.body,window={RiftPortalUI:{snapshot:()=>record.portals}},landscapeWorlds=new Map(record.environment.landscapes),perceptionRefs=new Map(record.environment.perceptions),cavernRefs=new Map(record.environment.caverns);
 let composition=spatial.normalize(record.composition),activeReady=true,activePending=0,activeQueue=Promise.resolve(),activeStatus='',worldWrite='',bodyWrite='',dirty=false;
 let checkpoint;const ACTIVE_KEY='rift-w-gray-001',activeStore={write:async(key,value)=>{if(key!==ACTIVE_KEY)throw Error('wrong key');checkpoint=JSON.stringify(value)}},$=()=>({}),brief=s=>s;
 ${saveSource}
 return {save,checkpoint:()=>JSON.parse(checkpoint),duplicate:()=>composition=spatial.duplicate(composition,'old','copy'),move:()=>composition=spatial.transform(composition,'copy','translate','z',.5)};
`)(spatial,saved016);
assert.equal(await run.save(),true);assert.deepEqual(run.checkpoint(),saved016);
run.duplicate();run.move();assert.equal(await run.save(),true);
const actual=run.checkpoint();assert.equal(actual.composition.instances.length,3);assert.deepEqual(actual.composition.instances.slice(0,2),saved016.composition.instances);assert.equal(actual.composition.instances[2].z,3.5);
assert.deepEqual({...actual,composition:saved016.composition},saved016);
assert.deepEqual(spatial.normalize(JSON.parse(JSON.stringify(actual.composition))),actual.composition);
console.log('Actual save() serialization: unchanged 016 checkpoint, preserved portal/body/environment records, legacy and transformed instances, independent duplicate persisted (mocked storage sink).');
