'use strict';
const BUILD='019d', loadedVersions={};
async function trackedImport(name,url){const m=await import(url);loadedVersions[name]=m.VERSION||'unidentified';return m}
function buildStatus(){return ['FORM '+BUILD,'Camera '+(FormCamera.VERSION||'unidentified'),'Input '+(FormInput.VERSION||'unidentified'),...['Body','Selection','Shelf','Catalog','Spatial','Handles','Threshold','Optics'].map(k=>k+' '+(loadedVersions[k]||'not loaded'))].join(' · ')}
const W=WWorld,S=StudioScene,$=id=>document.getElementById(id),canvas=$('view'),KEY='form-w-gray-001';
let s=W.create(),draft=null,destination=null,keys=new Set(),R,rooms,parts,modelCache=new Map(),last=0,dirty=true,head=0,walkTime=0,spread=.50,saveAt=0,wasNear=null;
let riftOptics=null,threshold=null,bodyVelocity=[0,0],bodyModule=null,bodyIndex=-1,bodyLoading=false,savedBodies=[],bodyIdentity=null,bodyRestoring=false;
async function cycleBody(){if(bodyLoading||bodyRestoring)return;bodyLoading=true;try{bodyIdentity??=await trackedImport('Selection','./body-selection.js?v=009c');bodyModule??=await trackedImport('Body','./locomotion.js?v=009c');bodyIndex=bodyIndex>=bodyChoices().length-1?-1:bodyIndex+1;stopInput();persistBody();say('Locomotion: '+bodyName())}catch(e){say('Locomotion: '+e.message)}finally{bodyLoading=false;dirty=true}}
function bodyChoices(){return [...(bodyModule?.founders||[]),...savedBodies.map(r=>({...r.payload.genome,name:r.name,artifactId:r.id}))]}
const BODY_KEY='form-rift-body-001';
let activeStore=null,activeReady=false,activeBody={kind:'classic'},activeStatus='starting',activeQueue=Promise.resolve(),activePending=0;
const ACTIVE_KEY='rift-w-gray-001';
function validBody(ref){return ref&& (ref.kind==='classic'||(['founder','artifact'].includes(ref.kind)&&typeof ref.id==='string'&&ref.id.length>0))}
async function bootStep(label,work){window.bootTrace?.(label);let timer;try{return await Promise.race([Promise.resolve().then(work),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out after 15s')),15000)})])}finally{clearTimeout(timer)}}
async function loadActive(){window.bootTrace?.('loading spatial');spatial=await trackedImport('Spatial','../../modules/spatial-composition.js?v=017');composition=spatial.create();riftOptics=await trackedImport('Optics','../../modules/rift-optical-view.js?v=019d');handles=await trackedImport('Handles','../../modules/transform-handles.js?v=017');threshold=await trackedImport('Threshold','../../modules/portal-threshold.js?v=018');cavern=await import('../../modules/cavern-spatial.js?v=015b');window.bootTrace?.('opening active store');const m=await bootStep('importing persistence',()=>import('../../modules/persistence.js?v=012b'));activeStore=await bootStep('IndexedDB open',()=>m.openPersistence(indexedDB,msg=>{if(!activeReady)window.bootTrace?.(msg)}));let portalRecord;const raw=await bootStep('IndexedDB checkpoint read',()=>activeStore.read(ACTIVE_KEY));if(raw!==undefined){const record=JSON.parse(raw);if(record.schema!=='rift-state-001'||!validBody(record.body))throw Error('Invalid active state');s=W.normalize(record.world,record.environment?.caverns?.some(e=>e[0]===record.world.w)?cavern.safePosition:undefined);activeBody=record.body;if(record.composition!==undefined)composition=spatial.normalize(record.composition);restoreEnvironmentRefs(record.environment);portalRecord=record.portals;activeStatus='restored IndexedDB'}else{const legacy=localStorage.getItem(BODY_KEY);if(legacy!==null){const ref=JSON.parse(legacy);if(!validBody(ref))throw Error('Invalid legacy body');activeBody=ref}if(worldRestore!=='PASS'&&worldRestore!=='missing')throw Error('Legacy world invalid');activeStatus='migrating legacy'}window.bootTrace?.('restoring portals');if(!window.RiftPortalUI)throw Error('Portal UI not loaded');window.RiftPortalUI.restore(portalRecord);window.bootTrace?.('restoring body');await bootStep('restoring body',()=>restoreBody());activeReady=true;try{await bootStep('checkpoint write and readback',()=>save())}catch(e){activeReady=false;throw e}}
function activeInfo(){say('IndexedDB '+activeStatus+' · Body '+brief(JSON.stringify(activeBody))+' · W'+s.w+' x'+s.x.toFixed(2)+' z'+s.z.toFixed(2)+' · Pending '+activePending+' · Legacy records retained');noticeUntil=performance.now()+60000}

function storageRead(key){try{return localStorage.getItem(key)}catch(e){return 'ERROR '+e.name+': '+e.message}}
function brief(raw,world=false){if(raw===null)return 'missing';try{const v=JSON.parse(raw);return world?'W'+v.w+' x'+Number(v.x).toFixed(2)+' z'+Number(v.z).toFixed(2):v.kind+(v.id?' '+v.id:'')}catch{return String(raw).slice(0,100)}}
const bootBody=brief(storageRead(BODY_KEY)),bootWorld=brief(storageRead(KEY),true);
let bodyWrite='not attempted',worldWrite='not attempted',bodyRestore='pending',worldRestore='pending',bodyBefore='not attempted',externalChange='none';
window.addEventListener('storage',e=>{if(e.key===KEY||e.key===BODY_KEY||e.key===null)externalChange=e.key===BODY_KEY?'body '+brief(e.newValue):e.key===KEY?'world '+brief(e.newValue,true):'storage cleared'});
function storageInventory(store){const rows=[];for(let i=0;i<store.length;i++){const key=store.key(i);if(key===null)continue;const value=store.getItem(key);if(value!==null)rows.push({key,units:key.length+value.length})}return rows.sort((a,b)=>b.units-a.units||a.key.localeCompare(b.key))}
let inventoryPage=0;
function showInventory(){try{const rows=storageInventory(localStorage),total=rows.reduce((n,r)=>n+r.units,0),pages=Math.max(1,Math.ceil(rows.length/4));inventoryPage%=pages;const fmt=n=>(n*2/1024).toFixed(1)+' KiB';say('Rocks '+(inventoryPage+1)+'/'+pages+' · '+rows.length+' keys · '+fmt(total)+' UTF-16 estimate · '+rows.slice(inventoryPage*4,inventoryPage*4+4).map(r=>r.key+': '+fmt(r.units)).join(' · '));inventoryPage=(inventoryPage+1)%pages;noticeUntil=performance.now()+60000}catch(e){say('Inventory: '+e.name+': '+e.message)}}
let recoverySnapshot=null,recoveryIndex=0;
async function reopenArchive(){
 const db=await new Promise((resolve,reject)=>{const q=indexedDB.open('form-historical-archive',1);q.onupgradeneeded=()=>q.result.createObjectStore('snapshots',{keyPath:'id'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Archive blocked'))});
 try{const rows=await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),q=tx.objectStore('snapshots').getAll();tx.oncomplete=()=>resolve(q.result);tx.onabort=()=>reject(tx.error)});
 return rows.filter(v=>v.origin===location.origin&&Array.isArray(v.records)&&v.records.every(r=>typeof r.key==='string'&&typeof r.value==='string'&&/^(red-colony-eye-|wrkman-wave-)/.test(r.key))).sort((a,b)=>b.created.localeCompare(a.created))[0]||null}finally{db.close()}
}
async function inspectArchive(){try{recoverySnapshot=await reopenArchive();recoveryIndex=0;if(!recoverySnapshot){say('Archive empty');return}const rows=recoverySnapshot.records;const same=rows.filter(r=>localStorage.getItem(r.key)===r.value).length;say('Archive reopened · '+rows.length+' records · '+same+' match originals · ID '+recoverySnapshot.id);noticeUntil=performance.now()+60000}catch(e){say('Recovery: '+e.message)}}
function exportArchive(){try{if(!recoverySnapshot){say('Reopen archive first');return}const blob=new Blob([JSON.stringify(recoverySnapshot)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='form-archive-'+recoverySnapshot.id+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);say('Archive export requested; verify downloaded file')}catch(e){say('Export: '+e.message)}}
function nextArchiveRecord(){if(!recoverySnapshot?.records.length){say('Reopen archive first');return}recoveryIndex=(recoveryIndex+1)%recoverySnapshot.records.length;showArchiveRecord()}
function showArchiveRecord(){if(!recoverySnapshot?.records.length){say('Reopen archive first');return}try{const r=recoverySnapshot.records[recoveryIndex],v=localStorage.getItem(r.key);say('Record '+(recoveryIndex+1)+'/'+recoverySnapshot.records.length+' · '+r.key+' · '+(v===null?'missing':v===r.value?'identical':'conflict; protected'));noticeUntil=performance.now()+60000}catch(e){say('Record: '+e.message)}}
function restoreArchiveRecord(){try{const r=recoverySnapshot?.records[recoveryIndex];if(!r){say('Reopen archive first');return}const v=localStorage.getItem(r.key);if(v!==null){say(v===r.value?'Already identical; no write':'Conflict; original protected');return}localStorage.setItem(r.key,r.value);say(localStorage.getItem(r.key)===r.value?'Restored and verified '+r.key:'Restore readback mismatch')}catch(e){say('Restore: '+e.name+': '+e.message)}}
async function archiveRocks(){
try{
 const records=[];for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(key===null)continue;
 if(!/^(red-colony-eye-|wrkman-wave-)/.test(key))continue;
 const value=localStorage.getItem(key);if(value!==null)records.push({key,value});}
 if(!records.length){say('Archive: no Red or Wave records found');return}
 const db=await new Promise((resolve,reject)=>{const q=indexedDB.open('form-historical-archive',1);q.onupgradeneeded=()=>q.result.createObjectStore('snapshots',{keyPath:'id'});q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Archive blocked'))});
 try{
 const id=crypto.randomUUID(),snapshot={id,created:new Date().toISOString(),origin:location.origin,records};
 await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite');tx.objectStore('snapshots').add(snapshot);tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Archive aborted'))});
 const copy=await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),q=tx.objectStore('snapshots').get(id);tx.oncomplete=()=>resolve(q.result);tx.onabort=()=>reject(tx.error)});
 if(!copy||JSON.stringify(copy.records)!==JSON.stringify(records))throw Error('Archive readback mismatch');
 const unchanged=records.every(r=>localStorage.getItem(r.key)===r.value);
 say('Archive '+records.length+' records · '+(unchanged?'verified against originals':'snapshot verified; originals changed during copy')+' · ID '+id+' · originals retained');noticeUntil=performance.now()+60000;
 }finally{db.close()}
}catch(e){say('Archive error: '+e.name+': '+e.message)}
}
async function storageDiagnostics(){let probe='not attempted',quota='unavailable';const key='form-diagnostic-'+Date.now()+'-'+Math.random().toString(36).slice(2);try{if(localStorage.getItem(key)!==null)throw Error('Probe collision');localStorage.setItem(key,'009d');try{probe=localStorage.getItem(key)==='009d'?'PASS':'MISMATCH'}finally{localStorage.removeItem(key)}}catch(e){probe=e.name+': '+e.message}try{const q=await navigator.storage?.estimate();if(q)quota=Math.round(q.usage/1048576)+' / '+Math.round(q.quota/1048576)+' MiB (origin estimate)'}catch(e){quota=e.name}say('Storage '+probe+' · Boot body '+bootBody+' · Restore '+bodyRestore+' · Before switch '+bodyBefore+' · Body write '+bodyWrite+' · Stored '+brief(storageRead(BODY_KEY))+' · Boot world '+bootWorld+' · World restore '+worldRestore+' · World write '+worldWrite+' · Stored '+brief(storageRead(KEY),true)+' · Other tab '+externalChange+' · Quota '+quota);noticeUntil=performance.now()+60000}

function persistBody(){activeBody=bodyIdentity.identity(bodyChoices()[bodyIndex]);save()}
async function restoreBody(){bodyRestoring=true;try{bodyIdentity=await trackedImport('Selection','./body-selection.js?v=009c');const ref=activeBody;if(!ref||ref.kind==='classic'){bodyRestore=ref?'Classic':'missing';return;}bodyModule??=await trackedImport('Body','./locomotion.js?v=009c');if(ref.kind==='artifact'){const all=await readShelf(),registry=await getRiftCatalog(),shelf=await trackedImport('Shelf','./shelf.js?v=014c');savedBodies=shelf.classifyShelf(all,registry).bodies}bodyIndex=bodyIdentity.resolveBody(bodyChoices(),ref);bodyRestore=bodyIndex<0?'unresolved':bodyName();stopInput();say(bodyIndex<0?'Saved body unavailable; using Classic':'Restored body: '+bodyName())}catch(e){bodyIndex=-1;bodyRestore=e.name+': '+e.message;say('Body restore: '+e.message)}finally{bodyRestoring=false;dirty=true}}
function bodyName(){return bodyIndex<0?'Classic':bodyChoices()[bodyIndex]?.name||'Classic'}
let yaw=.60,pitch=.67,camMode='Isometric',input=FormInput.create(),stick=input.stick,skipTap=new Set();
const cameraModes=Object.keys(FormCamera.riftPresets);
function selectCamera(n){camMode=n;({yaw,pitch}=FormCamera.riftPresets[n]);stopInput();dirty=true}
function stopInput(){finishHandle();bodyVelocity.fill(0);input.reset();keys.clear();destination=null;dirty=true}
function stickUpdate(e){const b=canvas.getBoundingClientRect();input.updateStick(e.pointerId,(e.clientX-b.left-57)/40,(e.clientY-b.top-(canvas.clientHeight-62))/40);dirty=true}
function releaseInput(e){if(handleDrag){skipTap.add(e.pointerId);if(handleDrag.pointerId===e.pointerId){if(e.type==='pointerup')moveHandle(e);finishHandle()}}if(input.release(e.pointerId)){dirty=true;save()}}
canvas.addEventListener('pointerdown',e=>{skipTap.delete(e.pointerId);const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;if(claimHandle(e,x,y))return;if(equipped==='Transform'&&!abilityOpen&&!serviceOpen&&transformUIHit(x,y))return;if(stick.id===null&&Math.hypot(x-57,y-(canvas.clientHeight-62))<=55&&!window.RiftFactory?.active()){if(!input.claimStick(e.pointerId))return;skipTap.add(e.pointerId);destination=null;stickUpdate(e);try{canvas.setPointerCapture(e.pointerId)}catch{}return}if(x<abilityLayout().x&&y>100&&!window.RiftFactory?.active()&&!input.look){if(!input.claimLook(e.pointerId,x,y))return;try{canvas.setPointerCapture(e.pointerId)}catch{}}});
canvas.addEventListener('pointermove',e=>{if(handleDrag){moveHandle(e);return}if(e.buttons===0){releaseInput(e);return}if(e.pointerId===stick.id){stickUpdate(e);return}if(input.look?.id!==e.pointerId)return;const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;if(!skipTap.has(e.pointerId)&&Math.hypot(x-input.look.x,y-input.look.y)<7)return;skipTap.add(e.pointerId);({yaw,pitch}=FormCamera.look(camMode,yaw,pitch,x-input.look.x,y-input.look.y));input.updateLook(e.pointerId,x,y);dirty=true});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,releaseInput,true);
canvas.addEventListener('lostpointercapture',releaseInput);
window.addEventListener('touchend',e=>{if(!e.touches.length){input.reset();keys.clear();destination=null;dirty=true}},{capture:true,passive:true});
window.addEventListener('touchcancel',e=>{if(!e.touches.length)stopInput()},{capture:true,passive:true});
for(const type of ['blur','pagehide','resize','contextmenu'])window.addEventListener(type,stopInput);window.addEventListener('pagehide',()=>save());
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopInput()});
function paintJoystick(ctx){if(window.RiftFactory?.active())return;const x=57,y=canvas.clientHeight-62;ctx.beginPath();ctx.arc(x,y,48,0,Math.PI*2);ctx.fillStyle='#23383ecc';ctx.fill();ctx.strokeStyle='#6b8989';ctx.stroke();ctx.beginPath();ctx.arc(x+stick.x*32,y+stick.z*32,19,0,Math.PI*2);ctx.fillStyle='#8db4a5';ctx.fill()}

let canvasNotice='',noticeUntil=0;
const say=t=>{$('status').textContent=t;canvasNotice=String(t);noticeUntil=performance.now()+4200;dirty=true};
try{const old=localStorage.getItem(KEY);if(old)s=W.normalize(JSON.parse(old));worldRestore=old?'PASS':'missing'}catch(e){worldRestore=e.name+': '+e.message;say('Could not restore prior local save: '+e.message)}
const liveLink=$('liveRift');if(liveLink)liveLink.onclick=e=>{e.preventDefault();location.href=liveLink.href+'#w='+encodeURIComponent(JSON.stringify({...s,receipt:null}))};
if(location.hash.startsWith('#w=')){try{if(!localStorage.getItem(KEY))s=W.normalize(JSON.parse(decodeURIComponent(location.hash.slice(3))));history.replaceState(null,'',location.pathname+location.search)}catch(e){history.replaceState(null,'',location.pathname+location.search);say('Could not import previous local world.')}}
function save(){if(!activeReady)return Promise.resolve(false);const snapshot=JSON.parse(JSON.stringify({schema:'rift-state-001',world:s,body:activeBody,composition,portals:window.RiftPortalUI.snapshot(),environment:{landscapes:[...landscapeWorlds],perceptions:[...perceptionRefs],caverns:[...cavernRefs]}}));activePending++;$('phases').textContent='IndexedDB saving';activeQueue=activeQueue.then(async()=>{try{await activeStore.write(ACTIVE_KEY,snapshot);activeStatus='verified';worldWrite='PASS';bodyWrite='PASS '+brief(JSON.stringify(snapshot.body));return true}catch(e){activeStatus=e.name+': '+e.message;worldWrite=activeStatus;bodyWrite=activeStatus;return false}finally{activePending--;$('phases').textContent=activePending?'IndexedDB saving': 'IndexedDB '+activeStatus;dirty=true}});return activeQueue}

function model(a){const k=JSON.stringify([a.kind,a.genome,a.seed]);if(!modelCache.has(k))modelCache.set(k,R.parse(S.make(FORM.studio,a)));return modelCache.get(k)}
function prune(){const keep=new Set([W.anchor(s),...(draft?.candidates||[]),...decor.map(o=>o.asset)].map(a=>JSON.stringify([a.kind,a.genome,a.seed])));for(const [k,m] of modelCache)if(!keep.has(k)){R.release(m);modelCache.delete(k)}}
const decor=[
 {asset:S.catalog.find(a=>a.key==='chair-Ladderback'),x:-2.8,z:-2.2,angle:25,scale:1},
 {asset:S.catalog.find(a=>a.key==='chair-Throne'),x:2.8,z:-2.2,angle:-25,scale:1},
 {asset:S.catalog.find(a=>a.key==='tree-conifer'),x:-2.9,z:-2.2,angle:0,scale:.45},
 {asset:S.catalog.find(a=>a.key==='rock-granite'),x:2.9,z:-2.2,angle:0,scale:.55}
];
function worldNav(){const n=$('worlds');n.replaceChildren();for(const w of W.worlds(s)){const b=document.createElement('button'),small=document.createElement('small'),name=document.createElement('span');small.textContent='W '+w.w;name.textContent=w.name;b.append(small,name);b.setAttribute('aria-pressed',w.w===s.w);b.onclick=()=>phase(w.w);n.append(b)}const b=document.createElement('button');b.textContent='+ W';b.className='new';b.setAttribute('aria-label','Open new world');b.disabled=s.extra.length>=9;b.onclick=()=>{try{window.RiftPortalUI?.beforePhase();s=W.newWorld(s);onPhase('New world opened at W='+s.w)}catch(e){say(e.message)}};n.append(b)}
function onPhase(message){selectedInstance=null;s={...s,...worldPosition(s.w,s.x,s.z)};stopInput();window.RiftPortalUI?.phase();window.RiftFactory?.exit();destination=null;keys.clear();draft=null;prune();$('flash').classList.remove('active');void $('flash').offsetWidth;$('flash').classList.add('active');worldNav();refresh();save();dirty=true;say(message)}
function phase(w){if(w===s.w)return;window.RiftPortalUI?.beforePhase();const from=s.w;s=W.phase(s,w);onPhase('W '+from+' → '+w+''+(draft?' · draft discarded':''))}
function refresh(){const l=W.layer(s),a=W.anchor(s),near=W.near(s);$('worldName').textContent=l.name;$('worldDesc').textContent=l.description;$('anchorName').textContent=a.name;$('identity').textContent='G'+a.generation+' · '+W.identity(s);$('proximity').textContent=near?'In reach':'Walk closer';$('studioActions').hidden=l.role!=='inhabit';$('workActions').hidden=l.role!=='breed';$('factoryActions').hidden=l.role!=='verify';$('breed').hidden=!!draft;$('draftActions').hidden=!draft;$('breed').disabled=!near;$('verify').disabled=!near;$('again').disabled=!near;$('adopt').disabled=!near;$('layerHint').textContent={inhabit:'Experience the same table in this world. Its identity follows W, not the scene geometry.',breed:'The bench can mutate the shared genome. Candidates appear on the four rear stations.',verify:'Rebuild the exact FORM recipe locally and compare the geometry. This does not submit a network order.'}[l.role];$('export').disabled=!s.receipt;
 $('receipt').textContent=s.receipt?(W.receiptCurrent(s)?'VERIFIED · current genome':'STALE · older genome')+' · G'+s.receipt.generation+' · '+s.receipt.triangles+' tris · '+s.receipt.geometry:'No verified receipt yet.';
 $('choices').replaceChildren();if(draft)for(let i=0;i<4;i++){const b=document.createElement('button');b.textContent=['A · parent','B','C','D'][i];b.setAttribute('aria-pressed',i===draft.selected);b.onclick=()=>{draft.selected=i;refresh();dirty=true};$('choices').append(b)}
 wasNear=near;updateCoords();window.RiftFactory?.layer(s.w)
}
function updateCoords(){$('coords').textContent='X '+s.x.toFixed(2)+' · Z '+s.z.toFixed(2);$('wcoord').textContent='Y 0.00 · W '+s.w}
const act=fn=>{try{fn();dirty=true;refresh()}catch(e){say(e.message)}};
$('toWork').onclick=()=>phase(1);$('toFactory').onclick=()=>phase(2);
$('breed').onclick=()=>act(()=>{const a=W.anchor(s);draft={generation:a.generation+1,candidates:W.brood(s,a,a.generation+1,spread),selected:0};say('Select A–D. Nothing changes until adoption.')});
$('again').onclick=()=>act(()=>{draft.generation++;draft.candidates=W.brood(s,draft.candidates[draft.selected],draft.generation,spread);draft.selected=0;prune();say('New descendants. The shared object is untouched.')});
$('adopt').onclick=()=>act(()=>{s=W.adopt(s,draft.candidates[draft.selected]);draft=null;prune();save();say('Shared object #001 updated to G'+W.anchor(s).generation+'. Phase to Studio to see it.')});
$('cancel').onclick=()=>act(()=>{draft=null;prune();say('Draft discarded. Shared object unchanged.')});
$('spread').oninput=e=>{spread=+e.target.value/100;$('spreadVal').value=e.target.value+'%'};
$('verify').onclick=()=>act(()=>{s=W.verify(s,FORM.studio);save();say('Independent recipe replay matched exactly. Receipt saved.')});
$('export').onclick=()=>{if(!s.receipt)return;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(s.receipt,null,2)],{type:'application/json'}));a.href=u;a.download='form-w-receipt-g'+s.receipt.generation+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
$('reset').onclick=()=>{if(!confirm('Reset this local W experiment?'))return;window.RiftPortalUI?.reset();s=W.create();composition=spatial.create();selectedInstance=null;for(const c of cavernMeshes.values())R.release(c.mesh);cavernMeshes.clear();cavernRefs.clear();for(const l of landscapeMeshes.values())for(const m of l.meshes)R.release(m);landscapeMeshes.clear();landscapeWorlds.clear();worldPerception.clear();perceptionRefs.clear();onPhase('Local lab reset.')};
const screenVectors={up:[-Math.sin(yaw),-Math.cos(yaw)],down:[Math.sin(yaw),Math.cos(yaw)],left:[-Math.cos(yaw),Math.sin(yaw)],right:[Math.cos(yaw),-Math.sin(yaw)]};
const mapping={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'};
document.addEventListener('keydown',e=>{if(handleDrag)return;if(['INPUT','BUTTON','SELECT'].includes(e.target.tagName)&&!e.key.startsWith('Arrow'))return;if(mapping[e.key]){e.preventDefault();keys.add(mapping[e.key]);destination=null}if(['1','2','3'].includes(e.key))phase(+e.key-1)});
document.querySelector('.stage').addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();destination=null;save()}});
document.addEventListener('keyup',e=>{if(mapping[e.key])keys.delete(mapping[e.key])});window.addEventListener('blur',()=>{keys.clear();destination=null;save()});
for(const b of document.querySelectorAll('[data-dir]')){const d=b.dataset.dir;b.onpointerdown=e=>{e.preventDefault();if(handleDrag||window.RiftFactory?.active())return;b.setPointerCapture(e.pointerId);destination=null;keys.add(d);const [dx,dz]=screenVectors[d];s=W.move(s,s.x+dx*.10,s.z+dz*.10);dirty=true};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{keys.delete(d);save()}}

 // Canvas-native ability selector. Selection only; ability dispatch is a later layer.
 
// Read the same origin's workshop shelf without altering its records.
let perceptions=[],worldPerception=new Map(),perceptionRefs=new Map(),perceptionIndex=0;
let imports=[],importIndex=0,spatial=null,handles=null,composition=null,importMeshes=new Map();
function readShelf(){return new Promise((resolve,reject)=>{const q=indexedDB.open('form-artifact-library',1);q.onupgradeneeded=()=>q.result.createObjectStore('artifacts',{keyPath:'id'});q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction('artifacts','readonly'),req=tx.objectStore('artifacts').getAll();tx.oncomplete=()=>{db.close();resolve(req.result)};tx.onabort=()=>{db.close();reject(tx.error)}}})}
function importModel(record){if(importMeshes.has(record.id))return importMeshes.get(record.id);const p=record.payload,raw=p.geometry.artifact.obj,lines=[],palette={},profiles=Object.create(null),verts=[];let region='default',triangles=0;const color=q=>'#'+['red','green','blue'].map(k=>Math.round(Math.max(0,Math.min(1,q[k]))*255).toString(16).padStart(2,'0')).join('');
 const set=()=>{profiles[region]=Object.hasOwn(p.regions||{},region)?p.regions[region]:p.material.profile;palette[region]=color(profiles[region]);lines.push('usemtl '+region)};set();
 for(const l of raw.split('\n')){const [op,...v]=l.trim().split(/\s+/);if(op==='v'){const xyz=v.map(Number);if(xyz.length!==3||xyz.some(x=>!Number.isFinite(x)))throw Error('Invalid vertex');verts.push(xyz);lines.push(l)}else if(op==='usemtl'){region=v[0];set()}else if(op==='f'){const ids=v.map(x=>parseInt(x));if(ids.length!==3||ids.some(x=>!Number.isInteger(x)||x<1||x>verts.length))throw Error('Invalid face');lines.push('f '+ids.join(' '));triangles++}}
 if(!triangles)throw Error('Empty mesh');const bounds=verts[0].map((_,i)=>[Math.min(...verts.map(v=>v[i])),Math.max(...verts.map(v=>v[i]))]);const m=R.parse({obj:lines.join('\n'),palette,profiles:record.module==='geology'?null:profiles,inspection:{triangles,bounds_m:bounds}});importMeshes.set(record.id,m);return m}
let cavern=null,cavernRefs=new Map(),cavernMeshes=new Map();
let landscapes=[],landscapeIndex=0,landscapeWorlds=new Map(),landscapeMeshes=new Map(),landscapeCatalog;
async function installLandscape(record=landscapes[landscapeIndex],target=s.w,restoring=false){if(cavernRefs.has(target))return say('Clear cavern before installing landscape');if(!record)return say('Save a world in Module Gray and refresh shelf');
 try{
 const registry=await getRiftCatalog();
 const a=(await trackedImport('Shelf','./shelf.js?v=014c')).restoreLandscape(registry,record),n=a.resolution,step=a.size/n,lines=[],palette={land:'#72865a',bank:'#9c9873',water:'#477b96'},meshes=[],instances=[],shared=new Map();
 const add=(artifact)=>{const v=[],pal={...artifact.palette};let triangles=0;for(const line of artifact.obj.split('\n')){const [op,...p]=line.trim().split(/\s+/);if(op==='v')v.push(p.map(Number));if(op==='f')triangles++;if(op==='usemtl'&&!pal[p[0]])pal[p[0]]='#a3afa6'}const bounds=v[0].map((_,i)=>[Math.min(...v.map(p=>p[i])),Math.max(...v.map(p=>p[i]))]);const m=R.parse({obj:artifact.obj,palette:pal,inspection:{triangles,bounds_m:bounds}});meshes.push(m);return m};
 const invoke=(id,version,cap,args)=>registry.invoke(id,version,cap,args);
 try{
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)lines.push('v '+[i*step-a.size/2,a.grid[j*(n+1)+i],j*step-a.size/2].join(' '));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i+1;lines.push('usemtl '+(a.grid[k-1]<.45?'bank':'land'),'f '+[k,k+n+1,k+1].join(' '),'f '+[k+1,k+n+1,k+n+2].join(' '))}
 const b=(n+1)**2;for(const [x,z] of [[-a.size/2,-a.size/2],[-a.size/2,a.size/2],[a.size/2,a.size/2],[a.size/2,-a.size/2]])lines.push('v '+[x,0,z].join(' '));lines.push('usemtl water','f '+[b+1,b+2,b+3].join(' '),'f '+[b+1,b+3,b+4].join(' '));
 instances.push({mesh:add({obj:lines.join('\n'),palette}),o:{}});
 const place=(mesh,p)=>instances.push({mesh,o:{x:p.x,y:p.y,z:p.z,scale:p.scale,angle:p.angle*180/Math.PI}});
 for(const p of a.trees){const key=p.family+':'+p.variant;if(!shared.has(key)){const g=invoke('tree','tree-genome-001','founders',[p.family])[p.variant];shared.set(key,add(invoke('tree','tree-genome-001','generate',[g])))}place(shared.get(key),p)}
 for(const p of a.rocks)place(add(invoke('rock','rock-genome-001','generate',[p.genome,{seed:p.seed}])),p);
 const gs=invoke('grass','grass-genome-001','founders',[]);
 for(const p of a.grass){const key='grass:'+p.type;if(!shared.has(key))shared.set(key,add(invoke('grass','grass-genome-001','generate',[gs[{'007':0,'003':1,'016':2}[p.type]]])));place(shared.get(key),p)}
 }catch(e){for(const m of meshes)R.release(m);throw e}
 const old=landscapeMeshes.get(target);if(old)for(const m of old.meshes)R.release(m);
 landscapeMeshes.set(target,{meshes,instances,size:a.size,artifactId:record.id});landscapeWorlds.set(target,record.id);dirty=true;if(!restoring){const ok=await save();say((ok?'Saved landscape: ':'Landscape not saved: ')+record.name+' · '+instances.length+' instances')}return true;
 }catch(e){say('Landscape: '+e.message);return false}
}
window.riftLandscapeCamera=(id,cam)=>{if(cavernMeshes.has(id))return {...cam,center:[0,2,-19],scale:Math.max(cam.scale,29)};const l=landscapeMeshes.get(id);return l?{...cam,center:[0,1,0],scale:Math.max(cam.scale,l.size*.55)}:cam};

function restoreEnvironmentRefs(raw){
 if(raw===undefined)return;
 const valid=entries=>{if(!Array.isArray(entries))throw Error('Invalid environment assignments');const out=new Map();for(const e of entries){if(!Array.isArray(e)||e.length!==2||!W.worlds(s).some(w=>w.w===e[0])||typeof e[1]!=='string'||!e[1]||out.has(e[0]))throw Error('Invalid environment reference');out.set(...e)}return out};
 landscapeWorlds=valid(raw.landscapes);perceptionRefs=valid(raw.perceptions);
 if(raw.caverns!==undefined){if(!Array.isArray(raw.caverns))throw Error('Invalid cavern assignments');for(const [w,r] of raw.caverns){if(!Number.isSafeInteger(w)||w<3||!W.worlds(s).some(a=>a.w===w)||cavernRefs.has(w)||landscapeWorlds.has(w))throw Error('Invalid cavern world');cavernRefs.set(w,cavern.restore(r))}}
}
function worldPosition(w,x,z){return cavernRefs.has(w)?cavern.safePosition(x,z):{x:Math.max(-3.48,Math.min(3.48,x)),z:Math.max(-2.72,Math.min(2.72,z))}}
function moveWorld(state,x,z){return cavernRefs.has(state.w)?cavern.move(state,x,z):W.move(state,x,z)}
function portalLandingValid(w,x,z){if(cavernRefs.has(w))return cavern.allowed(x,z);return Math.abs(x)<=3.48&&Math.abs(z)<=2.72&&!(Math.abs(x)<W.anchor(s).genome.width/2+.23&&Math.abs(z)<W.anchor(s).genome.depth/2+.23)}
function traversePlayer(e,automatic=false){const land=threshold.landing(e,null,(x,z)=>portalLandingValid(e.to,x,z));if(!land){say('Portal exit blocked in W'+e.to+'; move the destination opening to open floor.');return false}const previous=s.w,velocity=bodyVelocity.slice();s={...W.phase(s,e.to),...land,heading:s.heading};onPhase('Portal passage · W'+previous+' → W'+s.w);if(automatic&&bodyIndex>=0)bodyVelocity.splice(0,2,...velocity);return true}
window.riftPortalTraverse=traversePlayer;
window.riftPortalDetect=(from,to,entries,armed)=>threshold.detect(from,to,entries,armed);
window.riftPortalApproach=e=>threshold.approachPoint(e,(x,z)=>portalLandingValid(e.w,x,z));
let cavernBusy=false;
async function installCavern(recipe,target=s.w,restoring=false){
 if(cavernBusy)return;
 if(target<3)return say('Open an extra W for the cavern');
 if(landscapeWorlds.has(target))return say('Clear landscape first');
 if(!restoring&&cavernRefs.has(target))return say('Clear existing cavern first');
 const record=imports[importIndex];
 if(!recipe&&record?.module!=='geology')return say('Select a Mother rock from the shelf');
 cavernBusy=true;
 try{
  const r=recipe||{recipe:'cavern-001',seed:77,source:{id:record.id,module:record.module,version:record.version}};
  const source=(await readShelf()).find(a=>a.id===r.source.id);
  if(!source)throw Error('Source rock missing: '+r.source.id);
  const registry=await getRiftCatalog(),m=await import('../../modules/geological-recipes.js');
  const result=m.generate(registry,r,source),instances=cavern.transforms(result,target).map(spatial.instance),mesh=R.parse(result.mesh);
  const old=cavernMeshes.get(target);if(old)R.release(old.mesh);
  cavernMeshes.set(target,{mesh,instances});cavernRefs.set(target,result.recipe);
  if(s.w===target){s={...s,...worldPosition(target,s.x,s.z)};if(!restoring)s={...s,x:cavern.center(3),z:3};selectCamera('First person');stopInput()}
  dirty=true;refresh();
  if(!restoring){const ok=await save();say((ok?'Saved cavern: ':'Cavern not saved: ')+source.name+' · '+instances.length+' rocks')}
 }catch(e){say('Cavern: '+e.message)}finally{cavernBusy=false}
}
function clearCavern(){if(cavernBusy||!cavernRefs.has(s.w))return;const c=cavernMeshes.get(s.w);if(c)R.release(c.mesh);cavernMeshes.delete(s.w);cavernRefs.delete(s.w);s={...s,...worldPosition(s.w,s.x,s.z)};stopInput();refresh();save().then(ok=>say(ok?'Cavern cleared':'Clear not saved'))}
async function restoreEnvironments(){
 for(const [w,r] of cavernRefs)if(!cavernMeshes.has(w))await installCavern(r,w,true);
 for(const [w,id] of landscapeWorlds){const r=landscapes.find(a=>a.id===id);if(r&&landscapeMeshes.get(w)?.artifactId!==id){if(await installLandscape(r,w,true))landscapeMeshes.get(w).artifactId=id}}
 for(const [w,id] of perceptionRefs){const r=perceptions.find(a=>a.id===id);if(r)worldPerception.set(w,r.payload)}
 dirty=true;
}
let catalogPromise;
function getRiftCatalog(){return catalogPromise??=(async()=>{const m=await trackedImport('Catalog','../../modules/catalog.js?v=014d');return m.createCatalog({storage:localStorage})})().catch(e=>{catalogPromise=null;throw e})}
async function refreshImports(){try{const all=await readShelf(),registry=await getRiftCatalog(),shelf=await trackedImport('Shelf','./shelf.js?v=014c');const result=shelf.classifyShelf(all,registry);imports=result.imports;landscapes=result.landscapes;perceptions=result.perceptions;const selected=bodyChoices()[bodyIndex]?.artifactId;savedBodies=result.bodies;if(selected){bodyIndex=bodyChoices().findIndex(g=>g.artifactId===selected);bodyVelocity.fill(0)}landscapeIndex=perceptionIndex=importIndex=0;dirty=true;say(imports.length+' workshop compositions · '+result.rejected.length+' rejected records')}catch(e){say('Shelf: '+e.message)}}

function allBuildRows(){return [{label:'Transform objects',run:()=>{equipped='Transform';stopInput()}},{label:'Install cavern',run:()=>installCavern()},{label:'Clear cavern',run:clearCavern},{label:'Landscape: '+(landscapes[landscapeIndex]?.name||'Refresh shelf'),run:()=>{if(landscapes.length)landscapeIndex=(landscapeIndex+1)%landscapes.length}},{label:'Install landscape',run:()=>installLandscape()},{label:'Clear landscape',run:()=>{const l=landscapeMeshes.get(s.w);if(l)for(const m of l.meshes)R.release(m);landscapeMeshes.delete(s.w);landscapeWorlds.delete(s.w);dirty=true;save()}},{label:'Look: '+(perceptions[perceptionIndex]?.name||'Refresh shelf'),run:()=>{if(perceptions.length){worldPerception.set(s.w,perceptions[perceptionIndex].payload);perceptionRefs.set(s.w,perceptions[perceptionIndex].id);dirty=true;save();say('Applied '+perceptions[perceptionIndex].name);perceptionIndex=(perceptionIndex+1)%perceptions.length}}},{label:'Default look',run:()=>{worldPerception.delete(s.w);perceptionRefs.delete(s.w);dirty=true;save()}},{label:'Refresh shelf',run:async()=>{await refreshImports();await restoreEnvironments()}},{label:imports[importIndex]?.name||'No artifact selected',run:()=>{if(imports.length)importIndex=(importIndex+1)%imports.length}},{label:'Place at player',run:()=>{const record=imports[importIndex];if(!record)return say('Refresh shelf first');try{importModel(record);const id=crypto.randomUUID();composition=spatial.add(composition,{id,artifactId:record.id,w:s.w,x:s.x,z:s.z,y:0,angle:0,scale:1});selectedInstance=id;dirty=true;save().then(ok=>say(ok?'Placed and saved '+record.name:'Placement not saved: '+activeStatus))}catch(e){say(e.message)}}},{label:'Remove last here',run:()=>{const i=spatial.atWorld(composition,s.w).at(-1);if(i){composition=spatial.remove(composition,i.id);if(selectedInstance===i.id)selectedInstance=null;dirty=true;save().then(ok=>say(ok?'Removed and saved':'Removal not saved: '+activeStatus))}}}]}

const abilityNames=['Move','Grab','Throw','Portal','Phase','Interact','Build','Transform'];
 let equipped='Move',abilityOpen=false;
 let selectedInstance=null,transformMode='translate',transformAxis='x',transformFine=false;
 const transformModes=['translate','rotate','scale'];
 let handleDrag=null,paintedHandles=[],paintedInstance=null;
 function placedHere(){return spatial.atWorld(composition,s.w)}
 function selectedObject(){return placedHere().find(o=>o.id===selectedInstance)}
 function selectAdjacent(f){const rows=placedHere();if(!rows.length){selectedInstance=null;return}const i=rows.findIndex(o=>o.id===selectedInstance);selectedInstance=rows[(i<0?(f<.5?rows.length-1:0):(i+(f<.5?-1:1)+rows.length)%rows.length)].id;dirty=true}
 function transformRows(){
  const o=selectedObject(),record=o&&imports.find(r=>r.id===o.artifactId),m=transformMode,a=transformAxis;
  const value=!o?'':m==='translate'?o[a].toFixed(3)+' m':m==='scale'?(a==='all'?spatial.sizeOf(o).map(v=>v.toFixed(2)).join('/') :spatial.sizeOf(o)['xyz'.indexOf(a)].toFixed(3)):'World '+a.toUpperCase();
  const step=m==='translate'?(transformFine ? .025 : .25):m==='rotate'?(transformFine?1:15):(transformFine?1.05:1.25);
  const stepText=m==='translate'?step.toFixed(3)+'m':m==='rotate'?step+'°':'×'+step;
  return [
   {label:o?(record?.name||'Missing artifact'):'Tap a placed object',run:()=>{},active:!!o},
   {label:'◀ Object '+(o?placedHere().findIndex(i=>i.id===o.id)+1:'–')+'/'+placedHere().length+' ▶',run:selectAdjacent},
   {segments:['Move','Rotate','Scale'],selected:transformModes.indexOf(m),run:f=>{transformMode=transformModes[Math.min(2,Math.floor(f*3))];if(transformMode!=='scale'&&transformAxis==='all')transformAxis='x'}},
   {label:'Axis '+(a==='all'?'XYZ':a.toUpperCase())+' ▾'+(value?' · '+value:''),run:()=>{const axes=m==='scale'?['x','y','z','all']:['x','y','z'];transformAxis=axes[(axes.indexOf(a)+1)%axes.length]}},
   {label:(transformFine?'Fine':'Coarse')+' · '+stepText,run:()=>transformFine=!transformFine},
   {label:'−     |     +',split:true,run:f=>{if(!o||!record)return say('Select a loaded artifact first');try{composition=spatial.transform(composition,o.id,m,a,m==='scale'?(f<.5?1/step:step):(f<.5?-step:step));dirty=true;save().then(ok=>{if(!ok)say('Transform not saved: '+activeStatus)})}catch(e){say(e.message)}}},
   {label:'Duplicate',run:duplicateSelected}
  ]
 }
 function duplicateSelected(){
  const o=selectedObject();if(!o)return say('Select an object to duplicate');
  try{const id=crypto.randomUUID();composition=spatial.duplicate(composition,o.id,id);selectedInstance=id;dirty=true;
   save().then(ok=>say(ok?'Duplicate saved · drag to separate':'Duplicate not saved: '+activeStatus))
  }catch(e){say(e.message)}
 }
 function claimHandle(e,x,y){
  if(handleDrag){skipTap.add(e.pointerId);try{canvas.setPointerCapture(e.pointerId)}catch{}return true}
  if(!handles||equipped!=='Transform'||abilityOpen||serviceOpen||window.RiftFactory?.active())return false;
  const l=abilityLayout();
  if(transformUIHit(x,y)||(x>=l.x&&x<=l.x+l.w&&y<=l.y+l.h)||y<70||Math.hypot(x-57,y-(canvas.clientHeight-62))<=55)return false;
  const o=selectedObject(),h=o&&o.id===paintedInstance&&handles.hit(paintedHandles.filter(h=>h.mode===transformMode),[x,y]);if(!h)return false;
  // Retire existing movement pointers and prevent their eventual releases becoming taps.
  for(const id of [stick.id,input.look?.id])if(id!=null)skipTap.add(id);
  stopInput();skipTap.add(e.pointerId);transformAxis=h.axis;handleDrag=handles.begin(e.pointerId,h,[x,y],o,transformFine);
  try{canvas.setPointerCapture(e.pointerId)}catch{}dirty=true;return true;
 }
 function moveHandle(e){
  const d=handleDrag;if(!d||d.pointerId!==e.pointerId)return;
  const b=canvas.getBoundingClientRect(),p=[e.clientX-b.left,e.clientY-b.top];
  if(!d.changed&&Math.hypot(p[0]-d.position[0],p[1]-d.position[1])<2)return;
  if(!composition.instances.some(i=>i.id===d.object.id))return;
  try{const h=d.handle,result=spatial.transform({schema:spatial.VERSION,instances:[d.object]},d.object.id,h.mode,h.axis,handles.delta(d,p)).instances[0];
   const patch=h.mode==='translate'?{[h.axis]:result[h.axis]}:h.mode==='rotate'?{q:result.q}:{size:result.size};
   composition=spatial.update(composition,d.object.id,patch);d.changed=true;dirty=true;
  }catch(e){say(e.message)}
 }
 function finishHandle(){
  const d=handleDrag;if(!d)return;handleDrag=null;dirty=true;
  if(d.changed)save().then(ok=>{if(!ok)say('Transform not saved: '+activeStatus)});
 }
 function paintHandles(ctx){
  paintedHandles=[];paintedInstance=null;
  if(!handles||equipped!=='Transform'||abilityOpen||serviceOpen||window.RiftFactory?.active())return;
  const o=selectedObject();if(!o||!imports.some(r=>r.id===o.artifactId))return;
  const w=canvas.clientWidth,h=canvas.clientHeight;paintedInstance=o.id;
  paintedHandles=handles.layout(o,transformMode,p=>{const q=R.project(...p);return q.some(v=>!Number.isFinite(v)||Math.abs(v)>4)?null:[q[0]*w,q[1]*h]},w,h);
  handles.paint(ctx,paintedHandles,handleDrag?.handle.axis);
 }
 // Keep the precision panel out of the central scene on narrow mobile screens.
 function transformRects(){
  const w=Math.min(330,canvas.clientWidth-124),x=canvas.clientWidth-w-8,h=Math.min(42,Math.max(30,Math.floor((canvas.clientHeight-118)/4)-3)),y=canvas.clientHeight-8-4*h-9,cw=(w-3)/2;
  const cell=(r,c)=>({x:x+c*(cw+3),y:y+r*(h+3),w:cw,h});
  return [cell(1,0),cell(1,1),{x,y,w,h},cell(2,0),cell(2,1),cell(3,0),cell(3,1)];
 }
 function transformUIHit(x,y){return transformRects().some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)}
 function sceneCamera(w,h){const cam=camera(w,h);return cam.projection==='perspective'?cam:window.riftLandscapeCamera(s.w,cam)}
 function pickPlaced(px,py){
  const rows=placedHere(),ids=new Map(rows.map((o,i)=>[o.id,0x400000+i]));
  selectedInstance=null;
  if(!rows.length){say('Place an artifact using Build first');return}
  try{const [w,h]=R.resize();R.clear(w,h);R.view(0,0,w,h,sceneCamera(w,h),W.layer(s).look,true);drawWorld(s.w,true,true,ids);window.RiftPortalUI?.draw(s.w,true);const i=R.read(px,py)-0x400000;selectedInstance=rows[i]?.id||null}
  catch(e){say('Selection: '+e.message)}finally{R.finish();dirty=true}
 }
 function paintSelection(ctx){
  if(equipped!=='Transform'||window.RiftFactory?.active())return;
  const o=selectedObject(),record=o&&imports.find(r=>r.id===o.artifactId);if(!record)return;
  let b;try{b=importModel(record).bounds}catch{return}if(!b)return;
  const pts=Array.from({length:8},(_,i)=>R.project(...spatial.point(o,b.map((v,j)=>v[(i>>j)&1]))));
  ctx.save();ctx.strokeStyle='#f5cc72';ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<8;i++)for(let j=0;j<3;j++){const k=i^(1<<j),p=pts[i],q=pts[k];if(k<i||[...p,...q].some(v=>!Number.isFinite(v)||Math.abs(v)>4))continue;ctx.moveTo(p[0]*canvas.clientWidth,p[1]*canvas.clientHeight);ctx.lineTo(q[0]*canvas.clientWidth,q[1]*canvas.clientHeight)}
  ctx.stroke();ctx.restore()
 }

 let buildPage=0;function buildRows(){const rows=allBuildRows(),cap=Math.max(1,Math.floor((canvas.clientHeight-abilityLayout().y-abilityLayout().h-4)/(abilityLayout().h+3))-1),pages=Math.ceil(rows.length/cap);buildPage%=pages;return [...rows.slice(buildPage*cap,(buildPage+1)*cap),...(pages>1?[{label:'More '+(buildPage+1)+'/'+pages,run:()=>buildPage=(buildPage+1)%pages}]:[])]}
 let phaseOpen=false,phasePage=0,portalOpen=false;
 const portalTypes=['one-way','two-way','view-only'];
 let windowEdit=0;
function portalRows(){const ui=window.RiftPortalUI,p=ui?.placement(),e=ui?.selection();if(!p&&e?.type==='view-only'){
 const geometry=[['Width','width',e.optical?.25:.2],['Height','height',e.optical?.25:.2],['Elevation','y',.15],['Move X','dx',.15],['Move Z','dz',.15],['Rotate','angle',15]];
 const keys=e.optical?geometry:[...geometry,['View zoom','zoom',.4],['View yaw','viewYaw',.15],['View pitch','viewPitch',.1],['View X','viewX',.5],['View Y','viewY',.5],['View Z','viewZ',.5]],k=keys[windowEdit%keys.length];
 return [{label:(e.optical?'Optical':'Framed')+' · W'+e.to,run:()=>{ui.toggleOptical();windowEdit=0}},{label:k[0]+' ▾',run:()=>windowEdit=(windowEdit+1)%keys.length},{label:'− '+k[0],run:()=>ui.adjustWindow(k[1],-k[2])},{label:'+ '+k[0],run:()=>ui.adjustWindow(k[1],k[2])},{label:e.optical?'Keyhole preset':'Keyhole / optical',run:()=>ui.keyhole()},{label:e.optical?'Use first person':'Reset view',run:()=>e.optical?selectCamera('First person'):ui.resetView()},{label:'Remove pair',run:()=>$('portalRemove').click()},{label:'Deselect',run:()=>ui.clearSelection()}]}
 if(!p&&e)return [{label:e.type+' · W'+e.to,run:()=>say(e.type+' · W'+s.w+' to W'+e.to)},{label:'Use portal',run:()=>ui.useSelected()},{label:'Remove pair',run:()=>$('portalRemove').click()},{label:'Deselect',run:()=>ui.clearSelection()}];return p?[{label:p.source?'Place destination':'Place source',run:()=>{}},{label:'Cancel placement',run:()=>$('portalCancel').click()}]:[{label:'Create portal ▾',run:()=>{portalOpen=!portalOpen}},...(portalOpen?portalTypes.map(type=>({label:type,run:()=>{$('portalType').value=type;$('portalCreate').click();portalOpen=false}})):[])]}
 function abilityLayout(){return {x:Math.max(8,canvas.clientWidth-158),y:64,w:146,h:Math.max(24,Math.min(42,Math.floor((canvas.clientHeight-76)/10)-4))}}
 function phaseRows(){const worlds=W.worlds(s),cap=Math.max(1,Math.floor((canvas.clientHeight-64)/(abilityLayout().h+4))-3),pages=Math.ceil((worlds.length+1)/cap);phasePage=Math.max(0,Math.min(pages-1,phasePage));const all=worlds.map(w=>({label:'W'+w.w+' · '+w.name,active:w.w===s.w,run:()=>phase(w.w)}));all.push({label:'+ Open W',active:false,run:()=>document.querySelector('#worlds .new')?.click()});const rows=all.slice(phasePage*cap,(phasePage+1)*cap);if(pages>1)rows.push({label:'More '+(phasePage+1)+'/'+pages,active:false,run:()=>{phasePage=(phasePage+1)%pages;phaseOpen=true}});return rows}
 function shipmentRows(){const row=(label,id)=>({label,run:()=>{const b=$(id);if(!b.disabled)b.click()}});if(window.RiftFactory?.active())return [row($('focusTree').textContent,'focusTree'),{label:($('specimenInfo').textContent.match(/Tree \d+ \/ \d+/)||['Tree'])[0]+'  − / +',run:f=>$(f<.5?'prevTree':'nextTree').click()},row('Rotate tree','orbitTree'),row('Export tree','exportTree'),row('Close shipment','closeBatch')];const sel=$('shipments');return [{label:sel.disabled?'No batch ready':'Batch '+(sel.selectedIndex+1)+' / '+sel.options.length+'  − / +',run:f=>{if(!sel.disabled&&sel.options.length){sel.selectedIndex=(sel.selectedIndex+(f<.5?-1:1)+sel.options.length)%sel.options.length;say(sel.options[sel.selectedIndex].textContent)}else say($('ledgerStatus').textContent)}},row('Inspect shipment','inspectBatch'),{label:'Refresh ledger',run:()=>{$('ledgerRefresh').click();say($('ledgerStatus').textContent)}}]}
 function interactRows(){if(s.w===2&&window.RiftFactory?.active())return shipmentRows();if(cavernRefs.has(s.w))return [{label:'Cavern entrance',run:()=>{s={...s,x:cavern.center(3),z:3};stopInput();save()}}];if(!W.near(s))return [{label:'Approach table',run:()=>{const a=W.anchor(s);destination=[a.x||0,(a.z||0)+1.05]}}];const role=W.layer(s).role;if(role==='breed')return [{label:'Spread '+Math.round(spread*100)+'%  − / +',run:(fraction)=>{const input=$('spread');input.value=Math.max(+input.min,Math.min(+input.max,+input.value+(fraction<.5?-5:5)));input.oninput({target:input});say('Mutation spread '+input.value+'% · next brood')}},...(draft?[{label:'Candidate '+['A','B','C','D'][draft.selected],run:()=>{draft.selected=(draft.selected+1)%4;refresh()}},{label:'Breed again',run:()=>$('again').click()},{label:'Adopt selected',run:()=>$('adopt').click()},{label:'Discard draft',run:()=>$('cancel').click()}]:[{label:'Breed table',run:()=>$('breed').click()}])];if(role==='verify')return [{label:'Manufacture',run:()=>$('verify').click()},{label:'Export receipt',run:()=>$('export').click()},...shipmentRows()];return [{label:W.anchor(s).name,run:()=>say('Shared object · '+W.identity(s))}]}
 let serviceOpen=false;
 function serviceRows(){return [{label:'Camera: '+camMode,run:()=>selectCamera(cameraModes[(cameraModes.indexOf(camMode)+1)%cameraModes.length])},{label:'Body: '+bodyName(),run:cycleBody},{label:'Headquarters',run:()=>location.href=document.querySelector('header a').href},...(location.hostname==='wrkman-crypto.github.io'?[{label:'Open live Rift',run:()=>$('liveRift').click()}]:[]),{label:'Lab status',run:()=>say(buildStatus()+' · '+$('metrics').textContent+' · '+$('phases').textContent)},{label:'Active save',run:activeInfo},{label:'Environment status',run:()=>say(landscapeWorlds.size+' landscapes · '+landscapeMeshes.size+' loaded · '+perceptionRefs.size+' looks · '+worldPerception.size+' loaded · '+activeStatus)},{label:'Spatial status',run:()=>say(composition.instances.length+' instances · '+spatial.atWorld(composition,s.w).length+' here · '+composition.instances.filter(i=>!imports.some(r=>r.id===i.artifactId)).length+' missing artifacts · '+activeStatus)},{label:'Storage check',run:storageDiagnostics},{label:'Sort rocks',run:showInventory},{label:'Archive Red/Wave',run:archiveRocks},{label:'Reopen archive',run:inspectArchive},{label:'Export archive',run:exportArchive},{label:'Archive record',run:showArchiveRecord},{label:'Next record',run:nextArchiveRecord},{label:'Restore missing',run:restoreArchiveRecord},{label:'Reset lab',run:()=>$('reset').click()}]}
 function abilityPaint(ctx){paintSelection(ctx);paintHandles(ctx);paintJoystick(ctx);const {x,y,w,h}=abilityLayout();
 ctx.save();ctx.font='600 11px monospace';ctx.textBaseline='middle';ctx.textAlign='left';const stamp='FORM '+BUILD;const sw=Math.min(x-16,ctx.measureText(stamp).width+14);if(sw>0){ctx.fillStyle='#17282e';ctx.fillRect(10,51,sw,18);ctx.fillStyle='#e9e5d6';ctx.fillText(stamp,17,60,Math.max(1,sw-14))}ctx.restore();
 function item(label,yy,active,split=false,rect={x,y:yy,w,h}){const {x,w,h}=rect;yy=rect.y;ctx.fillStyle=active?'#40594f':'#17282e';ctx.strokeStyle=active?'#b7d6ba':'#46565a';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(x,yy,w,h,8);ctx.fill();ctx.stroke();ctx.fillStyle='#e9e5d6';ctx.font='600 15px system-ui';ctx.textBaseline='middle';if(split){ctx.textAlign='center';ctx.fillText('−',x+w*.25,yy+h/2);ctx.fillText('+',x+w*.75,yy+h/2);ctx.beginPath();ctx.moveTo(x+w/2,yy+4);ctx.lineTo(x+w/2,yy+h-4);ctx.stroke();ctx.textAlign='left'}else ctx.fillText(label,x+12,yy+h/2,w-24)}
 if(canvasNotice&&performance.now()<noticeUntil){const nw=Math.max(100,Math.min(300,canvas.clientWidth-178)),nx=12,ny=72;ctx.font='500 13px system-ui';ctx.textBaseline='middle';const words=canvasNotice.split(/\s+/),lines=[];let line='';for(const word of words){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>nw-24){lines.push(line);line=word}else line=next}if(line)lines.push(line);const nh=16+lines.length*18;ctx.fillStyle='#17282e';ctx.strokeStyle='#46565a';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(nx,ny,nw,nh,8);ctx.fill();ctx.stroke();ctx.fillStyle='#e9e5d6';lines.forEach((l,i)=>ctx.fillText(l,nx+12,ny+17+i*18,nw-24))}
 item(serviceOpen?'Rift ▴':'Rift ▾',12,false);
 if(serviceOpen){serviceRows().forEach((row,i)=>item(row.label,y+i*(h+3),false));return}
 item(equipped+(abilityOpen?'  ▴':'  ▾'),y,true);
 if(abilityOpen)abilityNames.forEach((name,i)=>item(name,y+h+4+i*(h+3),name===equipped));
 else if(equipped==='Transform'){transformRows().forEach((row,i)=>{const r=transformRects()[i],{x,y:yy,w,h}=r;if(!row.segments){item(row.label,yy,row.active,row.split,r);return}
   row.segments.forEach((label,j)=>{const sw=w/3,sx=x+j*sw;ctx.fillStyle=j===row.selected?'#40594f':'#17282e';ctx.strokeStyle=j===row.selected?'#b7d6ba':'#46565a';ctx.lineWidth=1;ctx.beginPath();ctx.roundRect(sx,yy,sw,h,5);ctx.fill();ctx.stroke();ctx.fillStyle='#e9e5d6';ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,sx+sw/2,yy+h/2,sw-4)});ctx.textAlign='left'})}
 else if(equipped==='Build'){buildRows().forEach((row,i)=>item(row.label,y+h+4+i*(h+3),false))}
 else if(equipped==='Interact'){interactRows().forEach((row,i)=>item(row.label,y+h+4+i*(h+3),false))}
 else if(equipped==='Portal'){portalRows().forEach((row,i)=>item(row.label,y+h+4+i*(h+3),false))}
 else if(equipped==='Throw'){item('Power '+(+$('cargoSpeed').value).toFixed(1)+' m/s',y+h+4,false);item('− 0.5     |     + 0.5',y+2*(h+4),false);item('Tap to launch',y+3*(h+4),false)}
 else if(equipped==='Grab'){item('Make cube',y+h+4,false);item('Release cube',y+2*(h+4),false)}
 else if(equipped==='Phase'){item('Choose W '+(phaseOpen?'▴':'▾'),y+h+4,false);if(phaseOpen)phaseRows().forEach((row,i)=>item(row.label,y+2*(h+4)+i*(h+3),row.active))}
 }
 function abilityTap(px,py){const {x,y,w,h}=abilityLayout(),xx=px*canvas.clientWidth,yy=py*canvas.clientHeight,inside=xx>=x&&xx<=x+w;
 if(inside&&yy>=12&&yy<=12+h){serviceOpen=!serviceOpen;abilityOpen=false;phaseOpen=false;dirty=true;return true}
 if(serviceOpen){const d=yy-y,i=Math.floor(d/(h+3)),rows=serviceRows();serviceOpen=false;if(inside&&d>=0&&i<rows.length&&d%(h+3)<h)rows[i].run();dirty=true;return true}
 if(inside&&yy>=y&&yy<=y+h){abilityOpen=!abilityOpen;phaseOpen=false;portalOpen=false;dirty=true;return true}
 if(abilityOpen){const d=yy-y-h-4,i=Math.floor(d/(h+3));if(inside&&d>=0&&i<abilityNames.length&&d%(h+3)<h){equipped=abilityNames[i];if(equipped==='Transform')stopInput();phaseOpen=equipped==='Phase';phasePage=0}abilityOpen=false;dirty=true;return true}
 if(equipped==='Transform'){const rects=transformRects(),i=rects.findIndex(r=>xx>=r.x&&xx<=r.x+r.w&&yy>=r.y&&yy<=r.y+r.h);if(i>=0){const r=rects[i];transformRows()[i].run((xx-r.x)/r.w);dirty=true;return true}}
 if(equipped==='Build'&&inside){const d=yy-y-h-4,i=Math.floor(d/(h+3)),rows=buildRows();if(d>=0&&i<rows.length&&d%(h+3)<h){rows[i].run();dirty=true;return true}}
 if(equipped==='Interact'&&inside){const d=yy-y-h-4,i=Math.floor(d/(h+3)),rows=interactRows();if(d>=0&&i<rows.length&&d%(h+3)<h){rows[i].run((xx-x)/w);dirty=true;return true}}
 if(equipped==='Portal'&&inside){const d=yy-y-h-4,i=Math.floor(d/(h+3)),rows=portalRows();if(d>=0&&i<rows.length&&d%(h+3)<h){rows[i].run();dirty=true;return true}}
 if(equipped==='Throw'&&inside){const d=yy-y-h-4,i=Math.floor(d/(h+3));if(d>=0&&i<3&&d%(h+3)<h){if(i===1){const input=$('cargoSpeed');input.value=Math.max(+input.min,Math.min(+input.max,+input.value+(xx<x+w/2?-.5:.5)));input.oninput();dirty=true}return true}}
 if(equipped==='Grab'&&inside){if(yy>=y+h+4&&yy<=y+2*h+4){$('cargoSpawn').click();dirty=true;return true}if(yy>=y+2*(h+4)&&yy<=y+2*(h+4)+h){$('cargoDrop').click();dirty=true;return true}}
 if(equipped==='Phase'&&inside&&yy>=y+h+4&&yy<=y+2*h+4){phaseOpen=!phaseOpen;dirty=true;return true}
 if(phaseOpen){const d=yy-y-2*(h+4),i=Math.floor(d/(h+3)),rows=phaseRows();phaseOpen=false;if(inside&&d>=0&&i<rows.length&&d%(h+3)<h)rows[i].run();dirty=true;return true}
 return false}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(abilityOpen||phaseOpen)){abilityOpen=false;phaseOpen=false;dirty=true}});

canvas.onpointerup=e=>{if(skipTap.delete(e.pointerId))return;if(!R)return;const b=canvas.getBoundingClientRect();if(abilityTap((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height))return;if(window.RiftFactory?.active()){window.RiftFactory.hit(R,(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);dirty=true;return}const px=(e.clientX-b.left)/b.width,py=(e.clientY-b.top)/b.height;if(equipped==='Transform'){pickPlaced(px,py);return}if(equipped==='Grab'||equipped==='Throw'||equipped==='Portal'){window.RiftPortalUI?.tap(px,py,equipped.toLowerCase());return}if(equipped!=='Move'&&equipped!=='Phase'&&equipped!=='Interact'&&window.RiftPortalUI?.tap(px,py))return;if(equipped==='Phase')return;const p=R.ground(px,py);if(!p)return;const [x,z]=p;if(equipped==='Interact'&&draft&&z<-1.65&&x>-3.8&&x<3.8){draft.selected=Math.max(0,Math.min(3,Math.round((x+2.85)/1.9)));refresh();dirty=true;return}if(cavernRefs.has(s.w)){if(cavern.allowed(x,z))destination=[x,z]}else destination=[Math.max(-3.48,Math.min(3.48,x)),Math.max(-2.72,Math.min(2.72,z))]};
function camera(w,h){return FormCamera.riftCamera(camMode,yaw,pitch,s.x,s.z,w,h)}
function drawPlaced(w,pickIds){
 for(const o of spatial.atWorld(composition,w)){const record=imports.find(r=>r.id===o.artifactId);if(record){try{R.draw(importModel(record),o,0,pickIds?.get(o.id)||0)}catch(e){/* Preserve unresolved instance; report via spatial status. */}}}
}
function drawWorld(w,player=true,pick=false,pickIds=null){
 const c=cavernMeshes.get(w);if(c){for(const o of c.instances)R.draw(c.mesh,o);drawPlaced(w,pickIds);if(player&&w===s.w&&camMode!=='First person')R.draw(parts.avatar,{x:s.x,z:s.z,angle:s.heading});return}
 const landscape=landscapeMeshes.get(w);if(landscape){for(const i of landscape.instances)R.draw(i.mesh,i.o);drawPlaced(w,pickIds);return}
 if(w===0){R.draw(rooms.floor);R.draw(rooms.back);R.draw(rooms.side);for(const o of decor.slice(0,2))R.draw(model(o.asset),o)}
 else if(w===1){R.draw(parts.workfloor);R.draw(parts.workwall);if(w===s.w&&draft)for(let i=0;i<4;i++){const o={x:-2.85+i*1.9,z:-2.3,scale:.56,y:.17};const m=model(draft.candidates[i]);if(i===draft.selected&&!pick)R.draw(parts.receipt,{x:o.x,z:-1.7,scale:.65});R.draw(m,o)}}
 else if(w===2){R.draw(parts.factoryfloor);R.draw(parts.machinery);R.draw(parts.pedestal,{y:-.18});if(s.receipt)R.draw(parts.receipt,{x:2.9,y:1.3,z:-2.05})}
 else{R.draw(rooms.yard);for(const o of decor.slice(2))R.draw(model(o.asset),o)}
 drawPlaced(w,pickIds);
 const a=W.anchor(s),m=model(a);if(!pick)R.shadow(m,a,true);R.draw(m,a);
 if(player&&!(w===s.w&&camMode==='First person')){const p={x:s.x,z:s.z,angle:s.heading,y:Math.abs(Math.sin(walkTime))*0.025};if(!pick)R.shadow(parts.avatar,p);R.draw(parts.avatar,p)}
}
function applyWorldPerception(id,w,h,cam,look,paint,frustum=null){try{R.perceive(worldPerception.get(id),w,h,cam,look,paint,frustum)}catch(e){say('Perception: '+e.message);worldPerception.delete(id)}}
window.applyWorldPerception=applyWorldPerception;
function render(){const t=performance.now(),[w,h]=R.resize(),l=W.layer(s),viewCam=sceneCamera(w,h);if(s.w===2&&window.RiftFactory?.active()){window.RiftPortalUI?.hideLabels();const n=window.RiftFactory.draw(R,w,h,parts);R.overlay(abilityPaint);$('metrics').textContent=n.tris.toLocaleString()+' tris · '+n.calls+' draws · '+(performance.now()-t).toFixed(1)+' ms CPU';return}
 window.RiftPortalUI?.previews(viewCam);R.clear(w,h);R.view(0,0,w,h,viewCam,l.look);drawWorld(s.w);applyWorldPerception(s.w,w,h,viewCam,l.look,()=>drawWorld(s.w));window.RiftPortalUI?.draw(s.w);const n=R.finish();R.overlay(abilityPaint);$('metrics').textContent=n.tris.toLocaleString()+' tris · '+n.calls+' draws · '+(performance.now()-t).toFixed(1)+' ms CPU'}
function frame(now){if(canvasNotice&&now>=noticeUntil){canvasNotice='';dirty=true}const dt=Math.min(.04,(now-last)/1000||0);last=now;let dx=0,dz=0;
 if(window.RiftFactory?.active()){stopInput()}
 if(handleDrag){if(dirty){dirty=false;try{render()}catch(e){say('Render error: '+e.message)}}requestAnimationFrame(frame);return}
 if(stick.id!==null){[dx,dz]=FormCamera.movement(stick.x,stick.z,yaw)}else if(keys.size){for(const k of keys){const [x,z]={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[k];const [mx,mz]=FormCamera.movement(x,z,yaw);dx+=mx;dz+=mz}}
 else if(destination){dx=destination[0]-s.x;dz=destination[1]-s.z;if(Math.hypot(dx,dz)<.06){destination=null;dx=dz=0}}
 const len=Math.hypot(dx,dz);if(bodyIndex>=0&&!destination){const prev=s;s=bodyModule.step(s,bodyVelocity,dx,dz,dt,bodyChoices()[bodyIndex],moveWorld);const moved=Math.hypot(s.x-prev.x,s.z-prev.z);if(moved){window.RiftPortalUI?.crossPlayer(prev,s);walkTime+=dt*14;dirty=true;updateCoords();if(W.near(s)!==wasNear)refresh();if(now-saveAt>500){save();saveAt=now}}}else if(len){bodyVelocity.fill(0);const speed=stick.id!==null?2.5*dt*Math.min(1,len):Math.min(2.7*dt,keys.size?Infinity:len),prev=s;s=moveWorld(s,s.x+dx/len*speed,s.z+dz/len*speed);const moved=Math.hypot(s.x-prev.x,s.z-prev.z);if(moved)window.RiftPortalUI?.crossPlayer(prev,s);if(moved<.0001&&!keys.size)destination=null;if(moved){walkTime+=dt*14;dirty=true;updateCoords();if(W.near(s)!==wasNear)refresh();if(now-saveAt>500){save();saveAt=now}}}
 window.RiftPortalUI?.tick(dt);
 if(dirty){dirty=false;try{render()}catch(e){say('Render error: '+e.message);return}}requestAnimationFrame(frame)
}
async function startRift(){try{document.querySelector('.stage').inert=true;await loadActive();window.bootTrace?.('creating renderer');R=PortalRender.Renderer(canvas);rooms=Object.fromEntries(Object.entries(PortalRender.roomModels(FORM.studio)).map(([k,v])=>[k,R.parse(v)]));parts=Object.fromEntries(Object.entries(WModels(FORM.studio)).map(([k,v])=>[k,R.parse(v)]));window.bootTrace?.('loading shelf');await refreshImports();window.bootTrace?.('restoring environments');await restoreEnvironments();window.bootTrace?.('starting frame');worldNav();refresh();save();new ResizeObserver(()=>dirty=true).observe(canvas);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();say('Graphics context lost. Reload to restore local save.')});document.querySelector('.stage').inert=false;stopInput();requestAnimationFrame(frame);document.getElementById('bootTrace')?.remove()}catch(e){activeStatus=e.message;document.querySelector('.stage').inert=false;const error=document.createElement('div');error.style.cssText='position:fixed;inset:20% 8% auto;z-index:100;background:#242c30;color:#fff;padding:20px;white-space:pre-wrap;overflow-wrap:anywhere';error.textContent='FORM '+BUILD+' startup error: '+e.name+': '+e.message;document.body.appendChild(error);say('Startup error: '+e.message);$('phases').textContent='Startup error: '+e.message}}
startRift();

window.RiftRuntime={invalidate(){dirty=true},refresh(){refresh();dirty=true},renderer:()=>R};



