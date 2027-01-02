import {resolveAll,connection,SCHEMA} from '../../modules/aperture-contract.js';
const corners=[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]];
export function scene(){
 const parents=[{id:'A',artifactId:'frame',w:0},{id:'B',artifactId:'frame',w:1,x:12}];
 const ledger={schema:SCHEMA,apertures:parents.map((p,i)=>({id:p.id,parentId:p.id,destinationId:parents[1-i].id,corners,enabled:true,permissions:{view:true,cargo:true,player:true}}))};
 let resolved=resolveAll(ledger,parents);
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
