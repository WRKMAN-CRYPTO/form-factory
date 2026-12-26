// Rock Gray Room 001. Seeded, editable, closed FORM loft shells. No imported meshes.
(function(root){
'use strict';
const VERSION='rock-genome-001',SEED=27490721,FAMILIES=['boulder','shale','granite','basalt'];
const limits={
 boulder:{width:[1.3,3.8],height:[.65,2.6],depth:[1.1,3.4],roughness:[.03,.27],lean:[-.3,.3],roundness:[.25,1],facets:[8,12]},
 shale:{width:[1.8,4.2],height:[.28,1.12],depth:[1.1,3],roughness:[.04,.24],lean:[-.35,.35],layers:[3,6],fracture:[.06,.27]},
 granite:{width:[1.4,3.6],height:[1.15,3.2],depth:[1.2,3.2],roughness:[.12,.38],lean:[-.3,.3],shoulder:[.55,1],facets:[5,8]},
 basalt:{width:[1.6,3.7],height:[1.6,4.4],depth:[1.3,3.2],roughness:[.015,.14],lean:[-.13,.13],columns:[2,5],stagger:[.22,.8]}
};
const base={
 boulder:{width:2.9,height:1.7,depth:2.3,roughness:.14,lean:.04,roundness:.78,facets:10},
 shale:{width:3.45,height:.72,depth:2.15,roughness:.14,lean:-.08,layers:5,fracture:.17},
 granite:{width:2.5,height:2.1,depth:2.2,roughness:.24,lean:.12,shoulder:.83,facets:6},
 basalt:{width:2.7,height:3.2,depth:2.25,roughness:.05,lean:.025,columns:4,stagger:.57}
};
const palettes={
 boulder:{stone0:'#8c897f',stone1:'#a4a096',stone2:'#7b7b72',stone3:'#96968b',stone4:'#6e7167'},
 shale:{stone0:'#626e70',stone1:'#849092',stone2:'#484f52',stone3:'#747e7f',stone4:'#a1a4a0'},
 granite:{stone0:'#a39587',stone1:'#c0b4a4',stone2:'#8d8077',stone3:'#b1a79e',stone4:'#77736c'},
 basalt:{stone0:'#555a5b',stone1:'#707575',stone2:'#42494d',stone3:'#5e6568',stone4:'#858a85'}
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,round=x=>+x.toFixed(5);
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function normalize(g){const rules=limits[g?.family];if(!rules)throw Error('Unknown rock family');const out={family:g.family};for(const [k,[lo,hi]] of Object.entries(rules)){const x=Number(g[k]);if(!Number.isFinite(x))throw Error('Invalid '+k);out[k]=['facets','layers','columns'].includes(k)?Math.round(clamp(x,lo,hi)):round(clamp(x,lo,hi))}return out}
function initial(family){if(!limits[family])throw Error('Unknown rock family');const p=normalize({family,...base[family]});const alternatives={
 boulder:[{width:3.5,height:1.05,depth:2.9,roundness:.88,roughness:.09,facets:12},{width:2.1,height:2.2,depth:1.75,lean:.2,roundness:.58,roughness:.21,facets:9},{width:2.85,height:1.45,depth:1.45,roughness:.23,roundness:.36,lean:-.16,facets:8}],
 shale:[{height:.38,width:4,depth:2.4,layers:3,fracture:.09},{height:1.02,width:2.8,depth:2.0,layers:6,fracture:.23,lean:.21},{height:.55,width:3.0,depth:1.4,layers:4,fracture:.25,roughness:.23,lean:-.24}],
 granite:[{width:3.3,height:1.35,depth:2.65,facets:5,shoulder:.99,roughness:.26},{width:1.9,height:2.95,depth:1.55,facets:7,shoulder:.72,lean:-.23,roughness:.33},{width:2.8,height:2.5,depth:1.8,facets:8,shoulder:.59,roughness:.36,lean:.24}],
 basalt:[{width:2.1,height:4.25,depth:1.7,columns:3,stagger:.72},{width:3.6,height:2.1,depth:2.85,columns:5,stagger:.3},{width:2.2,height:3.5,depth:1.8,columns:2,stagger:.56,roughness:.11,lean:-.10}]
 };return [p,...alternatives[family].map(o=>normalize({...p,...o}))]}
function children(parent,generation,spread=.25){const p=normalize(parent);if(!Number.isInteger(generation)||generation<0||!Number.isFinite(spread)||spread<0||spread>.5)throw Error('Invalid generation or mutation spread');const r=rng(SEED+Math.imul(generation,19391)+FAMILIES.indexOf(p.family)*61183);return [p,...Array.from({length:3},()=>normalize({...p,...Object.fromEntries(Object.entries(limits[p.family]).map(([k,[lo,hi]])=>[k,p[k]+(r()*2-1)*(hi-lo)*spread]))}))]}
function make(Studio,genome,{seed=SEED}={}){
 const g=normalize(genome);if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid rock seed');
 const random=rng((seed+FAMILIES.indexOf(g.family)*1051)>>>0),palette={...palettes[g.family]},commands=[],parts=[],W=g.width,H=g.height,D=g.depth;
 // Independent closed shells, explicit vertex edits. Same angles across rings preserve
 // radial ordering. Bottom/top caps stay planar, each rock sits exactly on the floor.
 function shell(id,n,profile,opts={}){
  const {center=[0,0],baseY=0,height=H,width=W,depth=D,phase=0,rough=g.roughness,lean=g.lean,twist=0,material=0,faceting=.6,band=false}=opts;
  const jitter=Array.from({length:n},()=>1+(random()*2-1)*rough);
  const angles=Array.from({length:n},(_,j)=>phase+Math.PI/n+2*Math.PI*j/n+(random()-.5)*rough*.5);
  commands.push({op:'loft',id,from:[center[0],baseY,center[1]],to:[center[0],baseY+height,center[1]],sides:n,rings:profile.map(p=>[p[0],.5,.5]),material:'stone'+material});
  profile.forEach(([t,radius,shiftX=0,shiftZ=0],k)=>{
   const foot=k===0,cap=k===profile.length-1;
   for(let j=0;j<n;j++){
    const a=angles[j]+twist*t, r=jitter[j]*(1+(random()*2-1)*rough*faceting)*radius;
    const x=center[0]+Math.cos(a)*width*.5*r+width*(lean*t+shiftX),z=center[1]+Math.sin(a)*depth*.5*r+depth*shiftZ;
    let y=baseY+height*t;
    if(!foot&&!cap)y+=height*(random()-.5)*rough*.14;
    commands.push({op:'vertex',id,index:k*n+j,position:[round(x),round(y),round(z)]});
   }
  });
  // Keep neighboring faces subtly coherent. Shale layers use darker side faces.
  for(let k=0;k<profile.length-1;k++)for(let j=0;j<n;j++){
   const roll=random(),mat=band?(roll<.55?material:roll<.8?2:3):(roll<.53?material:roll<.76?3:roll<.92?2:1);
   if(mat!==material)commands.push({op:'paint',id,face:1+k*n+j,material:'stone'+mat});
  }
  commands.push({op:'paint',id,face:1+(profile.length-1)*n,material:'stone'+(band?1:material===2?3:1)});
  parts.push(id);
 }
 if(g.family==='boulder'){
  const s=g.roundness;
  shell('boulder',g.facets,[[0,mix(.64,.47,s)],[.21,mix(.95,.84,s)],[.48,1],[.76,mix(.89,.82,s),.03,-.02],[1,mix(.62,.32,s),.015,.02]],{phase:.27,twist:.1,faceting:.45});
 }else if(g.family==='granite'){
  shell('granite',g.facets,[[0,.79,-.04],[.16,1],[.64,g.shoulder,.06,-.025],[1,.43+.2*g.shoulder,-.05,.04]],{phase:.46,twist:-.13,faceting:.8});
 }else if(g.family==='shale'){
  const n=g.layers,step=H/n;
  for(let k=0;k<n;k++){
   const t=k/Math.max(1,n-1),shape=1-t*.20+(random()-.5)*.14;
   const offset=(k%2===0?1:-1)*W*g.fracture*.27;
   // Slight overlap at contacts avoids floating slabs; exposed edges are separate
   // shells rather than fake painted stripes. Each slab has a beveled rim.
   const h=step*(k===n-1?1:1.08),y=k*step;
   shell('stratum-'+(k+1),7,[[0,.87],[.31,1],[1,.88]],{center:[offset+W*g.lean*t,D*(random()-.5)*g.fracture],baseY:y,height:h,width:W*shape,depth:D*shape*(.94+random()*.1),phase:.14+(random()-.5)*g.fracture,lean:0,rough:g.roughness*.78,faceting:.35,material:k%2===0?0:3,band:true});
  }
 }else{
  // A main column with its smaller radial neighbors. Actual hexagonal prisms,
  // not a single rock painted to resemble columns.
  const count=g.columns,radius=.255,az=.4,centers=[{x:0,z:0,h:1}];
  for(let i=1;i<count;i++){
   const a=az+2*Math.PI*(i-1)/(count-1);
   centers.push({x:Math.cos(a)*W*radius,z:Math.sin(a)*D*radius,h:1-g.stagger*(.42+.56*random())});
  }
  centers.forEach((c,i)=>{
   const scale=i===0?.53:.43+(random()-.5)*.08;
   shell('column-'+(i+1),6,[[0,.96],[.12,1],[.84,.98],[1,.88]],{center:[c.x,c.z],height:H*c.h,width:W*scale,depth:D*scale,phase:Math.PI/6,rough:g.roughness,faceting:.25,lean:g.lean*.5,twist:0,material:i%3===0?0:2});
  })
 }
 commands.push({op:'group',name:'stone',ids:parts});
 if(commands.length>400)throw Error('FORM recipe command budget exceeded: '+commands.length);
 const session=Studio(palette);session.dispatch({op:'edit',commands});const inspection=session.dispatch({op:'inspect'}),exp=session.dispatch({op:'export'});
 if(inspection.edge_errors||inspection.orientation_errors||inspection.degenerate_triangles||inspection.triangles>1000||inspection.summed_signed_volume_m3<=0)throw Error('Rock geometry rejected');
 return {version:VERSION,genome:g,seed,palette,inspection,recipe:exp.recipe,obj:exp.obj,mtl:exp.mtl,groups:{stone:parts}};
}
const api={VERSION,SEED,FAMILIES,limits,normalize,initial,children,make};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Rock=api;
})(globalThis);
