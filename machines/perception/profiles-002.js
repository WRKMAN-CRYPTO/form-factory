// Perception 002: inheritable rendering operators, not changes to the mesh.
(function(root){
'use strict';
const VERSION='perception-002',TECHNIQUES=['woodcut','wash','glass','spectral','dots','charcoal'];
const ranges={ambient:[.14,.95],key:[.25,1.65],azimuth:[-180,180],elevation:[15,85],warmth:[-.85,.85],saturation:[0,1.65],contrast:[.65,1.75],bands:[0,12],ink:[0,1],edgeWidth:[.7,2.6],dither:[0,1],pixel:[1,6],fog:[0,.85],fogWarm:[-.8,.8],exposure:[.65,1.45],woodcut:[0,1],wash:[0,1],glass:[0,1],spectral:[0,1],dots:[0,1],charcoal:[0,1],markSize:[2.5,9],grain:[0,1],paper:[0,1],bleed:[0,1],glow:[0,1],hueShift:[0,1]};
const base={ambient:.58,key:.85,azimuth:-46,elevation:52,warmth:.12,saturation:.9,contrast:1.03,bands:0,ink:.1,edgeWidth:1,dither:0,pixel:1,fog:.14,fogWarm:.2,exposure:1.12,woodcut:0,wash:0,glass:0,spectral:0,dots:0,charcoal:0,markSize:4,grain:.28,paper:.7,bleed:.35,glow:.55,hueShift:.12};
const founders=[
 {name:'Woodcut',woodcut:1,ambient:.5,key:1.1,contrast:1.19,ink:.48,markSize:3.7,paper:.9,grain:.32},
 {name:'Watercolor',wash:1,ambient:.74,key:.59,contrast:.93,saturation:1.16,ink:.04,markSize:6.5,bleed:.8,paper:.83,grain:.42},
 {name:'Stained glass',glass:1,ambient:.39,key:1.24,contrast:1.08,saturation:1.4,ink:.88,edgeWidth:1.25,markSize:4.6,glow:.77,hueShift:.23},
 {name:'Spectral',spectral:1,ambient:.29,key:1.26,contrast:1.16,saturation:1.2,ink:.18,markSize:4,glow:.65,hueShift:.44},
 {name:'Pointillism',dots:1,ambient:.65,key:.78,contrast:1.08,ink:.09,markSize:4,grain:.6,paper:.64},
 {name:'Charcoal',charcoal:1,ambient:.44,key:1.04,contrast:1.26,ink:.54,edgeWidth:1.1,markSize:5.4,grain:.85,paper:.3}
];
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),round=x=>+x.toFixed(5),int=new Set(['bands','pixel']);
function normalize(p){if(!p||typeof p.name!=='string'||p.name.length>96)throw Error('Invalid profile name');const out={name:p.name};for(const [k,[lo,hi]] of Object.entries(ranges)){const v=p[k];if(!Number.isFinite(v))throw Error('Invalid '+k);out[k]=int.has(k)?Math.round(clamp(v,lo,hi)):round(clamp(v,lo,hi))}return out}
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function founder(i){if(!Number.isInteger(i)||!founders[i])throw Error('Unknown founder');return normalize({...base,...founders[i]})}
function initial(page=0){return (page===1?[4,5,2,3]:[0,1,2,3]).map(founder)}
function identity(p){const a=normalize(p);delete a.name;return JSON.stringify(a)}
function mutate(p,r,spread,name){let g={...p,name};for(const [k,[lo,hi]] of Object.entries(ranges)){let amount=spread;if(TECHNIQUES.includes(k))amount*=p[k]>.015?.53:.24;g[k]=p[k]+(r()*2-1)*(hi-lo)*amount}return normalize(g)}
function blend(a,b,t){const g={...a};for(const k of Object.keys(ranges)){if(k==='azimuth'){const delta=((b[k]-a[k]+540)%360)-180;g[k]=((a[k]+t*delta+540)%360)-180}else g[k]=a[k]*(1-t)+b[k]*t}return normalize(g)}
function validate(g,s){if(!Number.isInteger(g)||g<1||!Number.isFinite(s)||s<0||s>.5)throw Error('Invalid generation or mutation spread')}
function breed(parent,generation,spread){validate(generation,spread);const p=normalize(parent),r=rng((0xB84B0739+Math.imul(generation,751913))>>>0);return [p,...Array.from({length:3},(_,i)=>mutate(p,r,spread,'G'+generation+' · '+'BCD'[i]))]}
function crossbreed(parent,donor,generation,spread){validate(generation,spread);const a=normalize(parent),b=normalize(donor),r=rng((0xE12BBC18+Math.imul(generation,751913))>>>0);return [a,...[.30,.50,.70].map((t,i)=>mutate(blend(a,b,t),r,spread,'G'+generation+' · '+Math.round(t*100)+'% donor'))]}
const api={VERSION,ranges,TECHNIQUES,founder,founderNames:founders.map(p=>p.name),normalize,initial,breed,crossbreed,identity};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Perception002=api;
})(globalThis)
