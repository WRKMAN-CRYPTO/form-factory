// Closed FORM chair shells, in meters, with seat front along +Z.
(function(root){
'use strict';
const VERSION='chair-genome-001',SEED=2417942,FAMILIES=['Ladderback','Crossback','Armchair','Throne'];
const limits={width:[.40,.73],depth:[.38,.62],height:[.40,.52],thickness:[.035,.072],leg:[.035,.075],taper:[.50,1.10],splay:[0,.055],bevel:[.006,.023],rough:[0,.9],back:[.32,.77],lean:[.015,.13],brace:[.035,.08],armHeight:[.17,.27],tone:[.25,.68],warmth:[.25,.9],fabric:[0,1]};
const base={width:.49,depth:.46,height:.46,thickness:.05,leg:.05,taper:.82,splay:.028,bevel:.012,rough:.4,back:.47,lean:.055,brace:.052,armHeight:.22,tone:.48,warmth:.7,fabric:.5};
const founders=[
 {family:'Ladderback',width:.48,depth:.45,back:.46,leg:.049,tone:.45,rough:.64,warmth:.76},
 {family:'Crossback',width:.47,depth:.44,back:.39,leg:.042,taper:.66,lean:.075,rough:.20,tone:.58,warmth:.5},
 {family:'Armchair',width:.60,depth:.56,back:.44,leg:.062,lean:.087,armHeight:.20,tone:.44,fabric:.08},
 {family:'Throne',width:.68,depth:.55,back:.75,leg:.075,thickness:.068,lean:.03,armHeight:.24,rough:.16,tone:.32,warmth:.57,fabric:.93}
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=v=>+v.toFixed(5);
function normalize(g){if(!FAMILIES.includes(g?.family))throw Error('Unknown chair family');const o={family:g.family};for(const [k,[a,b]] of Object.entries(limits)){if(!Number.isFinite(g[k]))throw Error('Invalid '+k);o[k]=round(clamp(g[k],a,b))}if(o.family==='Throne')o.back=round(Math.max(o.back,.57));return o}
function initial(){return founders.map(g=>normalize({...base,...g}))}
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function children(p,generation,spread=.25){p=normalize(p);if(!Number.isInteger(generation)||generation<1||!Number.isFinite(spread)||spread<0||spread>.5)throw Error('Invalid mutation');const r=rng(SEED+Math.imul(generation,19391)+FAMILIES.indexOf(p.family)*61183);return[p,...Array.from({length:3},()=>normalize({...p,...Object.fromEntries(Object.entries(limits).map(([k,[lo,hi]])=>[k,p[k]+(r()*2-1)*(hi-lo)*spread]))}))]}
function make(studio,genome){
 const g=normalize(genome),r=rng(SEED+FAMILIES.indexOf(g.family)*541),W=g.width,D=g.depth,H=g.height,U=H-g.thickness,L=g.leg,bevel=g.bevel;
 const arm=g.family==='Armchair'||g.family==='Throne', throne=g.family==='Throne';
 const color=factor=>'#'+[g.tone*(1.15+g.warmth*.18),g.tone*(.96-g.warmth*.26),g.tone*(.82-g.warmth*.37)].map(v=>Math.round(clamp(v*factor,0,1)*255).toString(16).padStart(2,'0')).join('');
 const fabric='#'+[.18+g.fabric*.35,.32-g.fabric*.16,.24-g.fabric*.10].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
 const palette={wood0:color(1),wood1:color(1.09),wood2:color(.90),wood3:color(.76),woodEdge:color(1.17),cloth:fabric,accent:'#b5975e'};
 const commands=[],groups={seat:[],support:[],back:[],arms:[],joinery:[]};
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
 // Real horizontal seat bevels, a cushion is additional closed geometry.
 const cushion=arm?Math.min(.045,g.thickness*.8):0,deck=H-cushion,baseY=U;
 function slab(id,group,mat,y0,y1,x,z,w,d,shape='chamfer'){
  const b=Math.min(bevel,(y1-y0)*.23,w*.12,d*.12),cut=b*1.65;
  shell(id,group,mat,[[y0,x,z,w-2*b,d-2*b,cut],[y0+b,x,z,w,d,cut],[y1-b,x,z,w,d,cut],[y1,x,z,w-2*b,d-2*b,cut]],shape);
 }
 slab('seat','seat','wood1',baseY,deck,0,0,W,D);
 if(arm)slab('cushion','seat','cloth',deck-.004,H,0,.015,W*.85,D*.80);
 const x=W*.5-L*.79-.012,z=D*.5-L*.79-.012,splay=Math.min(g.splay,D*.11);
 const post=L*(throne?1.15:1),top=H+g.back,backZ=y=>-z-g.lean*Math.max(0,(y-H)/g.back);
 // Rear legs are continuous uprights: no floating back pieces.
 for(const sx of [-1,1]){
  const id=sx<0?'left':'right',px=sx*x,asym=(r()-.5)*.012*g.rough;
  shell(id+'-front-leg','support','wood2',[[0,px+sx*splay+asym,z+splay,L*g.taper,L*g.taper],[U*.7,px,z,L,L],[U+.006,px,z,L,L]]);
  shell(id+'-rear-upright','support','wood0',[[0,px+sx*splay+asym,-z-splay,L*g.taper,L*g.taper],[U,px,-z,post,post],[H,px,-z,post,post],[top,px,backZ(top),post*.86,post*.86]]);
  if(throne)slab(id+'-finial','back','accent',top-.007,top+.055,px,backZ(top),post*1.12,post*1.12,'chamfer');
  if(arm){
   const ay=H+g.armHeight,front=z*.95;
   shell(id+'-arm-support','arms','wood2',[[deck-.004,px,front,L*.80,L*.80],[ay-.012,px,front,L*.70,L*.70],[ay+.004,px,front,L,L]]);
   const rear=backZ(ay),span=front-rear;
   slab(id+'-armrest','arms','wood1',ay-.015,ay+.021,px,(front+rear)/2,L*1.38,span+L*.7,'chamfer');
  }
 }
 // Aprons join every upright immediately below seat.
 const ah=Math.min(g.brace,U*.22),apronY=U-ah/2+.004;
 for(const s of [-1,1]){
  box('seat-rail-z'+(s<0?'L':'R'),'joinery','wood3',0,apronY,s*z,2*x,ah,L*.72);
  box('seat-rail-x'+(s<0?'L':'R'),'joinery','wood2',s*x,apronY,0,L*.72,ah,2*z);
 }
 if(g.family==='Ladderback'||throne){
  const y=U*.43;
  box('front-stretcher','joinery','wood2',0,y,z+splay*(1-y/U),2*x+L*.7,ah*.54,L*.64);
  for(const s of [-1,1])box('side-stretcher-'+(s<0?'L':'R'),'joinery','wood2',s*(x+splay*(1-y/U)),y,0,L*.68,ah*.54,2*z+splay);
 }
 // Width across posts and z position follow the back rake at each vertical ring.
 function rail(id,y0,y1,mat='wood1',width=2*x+post*.74,d=post*.76,shift=0){
  shell(id,'back',mat,[[y0,0,backZ(y0)+shift,width,d],[y1,0,backZ(y1)+shift,width,d]]);
 }
 if(g.family==='Ladderback'){
  const h=Math.min(.073,g.back*.17);
  for(const [i,f] of [.24,.53,.83].entries()){const y=H+g.back*f;rail('ladder-slat-'+i,y-h/2,y+h/2,i%2?'wood0':'wood1')}
  rail('crest',top-.035,top+.005,'wood1');
 }else if(g.family==='Crossback'){
  const y0=H+g.back*.18,y1=top-.04;
  rail('lower-rail',y0-.032,y0+.005,'wood2');rail('crest',y1-.014,top+.005,'wood1');
  for(const s of [-1,1]){
   const w=post*.63,from=[-s*x,y0,backZ(y0)],to=[s*x,y1,backZ(y1)];
   commands.push({op:'loft',id:'diagonal-'+(s<0?'L':'R'),from,to,sides:4,rings:[[0,w/Math.SQRT2,w/Math.SQRT2],[1,w/Math.SQRT2,w/Math.SQRT2]],material:'wood0'});groups.back.push('diagonal-'+(s<0?'L':'R'));
  }
 }else{
  const lo=H+g.back*(throne?.11:.18),hi=top-.025;
  rail('back-panel-frame',lo,hi,'wood2',2*x+post*.6,post*.92);
  const pW=2*x-post*.42,pad=post*.42;
  shell('back-panel','back','cloth',[[lo+.02,0,backZ(lo+.02)+pad,pW*.92,pad],[lo+.04,0,backZ(lo+.04)+pad,pW,pad*1.44],[hi-.04,0,backZ(hi-.04)+pad,pW,pad*1.44],[hi-.015,0,backZ(hi-.015)+pad,pW*.92,pad]]);
  if(throne){
   rail('crown-rail',hi-.009,top+.018,'woodEdge',2*x+post*1.05,post);
   shell('crown-pediment','back','wood1',[[top+.008,0,backZ(top),2*x*.85,post*.95],[top+.065,0,backZ(top),2*x*.48,post*.85],[top+.09,0,backZ(top),2*x*.23,post*.6]]);
  }else rail('crest',hi-.005,top+.008,'wood1');
 }
 for(const [name,ids] of Object.entries(groups))if(ids.length)commands.push({op:'group',name,ids});
 const s=studio(palette);s.dispatch({op:'edit',commands});const inspection=s.dispatch({op:'inspect'}),exp=s.dispatch({op:'export'});
 if(inspection.edge_errors+inspection.orientation_errors+inspection.degenerate_triangles||inspection.summed_signed_volume_m3<=0||inspection.triangles>1000)throw Error('Chair mesh rejected');
 return {version:VERSION,genome:g,seed:SEED,palette,inspection,recipe:exp.recipe,obj:exp.obj,mtl:exp.mtl,groups,seat:{height:H,width:W,depth:D,front:'+Z',armrestHeight:arm?H+g.armHeight+.021:null}};
}
const api={VERSION,SEED,FAMILIES,limits,normalize,initial,children,make};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Chair=api;
})(globalThis);
