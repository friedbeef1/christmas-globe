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
 for(const groupTree of [false,true]){
  Date.now=original
  const pair=await host.lock.generate()
  const draft={id:key(),edit:host.lock.editKey(),ornament:'heart',type:'A little gratitude',from:'Sam',text:'private-'+key()}
  const starters=await host.lock.prepareLights(pair,[draft],groupTree)
  const input={name:'Circle',group:'Circle',sender:'Sam',zone:'UTC',pair,request:key(),short:host.lock.shortKey(),
   ...(groupTree?{community:'christmas'}:{opening:'christmas'}),lights:3,starters}
  const tree=await host.request('create',input)
  assert.deepEqual(await host.request('create',input),tree)
  const info=await host.view(tree.owner)
  assert.equal(info.count,1)
  assert.equal(info.lights,3)
  assert.equal((await browser().view(tree.edits[0])).note.text,draft.text)
  const list=()=>friend.request('sharedList',{key:tree.join})
  await friend.view(tree.join)
  assert.deepEqual((await list()).shared,[])
  await host.request('requireApproval',{key:tree.owner})
  Date.now=()=>info.when
  assert.deepEqual((await list()).shared,[])
  const slot=(await host.request('signers',{key:tree.owner})).slots[0]
  const review=await host.request('review',{key:tree.owner,slot})
  assert.equal(review.note.text,draft.text)
  await host.request('approve',{key:tree.owner,slot,ref:review.ref})
  if(groupTree)assert.equal((await list()).shared[0].text,draft.text)
  else assert.deepEqual((await list()).shared,[])
  const records=db.prepare("select name from sqlite_master where type='table'").all().map(({name})=>db.prepare('select * from "'+name+'"').all())
  const serialized=JSON.stringify([records,traffic])
  for(const s of [draft.edit,pair.priv,draft.text,tree.edits[0]])assert(!serialized.includes(s),'private light escaped')
  await host.request('destroy',{key:tree.owner})
 }
 console.log('PASS signed lights, privacy, edit, date and approval')
 console.log('PASS short links, retries, separate browsers, tamper rejection, lock, review, claim, wire, database, reports and deletion')
})().finally(()=>{Date.now=original;db.close()})
