// Deterministic world job kernel: no DOM, rendering, networking or factory dependency.
(function(root){
const node=typeof module!=='undefined'&&module.exports, G=node?require('../../machines/grass-colony-001/colony.js'):root.Colony,R=node?require('../../work-room/rock-gray-001/rock.js'):root.Rock;
const VERSION='world-gray-001',SIZE=44,N=44,HALF=SIZE/2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),round=x=>+x.toFixed(6);
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function generate(seed=77,density=1){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||![.5,1,1.5].includes(density))throw Error('Invalid world input');
 const r=rng(seed),phase=r()*6.28,river=z=>3.7*Math.sin(z*.145+phase)+1.5*Math.sin(z*.29-phase),dist=(x,z)=>Math.abs(x-river(z)),field=(x,z)=>G.field(x/6,z/6,seed),width=z=>2.2+.48*Math.sin(z*.17+phase);
 const grid=[];for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=i-HALF,z=j-HALF,d=dist(x,z),a=clamp((d-width(z)+.3)/3.2,0,1),h=-.8+a*(1.1+3.0*field(x,z)+.8*Math.sin(z*.14));grid.push(round(h))}
 // Same diagonal and interpolation as the rendered terrain.
 function height(x,z){const u=clamp(x+HALF,0,N-1e-8),v=clamp(z+HALF,0,N-1e-8),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*(N+1)+i,p=grid[k],q=grid[k+1],s=grid[k+N+1],t=grid[k+N+2];return a+b<=1?p+(q-p)*a+(s-p)*b:t+(s-t)*(1-a)+(q-t)*(1-b)}
 function biome(x,z){const d=dist(x,z),h=height(x,z);if(h<.06)return 'water';if(d<width(z)+2.5)return 'bank';if(z<-4+4*(field(x,z)-.5))return 'highland';if(x>river(z))return 'woodland';return 'meadow'}
 const trees=[],rocks=[],grass=[],occupied=[];
 const target={trees:Math.round(62*density),rocks:Math.round(44*density),grass:Math.round(620*density)};
 function place(list,count,fn){let attempts=0;while(list.length<count&&attempts++<count*160){const x=round((r()-.5)*(SIZE-4)),z=round((r()-.5)*(SIZE-4)),y=round(height(x,z)),b=biome(x,z),f=field(x,z);if(y<.38)continue;const p=fn(x,z,y,b,f);if(p)list.push({x,y,z,biome:b,...p})}if(list.length!==count)throw Error('Placement budget exhausted')}
 place(trees,target.trees,(x,z,y,b,f)=>{
 const p={bank:.48,highland:.84,woodland:.88,meadow:.18}[b]||0;if(r()>p*(.48+.52*f)||occupied.some(o=>Math.hypot(x-o.x,z-o.z)<o.radius+1.3))return;
 const family=b==='bank'?'palm':b==='highland'?'conifer':b==='woodland'?'broadleaf':r()<.7?'broadleaf':'conifer';occupied.push({x,z,radius:1.15});return {family,variant:Math.floor(r()*4),angle:round(r()*6.283),scale:round(.65+r()*.5)}
 });
 place(rocks,target.rocks,(x,z,y,b,f)=>{
 if(r()>(b==='highland'?.8:b==='bank'?.72:.38)||occupied.some(o=>Math.hypot(x-o.x,z-o.z)<o.radius+1.05))return;
 const family=b==='highland'?(r()<.65?'basalt':'granite'):b==='bank'?(r()<.65?'shale':'boulder'):(r()<.7?'boulder':'granite');const s=Math.floor(r()*4294967296),rr=rng(s),genome=R.normalize({family,...Object.fromEntries(Object.entries(R.limits[family]).map(([k,[lo,hi]])=>[k,lo+rr()*(hi-lo)]))});const scale=round(.28+r()*.42);occupied.push({x,z,radius:Math.max(genome.width,genome.depth)*scale*.5});return {family,genome,seed:s,angle:round(r()*6.283),scale}
 });
 // Existing multiscale grass field determines patches. Grass is excluded around tree/rock centers and water.
 place(grass,target.grass,(x,z,y,b,f)=>{if(r()>Math.pow(f,2)*({bank:.82,highland:.6,woodland:.8,meadow:1}[b]||0)||occupied.some(o=>Math.hypot(x-o.x,z-o.z)<o.radius*.65))return;const t=r();return {type:t<.3?'007':t<.7?'003':'016',angle:round(r()*6.283),scale:round(.75+r()*.9)}});
 const counts={};for(const p of [...trees,...rocks])counts[p.family]=(counts[p.family]||0)+1;for(const p of grass)counts['grass-'+p.type]=(counts['grass-'+p.type]||0)+1;
 return {version:VERSION,seed,density,size:SIZE,resolution:N,grid,trees,rocks,grass,counts,waterLevel:0,terrainTriangles:N*N*2,river:{phase:round(phase)},};
}
const api={VERSION,SIZE,N,generate};if(node)module.exports=api;else root.World=api;
})(globalThis);
