const unwrapSteps=require('./unwrap-steps.cjs')
// Production-origin simulation, entirely intercepted. No DNS or live data.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite'),{storage}=require('../service.mjs')
const db=new DatabaseSync(':memory:')
const act=storage({exec(q,...args){
 if(q.startsWith('CREATE TABLE'))return db.exec(q)
 const rows=db.prepare(q).all(...args)
 return {toArray:()=>rows}
}},{requireEncryption:true})
const executablePath=process.env.CHROME_BIN
const base='https://counts.example/',seen=[],unexpected=[]
let now=Date.UTC(2026,11,20)
;(async()=>{
 const browser=await chromium.launch({executablePath,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
  const p=await context.newPage()
  p.setDefaultTimeout(30000)
  await p.addInitScript(()=>{
   window.open=()=>null
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.copied=t}})
  })
  await p.context().addCookies([{url:base,name:'private',value:'canary'}])
  await p.context().route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url())
   const preview=req.isNavigationRequest()&&u.pathname==='/'&&['?invite','?open'].includes(u.search)
   if(u.origin+'/'!==base||u.search&&!preview){unexpected.push('other origin or query');return r.abort()}
   if(u.pathname==='/')return r.fulfill({path:'public/index.html',contentType:'text/html'})
   if(u.pathname.startsWith('/api/count/')){
    const headers=await req.allHeaders()
    if(req.method()!=='POST'||req.postData()||headers.cookie||headers.referer)unexpected.push('bad metadata')
    seen.push(u.pathname.slice(11))
    return r.abort()
   }
   const clock=Date.now
   let json,status=200
   try{Date.now=()=>now;json=act(u.pathname.slice(5),req.postDataJSON())}
   catch(e){json={error:'fixture rejected'};status=e.status||500}
   finally{Date.now=clock}
   return r.fulfill({json,status})
  })
  const tap=async(...ids)=>{for(const id of ids)await p.tap('#'+id)}
  const fill=(id)=>p.fill('#'+id,'Private canary '+id)
  for(const setting of ['globalPrivacyControl','doNotTrack','storage']){
   const blocked=await context.newPage()
   await blocked.addInitScript(key=>{
    if(key==='storage')Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})
    else Object.defineProperty(navigator,key,{value:key==='doNotTrack'?'1':true})
   },setting)
   await blocked.goto(base);await blocked.waitForSelector('#sample');await blocked.tap('#help')
   assert(await blocked.isDisabled('#usageCounts'))
   assert(!await blocked.isChecked('#usageCounts'))
   await blocked.close()
  }
  assert.deepEqual(seen,[])
  await p.goto(base);await p.waitForSelector('#sample')
  await tap('help')
  async function privacyNotice(page,id){
   const label=page.locator('label.usageChoice:has(#'+id+')')
   assert.match(await label.innerText(),/anonymous daily counts/i)
   assert.doesNotMatch(await label.innerText(),/my activity/i)
   const info=await page.innerText('#'+id+'Info')
   assert.match(info,/Google Analytics receives only anonymous daily totals/)
   assert.match(info,/trees created and wishes added/)
   assert.match(info,/names, messages, private links or visitor IDs/)
   assert.match(await page.getAttribute('#'+id,'aria-describedby'),new RegExp(id+'Info '+id+'Status'))
  }
  await privacyNotice(p,'usageCounts')
  const notice=await p.innerText('.wishPrivacy')
  assert.match(notice,/sender .tree organiser. can read or remove wishes, even after opening on new trees/)
  assert.match(notice,/app creator can’t read them from the database alone/)
  assert(await p.isChecked('#usageCounts'))
  assert.deepEqual(seen.splice(0),['home_views'])
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/usage.png'})
  await p.uncheck('#usageCounts')
  await privacyNotice(p,'usageCounts')
  await p.tap('#sheet .close');await tap('sample');await unwrapSteps(p)
  await p.waitForSelector('#wrap',{state:'hidden'})
  await tap('help')
  assert(!await p.isChecked('#usageCounts'))
  await p.goto(base)
  await p.reload();await p.waitForSelector('#sample')
  await tap('help');assert(!await p.isChecked('#usageCounts'))
  const other=await p.context().newPage()
  await other.goto(base);await other.waitForSelector('#sample')
  await other.goto(base+'#privacy');await other.waitForSelector('#shareCounts')
  assert(!await other.isChecked('#shareCounts'))
  await privacyNotice(other,'shareCounts')
  const policy=await other.innerText('.policy')
  assert.match(policy,/app creator.*database/i)
  assert.match(policy,/without the key needed to read them/)
  assert.match(policy,/Older trees without the encryption notice store readable wishes/)
  assert.match(policy,/anyone with the organiser link can see signed names and read or remove wishes/)
  assert.match(policy,/If you choose “Everyone with the invitation”/)
  assert.deepEqual(seen,[])
  if(process.env.SHOTS){
   await other.locator('#shareCounts').evaluate(el=>el.scrollIntoView({block:'center'}))
   await other.screenshot({path:process.env.SHOTS+'/privacy-off.png'})
  }
  await other.check('#shareCounts')
  await privacyNotice(other,'shareCounts')
  await p.waitForSelector('#usageCounts:checked')
  await other.close()
  await p.goto(base+'#privacy')
  assert(await p.isChecked('#shareCounts'))
  await fill('exampleWish');await tap('tryLock');await p.waitForSelector('#plain')
  assert.deepEqual(seen,[])
  await p.goto(base);await tap('sample');await unwrapSteps(p);await p.waitForSelector('#wrap',{state:'hidden'})
  await tap('shareApp','whatsapp')
  await p.goto(base+'#create')
  await fill('name');await fill('sender');await fill('group')
  await tap('inviteFirst','skipOwner','inviteMessage','copyMessage')
  const copied=()=>p.evaluate(()=>window.copied.split('\n').at(-1))
  const join=await copied()
  await tap('whatsapp','more','giftMessage','early','copyMessage')
  const gift=await copied()
  await tap('whatsapp')
  await p.goto(join);await fill('author');await fill('text');await p.tap('input[value=star]')
  await tap('review','change','review','submitNote','inviteFriends')
  await p.waitForSelector('#newTree')
  assert(!await p.isVisible('#copyEdit'))
  assert((await p.locator('#newTree').boundingBox()).y+54<=844)
  await tap('newTree')
  await p.waitForSelector('#sender')
  assert.equal(await p.inputValue('#sender'),'')
  await tap('forAll');await fill('sender');await fill('group');await tap('make')
  await p.waitForSelector('#author')
  now=Date.UTC(2026,11,26)
  await p.goto(gift);await tap('claimGift','unwrapGift');await unwrapSteps(p)
  await p.waitForSelector('#wrap',{state:'hidden'})
  await tap('album','thankAll');await fill('thanksText');await tap('shareThanks','cancelThanks','sendOwn')
  await fill('sender');await fill('name');await tap('make');await p.waitForSelector('#author')
  assert.deepEqual(unexpected,[])
  assert.deepEqual(seen.sort(),['home_views','sample_opens','whatsapp_app','trees_created','whatsapp_invites',
   'whatsapp_trees','wishes_added','whatsapp_invites','recipient_opens','whatsapp_thanks','trees_created','recipient_creations','invitation_opens','wish_starts','first_wishes','contributor_taps','trees_created','group_creations','contributor_creations'].sort())
  console.log('PASS default counting, persistent cross-tab opt-out, blocked storage, GPC, DNT, all sixteen counters, privacy demo, no payload, cookie or referrer, uninterrupted journey while analytics is offline')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.replace(/#[a-f0-9]{48}[^\s]*/g,'#hidden'));process.exitCode=1})
