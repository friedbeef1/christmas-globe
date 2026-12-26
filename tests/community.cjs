const unwrapSteps=require('./unwrap-steps.cjs')
// Real website bundle and SQLite store. All traffic, clock, clipboard and external chat are isolated.
const {chromium}=require('playwright-core'),fs=require('node:fs'),assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite'),{storage}=require('../service.mjs')
const db=new DatabaseSync(':memory:'), html=fs.readFileSync('public/index.html')
const act=storage({exec:(q,...a)=>{if(q.startsWith("CREATE TABLE"))return db.exec(q);const rows=db.prepare(q).all(...a);return {toArray:()=>rows}}})
const url='https://globe.example/', zone='Asia/Kuala_Lumpur', now=Date.now
let day=Date.UTC(2026,11,15),drop,fail
function call(op,b){Date.now=()=>day;try{return act(op,b)}finally{Date.now=now}}
const errors=[],show=(p,s)=>p.waitForSelector(s),tap=(p,s)=>p.tap(s),text=(p,s)=>p.innerText(s)
const shot=async (p,id)=>{
 await p.evaluate(()=>document.fonts.ready)
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+id+'.png'})
 assert(await p.evaluate(()=>[...document.querySelectorAll('#portal:not([hidden]),dialog[open]')].every(el=>el.scrollWidth<=el.clientWidth+1)),id)
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--enable-gpu',...(process.platform==='darwin'?['--use-angle=metal']:[])]})
 async function page(width=390,height=844){
  const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce',timezoneId:zone})
  p.setDefaultTimeout(6500);p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{const open=window.open.bind(window);window.open=(u,...opts)=>{if(new URL(u).origin==='https://calendar.google.com')return open(u,...opts);window.intent=u};Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{if(window.block)throw Error();window.copied=t}}})})
  // A real new tab, intercepted before any fixture data can leave Chromium.
  await p.context().route('https://calendar.google.com/**',r=>{
   if(r.request().headers().referer)errors.push('Calendar referrer leaked')
   return r.fulfill({contentType:'text/html',body:'<title>Calendar handoff</title>'})
  })
  await p.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!=='https://globe.example'){errors.push('External request');return r.abort()}
   if(u.pathname==='/')return r.fulfill({contentType:'text/html;charset=utf-8',body:html})
   if(!u.pathname.startsWith('/api/'))return r.fulfill({status:404})
   const op=u.pathname.slice(5)
   if(fail===op){fail=null;return r.abort()}
   try{let json=call(op,r.request().postDataJSON());if(drop===op){drop=null;return r.abort()}return r.fulfill({json})}
   catch(e){return r.fulfill({status:e.status||500,json:{error:e.message}})}
  })
  return p
 }
 try{
 // One organiser and one guest each sign three times on the same phone-sized tree.
 {
  const owner=await page(360,740), guest=await page(320,700)
  await owner.goto(url);await owner.tap('#startTree');await owner.tap('#forAll')
  await owner.uncheck('#addLights');await owner.fill('#sender','Jo');await owner.fill('#group','Our Circle')
  await owner.tap('#make')
  const reachable=async(p,id)=>{
   const el=p.locator(id)
   await el.scrollIntoViewIfNeeded()
   assert(await el.evaluate(b=>{
    const r=b.getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&b.scrollWidth<=b.clientWidth+1&&
     b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   }),id+' fits and accepts taps')
  }
  const words=[]
  for(const p of [owner,guest]){
   const name=p===owner?'Jo':'Sam', repeat=p===owner?'#anotherWish':'#album'
   if(p===guest){
    await owner.tap('#inviteMessage');await owner.tap('#copyMessage')
    await guest.goto(await owner.evaluate(()=>window.copied.split('\n').at(-1)))
    await guest.tap('#album');await guest.fill('#author',name)
   }
   await show(p,'#author')
   const same=p.url()
   for(let i=1;i<=3;i++){
    if(i>1)await p.tap(repeat)
    await show(p,'#author')
    assert.equal(await p.inputValue('#author'),name)
    assert.equal(await p.inputValue('#text'),'')
    words.push(name+' memory '+i)
    await p.fill('#text',words.at(-1));await p.tap('#review');await p.tap('#submitNote')
    if(p===owner&&i===1){
     await show(p,'#skipOwner');assert.equal(await text(p,'#skipOwner'),'Continue without copying my link')
     await p.tap('#skipOwner')
    }
    await show(p,repeat)
    assert.equal(await text(p,repeat),'Add another wish')
    await reachable(p,repeat);await shot(p,name+i)
    if(p===guest)assert(await p.evaluate(()=>{
     const toast=document.getElementById('toast')
     const buttons=['album','sendNext','createFromGroup'].map(id=>document.getElementById(id).getBoundingClientRect())
     return buttons.every(r=>r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&(toast.hidden||r.top>=toast.getBoundingClientRect().bottom))
    }),'saved confirmation clears all three buttons')
    assert.equal(p.url(),same)
   }
   await p.reload();await show(p,repeat)
   if(p===owner){await p.tap('#join');await show(p,'#album')}
   await p.tap('#sendNext');await show(p,'#shared0')
   const found=[]
   for(let i=0;i<words.length;i++){
    await p.tap('#shared'+i);await show(p,'.reviewText')
    found.push(await text(p,'.reviewText'));await p.tap('#backShared')
   }
   assert.deepEqual(found.sort(),[...words].sort())

   if(p===owner){await p.goto(same);await show(p,'#inviteMessage')}
  }
  await owner.close();await guest.close()
  console.log('PASS three consecutive organiser and guest wishes each, names, phone buttons and all texts after refresh')
 }
 for(const mode of ['now','christmas']){
  day=Date.UTC(2026,11,19)
  const scheduled=mode==='christmas'
  const p=await page(360,800)
  await p.goto(url);await p.tap('#startTree');await p.tap('#forAll')
  assert(!(await p.isVisible('#name')))
  assert.equal(await p.inputValue('#groupMode'),'now')
  assert.deepEqual(await p.locator('#groupMode option').allTextContents(),['Open immediately','Open on Christmas Day'])
  assert.equal(await p.locator('#privateTesting').count(),0)
  assert(await p.isChecked('#addLights'));await p.uncheck('#addLights')
  await p.fill('#sender','Sam');await p.fill('#group','Our Little Circle')
  await p.selectOption('#groupMode',mode)
  await shot(p,mode+'-setup')
  await p.tap('#make');await show(p,'#author')
  assert.equal(await p.inputValue('#author'),'Sam')
  assert.equal(await p.locator('#backGroup,#backHub,#inviteMessage').count(),0)
  await p.fill('#text','The first memory');await p.tap('#review');await p.tap('#submitNote')
  await show(p,'#copyOwner');assert.match(await text(p,'#portal'),/send the tree to your group.*Give the tree/);await p.tap('#skipOwner');await show(p,'#inviteMessage')
  const checkOrder=async(page,view)=>{
   const ids=await page.locator('#portal button:visible').evaluateAll(nodes=>nodes.map(n=>n.id))
   if(await page.isVisible('.groupReceipt'))assert.equal(ids.shift(),'sendGroup')
   const order=[...(view==='join'?['giveGroup']:[]),'inviteMessage',view,...(view==='join'?['anotherWish']:[]),...(scheduled?['remind']:[])]
   assert.deepEqual(ids.slice(0,order.length),order)
   assert.equal(ids.includes('remind'),scheduled)
   if(scheduled)assert.equal(await page.innerText('#remind'),'Remind me on Christmas Day')
   const sizes=await page.locator('.groupActions button').evaluateAll(nodes=>nodes.map(b=>[b.offsetWidth,b.offsetHeight,!!b.querySelector('svg path')]))
   assert.equal(sizes.length,order.length)
   for(const size of sizes)assert.deepEqual(size,[sizes[0][0],sizes[0][1],true])
  }
  const checkView=async(target,state)=>{
   for(const [width,height] of [[686,650],[320,700],[1280,800],[390,844]]){
    await target.setViewportSize({width,height})
    await checkOrder(target,'viewTree')
    const layout=await target.locator('.groupActions #viewTree').evaluate(button=>{
     const text=button.querySelector('span'),icon=button.querySelector('svg')
     const label=text.getBoundingClientRect(),glyph=icon.getBoundingClientRect()
     return {oneLine:label.height<=parseFloat(getComputedStyle(text).lineHeight)+1,
      aligned:glyph.right<=label.left&&Math.abs(glyph.top+glyph.height/2-label.top-label.height/2)<2,
      fits:button.offsetHeight<=68&&button.scrollWidth<=button.clientWidth}
    })
    assert.deepEqual(layout,{oneLine:true,aligned:true,fits:true},mode+' group view action '+width)
    await shot(target,mode+'-'+state+'-actions-'+width)
   }
  }
  await checkOrder(p,'join')
  assert.equal(await p.title(),'Our Little Circle · Little Lights')
  await shot(p,mode+'-owner')
  await p.setViewportSize({width:320,height:700})
  await checkOrder(p,'join')
  await shot(p,mode+'-narrow')
  await p.setViewportSize({width:360,height:800})
  assert.equal(await p.isVisible('#remind'),scheduled)
  const g=db.prepare('select * from gifts order by rowid desc').get()
  assert.equal(db.prepare('select count(*) n from tree_links where owner=?').get(g.owner).n,2)
  assert.throws(()=>call('view',{key:g.gift}),{status:404})
  assert.throws(()=>call('gather',{key:g.invite,state:'closed'}),{status:404})
  await p.tap('#inviteMessage');await p.tap('#copyMessage')
  assert.equal(await p.evaluate(()=>window.copied.split('\n').at(-2)),'🔒 Encrypted wishes. No sign-up. No downloads.')
  assert.match(await p.evaluate(()=>window.copied),scheduled?/from 25 Dec.*unless the organiser opens it early/:/included wishes now/)
  const link=await p.evaluate(()=>window.copied.split('\n').at(-1))
  assert(link.startsWith(url+'?invite#s')&&link!==p.url())
  await p.tap('#cancelShare')
  await p.tap('#giveGroup');await p.tap('#copyLink')
  const wrapped=await p.evaluate(()=>window.copied)
  assert.equal(wrapped,link.replace('?invite#','?open#'))
  await p.tap('#cancelShare')
  const target=await page(390,844)
  await target.goto(wrapped)
  if(!scheduled){await unwrapSteps(target);await target.reload();await unwrapSteps(target)}
  else {await show(target,'#album');assert.equal(await target.isVisible('#unseal'),false)}
  await target.close()
  assert.throws(()=>call('renameGroup',{key:g.invite,group:'Other',previousGroup:g.group_name}),{status:404})
  assert.throws(()=>call('renameGroup',{key:g.owner,group:'   ',previousGroup:g.group_name}),{status:400})
  const editGroup=async()=>{await p.tap('#more');await p.tap('#editGroup');await show(p,'#group')}
  await editGroup()
  await p.fill('#group','Wrong');await p.tap('#cancelGroup');await p.tap('#backHub')
  await editGroup()
  assert.equal(await p.inputValue('#group'),'Our Little Circle')
  await p.fill('#group','  ');await p.tap('#saveGroup');await show(p,'#issue:not(:empty)')
  await p.fill('#group','Our Little Circle 2')
  drop='renameGroup'
  await p.tap('#saveGroup');await show(p,'#issue:not(:empty)')
  assert.equal(await p.inputValue('#group'),'Our Little Circle 2')
  await p.tap('#saveGroup');await show(p,'#join')
  assert.equal(await p.title(),'Our Little Circle 2 · Little Lights')
  await p.tap('#inviteMessage');await p.tap('#copyMessage')
  assert.equal(await p.evaluate(()=>window.copied.split('\n').at(-1)),link)
  assert.match(await p.evaluate(()=>window.copied),/^Our Little Circle 2\n/)
  await p.tap('#cancelShare')
  const w=await page(390,844)
  await w.emulateMedia({reducedMotion:'no-preference'})
  await w.addInitScript(()=>{window.requests=0;DeviceMotionEvent.requestPermission=async()=>{window.requests++;return 'granted'}})
  await w.addInitScript(()=>{
   // Observe the loose snow draw call separately from the falling snow.
   const gl=WebGL2RenderingContext.prototype,draw=gl.drawArrays
   window.sprays=0
   gl.drawArrays=function(mode,start,count){
    if(mode===this.POINTS&&count===2688)window.sprays++
    return draw.apply(this,arguments)
   }
  })
  const visitor=await page()
  await visitor.goto(link);await show(visitor,'#createFromGroup')
  for(const [width,height] of [[320,568],[390,844],[686,660],[1280,800],[360,360]]){
   await visitor.setViewportSize({width,height})
   await visitor.evaluate(()=>document.fonts.ready)
   await visitor.waitForTimeout(180)
   assert(await visitor.evaluate(()=>['album','sendNext','createFromGroup'].every(id=>{
    const button=document.getElementById(id),r=button.getBoundingClientRect()
    return r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1&&button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   })),mode+' '+width)
   if(process.env.SHOTS)await visitor.screenshot({path:process.env.SHOTS+'/'+mode+width+'.png'})
  }
  await visitor.tap('#createFromGroup');await show(visitor,'#forAll')
  assert.equal(visitor.url(),url+'#create')
  assert.equal(await visitor.inputValue('#sender'),'')
  await visitor.goBack();await show(visitor,'#album')
  await visitor.tap('#exitPreview');await checkView(visitor,'first')
  await visitor.close()
  await w.goto(link);await show(w,'#album')
  await shot(w,mode+'-first')
  assert(!/Hang the first ornament|Enable motion/.test(await w.innerText('#hint')))
  assert.equal(await w.innerText('#album'),'Leave a wish')
  assert.equal(await w.evaluate(()=>window.requests),0)
  await w.locator('#stage').tap({position:{x:60,y:100}})
  await w.waitForFunction(()=>window.requests===1)
  if(await w.isVisible('#stayTree'))await w.tap('#stayTree')
  await w.tap('#help');await show(w,'#sensors')
  assert.equal(await w.innerText('#sensors'),'Turn off tilt and shake')
  await w.tap('#sensors')
  assert.equal(await w.innerText('#sensors'),'Enable tilt and shake')
  await w.tap('#sensors');await w.waitForSelector('#sheet',{state:'hidden'})
  assert.equal(await w.evaluate(()=>window.requests),2)
  assert.equal(await w.evaluate(()=>window.sprays),0)
  await w.evaluate(()=>dispatchEvent(new DeviceMotionEvent('devicemotion',{acceleration:{x:11,y:0,z:0}})))
  await w.waitForFunction(()=>window.sprays>0)
  await w.tap('#album');await w.fill('#author','Lee')
  await w.fill('#text','I still remember the snowman.')
  assert.equal(await w.isVisible('#visibility'),false)
  await w.tap('#review');await show(w,'#submitNote')
  await shot(w,mode+'-preview')
  await w.tap('#submitNote');await show(w,'#album')
  await shot(w,mode+'-saved')
  assert.equal(await w.title(),'Our Little Circle 2 · Little Lights')
  assert.equal(await w.innerText('#album'),'Add another wish')
  assert.equal(await w.innerText('#createFromGroup'),'Invite more friends')
  assert(!db.prepare('select body from notes where owner=?').get(g.owner).body.includes('snowman'))
  await p.reload();await show(p,'#join')
  await checkOrder(p,'join')
  await shot(p,mode+'-signed')
  await w.tap('#exitPreview')
  await checkView(w,'saved')
  await w.tap('#viewTree');await show(w,'#album')
  const other=await page(734,720);await other.goto(link);await show(other,'#album')
  const gap=()=>other.locator('#stage').tap({position:{x:65,y:120}})
  if(scheduled){
   await gap();assert(!await other.isVisible('#sheet'))
   const tree=call('tree',{key:g.invite})
   assert.deepEqual(tree.ornaments.length,2);assert(!tree.shared)
   assert.deepEqual(call('sharedList',{key:g.invite}).shared,[])
   await w.tap('#sendNext');await show(w,'#calendar');await w.tap('#dismissReminder')
   day=g.opens
   await other.reload();await unwrapSteps(other)
   assert.throws(()=>call('claim',{key:g.gift,secret:g.uid}),{status:404})
  }
  const stage=await other.locator('#stage').boundingBox()
  await other.mouse.move(stage.x+70,stage.y+120)
  await other.mouse.down();await other.mouse.move(stage.x+130,stage.y+120,{steps:6});await other.mouse.up()
  assert(!await other.isVisible('#sheet'))
  const names=new Set()
  for(let i=0;i<3;i++){
   await gap();await show(other,'#stayTree')
   names.add(await other.innerText('#heading'))
   if(i===1)assert.equal(names.size,2)
   await other.tap('#stayTree')
  }
  assert.equal(names.size,2)
  await other.tap('#sendNext')
  await other.waitForSelector('#shared0')
  assert(await other.locator('#shared0').evaluate(row=>{
   const r=row.getBoundingClientRect(),icon=row.querySelector('img').getBoundingClientRect()
   const range=document.createRange()
   range.selectNodeContents(row.lastChild)
   const name=range.getBoundingClientRect()
   return Math.abs(icon.left+name.right-r.left-r.right)<3 && Math.abs(name.left-icon.right-12)<2
  }),'shared ornament and name centred as a pair')
  await other.tap('#shared1')
  assert((await other.innerText('#content')).includes('snowman'))
  await other.tap('.unreadAction')
  await other.reload();await show(other,'#album')
  assert.match(await other.innerText('#hint'),/glowing ornament/)
  await gap();await show(other,'#stayTree')
  assert((await other.innerText('#content')).includes('snowman'))
  await other.tap('#stayTree')
  await other.tap('#sendNext');await other.tap('.unreadAction')
  await other.reload();await show(other,'#album')
  assert.match(await other.innerText('#hint'),/glowing ornament/)
  for(let i=0;i<2;i++){await gap();await other.tap('#stayTree')}
  await other.reload();await show(other,'#album')
  assert.match(await other.innerText('#hint'),/again/)
  await p.reload();await p.tap('#signers');await p.tap('#wish0');await p.tap('#removeWish');await p.tap('#confirmRemoval');await p.tap('#backHub');await p.tap('#backHub')
  await p.tap('#more');await p.tap('#requireApproval');await p.tap('#enableApproval')
  await p.tap('#wish0');await p.tap('#approveWish');await p.tap('#backHub')
  assert(call('tree',{key:g.invite}).shared.length===1)
  await w.reload();if(scheduled)await unwrapSteps(w)
  await w.tap('#exitPreview');await w.tap('#mine0');await w.fill('#text','An edited wish')
  await w.tap('#review');await w.tap('#submitNote');await show(w,'#album')
  assert.equal(call('tree',{key:g.invite}).ornaments.length,0)
  await w.tap('#exitPreview');await w.tap('#sendGroup');await show(w,'#sender')
  assert.equal(await w.inputValue('#sender'),'Lee')
  assert.equal(await w.inputValue('#name'),'')
  await p.tap('#more');await p.tap('#toggleSigning')
  await p.waitForSelector('#more');await other.reload();await show(other,'#album')
  assert.equal(await other.innerText('#album'),'Share the tree')
  await gap();assert(!await other.isVisible('#sheet'))
  assert(!/Hang the first ornament/.test(await other.innerText('#hint')))
  await p.tap('#more');await p.tap('#toggleSigning');await p.tap('#signers');await p.tap('#wish0')
  await show(p,'#removeWish');assert.match(await p.innerText('#portal'),/edited wish/)
  await p.tap('#removeWish');await p.tap('#confirmRemoval');await p.tap('#backHub');await p.tap('#backHub')
  assert.equal(call('view',{key:g.owner}).count,0)
  await p.tap('#more');await p.tap('#stopSigning');await p.tap('#closeSigning');await show(p,'#more')
  assert.throws(()=>call('gather',{key:g.owner,state:'open'}),{status:409})
  console.log('PASS group',mode,'invitation, privacy, reading, edit, review, pause, resume, removal, permanent close')
  await Promise.all([p.close(),w.close(),other.close()])
 }
 assert.deepEqual(errors,[])
 }catch(e){console.error(errors.slice(0,4));throw e}finally{await b.close()}
})().catch(e=>{console.error(e.stack.replace(/#[a-zA-Z0-9_-]{26,}/g,'#private').slice(-750));process.exitCode=1})
