// Local browser end-to-end test against the actual coordinator, isolated in-memory ledger.
// Requires installed Chromium and Playwright. Never writes the production database.
const {chromium}=require('playwright'),{createServer}=require('node:http'),{readFile}=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {seed,dispatch}=await import('../network/core/engine.js');const {deviceCommand,authorizeRequest}=await import('../network/core/device-session.js');const keys={operator:'test-op',worker:'test-worker'};let state=seed(),revision=0;const store={async read(){return {state:structuredClone(state),revision,now:Date.now()}},async write(r,s){if(r!==revision)return false;state=s;revision++;return true}};
 const root=path.resolve(__dirname,'..'),server=createServer(async(req,res)=>{
  try{if(req.url==='/api/factory'){let raw='';for await(const c of req)raw+=c;const b=JSON.parse(raw);res.setHeader('content-type','application/json');const session=deviceCommand(req.headers,keys,b.command);if(session){if(session.cookie)res.setHeader('Set-Cookie',session.cookie);return res.end(JSON.stringify(session.data))}const actor=authorizeRequest(req.headers,keys);if(b.command.type==='product'){assert.equal(actor.role,'operator');return res.end(JSON.stringify({product:state.products.find(x=>x.id===b.command.id)}))}return res.end(JSON.stringify(await dispatch(store,actor,b.command,b.workerId)))}
   const pathname=new URL(req.url,'http://localhost').pathname;let file=pathname.startsWith('/work-room/')?path.join(root,'..',pathname):path.join(root,pathname);if(file.endsWith('/'))file+='index.html';const data=await readFile(file);res.setHeader('content-type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.json')?'application/json':'text/html');res.end(data)
  }catch(e){res.statusCode=e.status||500;res.end(JSON.stringify({error:e.message}))}
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/network/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const hq=await ctx.newPage(),errors=[];hq.on('pageerror',e=>errors.push(e.message));await hq.goto(url);await hq.locator('#accessKey').waitFor();await hq.locator('#connectDevice').waitFor();await hq.waitForFunction(()=>!document.querySelector('#accessKey').disabled);await hq.locator('#accessKey').fill('test-op');await hq.locator('#accessForm button').first().click();await hq.locator('#perceptionQuantity').fill('4');
 const workers=[];for(const version of ['001','002']){await hq.locator('#create-perception-'+version).click();await hq.locator('#orders').getByText(new RegExp('perception-'+version+'-')).waitFor();const p=await ctx.newPage();workers.push(p);p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'worker/?machine=perception-'+version);await p.waitForFunction(()=>!document.querySelector('#accessKey').disabled);if(!(await p.locator('#deviceStatus').textContent()).startsWith('Remembered')){await p.locator('#accessKey').fill('test-worker');await p.locator('#connectDevice').click();}await p.locator('#action').click()}
 await hq.waitForFunction(()=>document.querySelector('#productionCount').textContent==='2',{},{timeout:40000});
 for(const version of ['001','002']){
  await hq.locator('#perceptionProducts .entry').filter({hasText:'Perception '+version}).getByRole('button',{name:'Inspect'}).click();
  const links=hq.locator('#perceptionInspect a');await links.first().waitFor();assert.equal(await links.count(),4);
  const lab=await ctx.newPage();lab.on('pageerror',e=>errors.push(e.message));const key='form-perception-'+version,base=new URL(url).origin+'/work-room/renderer-gray-'+version+'/';
  await lab.goto(base);await lab.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('scene tris'),{},{timeout:40000});
  await lab.locator('#breed').click();const save=await lab.evaluate(key=>localStorage.getItem(key),key);
  assert.ok(save);const renders=[];
  for(let i=0;i<2;i++){
   const href=new URL(await links.nth(i).getAttribute('href'));assert.equal(href.origin,'https://forge-testbench.vercel.app');
   const data=JSON.parse(decodeURIComponent(href.hash.slice(9)));
   await lab.goto(base+href.hash); // hash-only navigation does not reload a document, explicitly reload
   await lab.reload();await lab.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('scene tris'),{},{timeout:40000});
   assert.match(await lab.locator('#metrics').textContent(),/488,862 scene tris.*1 looks/);
   assert.match(await lab.locator('#status').textContent(),/Recipe checksum matched/);
   assert.match(await lab.locator('#selected').textContent(),new RegExp(data.digest));
   assert.equal(await lab.locator('#breed').isVisible(),false);assert.equal(await lab.locator('#error').isVisible(),false);
   assert.equal(await lab.evaluate(key=>localStorage.getItem(key),key),save);
   const observed=await lab.evaluate(()=>{const c=document.querySelector('canvas'),g=c.getContext('webgl'),p=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,p);let hash=2166136261,unique=new Set();for(let i=0;i<p.length;i+=32){hash=Math.imul(hash^p[i],16777619);hash=Math.imul(hash^p[i+1],16777619);hash=Math.imul(hash^p[i+2],16777619);unique.add((p[i]<<16)|(p[i+1]<<8)|p[i+2])}return {hash,colors:unique.size}});
   assert.ok(observed.colors>25,JSON.stringify(observed));renders.push(observed.hash);
   assert.equal(await lab.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const download=lab.waitForEvent('download');await lab.locator('#export').click();const exported=JSON.parse(await readFile(await (await download).path(),'utf8'));assert.deepEqual(exported,data);
   await lab.screenshot({path:'/tmp/form-perception-'+version+'-'+i+'.png'});
  }
  assert.notEqual(renders[0],renders[1]);await lab.close();
 }
 for(const p of [hq,...workers])assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);assert.equal(state.products.reduce((n,p)=>n+p.count,0),8);console.log('PASS: mobile Chromium, both worker types delivered; four distinct verified actual WebGL renders; exact profile exports, lab saves unchanged, no overflows or page errors.');

 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
