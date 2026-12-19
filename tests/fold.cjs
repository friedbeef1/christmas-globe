const stripCover=require('./strip-cover.cjs')
const unwrapSteps=require('./unwrap-steps.cjs')
// Real wrapping and globe, simulated foldable displays. Never load a private gift.
const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(process.env.PREVIEW_HTML||'public/index.html'),errors=[]
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 async function open(width,height,reduce=false,model=''){
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'})
  p.setDefaultTimeout(7500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.fulfill({contentType:'text/html;charset=utf-8',body:html}))
  await p.addInitScript(model=>{
   Object.defineProperty(navigator,'userAgentData',{value:{getHighEntropyValues:async()=>({model})}})
   Object.defineProperties(screen,{width:{get:()=>innerWidth},height:{get:()=>innerHeight}})
   Object.defineProperty(navigator,'devicePosture',{value:Object.assign(new EventTarget(),{type:'continuous'})})
   window.changePosture=type=>{navigator.devicePosture.type=type;navigator.devicePosture.dispatchEvent(new Event('change'))}
  },model)
  await p.goto('https://globe.example/#demo')
  await p.waitForSelector('#unseal')
  await p.evaluate(()=>{window.recordLid=()=>{
   window.framesSeen=[];window.partsSeen=[]
   const lid=document.querySelector('.lidFace')
   function sample(){
    const panels=[...document.querySelectorAll('.bookPanel')].map(el=>el.getBoundingClientRect())
    if(panels.length===2&&panels[0].width&&getComputedStyle(document.querySelector('.bookLeft')).opacity==='1')partsSeen.push(panels.map(({left,right})=>[left/innerWidth,right/innerWidth]))
    const r=lid.getBoundingClientRect()
    if(r.width&&r.height)framesSeen.push([r.left/innerWidth,r.top/innerHeight,r.right/innerWidth,r.bottom/innerHeight])
    if(!document.querySelector('#wrap').hidden)requestAnimationFrame(sample)
   }
   sample()
  };recordLid()
  })
  return p
 }
 async function check(p,axis){
  await p.waitForSelector('#album')
  const frames=await p.evaluate(()=>framesSeen)
  const book=frames.some(([x,y,r,b])=>x>.24&&x<.82&&Math.abs(r-1)<.01&&Math.abs(y)<.01&&Math.abs(b-1)<.01)
  const flip=frames.some(([x,y,r,b])=>y>.24&&y<.82&&Math.abs(b-1)<.01&&Math.abs(x)<.01&&Math.abs(r-1)<.01)
  assert(!book,'a single lid should never swing to the right')
  const opening=await p.evaluate(()=>partsSeen.filter(([[l,a],[b,r]])=>a>.05&&a<.45&&b>.55&&b<.95))
  if(axis==='book'){
   assert(opening.length>=2,'both halves should move on a book unfold')
   assert(opening.every(([[l,a],[b,r]])=>Math.abs(l)<.01&&Math.abs(1-r)<.01&&Math.abs(a+b-1)<.01))
   assert(opening.at(-1)[0][1]<opening[0][0][1]&&opening.at(-1)[1][0]>opening[0][1][0])
  }else assert.equal(opening.length,0)
  assert.equal(flip,axis==='flip','top edge travels toward bottom hinge')
  assert(await p.isVisible('header #help'))
  assert(!await p.isVisible('#wrap'))
  if(axis==='reduce')assert(!frames.some(([x,y])=>x>.01||y>.01))
  if(axis==='tap')assert(frames.some(([,y,,b])=>y<0&&b<.9&&b>.1),'regular lid lifts up')
  console.log('PASS',axis, 'reveal and controls')
 }
 try{
  for(const [width,height,model] of [[360,880,'SM-F741B'],[690,768,'SM-F956B'],[360,880,''],[390,844,'']]){
   const phone=await open(width,height,false,model)
   if(model){
    await check(phone,model==='SM-F741B'?'flip':'book')
    await phone.close();continue
   }
   assert.equal(await phone.innerText('#unseal'),'← Undo the bow','already open or ambiguous '+width+'×'+height)
   await unwrapSteps(phone);await phone.waitForSelector('#album')
   await phone.tap('#help');await phone.tap('#replay');await phone.waitForSelector('#unseal')
   assert.equal(await phone.innerText('#unseal'),'← Undo the bow','replay')
   await phone.close()
  }
  console.log('PASS already open Flip, Fold, ambiguous tall screen and regular phone with replay')
  const wideCover=await open(390,844,false,'SM-F956B')
  await wideCover.tap('#unseal')
  await wideCover.waitForSelector('#unseal[data-step="1"]')
  await wideCover.setViewportSize({width:690,height:768})
  await check(wideCover,'book')
  await wideCover.close()
  const readyCover=await open(390,844,false,'SM-F956B')
  await stripCover(readyCover)
  await readyCover.touchscreen.tap(210,245)
  await readyCover.mouse.move(110,460);await readyCover.mouse.down();await readyCover.mouse.move(110,80,{steps:8});await readyCover.mouse.up()
  await readyCover.keyboard.press('Enter')
  await readyCover.waitForTimeout(600)
  assert.equal(await readyCover.locator('#wrap').evaluate(el=>el.style.getPropertyValue('--lift')),'0')
  await readyCover.tap('#help');assert.equal(await readyCover.locator('#simulate').count(),0);await readyCover.tap('#sheet .close')
  console.log('PASS early unfold completes automatically, bare lid ignores tap, swipe and keyboard')
  await readyCover.setViewportSize({width:690,height:768});await check(readyCover,'book')
  await readyCover.close()
  const book=await open(344,800,false,'SM-F956B')
  await stripCover(book)
  await book.setViewportSize({width:800,height:344});await book.waitForTimeout(350)
  assert(await book.isVisible('#unseal'),'rotation keeps gift wrapped')
  await book.setViewportSize({width:690,height:768});await check(book,'book')
  await book.tap('#help');await book.tap('#replay');await book.waitForSelector('#unseal')
  await book.waitForSelector('#album')
  await book.close()
  const flip=await open(360,340,false,'SM-F741B')
  await stripCover(flip)
  await flip.setViewportSize({width:390,height:844});await check(flip,'flip');await flip.close()
  // The browser may switch displays before the hinge is flat. Time alone
  // must not finish the reveal when it reports a bent inner screen.
  for(const [kind,w,h,W,H] of [['book',344,800,690,768],['flip',360,340,390,844]]){
   const p=await open(w,h,false,kind==='book'?'SM-F956B':'SM-F741B')
   await stripCover(p)
   const bend=()=>p.evaluate(()=>changePosture('folded'))
   const flat=()=>p.evaluate(()=>changePosture('continuous'))
   const lift=()=>p.locator('#wrap').evaluate(el=>Number(el.style.getPropertyValue('--lift')))
   await bend();await p.waitForTimeout(220)
   assert.equal(await lift(),0,'still on the cover')
   await p.setViewportSize({width:W,height:H})
   await p.waitForSelector('#finishFold:visible')
   assert(await p.isVisible('#wrap'),'hold while partly open on '+kind)
   assert((await lift())>.4&&(await lift())<.75)
   assert.equal(await p.getAttribute('#wrap','data-fold'),kind)
   assert.equal(await p.innerText('#finishFold'),'Unfold fully to open')
   assert.equal(await p.locator(kind==='book'?'#title':'.labelShadow').evaluate(el=>getComputedStyle(el).opacity),'0','no cut-off greeting or second cue')
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/partial-'+kind+'.png'})
   await p.setViewportSize({width:w,height:h});await flat()
   await p.waitForTimeout(900)
   assert.equal(await lift(),0,'returning closes only the lid')
   assert.equal(await p.innerText('#unseal'),'Unfold to open')
   await p.setViewportSize({width:W,height:H})
   await p.waitForTimeout(320);await bend()
   await p.waitForSelector('#finishFold:visible')
   await p.tap('#finishFold');assert(await p.isVisible('#wrap'));await flat()
   await p.waitForSelector('#album')
   assert(!await p.isVisible('#wrap'))
   await p.close()
   console.log('PASS',kind,'partial hold, cover return, late posture and finish')
  }
  const segments=await open(690,768)
  await segments.evaluate(()=>{
   Object.defineProperty(window,'viewport',{value:{segments:[new DOMRect(0,0,690,380),new DOMRect(0,388,690,380)]},configurable:true})
   changePosture('folded')
   window.viewport.segments=null
   changePosture('continuous')
  })
  await unwrapSteps(segments);await check(segments,'tap');await segments.close()
  const tall=await open(360,870)
  await tall.evaluate(()=>{
   Object.defineProperty(window,'viewport',{value:{segments:[new DOMRect(0,0,360,430),new DOMRect(0,440,360,430)]}})
   changePosture('folded')
   window.viewport.segments=null
   changePosture('continuous')
  })
  await unwrapSteps(tall);await check(tall,'tap');await tall.close()
  // Exercise the optional Android host bridge independently of browser posture.
  for(const [width,height,kind] of [[690,768,'book'],[390,844,'flip']]){
   const p=await open(width,height)
   await p.goto('https://globe.invalid/')
   await p.waitForSelector('#unseal')
   for(const v of [0,.18,.45,.73,.54,.22,.89]){
    const result=await p.evaluate(value=>{
     dispatchEvent(new CustomEvent('globehinge',{detail:value}))
     const area=document.querySelector('#wrap')
     return [area.dataset.fold,Number(area.style.getPropertyValue('--lift')),Number(area.style.getPropertyValue('--x')),Number(area.style.getPropertyValue('--r'))]
    },v)
    assert.equal(result[0],kind)
    const {lift,across,bow}=require('../web/progress.cjs').frame(v)
    assert.deepEqual(result.slice(1).map(x=>x.toFixed(4)),[lift,across,bow].map(x=>x.toFixed(4)),'direct sensor progress including reversal')
   }
   await p.evaluate(()=>dispatchEvent(new CustomEvent('globehinge',{detail:1})))
   await p.waitForSelector('#album');await p.close()
   console.log('PASS simulated host hinge progress and reversal',kind)
  }
  const reduced=await open(344,800,true,'SM-F956B')
  await stripCover(reduced)
  await reduced.setViewportSize({width:690,height:768});await check(reduced,'reduce');await reduced.close()
  const sim=await open(320,568)
  await sim.tap('#help');await sim.tap('#simulate');await stripCover(sim,true)
  const controls=await sim.locator('#foldControl').boundingBox()
  assert(controls.x>=0&&controls.x+controls.width<=320,'simulator fits narrow screens')
  const angle=v=>sim.locator('#angle').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input'))},v)
  await angle(94)
  const left=await sim.locator('.bookLeft').boundingBox(),right=await sim.locator('.bookRight').boundingBox()
  assert(left.x<1&&left.width>25&&left.width<140&&right.x>180&&Math.abs(right.x+right.width-320)<1)
  assert(Math.abs(left.width-right.width)<1)
  await angle(145)
  assert(await sim.locator('.bookPanel').evaluateAll(panels=>panels.every(el=>getComputedStyle(el).opacity==='1')))
  await angle(0)
  assert.equal((await sim.locator('.bookLeft').boundingBox()).width,160)
  await angle(94)
  await sim.selectOption('#direction','flip')
  assert((await sim.locator('.lidFace').boundingBox()).y>140)
  await angle(0);assert.equal((await sim.locator('.lidFace').boundingBox()).y,0)
  await sim.tap('#endSim');assert(await sim.isVisible('#unseal'))
  assert(!await sim.isVisible('#foldControl')&&!await sim.locator('#wrap').getAttribute('data-fold'))
  await sim.tap('#help');await sim.tap('#simulate');await stripCover(sim,true);await angle(180);await sim.waitForSelector('#album')
  console.log('PASS Book and Flip simulator, rewind, exit and completion at 320px')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
