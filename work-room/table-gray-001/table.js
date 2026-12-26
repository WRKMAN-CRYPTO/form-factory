// Procedural furniture cartridge: all visible solid pieces are actual FORM lofts.
(function(root){
'use strict';
const VERSION='table-genome-001',SEED=2324197,FAMILIES=['Tavern','Trestle','Pedestal','Writing'];
const limits={width:[.75,2.45],depth:[.55,1.35],height:[.59,.96],thickness:[.045,.14],leg:[.055,.16],taper:[.48,1.15],splay:[0,.10],bevel:[.008,.035],rough:[0,.9],brace:[.07,.23],tone:[.25,.68],warmth:[.25,.9]};
const base={width:1.65,depth:.86,height:.78,thickness:.085,leg:.105,taper:.83,splay:.05,bevel:.016,rough:.47,brace:.12,tone:.48,warmth:.7};
const founders=[
 {family:'Tavern',width:2.1,depth:.94,thickness:.105,leg:.135,rough:.65,tone:.45,warmth:.76},
 {family:'Trestle',width:2.28,depth:.78,thickness:.085,leg:.14,brace:.18,splay:.015,tone:.35,warmth:.55},
 {family:'Pedestal',width:1.04,depth:1.04,height:.73,thickness:.069,leg:.15,bevel:.025,rough:.18,tone:.52,warmth:.76},
 {family:'Writing',width:1.25,depth:.68,height:.79,thickness:.06,leg:.07,taper:.53,splay:.025,bevel:.018,rough:.18,tone:.58,warmth:.5}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=v=>+v.toFixed(5);
function normalize(g){if(!FAMILIES.includes(g?.family))throw Error('Unknown table family');const o={family:g.family};for(const [k,[a,b]] of Object.entries(limits)){if(!Number.isFinite(g[k]))throw Error('Invalid '+k);o[k]=round(clamp(g[k],a,b))}if(o.family==='Pedestal'){o.width=round(clamp(o.width,.75,1.35));o.depth=o.width}return o}
function initial(){return founders.map(g=>normalize({...base,...g}))}
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function children(p,generation,spread=.25){p=normalize(p);if(!Number.isInteger(generation)||generation<1||!Number.isFinite(spread)||spread<0||spread>.5)throw Error('Invalid mutation');const r=rng(SEED+Math.imul(generation,19391)+FAMILIES.indexOf(p.family)*61183);return[p,...Array.from({length:3},()=>normalize({...p,...Object.fromEntries(Object.entries(limits).map(([k,[lo,hi]])=>[k,p[k]+(r()*2-1)*(hi-lo)*spread]))}))]}
function make(studio,genome){
 const g=normalize(genome),r=rng(SEED+FAMILIES.indexOf(g.family)*541),W=g.width,D=g.depth,H=g.height,U=H-g.thickness,leg=Math.min(g.leg,D*.19,W*.19),bevel=g.bevel;
 const color=(factor)=>'#'+[g.tone*(1.15+g.warmth*.18),g.tone*(.96-g.warmth*.26),g.tone*(.82-g.warmth*.37)].map(v=>Math.round(clamp(v*factor,0,1)*255).toString(16).padStart(2,'0')).join('');
 const palette={wood0:color(1),wood1:color(1.09),wood2:color(.90),wood3:color(.76),woodEdge:color(1.17),ironPin:'#655d50'};
 const commands=[],groups={top:[],support:[],joinery:[]};
 // Horizontal cross-sections in ascending XZ angle; planar end caps.
 function shell(id,group,mat,rings,shape='rect'){
  const n=shape==='round'?12:shape==='chamfer'?8:4;
  commands.push({op:'loft',id,from:[0,rings[0][0],0],to:[0,rings.at(-1)[0],0],sides:n,rings:rings.map((q,i)=>[(q[0]-rings[0][0])/(rings.at(-1)[0]-rings[0][0]),.1,.1]),material:mat});
  rings.forEach(([y,x,z,w,d,cut=0],k)=>{
   const a=w/2,b=d/2,c=Math.min(cut,a*.4,b*.4);
   const pts=shape==='round'?Array.from({length:n},(_,i)=>[a*Math.cos(Math.PI/n+i*2*Math.PI/n),b*Math.sin(Math.PI/n+i*2*Math.PI/n)]):shape==='chamfer'?[[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],[-a+c,-b],[a-c,-b],[a,-b+c]]:[[a,b],[-a,b],[-a,-b],[a,-b]];
   pts.forEach(([px,pz],j)=>commands.push({op:'vertex',id,index:k*n+j,position:[round(x+px),round(y),round(z+pz)]}));
  });
  groups[group].push(id);
 }
 function box(id,group,mat,x,y,z,w,h,d){commands.push({op:'box',id,center:[x,y,z],size:[w,h,d],material:mat});groups[group].push(id)}
 function slab(id,x,z,w,d,shape,mat){
  const b=Math.min(bevel,g.thickness*.24,w*.12,d*.12),cut=b*1.5;
  shell(id,'top',mat,[[U,x,z,w-2*b,d-2*b,cut],[U+b,x,z,w,d,cut],[H-b,x,z,w,d,cut],[H,x,z,w-2*b,d-2*b,cut]],shape);
 }
 if(g.family==='Pedestal'){
  slab('round-top',0,0,W,D,'round','wood0');
  const b=W*.58;
  shell('plinth','support','wood3',[[0,0,0,b,b],[.035,0,0,b,b],[.085,0,0,b*.78,b*.78]],'round');
  const neck=Math.max(leg*1.6,W*.14);
  shell('turned-post','support','wood1',[[.07,0,0,neck*1.65,neck*1.65],[.14,0,0,neck*1.25,neck*1.25],[U*.48,0,0,neck*g.taper,neck*g.taper],[U*.7,0,0,neck,neck],[U-.055,0,0,neck*1.45,neck*1.45],[U+.004,0,0,neck*1.85,neck*1.85]],'round');
 }else{
  if(g.family==='Writing')slab('writing-top',0,0,W,D,'chamfer','wood1');
  else {const n=g.family==='Tavern'?4:3,step=D/n,gap=.002+.004*g.rough;for(let i=0;i<n;i++){const w=W*(1-(r()*.018*g.rough)),x=(r()-.5)*.024*g.rough;slab('plank-'+i,x,(i-(n-1)/2)*step,w,step-gap,'rect','wood'+(i%3))}}
  const x=W*.5-Math.max(leg*.65,.09),z=D*.5-Math.max(leg*.65,.075);
  if(g.family==='Trestle'){
   const placement=W*.32,footD=D*.88,footH=.07+leg*.27;
   for(const s of [-1,1]){
    const px=s*placement,id=s<0?'left':'right';
    box(id+'-foot','support','wood3',px,footH/2,0,leg*1.8,footH,footD);
    shell(id+'-post','support','wood0',[[footH-.008,px,0,leg*1.35,leg*1.35],[U*.37,px,0,leg*g.taper,leg*g.taper],[U+.006,px,0,leg*1.15,leg*1.15]]);
    box(id+'-crosshead','joinery','wood2',px,U-.043,0,leg*1.55,.09,D*.86);
   }
   box('long-stretcher','joinery','wood2',0,U*.38,0,placement*2+leg*.55,Math.min(g.brace,.15),leg*.8);
  }else{
   const splay=Math.min(g.splay,D*.11,W*.09);
   for(const sx of [-1,1])for(const sz of [-1,1]){
    const i=(sx<0?'L':'R')+(sz<0?'F':'B'),px=sx*x,pz=sz*z,asym=(r()-.5)*.017*g.rough;
    shell('leg-'+i,'support','wood2',[[0,px+sx*splay+asym,pz+sz*splay,leg*g.taper,leg*g.taper],[U*.77,px,pz,leg,leg],[U+.006,px,pz,leg,leg]]);
   }
   const a=Math.min(g.brace,U*.29),y=U-a/2+.006;
   for(const s of [-1,1]){
    box('long-apron-'+(s<0?'L':'R'),'joinery','wood3',0,y,s*z,2*x,a,leg*.75);
    box('side-apron-'+(s<0?'L':'R'),'joinery','wood2',s*x,y,0,leg*.75,a,2*z);
   }
   if(g.family==='Writing'){
    const drawerW=W*.47,dy=U-a*.52;
    box('drawer-front','joinery','wood1',0,dy,z+leg*.44,drawerW,a*.74,.035);
    box('pull','joinery','ironPin',0,dy,z+leg*.44+.026,Math.min(.105,drawerW*.45),.022,.028);
   }
  }
 }
 for(const [name,ids] of Object.entries(groups))if(ids.length)commands.push({op:'group',name,ids});
 const s=studio(palette);s.dispatch({op:'edit',commands});const inspection=s.dispatch({op:'inspect'}),exp=s.dispatch({op:'export'});
 if(inspection.edge_errors+inspection.orientation_errors+inspection.degenerate_triangles||inspection.summed_signed_volume_m3<=0||inspection.triangles>1000)throw Error('Table mesh rejected');
 return {version:VERSION,genome:g,seed:SEED,palette,inspection,recipe:exp.recipe,obj:exp.obj,mtl:exp.mtl,groups};
}
const api={VERSION,SEED,FAMILIES,limits,normalize,initial,children,make};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Table=api;
})(globalThis);
