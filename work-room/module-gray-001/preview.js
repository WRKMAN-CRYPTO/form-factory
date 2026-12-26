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

// Landscape preview uses actual world placements; grass type IDs map to three existing founders.
 const scenes=new Map();
 function buildWorld(a,registry){
  const meshes=[],instances=[],shared=new Map(),factor=.38;
  const add=(artifact)=>{const m=prepare(artifact).mesh;meshes.push(m);return m};
  const invoke=(id,version,cap,args)=>registry.invoke(id,version,cap,args);
  try{
   const n=a.resolution,step=a.size/n,lines=[],palette={land:'#72865a',bank:'#9c9873',water:'#477b96'};
   for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)lines.push('v '+[i*step-a.size/2,a.grid[j*(n+1)+i],j*step-a.size/2].join(' '));
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i+1;lines.push('usemtl '+(a.grid[k-1]<.45?'bank':'land'),'f '+[k,k+n+1,k+1].join(' '),'f '+[k+1,k+n+1,k+n+2].join(' '))}
   const b=(n+1)**2;for(const [x,z] of [[-a.size/2,-a.size/2],[-a.size/2,a.size/2],[a.size/2,a.size/2],[a.size/2,-a.size/2]])lines.push('v '+[x,0,z].join(' '));lines.push('usemtl water','f '+[b+1,b+2,b+3].join(' '),'f '+[b+1,b+3,b+4].join(' '));
   instances.push({mesh:add({obj:lines.join('\n'),palette}),o:{scale:factor}});
   const place=(m,p)=>instances.push({mesh:m,o:{x:p.x*factor,y:p.y*factor,z:p.z*factor,scale:p.scale*factor,angle:p.angle*180/Math.PI}});
   for(const p of a.trees){const key=p.family+':'+p.variant;if(!shared.has(key)){const g=invoke('tree','tree-genome-001','founders',[p.family])[p.variant];shared.set(key,add(invoke('tree','tree-genome-001','generate',[g])))}place(shared.get(key),p)}
   for(const p of a.rocks)place(add(invoke('rock','rock-genome-001','generate',[p.genome,{seed:p.seed}])),p);
   const gs=invoke('grass','grass-genome-001','founders',[]);
   for(const p of a.grass){const key='grass:'+p.type;if(!shared.has(key)){const g=gs[{'007':0,'003':1,'016':2}[p.type]];shared.set(key,add(invoke('grass','grass-genome-001','generate',[g])))}place(shared.get(key),p)}
   return {meshes,instances,factor};
  }catch(e){for(const m of meshes)R.release(m);throw e}
 }
 function paintWorld(ctx,a,x,y,w,h,angle,registry){
  if(!scenes.has(a))scenes.set(a,buildWorld(a,registry));const scene=scenes.get(a);
  const d=Math.min(globalThis.devicePixelRatio||1,1.5),pw=Math.max(2,Math.round((w-8)*d)),ph=Math.max(2,Math.round((h-28)*d));
  if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;
  R.clear(pw,ph);R.view(0,0,pw,ph,{center:[0,1,0],yaw:angle,pitch:.65,scale:a.size*scene.factor*.75*Math.max(1,ph/pw)},'day');
  for(const i of scene.instances)R.draw(i.mesh,i.o);const stats=R.finish();ctx.drawImage(canvas,x+4,y+24,w-8,h-28);return stats;
 }
 function retain(artifacts){for(const [a,m] of cache)if(!artifacts.includes(a)){R.release(m.mesh);cache.delete(a)}for(const [a,scene] of scenes)if(!artifacts.includes(a)){for(const m of scene.meshes)R.release(m);scenes.delete(a)}}
 return {paint,paintWorld,retain};
}
