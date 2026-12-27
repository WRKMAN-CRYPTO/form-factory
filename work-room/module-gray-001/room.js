import {structure} from '../../modules/structure.js?v=010';
import {assembleScene} from '../../modules/scene.js?v=009';
import {createLibrary} from '../../modules/artifact-library.js';
import {createCatalog,describeCatalog} from '../../modules/catalog.js';
import {createPreview} from './preview.js';
import {createSurface} from './surface.js?v=012';
import {createPerception} from './perception.js';
let perception=null,perceptionOK=false;
let surface=null,clay=false,surfaceOK=false;
let preview=null;try{preview=createPreview()}catch(e){console.warn('Native preview unavailable',e)}
const cv=document.querySelector('canvas'),ctx=cv.getContext('2d');
let regionMaterials=Object.create(null),targetRegion='';
let pinnedMesh=null,pinnedMaterial=null,composition=null,composing=false;
try{const saved=JSON.parse(localStorage.getItem('form-composition-001')||'null');if(saved){pinnedMesh=saved.geometry;pinnedMaterial=saved.material;regionMaterials=Object.assign(Object.create(null),saved.regions||{})}}catch(e){}
let building=false,buildKind='wall',buildW=4,buildH=3,buildT=.25,buildArtifact=null;
let stagePerception=null,stageLightPick=false;
let stage=false,stagePick=false,stageItems=[],stageIndex=0,stageRender=null,stageProfiles=null;
let shelf=false,shelfPage=0,library,temporary=true,storageReady=false,db=null,saving=false;
const memory=new Map();library=createLibrary({getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)});
function transaction(mode,action){return new Promise((resolve,reject)=>{const tx=db.transaction('artifacts',mode),req=action(tx.objectStore('artifacts'));tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(tx.error||req.error||Error('Storage transaction failed'))})}
async function initStorage(){try{
 db=await new Promise((resolve,reject)=>{const q=indexedDB.open('form-artifact-library',1);q.onupgradeneeded=()=>q.result.createObjectStore('artifacts',{keyPath:'id'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Database blocked'))});
 const records=await transaction('readonly',s=>s.getAll());for(const record of records)library.put(record);
 temporary=false;
 }catch(e){notice='Session only: '+e.message}finally{storageReady=true;draw()}}
let mapMode=false,worldStats=null;
let r,entries=[],entry,genes=[],artifacts=[],selected=0,generation=0,seed=77,density=1,angle=.4,menu=true,notice='Select a module',hits=[],W=0,H=0,drag=null;
const call=(c,...args)=>r.invoke(entry.id,entry.version,c,args);
const has=c=>entry.capabilities.includes(c);
function safe(fn){try{fn()}catch(e){notice=e.message}draw()}
function select(e){building=false;stage=false;stagePick=false;shelf=false;composing=false;entry=e;selected=0;generation=0;seed=77;density=1;genes=has('founders')?call('founders'):[];generate();menu=false}
function generate(){artifacts=genes.length?genes.map(g=>call('generate',g)):has('environment')?[call('generate',seed,density)]:[];notice=entry.version+' · '+artifacts.length+' specimen(s)'}
function breed(){const next=generation+1;const g=call('breed',genes[selected],entry.id==='sword'?731+next:next,.25);const a=g.map(x=>call('generate',x));genes=g;artifacts=a;generation=next;selected=0;notice='Generation '+generation}
function label(t,x,y,size=13,color='#dce4e6'){ctx.fillStyle=color;ctx.font=size+'px system-ui';ctx.fillText(String(t),x,y)}
function button(t,x,y,w,h,fn,on=false){ctx.fillStyle=on?'#48685d':'#28353d';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#52666d';ctx.strokeRect(x+.5,y+.5,w-1,h-1);ctx.save();ctx.beginPath();ctx.rect(x+2,y,w-4,h);ctx.clip();label(t,x+5,y+h/2+5,Math.min(12,(w-10)/(Math.max(1,t.length)*.58)));ctx.restore();hits.push({x,y,w,h,fn})}
function mesh(a,x,y,w,h){if(preview){try{preview.paint(ctx,a,x,y,w,h,angle);return}catch(e){console.warn('Native preview failed',e);preview.retain([]);preview=null;notice='Software fallback: '+e.message}}const v=[],f=[],colors={};let mat='',m='';for(const l of (a.mtl||'').split('\n')){const [k,...p]=l.trim().split(/\s+/);if(k==='newmtl')m=p[0];if(k==='Kd')colors[m]=p.map(Number)}for(const l of a.obj.split('\n')){const [k,...p]=l.trim().split(/\s+/);if(k==='v')v.push(p.map(Number));if(k==='usemtl')mat=p[0];if(k==='f')f.push({i:p.map(q=>parseInt(q)-1),c:colors[mat]||[.64,.7,.65]})}if(!v.length)return;const co=Math.cos(angle),si=Math.sin(angle),p=v.map(([x,y,z])=>{const u=x*co+z*si,d=-x*si+z*co;return [u,y*.94-d*.34,y*.34+d*.94]});const min=[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1]))],max=[Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))],scale=Math.min((w-18)/Math.max(.01,max[0]-min[0]),(h-42)/Math.max(.01,max[1]-min[1]));const faces=f.filter(q=>q.i.length===3&&q.i.every(i=>p[i])).map(q=>{const t=q.i.map(i=>p[i]),u=t[1].map((v,i)=>v-t[0][i]),b=t[2].map((v,i)=>v-t[0][i]),n=[u[1]*b[2]-u[2]*b[1],u[2]*b[0]-u[0]*b[2],u[0]*b[1]-u[1]*b[0]],light=.45+.55*Math.abs(n[2])/(Math.hypot(...n)||1);return {t,z:t.reduce((s,v)=>s+v[2],0)/3,c:q.c.map(v=>Math.round(v*255*light))}}).sort((a,b)=>a.z-b.z);for(const q of faces){ctx.beginPath();q.t.forEach((v,i)=>ctx[i?'lineTo':'moveTo'](x+w/2+(v[0]-(min[0]+max[0])/2)*scale,y+h/2-(v[1]-(min[1]+max[1])/2)*scale));ctx.closePath();ctx.fillStyle='rgb('+q.c.join(',')+')';ctx.fill()}}
function world(a,x,y,w,h){worldStats=null;if(preview&&!mapMode){try{worldStats=preview.paintWorld(ctx,a,x,y,w,h,angle,r);return}catch(e){notice='World fallback: '+e.message;mapMode=true}}const s=Math.min(w,h-20),ox=x+(w-s)/2,oy=y+10,n=a.resolution;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const z=a.grid[j*(n+1)+i];ctx.fillStyle=z<0?'#355b76':'rgb('+[55+z*12,85+z*17,55+z*9].map(Math.round).join(',')+')';ctx.fillRect(ox+i*s/n,oy+j*s/n,s/n+.5,s/n+.5)}for(const [arr,c,k] of [[a.grass,'#a5bd71',1],[a.rocks,'#b0b3b3',2],[a.trees,'#244c31',3]]){ctx.fillStyle=c;for(const p of arr){ctx.beginPath();ctx.arc(ox+(p.x/a.size+.5)*s,oy+(p.z/a.size+.5)*s,k,0,Math.PI*2);ctx.fill()}}}
function profile(a,x,y,w,h){if(a.kind==='perception'){try{perception??=createPerception(r);perception.paint(ctx,a,x,y,w,h,angle);perceptionOK=true;return}catch(e){perceptionOK=false;notice='Perception fallback: '+e.message}}if(a.kind==='surface'){try{surface??=createSurface(r);surface.paint(ctx,a.profile,x,y,w,h,angle,clay);surfaceOK=true;return}catch(e){surfaceOK=false;notice='Surface fallback: '+e.message}}const p=a.profile;label(p.name||a.kind,x+8,y+40,12);let i=0;for(const [k,v] of Object.entries(p)){if(typeof v!=='number')continue;if(y+58+i*14>y+h-8)break;label(k+'  '+v.toFixed(2),x+8,y+58+i++*14,11)}}
function chooseComponent(kind){
 const e=entries.find(e=>kind==='mesh'?e.id==='sword':e.capabilities.includes('surface'));
 if(!e)throw Error('Component module unavailable');select(e);
}
async function saveArtifact(module,version,payload){
 if(!storageReady||saving){notice='Storage busy';draw();return;}
 const name=prompt('Name your discovery',module+' '+version);if(!name?.trim())return;
 const record={schema:'artifact-001',id:crypto.randomUUID?.()||Date.now()+'-'+Math.random(),name:name.trim(),module,version,payload};
 saving=true;try{if(!temporary)await transaction('readwrite',s=>s.add(record));library.put(record);notice=temporary?'Saved for this session only':'Saved to IndexedDB: '+record.name;}catch(e){notice='Save failed: '+e.message;}finally{saving=false;draw()}
}
function drawBuild(){
 label('ARCHITECTURE / 001',12,51,14);
 buildArtifact??=structure(buildKind,buildW,buildH,buildT);
 const kinds=['floor','wall','ceiling','window','door'],bw=(W-16)/5;
 kinds.forEach((k,i)=>button(k,8+i*bw,62,bw-4,32,()=>{buildKind=k;buildArtifact=null},k===buildKind));
 mesh(buildArtifact,8,98,W-16,Math.max(40,H-245));
 const edit=(k,d)=>{if(k==='w')buildW=Math.max(1,buildW+d);if(k==='h')buildH=Math.max(1,buildH+d);if(k==='t')buildT=Math.max(.125,buildT+d);buildArtifact=null};
 const controls=[['W −',()=>edit('w',-.5)],['W '+buildW+' +',()=>edit('w',.5)],['H/D −',()=>edit('h',-.5)],['H/D '+buildH+' +',()=>edit('h',.5)],['T −',()=>edit('t',-.125)],['T '+buildT+' +',()=>edit('t',.125)]];
 controls.forEach(([t,fn],i)=>button(t,8+i%3*(W-16)/3,H-139+Math.floor(i/3)*35,(W-16)/3-4,31,fn));
 button('Pin geometry / compose',8,H-65,W-16,36,()=>{pinnedMesh={id:buildKind,artifact:buildArtifact};regionMaterials=Object.create(null);targetRegion='';composition?.dispose();composition=null;building=false;composing=true;notice='Pinned '+buildKind});
 label('Width · height/depth · thickness',10,H-10,11);
}
function invalidateStage(){stageRender?.dispose();stageRender=null}
function addStage(record){const p=record.payload;if(!p.geometry?.artifact?.obj||!p.material?.profile)throw Error('Choose a saved composition');stageItems.push({...p,name:record.name,sourceId:record.id,transform:{x:stageItems.length*2,y:0,z:0,yaw:0,scale:1}});stageIndex=stageItems.length-1;invalidateStage();stagePick=false;notice='Placed '+record.name}
function drawStage(){
 label('SCENE / 001',12,51,14);
 if(stagePick||stageLightPick){const list=library.list().filter(r=>r.module===(stageLightPick?'perception':'composition'));const n=Math.max(1,Math.floor((H-135)/36));shelfPage=Math.min(shelfPage,Math.max(0,Math.ceil(list.length/n)-1));list.slice(shelfPage*n,(shelfPage+1)*n).forEach((r,i)=>button(r.name,8,65+i*36,W-16,32,()=>{if(stageLightPick){stagePerception=r.payload;stageLightPick=false;notice='Perception: '+r.name}else addStage(r)}));if(!list.length)label(stageLightPick?'Save a Perception specimen first.':'Save a composition first.',12,85);button('Prev',8,H-60,(W-24)/3,34,()=>shelfPage=Math.max(0,shelfPage-1));button('Next',8+(W-16)/3,H-60,(W-24)/3,34,()=>shelfPage++);button('Back',8+2*(W-16)/3,H-60,(W-24)/3,34,()=>{stagePick=false;stageLightPick=false});return}
 const item=stageItems[stageIndex];label(stageItems.length+' objects · '+(item?.name||'Empty stage')+' · '+(stagePerception?.profile?.name||'Default light'),12,72,12);
 if(item){try{if(!stageRender){const assembled=assembleScene(stageItems);stageProfiles=assembled.profiles;stageRender=createSurface(r,assembled.artifact)}stageRender.paint(ctx,item.material.profile,8,78,W-16,Math.max(40,H-250),angle,false,stageProfiles,stagePerception)}catch(e){notice='Scene: '+e.message}}
 const edit=(k,d)=>{if(!item)return;item.transform[k]+=d;if(k==='scale')item.transform[k]=Math.max(.1,item.transform[k]);invalidateStage()};
 const controls=[['Add',()=>{stagePick=true;shelfPage=0}],['Select next',()=>stageIndex=(stageIndex+1)%Math.max(1,stageItems.length)],['Remove',()=>{if(item){stageItems.splice(stageIndex,1);stageIndex=Math.max(0,stageIndex-1);invalidateStage()}}],['X −',()=>edit('x',-.5)],['X +',()=>edit('x',.5)],['Z −',()=>edit('z',-.5)],['Z +',()=>edit('z',.5)],['Y −',()=>edit('y',-.5)],['Y +',()=>edit('y',.5)],['Rotate',()=>edit('yaw',Math.PI/8)],['Scale −',()=>edit('scale',-.1)],['Scale +',()=>edit('scale',.1)],['Light',()=>{stageLightPick=true;shelfPage=0}],['Default light',()=>stagePerception=null],['Save scene',()=>{if(stageItems.length)saveArtifact('scene','scene-001',{items:stageItems,perception:stagePerception})}]];
 const cols=W>600?8:4,bw=(W-16)/cols,rows=Math.ceil(controls.length/cols);controls.forEach(([t,fn],i)=>button(t,8+i%cols*bw,H-28-rows*35+Math.floor(i/cols)*35,bw-4,31,fn));
 label(notice.slice(0,Math.floor(W/6)),10,H-10,11);
}
function openRecord(record){
 building=false;stage=false;stagePick=false;
 if(record.module==='scene'){stageItems=record.payload.items;stagePerception=record.payload.perception||null;stageLightPick=false;stageIndex=0;invalidateStage();stage=true;shelf=false;menu=false;notice='Retrieved: '+record.name;return}

 if(record.module==='composition'){pinnedMesh=record.payload.geometry;pinnedMaterial=record.payload.material;regionMaterials=Object.assign(Object.create(null),record.payload.regions||{});targetRegion='';composition?.dispose();composition=null;composing=true}
 else{const e=entries.find(e=>e.id===record.module&&e.version===record.version);if(!e)throw Error('Original module unavailable');entry=e;artifacts=[record.payload];genes=record.payload.genome?[record.payload.genome]:record.payload.profile?[record.payload.profile]:[];selected=0;generation=0;composing=false}
 shelf=false;menu=false;notice='Retrieved: '+record.name;
}
function drawShelf(){
 label('ARTIFACT LIBRARY / 001',12,52,14);label(!storageReady?'Opening storage…':temporary?'Session storage only':'IndexedDB library',12,72,12);
 const records=library.list(),count=Math.max(1,Math.floor((H-155)/40));shelfPage=Math.min(shelfPage,Math.max(0,Math.ceil(records.length/count)-1));
 records.slice(shelfPage*count,(shelfPage+1)*count).forEach((r,i)=>button(r.name+' · '+r.module,8,82+i*40,W-16,36,()=>openRecord(r)));
 if(!records.length)label('The shelf is empty.',12,105);
 button('Previous',8,H-65,(W-24)/3,34,()=>shelfPage=Math.max(0,shelfPage-1));button('Next',8+(W-16)/3,H-65,(W-24)/3,34,()=>shelfPage++);button('Backup',8+2*(W-16)/3,H-65,(W-24)/3,34,()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));a.href=url;a.download='form-library.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 label(records.length+' artifacts · '+notice.slice(0,Math.floor(W/7)),10,H-10,11);
}
function drawComposition(){
 label('COMPOSITION / 002',12,52,14);
 label('Geometry: '+(pinnedMesh?.id||'Pin a mesh from the cabinet'),12,75,12);
 label('Surface: '+(pinnedMaterial?.profile.name||'Pin a Surface specimen'),12,94,12);
 if(!pinnedMesh||!pinnedMaterial){button('Choose geometry',12,115,W-24,42,()=>chooseComponent('mesh'));button('Choose material',12,165,W-24,42,()=>chooseComponent('surface'));}
 if(pinnedMesh&&pinnedMaterial){try{composition??=createSurface(r,pinnedMesh.artifact);composition.paint(ctx,pinnedMaterial.profile,8,100,W-16,H-230,angle,clay,regionMaterials);label('Surface WebGL · '+composition.triangles+' triangles',12,120,12)}catch(e){notice='Composition failed: '+e.message}}
 if(pinnedMesh&&pinnedMaterial&&composition){
 const names=['',...composition.regions];const i=Math.max(0,names.indexOf(targetRegion));
 button('Region: '+(targetRegion||'All / base'),8,H-119,(W-24)/2,34,()=>{targetRegion=names[(i+1)%names.length];notice=targetRegion?(regionMaterials[targetRegion]?.name||'Using base material'):'Base material'});
 button('Choose surface',W/2+4,H-119,(W-24)/2,34,()=>chooseComponent('surface'));
 }
 button(clay?'Material':'Clay',8,H-76,(W-24)/2,34,()=>clay=!clay);
 button('Save',W/2+4,H-76,(W-24)/2,34,()=>{if(!pinnedMesh||!pinnedMaterial)throw Error('Pin both components first');saveArtifact('composition','composition-002',{geometry:pinnedMesh,material:pinnedMaterial,regions:regionMaterials})});
 button('Export',W/2+4,H-38,(W-24)/2,26,()=>{if(!pinnedMesh||!pinnedMaterial)throw Error('Pin both components first');const record={version:'composition-002',geometry:pinnedMesh,material:pinnedMaterial,regions:regionMaterials};const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));a.href=url;a.download='composition-001.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 label(notice.slice(0,Math.floor(W/6)),10,H-20,11);
}
function draw(){preview?.retain(building?[buildArtifact]:artifacts);W=cv.clientWidth;H=cv.clientHeight;const d=Math.min(devicePixelRatio||1,2);cv.width=W*d;cv.height=H*d;ctx.scale(d,d);ctx.fillStyle='#151b20';ctx.fillRect(0,0,W,H);hits=[];label('FORM / MODULE GRAY 012',12,23,15);button('Cabinet',W-88,5,80,30,()=>menu=!menu,menu);if(menu){const cols=W>600?3:2,w=(W-24)/cols,h=Math.min(55,(H-85)/Math.ceil((entries.length+4)/cols));entries.forEach((e,i)=>button(e.id+' · '+e.version.split('-').at(-1),8+i%cols*w,43+Math.floor(i/cols)*h,w-5,h-5,()=>select(e)));const i=entries.length;button('Composition',8+i%cols*w,43+Math.floor(i/cols)*h,w-5,h-5,()=>{building=false;stage=false;shelf=false;composing=true;menu=false});const j=i+1;button('Library',8+j%cols*w,43+Math.floor(j/cols)*h,w-5,h-5,()=>{building=false;stage=false;shelf=true;menu=false});const k=j+1;button('Scene',8+k%cols*w,43+Math.floor(k/cols)*h,w-5,h-5,()=>{building=false;stage=true;stagePick=false;stageLightPick=false;shelf=false;menu=false});const l=k+1;button('Architecture',8+l%cols*w,43+Math.floor(l/cols)*h,w-5,h-5,()=>{building=true;stage=false;shelf=false;menu=false});label(notice.slice(0,Math.floor(W/7)),10,H-12,12);return}if(building){drawBuild();return}if(stage){drawStage();return}if(shelf){drawShelf();return}if(composing){drawComposition();return}if(!entry)return;const cols=artifacts.length===4?(W>H?4:2):1,rows=Math.max(1,Math.ceil(artifacts.length/cols)),w=(W-16)/cols,h=(H-122)/rows;artifacts.forEach((a,i)=>{const x=8+i%cols*w,y=40+Math.floor(i/cols)*h;ctx.fillStyle='#222c33';ctx.fillRect(x+2,y+2,w-4,h-4);ctx.strokeStyle=i===selected?'#d6b477':'#44535a';ctx.strokeRect(x+2,y+2,w-4,h-4);ctx.save();ctx.beginPath();ctx.rect(x+3,y+3,w-6,h-6);ctx.clip();if(a.obj)mesh(a,x,y,w,h);else if(a.grid)world(a,x,y,w,h);else if(a.profile)profile(a,x,y,w,h);label('ABCD'[i]+(a.obj?(preview?' · WebGL':' · software'):a.grid?(worldStats?' · WebGL world':' · map'):a.kind==='surface'&&surfaceOK?' · Surface WebGL':a.kind==='perception'&&perceptionOK?' · Perception WebGL':' · profile'),x+8,y+18,12);ctx.restore();hits.push({x,y,w,h,fn:()=>selected=i})});if(!artifacts.length)label('Supporting field · no specimen preview',12,80);let buttons=[];if(has('surface'))buttons.push([clay?'Material':'Clay',()=>clay=!clay]);if(has('breed'))buttons.push(['Breed',breed],['Founders',()=>select(entry)]);if(has('environment'))buttons.push([mapMode?'3D':'Map',()=>mapMode=!mapMode],['Seed +1',()=>{seed++;generate()}],['Density '+density,()=>{density=density===1.5?.5:density+.5;generate()}]);if(artifacts[selected]?.obj||artifacts[selected]?.kind==='surface')buttons.push(['Pin',()=>{const a=artifacts[selected];if(a.obj){pinnedMesh={id:entry.id,artifact:a};regionMaterials=Object.create(null);targetRegion='';composition?.dispose();composition=null;notice='Pinned geometry: '+entry.id}else{if(targetRegion&&pinnedMesh){regionMaterials[targetRegion]=a.profile;notice='Applied '+a.profile.name+' to '+targetRegion}else{pinnedMaterial=a;notice='Pinned material: '+a.profile.name}}try{localStorage.setItem('form-composition-001',JSON.stringify({geometry:pinnedMesh,material:pinnedMaterial,regions:regionMaterials}))}catch(e){notice+=' (session only)'}composing=true;menu=false}]);if(artifacts.length)buttons.push(['Save',()=>saveArtifact(entry.id,entry.version,artifacts[selected])]);if(artifacts.length)buttons.push(['Inspect',()=>{const a=artifacts[selected];const v=has('inspect')?call('inspect',a):a.profile;notice=JSON.stringify(v).slice(0,180)}],['Export',()=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(artifacts[selected],null,2)],{type:'application/json'}));a.href=url;a.download=entry.version+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}]);const bw=(W-16)/Math.max(1,buttons.length);buttons.forEach(([t,fn],i)=>button(t,8+i*bw,H-76,bw-4,34,fn));if(worldStats)label(worldStats.tris.toLocaleString()+' tris · '+worldStats.calls+' draws',10,H-35,11);label(notice.slice(0,Math.floor(W/6.5)),10,H-22,12);if(notice.length>W/6.5)label(notice.slice(Math.floor(W/6.5),Math.floor(W/6.5)*2),10,H-8,11)}
cv.addEventListener('pointerdown',e=>{drag={x:e.offsetX,y:e.offsetY,angle};cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(drag&&!menu&&Math.abs(e.offsetX-drag.x)>6){angle=drag.angle+(e.offsetX-drag.x)*.012;draw()}});cv.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.offsetX-drag.x,e.offsetY-drag.y)<8){const h=hits.find(h=>e.offsetX>=h.x&&e.offsetX<h.x+h.w&&e.offsetY>=h.y&&e.offsetY<h.y+h.h);if(h)safe(h.fn)}drag=null});cv.addEventListener('pointercancel',()=>drag=null);window.addEventListener('resize',draw);
try{r=createCatalog();entries=describeCatalog(r);notice=entries.length+' module versions ready'}catch(e){notice=e.message}draw();initStorage();
