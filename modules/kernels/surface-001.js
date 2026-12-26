(function(root){
'use strict';
const VERSION='surface-001',SEED=0x4f524d31;
const ranges={red:[.12,.78],green:[.12,.78],blue:[.12,.78],grain:[0,1],grainScale:[5,55],strata:[0,1],layerScale:[2,18],fractures:[0,1],veins:[0,1],relief:[0,.12],roughness:[.12,.99],moss:[0,1],mossScale:[1,8],weathering:[0,1]};
const base={red:.49,green:.48,blue:.45,grain:.55,grainScale:29,strata:0,layerScale:8,fractures:.35,veins:.04,relief:.055,roughness:.83,moss:0,mossScale:3,weathering:.3};
const founders=[
 {name:'Granite',grain:.92,grainScale:42,fractures:.42,red:.53,green:.48,blue:.46,relief:.055,roughness:.82},
 {name:'Slate',red:.27,green:.33,blue:.38,grain:.32,strata:.94,layerScale:12,fractures:.65,veins:.18,relief:.062,roughness:.5},
 {name:'Limestone',red:.69,green:.64,blue:.53,grain:.36,grainScale:17,strata:.25,layerScale:4,fractures:.66,veins:.36,relief:.082,roughness:.93,weathering:.86},
 {name:'Mossy fieldstone',red:.38,green:.42,blue:.39,grain:.6,fractures:.66,relief:.09,moss:.85,mossScale:3.6,weathering:.72,roughness:.9}
];
function normalize(g){if(!g||typeof g.name!=='string'||g.name.length>80)throw Error('Invalid material name');const o={name:g.name};for(const [k,[lo,hi]] of Object.entries(ranges)){if(!Number.isFinite(g[k]))throw Error('Invalid '+k);o[k]=+Math.max(lo,Math.min(hi,g[k])).toFixed(5)}return o}
function rng(s){let a=s>>>0;return()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
function initial(){return founders.map(f=>normalize({...base,...f}))}
function breed(p,generation,spread){if(!Number.isInteger(generation)||generation<1||!Number.isFinite(spread)||spread<0||spread>.5)throw Error('Invalid generation');const a=normalize(p),r=rng(SEED+Math.imul(generation,19391));return [a,...Array.from({length:3},(_,i)=>{const b={...a,name:spread?'G'+generation+' · '+'BCD'[i]:a.name};for(const [k,[lo,hi]] of Object.entries(ranges))b[k]=a[k]+(r()*2-1)*(hi-lo)*spread;return normalize(b)})]}
const api={VERSION,SEED,ranges,normalize,initial,breed};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Surface=api;
})(globalThis);
