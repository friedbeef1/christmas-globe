// Fetch only the local Worker. No account, messaging client or real tree.
const assert=require('node:assert/strict'),fs=require('node:fs')
const base='http://127.0.0.1:7897'
;(async()=>{
 const original=fs.readFileSync('public/index.html','utf8')
 for(const [query,kind] of [['','globe'],['?invite','invite'],['?open','open'],['?unknown=privateCanary','globe'],['?open&other=privateCanary','open']]){
  const page=await fetch(base+'/'+query+'#privateCanary',{headers:{'user-agent':'WhatsApp/2.0'}})
  assert.equal(page.status,200)
  const html=await page.text()
  assert(!html.includes('privateCanary'))
  const head=html.slice(0,3000)
  const matches=[...head.matchAll(/property="og:image" content="([^"]+)"/g)]
  assert(head.includes('property="og:site_name" content="Little Lights"'))
  assert(head.includes('<title>Little Lights</title>'))
  assert.equal(matches.length,1)
  const path='/share/'+kind+'-2.jpg'
  assert.equal(matches[0][1],base+path)
  assert(head.includes('name="twitter:image" content="'+matches[0][1]+'"'))
  assert.equal(html.slice(html.indexOf('<link rel="icon"'))===original.slice(original.indexOf('<link rel="icon"')),true)
  const res=await fetch(base+path)
  assert.equal(res.status,200)
  const bytes=Buffer.from(await res.arrayBuffer())
  assert(bytes.length<300000&&bytes.equals(fs.readFileSync('assets/design/share-'+kind+'.jpg')))
  const tag=bytes.indexOf(Buffer.from([0xff,0xc0]))
  assert(tag>0&&bytes.readUInt16BE(tag+5)===630&&bytes.readUInt16BE(tag+7)===1200)
  const check=await fetch(base+path,{method:'HEAD'})
  assert.equal(check.headers.get('content-type'),'image/jpeg')
  assert.equal(await check.text(),'')
 }
 assert.equal((await fetch(base+'/share/privateCanary.jpg')).status,404)
 console.log('PASS fixed share artwork, metadata, sizes, unchanged application and no private reflection')
})()
