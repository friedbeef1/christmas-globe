const unwrapSteps=require('./unwrap-steps.cjs')
const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
const notes=require('./sample-cards.json')
const html=fs.readFileSync(process.env.PREVIEW_HTML||'public/index.html')
const base='https://globe.example/',errors=[]
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 try{
 async function page(width,height,serve){
  const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   window.open=u=>{window.intent=u}
   Object.defineProperties(screen,{width:{get:()=>innerWidth},height:{get:()=>innerHeight}})
  })
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin===new URL(base).origin&&u.pathname==='/')return r.fulfill({contentType:'text/html',body:html})
   if(serve&&u.origin===new URL(base).origin)return serve(r,u.pathname)
   errors.push('unexpected network');return r.abort()
  })
  return p
 }
 const shot=async(p,n)=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+n+'.png'})}
 if(!process.env.FOLD_ONLY){
 const p=await page(390,844)
 await p.goto(base);await p.waitForSelector('#sample')
 assert.equal(await p.title(),'Christmas Globe')
 await p.tap('#sample');await p.waitForSelector('#unseal')
 assert.equal(await p.title(),'Random Family in Springfield · Christmas Globe')
 assert.equal(await p.innerText('#who'),'Homer')
 assert.equal(await p.innerText('#wrap .groupName'),'Random Family in Springfield')
 for(const [width,height] of [[320,568],[360,360],[390,844]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(220)
  assert(await p.locator('#wrap .labelPaper').evaluate(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1))
  await shot(p,'sample-tag-'+width)
 }
 await unwrapSteps(p);await p.waitForSelector('#stage canvas');await p.waitForSelector('#wrap',{state:'hidden'})
 assert.match(await p.getAttribute('#stage','aria-label'),/Random Family in Springfield/)
 await p.waitForTimeout(580)
 await shot(p,'sample-tree')
 const picked=new Set()
 for(let i=0;i<=notes.length;i++){
  await p.locator('#stage').tap({position:{x:64,y:100}})
  await p.waitForSelector('#back')
  picked.add(await p.innerText('#heading'))
  assert.equal(picked.size,Math.min(i+1,notes.length))
  await p.tap('#back')
 }
 await p.tap('#album')
 await shot(p,'sample-list')
 assert.match(await p.innerText('#sheet'),/Random Family in Springfield/)
 assert.equal(await p.locator('.row').count(),6)
 for(const [i,[name,type,message,sign,icon]] of notes.entries()){
  await p.tap('[data-index="'+i+'"]');await p.waitForSelector('#backList')
  assert.equal(await p.textContent('#heading'),'From '+name)
  assert.equal((await p.textContent('.letter')).trim(),message)
  assert.equal(await p.textContent('.signature'),sign)
  assert.equal(await p.getAttribute('#sheet .bauble','data-design'),icon)
  await p.locator('#sheet .bauble').evaluate(el=>el.decode())
  await shot(p,'card-'+i)
  await p.tap('#backList')
 }
 await p.tap('#thankAll');await p.fill('#thanksText','See you at breakfast')
 await p.tap('#shareThanks')
 const link=new URL(await p.evaluate(()=>window.intent))
 assert.equal(link.host,'wa.me')
 assert.match(link.searchParams.get('text'),/^See you at breakfast\s+.*Homer$/)
 await p.tap('#postThanks');await p.waitForSelector('#thanksDone');await shot(p,'thanks-preview')
 await p.tap('#thanksDone');await p.tap('#return');await p.waitForSelector('#sheet',{state:'hidden'})
 assert.match(await p.innerText('#hint'),/All wishes opened/)
 await p.tap('#shareApp')
 assert((await p.innerText('#draft')).length<150)
 await p.tap('#cancelShare');await p.reload();await unwrapSteps(p);await p.tap('#album')
 assert.equal(await p.innerText('#thankAll'),'Thank everyone')
 await p.close()
 console.log('PASS all six family cards, engraving, sample-only thank-you, WhatsApp draft and reset')
 }
 for(const [w,h,width,height,axis] of [[344,800,690,768,'book'],[360,360,412,875,'flip'],[382,600,382,600,'tap']]){
 let claims=0
 const p=await page(w,h,(r,path)=>{
  if(path==='/api/claim'){claims++;return r.fulfill({json:{ok:true}})}
  assert.equal(path,'/api/view')
  const v={name:'June',when:1,now:2,zone:'UTC',group:'Our Little Circle'}
  return r.fulfill({json:claims?{...v,role:'recipient',uid:'b'.repeat(48),notes:[{from:'Mia',text:'Hello',type:'Wish',ornament:'star'}]}:{...v,role:'gift'}})
 })
 if(axis!=='tap')await p.addInitScript(model=>Object.defineProperty(navigator,'userAgentData',{value:{getHighEntropyValues:async()=>({model})}}),axis==='book'?'SM-F956B':'SM-F741B')
 await p.goto(base+'#'+'a'.repeat(48));await p.waitForSelector('#claimGift')
 assert(await p.isVisible('.labelPaper #claimGift'))
 assert.equal(claims,0)
 await shot(p,axis+'-confirm')
 await p.tap('#claimGift');await p.waitForSelector('#unseal')
 assert.equal(claims,1)
 assert.equal(await p.innerText('#unseal'),'← Undo the bow')
 await shot(p,axis+'-unfold')
 assert.equal(await p.locator('#copyRecovery').count(),0)
 if(axis==='tap')await unwrapSteps(p)
 else{await require('./strip-cover.cjs')(p);await p.setViewportSize({width,height})}
 await p.waitForSelector('#wrap',{state:'hidden'})
 if(axis!=='tap')assert.equal(await p.getAttribute('#wrap','data-fold'),axis)
 await p.waitForSelector('#album');await p.tap('#album');await p.waitForSelector('#copyRecovery')
 await p.close();console.log('PASS confirmed cover, reveal, recovery',axis)
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
