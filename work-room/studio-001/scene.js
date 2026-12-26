// FORM Studio scene model. No DOM, GL, or networking. Existing cartridges are the source of geometry.
(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports;
const carts=node?{table:require('../table-gray-001/table.js'),chair:require('../chair-gray-001/chair.js'),tree:require('../tree-gray-001/tree.js'),rock:require('../rock-gray-001/rock.js'),grass:require('../grass-lab-001/grass.js')}:{table:root.Table,chair:root.Chair,tree:root.Tree,rock:root.Rock,grass:root.Grass};
const grass=node?require('../grass-colony-001/bloodlines.js'):root.Bloodlines,trees=node?require('../tree-colony-001/bloodlines.js'):root.TreeBloodlines,VERSION='form-studio-001',MAX=80;
const copy=x=>JSON.parse(JSON.stringify(x)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),round=x=>+x.toFixed(4);
const catalog=[
 ...carts.table.initial().map(g=>({key:'table-'+g.family,name:g.family+' table',kind:'table',genome:g,seed:carts.table.SEED,generation:0,scale:1})),
 ...carts.chair.initial().map(g=>({key:'chair-'+g.family,name:g.family+' chair',kind:'chair',genome:g,seed:carts.chair.SEED,generation:0,scale:1})),
 ...trees.map(t=>({key:'tree-'+t.family,name:t.family[0].toUpperCase()+t.family.slice(1)+' tree',kind:'tree',genome:t.genome,seed:t.seed,generation:t.generation,scale:.65})),
 ...carts.rock.FAMILIES.map(f=>({key:'rock-'+f,name:f[0].toUpperCase()+f.slice(1),kind:'rock',genome:carts.rock.initial(f)[0],seed:carts.rock.SEED,generation:0,scale:.4})),
 ...grass.map(t=>({key:'grass-'+t.id,name:t.name+' grass',kind:'grass',genome:t.genome,seed:t.seed,generation:t.generation,scale:1}))
];
const entry=key=>catalog.find(a=>a.key===key);
function asset(a){const c=carts[a?.kind];if(!c||typeof a.name!=='string'||a.name.length>80||!Number.isInteger(a.seed)||a.seed<0||a.seed>0xffffffff||!Number.isInteger(a.generation)||a.generation<0||a.generation>1000000)throw Error('Invalid asset');return {kind:a.kind,name:a.name,genome:c.normalize(a.genome),seed:a.seed,generation:a.generation}}
function item(o){if(!Number.isInteger(o.id)||o.id<1||![o.x,o.z,o.angle,o.scale].every(Number.isFinite))throw Error('Invalid object transform');return {id:o.id,...asset(o),x:round(clamp(o.x,-3.65,3.65)),z:round(clamp(o.z,-2.85,2.85)),angle:round(((o.angle%360)+360)%360),scale:round(clamp(o.scale,.1,2.5))}}
function normalize(s){if(s?.version!==VERSION||!['tavern','courtyard'].includes(s.room)||!Array.isArray(s.objects)||s.objects.length>MAX||!Number.isInteger(s.nextId))throw Error('Invalid scene');const objects=s.objects.map(item);if(new Set(objects.map(o=>o.id)).size!==objects.length||s.nextId<=Math.max(0,...objects.map(o=>o.id)))throw Error('Invalid object IDs');return {version:VERSION,room:s.room,nextId:s.nextId,objects}}
function create(room='tavern'){let s={version:VERSION,room,nextId:1,objects:[]};const add=(key,x,z,angle=0,scale)=>{s=place(s,key,x,z,angle,scale).scene};
 if(room==='tavern'){add('table-Tavern',-.88,.28);add('chair-Ladderback',-.88,1.1,180);add('chair-Ladderback',-.88,-.52);add('table-Pedestal',2.12,-.97);add('chair-Crossback',2.1,-.18,180);add('chair-Crossback',2.12,-1.72);add('table-Writing',-2.18,-2.07);add('chair-Armchair',-2.18,-1.35,180);add('chair-Throne',1.95,1.65,180)}
 else {add('tree-broadleaf',-2.5,-1.6,20,.7);add('tree-conifer',2.5,-1.8,35,.65);add('rock-granite',2.35,1.35,25);add('rock-boulder',-2.4,1.6,50);add('table-Trestle',0,0);add('chair-Crossback',0,.8,180);for(let i=0;i<7;i++)add('grass-'+['003','007','016'][i%3],-3.3+i*.92,2.2,37*i,1.5)}
 return normalize(s)
}
function place(s,key,x,z,angle=0,scale){const a=entry(key);if(!a)throw Error('Unknown catalog asset');if(s.objects.length>=MAX)throw Error('Scene capacity is '+MAX+' objects');const o=item({...a,id:s.nextId,x,z,angle,scale:scale??a.scale});return {scene:{...s,nextId:s.nextId+1,objects:[...s.objects,o]},id:o.id}}
function change(s,id,patch){if(!s.objects.some(o=>o.id===id))throw Error('Object not found');return {...s,objects:s.objects.map(o=>o.id===id?item({...o,...patch,id}):o)}}
function remove(s,id){return {...s,objects:s.objects.filter(o=>o.id!==id)}}
function duplicate(s,id){const o=s.objects.find(o=>o.id===id);if(!o||s.objects.length>=MAX)throw Error('Cannot duplicate');const a=item({...o,id:s.nextId,x:o.x+.35,z:o.z+.35});return {scene:{...s,nextId:s.nextId+1,objects:[...s.objects,a]},id:a.id}}
function make(studio,a){return carts[a.kind].make(studio,a.genome,{seed:a.seed})}
function brood(a,generation,spread){if(a.kind==='rock')throw Error('Rocks are sampled separately, not bred');return carts[a.kind].children(a.genome,generation,spread).map((genome,i)=>asset({...a,genome,generation:i?generation:a.generation}))}
function adopt(s,id,a){const old=s.objects.find(o=>o.id===id);if(!old||old.kind!==a.kind)throw Error('Invalid descendant');return change(s,id,asset(a))}
function sampleRock(o){if(o.kind!=='rock')throw Error('Not a rock');let a=(Math.imul(o.seed,1664525)+1013904223)>>>0,t=a;const r=()=>{t=(Math.imul(t,1664525)+1013904223)>>>0;return t/4294967296};const g={family:o.genome.family};for(const [k,[lo,hi]] of Object.entries(carts.rock.limits[g.family]))g[k]=lo+(hi-lo)*r();return asset({...o,seed:a,genome:carts.rock.normalize(g)})}
function manifest(studio,s){return {scene:normalize(s),assets:s.objects.map(o=>{const m=make(studio,o);return{id:o.id,version:m.version,seed:m.seed,genome:m.genome,palette:m.palette,recipe:m.recipe}})}}
const api={VERSION,MAX,catalog,carts,copy,normalize,create,place,change,remove,duplicate,adopt,make,brood,sampleRock,manifest};if(node)module.exports=api;else root.StudioScene=api;
})(globalThis);
