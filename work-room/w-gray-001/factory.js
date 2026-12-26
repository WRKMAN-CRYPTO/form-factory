// The Factory origin owns the remembered operator session. Only ledger reads.
import {materializeTree,treeRecipe,parentFor} from '../../machines/trees.js';
import {same} from '../../machines/batch.js';
const $=id=>document.getElementById(id), runtime=window.RiftRuntime;
let layer=-1, summaries=[], product=null, trees=[], selected=0, mode='', angle=.25, epoch=0, pending=false, loading=false, lastPoll=0;
const status=t=>{$('ledgerStatus').textContent=t};
const nextFrame=()=>new Promise(r=>setTimeout(r,0));
async function request(command){
 const station=localStorage.getItem('form-003-station');
 if(!/^[a-f0-9]{64}$/.test(station||''))throw Object.assign(Error('Connect this device at Headquarters first.'),{status:401});
 const response=await fetch('/api/factory',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-Factory-Role':'operator','X-Station-Key':station},body:JSON.stringify({command,workerId:null}),signal:AbortSignal.timeout(12000)});
 const data=await response.json();if(!response.ok)throw Object.assign(Error(data.error||'Ledger unavailable'),{status:response.status});return data;
}
function release(){const R=runtime.renderer();for(const t of trees)R?.release(t.mesh);trees=[];product=null;mode='';selected=0;loading=false;epoch++;sync()}
function sync(){
 const active=!!mode;$('batchControls').hidden=!active;$('walkControls').hidden=active;
 $('focusTree').textContent=mode==='focus'?'Batch overview':'Inspect tree';$('orbitTree').disabled=mode!=='focus';
 $('prevTree').disabled=!active||selected===0;$('nextTree').disabled=!active||selected>=trees.length-1;
 $('inspectBatch').disabled=loading||!summaries.length;$('shipments').disabled=loading||!summaries.length;
 const t=trees[selected];$('exportTree').disabled=!t;
 if(t)$('specimenInfo').textContent='Tree '+(selected+1)+' / '+trees.length+' · '+t.item.triangles+' tris · exact digest '+t.item.digest+' · parent G'+product.artifact.parent.generation;
 runtime.invalidate();
}
async function refresh(){
 if(layer!==2||document.hidden||pending)return;pending=true;
 try{
  const {state}=await request({type:'snapshot'});lastPoll=Date.now();
  if(layer!==2)return;
  const all=state.products.filter(p=>p.artifact?.format==='tree-shipment-v1').reverse(), prev=$('shipments').value;
  summaries=all;const select=$('shipments');select.replaceChildren();
  for(const p of all){const o=document.createElement('option');o.value=p.id;o.textContent=p.count+' '+p.artifact.family+' · '+p.orderId;select.append(o)}
  if(!all.length){const o=document.createElement('option');o.textContent='No delivered trees';select.append(o)}
  if(all.some(p=>p.id===prev))select.value=prev;
  const total=all.reduce((n,p)=>n+p.count,0);status(all.length?total+' trees awaiting inspection · '+all.length+' delivered batches · '+all[0].count+' '+all[0].artifact.family+' in latest shipment.': 'Connected · no tree deliveries yet.');
  if(!all.some(p=>p.id===product?.id)&&product)release();
  $('worldDesc').textContent=total?total+' delivered trees · live ledger':'Live delivery floor';
  sync();
 }catch(e){
  if(layer!==2)return;
  if(e.status===401){summaries=[];$('shipments').replaceChildren(new Option('Connect at HQ'));release();status('Sign in at Headquarters once; this Rift uses the same remembered device.')}
  else status('Ledger unavailable · '+e.message+' · refresh to retry. Previously loaded inspection may be stale.');
 }finally{pending=false}
}
async function load(){
 const id=$('shipments').value;if(!summaries.some(p=>p.id===id)||loading)return;
 release();const token=epoch;loading=true;sync();status('Opening delivered shipment…');
 const R=runtime.renderer(),built=[];
 try{
  const response=await request({type:'product',id}),p=response.product,a=p.artifact;
  if(p.id!==id||a.format!=='tree-shipment-v1'||!same(a.parent,parentFor(a.family))||a.generator!==globalThis.Tree.VERSION||a.mutation!==.15||!Array.isArray(a.specimens)||a.specimens.length!==a.quantity||a.quantity<1||a.quantity>20)throw Error('Invalid tree manifest');
  for(let i=0;i<a.quantity;i++){
   if(token!==epoch||layer!==2)throw Error('Inspection closed');
   const {item,model}=materializeTree(treeRecipe(a,i));if(!same(item,a.specimens[i]))throw Error('Tree '+(i+1)+' does not match delivered digest');
   built.push({item,model,mesh:R.parse(model)});
   status('Rebuilding exact models · '+(i+1)+' / '+a.quantity);await nextFrame();
  }
  if(token!==epoch||layer!==2)throw Error('Inspection closed');
  product=p;trees=built;mode='grid';selected=0;angle=.25;loading=false;
  status(a.quantity+' '+a.family+' trees · '+p.orderId+' · worker '+p.workerId+' · all exact recipes matched');sync();
 }catch(e){for(const t of built)R.release(t.mesh);if(token===epoch){loading=false;status('Inspection: '+e.message);sync()}}
}
function transform(t,i,focus){const b=t.mesh.bounds,dx=b[0][1]-b[0][0],dy=b[1][1]-b[1][0],dz=b[2][1]-b[2][0],scale=(focus?2.7:1.06)/Math.max(dx,dy,dz,.001);return {x:(focus?0:(i%5-2)*1.48)-(b[0][0]+b[0][1])/2*scale,z:(focus?0:(Math.floor(i/5)-1.5)*1.30)-(b[2][0]+b[2][1])/2*scale,y:-b[1][0]*scale,scale};}
function camera(w,h){return mode==='focus'?{center:[0,1.15,0],yaw:angle,pitch:.20,scale:Math.max(1.75,1.65/(w/h))}:{center:[0,.35,0],yaw:.19,pitch:.90,scale:Math.max(3.1,4.1/(w/h))}}
function paint(R,w,h,parts,pick=false){
 R.clear(w,h);R.view(0,0,w,h,camera(w,h),'day',pick);
 if(!pick)R.draw(parts.factoryfloor);
 const items=mode==='focus'?[selected]:trees.map((_,i)=>i);
 for(const i of items){const t=trees[i],o=transform(t,i,mode==='focus');if(!pick)R.shadow(t.mesh,o,i===selected);R.draw(t.mesh,o,0,pick?i+1:0)}
 return R.finish();
}
$('ledgerRefresh').onclick=refresh;$('inspectBatch').onclick=load;
$('closeBatch').onclick=()=>{release();refresh()};$('focusTree').onclick=()=>{mode=mode==='focus'?'grid':'focus';sync()};
$('prevTree').onclick=()=>{selected=Math.max(0,selected-1);sync()};$('nextTree').onclick=()=>{selected=Math.min(trees.length-1,selected+1);sync()};
$('orbitTree').onclick=()=>{angle+=Math.PI/4;sync()};
$('exportTree').onclick=()=>{const t=trees[selected];if(!t)return;const a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify({productId:product.id,item:t.item,model:t.model},null,2)],{type:'application/json'}));a.href=u;a.download=product.id+'-tree-'+(selected+1)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)};
window.RiftFactory={active:()=>!!mode,exit:()=>{if(mode||loading)release()},layer(w){if(w===layer)return;layer=w;if(w===2){refresh()}else if(mode||loading)release()},draw:paint,hit(R,x,y){if(mode!=='grid')return;const [w,h]=R.resize();paint(R,w,h,null,true);const i=R.read(x,y)-1;if(i>=0&&i<trees.length){selected=i;sync()}runtime.invalidate()}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastPoll>15000)refresh()});setInterval(()=>{if(Date.now()-lastPoll>15000&&!mode&&!loading)refresh()},20000);
runtime.refresh();
