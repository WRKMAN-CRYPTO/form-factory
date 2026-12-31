export function openPersistence(factory=indexedDB){
 return new Promise((resolve,reject)=>{const q=factory.open('form-active-state',1);q.onupgradeneeded=()=>q.result.createObjectStore('states');q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('State database blocked'));q.onsuccess=()=>{const db=q.result;db.onversionchange=()=>db.close();
 const transact=(mode,action)=>new Promise((resolve,reject)=>{const tx=db.transaction('states',mode),req=action(tx.objectStore('states'));tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error||Error('State transaction aborted'))});
 resolve({read:key=>transact('readonly',s=>s.get(key)),async write(key,value){const raw=JSON.stringify(value);await transact('readwrite',s=>s.put(raw,key));const check=await transact('readonly',s=>s.get(key));if(check!==raw)throw Error('State readback mismatch');return true},close:()=>db.close()})}});
}
