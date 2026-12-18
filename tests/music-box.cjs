const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const executablePath=process.env.CHROME_BIN
const base='http://127.0.0.1:7897/#'
async function listen(browser){
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(8500)
 await p.addInitScript(()=>{
  window.loads=Number(sessionStorage.getItem('loads')||0)+1
  sessionStorage.setItem('loads',String(window.loads))
  const connect=AudioNode.prototype.connect
  // Monitor the real final gain without modifying the destination or autoplay policy.
  AudioNode.prototype.connect=function(target,...args){
   if(target===this.context.destination){
    window.meter=this.context.createAnalyser()
    connect.call(this,window.meter)
   }
   return connect.call(this,target,...args)
  }
 })
 return p
}
async function audible(p){
 await p.waitForFunction(()=>{
  if(window.meter?.context.state!=='running')return false
  const data=new Float32Array(meter.fftSize)
  meter.getFloatTimeDomainData(data)
  return data.some(n=>Math.abs(n)>.0001)
 })
 assert.equal(await p.getAttribute('#sound','aria-pressed'),'true')
}
async function checkTransitions(browser,blocked){
 const sample=await listen(browser)
 await sample.goto(base)
 await sample.waitForSelector('#sample')
 if(!blocked)await audible(sample)
 await sample.tap('#sample')
 await sample.waitForSelector('#unseal')
 assert.equal(await sample.evaluate(()=>window.loads),1,'Trying the sample must preserve the original music session')
 await audible(sample)
 await sample.tap('#unseal');await sample.waitForSelector('#wrap',{state:'hidden'})
 await audible(sample)
 await sample.goBack();await sample.waitForSelector('#sample')
 await sample.close()

 const p=await listen(browser),link='b'.repeat(48)
 let secret
 const gift={role:'gift',name:'June',zone:'UTC',when:Date.UTC(2026,11,25),now:Date.UTC(2026,11,26)}
 await p.route('**/api/claim',r=>{
  secret=r.request().postDataJSON().secret
  return r.fulfill({json:{ok:true}})
 })
 await p.route('**/api/view',r=>r.fulfill({json:r.request().postDataJSON().key===link?
  {...gift,claimed:!!secret}:{...gift,role:'recipient',uid:'c'.repeat(48),notes:[{from:'Friend',type:'Memory',text:'Warm wishes',ornament:'star'}]}}))
 await p.goto(base+link)
 await p.waitForSelector('#claimGift')
 assert(await p.isVisible('#sound'),'Recipient can pause the music on the claim screen')
 if(!blocked)await audible(p)
 await p.tap('#claimGift');await p.waitForSelector('#unwrapGift')
 await audible(p)
 await p.tap('#unwrapGift');await p.waitForSelector('#unseal')
 assert.equal(await p.evaluate(()=>window.loads),1,'Opening a claimed tree must preserve the original music session')
 await audible(p)
 await p.tap('#unseal');await p.waitForSelector('#wrap',{state:'hidden'})
 await audible(p)
 await p.close()
 console.log('PASS audible sample and recipient from entry through reveal, autoplay '+(blocked?'first gesture':'allowed'))
}
;(async()=>{
 for(const blocked of [false,true]){
  const browser=await chromium.launch({executablePath,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[]),'--autoplay-policy='+(blocked?'document-user-activation-required':'no-user-gesture-required')]})
  try{
   await checkTransitions(browser,blocked)
   for(const path of ['','demo','a'.repeat(48)]){
    const p=await listen(browser)
    p.setDefaultTimeout(30000)
    await p.route('**/api/view',r=>r.fulfill({json:{role:'gift',name:'June',zone:'UTC',when:Date.now()+86400000,now:Date.now()}}))
    await p.goto('http://127.0.0.1:7897/#'+path)
    await p.waitForSelector('#sound:visible')
    if(blocked){
     await p.waitForTimeout(400)
     assert.equal(await p.getAttribute('#sound','aria-pressed'),'false')
     await p.touchscreen.tap(20,100)
    }
    await audible(p)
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
