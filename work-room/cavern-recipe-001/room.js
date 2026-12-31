import {createCatalog} from '../../modules/catalog.js?v=014d';
import {generate,center,allowed} from '../../modules/geological-recipes.js';
import {createPerception} from './perception.js';
const cv=document.querySelector('canvas'),ctx=cv.getContext('2d'),registry=createCatalog(),P=globalThis.Perception002;
const db=await new Promise((ok,no)=>{const q=indexedDB.open('form-artifact-library',1);q.onupgradeneeded=()=>q.result.createObjectStore('artifacts',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);q.onblocked=()=>no(Error('Library blocked'))});
const all=await new Promise((ok,no)=>{const t=db.transaction('artifacts','readonly'),q=t.objectStore('artifacts').getAll();t.oncomplete=()=>ok(q.result);t.onabort=()=>no(t.error)});db.close();
const rocks=all.filter(a=>a.module==='geology');if(!rocks.length)throw Error('Save a rock in Mother nursery first');
let i=Math.max(0,rocks.findIndex(a=>a.name==='Mother G6')),R,x,z,a,drag=null,w,h,look=0;
const profiles=[P.normalize({...P.founder(0),woodcut:0,ink:0,ambient:.6,fog:0,exposure:1}),P.normalize({...P.founder(0),woodcut:0,ink:0,ambient:.8,fog:0,warmth:.7})];
function build(){const r=rocks[i];R=createPerception(registry,generate(registry,{recipe:'cavern-001',seed:77,source:r},r));reset()}
function reset(){z=3;x=center(z);a=0;draw()}
function draw(){w=cv.clientWidth;h=cv.clientHeight;const d=Math.min(devicePixelRatio||1,1.5);cv.width=w*d;cv.height=h*d;ctx.scale(d,d);ctx.fillStyle='#151b19';ctx.fillRect(0,0,w,h);R.walk(x,z,a);R.paint(ctx,{version:'perception-002',profile:profiles[look]},0,0,w,h-46,0);ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.fillText(rocks[i].name+' · '+R.stats().instances+' rocks · '+R.stats().triangles+' tris',8,16);ctx.fillText('Drag up to walk · sideways to turn',8,34);for(const [j,n] of ['Reset','Light','Next rock'].entries()){ctx.fillStyle='#303c38';ctx.fillRect(j*w/3+1,h-44,w/3-2,42);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(n,(j+.5)*w/3,h-19)}ctx.textAlign='left'}
cv.onpointerdown=e=>{if(e.clientY>h-46){const j=Math.floor(e.clientX/w*3);if(j===0)reset();else if(j===1){look=1-look;draw()}else if(rocks.length>1){R.dispose();i=(i+1)%rocks.length;build()}return}drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];a+=dx*.008;const nx=x-Math.sin(a)*dy*.045,nz=z+Math.cos(a)*dy*.045;if(allowed(nx,nz)){x=nx;z=nz}draw()};cv.onpointerup=cv.onpointercancel=()=>drag=null;window.addEventListener('resize',draw);build();