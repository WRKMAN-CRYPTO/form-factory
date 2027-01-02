import {resolveAll,connection,SCHEMA,normalize} from '../../modules/aperture-contract.js';
const corners=[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]];
export function scene(saved){
 const parents=saved? saved.parents.map(p=>({...p})) : [{id:'A',artifactId:'frame',w:0},{id:'B',artifactId:'frame',w:1,x:12}];
 const ledger=saved?normalize(saved.ledger):{schema:SCHEMA,apertures:parents.map((p,i)=>({id:p.id,parentId:p.id,destinationId:parents[1-i].id,corners,enabled:true,permissions:{view:true,cargo:true,player:true}}))};
 let resolved=resolveAll(ledger,parents);
 if(parents.length!==2||resolved.length!==2||parents.some((p,i)=>p.id!==['A','B'][i]||p.w!==i||p.q||p.size)||resolved.some((p,i)=>p.id!==['A','B'][i]||p.parentId!==p.id||p.destinationId!==['B','A'][i]||!p.enabled||!Object.values(p.permissions).every(Boolean)))throw Error('Unsupported gray room configuration');
 connection(resolved,'A','view');
 function transform(id,patch){const i=parents.findIndex(p=>p.id===id);if(i<0)throw Error('Unknown parent');const next=parents.map((p,j)=>({...p,...(i===j?patch:{})}));const r=resolveAll(ledger,next);connection(r,'A','cargo');parents.splice(0,parents.length,...next);resolved=r}
 function resize(scale){const next=parents.map(p=>({...p,scale}));const r=resolveAll(ledger,next);connection(r,'A','cargo');parents.splice(0,parents.length,...next);resolved=r}
 const link=(w,kind)=>connection(resolved,w===0?'A':'B',kind);
 function move(body,next,kind,r=.12){
 const c=link(body.w,kind);if(!c)return {...body,p:next};
 const hit=c.mapping.crossing(body.p,next,r);
 if(!hit)return {...body,p:next};
 const p=hit.position.map((v,i)=>v+c.destination.frame.z[i]*1e-7);
 return {...body,w:c.destination.w,p,v:c.mapping.vector(body.v),crossings:(body.crossings||0)+1};
 }
 return {ledger,parents,get resolved(){return resolved},link,move,transform,resize};
}

export function restore(raw){
 if(raw?.schema!=='passage-state-001')throw Error('Unknown checkpoint schema');
 const S=scene(raw);
 const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
 const body=b=>{if(!b||![0,1].includes(b.w)||!vec(b.p)||!vec(b.v)||!Number.isSafeInteger(b.crossings)||b.crossings<0)throw Error('Invalid body');return {...b,p:[...b.p],v:[...b.v]}};
 if(![-1,1].includes(raw.look)||!Array.isArray(raw.cargo)||raw.cargo.length>1000||![raw.total,raw.passed].every(n=>Number.isSafeInteger(n)&&n>=0)||raw.passed>raw.total)throw Error('Invalid checkpoint counters');
 return {S,player:body(raw.player),cargo:raw.cargo.map(body),look:raw.look,total:raw.total,passed:raw.passed};
}
export function snapshot(S,player,cargo,look,total,passed){
 const raw=JSON.parse(JSON.stringify({schema:'passage-state-001',parents:S.parents,ledger:S.ledger,player,cargo,look,total,passed}));restore(raw);return raw;
}
