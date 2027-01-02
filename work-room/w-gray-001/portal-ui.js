// The Rift's placement and cargo interaction layer. The ledger stays read-only.
(function(){
'use strict';
const L=RiftLinks,F=FormPortalPhysics,KEY='form-rift-portals-v1';
let crossingArmed=true,crossingWorld=null;let data=L.empty(),draftLink=null,selected=null,holding=null,pending=null,acc=0,lastSave=0,changed=false,frames={},cube=null,targets=new Map(),lastCross='',aim=false;
const anchor=()=>W.anchor(s).genome,worldIds=()=>W.worlds(s).map(w=>w.w);
function restore(raw){if(raw===undefined){const legacy=localStorage.getItem(KEY);raw=legacy===null?L.empty():JSON.parse(legacy)}data=L.normalize(JSON.parse(JSON.stringify(raw)),worldIds(),{width:0,depth:0});for(const b of data.bodies)if(b.p[1]>F.extents(b)[1]+.035)F.wake(b);stats();dirty=true}
const windowShape=e=>{if(e.type!=='view-only')return e;const l=data.links.find(l=>l.id===e.link),p=e.id.endsWith('b')?l.b:l.a,q=p.window||{};const n=(k,d,min,max)=>Number.isFinite(q[k])?Math.max(min,Math.min(max,q[k])):d;const optical=q.optical===true;return {...e,optical,x:e.x+n('dx',0,-2,2),z:e.z+n('dz',0,-2,2),y:n('y',e.y,.3,4),width:n('width',e.width,optical?.005:.4,4),height:n('height',e.height,optical?.005:.3,3),angle:n('angle',0,-360,360),zoom:n('zoom',4.5,1,12),viewYaw:n('viewYaw',.32,-6.3,6.3),viewPitch:n('viewPitch',.68,-.4,1.45),viewX:n('viewX',0,-100,100),viewY:n('viewY',0,-30,30),viewZ:n('viewZ',0,-100,100)}};
const here=()=>L.endpoints(data).filter(e=>e.w===s.w).map(windowShape),getBody=id=>data.bodies.find(b=>b.id===id);
function store(){if(activeReady)save()} 
function stats(msg){$('portalStats').textContent=data.links.length+' links · '+data.bodies.length+' cargo · '+data.crossings+' crossings'+(lastCross?' · '+lastCross:'');$('cargoDrop').disabled=holding===null;$('cargoAim').disabled=holding===null;$('cargoAim').setAttribute('aria-pressed',aim);$('cargoSpawn').disabled=data.bodies.length>=L.MAXBODY;$('portalCreate').disabled=!!draftLink||data.links.length>=L.MAX;$('portalCancel').hidden=!draftLink;$('portalRemove').hidden=selected===null;$('portalMode').textContent=draftLink?(draftLink.a?'Choose destination in another W · then tap floor':'Tap floor for the first opening'):'No placement active';if(msg){$('portalHelp').textContent=msg;say(msg)}}
function build(type){const palette={dark:'#16252b',gold:'#e1b469',teal:'#74cec7',violet:'#b297e2',wood:'#8d6542'};const cmds=[];let i=0;const box=(mat,x,y,z,w,h,d)=>cmds.push({op:'box',id:'p'+(++i),material:mat,center:[x,y,z],size:[w,h,d]});
 if(type==='cube'){box('wood',0,0,0,.50,.50,.50);for(const x of [-.21,.21])for(const z of [-.25,.25])box('gold',x,0,z,.055,.51,.017)}
 else if(type==='optical'){for(const x of [-.525,.525])box('dark',x,0,0,.05,1.1,.04);for(const y of [-.525,.525])box('teal',0,y,0,1,.05,.04)}
 else{const d=L.dims(type==='exit-only'?'one-way':type),mat=type==='view-only'?'teal':type==='two-way'?'violet':'gold';for(const x of [-d.width/2-.065,d.width/2+.065]){box('dark',x,d.y,0,.16,d.height+.18,.18);box(mat,x,d.y,.10,.07,d.height+.11,.04)}for(const y of [d.y-d.height/2-.055,d.y+d.height/2+.055]){box('dark',0,y,0,d.width+.31,.15,.18);box(mat,0,y,.10,d.width+.18,.06,.04)}if(type!=='two-way')for(const x of [-d.width/2-.065,d.width/2+.065])box('dark',x,(d.y-d.height/2)/2,0,.13,d.y-d.height/2,.16)}
 const e=FORM.studio(palette);e.dispatch({op:'edit',commands:cmds});return R.parse({obj:e.dispatch({op:'export'}).obj,palette,inspection:e.dispatch({op:'inspect'})})}
function init(){if(cube)return;cube=build('cube');for(const t of ['one-way','two-way','view-only','exit-only','optical'])frames[t]=build(t)}
function cargo(w,pick=false){for(const b of data.bodies)if(b.w===w){const o={x:b.p[0],y:b.p[1],z:b.p[2],q:b.q,pivot:[0,0,0]};if(!pick)R.shadow(cube,o,b.id===holding);R.draw(cube,o,0,pick?100000+b.id:0)}}
function destinationCamera(e){const base=window.riftLandscapeCamera(e.to,{center:[0,.55,-.1],yaw:.32,pitch:.68,scale:4.5});if(e.type!=='view-only')return base;return {...base,center:base.center.map((v,i)=>v+[e.viewX,e.viewY,e.viewZ][i]),yaw:e.viewYaw,pitch:e.viewPitch,scale:base.scale*e.zoom/4.5}}
function preview(viewCam){init();$('portalToggle').hidden=false;const all=L.endpoints(data).map(windowShape),visible=all.filter(e=>e.w===s.w),keep=new Set(visible.map(e=>e.id));for(const [id,t] of targets)if(!keep.has(id)){R.releaseTarget(t);targets.delete(id)}
 for(const e of visible){
  const exit=all.find(b=>b.link===e.link&&b.id!==e.id),opt=riftOptics.opticalView(e,exit,viewCam);
  const [tw,th]=opt?[256,256]:riftOptics.monitorSize(e);
  let t=targets.get(e.id);if(t&&(t.w!==tw||t.h!==th)){R.releaseTarget(t);targets.delete(e.id);t=null}
  if(!t){t=R.target(tw,th);targets.set(e.id,t)}
  const look=W.worlds(s).find(w=>w.w===e.to).look,cam=destinationCamera(e),paint=()=>{drawWorld(e.to,false);cargo(e.to)};
  R.bindTarget(t);R.clear(t.w,t.h);
  if(opt)R.offAxisView(0,0,t.w,t.h,opt.frustum,look);else R.view(0,0,t.w,t.h,cam,look);
  paint();window.applyWorldPerception?.(e.to,t.w,t.h,cam,look,paint,opt?.frustum);
  t.back=!!opt?.back;R.finish()
 }R.bindTarget(null)}
function draw(w,pick=false){init();cargo(w,pick);const labels=$('portalLabels');if(!pick){labels.replaceChildren();if(draftLink?.a?.w===w)R.draw(frames[draftLink.type],{x:draftLink.a.x,z:draftLink.a.z})}
 for(const e of L.endpoints(data).filter(e=>e.w===w).map(windowShape)){
  const id=100+e.link*2+(e.id.endsWith('b')?1:0),t=targets.get(e.id),d=L.dims(e.type),sy=e.height/d.height;
  if(e.optical){const width=pick?Math.max(.15,e.width):e.width,height=pick?Math.max(.15,e.height):e.height;R.draw(frames.optical,{x:e.x,z:e.z,y:e.y,angle:e.angle,size:[width,height,Math.min(width,height)]},0,pick?id:0);
   if(pick||t)R.aperture(t,{...e,width,height,offset:0,angle:e.angle+(t?.back?180:0)},pick?id:0)
  }else{R.draw(frames[e.type],{x:e.x,z:e.z,y:e.y-d.y*sy,angle:e.angle||0,size:[e.width/d.width,sy,1]},0,pick?id:0);if(pick||t)R.aperture(t,e,pick?id:0)}
  if(!pick){const p=R.project(e.x,e.y+e.height/2+.24,e.z),tag=document.createElement('span');tag.className='portalTag';tag.style.left=p[0]*100+'%';tag.style.top=p[1]*100+'%';tag.textContent=(selected===e.link?'◆ ':'')+(e.optical?'◇':e.type==='two-way'?'↔':e.type==='view-only'?'◉':e.type==='exit-only'?'←':'→')+' W'+e.to;labels.append(tag)}
 }}
function selectedWindow(){const e=here().find(e=>e.link===selected&&e.type==='view-only');if(!e)return null;const l=data.links.find(l=>l.id===e.link),p=e.id.endsWith('b')?l.b:l.a;return {e,p}}
function toggleOptical(){const r=selectedWindow();if(!r)return;r.p.window??={};r.p.window.optical=!r.e.optical;store();dirty=true;stats(r.p.window.optical?'Optical view · use a perspective camera':'Framed view restored')}
function keyhole(){const r=selectedWindow();if(!r)return;r.p.window??={};Object.assign(r.p.window,{optical:true,width:.025,height:.05,y:1.55});store();dirty=true;stats('Keyhole · 25 × 50 mm · first person')}
function updateHeld(){const b=getBody(holding);if(!b)return;const h=s.heading*Math.PI/180;b.p=[s.x+.38*Math.sin(h),.94,s.z+.38*Math.cos(h)];b.v=[0,0,0];b.omega=[0,0,0];b.sleep=true}
function drop(){const b=getBody(holding);if(!b)return;updateHeld();holding=null;aim=false;F.launch(b,[0,0,0],[0,0,0]);changed=true;store();stats('Cube released.')}
function action(e){selected=e.link;stats();if(e.type==='view-only'){stats('View-only: you can see W'+e.to+', but nothing crosses.');return}if(e.type==='exit-only'){stats('One-way outlet. It does not send cargo back.');return}
 if(e.type==='one-way'&&holding===null){stats('Pick up a cargo cube first.');return}
 if(holding!==null&&(e.type==='one-way'||e.type==='two-way'&&aim)){const b=getBody(holding);L.throwAt(b,e,[s.x,.94,s.z],+$('cargoSpeed').value);holding=null;aim=false;changed=true;store();stats('Cube launched toward W'+e.to+'.');return}
 if(e.type==='two-way'){const b=getBody(holding);if(!window.riftPortalTraverse(e))return;if(b){b.w=s.w;b.q=F.mul([0,1,0,0],b.q);updateHeld()}crossingArmed=false;crossingWorld=s.w;store();stats('Passed through the door.');return}}
function approach(x,z,fn){pending={x,z,fn};destination=[x,z];if(Math.hypot(s.x-x,s.z-z)<.12){pending=null;destination=null;fn()}}
function use(e){if(e.type==='view-only'||e.type==='exit-only'){action(e);return}if(e.type==='two-way'&&holding===null&&!aim){action(e);return}const p=window.riftPortalApproach?.(e);if(!p){stats('Portal entry blocked; place it on walkable floor.');return}approach(p.x,p.z,()=>{try{action(e)}catch(err){stats(err.message)}})}
function crossPlayer(previous,current){if(!window.riftPortalTraverse||!thresholdReady())return;const entries=here(),entry=window.riftPortalDetect(previous,current,entries,crossingArmed);if(entry){if(window.riftPortalTraverse(entry,true)){crossingArmed=false;crossingWorld=s.w;pending=null;destination=null;store()}}else if(!crossingArmed&&crossingWorld===s.w&&entries.every(e=>e.type!=='two-way'||Math.hypot(s.x-e.x,s.z-e.z)>.85)){crossingArmed=true}}
function thresholdReady(){return typeof window.riftPortalDetect==='function'}
function tap(px,py,mode='legacy'){if(draftLink&&(mode==='grab'||mode==='throw'))return true;if(draftLink){const g=R.ground(px,py);if(!g)return true;try{const p=L.endpoint(s.w,...g);L.validPlace(data,p,anchor());if(!draftLink.a){draftLink.a=p;stats('Source placed in W'+s.w+'. Phase or open a new W, then tap destination floor.')}else{const link=L.add(data,draftLink.type,draftLink.a,p,anchor());selected=link.id;draftLink=null;store();stats('Portal pair built. Tap its frame to interact.')}dirty=true}catch(e){stats(e.message)}return true}
 const [w,h]=R.resize();R.clear(w,h);R.view(0,0,w,h,camera(w,h),W.layer(s).look,true);drawWorld(s.w,true,true);draw(s.w,true);const id=R.read(px,py);R.finish();dirty=true;
 if(mode==='throw'){
 const b=getBody(holding);if(!b){stats('Grab a cube first.');return true}
 const e=here().find(e=>100+e.link*2+(e.id.endsWith('b')?1:0)===id);
 const speed=+$('cargoSpeed').value;updateHeld();
 if(e&&(e.type==='one-way'||e.type==='two-way')){L.throwAt(b,e,[s.x,.94,s.z],speed)}
 else{const g=R.ground(px,py);if(!g)return true;const dx=g[0]-b.p[0],dz=g[1]-b.p[2],len=Math.hypot(dx,dz);if(len<.12){stats('Aim farther away.');return true}F.launch(b,[dx/len*speed,1.2,dz/len*speed],[0,3,0])}
 holding=null;aim=false;pending=null;destination=null;changed=true;store();stats('Cube launched.');return true
 }
 if(mode==='portal'&&id>=100000)return true;
 if(id>=100000){const b=getBody(id-100000);if(!b||b.w!==s.w)return true;if(holding!==null){stats('Release the held cube first.');return true}approach(F.clamp(b.p[0]+.35,-3.48,3.48),F.clamp(b.p[2]+.45,-2.72,2.72),()=>{if(b.w!==s.w||Math.hypot(s.x-b.p[0],s.z-b.p[2])>1){stats('Cube moved out of reach.');return}holding=b.id;updateHeld();stats('Holding cube #'+b.id+'. Tap a chute to throw, or a door to carry it.');changed=true});return true}
 if(mode==='grab'||mode==='portal'&&id>=100000)return true;
 if(id>=100){const e=here().find(e=>100+e.link*2+(e.id.endsWith('b')?1:0)===id);if(!e)return true;selected=e.link;$('portalPanel').hidden=false;stats();if(mode==='portal'){stats(e.type+' · W'+s.w+' to W'+e.to+' · Use portal to traverse, or walk through a two-way door.');return true}if(e.type==='view-only'||e.type==='exit-only'){action(e);return true}use(e);return true}pending=null;return false}
 function tick(dt){if(!R)return;if(window.RiftFactory?.active()){pending=null;}if(pending){if(Math.hypot(s.x-pending.x,s.z-pending.z)<.12){const fn=pending.fn;pending=null;destination=null;fn();dirty=true}else if(!destination){pending=null;stats('Walk around the obstruction and try again.')}}if(holding!==null){const b=getBody(holding),old=b.p.join(',');updateHeld();if(old!==b.p.join(','))dirty=true}if(data.bodies.some(b=>!b.sleep&&b.id!==holding)){acc+=dt;while(acc>=F.STEP){acc-=F.STEP;for(const ev of F.step(data.bodies,holding,L.endpoints(data)))if(ev.type==='cross'){data.crossings++;lastCross=ev.speedIn.toFixed(2)+' → '+ev.speedOut.toFixed(2)+' m/s';stats('Cube #'+ev.id+' crossed to W'+ev.to+'.')}}dirty=true;changed=true}else acc=0;if(changed&&performance.now()-lastSave>600){store();lastSave=performance.now();changed=false}}
 $('portalToggle').onclick=()=>{$('portalPanel').hidden=!$('portalPanel').hidden;stats()};
 $('portalCreate').onclick=()=>{if(window.RiftFactory?.active()){stats('Close shipment inspection first.');return}draftLink={type:$('portalType').value,a:null};selected=null;pending=null;destination=null;stats('Tap open floor for the first portal. Both openings face the front of the room.');dirty=true};
 $('portalCancel').onclick=()=>{draftLink=null;stats('Placement cancelled.');dirty=true};
 $('portalRemove').onclick=()=>{if(selected===null||!confirm('Remove both openings of this portal pair? Cargo stays where it is.'))return;data.links=data.links.filter(l=>l.id!==selected);selected=null;store();stats('Portal pair removed.');dirty=true};
 $('cargoSpawn').onclick=()=>{try{if(window.RiftFactory?.active())throw Error('Close shipment inspection first.');if(holding!==null)throw Error('Release the held cube first.');const b=L.spawn(data,s.w,s.x,s.z);holding=b.id;updateHeld();store();stats('Made cube #'+b.id+'. Held and ready to throw.');dirty=true}catch(e){stats(e.message)}};
 $('cargoAim').onclick=()=>{aim=!aim;stats(aim?'Throw armed. Tap a physical portal.':'Carry mode. Tap a door to walk through.');};$('cargoDrop').onclick=()=>{drop();dirty=true};$('cargoSpeed').oninput=()=>{$('cargoPower').value=(+$('cargoSpeed').value).toFixed(1)+' m/s'};
 addEventListener('pagehide',()=>{if(holding!==null)drop();store()});
 window.RiftPortalUI={restore,toggleOptical,keyhole,snapshot:()=>JSON.parse(JSON.stringify(data)),resetView(){const e=here().find(e=>e.link===selected&&e.type==='view-only');if(!e)return;const l=data.links.find(l=>l.id===e.link),p=e.id.endsWith('b')?l.b:l.a;for(const k of ['zoom','viewYaw','viewPitch','viewX','viewY','viewZ'])if(p.window)delete p.window[k];store();dirty=true;stats('View reset')},adjustWindow(k,delta){const e=here().find(e=>e.link===selected&&e.type==='view-only');if(!e)return;const l=data.links.find(l=>l.id===e.link),p=e.id.endsWith('b')?l.b:l.a;const defaults={dx:0,dz:0,y:1.34,width:1.26,height:1.12,angle:0,zoom:4.5,viewYaw:.32,viewPitch:.68,viewX:0,viewY:0,viewZ:0},limits={dx:[-2,2],dz:[-2,2],y:[.3,4],width:[e.optical?.005:.4,4],height:[e.optical?.005:.3,3],angle:[-360,360],zoom:[1,12],viewYaw:[-6.3,6.3],viewPitch:[-.4,1.45],viewX:[-100,100],viewY:[-30,30],viewZ:[-100,100]};if(!limits[k])return;p.window??={};p.window[k]=Math.max(limits[k][0],Math.min(limits[k][1],e.optical&&['width','height'].includes(k)?e[k]*Math.exp(delta):((p.window[k]??defaults[k])+delta)));store();dirty=true;stats('Window '+k+' '+p.window[k].toFixed(e.optical&&['width','height'].includes(k)?3:2))},tap,crossPlayer,selection:()=>here().find(e=>e.link===selected)||null,useSelected(){const e=here().find(e=>e.link===selected);if(!e)return;use(e)},clearSelection(){selected=null;stats();dirty=true},placement:()=>draftLink?{type:draftLink.type,source:!!draftLink.a}:null,tick,previews:preview,draw,hideLabels(){ $('portalLabels').replaceChildren();$('portalToggle').hidden=true},beforePhase(){drop();pending=null},phase(){pending=null;selected=null;crossingArmed=false;crossingWorld=s.w;stats();dirty=true},reset(){data=L.empty();draftLink=null;holding=null;pending=null;selected=null;lastCross='';aim=false;crossingArmed=true;crossingWorld=null;store();stats()}};
 stats();dirty=true;
})();

