// Deterministic FORM tree cartridge. Distinct branching grammars, closed shell geometry.
(function(root){
const VERSION='tree-genome-001',SEED=68137191,FAMILIES=['broadleaf','conifer','palm'];
const limits={height:[3,6.5],trunk:[.13,.43],lean:[0,.75],taper:[.65,1.7],angle:[23,73],depth:[2,3],length:[.72,1.3],foliage:[.45,1],crown:[.7,1.3]};
const base={broadleaf:{height:4.5,trunk:.28,lean:.18,taper:1,angle:48,depth:3,length:1,foliage:.81,crown:1},conifer:{height:5.4,trunk:.22,lean:.06,taper:1.3,angle:66,depth:3,length:1,foliage:.84,crown:.95},palm:{height:4.9,trunk:.18,lean:.49,taper:.73,angle:51,depth:3,length:1,foliage:.9,crown:1}};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,rad=x=>x*Math.PI/180;
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
function random(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function normalize(g){if(!FAMILIES.includes(g.family))throw Error('Unknown tree family');const out={family:g.family};for(const [k,[lo,hi]] of Object.entries(limits)){const v=Number(g[k]);if(!Number.isFinite(v))throw Error('Invalid '+k);out[k]=k==='depth'?Math.round(clamp(v,lo,hi)):+clamp(v,lo,hi).toFixed(5)}return out}
function children(parent,generation,spread=.25){const p=normalize(parent),rng=random(SEED+Math.imul(generation,19391)+FAMILIES.indexOf(p.family)*739);return [p,...Array.from({length:3},()=>normalize({...p,...Object.fromEntries(Object.entries(limits).map(([k,[lo,hi]])=>[k,k==='depth'?(rng()<spread?5-p[k]:p[k]):p[k]+(rng()*2-1)*(hi-lo)*spread]))}))]}
function initial(family){const b=base[family];return [normalize({family,...b}),normalize({family,...b,height:b.height*.85,trunk:b.trunk*1.22,angle:b.angle+10,length:1.24,crown:1.18,foliage:.95}),normalize({family,...b,height:b.height*1.16,trunk:b.trunk*.78,angle:b.angle-12,length:.86,crown:.78,foliage:.67}),normalize({family,...b,lean:Math.min(.75,b.lean+.26),taper:1.48,angle:b.angle+4,depth:2,foliage:.58,crown:1.12})]}
const palettes={
 broadleaf:{bark:'#665440',barkLight:'#887153',twig:'#796449',leaf0:'#3f5834',leaf1:'#55753c',leaf2:'#6b8747',leaf3:'#819853'},
 conifer:{bark:'#5c4940',barkLight:'#806959',twig:'#6b5845',leaf0:'#274b43',leaf1:'#345b48',leaf2:'#426e50',leaf3:'#64865c'},
 palm:{bark:'#80756a',barkLight:'#aa9a80',twig:'#778544',leaf0:'#3e6234',leaf1:'#547a3b',leaf2:'#769549',leaf3:'#98ab59'}
};
function make(Studio,genome,{seed=SEED}={}){
 const g=normalize(genome),rng=random(seed+FAMILIES.indexOf(g.family)*8191),palette={...palettes[g.family]},session=Studio(palette),commands=[],wood=[],leaves=[],graph=[],H=g.height;
 let tris=0,seq=0;
 const direction=(a,theta)=>[Math.cos(a)*Math.sin(theta),Math.cos(theta),Math.sin(a)*Math.sin(theta)];
 function loft(id,from,to,sides,rings,mat,kind,points=null,frame=null,bands=false){
  const cost=2*sides*(rings.length-1)+2*(sides-2);
  if(tris+cost>1000)throw Error('Tree geometry budget exceeded');
  commands.push({op:'loft',id,from,to,sides,rings:rings.map(r=>[r[0],Math.max(.001,r[1]),Math.max(.001,r[2])]),material:mat});
  if(points){for(let k=0;k<points.length;k++){const y=unit(sub(points[Math.min(k+1,points.length-1)],points[Math.max(k-1,0)])),x=frame?unit(cross(y,frame)):unit(cross(y,Math.abs(y[2])>.95?[1,0,0]:[0,0,1])),z=cross(x,y);for(let j=0;j<sides;j++){const a=Math.PI/sides+2*Math.PI*j/sides;const position=add(points[k],add(mul(x,rings[k][1]*Math.cos(a)),mul(z,rings[k][2]*Math.sin(a))));commands.push({op:'vertex',id,index:k*sides+j,position})}}}
  if(bands){for(let k=0;k<rings.length-1;k++)for(let j=0;j<sides;j++)if((k+j)%3===0)commands.push({op:'paint',id,face:1+k*sides+j,material:'barkLight'})}
  (kind==='wood'?wood:leaves).push(id);tris+=cost;return id;
 }
 function stick(a,b,r,level,parent){const id='branch-'+(++seq),s=level===1&&g.family==='broadleaf'?5:4,r1=Math.max(.009,r),r2=Math.max(.002,r1*(level===1?.31:.19));loft(id,a,b,s,[[0,r1,r1],[1,r2,r2]],level===1?'bark':'twig','wood');graph.push({id,parent,level,from:a,to:b});return id}
 function cluster(center,r,stretch=1){if(r<.04||tris+26>1000)return;const id='leaf-'+(++seq),r1=r*(.82+rng()*.2),r2=r*(.7+rng()*.23),h=r*(.56+.19*rng())*stretch,tilt=(rng()-.5)*r*.28;
 const a=add(center,[tilt,-h,0]),b=add(center,[-tilt,h*.9,0]);loft(id,a,b,5,[[0,r1*.12,r2*.14],[.48,r1,r2],[1,r1*.18,r2*.26]],'leaf'+Math.floor(rng()*4),'leaf');}
 const trunkH=H*(g.family==='broadleaf'?.75:g.family==='palm'?.83:.94);
 const bend=g.lean*(g.family==='palm'?1.85:.8),trunkAt=t=>[bend*t*t,trunkH*t,Math.sin(t*2.5)*bend*.24*t],ringsN=g.family==='palm'?7:6,sides=g.family==='palm'?7:6;
 const ts=Array.from({length:ringsN},(_,i)=>i/(ringsN-1)),trunkR=t=>Math.max(.025,g.trunk*(g.family==='palm'?.53+.47*Math.pow(1-t,g.taper):.12+.88*Math.pow(1-t,g.taper))*(t===0?1.2:1));
 const rings=ts.map(t=>[t,trunkR(t),trunkR(t)*(.9+.1*t)]),points=ts.map(trunkAt);
 loft('trunk',points[0],points.at(-1),sides,rings,'bark','wood',points,null,true);graph.push({id:'trunk',parent:null,level:0,from:points[0],to:points.at(-1)});
 if(g.family==='broadleaf'){
  // Four scaffolds fork twice. Branches retain parent IDs and joint positions.
  const terminals=[],middle=[];
  function branch(a,az,theta,len,r,level,parent){
   const b=add(a,mul(direction(az,theta),len)),id=stick(a,b,r,level,parent);
   if(level>=g.depth){terminals.push({p:b,az});return}
   middle.push({p:b,level,az});
   for(const sign of [-1,1]){const turn=sign*rad(25+rng()*23),t=clamp(theta*.54+rad(g.angle)*.30+(rng()-.5)*.34,.12,1.35);branch(b,az+turn,t,len*(.52+rng()*.12),r*.50,level+1,id)}
  }
  for(let i=0;i<4;i++){const t=.51+i*.115,az=i*2.399963+(rng()-.5)*.24,theta=rad(g.angle+(rng()-.5)*15),len=H*(.22-(i*.016))*g.length*g.crown;branch(trunkAt(t),az,theta,len,trunkR(t)*.69,1,'trunk')}
  const cr=H*(g.depth===3?.145:.19)*g.foliage*g.crown;
  for(const v of terminals)cluster(add(v.p,[0,cr*.18,0]),cr*(.85+rng()*.26),1.07);
  // Extra interior foliage merges terminal crowns while leaving some branching readable.
  for(const v of middle.filter(v=>v.level===g.depth-1)){if(rng()<g.foliage&&tris+26<=1000)cluster(add(v.p,[0,cr*.22,0]),cr*.83)}
  cluster(add(trunkAt(1),[0,cr*.22,0]),cr*.85);
 }else if(g.family==='conifer'){
  // Main leader and four radial whorls; recursive continuation of each scaffold.
  const tips=[];
  function grow(a,az,theta,len,r,level,parent){const b=add(a,mul(direction(az,theta),len)),id=stick(a,b,r,level,parent);if(level<g.depth)grow(b,az+(rng()-.5)*.5,clamp(theta-rad(10),.28,1.55),len*.37,r*.48,level+1,id);return b}
  for(let j=0;j<4;j++){const t=.29+j*.18,az0=j*.67,scale=Math.pow(1-t,.78)*H*.36*g.length*g.crown;for(let i=0;i<4;i++){const az=az0+i*Math.PI/2+(rng()-.5)*.14,a=trunkAt(t),theta=rad(clamp(g.angle+12-j*3,38,86)),b=grow(a,az,theta,scale,trunkR(t)*.55,1,'trunk');tips.push({a,b,az,scale})}}
  for(const q of tips){const d=unit(sub(q.b,q.a)),a=add(q.a,mul(d,q.scale*.15)),b=add(q.b,mul(d,q.scale*.39)),w=q.scale*.40*g.foliage;const cost=20;if(tris+cost>974)break;
   loft('spray-'+(++seq),a,b,4,[[0,w*.16,w*.12],[.42,w,w*.58],[1,w*.035,w*.06]],'leaf'+Math.floor(rng()*4),'leaf');}
  cluster(add(trunkAt(.91),[0,H*.035,0]),H*.075*g.crown*g.foliage,2.0);
 }else{
  // Palm has no woody branch forks: the crown branches into rachises, then paired leaflets.
  const n=g.depth===3?8:6,a=trunkAt(1),len=H*.34*g.length*g.crown,frondR=.018+g.trunk*.06;
  for(let i=0;i<n;i++){
   const az=i*Math.PI*2/n+(rng()-.5)*.21,dir=[Math.cos(az),0,Math.sin(az)],side=[-Math.sin(az),0,Math.cos(az)],L=len*(.85+rng()*.25),rise=Math.sin(rad(g.angle))*L*.47,drop=L*(.37+.23*g.lean);
   const at=t=>add(a,add(mul(dir,L*t),[0,rise*Math.sin(Math.PI*t)-drop*t*t,0]));
   const ticks=[0,.28,.58,1],pts=ticks.map(at),id='rachis-'+(++seq);
   loft(id,pts[0],pts.at(-1),4,ticks.map(t=>[t,Math.max(.004,frondR*(1-.85*t)),Math.max(.004,frondR*(1-.85*t))]),'twig','wood',pts,[0,1,0]);graph.push({id,parent:'trunk',level:1,from:pts[0],to:pts.at(-1)});
   const pairs=g.foliage>.72?3:2;
   for(let j=0;j<pairs;j++){const t=.25+j*(.47/Math.max(1,pairs-1)),r=at(t),width=L*(.15+.045*g.crown)*g.foliage*(1-.48*t);
    for(let sign of [-1,1]){const end=add(r,add(mul(dir,L*(.18+.09*t)),add(mul(side,sign*width*1.8),[0,-L*.14*(1+t),0])));const w=width*.31;
     loft('leaflet-'+(++seq),r,end,4,[[0,w*.64,.009],[1,.002,.002]],'leaf'+(j+i)%4,'leaf');}
   }
   const tip=at(.72),end=at(1),w=L*.075*g.foliage;
   if(tris+12<=1000)loft('leaflet-'+(++seq),tip,end,4,[[0,w,.008],[1,.002,.002]],'leaf'+(i+1)%4,'leaf');
  }
 }
 commands.push({op:'group',name:'skeleton',ids:wood},{op:'group',name:'foliage',ids:leaves});
 if(commands.length>400)throw Error('FORM recipe command budget exceeded: '+commands.length);
 session.dispatch({op:'edit',commands});const inspection=session.dispatch({op:'inspect'}),exp=session.dispatch({op:'export'});
 if(inspection.triangles!==tris||inspection.edge_errors||inspection.orientation_errors||inspection.degenerate_triangles)throw Error('FORM geometry rejected');
 const skeletonTriangles=inspection.objects.filter(o=>wood.includes(o.id)).reduce((s,o)=>s+o.triangles,0);
 return {version:VERSION,genome:g,seed,palette,inspection,recipe:exp.recipe,obj:exp.obj,mtl:exp.mtl,groups:{skeleton:wood,foliage:leaves},graph,skeletonTriangles,foliageTriangles:tris-skeletonTriangles};
}
const api={VERSION,SEED,FAMILIES,limits,normalize,initial,children,make};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Tree=api;
})(globalThis);
