// FORM corridor cartridge. All parts are closed FORM loft shells; fixed straight centerline.
(function(root){
'use strict';
const VERSION='corridor-001',SEED=17291341,NAME=['Vaulted masonry','Carved stone','Natural cavern','Open ruins'];
const ranges={width:[1.65,2.18],wallHeight:[2.48,3.2],rise:[.1,1.5],irregularity:[0,.9],blockWidth:[.45,1.35],blockHeight:[.28,.8],floorTile:[.48,1.3],red:[.24,.72],green:[.24,.72],blue:[.23,.68],grain:[.15,1],relief:[.015,.1],roughness:[.3,.97],moss:[0,.95],weathering:[0,1]};
const base={width:1.8,wallHeight:2.65,rise:.85,irregularity:.12,blockWidth:.88,blockHeight:.44,floorTile:.82,red:.48,green:.46,blue:.41,grain:.6,relief:.05,roughness:.83,moss:.12,weathering:.45};
const founders=[
 {family:0,name:NAME[0],rise:1.05,irregularity:.08,red:.50,green:.47,blue:.4,moss:.16,blockWidth:.84,blockHeight:.43},
 {family:1,name:NAME[1],rise:.24,irregularity:.18,red:.54,green:.57,blue:.58,blockWidth:1.2,blockHeight:.67,grain:.48,relief:.04,moss:.05},
 {family:2,name:NAME[2],rise:1.32,irregularity:.83,width:2.02,red:.35,green:.39,blue:.43,grain:.93,relief:.087,roughness:.72,moss:.09},
 {family:3,name:NAME[3],rise:.1,irregularity:.68,width:1.94,red:.56,green:.53,blue:.43,grain:.63,moss:.8,weathering:.82,blockWidth:.65,blockHeight:.38}
];
function normalize(g){if(!g||!Number.isInteger(g.family)||g.family<0||g.family>3||typeof g.name!=='string'||g.name.length>80)throw Error('Invalid architecture');const o={family:g.family,name:g.name};for(const [k,[a,b]] of Object.entries(ranges)){if(!Number.isFinite(g[k]))throw Error('Invalid '+k);o[k]=+Math.max(a,Math.min(b,g[k])).toFixed(5)}return o}
function rng(s){let a=s>>>0;return()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function initial(){return founders.map(f=>normalize({...base,...f}))}
function breed(p,generation,spread){if(!Number.isInteger(generation)||generation<1||!Number.isFinite(spread)||spread<0||spread>.5)throw Error('Invalid mutation');const a=normalize(p),r=rng(SEED+Math.imul(generation,19391));return [a,...Array.from({length:3},(_,i)=>{const b={...a,name:spread?'G'+generation+' · '+'BCD'[i]:a.name};for(const [k,[lo,hi]] of Object.entries(ranges))b[k]=a[k]+(r()*2-1)*(hi-lo)*spread;return normalize(b)})]}
const palette={dFloor:'#77736a',dWall:'#898278',dRoof:'#777e80'};
function make(studio,genome){
 const g=normalize(genome),r=rng(SEED+g.family*541),commands=[],groups={floor:[],wall:[],roof:[]},z=[-5,-2,1,4,7],sections=[];
 const round=x=>+x.toFixed(5),j=()=>r()*2-1;
 // Non-overlapping centerline envelope; all rings maintain a minimum opening.
 for(let k=0;k<z.length;k++){
  const rough=g.irregularity,open=g.family===3,wL=g.width+j()*.24*rough,wR=g.width+j()*.24*rough;
  const hL=open?1.48+r()*1.18:g.wallHeight+j()*.24*rough,hR=open?1.48+r()*1.18:g.wallHeight+j()*.24*rough;
  const ridge=g.wallHeight+g.rise+j()*.22*rough;
  const crown=[[-wL,hL],[-wL*.62,hL+(ridge-hL)*.67+j()*.1*rough],[0,ridge],[wR*.62,hR+(ridge-hR)*.67+j()*.1*rough],[wR,hR]];
  sections.push({wL,wR,hL,hR,crown,midL:wL+j()*.28*rough,midR:wR+j()*.28*rough});
 }
 // A four-sided loft along +Z has clockwise XY rings. All eight vertices are
 // explicitly edited so adjacent bays meet and changing genes never changes topology.
 function shell(id,group,z0,z1,a,b){
  const area=a.reduce((v,p,i)=>{const q=a[(i+1)%4];return v+p[0]*q[1]-q[0]*p[1]},0);
  if(area>0){a=a.slice().reverse();b=b.slice().reverse()}
  const material={floor:'dFloor',wall:'dWall',roof:'dRoof'}[group];
  commands.push({op:'loft',id,from:[0,0,z0],to:[0,0,z1],sides:4,rings:[[0,.5,.5],[1,.5,.5]],material});
  [a,b].forEach((ring,k)=>ring.forEach((p,i)=>commands.push({op:'vertex',id,index:k*4+i,position:[round(p[0]),round(p[1]),round(k?z1:z0)]})));
  groups[group].push(id);
 }
 const floor=s=>[[-s.wL-.25,0],[s.wR+.25,0],[s.wR+.25,-.32],[-s.wL-.25,-.32]];
 const wall=(s,side,inset=0)=>{const w=side<0?s.wL:s.wR,h=side<0?s.hL:s.hR,x=side*(w-inset),outer=side*(w+.42);return [[x,0],[x,h],[outer,h],[outer,0]]};
 const caveWall=(s,side,upper)=>{const w=side<0?s.wL:s.wR,m=side<0?s.midL:s.midR,h=side<0?s.hL:s.hR,x=side*w,mid=side*m,out=side*(Math.max(w,m)+.42);return upper?[[mid,h*.46],[x,h],[out,h],[out,h*.46]]:[[x,0],[mid,h*.46],[out,h*.46],[out,0]]};
 const roof=(s,i,inset=0)=>{const a=s.crown[i],b=s.crown[i+1];return [[a[0],a[1]-inset],[b[0],b[1]-inset],[b[0],b[1]+.38],[a[0],a[1]+.38]]};
 for(let k=0;k<4;k++){
  const a=sections[k],b=sections[k+1];
  shell('floor-'+k,'floor',z[k],z[k+1],floor(a),floor(b));
  for(const side of [-1,1]){const id='wall-'+k+'-'+(side<0?'L':'R');if(g.family===2){for(const upper of [false,true])shell(id+(upper?'-upper':'-lower'),'wall',z[k],z[k+1],caveWall(a,side,upper),caveWall(b,side,upper));}else shell(id,'wall',z[k],z[k+1],wall(a,side),wall(b,side));}
  if(g.family!==3)for(let i=0;i<4;i++)shell('roof-'+k+'-'+i,'roof',z[k],z[k+1],roof(a,i),roof(b,i))
 }
 // Actual masonry ribs, not painted outlines. The centerline remains open.
 if(g.family===0)for(const k of [2,3]){
  const s=sections[k],z0=z[k]-.13,z1=z[k]+.13;
  for(const side of [-1,1])shell('pier-'+k+'-'+(side<0?'L':'R'),'wall',z0,z1,wall(s,side,.15),wall(s,side,.15));
  for(let i=0;i<4;i++)shell('rib-'+k+'-'+i,'roof',z0,z1,roof(s,i,.16),roof(s,i,.16));
 }
 for(const [name,ids] of Object.entries(groups))if(ids.length)commands.push({op:'group',name,ids});
 const session=studio(palette);session.dispatch({op:'edit',commands});const inspection=session.dispatch({op:'inspect'}),exp=session.dispatch({op:'export'});
 if(inspection.edge_errors+inspection.orientation_errors+inspection.degenerate_triangles||inspection.summed_signed_volume_m3<=0||inspection.triangles>1000)throw Error('Corridor mesh rejected');
 return {version:VERSION,genome:g,seed:SEED,palette:{...palette},recipe:exp.recipe,obj:exp.obj,inspection,groups,sections,z,clearance:{minWidth:Math.min(...sections.map(s=>s.wL+s.wR))-(g.family===0?.3:0),minCenterHeight:g.family===3?null:Math.min(...sections.map(s=>s.crown[2][1]))-(g.family===0?.16:0)}};
}
const api={VERSION,SEED,NAME,ranges,initial,normalize,breed,make};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Corridor=api;
})(globalThis);
