// Optional browser integration test; needs Playwright and Chromium.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{
const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const pages=await Promise.all([ctx.newPage(),ctx.newPage(),ctx.newPage()]);const [hq,a,b]=pages;
const errors=[];for(const p of pages)p.on('pageerror',e=>errors.push(e.message));
const root=process.env.FACTORY_URL||'http://127.0.0.1:8742/';
await Promise.all([hq.goto(root),a.goto(root+'worker/'),b.goto(root+'worker/')]);
await hq.locator('#create').click();
await Promise.all([a.locator('#action').click(),b.locator('#action').click()]);
await Promise.all([a.waitForFunction(()=>document.querySelector('#action').textContent==='Claim test order'&&!document.querySelector('#action').disabled),b.waitForFunction(()=>document.querySelector('#action').textContent==='Claim test order'&&!document.querySelector('#action').disabled)]);
await Promise.all([a.locator('#action').click(),b.locator('#action').click()]);
await hq.waitForFunction(()=>document.querySelector('#claims').textContent==='1');
await Promise.all(pages.slice(1).map(p=>p.waitForTimeout(1200)));
const status=await Promise.all([a.locator('#state').textContent(),b.locator('#state').textContent()]);
assert.equal(status.filter(s=>s==='Order claimed').length,1);
const winner=status[0]==='Order claimed'?a:b;
const loser=winner===a?b:a;
await winner.locator('#action').click();await winner.waitForFunction(()=>document.querySelector('#state').textContent==='Checkpoint saved');
await winner.locator('#action').click();await winner.waitForFunction(()=>document.querySelector('#state').textContent==='Inspection passed');
await winner.locator('#action').click();await hq.waitForFunction(()=>document.querySelector('#receipts').textContent==='1');
await hq.reload();await hq.waitForFunction(()=>document.querySelector('#receipts').textContent==='1');
assert.equal(await hq.locator('#claims').textContent(),'0');
await hq.locator('#create').click();
await loser.waitForFunction(()=>document.querySelector('#action').textContent==='Claim test order'&&!document.querySelector('#action').disabled);
await loser.locator('#action').click();await loser.locator('#action').click();await loser.waitForFunction(()=>document.querySelector('#state').textContent==='Checkpoint saved');
await loser.locator('#out').click();await hq.waitForFunction(()=>document.querySelector('#queued').textContent==='1');
await winner.waitForFunction(()=>document.querySelector('#action').textContent==='Claim test order'&&!document.querySelector('#action').disabled);
await winner.locator('#action').click();await winner.waitForFunction(()=>document.querySelector('#orderDetail').textContent.includes('attempt 2')&&document.querySelector('#orderDetail').textContent.includes('checkpoint saved'));
for(const p of pages)assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
assert.deepEqual(errors,[]);
await hq.screenshot({path:'/tmp/factory-hq.png',fullPage:true});
await winner.screenshot({path:'/tmp/factory-worker.png',fullPage:true});
console.log('PASS: mobile render, 2-worker atomic claim, receipt persisted across reload, release/reclaim retains checkpoint, no horizontal overflow or page errors.');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
