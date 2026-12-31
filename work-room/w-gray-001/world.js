// W-space is a discrete coordinate, not an animation or separate copies of a scene.
(function(root){
'use strict';
const S=typeof module!=='undefined'&&module.exports?require('../studio-001/scene.js'):root.StudioScene;
const studio=typeof module!=='undefined'&&module.exports?require('../form.js').studio:null;
const base=[
 {w:0,name:'Studio',look:'hearth',role:'inhabit',description:'The tavern'},
 {w:1,name:'Work Room',look:'day',role:'breed',description:'The bench'},
 {w:2,name:'Factory',look:'moon',role:'verify',description:'The inspection floor'}
];
const copy=S.copy,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const anchor=s=>s.scene.objects.find(a=>a.id===1);
const worlds=s=>[...base,...s.extra];
const layer=s=>worlds(s).find(a=>a.w===s.w);
function create(){let scene=S.create();scene={...scene,objects:[{...scene.objects[0],x:0,z:0}],nextId:2};return {version:'form-w-001',w:0,x:0,z:1.86,heading:0,scene,extra:[],receipt:null,phaseCount:0}}
function normalize(raw,position){
 if(raw?.version!=='form-w-001'||!Array.isArray(raw.extra)||raw.extra.length>9||!Number.isFinite(raw.x)||!Number.isFinite(raw.z))throw Error('Invalid W save');
 const scene=S.normalize(raw.scene);if(scene.objects.length!==1||scene.objects[0].id!==1||scene.objects[0].kind!=='table'||scene.objects[0].x!==0||scene.objects[0].z!==0)throw Error('Invalid shared anchor');
 const extra=raw.extra.map((a,i)=>({w:i+3,name:'World '+String(i+3).padStart(2,'0'),role:'inhabit',look:i%2?'day':'moon',description:'Open courtyard'}));
 const loc=position?position(raw.x,raw.z):{x:clamp(raw.x,-3.48,3.48),z:clamp(raw.z,-2.72,2.72)};
 const s={...create(),scene,extra,...loc,heading:Number.isFinite(raw.heading)?raw.heading:0,w:raw.w,phaseCount:Math.max(0,Math.floor(raw.phaseCount||0)),receipt:raw.receipt&&typeof raw.receipt.hash==='string'?raw.receipt:null};if(!layer(s))throw Error('Unknown W coordinate');return s
}
function phase(s,w){if(!worlds(s).some(a=>a.w===w))throw Error('Unknown W coordinate');return w===s.w?s:{...s,w,phaseCount:s.phaseCount+1}}
function newWorld(s){if(s.extra.length>=9)throw Error('Nine additional worlds maximum');const w=s.extra.length+3;return phase({...s,extra:[...s.extra,{w,name:'World '+String(w).padStart(2,'0'),role:'inhabit',look:(w-3)%2?'day':'moon',description:'Open courtyard'}]},w)}
function blocked(s,x,z){const g=anchor(s).genome;return Math.abs(x)<g.width/2+.23&&Math.abs(z)<g.depth/2+.23}
function move(s,x,z){x=clamp(x,-3.48,3.48);z=clamp(z,-2.72,2.72);const ox=s.x,oz=s.z; if(blocked(s,x,oz))x=ox;if(blocked(s,x,z))z=oz;return {...s,x,z,heading:Math.hypot(x-ox,z-oz)>.0001?Math.atan2(x-ox,z-oz)*180/Math.PI:s.heading}}
function near(s){return Math.hypot(s.x,s.z)<=2.2}
function requireRole(s,role){if(layer(s).role!==role)throw Error('Action unavailable at W='+s.w);if(!near(s))throw Error('Walk closer to the shared table')}
function brood(s,parent=anchor(s),gen=parent.generation+1,spread=.5){requireRole(s,'breed');return S.brood(parent,gen,spread)}
function adopt(s,a){requireRole(s,'breed');if(a.generation<anchor(s).generation)throw Error('Cannot adopt an older generation');return {...s,scene:S.adopt(s.scene,1,a)}}
function digest(value){let a=2166136261,b=0x9e3779b9;const v=JSON.stringify(value);for(let i=0;i<v.length;i++){const c=v.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,2246822519)}return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}
function identity(s){const {kind,seed,genome,generation}=anchor(s);return digest([kind,seed,genome,generation])}
function verify(s,engine=studio){requireRole(s,'verify');const a=anchor(s),m=S.make(engine,a),st=engine(m.palette);st.dispatch({op:'edit',commands:m.recipe});const replay=st.dispatch({op:'export'}),i=st.dispatch({op:'inspect'});if(m.obj!==replay.obj||i.edge_errors||i.orientation_errors||i.degenerate_triangles)throw Error('Recipe did not reproduce exact geometry');return {...s,receipt:{id:1,generation:a.generation,hash:identity(s),geometry:digest(m.obj),triangles:i.triangles,palette:m.palette,recipe:m.recipe,genome:a.genome,seed:a.seed}}}
const receiptCurrent=s=>s.receipt?.hash===identity(s);
const api={create,normalize,anchor,worlds,layer,phase,newWorld,move,near,brood,adopt,verify,identity,receiptCurrent};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.WWorld=api;
})(globalThis);

