import assert from 'node:assert/strict';
import * as H from './transform-handles.js';
import * as S from './spatial-composition.js';
import './camera.js';
const close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
const src={id:'a',artifactId:'venom',w:6,x:0,y:0,z:0,angle:0,scale:1};
const ortho=([x,y,z])=>[200+100*x+50*z,300-100*y+20*z];
const s=S.add(S.create(),src);
const tx=H.layout(src,'translate',ortho,400,600).find(h=>h.axis==='x');
assert.equal(H.hit([tx],tx.end).axis,'x');
assert.equal(H.hit([tx],[tx.end[0],tx.end[1]+21]).axis,'x');
assert.equal(H.hit([tx],[tx.end[0],tx.end[1]+23]),null);
const d=H.begin(1,tx,tx.end,src,false);
close(H.delta(d,[tx.end[0]+100,tx.end[1]]),1);
close(H.delta({...d,fine:true},[tx.end[0]+100,tx.end[1]]),.2);
const perspective=([x,y,z])=>[200+(x+1)*200/(4+z),300-y*200/(4+z)];
const tz=H.layout(src,'translate',perspective,400,600).find(h=>h.axis==='z');
const target=perspective([0,0,1]),start=perspective([0,0,0]);
close(H.delta(H.begin(1,tz,tz.end,src,false),tz.end.map((v,i)=>v+target[i]-start[i])),1,1e-5);
const newPosition=S.transform(s,'a','translate','z',1).instances[0];assert.equal(newPosition.z,1);
const sx=H.layout({...src,angle:90},'scale',ortho,400,600).find(h=>h.axis==='x');
assert.ok(sx.tangent[0]<0); // local X rotated to -world Z
const scaleDrag=H.begin(1,sx,sx.end,src,false);
close(H.delta(scaleDrag,sx.end.map((v,i)=>v+sx.tangent[i]*78*Math.log(2))),2);
const uni=H.layout(src,'scale',ortho,400,600).find(h=>h.axis==='all');
const factor=H.delta(H.begin(1,uni,uni.end,src,false),uni.end.map((v,i)=>v+uni.tangent[i]*78*Math.log(3)));
assert.deepEqual(S.sizeOf(S.transform(s,'a','scale','all',factor).instances[0]).map(Math.round),[3,3,3]);
const extreme=H.delta(H.begin(1,uni,uni.end,src,false),uni.end.map((v,i)=>v+uni.tangent[i]*1e6));
assert.doesNotThrow(()=>S.transform(s,'a','scale','all',extreme));
const rings=H.layout(src,'rotate',ortho,400,600);
for(const ring of rings){const h={...ring,...ring.gripSegment},p=ring.grip;
 const rd=H.begin(2,h,p,src,false),end=p.map((v,i)=>v+h.tangent[i]*90/h.perPixel);
 close(H.delta(rd,end),90);assert.ok(S.transform(s,'a','rotate',ring.axis,90).instances[0].q);
}
// Exercise all Rift camera presets using the same projection equations as portal-render.js.
const dot=(a,b)=>a.reduce((r,v,i)=>r+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
for(const [name,preset] of Object.entries(FormCamera.riftPresets)){
 const w=390,h=740,cam=FormCamera.riftCamera(name,preset.yaw,preset.pitch,0,3,w,h);
 const t=[Math.sin(cam.yaw)*Math.cos(cam.pitch),Math.sin(cam.pitch),Math.cos(cam.yaw)*Math.cos(cam.pitch)],r=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)],u=cross(t,r);
 const project=p=>{const d=p.map((v,i)=>v-cam.center[i]),depth=-dot(d,t);if(cam.projection==='perspective'&&depth<=.05)return null;const k=cam.projection==='perspective'?1/Math.tan(cam.fov*Math.PI/360)/depth:1/cam.scale;return [w/2+dot(d,r)*k*h/2,h/2-dot(d,u)*k*h/2]};
 const obj={...src,x:0,y:.65,z:0};
 for(const mode of ['translate','rotate','scale']){
  const hs=H.layout(obj,mode,project,w,h);
  assert.equal(hs.length,mode==='scale'?4:3,`${name} ${mode}`);
  for(const a of hs){const grip=a.grip||a.end;assert.ok(grip?.every(Number.isFinite),`${name} ${mode} ${a.axis}`);const hit=H.hit(hs,grip);assert.equal(hit.axis,a.axis,`${name} ${mode} ${a.axis}`);}
 }
}
const hidden=H.layout(src,'translate',()=>null,400,600);assert.deepEqual(hidden,[]);
let transformed=S.transform(s,'a','rotate','y',37);transformed=S.transform(transformed,'a','scale','all',2);
const duplicated=S.duplicate(transformed,'a','b');
assert.deepEqual({...duplicated.instances[1],id:'a'},duplicated.instances[0]);assert.notEqual(duplicated.instances[0].q,duplicated.instances[1].q);assert.notEqual(duplicated.instances[0].size,duplicated.instances[1].size);
assert.throws(()=>S.duplicate(duplicated,'a','b'));assert.throws(()=>S.duplicate(duplicated,'missing','c'));
const edited=S.transform(duplicated,'b','translate','y',3);assert.deepEqual(edited.instances[0],transformed.instances[0]);
assert.deepEqual(S.normalize(JSON.parse(JSON.stringify(edited))),edited);
console.log('Handles: 6 camera presets, 3 modes, grip hit targets, orthographic and perspective translation, fine drag, ring direction, local/uniform scale, limits, clone independence and serialization passed.');
