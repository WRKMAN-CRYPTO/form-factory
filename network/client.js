const role=location.pathname.includes('/worker/')?'worker':'operator';
const storageKey='form-003-'+role;
const hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
let station=localStorage.getItem('form-003-station');if(!/^[a-f0-9]{64}$/.test(station||'')){station=hex();localStorage.setItem('form-003-station',station)}
export const newWorkerId=()=> 'W-'+crypto.randomUUID();
let workerId=null,errors=0,active=false,stopped=false;
export const setWorkerId=id=>workerId=id;
export const connected=()=>active&&!stopped;
const $=id=>document.getElementById(id);
async function request(command,key){
 const headers={'Content-Type':'application/json','X-Factory-Role':role,'X-Station-Key':station};
 if(key)headers.Authorization='Bearer '+key;
 const r=await fetch('/api/factory',{method:'POST',headers,body:JSON.stringify({command,workerId}),signal:AbortSignal.timeout(12000),credentials:'same-origin',cache:'no-store'});
 let data;try{data=await r.json()}catch{throw new Error('Coordinator returned an invalid response (HTTP '+r.status+').')}
 if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Coordinator returned an invalid response.');
 if(!r.ok)throw Object.assign(new Error(data.error||'Command rejected'),{status:r.status,business:r.status<500});
 return data;
}
function display(session){
 $('deviceStatus').textContent=session?(session.remember?'Remembered on this browser until '+new Date(session.expiresAt).toLocaleDateString():'Connected for this session'):'Not connected';
 $('disconnect').disabled=!session;
}
export function configure(onConnect){
 const form=$('accessForm'),input=$('accessKey'),remember=$('rememberDevice'),button=$('connectDevice'),retry=$('retryDevice');
 let busy=false;
 function lock(value){busy=value;button.disabled=value;input.disabled=value;remember.disabled=value;retry.disabled=value;$('disconnect').disabled=value||!active}
 function resume(session){active=true;stopped=false;errors=0;retry.hidden=true;display(session);$('connection').textContent='Connecting to ledger…';onConnect()}
 function offline(message){active=false;stopped=false;display(null);$('connection').textContent=message}
 async function probe(allowLegacy=false){
  if(busy)return;lock(true);
  try{
   let session;
   try{session=await request({type:'sessionStatus'})}catch(e){
    if(e.status!==401)throw e;
    // Migrate an existing tab's old code into a temporary session, not permanent storage.
    const old=allowLegacy?sessionStorage.getItem(storageKey):null;
    if(!old){offline('Enter '+(role==='operator'?'Headquarters':'worker')+' access code.');retry.hidden=true;return}
    try{session=await request({type:'connectDevice',remember:false},old)}finally{sessionStorage.removeItem(storageKey)}
   }
   sessionStorage.removeItem(storageKey);resume(session);
  }catch(e){offline('Device sign-in: '+e.message);retry.hidden=e.status===401}finally{lock(false)}
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  const key=input.value.trim();if(!key)return;
  lock(true);
  try{const session=await request({type:'connectDevice',remember:remember.checked},key);input.value='';sessionStorage.removeItem(storageKey);resume(session)}
  catch(e){$('connection').textContent='Device sign-in: '+e.message;retry.hidden=!active}
  finally{lock(false)}
 });
 retry.onclick=()=>probe();
 $('disconnect').onclick=async()=>{
  if(busy)return;lock(true);stopped=true;
  try{await request({type:'disconnectDevice'});sessionStorage.removeItem(storageKey);location.reload()}
  catch(e){$('connection').textContent='Could not forget device: '+e.message;stopped=false;lock(false)}
 };
 display(null);$('connection').textContent='Checking this browser…';probe(true);
}
export async function call(command={type:'snapshot'}){
 if(!connected())throw new Error('Connect this device first');
 try{
  const data=await request(command);errors=0;return data;
 }catch(e){
  if(e.status===401){active=false;stopped=true;display(null);$('retryDevice').hidden=true;throw new Error('Device session expired. Enter access code again.')}
  if(!e.business&&++errors>=3){stopped=true;$('retryDevice').hidden=false;throw new Error('Connection paused after repeated failures. Reconnect saved device.')}
  if(e.business)errors=0;
  throw e;
 }
}
