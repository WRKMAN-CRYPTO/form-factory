// Renderer genetics: no geometry, camera, or world state in a profile.
(function(root){
const VERSION='perception-001';
const ranges={ambient:[.14,.9],key:[.25,1.65],azimuth:[-180,180],elevation:[15,85],warmth:[-.85,.85],saturation:[0,1.65],contrast:[.65,1.75],bands:[0,12],ink:[0,1],edgeWidth:[.7,2.6],dither:[0,1],pixel:[1,6],fog:[0,.85],fogWarm:[-.8,.8],exposure:[.65,1.45]};
const profiles=[
 {name:'A · Soft daylight',ambient:.73,key:.56,azimuth:-40,elevation:58,warmth:.25,saturation:.92,contrast:.95,bands:0,ink:.06,edgeWidth:1,dither:0,pixel:1,fog:.24,fogWarm:.2,exposure:1.12},
 {name:'B · Ink & paper',ambient:.54,key:.88,azimuth:-50,elevation:47,warmth:.16,saturation:.65,contrast:1.22,bands:4,ink:.8,edgeWidth:1.0,dither:.1,pixel:1,fog:.12,fogWarm:.38,exposure:1.18},
 {name:'C · Moonlit steel',ambient:.23,key:1.48,azimuth:125,elevation:26,warmth:-.77,saturation:1.04,contrast:1.3,bands:0,ink:.25,edgeWidth:.8,dither:0,pixel:1,fog:.52,fogWarm:-.72,exposure:.91},
 {name:'D · Ochre mosaic',ambient:.57,key:.94,azimuth:20,elevation:34,warmth:.78,saturation:1.25,contrast:1.15,bands:5,ink:.38,edgeWidth:1.4,dither:.72,pixel:3,fog:.13,fogWarm:.81,exposure:1.13}
];
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),round=x=>+x.toFixed(5),int=new Set(['bands','pixel']);
function normalize(p){if(!p||typeof p.name!=='string'||p.name.length>80)throw Error('Invalid profile name');const out={name:p.name};for(const [k,[lo,hi]] of Object.entries(ranges)){const v=p[k];if(!Number.isFinite(v))throw Error('Invalid '+k);out[k]=int.has(k)?Math.round(clamp(v,lo,hi)):round(clamp(v,lo,hi))}return out}
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function initial(){return profiles.map(normalize)}
function breed(parent,generation,spread){if(!Number.isInteger(generation)||generation<1||!Number.isFinite(spread)||spread<0||spread>.5)throw Error('Invalid generation or spread');let p=normalize(parent),r=rng((0xB84B0739+Math.imul(generation,751913))>>>0);
 return [p,...Array.from({length:3},(_,i)=>{let g={...p,name:'G'+generation+' · '+'BCD'[i]};for(const [k,[lo,hi]] of Object.entries(ranges))g[k]=p[k]+(r()*2-1)*(hi-lo)*spread;return normalize(g)})]
}
function identity(p){const a=normalize(p);delete a.name;return JSON.stringify(a)}
const api={VERSION,ranges,normalize,initial,breed,identity};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Perception001=api;
})(globalThis)
