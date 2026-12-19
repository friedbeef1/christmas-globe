const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const executablePath=process.env.CHROME_BIN
;(async()=>{
 const browser=await chromium.launch({executablePath})
 try{
  for(const width of [320,390,1280]){
   const page=await browser.newPage({viewport:{width,height:780},hasTouch:true})
   page.setDefaultTimeout(6500)
   const url='http://127.0.0.1:7897/'
   await page.goto(url+'#privacy')
   await page.waitForSelector('#exampleWish')
   assert(!await page.isVisible('#portal .sourceLink'))
   await page.tap('#portal .sourceInfo summary')
   assert(await page.isVisible('#portal .sourceLink'))
   assert.match(await page.innerText('#portal'),/under the MIT licence/)
   const repo=page.locator('#portal .sourceLink')
   assert.equal(await repo.getAttribute('href'),'https://github.com/friedbeef1/christmas-globe')
   assert.equal(await repo.getAttribute('rel'),'noopener noreferrer')
   assert.equal(await repo.getAttribute('target'),'_blank')
   let sent=0
   await page.route('**/*',r=>{sent++;return r.abort()})
   const text='A sample 🌲 <input> '+Date.now()
   await page.fill('#exampleWish',text);await page.tap('#tryLock')
   await page.waitForSelector('#plain')
   assert.equal(await page.textContent('#plain'),text)
   const body=await page.textContent('#cipher')
   assert(body.startsWith('v1.')&&!body.includes(text))
   assert(await page.evaluate(t=>![localStorage,sessionStorage].some(s=>JSON.stringify(s).includes(t))&&document.querySelector('#portal').scrollWidth<=innerWidth+1,text))
   if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/policy-'+width+'.png'})
   const checker=page.locator('a[href="https://github.com/friedbeef1/christmas-globe-privacy"]')
   assert(await checker.isVisible())
   assert.equal(await checker.getAttribute('rel'),'noopener noreferrer')
   await page.fill('#exampleWish','Changed sample')
   assert.equal(await page.textContent('#plain'),'')
   assert.equal(await page.textContent('#cipher'),'')
   assert.equal(sent,0)
   await page.close()
  }
  console.log('PASS local-only example, no requests or web storage, 320/390/1280px')
 }finally{await browser.close()}
})()
