// This store runs in its own Durable Object, never in the gifts database.
// No tree keys, free text, IP addresses or contact details in the receipt log.
import {createHash} from 'node:crypto'
const digest=s=>createHash('sha256').update(s).digest('hex')
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const reject=status=>({status,body:{state:'rejected'}})
export function validReport(op,data){
 if(!data||typeof data!=='object'||Array.isArray(data)||typeof data.id!=='string'||!uuid.test(data.id))return false
 if(op==='report-status')return Object.keys(data).length===1
 const t=data.text
 return op==='report'&&Object.keys(data).length===2&&typeof t==='string'&&t.length<=1200&&!!t.trim()&&
  !/https?:\/\/|(?:^|\s)www\.|[a-f0-9]{48}|s[A-Za-z0-9_-]{32}|#reminder-|[\0-\x08\x0b\x0c\x0e-\x1f\x7f]/i.test(t)
}
export function reportHandler(store,deliver){
 const db=store.sql
 const run=(q,...a)=>db.exec(q,...a)
 run('CREATE TABLE IF NOT EXISTS report_receipts (id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, created INTEGER NOT NULL, state TEXT NOT NULL)')
 run('CREATE INDEX IF NOT EXISTS receipt_time ON report_receipts(created)')
 function reserve(id,fingerprint,now){
  const row=run('SELECT fingerprint,state,created FROM report_receipts WHERE id=?',id).toArray()[0]
  if(row){
   if(fingerprint&&row.fingerprint!==fingerprint)return 'conflict'
   if(row.state==='pending'&&row.created<now-60000)return 'unknown'
   if(row.state!=='failed'||!fingerprint)return row.state
  }
  if(!fingerprint)return 'unknown'
  if(!deliver)return 'unavailable'
  run('DELETE FROM report_receipts WHERE created<?',now-30*86400000)
  if(run('SELECT COUNT(*) AS n FROM report_receipts WHERE created>=?',now-60000).toArray()[0].n>=10)return 'limited'
  run("INSERT OR REPLACE INTO report_receipts VALUES (?,?,?,'pending')",id,fingerprint,now)
  return 'new'
 }
 return async(op,data)=>{
  if(!validReport(op,data))return reject(400)
  const {id,text}=data
  const key=digest(id)
  const state=store.transactionSync(()=>reserve(key,text?digest(id+text):null,Date.now()))
  if(state==='conflict')return reject(409)
  if(state==='unavailable')return reject(503)
  if(state==='limited')return reject(429)
  if(state!=='new')return {status:200,body:{id,state}}
  let result='unknown'
  try{
   const receipt=await deliver({id,text})
   if(receipt?.id===id&&['failed','delivered','pending'].includes(receipt.state))result=receipt.state
  }catch{}
  run('UPDATE report_receipts SET state=? WHERE id=?',result,key)
  return {status:200,body:{id,state:result}}
 }
}

// Only the dedicated report object invokes this. No HTTP path can list or read
// the inbox. Cloudflare administrators use Data Studio for this object by name.
const day=86400000
export function inbox(store){
 const run=(q,...a)=>store.sql.exec(q,...a)
 run('CREATE TABLE IF NOT EXISTS christmas_inbox (receipt TEXT PRIMARY KEY, received_utc TEXT NOT NULL, message TEXT NOT NULL, fingerprint TEXT NOT NULL)')
 run('CREATE INDEX IF NOT EXISTS inbox_time ON christmas_inbox(received_utc)')
 async function schedule(){
  if(await store.getAlarm()===null)await store.setAlarm(Date.now()+day)
 }
 function prune(){
  run('DELETE FROM christmas_inbox WHERE received_utc<=?',new Date(Date.now()-30*day).toISOString())
 }
 return {
  async alarm(){
   prune()
   if(run('SELECT 1 FROM christmas_inbox LIMIT 1').toArray().length)await store.setAlarm(Date.now()+day)
  },
  async submit(op,data){
   if(!validReport(op,data))return reject(400)
   const {id,text}=data,receipt=digest(id)
   if(op==='report')await schedule()
   return store.transactionSync(()=>{
    const saved=()=>run('SELECT fingerprint FROM christmas_inbox WHERE receipt=?',receipt).toArray()[0]
    const row=saved()
    const response=state=>({status:200,body:{id,state}})
    if(op==='report-status')return response(row?'delivered':'unknown')
    const fingerprint=digest(id+text)
    if(row)return row.fingerprint===fingerprint?response('delivered'):reject(409)
    const recent=new Date(Date.now()-60000).toISOString()
    if(run('SELECT COUNT(*) AS n FROM christmas_inbox WHERE received_utc>=?',recent).toArray()[0].n>=10)return reject(429)
    run('INSERT INTO christmas_inbox VALUES (?,?,?,?)',receipt,new Date().toISOString(),text,fingerprint)
    if(saved()?.fingerprint!==fingerprint)throw Error('Inbox receipt could not be confirmed')
    return response('delivered')
   })
  }
 }
}
