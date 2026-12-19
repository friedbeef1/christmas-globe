const unwrapSteps=require('./unwrap-steps.cjs')
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const base='http://127.0.0.1:7897'
const executablePath=process.env.CHROME_BIN
;(async()=>{
 const b=await chromium.launch({executablePath,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 try{
  const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/')&&!r.url().endsWith('/schedule'))errors.push('unexpected gift API request')})
  p.setDefaultTimeout(12000)
  const tap=s=>p.tap(s),show=s=>p.waitForSelector(s),edit='[data-edit]',photo=edit+' .bauble'
  async function shot(label){
   await p.evaluate(()=>document.fonts.ready)
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+label+'.png'})
  }
  await p.goto(base+'/#create');await p.fill('#sender','Avery');await p.fill('#name','June')
  await tap('#practice');await show('#join')
  assert.equal(await p.locator('#openPractice').count(),0)
  const notes=['The morning we decorated our first tree.','Let’s have coffee together on Sunday.']
  for(const [i,text] of notes.entries()){
   await tap('#join');await p.fill('#author','Avery');await p.fill('#text',text)
   await tap(i?'input[value=star]':'input[value=cocoa]')
   assert.equal(await p.locator('#file').count(),0)
   await tap('#review');await tap('#submitNote');await show('#openPractice')
  }
  await p.reload();await show(edit)
  const saved=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('globe-practice-1')).notes.map(n=>n.ornament))
  assert.deepEqual(saved,['cocoa','star'])
  console.log('Stored after reload: two illustrated wishes. Displayed images:',await p.locator(photo).count())
  await shot('pair')
  assert.equal(await p.locator(photo).count(),2)
  const src=await p.locator(photo).first().getAttribute('src')
  assert(await p.locator(photo).first().evaluate(async img=>{await img.decode();return img.naturalWidth>0}))
  for(const [i,text] of notes.entries())assert((await p.locator(edit).nth(i).innerText()).includes(text))
  assert.equal(await p.locator('#portal .primary').count(),1)
  assert(await p.isVisible('#openPractice.primary'))
  for(const width of [320,750,1280]){
   await p.setViewportSize({width,height:width===320?640:840})
   await shot('pair-'+width)
   assert(await p.locator('#portal').evaluate(el=>el.scrollWidth<=el.clientWidth))
  }
  await p.setViewportSize({width:390,height:844})
  await tap('[data-edit="1"]');assert.equal(await p.inputValue('#text'),notes[1]);assert(await p.isHidden('#thumb'))
  await p.fill('#text','Coffee & <cake>');await tap('#review');await tap('#submitNote');await show(edit)
  assert((await p.innerText('[data-edit="1"]')).includes('Coffee & <cake>'))
  assert.equal(await p.locator(photo).first().getAttribute('src'),src)
  await tap('#openPractice');await unwrapSteps(p);await tap('#album');await tap('[data-index="0"]');await show('#back')
  assert.equal(await p.innerText('.letter'),notes[0]);assert.equal(await p.getAttribute('#content .bauble','src'),src)
  await tap('#back');await tap('#help');await tap('#practiceReturn');await show(edit)
  // Emulate a practice gift saved by the previous website.
  const jpeg=await p.evaluate(()=>document.createElement('canvas').toDataURL('image/jpeg'))
  await p.evaluate(jpeg=>{
   const v=JSON.parse(sessionStorage.getItem('globe-practice-1'));delete v.notes[0].ornament;v.notes[0].photo=jpeg
   sessionStorage.setItem('globe-practice-1',JSON.stringify(v))
  },jpeg)
  await p.reload();await tap('[data-edit="0"]');await tap('#remove');await tap('#practiceBack');await show(edit)
  await tap('[data-edit="0"]');assert.equal(await p.getAttribute('#thumb','src'),jpeg)
  await tap('#remove');await tap('#review');await tap('#submitNote');await show(edit)
  assert.equal(await p.locator('.practiceNote img:not(.bauble)').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS same-name previews, mobile and wide layouts, isolated editing, matching ornament and card, old photo, cancel and remove, no uploads')
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,350));process.exitCode=1})
