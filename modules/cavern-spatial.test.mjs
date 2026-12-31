import assert from 'node:assert/strict';
import {layout,allowed,center} from '../work-room/one-rock-cave-001/layout.js';
import {orientation,transforms,move,safePosition} from './cavern-spatial.js';
import * as spatial from './spatial-composition.js';
const recipe={source:{id:'mother'}},instances=layout(77),rows=transforms({recipe,instances},3).map(spatial.instance);
assert.equal(rows.length,152);assert.equal(new Set(rows.map(x=>x.artifactId)).size,1);
assert.deepEqual(spatial.normalize(JSON.parse(JSON.stringify({schema:spatial.VERSION,instances:rows}))).instances,rows);
const rot=(q,v)=>{const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const u=cross(q,v);const t=cross(q,u.map((x,i)=>x+q[3]*v[i]));return v.map((x,i)=>x+2*t[i])};
for(const p of instances){let [x,y,z]=[.2,.7,-.3];const rx=p.tilt,rz=p.roll,ry=p.angle;[y,z]=[Math.cos(rx)*y-Math.sin(rx)*z,Math.sin(rx)*y+Math.cos(rx)*z];[x,y]=[Math.cos(rz)*x-Math.sin(rz)*y,Math.sin(rz)*x+Math.cos(rz)*y];[x,z]=[Math.cos(ry)*x-Math.sin(ry)*z,Math.sin(ry)*x+Math.cos(ry)*z];assert.ok(rot(orientation(p),[.2,.7,-.3]).every((v,i)=>Math.abs(v-[x,y,z][i])<1e-10))}
for(const q of [[0,0,0,0],[1,2,3,4],[NaN,0,0,1],[0,0,1]])assert.throws(()=>spatial.instance({...rows[0],q}));
let s={x:center(3),z:3,heading:0};for(let z=2.9;z>=-42;z-=.1)s=move(s,center(z),z);
assert.ok(s.z<-40);assert.ok(allowed(s.x,s.z));assert.deepEqual(safePosition(s.x,s.z),{x:s.x,z:s.z});assert.ok(allowed(...Object.values(safePosition(999,999))));
assert.ok(allowed(...Object.values(move(s,99,s.z)).slice(0,2)));
console.log('Cavern: 152 orientations match original shader; round-trip and full corridor traversal pass.');
