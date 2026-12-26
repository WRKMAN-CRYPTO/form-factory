import '../studio-001/render.js';
// Render into a detached WebGL canvas, then composite into the single visible UI canvas.
export function createPreview(){
 const canvas=document.createElement('canvas'),R=globalThis.StudioRender.Renderer(canvas),cache=new Map();
 function prepare(a){
  const palette={...a.palette},v=[];let name,triangles=0;
  for(const line of (a.mtl||'').split('\n')){const [op,...p]=line.trim().split(/\s+/);if(op==='newmtl')name=p[0];if(op==='Kd')palette[name]='#'+p.map(x=>Math.round(Math.max(0,Math.min(1,+x))*255).toString(16).padStart(2,'0')).join('')}
  for(const line of a.obj.split('\n')){const [op,...p]=line.trim().split(/\s+/);if(op==='v')v.push(p.map(Number));if(op==='f')triangles++;if(op==='usemtl'&&!palette[p[0]])palette[p[0]]='#a3afa6'}
  const bounds=v[0].map((_,i)=>[Math.min(...v.map(p=>p[i])),Math.max(...v.map(p=>p[i]))]);
  const mesh=R.parse({obj:a.obj,palette,inspection:{triangles,bounds_m:bounds}});
  const center=bounds.map(([lo,hi])=>(lo+hi)/2),radius=Math.hypot(...bounds.map(([lo,hi])=>(hi-lo)/2));
  return {mesh,center,radius};
 }
 function paint(ctx,a,x,y,w,h,angle){
  if(!cache.has(a))cache.set(a,prepare(a));const {mesh,center,radius}=cache.get(a);
  const d=Math.min(globalThis.devicePixelRatio||1,2),pw=Math.max(2,Math.round((w-8)*d)),ph=Math.max(2,Math.round((h-28)*d));
  if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
  R.clear(pw,ph);R.view(0,0,pw,ph,{center,yaw:angle,pitch:.22,scale:Math.max(.01,radius)*1.12*Math.max(1,ph/pw)},'day');R.draw(mesh);R.finish();
  ctx.drawImage(canvas,x+4,y+24,w-8,h-28);
 }
 function retain(artifacts){for(const [a,m] of cache)if(!artifacts.includes(a)){R.release(m.mesh);cache.delete(a)}}
 return {paint,retain};
}
