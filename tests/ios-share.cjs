// Exercise the built page with synthetic trees. No real chat or network requests.
const {webkit,devices}=require('playwright-core')
const {DatabaseSync}=require('node:sqlite')
const {storage}=require('../service.mjs')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync('public/index.html')
const db=new DatabaseSync(':memory:')
const api=storage({exec(q,...args){
 if(q.startsWith('CREATE TABLE'))return db.exec(q)
 const rows=db.prepare(q).all(...args)
 return {toArray:()=>rows}
}})
const url='https://globe.example/'
;(async()=>{
 const b=await webkit.launch()
 try{
 for(const mode of ['native','missing','disabled','blocked']){
  const c=await b.newContext({...devices['iPhone 13'],viewport:{width:375,height:667},reducedMotion:'reduce'})
  c.setDefaultTimeout(10000)
  const errors=[]
  c.on('page',p=>p.on('pageerror',e=>errors.push(e.message)))
  await c.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!==new URL(url).origin){errors.push('External request');return r.abort()}
   if(u.pathname==='/')return r.fulfill({contentType:'text/html;charset=utf-8',body:html})
   if(!u.pathname.startsWith('/api/'))return r.fulfill({status:404})
   try{return r.fulfill({json:api(u.pathname.slice(5),r.request().postDataJSON())})}
   catch(e){return r.fulfill({status:e.status||500,json:{error:e.message}})}
  })
  await c.addInitScript(mode=>{
   window.open=u=>{window.intent=u;return null}
   Object.defineProperty(navigator,'share',{value:mode==='missing'?undefined:async payload=>{
    window.active=navigator.userActivation.isActive
    window.shared=payload
    if(window.failure)throw new DOMException('',window.failure)
   }})
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{if(window.deny)throw Error();window.copied=t}}})
   if(mode==='native')navigator.clipboard.write=async ([item])=>{
    window.copyActive=navigator.userActivation.isActive
    if(window.deny)throw Error()
    window.copied=await (await item.getType('text/plain')).text()
   }
   if(mode==='blocked')Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}})
  },mode)
  const p=await c.newPage()
  let warned=false
  p.on('dialog',async d=>{warned=d.message().includes('organiser link');await d.accept()})
  await p.goto(url);await p.tap('#startTree')
  await p.fill('#sender','Sky');await p.fill('#name','Sam')
  if(mode==='disabled')await p.uncheck('#recoverTree')
  await p.tap('#make');await p.fill('#text','Thank you for the walk.')
  await p.tap('#review');await p.tap('#submitNote');await p.tap('#copyRecipient')
  await p.waitForSelector('#recipientStatus:not(:empty)')
  assert.match(await p.innerText('#portal'),/send the tree to Sam.*Give the tree/)
  const direct=await p.evaluate(()=>window.copied)
  assert(direct.startsWith(url+'?open#')&&!direct.includes('\n')&&!direct.includes(new URL(p.url()).hash))
  assert.equal(await p.innerText('#giftMessage'),'Give the tree')
  assert(await p.evaluate(()=>!window.intent&&!window.shared))
  for(const width of [320,390,768,1280]){
   await p.setViewportSize({width,height:844})
   const rows=await p.locator('.groupActions button').evaluateAll(items=>items.map(b=>[
    b.querySelector('svg').getBoundingClientRect().left,b.querySelector('span').getBoundingClientRect().left,b.offsetHeight,b.scrollWidth<=b.clientWidth+1
   ]))
   assert.equal(rows.length,4)
   assert(rows.every(row=>row[3]&&row.every((x,i)=>x===rows[0][i])),JSON.stringify(rows))
  }
  await p.setViewportSize({width:375,height:667})
  if(mode==='native'){
   assert(await p.evaluate(()=>window.copyActive))
   await p.evaluate(()=>window.deny=true)
   await p.tap('#copyRecipient')
   assert.equal(await p.inputValue('#manualRecipientCopy'),direct)
   await p.evaluate(()=>window.deny=false)
   await p.tap('#copyRecipient')
   await p.waitForSelector('#recipientStatus:not(:empty)')
  }
  await p.reload();await p.waitForSelector('#giftMessage')
  assert.equal(await p.innerText('#copyRecipient'),'Copy link')
  await p.tap('#giftMessage')
  await p.waitForSelector('#copyMessage')
  assert(await p.evaluate(()=>['whatsapp','copyMessage','copyLink'].every(id=>{
   const rect=document.getElementById(id).getBoundingClientRect()
   const bounds=document.getElementById('sheet').getBoundingClientRect()
   return rect.top>=bounds.top&&rect.bottom<=bounds.bottom&&rect.height>=44
  })))
  const owner=new URL(p.url()).hash
  assert(owner.length>30)
  if(mode==='native'){
   for(const failure of ['AbortError','NotAllowedError',null]){
    await p.evaluate(f=>{window.failure=f;document.querySelector('#copyStatus').textContent=''},failure);await p.tap('#whatsapp')
    await p.waitForFunction(()=>/cancelled|unavailable|share again/.test(document.querySelector('#copyStatus').textContent))
    assert(await p.evaluate(()=>window.active&&!window.intent))
    assert.match(await p.innerText('#copyStatus'),failure==='AbortError'?/cancelled/:failure?/unavailable/:/share again/)
   }
  }else await p.tap('#whatsapp')
  await p.tap('#copyMessage')
  const draft=await p.evaluate(()=>window.copied)
  assert.equal(direct,draft.split('\n').at(-1))
  assert(draft.startsWith('Hi Sam,')&&draft.includes('/?open#')&&!draft.includes(owner)&&!draft.includes('the walk'))
  assert(await p.evaluate(()=>window.intent?new URL(window.intent).searchParams.get('text')===window.copied:JSON.stringify(window.shared)===JSON.stringify({text:window.copied})))
  await p.tap('#copyLink')
  assert.equal(await p.evaluate(()=>window.copied),draft.split('\n').at(-1))
  await p.evaluate(()=>window.deny=true);await p.tap('#copyMessage')
  assert.equal(await p.inputValue('#manualCopy'),draft)
  await p.tap('#copyLink')
  assert.equal(await p.inputValue('#manualCopy'),draft.split('\n').at(-1))
  await p.tap('#cancelShare');await p.tap('#inviteMessage');await p.tap('#copyLink')
  const invitation=await p.inputValue('#manualCopy')
  assert(invitation.startsWith(url+'?invite#')&&!invitation.includes(owner)&&!invitation.includes('\n'))
  await p.tap('#copyMessage')
  assert.equal((await p.inputValue('#manualCopy')).split('\n').at(-1),invitation)
  await p.close()
  const q=await c.newPage();await q.goto(url);await q.waitForSelector('#startTree')
  if(mode==='blocked'||mode==='disabled'){
   assert.equal(warned,mode==='blocked');assert.equal(await q.locator('#recent').count(),0)
  }else{
   await q.tap('#recent');await q.tap('#resume0');await q.waitForSelector('#giftMessage')
   assert(new URL(q.url()).hash===owner)
   await q.goto(url);await q.tap('#recent');await q.tap('#forget0');await q.reload()
   await q.waitForSelector('#startTree');assert.equal(await q.locator('#recent').count(),0)
   await q.goto(url+owner);await q.waitForSelector('#giftMessage')
  }
  assert.deepEqual(errors,[])
  console.log('PASS WebKit iPhone synthetic share and return',mode)
  await c.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
