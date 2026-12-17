// Real wrapping and globe, simulated foldable displays. Never load a private gift.
const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync('public/index.html'),errors=[]
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 async function open(width,height,reduce=false){
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'})
  p.setDefaultTimeout(7500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.fulfill({contentType:'text/html;charset=utf-8',body:html}))
  await p.addInitScript(()=>{
   Object.defineProperties(screen,{width:{get:()=>innerWidth},height:{get:()=>innerHeight}})
   Object.defineProperty(navigator,'devicePosture',{value:Object.assign(new EventTarget(),{type:'continuous'})})
   window.changePosture=type=>{navigator.devicePosture.type=type;navigator.devicePosture.dispatchEvent(new Event('change'))}
  })
  await p.goto('https://globe.example/#demo')
  await p.waitForSelector('#unseal')
  await p.evaluate(()=>{window.recordLid=()=>{
   window.framesSeen=[]
   const lid=document.querySelector('.lidFace')
   function sample(){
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
  assert.equal(book,axis==='book','left edge travels toward right hinge')
  assert.equal(flip,axis==='flip','top edge travels toward bottom hinge')
  assert(await p.isVisible('header #help'))
  assert(!await p.isVisible('#wrap'))
  if(axis==='reduce')assert(!frames.some(([x,y])=>x>.01||y>.01))
  if(axis==='tap')assert(frames.some(([,y,,b])=>y<0&&b<.9&&b>.1),'regular lid lifts up')
  console.log('PASS',axis, 'reveal and controls')
 }
 try{
  const book=await open(344,800)
  await book.setViewportSize({width:800,height:344});await book.waitForTimeout(350)
  assert(await book.isVisible('#unseal'),'rotation keeps gift wrapped')
  await book.setViewportSize({width:690,height:768});await check(book,'book')
  await book.tap('#help');await book.tap('#replay');await book.waitForSelector('#unseal')
  await book.evaluate(()=>recordLid());await book.tap('#unseal');await check(book,'tap')
  await book.close()
  const flip=await open(360,340)
  await flip.setViewportSize({width:390,height:844});await check(flip,'flip');await flip.close()
  const segments=await open(690,768)
  await segments.evaluate(()=>{
   Object.defineProperty(window,'viewport',{value:{segments:[new DOMRect(0,0,690,380),new DOMRect(0,388,690,380)]},configurable:true})
   changePosture('folded')
   window.viewport.segments=null
   changePosture('continuous')
  })
  await check(segments,'flip');await segments.close()
  const tall=await open(360,870)
  await tall.evaluate(()=>{
   Object.defineProperty(window,'viewport',{value:{segments:[new DOMRect(0,0,360,430),new DOMRect(0,440,360,430)]}})
   changePosture('folded')
   window.viewport.segments=null
   changePosture('continuous')
  })
  await check(tall,'flip');await tall.close()
  const reduced=await open(344,800,true)
  await reduced.setViewportSize({width:690,height:768});await check(reduced,'reduce');await reduced.close()
  const sim=await open(320,568)
  await sim.tap('#help');await sim.tap('#simulate')
  const controls=await sim.locator('#foldControl').boundingBox()
  assert(controls.x>=0&&controls.x+controls.width<=320,'simulator fits narrow screens')
  const angle=v=>sim.locator('#angle').evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input'))},v)
  await angle(90)
  assert((await sim.locator('.lidFace').boundingBox()).x>70)
  await sim.selectOption('#direction','flip')
  assert((await sim.locator('.lidFace').boundingBox()).y>140)
  await angle(0);assert.equal((await sim.locator('.lidFace').boundingBox()).y,0)
  await sim.tap('#endSim');assert(await sim.isVisible('#unseal'))
  assert(!await sim.isVisible('#foldControl')&&!await sim.locator('#wrap').getAttribute('data-fold'))
  await sim.tap('#help');await sim.tap('#simulate');await angle(180);await sim.waitForSelector('#album')
  console.log('PASS Book and Flip simulator, rewind, exit and completion at 320px')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
