const unwrapSteps=require('./unwrap-steps.cjs')
// Run the actual recipient bundle with synthetic wishes and an isolated clock.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs')
const html=fs.readFileSync('public/index.html')
const executablePath=process.env.CHROME_BIN
;(async()=>{
 const {wishGlow}=await import('../web/wish-glow.mjs')
 const halo={material:{},scale:{set(w){this.width=w}}}
 const light=(time,dim=false,reduced=false,slot=0)=>{
  wishGlow(halo,1,dim,time,slot,false,reduced)
  return halo.visible?[halo.scale.width,halo.material.opacity]:null
 }
 const high=light(.9),low=light(2.7)
 assert(high[0]>low[0]&&high[1]>low[1]&&low[1]>.6)
 assert.deepEqual(light(4.5),high)
 assert.notDeepEqual(light(.9,false,false,1),high)
 assert.equal(light(.9,true),null)
 assert.deepEqual(light(.9),high)
 assert.deepEqual(light(.9,false,true),light(2.7,false,true))
 const browser=await chromium.launch({executablePath,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 const errors=[]
 try{
  for(const [count,reduced=false] of [[1],[2],[3],[4],[5],[6],[6,true],[16]]){
   const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:reduced?'reduce':'no-preference'})
   p.setDefaultTimeout(8000)
   p.on('pageerror',e=>errors.push(e.message))
   const notes=Array.from({length:count},(_,i)=>({ornament:['star','cocoa','mitten','heart','snow','tree'][i%6],from:'Friend '+i,type:'Memory',text:'Wish '+i}))
   await p.route('**/*',r=>new URL(r.request().url()).pathname==='/api/view'?
    r.fulfill({json:{role:'recipient',name:'June',group:'Our Little Circle',zone:'UTC',when:Date.UTC(2026,11,25),uid:'a'.repeat(48),notes}}):
    r.fulfill({contentType:'text/html;charset=utf-8',body:html}))
   await p.clock.install()
   await p.goto('https://globe.example/#'+'b'.repeat(48))
   await unwrapSteps(p)
   await p.waitForSelector('#stage .hit:visible')
   await p.waitForSelector('#wrap',{state:'hidden'})
   const hint=()=>p.innerText('#hint')
   assert.equal(await p.innerText('#hint .tapCue'),count===1?'Tap the glowing ornament':'Tap a glowing ornament')
   const poses=()=>p.locator('.hit').evaluateAll(h=>h.map(b=>b.hidden?null:b.style.transform))
   const before=await poses()
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/tree-'+count+(reduced?'-still':'')+'.png'})
   // Real phones may continuously supply orientation events even at rest.
   await p.evaluate(()=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:20,gamma:0})))
   await p.clock.fastForward(4500)
   await p.clock.runFor(750)
   const after=await poses()
   if(count<=4||reduced){
    assert(!before.includes(null)||reduced)
    assert.deepEqual(after,before,'Visible trees and reduced motion must stay still')
   }else{
    assert(before.includes(null))
    assert.notDeepEqual(after,before,'A hidden wish should prompt rotation')
    if(count===5||count===6){
     const back=before.indexOf(null)
     for(let step=0;step<100&&(await poses())[back]===null;step++)await p.clock.fastForward(190)
     assert.notEqual((await poses())[back],null,'The first hidden wish should come into view')
    }
    await p.tap('#album')
    const paused=await poses()
    await p.clock.fastForward(5500);await p.clock.runFor(150)
    assert.deepEqual(await poses(),paused)
    await p.tap('#return')
   }
   if(count===4){
    for(const [width,height] of [[320,568],[844,390],[390,844]]){
     await p.setViewportSize({width,height});await p.clock.runFor(90)
     const cue=await p.locator('#hint').boundingBox(),album=await p.locator('#album').boundingBox()
     const left=await p.locator('#prev').boundingBox(),right=await p.locator('#next').boundingBox()
     assert(left.x+left.width<=cue.x&&cue.x+cue.width<=right.x)
     assert(cue.x>=0&&cue.x+cue.width<=width+1&&cue.y+cue.height<=album.y&&album.y+album.height<=height+1)
     if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/cue-'+width+'.png'})
    }
    for(const direction of ['next','prev']){
     const start=await poses()
     await p.tap('#'+direction);await p.clock.runFor(650)
     assert.notDeepEqual(await poses(),start)
    }
    assert.match(await hint(),/glowing ornament/)
   }
   if(count===1||count===2){
    await p.locator('.hit:visible').first().tap()
    await p.waitForSelector('.letter');await p.tap('#sheet .close')
    if(count===1){
     await p.waitForSelector('#another')
     await p.tap('#album');await p.tap('[data-index="0"]')
     await p.tap('.unreadAction')
     assert.match(await hint(),/glowing ornament/)
     assert.match(await p.getAttribute('.hit','aria-label'),/^Open /)
    }
    else assert.match(await hint(),/glowing ornament/)
   }
   await p.close()
   console.log('PASS tap cue and idle behaviour',count,reduced?'reduced':'normal')
  }
  const p=await browser.newPage({viewport:{width:686,height:660},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(8000)
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await p.goto('https://globe.example/#demo')
  await unwrapSteps(p)
  await p.tap('#album')
  assert.equal(await p.locator('.unreadAction').count(),0)
  for(let i=0;i<6;i++){
   await p.tap('[data-index="'+i+'"]')
   await p.tap('#backList')
  }
  await p.tap('[data-index="3"]')
  await p.tap('text=Mark as unread')
  await p.reload();await unwrapSteps(p);await p.tap('#album')
  assert.equal(await p.innerText('[data-index="3"] span'),'Unopened')
  assert.equal(await p.locator('.row span:text-is("Opened")').count(),5)
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/unread.png'})
  await p.tap('text=Mark all as unread')
  assert.equal(await p.locator('.hit[aria-label^="Open "]').count(),6)
  await p.reload();await unwrapSteps(p);await p.tap('#album')
  assert.equal(await p.locator('.row span:text-is("Unopened")').count(),6)
  assert.equal(await p.locator('.unreadAction').count(),0)
  console.log('PASS demo single and all unread across reloads')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
