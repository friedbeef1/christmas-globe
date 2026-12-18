// In-memory storage and fake egress only.
const esbuild=require('esbuild'),assert=require('node:assert/strict'),{Miniflare,Response}=require('miniflare')
const calls=[]
const script=esbuild.buildSync({stdin:{contents:`
 import worker,{ChristmasGifts as WorkerClass} from './worker.mjs'
 export class ChristmasGifts extends WorkerClass {
  probe(){return this.ctx.storage.sql.exec("SELECT start, action, total FROM totals").toArray()}
  async rollover(){this.ctx.storage.sql.exec("UPDATE totals SET start=start-86400000");await this.alarm()}
 }
 export default {async fetch(req,env,ctx){
  let path=new URL(req.url).pathname
  if(path==='/probe'||path==='/rollover'){
   const stub=env.GIFTS.getByName('globe-totals-v1')
   if(path==='/rollover')await stub.rollover()
   return Response.json(await stub.probe())
  }
  return worker.fetch(req,{...env,WRITES:{limit:async()=>({success:true})}},ctx)
 }}
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',external:['cloudflare:workers'],loader:{'.html':'text'}}).outputFiles[0].text
const mf=new Miniflare(require('miniflare').convertV4MiniflareOptions({script,modules:true,compatibilityDate:'2026-09-01',compatibilityFlags:['nodejs_compat'],durableObjects:{GIFTS:{className:'ChristmasGifts',useSQLite:true}},bindings:{SITE_ORIGIN:'https://counts.example',GLOBE_GA4:'G-EXAMPLE000:'+'Z'.repeat(32),REVISION:'local'},outboundService:async req=>{
 calls.push({body:await req.text(),headers:Object.fromEntries(req.headers)})
 return new Response(null,{status:204})
}}))
;(async()=>{
 const origin='https://counts.example'
 const go=(path,opts)=>mf.dispatchFetch(origin+path,opts)
 try{
  for(const action of ['home_views','home_views','recipient_opens']){
   const res=await go('/api/count/'+action,{method:'POST',headers:{origin,cookie:'name=canary',referer:origin+'/#canary','user-agent':'canary','cf-connecting-ip':'192.0.2.7'}})
   assert.equal(res.status,204)
  }
  for(const opts of [{headers:{origin,dnt:'1'}},{headers:{origin,'sec-gpc':'1'}},{headers:{origin},body:'canary'}]){
   assert.equal((await go('/api/count/trees_created',{...opts,method:'POST'})).status,403)
  }
  await new Promise(resolve=>setTimeout(resolve,500))
  const rows=await (await go('/probe')).json()
  assert.equal(rows.length,2)
  assert.equal(calls.length,0)
  const left=await (await go('/rollover')).json();assert.deepEqual(left,[])
  assert.equal(calls.length,1)
  assert(!/canary|192\.0\.2\.7/i.test(JSON.stringify(calls)))
  const body=JSON.parse(calls[0].body)
  assert.equal(body.events[0].params.home_views,2)
  assert.equal(body.events[0].params.recipient_opens,1)
  console.log('PASS Worker entry, SQLite Durable Object, opt-outs, alarm rollover, mock egress, no forwarded headers and successful cleanup')
 }finally{await mf.dispose()}
})().catch(e=>{console.error(e.message.slice(0,180));process.exitCode=1})
