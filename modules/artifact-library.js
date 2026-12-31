import {validateArtifact} from './artifact-contract.js';
// Portable artifact records, independent of rendering and storage.
export function createLibrary(storage){
 const key='form-artifact-library-001';let records=[];
 const validate=validateArtifact;
 function load(){const raw=storage.getItem(key);if(raw){const x=JSON.parse(raw);if(!Array.isArray(x))throw Error('Invalid library');records=x.map(validate);if(new Set(records.map(r=>r.id)).size!==records.length)throw Error('Duplicate artifact IDs')}return list()}
 function list(){return JSON.parse(JSON.stringify(records))}
 function put(record){const r=validate(record);if(records.some(x=>x.id===r.id))throw Error('Artifact already exists');const next=[...records,r];storage.setItem(key,JSON.stringify(next));records=next;return r.id}
 function get(id){const r=records.find(x=>x.id===id);if(!r)throw Error('Artifact not found');return validate(r)}
 return {load,list,put,get};
}
