import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {storage} from '../service.mjs'
const db=new DatabaseSync(':memory:')
const sql={exec(q,...args){
 if(q.startsWith('CREATE TABLE'))return db.exec(q)
 const rows=db.prepare(q).all(...args)
 return {toArray:()=>rows}
}}
const clock=Date.now
try{
 Date.now=()=>Date.UTC(2026,11,16)
 let act=storage(sql)
 const create=()=>act('create',{sender:'Sam',name:'June',zone:'UTC'})
 const {owner,join,gift}=create(),other=create(),edit='e'.repeat(48)
 const wish={key:join,from:'A friend',type:'A wish',ornament:'star',text:'A private memory'}
 act('add',{...wish,id:edit})
 act('add',{...wish,id:'f'.repeat(48),from:'Another friend',text:'Second secret'})
 const view=key=>act('view',{key})
 const write=(key,text)=>act('thanks',{key,text})
 const denied=key=>assert.throws(()=>write(key,'Wrong audience'),e=>e.status===404)
 const hidden=()=>{
  for(const key of [join,owner,edit]){
   const data=view(key)
   assert(!JSON.stringify(data).includes('Second secret'))
   if(key!==edit)assert(!data.note)
   assert(!data.notes&&!data.uid)
   denied(key)
  }
 }
 hidden()
 denied(gift)
 const recipient='b'.repeat(48)
 const claim=(key,secret)=>act('claim',{key,secret})
 assert.throws(()=>claim(gift,recipient),e=>e.status===404)
 assert(!view(join).thankYou)
 Date.now=()=>Date.UTC(2026,11,25)
 for(const key of [owner,join,edit])assert.throws(()=>claim(key,recipient),e=>e.status===404)
 for(const key of [gift,join,edit])assert(!('count' in view(key)))
 assert.equal(view(gift).claimed,false)
 assert(!view(gift).notes)
 claim(gift,recipient);claim(gift,recipient)
 assert.throws(()=>claim(gift,'d'.repeat(48)),e=>e.status===409)
 assert.equal(view(gift).claimed,true)
 denied(gift)
 assert(!view(gift).notes)
 assert.equal(view(recipient).notes.length,2)
 const page=act('view',{key:recipient,index:true})
 for(const key of [owner,join,gift,edit]){
  const data=act('view',{key,slot:page.notes[1].slot,ref:page.notes[1].ref})
  assert(!JSON.stringify(data).includes('Second secret'))
 }
 assert.throws(()=>claim(other.gift,recipient),e=>e.status===404)
 hidden()
 for(const text of [null,{},false,'  ','x'.repeat(501)])assert.throws(()=>write(recipient,text),e=>e.status===400)
 for(const text of ['To everyone, thank you!','You made my day <3']){
  write(recipient,text)
  write(recipient,text)
  act=storage(sql)
  for(const key of [owner,join,edit,recipient])assert.equal(view(key).thankYou,text)
  assert(!view(other.join).thankYou)
  assert.deepEqual(act('tree',{key:join}),{ornaments:['star','star']})
  assert.equal(view(owner).count,2)
  hidden()
 }
 act('thanks',{key:recipient,remove:true})
 assert(!view(join).thankYou)
 write(recipient,'One shared reply')
 act('destroy',{key:owner})
 assert.throws(()=>view(recipient),e=>e.status===404)
 assert.equal(db.prepare('SELECT COUNT(*) n FROM thanks').get().n,0)
 console.log('PASS one shared thank-you, role and date checks, edit, removal, isolation and cleanup')
}finally{Date.now=clock;db.close()}

// Only private deployments can create a test tree. Neither an early gift view
// nor a contributor visit closes signing. Only a successful claim does.
{
 const db=new DatabaseSync(':memory:')
 const sql={exec(q,...args){
  if(q.startsWith('CREATE TABLE'))return db.exec(q)
  const rows=db.prepare(q).all(...args)
  return {toArray:()=>rows}
 }}
 const ordinary=storage(sql),act=storage(sql,{allowImmediate:true})
 const data={zone:'UTC',sender:'Sam',name:'June',immediate:true,request:'1'.repeat(48)}
 assert.throws(()=>ordinary('create',data),e=>e.status===400)
 const tree=act('create',data),{owner,join,gift}=tree,secret='2'.repeat(48)
 assert.deepEqual(act('create',data),tree)
 assert.throws(()=>act('create',{...data,immediate:false}),e=>e.status===409)
 const view=key=>act('view',{key})
 const real=act('create',{...data,request:'3'.repeat(48),immediate:false})
 assert.throws(()=>act('claim',{key:real.gift,secret,immediate:true}),e=>e.status===404)
 assert.throws(()=>act('claim',{key:gift,secret}),e=>e.status===409)
 const note={key:join,id:'a'.repeat(48),from:'Friend',text:'Only June',type:'A wish',ornament:'star'}
 act('add',note)
 assert.equal(view(gift).claimed,false)
 act('add',{...note,id:'b'.repeat(48)})
 act('update',{...note,key:note.id,text:'Changed'})
 for(const key of [owner,join,gift,note.id]){
  assert.equal(view(key).immediate,true)
  assert(!view(key).notes)
  assert.throws(()=>act('thanks',{key,text:'Early'}),e=>e.status===404)
 }
 assert(!view(join).claimed)
 act('claim',{key:gift,secret})
 assert(view(join).claimed)
 assert.deepEqual(view(secret).notes.map(n=>n.text),['Changed','Only June'])
 assert.throws(()=>act('claim',{key:gift,secret:'f'.repeat(48)}),e=>e.status===409)
 assert.throws(()=>act('add',{...note,id:'c'.repeat(48)}),e=>e.status===409)
 assert.throws(()=>act('update',{...note,key:note.id}),e=>e.status===409)
 act('thanks',{key:secret,text:'Thanks everyone!'})
 assert.equal(view(join).thankYou,'Thanks everyone!')
 assert(!view(real.join).thankYou)
 act('destroy',{key:owner})
 assert.throws(()=>view(secret),e=>e.status===404)
 db.close()
 console.log('PASS private immediate creation, retry, claim closes signing, two wishes, recipient-only thanks, normal embargo')
}
