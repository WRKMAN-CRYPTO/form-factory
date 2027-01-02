import {instance,point} from './spatial-composition.js';
import {frame,pair} from './aperture-passage.js';
export const SCHEMA='aperture-contract-001';
const id=v=>typeof v==='string'&&v.trim().length>0;
const copy=v=>JSON.parse(JSON.stringify(v));
export function normalize(raw){
 if(raw?.schema!==SCHEMA||!Array.isArray(raw.apertures))throw Error('Invalid aperture ledger');
 const ids=new Set();
 const apertures=raw.apertures.map(a=>{
 if(!id(a.id)||ids.has(a.id)||!id(a.parentId)||!id(a.destinationId)||a.id===a.destinationId)throw Error('Invalid aperture identity');
 ids.add(a.id);frame(a.corners);
 if(!['view','cargo','player'].every(k=>typeof a.permissions?.[k]==='boolean')||typeof a.enabled!=='boolean')throw Error('Invalid permissions');
 return {id:a.id,parentId:a.parentId,destinationId:a.destinationId,corners:copy(a.corners),permissions:{view:a.permissions.view,cargo:a.permissions.cargo,player:a.permissions.player},enabled:a.enabled};
 });
 for(const a of apertures)if(!ids.has(a.destinationId))throw Error('Missing destination');
 return {schema:SCHEMA,apertures};
}
export function resolveAll(raw,parents){
 const ledger=normalize(raw),map=new Map();
 for(const p of parents.map(instance)){if(map.has(p.id))throw Error('Duplicate parent');map.set(p.id,p)}
 return ledger.apertures.map(a=>{const p=map.get(a.parentId);if(!p)throw Error('Missing parent');const corners=a.corners.map(c=>point(p,c));return {...a,w:p.w,corners,frame:frame(corners)}})
}
export function connection(resolved,id,kind){
 if(!['view','cargo','player'].includes(kind))throw Error('Unknown permission');
 const a=resolved.find(a=>a.id===id);if(!a||!a.enabled||!a.permissions[kind])return null;
 const b=resolved.find(b=>b.id===a.destinationId);if(!b||!b.enabled)return null;
 return {source:a,destination:b,mapping:pair(a.frame,b.frame)};
}
export function importLegacy(raw){
 if(raw?.version!==1||!Array.isArray(raw.links))throw Error('Invalid legacy ledger');
 const parents=[],apertures=[];
 for(const l of raw.links){
 if(!Number.isSafeInteger(l.id)||l.id<1||!['one-way','two-way','view-only'].includes(l.type))throw Error('Invalid legacy link');
 for(const side of ['a','b']){
 const p=l[side],view=l.type==='view-only',q=view?(p.window||{}):{},n=(k,d,min,max)=>Number.isFinite(q[k])?Math.max(min,Math.min(max,q[k])):d;
 const key='legacy-'+l.id+side,other='legacy-'+l.id+(side==='a'?'b':'a');
 const width=n('width',1.26,q.optical===true?.005:.4,4),height=n('height',view?1.12:l.type==='two-way'?1.98:1.13,q.optical===true?.005:.3,3);
 const y=n('y',view?1.34:l.type==='two-way'?1.04:.88,.3,4);
 parents.push(instance({id:key,artifactId:'legacy-portal-frame',w:p.w,x:p.x+n('dx',0,-2,2),y,z:p.z+n('dz',0,-2,2),angle:n('angle',0,-360,360)}));
 apertures.push({id:key,parentId:key,destinationId:other,corners:[[-width/2,-height/2,0],[width/2,-height/2,0],[width/2,height/2,0],[-width/2,height/2,0]],enabled:true,permissions:{view:true,cargo:l.type==='two-way'||l.type==='one-way'&&side==='a',player:l.type==='two-way'}});
 }}
 const ledger=normalize({schema:SCHEMA,apertures});resolveAll(ledger,parents);
 return {ledger,parents,legacy:copy(raw)};
}

