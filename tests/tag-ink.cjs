const unwrapSteps=require('./unwrap-steps.cjs')
// Check actual painted text. Non-empty button.innerText can still look blank.
const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(process.env.PREVIEW_HTML||'public/index.html','utf8')
async function ink(page,cdp,tag){
 const {data}=await cdp.send('Page.captureScreenshot',{format:'png'})
 if(process.env.SHOTS)fs.writeFileSync(process.env.SHOTS+'/'+tag+'.png',Buffer.from(data,'base64'))
 const counts=await page.evaluate(async data=>{
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}))
  const canvas=document.createElement('canvas')
  canvas.width=image.width;canvas.height=image.height
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0);image.close()
  const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
  const rotation=new DOMMatrix(getComputedStyle(document.querySelector('.labelShadow')).transform)
  const sx=canvas.width/innerWidth,sy=canvas.height/innerHeight
  // Sample only the middle of the two rotated lines, excluding the button edges.
  return ['#unseal','.labelPaper .groupName'].map((selector,i)=>{
   const el=document.querySelector(selector),r=el.getBoundingClientRect()
   let count=0
   for(let x=-42;x<42;x++)for(let y=-7;y<=7;y++){
    const px=Math.round((r.x+r.width/2+x*rotation.a+y*rotation.c)*sx)
    const py=Math.round((r.y+r.height/2+x*rotation.b+y*rotation.d)*sy)
    const green=pixels[(py*canvas.width+px)*4+1]
    if(i?green<125:green>175)count++
   }
   return count
  })
 },data)
 console.log(tag,'button and group ink',counts)
 assert(counts.every(n=>n>=45),'Blank or faint tag in '+tag)
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 try{
 for(const fault of [false,true]){
  const p=await b.newPage({viewport:{width:344,height:688},screen:{width:344,height:880},deviceScaleFactor:500/344,isMobile:true,hasTouch:true})
  const cdp=await p.context().newCDPSession(p)
  p.setDefaultTimeout(6000)
  // Controlled font-paint fault, not evidence of what a physical phone did.
  const block='@font-face{font-family:Sans;font-weight:680 700;src:url(/pending.woff2);font-display:block}'
  await p.route('**/*',r=>{
   if(r.request().isNavigationRequest())return r.fulfill({contentType:'text/html',body:fault?html.replace('</style>',block+'</style>'):html})
   if(!r.request().url().endsWith('/pending.woff2'))return r.abort()
  })
  await p.goto('https://globe.example/#demo',{waitUntil:'domcontentloaded'})
  await p.waitForSelector('#unseal')
  assert.equal(await p.innerText('#unseal'),'← Undo the bow')
  await ink(p,cdp,fault?'font-fault':'cover')
  if(!fault){
   await p.tap('#help');await p.tap('#sheet .close')
   await p.setViewportSize({width:344,height:640})
   await cdp.send('Page.setWebLifecycleState',{state:'frozen'})
   await cdp.send('Page.setWebLifecycleState',{state:'active'})
   await p.waitForTimeout(250)
   await ink(p,cdp,'resume')
  }
  await unwrapSteps(p);await p.waitForSelector('#album')
  await p.close()
 }
 console.log('PASS painted Fold cover, resize, resume, font fault and tap fallback')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
