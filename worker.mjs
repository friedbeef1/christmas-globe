import {allowed,configured,namespace,totals} from './totals.mjs'
import {DurableObject} from 'cloudflare:workers'
import {inbox,validReport} from './reports.mjs'
import {storage} from './service.mjs'
import globe from './public/index.html'
import previews from './public/previews.mjs'
import preview from './previews.cjs'
const defaultMeta=preview.meta('globe')
const headers={
 'Cache-Control':'no-store, private','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
 'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
}
const json=(value,status=200,more={})=>Response.json(value,{status,headers:{...headers,...more}})
const denied=()=>json({error:'Please use the Little Lights website.'},403)
export class ChristmasGifts extends DurableObject {
 constructor(ctx,env){super(ctx,env);this.opts={requireEncryption:true}}
 get reports(){return this.incoming??=inbox(this.ctx.storage)}
 async feedback(op,data){return this.reports.submit(op,data)}
 get counters(){return this.aggregate??=totals(this.ctx.storage,this.env.GLOBE_GA4)}
 async increment(action){await this.counters.increment(action)}
 async alarm(){
  if(this.ctx.id.equals(this.env.GIFTS.idFromName(namespace)))return this.counters.flush()
  await this.reports.alarm()
 }
 handle(op,data){
  this.act??=storage(this.ctx.storage.sql,this.opts)
  try{return {ok:true,result:this.ctx.storage.transactionSync(()=>this.act(op,data))}}
  catch(e){return {ok:false,status:e.status||500,message:e.status?e.message:'Unable to load or save your gift. Please try again.'}}
 }
}
async function handler(request,env,ctx){
 const u=new URL(request.url)
 const method=request.method
 const local=u.hostname==='127.0.0.1'&&!env.REVISION
 if(!local&&u.origin!==env.SITE_ORIGIN)return denied()
 if(method==='GET'&&u.pathname==='/version')return json({revision:env.REVISION||'local'})
 if(method==='GET'||method==='HEAD'){
  const art=u.pathname.match(/^\/share\/(globe|invite|open)-[12]\.jpg$/)
  if(art)return new Response(method==='HEAD'?null:Uint8Array.from(atob(previews[art[1]]),c=>c.charCodeAt(0)),{
   headers:{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=604800','X-Content-Type-Options':'nosniff'}})
  if(u.pathname==='/'){
   const kind=u.searchParams.has('invite')?'invite':u.searchParams.has('open')?'open':'globe'
   const html=kind==='globe'?globe:globe.replace(defaultMeta,()=>preview.meta(kind))
   const body=html.replaceAll('https://christmas.anyinkling.com/share/',u.origin+'/share/')
   return new Response(method==='HEAD'?null:body,{headers:{...headers,'Content-Type':'text/html;charset=utf-8','X-Christmas-Revision':env.REVISION||'local'}})
  }
 }
 if(u.pathname.startsWith('/api/count/')){
  if(!await allowed(request,u))return denied()
  if(!local&&configured(env.GLOBE_GA4)){
   const action=u.pathname.slice('/api/count/'.length)
   ctx.waitUntil((async()=>{
    const limit=await env.WRITES.limit({key:'counts:'+request.headers.get('CF-Connecting-IP')})
    if(limit.success)await env.GIFTS.getByName(namespace).increment(action)
   })().catch(()=>{}))
  }
  return new Response(null,{status:204,headers})
 }
 const op=u.pathname.match(/^\/api\/(report|report-status|view|claim|thanks|tree|sharedList|signers|review|requireApproval|approvalSummary|disableApproval|approve|moderate|schedule|release|renameGroup|gather|resolve|create|add|update|withdraw|destroy)$/)?.[1]
 if(!op)return json({error:'Page unavailable.'},404)
 if(method!=='POST'||request.headers.get('origin')!==u.origin||request.headers.get('content-type')!=='application/json')return denied()
 if(!request.body||Number(request.headers.get('content-length'))>16384)return json({error:'This entry is too large. Please send only your name, ornament and wish.'},413)
 let data
 try{
  const input=request.body.getReader(),chunks=[]
  let size=0
  while(true){
   const {value,done}=await input.read()
   if(done)break
   size+=value.byteLength
   if(size>16384){await input.cancel();return json({error:'This entry is too large. Please send only your name, ornament and wish.'},413)}
   chunks.push(value)
  }
  data=JSON.parse(await new Blob(chunks).text())
 }catch{return json({error:'Invalid request.'},400)}
 if(!data||typeof data!=='object'||Array.isArray(data))return denied()
 if(op!=='view'&&op!=='tree'&&op!=='sharedList'&&op!=='signers'&&op!=='review'&&op!=='schedule'){
  const limit=await env.WRITES.limit({key:request.headers.get('CF-Connecting-IP')||'local'})
  if(!limit.success)return json({...(op==='report'?{state:'rejected'}:{}),error:'Please wait a minute before saving again.'},429,{'Retry-After':'60'})
 }
 if(op==='report'||op==='report-status'){
  if(!validReport(op,data))return json({state:'rejected'},400)
  const result=await env.GIFTS.getByName('globe-reports-v1').feedback(op,data)
  return json(result.body,result.status)
 }
 const result=await env.GIFTS.getByName('globe-gifts-v1').handle(op,data)
 return result.ok?json(result.result):json({error:result.message},result.status)
}
export default {async fetch(request,env,ctx){
 try{return await handler(request,env,ctx)}catch{return json({error:'Temporary interruption. Please try again.'},503)}
}}
