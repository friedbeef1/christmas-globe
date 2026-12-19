// Always use a local browser and an in-memory receiver. No service credentials.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict'),fs=require('node:fs'),{DatabaseSync}=require('node:sqlite')
const {inbox:makeInbox}=require('../reports.mjs')
const base='https://reports.example/'
const db=new DatabaseSync(':memory:')
const sql={exec(query,...args){
 const stmt=db.prepare(query)
 if(query.startsWith('SELECT')){const rows=stmt.all(...args);return {toArray:()=>rows}}
 stmt.run(...args)
}}
const inbox=[]
const receiver=makeInbox({sql,transactionSync:fn=>fn(),getAlarm:()=>null,setAlarm:()=>{}})
const handle=(op,data)=>{
 if(op==='report')inbox.push(data)
 return receiver.submit(op,data)
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 const errors=[]
 p.setDefaultTimeout(6500)
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url())
  if(u.origin!==new URL(base).origin){errors.push('unexpected origin');return r.abort()}
  if(u.pathname==='/')return r.fulfill({body:fs.readFileSync('public/index.html'),contentType:'text/html; charset=utf-8'})
  if(u.pathname==='/api/schedule')return r.fulfill({json:{when:Date.UTC(2026,11,24,16),zone:'Asia/Kuala_Lumpur'}})
  if(!['/api/report','/api/report-status'].includes(u.pathname))return r.fulfill({status:404})
  assert.equal(req.headers().referer,undefined)
  const reply=await handle(u.pathname.slice(5),req.postDataJSON())
  if(u.pathname==='/api/report')return r.abort()
  return r.fulfill({status:reply.status,json:reply.body})
 })
 const shot=async id=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+id+'.png'})}
 await p.goto(base);await p.tap('#startTree');await p.fill('#sender','Una');await p.fill('#name','Rae')
 for(const [width,height] of [[320,568],[844,390],[1366,840],[390,844]]){
  await p.setViewportSize({width,height})
  await p.tap('#help')
  assert.equal(await p.innerText('#content button:first-of-type >> nth=0'),'Report a problem')
  assert(await p.locator('#problem').evaluate(b=>{
   const d=b.closest('dialog'),r=b.getBoundingClientRect()
   return d.scrollWidth<=d.clientWidth+1&&r.bottom<=d.getBoundingClientRect().bottom&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }))
  assert.equal(await p.innerText('#content .creatorCredit'),'Created by James Yeang · An Any Inkling project')
  const repo=p.locator('#content .sourceLink')
  assert.equal(await repo.count(),1)
  assert(!await repo.isVisible())
  await p.tap('#content .sourceInfo summary')
  assert(await repo.isVisible())
  assert.equal(await repo.innerText(),'friedbeef1/christmas-globe')
  assert.equal(await repo.getAttribute('href'),'https://github.com/friedbeef1/christmas-globe')
  assert.equal(await repo.getAttribute('rel'),'noopener noreferrer')
  await p.tap('#content .sourceInfo summary')
  await p.evaluate(()=>document.querySelector('#sheet').scrollTop=0)
  if(width===390)await shot('help-top')
  await p.tap('#problem')
  assert.equal(await p.evaluate(()=>document.activeElement.id),'heading')
  assert(await p.locator('#sheet').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
  await p.fill('#details','The snow stopped.')
  if(width===390)await shot('send-report')
  await p.tap('#cancel');await p.tap('#sheet .close')
  assert.equal(await p.inputValue('#name'),'Rae')
 }
 assert.equal(inbox.length,0)
 await p.tap('#help');await p.tap('#problem')
 await p.fill('#details','The snow stopped.')
 await p.tap('#save')
 await p.waitForFunction(()=>document.querySelector('#save')?.innerText==='Check status')
 assert.equal(inbox.length,1)
 assert.deepEqual(Object.keys(inbox[0]).sort(),['id','text'])
 assert.equal(inbox[0].text,'The snow stopped.')
 assert.deepEqual(db.prepare('SELECT message FROM christmas_inbox').all().map(r=>r.message),['The snow stopped.'])
 await p.tap('#save');await p.waitForSelector('#sheet',{state:'hidden'})
 assert.match(await p.innerText('#toast'),/sent to the site operator/)
 assert.equal(await p.inputValue('#sender'),'Una')
 assert.equal(inbox.length,1)
 assert.deepEqual(errors,[])
 console.log('PASS 4 viewports, manual reporting first, focus, cancel, text-only local inbox and lost acknowledgment recovery')
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,265));process.exitCode=1})
