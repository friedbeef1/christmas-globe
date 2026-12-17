const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {storage}=require('../service.mjs')
require('../web/wish-lock.js')
const db=new DatabaseSync(':memory:')
const sql={exec:(q,...a)=>q.startsWith('CREATE TABLE')?db.exec(q):((rows)=>({toArray:()=>rows}))(db.prepare(q).all(...a))}
const act=storage(sql,{requireEncryption:true})
const key=()=>require('node:crypto').randomBytes(24).toString('hex')
const original=Date.now
;(async()=>{
 const pair=await WishLock.generate(),pub=pair.pub
 const fields={sender:'Tester',name:'Recipient',zone:'UTC',request:key()}
 const edit=WishLock.editKey(),id=key()+'.'+edit
 const n={moderated:true,from:'Alice',type:'Memory',ornament:'star',text:'private-🎄-雪-'+key()}
 const sensitive=[pair.priv,edit,n.text]
 function inspect(o){for(const s of sensitive)assert.equal(JSON.stringify(o).includes(s),false,'Private value escaped')}
 const request=(op,b)=>WishLock.request(op,b,async(name,data)=>{
  const wire=JSON.parse(JSON.stringify(data))
  inspect(wire)
  const reply=act(name,wire)
  inspect(reply)
  return reply
 })
 assert.throws(()=>act('create',fields))
 const {owner,gift,join}=await request('create',{...fields,pair})
 const view=key=>request('view',{key})
 const raw=k=>k.split('.')[0]
 const v=await view(owner)
 assert.equal(v.join,join);assert.equal(v.gift,gift)
 await assert.rejects(view(raw(gift)))
 await assert.rejects(view(gift+'X'))
 await assert.rejects(view(raw(join)+'.'+(await WishLock.generate()).pub))
 await assert.rejects(request('add',{...n,key:join,id}))
 assert.throws(()=>act('add',{...n,key:raw(join),id:raw(id)}))
 await assert.rejects(request('add',{...n,key:join,id,pub,moderated:false}))
 await request('add',{...n,key:join,id,pub})
 assert.equal((await view(id)).note.text,n.text)
 await assert.rejects(view(raw(id)+'.'+WishLock.editKey()))
 const listing=await request('signers',{key:owner})
 const slot1=listing.slots[0]
 const readOne=key=>request('review',{key,slot:slot1})
 const initial=await readOne(owner)
 assert.equal(initial.note.text,n.text)
 assert(!JSON.stringify(initial).includes(raw(id)))
 const remove=(key,ref)=>request('moderate',{key,slot:slot1,ref})
 for(const k of [join,id,gift]){
  await assert.rejects(readOne(k))
  await assert.rejects(remove(k,initial.ref))
 }
 await assert.rejects(request('update',{...n,key:owner,id,pub}))
 const unrelated=await request('create',{...fields,request:key(),pair:await WishLock.generate()})
 await assert.rejects(readOne(unrelated.owner))
 await assert.rejects(remove(unrelated.owner,initial.ref))
 await request('destroy',{key:unrelated.owner})
 assert.throws(()=>act('update',{key:raw(owner),id:raw(id),...n}))
 const legacy=act('create',{...fields,request:key(),pub,proof:pair.proof})
 assert(!act('view',{key:legacy.owner}).moderated)
 assert.throws(()=>act('review',{key:legacy.owner,slot:slot1}))
 act('destroy',{key:legacy.owner})
 const revised='edited-'+key()
 sensitive.push(revised)
 await request('update',{...n,key:id,id,pub,text:revised})
 await assert.rejects(remove(owner,initial.ref),e=>e.status===409)
 assert.equal((await readOne(owner)).note.text,revised)
 const extra=key()+'.'+WishLock.editKey()
 await request('add',{...n,key:join,id:extra,pub})
 const extraSlot=(await request('signers',{key:owner})).slots[1]
 const extraReview=await request('review',{key:owner,slot:extraSlot})
 await request('moderate',{key:owner,slot:extraSlot,ref:extraReview.ref})
 await assert.rejects(view(extra))
 assert.equal((await view(owner)).count,1)
 assert.equal((await request('tree',{key:join})).ornaments.length,1)
 assert.equal((await view(id)).note.text,revised)
 const last=(await readOne(owner)).ref
 for(let i=1;i<17;i++)await request('add',{...n,key:join,id:key()+'.'+WishLock.editKey(),pub})
 for(const table of ['notes','gifts','gift_crypto','decorations','recipients','thanks'])inspect(db.prepare('SELECT * FROM '+table).all())
 assert.equal((await request('signers',{key:owner})).count,17)
 const secret=key()+'.'+pair.priv
 await assert.rejects(request('claim',{key:gift,secret}))
 Date.now=()=>v.when
 await request('claim',{key:gift,secret})
 await assert.rejects(request('claim',{key:gift,secret:key()+'.'+pair.priv}))
 for(const k of [owner,join,gift])assert(!(await view(k)).notes)
 await assert.rejects(readOne(owner))
 await assert.rejects(remove(owner,last))
 assert.equal((await request('signers',{key:owner})).slots,undefined)
 const index=await view(secret)
 const {ref,slot}=index.notes[0]
 assert.equal((await request('view',{key:secret,slot,ref})).note.text,revised)
 assert.equal((await view(id)).note.text,revised)
 db.prepare("UPDATE notes SET author='changed' WHERE rowid=?").run(slot)
 await assert.rejects(view(id))
 assert.match((await request('view',{key:secret,slot,ref})).note.text,/could not be decrypted/)
 await request('withdraw',{key:id})
 await request('destroy',{key:owner})
 for(const table of ['notes','gifts','gift_crypto','moderated_gifts','recipients'])assert.equal(db.prepare('SELECT count(*) AS n FROM '+table).get().n,0)
 console.log('PASS moderation roles, cross-tree denial, stale removal, legacy isolation and post-claim denial')
 console.log('PASS encrypted wire, storage, edit, broken links, claim, time, authenticated metadata, pagination, withdrawal, deletion')
})().finally(()=>{Date.now=original;db.close()})
