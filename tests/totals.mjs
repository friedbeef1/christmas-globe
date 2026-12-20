import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {allowed,configured,totals,deliver} from '../totals.mjs'
import {actions,count,setSharing} from '../web/counts.mjs'
const host='https://christmas.anyinkling.com'
const secret='CANARY_NEVER_FORWARD',token='G-EXAMPLE000:'+'X'.repeat(36)
const makeRequest=(path,options={})=>{
 const u=new URL(host+'/api/count/'+path)
 return allowed(new Request(u,{method:'POST',headers:{origin:host},...options}),u)
}
for(const a of actions)assert(await makeRequest(a))
for(const a of ['report','constructor','__proto__','home_views?note='+secret,'wishes_added/'+secret,'','sample_opens ' +secret])assert(!await makeRequest(a))
for(const opts of [{body:secret},{headers:{origin:'https://elsewhere.example'}},{method:'GET'},
 {headers:{origin:host,dnt:'1'}},{headers:{origin:host,'sec-gpc':'1'}}])assert(!await makeRequest('home_views',opts))
assert(await makeRequest('home_views',{headers:{origin:host,'content-length':'0'},body:''}))
assert(!await makeRequest('home_views',{headers:{origin:host,'content-length':'0'},body:secret}))
assert(!configured('G-invalid:'+'X'.repeat(32)))
const seen=[]
globalThis.location={origin:host,hash:secret}
globalThis.fetch=async (...args)=>{seen.push(args);throw Error('offline')}
Object.defineProperty(globalThis,'localStorage',{value:null,writable:true,configurable:true})
count('home_views');assert.equal(seen.length,0)
const memo=new Map()
globalThis.localStorage={getItem:k=>memo.get(k)??null,setItem:(k,v)=>memo.set(k,v),removeItem:k=>memo.delete(k)}
count('home_views');assert.equal(seen.splice(0).length,1,'public actions count by default')
assert.equal(memo.size,0)
const writable=localStorage.setItem
localStorage.setItem=()=>{throw Error('quota')}
assert.equal(setSharing(false),false)
count('home_views');assert.equal(seen.length,0)
localStorage.setItem=writable
assert(setSharing(true))
assert.equal(setSharing(false),false)
count('sample_opens');assert.equal(seen.length,0)
assert(setSharing(true))
count('home_views');count(secret);count('home_views?key='+secret)
Object.defineProperty(navigator,'globalPrivacyControl',{value:true,configurable:true})
count('sample_opens')
Object.defineProperty(navigator,'globalPrivacyControl',{value:false})
Object.defineProperty(navigator,'doNotTrack',{value:'1',configurable:true})
count('sample_opens')
Object.defineProperty(navigator,'doNotTrack',{value:'0'})
location.origin='https://elsewhere.example'
count('sample_opens')
assert.deepEqual(seen,[['/api/count/home_views',{method:'POST',mode:'same-origin',credentials:'omit',
 referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',keepalive:true}]])
const day=86400000, start=Date.parse('2026-12-24T16:00Z')
let now=start-100,alarm=null,ok=false
const db=new DatabaseSync(':memory:')
const store={sql:{exec(q,...args){
 const r=db.prepare(q).all(...args)
 return {toArray:()=>r}
}},getAlarm:async()=>alarm,setAlarm:async a=>{alarm=a}}
const calls=[]
const post=async (url,req)=>{
 assert.equal(url,'https://www.google-analytics.com/mp/collect?measurement_id=G-EXAMPLE000&api_secret='+'X'.repeat(36)+'')
 assert.deepEqual(req.headers,{'Content-Type':'application/json'})
 assert.equal(req.redirect,'manual')
 assert(!req.body.includes(secret))
 calls.push(JSON.parse(req.body))
 return {ok}
}
const sink=totals(store,token,()=>now,post)
await totals(store,undefined,()=>now,post).increment('home_views')
await sink.increment(secret)
assert.equal(alarm,null)
for(const action of actions)await sink.increment(action)
await sink.increment('home_views')
assert.equal(alarm,start+300000)
assert.equal(calls.length,0)
now=start+300000;alarm=null
await sink.increment('trees_created')
await sink.flush()
assert.equal(alarm,now+3600000)
assert.equal(calls.length,1)
assert.deepEqual(calls[0],{
 client_id:'1.'+Math.floor((start-day+28800000)/day),timestamp_micros:Date.parse('2026-12-24T04:00:00.000Z')*1000,
 consent:{ad_user_data:'DENIED',ad_personalization:'DENIED'},
 events:[{name:'globe_daily',params:{home_views:2,sample_opens:1,
 trees_created:1,wishes_added:1,recipient_opens:1,recipient_creations:1,
 whatsapp_invites:1,whatsapp_trees:1,whatsapp_app:1,whatsapp_thanks:1,invitation_opens:1,wish_starts:1,contributor_taps:1,contributor_creations:1,first_wishes:1,group_creations:1}}]})
now=alarm;alarm=null;ok=true
await sink.flush()
assert.deepEqual(calls[0],calls[1])
assert.equal(alarm,start+day+300000)
now=alarm;alarm=null
await sink.flush()
assert.equal(calls[2].events[0].params.trees_created,1)
assert.equal(calls[2].events[0].params.home_views,0)
assert.equal(alarm,null)
assert(!await deliver(token,start,[{action:'home_views',total:secret}],post))
assert(!await deliver(token,start+10,[],post))
await deliver(token,start,[{action:secret,total:1}],post,true)
assert.equal(calls.length,4)
assert.equal(calls[3].events[0].name,'globe_qa_daily')
assert.equal(calls[3].events[0].params.home_views,0)
assert(!('timestamp_micros' in calls[3]))
await sink.increment('sample_opens')
now+=9*day;alarm=null;await sink.flush()
assert.equal(calls.length,4)
assert.equal(db.prepare('SELECT count(*) AS n FROM totals').get().n,0)
console.log('PASS private values rejected, browser opt-outs, fixed egress, daily rollover, offline retry, expiry and synthetic isolation')
