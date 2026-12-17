const {reportHandler}=require('../reports.mjs')
const {DatabaseSync}=require('node:sqlite'),assert=require('node:assert/strict')
const db=new DatabaseSync(':memory:')
const store={sql:{exec(q,...a){
 const query=db.prepare(q)
 if(q.startsWith('SELECT')){const rows=query.all(...a);return {toArray:()=>rows}}
 query.run(...a)
}},transactionSync(fn){
 db.exec('BEGIN')
 try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}
}}
const payload=()=>({id:crypto.randomUUID(),text:'A synthetic report'})
;(async()=>{
 const one=payload()
 let calls=0,finish
 const deliver=async({id})=>{calls++;await new Promise(resolve=>finish=resolve);return {id,state:'delivered'}}
 const handle=reportHandler(store,deliver)
 const send=x=>handle('report',x)
 for(const bad of [null,{},[],{...one,text:' '},{...one,text:'x'.repeat(1201)},{...one,id:'bad'},{...one,text:'#'+ 'a'.repeat(48)},{...one,text:'https://example.org/test'},{...one,attachment:'x'},{...one,to:'test'},{...one,owner:'x'}])
  assert.equal((await send(bad)).status,400)
 assert.equal((await handle('report-status',one)).status,400)
 assert.equal(calls,0)
 const request=send(one)
 assert.equal((await send(one)).body.state,'pending')
 assert.equal((await send({...one,text:'changed'})).status,409)
 assert.equal(calls,1);finish()
 assert.deepEqual((await request).body,{id:one.id,state:'delivered'})
 const again=reportHandler(store,deliver)
 assert.equal((await again('report-status',{id:one.id})).body.state,'delivered')
 assert.equal((await again('report',one)).body.state,'delivered')
 assert.equal(calls,1)
 assert(!JSON.stringify(db.prepare('SELECT * FROM report_receipts').all()).includes(one.text))
 const lost=payload()
 let attempts=0
 const uncertain=reportHandler(store,async()=>{attempts++;throw Error()})
 assert.equal((await uncertain('report',lost)).body.state,'unknown')
 assert.equal((await uncertain('report',lost)).body.state,'unknown')
 assert.equal(attempts,1)
 assert.equal((await reportHandler(store,null)('report',payload())).status,503)
 const wrong=reportHandler(store,async()=>({id:'wrong',state:'delivered'}))
 assert.equal((await wrong('report',payload())).body.state,'unknown')
 const done=reportHandler(store,async({id})=>({id,state:'delivered'}))
 for(let n=0;n<7;n++)assert.equal((await done('report',payload())).body.state,'delivered')
 assert.equal((await done('report',payload())).status,429)
 console.log('PASS report validation, atomic duplicate suppression, restart, status, unknown response, unavailable destination and throttling')
})().catch(e=>{console.error(e);process.exitCode=1})
