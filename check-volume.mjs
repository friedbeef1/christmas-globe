import {storage} from './service.mjs'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
const act=storage({exec:(q,...a)=>{if(q.startsWith("CREATE TABLE"))return db.exec(q);const rows=db.prepare(q).all(...a);return {toArray:()=>rows}}})
Date.now=()=>Date.UTC(2026,11,15)
const {owner,join,gift}=act('create',{name:'Sample',sender:'Test',zone:'UTC'})
db.exec('BEGIN')
for(let i=1;i<=20000;i++)act('add',{key:join,id:randomBytes(24).toString('hex'),from:'Guest '+i,text:'Note '+i,type:'Memory',ornament:'star'})
db.exec('COMMIT')
assert.equal(act('view',{key:owner}).count,20000)
assert.equal(act('view',{key:gift}).notes,undefined)
let start=0,total=0
do{
 const page=act('signers',{key:owner,start})
 assert.equal(page.names[0],'Guest '+(total+1))
 total+=page.names.length
 start=page.next
}while(start)
assert.equal(total,20000)
Date.now=()=>Date.UTC(2026,11,25)
const secret=randomBytes(24).toString('hex')
act('claim',{key:gift,secret})
let after=0,last,refs=new Set(),pages=0
do{
 const page=act('view',{key:secret,after})
 for(const row of page.notes){assert.equal(row.ornament,'star');refs.add(row.ref)}
 last=page.notes.at(-1)
 after=page.next
 pages++
}while(after)
assert.equal(refs.size,20000)
assert.equal(act('view',{key:secret,...last}).note.text,'Note 20000')
db.close()
console.log('PASS generated service code using in-memory SQLite, 20,000 unique wishes in',pages,'pages and final text')
