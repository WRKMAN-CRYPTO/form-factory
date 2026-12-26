// FORM module registry v1. No DOM, rendering, network or generator dependencies.
(function(root){
'use strict';
const VERSION='registry-001',states=['experimental','active','legacy','retired'];
function create(){
 const entries=new Map(), key=(id,version)=>JSON.stringify([id,version]);
 const valid=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(s);
 function register(m){
  if(!m||!valid(m.id)||!valid(m.version)||!states.includes(m.lifecycle)||!m.capabilities||typeof m.capabilities!=='object'||Array.isArray(m.capabilities))throw Error('Invalid module');
  const k=key(m.id,m.version);if(entries.has(k))throw Error('Duplicate module version');
  const capabilities=Object.freeze({...m.capabilities});
  if(!Object.keys(capabilities).length||Object.entries(capabilities).some(([n,f])=>!valid(n)||typeof f!=='function'))throw Error('Invalid capability');
  const dependencies=Object.freeze((m.dependencies||[]).map(d=>{if(!valid(d.id)||!valid(d.version))throw Error('Invalid dependency');return Object.freeze({id:d.id,version:d.version})}));
  const entry=Object.freeze({id:m.id,version:m.version,lifecycle:m.lifecycle,reason:'',dependencies,capabilities});
  entries.set(k,entry);return entry;
 }
 function resolve(id,version){const e=entries.get(key(id,version));if(!e)throw Error('Unknown module version: '+id+'@'+version);return e}
 function check(id,version){const visited=new Set(),stack=new Set();function walk(i,v){const k=key(i,v);if(stack.has(k))throw Error('Dependency cycle: '+i);if(visited.has(k))return;const e=resolve(i,v);stack.add(k);for(const d of e.dependencies)walk(d.id,d.version);stack.delete(k);visited.add(k)}walk(id,version);return true}
 function discover({capability,lifecycle='active'}={}){return [...entries.values()].filter(e=>(lifecycle==='all'||e.lifecycle===lifecycle)&&(!capability||Object.hasOwn(e.capabilities,capability)))}
 function transition(id,version,lifecycle,reason){if(!states.includes(lifecycle)||typeof reason!=='string'||!reason.trim())throw Error('Lifecycle change requires reason');const e=resolve(id,version),next=Object.freeze({...e,lifecycle,reason});entries.set(key(id,version),next);return next}
 function invoke(id,version,capability,args=[],{restore=false}={}){const e=resolve(id,version);check(id,version);if(e.lifecycle==='retired'&&(!restore||capability!=='restore'))throw Error('Retired module');if(!Object.hasOwn(e.capabilities,capability))throw Error('Unsupported capability');return e.capabilities[capability](...args)}
 return Object.freeze({register,resolve,check,discover,transition,invoke});
}
const api=Object.freeze({VERSION,create});if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FormRegistry=api;
})(globalThis);
