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
 for(const size of [null,0,1,17]){
  Date.now=()=>Date.UTC(2026,11,24,20)
  const pair=await WishLock.generate(),pub=pair.pub
  const {owner,gift,join}=await api('create',{sender:'Sam',name:'June',zone:'UTC',pair,request:key()})
  const view=key=>api('view',{key})
  const when=(await view(owner)).when
  const write=async(text,id=key()+'.'+WishLock.editKey(),edit=false)=>{
   await api(edit?'update':'add',{key:edit?id:join,id,text,from:'Friend',type:'Memory',ornament:'star',pub,moderated:true})
   return id
  }
  const first=await write('Original')
  assert.equal(!!(await view(owner)).approvalRequired,false)
  if(size===null){
   await api('signers',{key:owner})
   const [slot]=(await api('signers',{key:owner})).slots
   await api('review',{key:owner,slot})
   Date.now=()=>when-1
   await write('Latest version',first,true)
   await write('Late wish')
   assert.equal(!!(await view(owner)).approvalRequired,false)
   Date.now=()=>when
   const secret=key()+'.'+pair.priv
   await api('claim',{key:gift,secret})
   assert.deepEqual((await view(secret)).notes.map(n=>n.text),['Latest version','Late wish'])
   await api('destroy',{key:owner})
   console.log('PASS approval OFF by default after reading, last-minute edits and additions included')
   continue
  }
  for(const k of [join,gift,first])await assert.rejects(api('requireApproval',{key:k}))
  await api('requireApproval',{key:owner})
  const list=()=>api('signers',{key:owner})
  const approve=(slot,ref)=>api('approve',{key:owner,slot,ref})
  const review=slot=>api('review',{key:owner,slot})
  const slot=(await list()).slots[0],{ref}=await review(slot)
  await approve(slot,ref)
  for(let i=0;i<size;i++){
   await write('Allowed '+i)
   const next=(await list()).slots.at(-1)
   await approve(next,(await review(next)).ref)
  }
  Date.now=()=>when-1
  await write('Changed',first,true)
  await write('Late')
  await assert.rejects(approve(slot,ref),e=>e.status===409)
  assert.equal((await view(first)).note.text,'Changed')
  assert.equal((await view(owner)).approvedCount,size)
  assert.equal((await api('tree',{key:join})).ornaments.length,Math.min(size,16))
  const latest=await review(slot)
  const secret=key()+'.'+pair.priv
  Date.now=()=>when
  if(size===0){
   assert.equal((await view(gift)).waitingForReview,true)
   await assert.rejects(api('claim',{key:gift,secret}),e=>e.status===409)
   assert((await view(owner)).canReview)
   await approve(slot,latest.ref)
   assert(!(await view(gift)).waitingForReview)
   await api('claim',{key:gift,secret})
   assert.deepEqual((await view(secret)).notes.map(n=>n.text),['Changed'])
   await api('destroy',{key:owner})
   console.log('PASS pending-only early link waits for approval without using the claim')
   continue
  }
  await api('claim',{key:gift,secret})
  await assert.rejects(approve(slot,latest.ref))
  const v=await view(secret)
  assert.equal(v.count,size)
  assert.equal(v.notes.length,size)
  for(const [i,n] of v.notes.entries()){
   const note=v.index?(await api('view',{key:secret,slot:n.slot,ref:n.ref})).note:n
   assert.equal(note.text,'Allowed '+i)
  }
  const fakeRef=require('crypto').createHash('sha256').update(v.uid+first.split('.')[0]).digest('hex')
  await assert.rejects(api('view',{key:secret,slot,ref:fakeRef}))
  await api('destroy',{key:owner})
 }
 console.log('PASS 1 ms before midnight, additions and edits held, stale approvals blocked, preview, claim, index and individual reads for 0/1/17 approved')
})().finally(()=>{Date.now=original;db.close()})
