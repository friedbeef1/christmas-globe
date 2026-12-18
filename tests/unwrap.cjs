// Touch the real wrapping without sending a request to a live tree.
const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(process.env.PREVIEW_HTML||'public/index.html')
const hints=['Pull the bow →','← Slide the ribbon','Lift the lid ↑']
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 const errors=[]
 try{
 for(const [width,height] of [[686,690],[390,844],[320,568],[844,390],[360,360],[1280,800]]){
  const desktop=width===1280
  const p=await b.newPage({viewport:{width,height},screen:{width,height},hasTouch:!desktop,isMobile:!desktop,reducedMotion:width===390?'reduce':'no-preference'})
  p.setDefaultTimeout(5000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await p.goto('https://globe.example/#demo')
  const button=p.locator('#unseal')
  await button.waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const touch=await p.context().newCDPSession(p)
  async function check(i){
   const label=i===0&&width===360?'Unfold to unwrap':hints[i]
   assert.equal(await button.innerText(),label)
   assert(await button.evaluate(el=>{
    const r=el.getBoundingClientRect(),s=getComputedStyle(el),paper=el.closest('.labelPaper')
    const range=document.createRange();range.selectNodeContents(el)
    return range.getBoundingClientRect().width>50&&s.color!==s.backgroundColor&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth+1&&paper.scrollHeight<=paper.clientHeight+1
   }),'visible hint fits '+width+' step '+i)
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/unwrap-'+width+'-'+i+'.png'})
  }
  async function pull(dx,dy,cancel=false,tag=false){
   const before=await button.innerText(),r=await button.boundingBox()
   const x=tag?r.x+r.width/2:width*.46,y=tag?r.y+r.height/2:height*.35
   const send=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points})
   if(desktop){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:5})}
   else{
    await send('touchStart',[{x,y}])
    for(let i=1;i<=4;i++)await send('touchMove',[{x:x+i*dx/4,y:y+i*dy/4}])
   }
   if(width===686){
    assert.equal(await button.innerText(),before,'hint is steady during the pull')
    if(cancel==='reverse')await send('touchMove',[{x,y}])
   }
   if(desktop)await p.mouse.up()
   else await send(cancel===true?'touchCancel':'touchEnd',[])
   await p.waitForTimeout(100)
  }
  await check(0)
  if(width===686){
   await pull(18,0);assert.equal(await button.innerText(),hints[0])
   await pull(114,0,'reverse',true);assert.equal(await button.innerText(),hints[0])
   await pull(114,0,true);assert.equal(await button.innerText(),hints[0])
  }
  await pull(110,0,false,width===686||desktop)
  await check(1)
  await pull(-110,0,false,width===390)
  await check(2)
  await pull(0,-110,false,width===320)
  await p.waitForSelector('#wrap',{state:'hidden'});await p.waitForSelector('#album')
  if(desktop){
   await p.reload();await button.press('Enter');await p.waitForSelector('#wrap',{state:'hidden'})
  }
  await p.close()
  console.log('PASS unwrapping',width,height)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
