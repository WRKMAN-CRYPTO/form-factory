const { chromium }=require('playwright'),assert=require('node:assert/strict'),{spawn}=require('child_process');
(async()=>{
 const {treeArtifact,manufactureTree}=await import('../machines/trees.js');
 const order={family:'conifer',quantity:20,seed:137},specimens=Array.from({length:20},(_,i)=>manufactureTree(order,i)),artifact=treeArtifact({specimens},order);
 const product={id:'fixture-20',orderId:'conifer-fixture',workerId:'fixture-worker',count:20,artifact};
 const server=spawn('python3',['-m','http.server','8767'],{cwd:require('path').resolve(__dirname,'..'),stdio:'ignore'});
 let browser;try{
  await new Promise(r=>setTimeout(r,350));browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const errs=[];page.on('pageerror',e=>errs.push(e.message));let connected=false;
  await page.addInitScript(()=>localStorage.setItem('form-003-station','a'.repeat(64)));
  await page.route('**/api/factory',async route=>{const {command}=route.request().postDataJSON();assert.equal(route.request().headers()['x-factory-role'],'operator');assert.ok(['snapshot','product'].includes(command.type));if(!connected)return route.fulfill({status:401,json:{error:'Session expired'}});return route.fulfill({json:command.type==='snapshot'?{state:{products:[{...product,artifact:{format:artifact.format,family:artifact.family}}]}}:{product}})});
  await page.goto('http://127.0.0.1:8767/work-room/w-gray-001/');await page.waitForFunction(()=>document.querySelector('#metrics').textContent.includes('tris'));
  await page.locator('#toFactory').click();await page.waitForFunction(()=>document.querySelector('#ledgerStatus').textContent.includes('Sign in'));
  connected=true;await page.locator('#ledgerRefresh').click();await page.waitForFunction(()=>document.querySelector('#ledgerStatus').textContent.includes('20 trees'));
  await page.locator('#inspectBatch').click();await page.waitForFunction(()=>document.querySelector('#ledgerStatus').textContent.includes('all exact recipes matched'),null,{timeout:60000});
  await page.locator('#focusTree').click();await page.locator('#nextTree').click();assert.ok((await page.locator('#specimenInfo').textContent()).includes(specimens[1].digest));
  await page.locator('#orbitTree').click();await page.waitForTimeout(200);const canvas=page.locator('canvas');await canvas.screenshot({path:'/tmp/rift-focused.png'});await page.locator('#focusTree').click();await page.waitForTimeout(200);await canvas.screenshot({path:'/tmp/rift-grid.png'});
  await page.locator('#closeBatch').click();await page.locator('#worlds button').first().click();const before=await page.locator('#coords').textContent(),b=await page.locator('[data-dir=left]').boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.waitForTimeout(450);await page.mouse.up();const after=await page.locator('#coords').textContent();assert.notEqual(before,after);await page.waitForTimeout(300);assert.equal(after,await page.locator('#coords').textContent());assert.equal(await page.locator('canvas').count(),1);assert.deepEqual(errs,[]);console.log('PASS: mobile canvas, unauthorized/authorized fixture, exact 20-tree shipment, focus/orbit, return to floor, held motion and release');
 }finally{await browser?.close();server.kill()}
})().catch(e=>{console.error(e);process.exit(1)});
