'use strict'
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const executablePath=process.env.CHROME_BIN
;(async()=>{
 const browser=await chromium.launch({executablePath})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
  p.setDefaultTimeout(6000)
  await p.goto('http://127.0.0.1:7897/#create')
  await p.waitForSelector('#sender')
  const stars=p.locator('#cardStars')
  const animations=()=>stars.evaluate(el=>el.getAnimations({subtree:true}).length)
  assert(await stars.isVisible(),'Card sky missing')
  await p.fill('#sender','Sample')
  for(const width of [390,1440]){
   await p.setViewportSize({width,height:844})
   await p.evaluate(()=>document.fonts.ready)
   const card=await p.locator('#portal .inside').boundingBox()
   const changes=await stars.evaluate(el=>{
    const layers=[...el.children], motion=el.getAnimations({subtree:true})
    const sample=t=>{
     for(const a of motion){a.pause();a.currentTime=t}
     return layers.map(layer=>layer.getBoundingClientRect().top)
    }
    const first=sample(0),next=sample(2000)
    return next.map((y,i)=>y-first[i])
   })
   assert(changes.some(d=>d>0.5)&&changes.some(d=>d<-.5),'Stars should rise and fall independently')
   assert(changes.every(d=>Math.abs(d)<5),'Motion should be gentle')
   assert.deepEqual(await p.locator('#portal .inside').boundingBox(),card)
  }
  await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await animations(),0)
  await p.emulateMedia({reducedMotion:'no-preference'});assert(await animations()>1)
  await p.click('#help');await p.check('#less');await p.click('#sheet .close')
  assert.equal(await animations(),0)
  assert.equal(await p.inputValue('#sender'),'Sample')
  await p.reload();await p.waitForSelector('#sender');assert.equal(await animations(),0)
  console.log('PASS gentle independent star movement, stable cards, OS and saved reduced motion')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,220));process.exitCode=1})
