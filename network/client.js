const role=location.pathname.includes('/worker/')?'worker':'operator';
const storageKey='form-003-'+role;
const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
let station=localStorage.getItem('form-003-station');if(!station){station=hex();localStorage.setItem('form-003-station',station)}
export const newWorkerId=()=> 'W-'+crypto.randomUUID();
let key=sessionStorage.getItem(storageKey)||'',workerId=null,errors=0,stopped=false;
export const setWorkerId=id=>workerId=id;
export const connected=()=>!!key&&!stopped;
export function configure(onConnect){
 const form=document.getElementById('accessForm'),input=document.getElementById('accessKey');
 form.addEventListener('submit',e=>{e.preventDefault();key=input.value.trim();sessionStorage.setItem(storageKey,key);input.value='';errors=0;stopped=false;onConnect()});
 document.getElementById('disconnect').onclick=()=>{sessionStorage.removeItem(storageKey);location.reload()};
 if(key)onConnect();
}
export async function call(command={type:'snapshot'}){
 if(!connected())throw new Error('Enter access code to connect');
 try{
  const r=await fetch('/api/factory',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key,'X-Station-Key':station},body:JSON.stringify({command,workerId}),signal:AbortSignal.timeout(12000),cache:'no-store'});
  // A platform crash can return HTML or plain text rather than our JSON envelope.
  let data;try{data=await r.json()}catch{throw new Error('Coordinator returned an invalid response (HTTP '+r.status+'). Your access code was not rejected.')}
  if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Coordinator returned an invalid response.');
  if(!r.ok){
   if(r.status===401){stopped=true;sessionStorage.removeItem(storageKey);throw new Error('Access code rejected. Enter the code again.')}
   if(r.status>=500)throw new Error(data.error||'Coordinator unavailable');
   errors=0;throw Object.assign(new Error(data.error||'Command rejected'),{business:true});
  }
  errors=0;return data;
 }catch(e){if(!e.business&&++errors>=3)stopped=true;if(stopped&&errors>=3)throw new Error('Connection paused after repeated failures. Re-enter access code to reconnect.');throw e}
}
