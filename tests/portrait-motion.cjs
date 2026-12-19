const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs')
const unwrap=require('./unwrap-steps.cjs'),html=fs.readFileSync('public/index.html')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 const errors=[]
 async function open(phone,landscape){
  const p=await b.newPage({isMobile:phone,hasTouch:phone,userAgent:phone?'Mozilla/5.0 (Linux; Android 16) Chrome/140 Mobile Safari/537.36':'Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/140 Safari/537.36',viewport:landscape?{width:844,height:390}:{width:390,height:844}})
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.fulfill({json:{}}))
  await p.addInitScript(landscape=>{
   window.locks=[]
   const orientation=Object.assign(new EventTarget(),{type:landscape?'landscape-primary':'portrait-primary',lock:async v=>{window.locks.push(v);throw new Error('No fullscreen')}})
   Object.defineProperty(screen,'orientation',{value:orientation})
   window.turn=type=>{orientation.type=type;orientation.dispatchEvent(new Event('change'))}
  },landscape)
  await p.goto('https://globe.example/')
  return p
 }
 try{
  const laptop=await open(false,true)
  await laptop.waitForSelector('#sample')
  assert(await laptop.evaluate(async()=>{
   const img=new Image()
   img.src=document.querySelector('link[rel=icon]').href
   await img.decode()
   return img.naturalWidth>0
  }))
  assert.deepEqual(await laptop.evaluate(()=>locks),[])
  assert(!await laptop.isVisible('#portraitNotice'))
  await laptop.close()
  const p=await open(true,true)
  await p.waitForSelector('#portraitNotice')
  assert.deepEqual(await p.evaluate(()=>locks),['portrait'])
  await p.keyboard.press('Escape')
  assert(await p.isVisible('#portraitNotice'))
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/rotate.png'})
  await p.evaluate(()=>turn('portrait-primary'))
  await p.setViewportSize({width:390,height:844})
  await p.tap('#sample');await unwrap(p)
  const tilt=()=>p.evaluate(()=>{
   for(const gamma of [0,19])dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:30,gamma}))
   dispatchEvent(new DeviceMotionEvent('devicemotion',{acceleration:{x:13,y:0,z:0}}))
  })
  await p.waitForSelector('#stage .hit:visible')
  const position=()=>p.locator('#stage .hit:visible').first().evaluate(el=>el.style.transform)
  const start=await position()
  await tilt()
  await p.waitForTimeout(370)
  assert.notEqual(await position(),start)
  await p.tap('#help')
  assert.match(await p.innerText('#content'),/Motion detected/)
  await p.evaluate(()=>turn('landscape-secondary'))
  await p.setViewportSize({width:844,height:390})
  assert(await p.isVisible('#portraitNotice'))
  await p.evaluate(()=>turn('portrait-primary'))
  assert(await p.isVisible('#sheet'))
  assert(!await p.isVisible('#portraitNotice'),'wide viewport alone must not block an upright phone')
  await p.setViewportSize({width:390,height:844})
  await p.tap('#sensors')
  await p.reload();await p.evaluate(()=>turn('portrait-primary'));await unwrap(p);await tilt()
  await p.tap('#help')
  assert.equal(await p.innerText('#sensors'),'Enable tilt and shake')
  assert.match(await p.innerText('#content'),/Motion is off/)
  assert.deepEqual(errors,[])
  console.log('PASS laptop landscape, phone lock request and fallback, upright return, Help recovery, tilt movement, sensor signal and saved off')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
