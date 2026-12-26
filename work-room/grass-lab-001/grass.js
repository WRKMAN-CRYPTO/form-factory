// Pure, deterministic FORM/1 manufacturing cartridge. No DOM, runtime state or imports.
(function(root){
const VERSION='grass-genome-001', SEED=28194613;
const limits={height:[.16,.42],width:[.007,.026],curve:[12,105],taper:[.65,2.1],hue:[77,132]};
const initial=[
 {height:.27,width:.012,curve:34,taper:1.05,hue:108},
 {height:.22,width:.021,curve:57,taper:1.35,hue:96},
 {height:.34,width:.009,curve:20,taper:.82,hue:120},
 {height:.29,width:.016,curve:89,taper:1.65,hue:87}
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function random(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function normalize(g){const out={};for(const [k,[a,b]] of Object.entries(limits)){const val=Number(g[k]);if(!Number.isFinite(val))throw Error('Invalid '+k);out[k]=+clamp(val,a,b).toFixed(5)}return out}
function children(parent,generation,amount=.22){
 const rng=random(SEED+Math.imul(19391,generation)),base=normalize(parent);
 return [base,...Array.from({length:3},()=>normalize(Object.fromEntries(Object.entries(limits).map(([k,[lo,hi]])=>[k,base[k]+(rng()*2-1)*(hi-lo)*amount]))))];
}
function color(h,s,l){s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return '#'+f(0)+f(8)+f(4)}
function make(Studio,genome,{single=false,seed=SEED}={}){
 const g=normalize(genome),rng=random(seed),palette={};
 for(let j=0;j<5;j++){palette['grass'+j]=color(g.hue+(j-2)*3,43+(j%2)*5,28+j*4);palette['tip'+j]=color(g.hue+(j-2)*3-3,43,36+j*4)}
 const session=Studio(palette),commands=[],count=single?1:16;
 for(let i=0;i<count;i++){
  // Fixed layout and random factors across all candidates: only the genome varies.
  const r=i===0?0:.064*Math.sqrt(i/(count-1)),rootAngle=i*2.399963229728653+(rng()-.5)*.48;
  const origin=[r*Math.cos(rootAngle),0,r*Math.sin(rootAngle)];
  const angle=single?.2:rootAngle+(rng()-.5)*1.35;
  const dir=[Math.cos(angle),0,Math.sin(angle)],right=[-Math.sin(angle),0,Math.cos(angle)];
  const length=g.height*(single?1:.57+rng()*.59), width=g.width*(single?1:.75+rng()*.50);
  const lean=(single?7:6+rng()*21)*Math.PI/180,bend=g.curve*(single?1:.65+rng()*.65)*Math.PI/180;
  const mat=Math.floor(rng()*5),id='blade-'+String(i+1).padStart(2,'0'),ts=[0,.17,.38,.65,.85,1];
  commands.push({op:'loft',id,from:[0,0,0],to:[0,.3,0],sides:4,rings:ts.map(t=>[t,.01,.001]),material:'grass'+mat});
  let cx=origin[0],cy=0,cz=origin[2],last=0;
  for(let j=0;j<ts.length;j++){
   const t=ts[j];for(let k=0;k<12;k++){const u=last+(t-last)*(k+.5)/12,ang=lean+bend*u*u,ds=length*(t-last)/12;cx+=dir[0]*Math.sin(ang)*ds;cy+=Math.cos(ang)*ds;cz+=dir[2]*Math.sin(ang)*ds}
   last=t;const theta=lean+bend*t*t,normal=[-dir[0]*Math.cos(theta),Math.sin(theta),-dir[2]*Math.cos(theta)];
   const shape=t===1?.025:(.58+.42*Math.min(t/.18,1))*Math.pow(1-t,g.taper);
   const half=Math.max(.00018,width*.5*shape),ridge=Math.max(.00009,half*.19);
   const center=[cx,Math.max(cy,.0002)+ridge,cz];
   const offsets=[right.map(x=>x*half),normal.map(x=>x*ridge),right.map(x=>-x*half),normal.map(x=>-x*ridge)];
   offsets.forEach((o,k)=>commands.push({op:'vertex',id,index:j*4+k,position:center.map((v,a)=>v+o[a])}));
  }
  // The upper faces get a material rather than a painted screen-space gradient.
  for(let f=17;f<=20;f++)commands.push({op:'paint',id,face:f,material:'tip'+mat});
 }
 // Batch limit 400 commands; preserve whole blades per edit.
 for(let i=0;i<commands.length;i+=29*10)session.dispatch({op:'edit',commands:commands.slice(i,i+29*10)});
 const info=session.dispatch({op:'inspect'}),exported=session.dispatch({op:'export'});
 if(info.triangles>1000||info.edge_errors||info.orientation_errors||info.degenerate_triangles)throw Error('FORM geometry rejected');
 return {version:VERSION,genome:g,seed,palette,bladeCount:count,inspection:info,recipe:exported.recipe,obj:exported.obj,mtl:exported.mtl};
}
const api={VERSION,SEED,limits,initial,normalize,children,make};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Grass=api;
})(globalThis);
