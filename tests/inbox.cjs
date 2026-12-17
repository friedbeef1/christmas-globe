const assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite')
const {inbox}=require('../reports.mjs')
const db=new DatabaseSync(':memory:')
let alarm=null
const store={
 sql:{exec(q,...args){const rows=db.prepare(q).all(...args);return {toArray:()=>rows}}},
 transactionSync(fn){db.exec('BEGIN');try{const v=fn();db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}},
 getAlarm:async()=>alarm,setAlarm:async at=>{alarm=at}
}
;(async()=>{
 const b=inbox(store)
 const data={id:crypto.randomUUID(),text:'Local example'}
 const send=x=>b.submit('report',x)
 const read=()=>db.prepare('SELECT message FROM christmas_inbox').all().map(r=>r.message)
 for(const bad of [{...data,tree:'private'},{...data,text:'https://example.com'},{...data,text:'#'+'a'.repeat(48)},{...data,text:' '}])assert.equal((await send(bad)).status,400)
 assert.deepEqual(read(),[])
 const results=await Promise.all([send(data),send(data)])
 for(const result of results)assert.deepEqual(result.body,{id:data.id,state:'delivered'})
 assert.equal((await send({...data,text:'conflict'})).status,409)
 const again=inbox(store),status=()=>again.submit('report-status',{id:data.id})
 assert.deepEqual((await status()).body,{id:data.id,state:'delivered'})
 assert.deepEqual(read(),[data.text])
 assert(alarm>Date.now())
 for(let i=1;i<10;i++)await send({...data,id:crypto.randomUUID()})
 assert.equal((await send({...data,id:crypto.randomUUID()})).status,429)
 db.exec("UPDATE christmas_inbox SET received_utc='2000-01-01T00:00:00.000Z'")
 await again.alarm()
 assert.deepEqual(read(),[])
 assert.equal((await status()).body.state,'unknown')
 assert.deepEqual(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name),['christmas_inbox'])
 console.log('PASS dedicated inbox, private payload, actual SQL read-back, retry, restart, throttle and scheduled deletion')
})().finally(()=>db.close())
