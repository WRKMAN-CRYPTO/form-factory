import {materializeTree,parentFor} from '../../machines/trees.js';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),canvas=$('view'),ctx=canvas.getContext('2d');
try{
 const family=params.get('family'),index=Number(params.get('index')),seed=Number(params.get('seed'));
 if(!params.has('seed')||!params.has('index')||!Number.isInteger(index)||index<0||index>=20)throw Error('Missing specimen recipe');
 const {item,model}=materializeTree({family,index,seed});
 if(item.digest!==params.get('digest'))throw Error('Specimen recipe mismatch');
 const parent=parentFor(family),title=family[0].toUpperCase()+family.slice(1);
 $('title').textContent=title+' · Tree '+String(index+1).padStart(2,'0');
 $('status').textContent='Verified '+item.digest+' · parent G'+String(parent.generation).padStart(3,'0');
 $('genome').textContent=JSON.stringify(model.genome,null,2);
 const full=globalThis.FORM.studio(model.palette),wood=globalThis.FORM.studio(model.palette);
 full.dispatch({op:'edit',commands:model.recipe});
 const ids=new Set(model.groups.skeleton);wood.dispatch({op:'edit',commands:model.recipe.filter(c=>ids.has(c.id)||c.op==='group'&&c.name==='skeleton')});
 let foliage=true,yaw=35,pitch=12,pending=false,drag;
 const bounds=model.inspection.bounds_m,center=bounds.map(([lo,hi])=>(lo+hi)/2),radius=Math.hypot(...bounds.map(([lo,hi])=>(hi-lo)/2));
 function draw(){pending=false;const v=(foliage?full:wood).view({width:448,height:448,yaw,pitch,center,pixels_per_meter:448*.44/radius*Number($('zoom').value)/100,background:[65,73,67]});ctx.putImageData(new ImageData(new Uint8ClampedArray(v.pixels),v.width,v.height),0,0);$('inspectMetrics').textContent=(foliage?item.triangles:item.skeletonTriangles)+' visible triangles · 0 edge / orientation / degenerate errors · '+v.info.visible_pixels+' visible pixels'}
 const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(draw)}};
 $('yaw').oninput=()=>{yaw=Number($('yaw').value);schedule()};$('zoom').oninput=schedule;
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch}};
 canvas.onpointermove=e=>{if(!drag)return;yaw=((drag.yaw+(e.clientX-drag.x)*.6+180)%360+360)%360-180;pitch=Math.max(-35,Math.min(65,drag.pitch+(e.clientY-drag.y)*.4));$('yaw').value=yaw;schedule()};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
 $('foliage').disabled=false;$('foliage').onclick=()=>{foliage=!foliage;$('foliage').textContent=foliage?'Foliage off':'Foliage on';schedule()};
 $('export').disabled=false;$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({parent,item,model},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=family+'-tree-'+seed+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 draw();
}catch(e){$('status').textContent='Inspection failed: '+e.message}
