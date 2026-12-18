import {actions} from './web/counts.mjs'

export const namespace='globe-totals-v1'
const day=86400000,offset=8*3600000
const midnight=now=>Math.floor((now+offset)/day)*day-offset
export const configured=token=>typeof token==='string'&&/^G-[A-Z0-9]{10}:[A-Za-z0-9_-]{16,128}$/.test(token)
export async function allowed(request,url){
 const valid=request.method==='POST'&&request.headers.get('origin')===url.origin&&
  !url.search&&request.headers.get('dnt')!=='1'&&request.headers.get('sec-gpc')!=='1'&&
  actions.some(action=>url.pathname==='/api/count/'+action)
 if(!valid)return false
 if(!request.body)return true
 // Cloudflare represents an empty POST as a readable zero-byte stream.
 if(request.headers.get('content-length')!=='0')return false
 const reader=request.body.getReader()
 try{return (await reader.read()).done===true}finally{reader.releaseLock()}
}
// Build the entire outbound request here. Never pass a browser request, headers,
// input object, visitor ID, individual timestamp, or arbitrary property to Analytics.
export async function deliver(token,start,rows,send=fetch,synthetic=false){
 if(!configured(token)||!Number.isSafeInteger(start)||start!==midnight(start))return false
 const [stream,secret]=token.split(':')
 const properties={}
 for(const action of actions){
  const total=rows.find(row=>row.action===action)?.total??0
  if(!Number.isSafeInteger(total)||total<0)return false
  properties[action]=total
 }
 // A synthetic client value represents a whole reporting day, never a visitor.
 const batch=Math.floor((start+offset)/day)
 const body=JSON.stringify({client_id:(synthetic?'2.':'1.')+batch,
   ...(synthetic?{}:{timestamp_micros:(start+day/2)*1000}),
   consent:{ad_user_data:'DENIED',ad_personalization:'DENIED'},
   events:[{name:synthetic?'globe_qa_daily':'globe_daily',params:properties}]})
 const target='https://www.google-analytics.com/mp/collect?measurement_id='+stream+'&api_secret='+secret
 try{
  const reply=await send(target,{method:'POST',redirect:'manual',
   headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(10000)})
  return reply.ok
 }catch{return false}
}
export function totals(store,token,now=Date.now,send=fetch){
 const sql=store.sql
 sql.exec('CREATE TABLE IF NOT EXISTS totals (start INTEGER, action TEXT, total INTEGER NOT NULL, PRIMARY KEY(start,action))')
 async function schedule(at){
  const current=await store.getAlarm()
  if(current===null||current>at)await store.setAlarm(at)
 }
 return {
  async increment(action){
   if(!configured(token)||!actions.includes(action))return
   const start=midnight(now())
   sql.exec('INSERT INTO totals VALUES (?,?,1) ON CONFLICT(start,action) DO UPDATE SET total=total+1',start,action)
   await schedule(start+day+300000)
  },
  async flush(){
   const today=midnight(now())
   if(!configured(token))return
   // Never let GA4 attribute an expired batch to an incorrect reporting day.
   sql.exec('DELETE FROM totals WHERE start < ?',now()-3*day-day/2+60000)
   const rows=sql.exec('SELECT start,action,total FROM totals WHERE start < ? ORDER BY start',today).toArray()
   for(const start of new Set(rows.map(r=>r.start))){
    if(!await deliver(token,start,rows.filter(r=>r.start===start),send)){
     await schedule(now()+3600000)
     return
    }
    sql.exec('DELETE FROM totals WHERE start = ?',start)
   }
   if(sql.exec('SELECT start FROM totals LIMIT 1').toArray().length)await schedule(today+day+300000)
  }
 }
}
