import {initialState,transition} from './protocol.js?v=2';
// Every command is serialized by one IndexedDB readwrite transaction. Tabs share this mock;
// different browsers/devices do not. No backend or network requests are involved.
export const mode='LOCAL MOCK';
let dbPromise;
function open(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
    const req=indexedDB.open('form-factory-001',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('coordinator');
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(new Error('Storage upgrade blocked by another tab'));
  });
  return dbPromise;
}
export function newWorkerId(){return 'W-'+crypto.randomUUID().slice(0,8)}
export async function call(command={type:'snapshot'}){
  const db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('coordinator','readwrite'),store=tx.objectStore('coordinator');
    let answer,error;
    tx.oncomplete=()=>error?reject(error):resolve(answer);
    tx.onabort=()=>reject(error||tx.error||new Error('Storage transaction aborted'));
    const get=store.get('state');
    get.onsuccess=()=>{
      const s=get.result||initialState('S-'+crypto.randomUUID().slice(0,8));
      try{const result=transition(s,command);answer={state:s,result};store.put(s,'state');}
      catch(e){error=e;tx.abort();}
    };
  });
}
