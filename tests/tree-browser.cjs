// Local browser end-to-end test against the actual coordinator, isolated in-memory ledger.
// Requires installed Chromium and Playwright. Never writes the production database.
const {chromium}=require('playwright'),{createServer}=require('node:http'),{readFile}=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {seed,dispatch,authorize}=await import('../network/core/engine.js');let state=seed(),revision=0;const store={async read(){return {state:structuredClone(state),revision,now:Date.now()}},async write(r,s){if(r!==revision)return false;state=s;revision++;return true}};
 const root=path.resolve(__dirname,'..'),server=createServer(async(req,res)=>{
  try{if(req.url==='/api/factory'){let raw='';for await(const c of req)raw+=c;const b=JSON.parse(raw),actor=authorize(req.headers.authorization,{operator:'test-op',worker:'test-worker'},req.headers['x-station-key']);res.setHeader('content-type','application/json');if(b.command.type==='product'){assert.equal(actor.role,'operator');return res.end(JSON.stringify({product:state.products.find(x=>x.id===b.command.id)}))}return res.end(JSON.stringify(await dispatch(store,actor,b.command,b.workerId)))}
   let file=path.join(root,new URL(req.url,'http://localhost').pathname);if(file.endsWith('/'))file+='index.html';const data=await readFile(file);res.setHeader('content-type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.json')?'application/json':'text/html');res.end(data)
  }catch(e){res.statusCode=e.status||500;res.end(JSON.stringify({error:e.message}))}
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/network/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const hq=await ctx.newPage(),errors=[];hq.on('pageerror',e=>errors.push(e.message));await hq.goto(url);await hq.locator('#accessKey').fill('test-op');await hq.locator('#accessForm button').first().click();await hq.locator('#treeQuantity').fill('4');
 const workers=[];for(const family of ['broadleaf','conifer','palm']){await hq.locator('#create-'+family).click();await hq.locator('#orders').getByText(new RegExp(family+'-')).waitFor();const p=await ctx.newPage();workers.push(p);p.on('pageerror',e=>errors.push(e.message));await p.goto(url+'worker/?machine='+family);await p.locator('#accessKey').fill('test-worker');await p.locator('#accessForm button').first().click();await p.locator('#action').click()}
 await hq.waitForFunction(()=>document.querySelector('#productionCount').textContent==='3',{},{timeout:30000});
 for(const family of ['broadleaf','conifer','palm']){
  await hq.locator('#treeProducts .entry').filter({hasText:family}).getByRole('button',{name:'Inspect'}).click();
  const link=hq.locator('#shipmentInspect a').first();await link.waitFor();const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(new URL(await link.getAttribute('href'),url).href);await p.waitForFunction(()=>document.querySelector('#inspectMetrics').textContent.includes('visible pixels'));assert.match(await p.locator('#status').textContent(),/^Verified /);
  const before=await p.locator('#inspectMetrics').textContent();await p.locator('#foliage').click();await p.waitForFunction(x=>document.querySelector('#inspectMetrics').textContent!==x,before);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  const download= p.waitForEvent('download');await p.locator('#export').click();assert.match((await download).suggestedFilename(),new RegExp(family+'-tree-'));await p.screenshot({path:'/tmp/form-'+family+'-inspection.png'});await p.close();
 }
 for(const p of [hq,...workers])assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);assert.equal(state.products.reduce((n,p)=>n+p.count,0),12);await hq.screenshot({path:'/tmp/form-factory-tree-hq.png',fullPage:true});console.log('PASS: mobile Chromium, all three worker types delivered, verified browser geometry, foliage toggle and export, no overflow/page errors.');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
