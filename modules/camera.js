(function(root){
'use strict';
const presets={
 Isometric:{projection:'orthographic',yaw:.75,pitch:.62,distance:9,scale:4.8,eye:1.5,fov:65},
 'First person':{projection:'perspective',yaw:0,pitch:0,distance:0,scale:4.8,eye:1.55,fov:75},
 'Third person':{projection:'perspective',yaw:0,pitch:.25,distance:4,scale:4.8,eye:1.3,fov:65},
 Side:{projection:'orthographic',yaw:Math.PI/2,pitch:0,distance:9,scale:4.8,eye:1.2,fov:65},
 'Top down':{projection:'orthographic',yaw:0,pitch:Math.PI/2,distance:9,scale:4.8,eye:0,fov:65},
 Free:{projection:'perspective',yaw:.75,pitch:.45,distance:9,scale:4.8,eye:1,fov:65}
};
function resolve(c,target){const t=[Math.sin(c.yaw)*Math.cos(c.pitch),Math.sin(c.pitch),Math.cos(c.yaw)*Math.cos(c.pitch)],center=[target[0],target[1]+c.eye,target[2]];return {...c,center:c.projection==='perspective'?center.map((v,i)=>v+t[i]*c.distance):center,near:.05,far:100}}

const riftPresets=Object.fromEntries(Object.entries(presets).map(([name,p])=>[name,{...p,yaw:name==='Isometric'?.60:name==='Side'?Math.PI/2:0,pitch:name==='Isometric'?.67:p.pitch,eye:name==='First person'?1.55:1.3}]));
function riftCamera(name,yaw,pitch,x,z,w,h){const p=riftPresets[name],c=resolve({...p,yaw,pitch,scale:Math.max(3.8,5.15/(w/h))},[x,0,z]);return {center:p.projection==='perspective'?c.center:[0,.65,-.1],yaw,pitch,scale:c.scale,projection:p.projection,fov:p.fov}}
function look(name,yaw,pitch,dx,dy){return {yaw:yaw-dx*.009,pitch:name==='Top down'||name==='Side'?pitch:Math.max(-1.4,Math.min(1.55,pitch+dy*.009))}}
function movement(x,z,yaw){return [x*Math.cos(yaw)+z*Math.sin(yaw),-x*Math.sin(yaw)+z*Math.cos(yaw)]}
root.FormCamera=Object.freeze({VERSION:'camera-001',presets,resolve,riftPresets,riftCamera,look,movement});
})(globalThis);
