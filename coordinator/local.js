import {initialState,transition} from './protocol.js?v=2.1';
// Same persisted database and protocol; read-only snapshots do not rewrite the ledger.
export const mode='LOCAL STATION';
const TIMEOUT=8000;
let dbPromise,connection;
function closeConnection(db){
  if(connection===db){connection=null;dbPromise=null;}
  db.close();
}
function open(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
    let settled=false,req;
    const fail=e=>{if(settled)return;settled=true;clearTimeout(timer);reject(e);};
    const timer=setTimeout(()=>fail(new Error('Storage open timed out. Close other Factory tabs and retry.')),TIMEOUT);
    try{req=indexedDB.open('form-factory-001',1);}catch(e){fail(e);return;}
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('coordinator'))req.result.createObjectStore('coordinator');};
    req.onsuccess=()=>{
      const db=req.result;if(settled){db.close();return;}
      settled=true;clearTimeout(timer);connection=db;
      db.onversionchange=()=>closeConnection(db);
      db.onclose=()=>{if(connection===db){connection=null;dbPromise=null;}};
      resolve(db);
    };
    req.onerror=()=>fail(req.error||new Error('Local storage unavailable'));
    req.onblocked=()=>fail(new Error('Storage blocked by another tab. Close old Factory tabs and retry.'));
  });
  const attempt=dbPromise;
  attempt.catch(()=>{if(dbPromise===attempt)dbPromise=null;});
  return attempt;
}
function id(prefix){return prefix+'-'+(typeof crypto.randomUUID==='function'?crypto.randomUUID().slice(0,8):Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>x.toString(16).padStart(2,'0')).join(''));}
export function newWorkerId(){return id('W')}
function transact(db,command,write){
  return new Promise((resolve,reject)=>{
    let tx;
    try{tx=db.transaction('coordinator',write?'readwrite':'readonly');}catch(e){closeConnection(db);reject(e);return;}
    let answer,error,settled=false;
    const end=(fn,value)=>{if(settled)return;settled=true;clearTimeout(timer);fn(value);};
    const timer=setTimeout(()=>{
      error=new Error('Storage transaction timed out. Close other Factory tabs and retry.');
      try{tx.abort();}catch{ /* it may have committed; snapshot reconciles, never replay a write */ }
      closeConnection(db);
      end(reject,error);
    },TIMEOUT);
    tx.oncomplete=()=>end(resolve,answer);
    tx.onabort=()=>end(reject,error||tx.error||new Error('Storage transaction aborted'));
    const store=tx.objectStore('coordinator'),get=store.get('state');
    get.onsuccess=()=>{
      if(settled)return;
      try{
        const s=get.result;
        if(!write){
          // Read-only unless initialization, migration or expiry actually requires a write.
          if(!s||s.version!==2){answer={needsWrite:true};return;}
          const next=s.next;
          transition(s,command);
          answer=s.next!==next?{needsWrite:true}:{state:s,result:null};
          return;
        }
        const state=s||initialState(id('S')),version=state.version,next=state.next;
        const result=transition(state,command);
        answer={state,result};
        if(!s||command.type!=='snapshot'||state.version!==version||state.next!==next)store.put(state,'state');
      }catch(e){error=e;try{tx.abort();}catch{end(reject,e);}}
    };
  });
}
export async function call(command={type:'snapshot'}){
  const db=await open();
  if(command.type==='snapshot'){
    const answer=await transact(db,command,false);
    if(!answer.needsWrite)return answer;
  }
  // Re-read the latest state in a serialized write transaction: no stale snapshot overwrite.
  return transact(db,command,true);
}
