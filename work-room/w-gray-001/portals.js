// Persistent links between discrete W worlds. Only newly spawned cargo is physical.
(function(root){'use strict';
const F=root.FormPortalPhysics;
const TYPES=['one-way','two-way','view-only'],MAX=6,MAXBODY=12;
const empty=()=>({version:1,next:1,nextBody:1,links:[],bodies:[],crossings:0});
const dims=t=>t==='two-way'?{y:1.04,width:1.26,height:1.98}:t==='view-only'?{y:1.34,width:1.26,height:1.12}:{y:.88,width:1.26,height:1.13};
const round=x=>Math.round(x*20)/20;
function endpoint(w,x,z){return {w,x:round(x),z:round(z)}}
function endpoints(data){return data.links.flatMap(l=>{const d=dims(l.type),a={...l.a,...d,id:l.id+'a',link:l.id,type:l.type,from:l.a.w,to:l.b.w,exit:l.type==='view-only'?null:{...l.b,...d}};
 const b={...l.b,...d,id:l.id+'b',link:l.id,type:l.type==='one-way'?'exit-only':l.type,from:l.b.w,to:l.a.w,exit:l.type==='two-way'?{...l.a,...d}:null};return [a,b]})}
function validPlace(data,p,anchor){if(!Number.isInteger(p.w)||![p.x,p.z].every(Number.isFinite)||Math.abs(p.x)>2.95||p.z< -2.3||p.z>1.4)throw Error('Choose open floor within the room.');if(Math.abs(p.x)<anchor.width/2+.85&&Math.abs(p.z)<anchor.depth/2+1.15)throw Error('Leave clearance around the shared table.');if(endpoints(data).some(e=>e.w===p.w&&Math.abs(e.x-p.x)<1.55&&Math.abs(e.z-p.z)<1.1))throw Error('Leave clearance between portal frames.');}
function add(data,type,a,b,anchor){if(!TYPES.includes(type)||a.w===b.w||data.links.length>=MAX)throw Error('Choose a different W world (six links maximum).');validPlace(data,a,anchor);validPlace(data,b,anchor);const l={id:data.next++,type,a,b};data.links.push(l);return l}
function normalize(raw,worlds,anchor){const d=empty();if(raw?.version!==1||!Array.isArray(raw.links)||!Array.isArray(raw.bodies)||raw.links.length>MAX||raw.bodies.length>MAXBODY)throw Error('Invalid portal save');const has=w=>worlds.includes(w);
 for(const l of raw.links){if(!Number.isSafeInteger(l.id)||l.id<1||d.links.some(x=>x.id===l.id)||!has(l.a?.w)||!has(l.b?.w))throw Error('Invalid link');const v=add(d,l.type,l.a,l.b,anchor);v.id=l.id}
 const vec=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=max);
 for(const b of raw.bodies){if(!Number.isSafeInteger(b.id)||b.id<1||d.bodies.some(x=>x.id===b.id)||!has(b.w)||!vec(b.p,3,30)||!vec(b.v,3,60)||!vec(b.q,4,2)||Math.abs(F.len(b.q)-1)>.01||!vec(b.omega,3,100))throw Error('Invalid cargo');d.bodies.push({...F.body(b.id,b.w,b.p,[.25,.25,.25]),v:b.v,q:b.q,omega:b.omega,sleep:!!b.sleep})}
 d.next=Math.max(1,...d.links.map(l=>l.id+1),Number.isSafeInteger(raw.next)?raw.next:1);d.nextBody=Math.max(1,...d.bodies.map(b=>b.id+1),Number.isSafeInteger(raw.nextBody)?raw.nextBody:1);d.crossings=Math.max(0,Math.floor(raw.crossings||0));return d}
function spawn(data,w,x,z){if(data.bodies.length>=MAXBODY)throw Error('Twelve cargo cubes maximum.');const b=F.body(data.nextBody++,w,[x,.25,z],[.25,.25,.25]);data.bodies.push(b);return b}
function throwAt(b,entry,position,power=4.5){const dx=entry.x-position[0],dz=entry.z-position[2],len=Math.hypot(dx,dz);if(position[2]<=entry.z+.35||len<.5)throw Error('Stand in front of the portal.');const t=len/power;b.p=[...position];b.q=[0,0,0,1];F.launch(b,[dx/t,(entry.y-position[1])/t+.5*F.DEFAULT.gravity*t,dz/t],[2.2,.6,-1.2])}
root.RiftLinks={empty,dims,endpoint,endpoints,validPlace,add,normalize,spawn,throwAt,MAX,MAXBODY}
})(globalThis);
