const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const executablePath=process.env.CHROME_BIN
;(async()=>{
 for(const blocked of [false,true]){
  const browser=await chromium.launch({executablePath,args:['--enable-gpu','--autoplay-policy='+(blocked?'document-user-activation-required':'no-user-gesture-required')]})
  try{
   for(const path of ['','demo','a'.repeat(48)]){
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
    p.setDefaultTimeout(15000)
    await p.route('**/api/view',r=>r.fulfill({json:{role:'gift',name:'June',zone:'UTC',when:Date.now()+86400000,now:Date.now()}}))
    await p.goto('http://127.0.0.1:7897/#'+path)
    await p.waitForSelector('#sound:visible')
    if(blocked){
     await p.waitForTimeout(400)
     assert.equal(await p.getAttribute('#sound','aria-pressed'),'false')
     await p.touchscreen.tap(20,100)
    }
    await p.waitForSelector('#sound[aria-pressed=true]')
    await p.tap('#sound');await p.waitForSelector('#sound[aria-pressed=false]')
    await p.reload();await p.waitForSelector('#sound');await p.touchscreen.tap(20,100)
    await p.waitForTimeout(500)
    assert.equal(await p.getAttribute('#sound','aria-pressed'),'false')
    await p.close()
   }
   console.log('PASS home, sample and countdown music, saved mute, autoplay '+(blocked?'blocked then tap':'allowed'))
  }finally{await browser.close()}
 }
})()
