// Seeded multiscale spatial distribution; independent of rendering and FORM.
(function(root){
const SIZE=4,MAX=900,VERSION='grass-colony-001';
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function hash(x,z,seed){let h=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(seed,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295}
const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
function noise(x,z,seed){const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j);return mix(mix(hash(i,j,seed),hash(i+1,j,seed),u),mix(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v)}
function field(x,z,seed){let value=0,weight=0;for(let o=0;o<4;o++){const f=.65*Math.pow(2,o),a=Math.pow(.52,o);value+=a*noise(x*f+11.7,z*f-3.4,seed+o*137);weight+=a}return value/weight}
function generate({seed=77,count=520,patch=1,mode='mix'}={}){
 seed=seed>>>0;count=Math.min(MAX,Math.max(0,Math.round(count)));patch=Math.max(0,Math.min(1,patch));if(!['mix','007','003','016'].includes(mode))throw Error('Unknown bloodline');
 const r=rng(seed),out=[],typeRng=rng(seed^0x73A64F21);let attempts=0;
 const low=Math.round(count*.30),tall=Math.round(count*.30),types=Array.from({length:count},(_,i)=>i<low?'007':i<low+tall?'016':'003');
 for(let i=types.length-1;i>0;i--){const j=Math.floor(typeRng()*(i+1));[types[i],types[j]]=[types[j],types[i]]}
 while(out.length<count&&attempts++<MAX*100){const x=(r()-.5)*SIZE,z=(r()-.5)*SIZE,roll=r(),choice=r(),angle=r()*Math.PI*2;const f=field(x,z,seed);const probability=mix(1,.06+.94*Math.pow(Math.max(0,Math.min(1,(f-.22)/.48)),2.45),patch);if(roll>probability)continue;
 // Fixed mixture at equal population: same bloodline counts across distributions.
 const type=mode==='mix'?types[out.length]:mode;
 out.push({x:+x.toFixed(5),z:+z.toFixed(5),angle:+angle.toFixed(6),type});
 }
 if(out.length!==count)throw Error('Placement budget exhausted');return out;
}
function stats(list){const counts={'007':0,'003':0,'016':0},cells=Array(64).fill(0);for(const t of list){counts[t.type]++;const i=Math.min(7,Math.floor((t.x+SIZE/2)/SIZE*8)),j=Math.min(7,Math.floor((t.z+SIZE/2)/SIZE*8));cells[j*8+i]++}const mean=list.length/64,variance=cells.reduce((s,n)=>s+(n-mean)**2,0)/64;return {counts,tufts:list.length,blades:list.length*16,triangles:list.length*704,occupied:cells.filter(Boolean).length,dispersion:mean?variance/mean:0}}
const api={VERSION,SIZE,MAX,field,generate,stats};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Colony=api;
})(globalThis);
