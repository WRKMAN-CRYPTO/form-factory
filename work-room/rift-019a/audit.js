import {importLegacy,resolveAll,connection} from '../../modules/aperture-contract.js';
import {opticalPair} from '../../modules/aperture-optics.js';
export function audit(record){
 if(record?.schema!=='rift-state-001'||!record.portals)throw Error('Missing Rift checkpoint');
 const {ledger,parents}=importLegacy(record.portals),resolved=resolveAll(ledger,parents);
 const rows=resolved.map(a=>{const b=resolved.find(b=>b.id===a.destinationId);const issues=[];for(const kind of ['view','cargo','player'])if(a.permissions[kind])try{kind==='view'?opticalPair(a.frame,b.frame):connection(resolved,a.id,kind)}catch(e){issues.push(kind+': '+e.message)}return {id:a.id,w:a.w,to:b.w,permissions:a.permissions,width:a.frame.w,height:a.frame.h,issues}});
 return {schema:'rift-aperture-audit-001',parents,ledger,rows,objects:record.composition?.instances?.length??null,cargo:record.portals.bodies?.length??0};
}
