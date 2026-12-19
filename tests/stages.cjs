// Check the order of the visible pieces, independently of the animation's clock.
const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(process.env.PREVIEW_HTML||'public/index.html')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 try{
 for(const [axis,width,height] of [['book',690,768],['flip',390,844]]){
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'no-preference'})
  p.setDefaultTimeout(7000)
  await p.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort())
  await p.goto('https://globe.example/#demo')
  await p.tap('#help');await p.tap('#simulate')

  const sample=async degree=>{
   if(typeof degree==='number')await p.locator('#angle').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},degree)
   const result=await p.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect()
    const visible=s=>{
     const r=box(s)
     return r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight&&Number(getComputedStyle(document.querySelector(s)).opacity)>0
    }
    const gap=box('.bookRight').left-box('.bookLeft').right
    return [visible('.across'),visible('.knot'),visible('.length'),gap>1||box('.lidFace').top>1]
   })
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/stage-'+axis+'-'+degree+'.png'})
   return result
  }
  for(const [i,expected] of [[true,true,true,false],[true,false,true,false],[false,false,true,false],[false,false,false,false]].entries()){
   await p.waitForSelector('#unseal[data-step="'+i+'"]')
   assert.deepEqual(await sample('step-'+i),expected,axis+' at step '+i)
   if(i<3)await p.tap('#unseal')
  }
  await p.selectOption('#direction',axis)
  for(const degree of [0,90,130,90,0]){
   assert.deepEqual(await sample(degree),[false,false,false,degree!==0],axis+' at '+degree+' degrees')
  }
  await p.close();console.log('PASS',axis,'bow, first ribbon, final ribbon, then open, including rewind')
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
