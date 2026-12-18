// Exercise independent browsers. Inspect actual serialized requests, replies
// and every database table without logging any private fixture values.
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {randomBytes,randomUUID}=require('node:crypto')
const {storage}=require('../service.mjs')
const {validReport}=require('../reports.mjs')
const db=new DatabaseSync(':memory:')
const sql={exec:(q,...a)=>q.startsWith('CREATE TABLE')?db.exec(q):((rows)=>({toArray:()=>rows}))(db.prepare(q).all(...a))}
const act=storage(sql,{requireEncryption:true})
const key=()=>randomBytes(24).toString('hex')
const original=Date.now
const traffic=[]
function browser(){
 delete require.cache[require.resolve('../web/wish-lock.js')]
 require('../web/wish-lock.js')
 const lock=globalThis.WishLock
 function send(op,b){
  const payload=JSON.stringify(b)
  traffic.push(payload)
  const reply=act(op,JSON.parse(payload))
  traffic.push(JSON.stringify(reply))
  return reply
 }
 return {lock,request:(op,b)=>lock.request(op,b,send),view:token=>lock.request('view',{key:token},send)}
}
;(async()=>{
 const host=browser(),friend=browser(),reader=browser()
 const pair=await host.lock.generate()
 const data={name:'Rae',sender:'Fixture',zone:'UTC',pair,request:key(),short:host.lock.shortKey()}
 const ids=await host.request('create',data)
 const create=JSON.parse(traffic[0])
 const {owner,join,gift}=ids
 assert.equal(new Set(Object.values(ids)).size,3)
 for(const token of Object.values(ids)){
  assert.match(token,/^s[A-Za-z0-9_-]{32}$/)
  assert(!validReport('report',{id:randomUUID(),text:'My link '+token}))
 }
 assert.deepEqual(await host.request('create',data),ids)
 await assert.rejects(host.request('create',{...data,short:host.lock.shortKey()}))
 assert.throws(()=>act('create',{...create,request:key(),links:{...create.links,join:create.links.gift}}))
 assert.throws(()=>act('resolve',{lookup:owner}))
 assert.equal(db.prepare('SELECT count(*) n FROM tree_links').get().n,3)
 const wrong=browser()
 for(const patch of [{role:'gift'},{box:create.links.gift.box},{box:'x'}]){
  await assert.rejects(wrong.lock.request('view',{key:owner},(op,b)=>({...act(op,b),...patch})),e=>e.linkError)
 }
 await assert.rejects(wrong.view(wrong.lock.shortKey()))
 const opened=await host.view(owner)
 assert.equal(opened.join,join);assert.equal(opened.gift,gift)
 const invitation=await friend.view(join)
 assert.equal(invitation.role,'join')
 assert(!invitation.gift&&!invitation.owner)
 const group=friend.lock.parts(join)[2]
 const edit=friend.lock.editKey(),id=key()+'.'+edit+'.'+group
 const n={id,key:join,pub:invitation.pub,moderated:true,from:'Fixture',text:'private-'+key(),type:'Memory',ornament:'star'}
 await friend.request('add',n)
 assert.equal((await browser().view(id)).note.text,n.text)
 const slot=(await host.request('signers',{key:owner})).slots[0]
 assert.equal((await host.request('review',{key:owner,slot})).note.text,n.text)
 await assert.rejects(friend.request('review',{key:join,slot}))
 assert(!(await reader.view(gift)).notes)
 const secret=key()+'.'+reader.lock.parts(gift)[1]
 await assert.rejects(reader.request('claim',{key:gift,secret}))
 Date.now=()=>opened.when
 await reader.request('claim',{key:gift,secret})
 await assert.rejects(host.request('review',{key:owner,slot}))
 const {notes}=await browser().view(secret)
 assert.equal((await reader.request('view',{key:secret,slot,ref:notes[0].ref})).note.text,n.text)
 const records=db.prepare("select name from sqlite_master where type='table'").all().map(({name})=>db.prepare('select * from "'+name+'"').all())
 const serialized=JSON.stringify([records,traffic])
 for(const s of [pair.priv,edit,group,n.text,...Object.values(ids)])assert(!serialized.includes(s),'private fixture value escaped')
 await host.request('destroy',{key:owner})
 assert.equal(db.prepare('SELECT count(*) n FROM tree_links').get().n,0)
 for(const token of Object.values(ids))await assert.rejects(browser().view(token))
 console.log('PASS short links, retries, separate browsers, tamper rejection, lock, review, claim, wire, database, reports and deletion')
})().finally(()=>{Date.now=original;db.close()})
