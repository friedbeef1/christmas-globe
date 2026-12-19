const {DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict')
const {storage}=require('../service.mjs')
require('../web/wish-lock.js')
const db=new DatabaseSync(':memory:')
const sql={exec:(q,...args)=>{if(q.startsWith('CREATE TABLE'))return db.exec(q);const rows=db.prepare(q).all(...args);return {toArray:()=>rows}}}
const act=storage(sql,{requireEncryption:true})
const api=(op,b)=>WishLock.request(op,b,async(name,data)=>act(name,JSON.parse(JSON.stringify(data))))
const key=()=>require('crypto').randomBytes(24).toString('hex')
const original=Date.now
;(async()=>{
 Date.now=()=>Date.UTC(2026,11,15)
 for(const opening of ['now','christmas']){
  const pair=await WishLock.generate(),pub=pair.pub
  const args={sender:'Sam',name:'Rae',zone:'UTC',pair,request:key(),short:WishLock.shortKey(),opening}
  const {owner,gift,join}=await api('create',args)
  const view=key=>api('view',{key})
  const secret=key()+'.'+pair.priv
  const write=async text=>{
   const id=key()+'.'+WishLock.editKey()
   await api('add',{key:join,id,from:'Sam',text,type:'Memory',ornament:'star',pub,moderated:true})
   return id
  }
  const id=await write('First')
  for(const k of [id,join,gift])await assert.rejects(api('release',{key:k}))
  if(opening==='christmas'){
   assert((await view(gift)).when>Date.now())
   await assert.rejects(api('claim',{key:gift,secret}))
   await api('release',{key:owner})
   await api('release',{key:owner})
  }
  assert((await view(gift)).when<=Date.now())
  await api('claim',{key:gift,secret})
  await write('Second')
  assert.equal((await view(secret)).notes.length,2)
  await api('requireApproval',{key:owner})
  await write('Third')
  assert.equal((await view(secret)).notes.length,0)
  const slot=(await api('signers',{key:owner})).slots.at(-1)
  const review=await api('review',{key:owner,slot})
  await api('approve',{key:owner,slot,ref:review.ref})
  assert.equal((await view(secret)).notes.length,1)
  assert.equal((await api('sharedList',{key:join})).shared.length,0)
  await api('destroy',{key:owner})
  console.log('PASS personal',opening,'owner-only opening, later wishes and approval after claim')
 }
 const {owner,join}=await api('create',{name:'Group',group:'Group',sender:'Sam',zone:'UTC',community:'christmas',pair:await WishLock.generate(),short:WishLock.shortKey(),request:key()})
 await assert.rejects(api('release',{key:join}))
 assert((await api('view',{key:join})).sealed)
 await api('release',{key:owner})
 assert(!(await api('view',{key:join})).sealed)
 console.log('PASS group opening restricted to organiser')
})().finally(()=>{Date.now=original;db.close()})
