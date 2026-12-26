const {chromium}=require('playwright'),{createServer}=require('node:http'),{readFile}=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {seed,dispatch}=await import('../network/core/engine.js');
 const {deviceCommand,authorizeRequest}=await import('../network/core/device-session.js');
 const keys={operator:'test-op',worker:'test-worker'};let state=seed(),revision=0;
 const store={async read(){return {state:structuredClone(state),revision,now:Date.now()}},async write(r,s){if(r!==revision)return false;state=s;revision++;return true}};
 const root=path.resolve(__dirname,'..'),server=createServer(async(req,res)=>{
  try{
   if(req.url==='/api/factory'){
    let raw='';for await(const c of req)raw+=c;
    const b=JSON.parse(raw);res.setHeader('content-type','application/json');
    const session=deviceCommand(req.headers,keys,b.command);
    if(session){if(session.cookie)res.setHeader('Set-Cookie',session.cookie);return res.end(JSON.stringify(session.data))}
    const actor=authorizeRequest(req.headers,keys);return res.end(JSON.stringify(await dispatch(store,actor,b.command,b.workerId)));
   }
   let file=path.join(root,new URL(req.url,'http://localhost').pathname);
   if(file.endsWith('/'))file+='index.html';
   res.setHeader('content-type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');
   res.end(await readFile(file));
  }catch(e){res.statusCode=e.status||500;res.end(JSON.stringify({error:e.message}))}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/network/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[],page=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));return p};
  const open=async(p,href)=>{await p.goto(href);await p.waitForFunction(()=>!document.querySelector('#accessKey').disabled&&document.querySelector('#deviceStatus').textContent!=='Checking this browser…')};
  const connect=async(p,code)=>{await p.locator('#accessKey').fill(code);await p.locator('#connectDevice').click();await p.waitForFunction(()=>document.querySelector('#connection').textContent.startsWith('Ledger connected'))};
  const connected=async p=>p.waitForFunction(()=>document.querySelector('#connection').textContent.startsWith('Ledger connected'));
  const hq=await page();await open(hq,url);await connect(hq,keys.operator);
  const worker=await page();await open(worker,url+'worker/?machine=grass');
  assert.match(await worker.locator('#connection').textContent(),/Enter worker/);
  await connect(worker,keys.worker);
  const firstStation=(await worker.locator('#identity').textContent()).split(' · ')[0];
  await open(worker,url+'worker/?machine=conifer');await connected(worker);
  assert.equal((await worker.locator('#identity').textContent()).split(' · ')[0],firstStation);
  await open(hq,url);await connected(hq);
  assert.match(await hq.locator('#deviceStatus').textContent(),/Remembered/);
  for(const p of [hq,worker]){
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.equal(await p.locator('#retryDevice').isVisible(),false);
   assert.equal(await p.evaluate(()=>Object.keys(sessionStorage).some(k=>k.startsWith('form-003-'))),false);
   assert.equal(await p.evaluate(()=>document.cookie.includes('form_factory')),false);
  }
  const cookies=await ctx.cookies();
  assert.equal(cookies.filter(c=>c.name.startsWith('__Host-form_factory_')&&c.httpOnly&&c.secure&&c.sameSite==='Strict'&&c.expires>Date.now()/1000).length,2);
  // Recreate browser context from storage to represent reopening a remembered browser.
  const saved=await ctx.storageState(),reopened=await browser.newContext({storageState:saved});
  const reopenedPage=await reopened.newPage();await open(reopenedPage,url+'worker/?machine=palm');await connected(reopenedPage);await reopened.close();
  await worker.locator('#disconnect').click();await worker.waitForFunction(()=>document.querySelector('#connection').textContent.startsWith('Enter worker'));
  await open(hq,url);await connected(hq);
  await worker.locator('#rememberDevice').uncheck();await connect(worker,keys.worker);
  assert.match(await worker.locator('#deviceStatus').textContent(),/Connected for this session/);
  assert.equal((await ctx.cookies()).find(c=>c.name.endsWith('_worker')).expires,-1);
  assert.deepEqual(errors,[]);
  assert.equal(state.orders.length,0);
  console.log('PASS: mobile browser, distinct role cookies, worker switching and station continuity, reload/reopen, scoped logout, non-remembered session, no storage codes or ledger changes.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
