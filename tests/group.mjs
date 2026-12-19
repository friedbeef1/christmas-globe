import {storage} from '../service.mjs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
const sql={exec(q,...args){
 if(q.startsWith('CREATE TABLE'))return db.exec(q)
 const rows=db.prepare(q).all(...args)
 return {toArray:()=>rows}
}}
const id=n=>String(n).padStart(48,'0')
const before=Date.UTC(2026,11,15),after=Date.UTC(2026,11,25)
Date.now=()=>before
// The previous schema and an already issued pair of links.
db.exec("CREATE TABLE gifts(owner TEXT PRIMARY KEY,invite TEXT UNIQUE,gift TEXT UNIQUE,uid TEXT,name TEXT,opens INTEGER,zone TEXT,sender TEXT NOT NULL DEFAULT '')")
db.prepare('INSERT INTO gifts VALUES(?,?,?,?,?,?,?,?)').run(id(1),id(2),id(3),id(4),'June',after,'UTC','James')
let act=storage(sql)
const view=key=>act('view',{key})
assert.equal(view(id(1)).group,'')
const data={sender:'James',name:'June',zone:'UTC',group:' Class of 96 ',request:id(5)}
const {owner,join,gift}=act('create',data)
assert.equal(view(owner).group,'Class of 96')
assert.equal(act('create',data).owner,owner)
assert.throws(()=>act('create',{...data,group:'Other'}),e=>e.status===409)
for(const group of [123,'X'.repeat(25),{}])assert.throws(()=>act('create',{...data,group}),e=>e.status===400)
const note={id:id(6),from:'Liz',text:'Remember the class play?',type:'Memory',group:'Replacement'}
act('add',{...note,key:join})
act('update',{...note,key:note.id,text:'School days'})
act=storage(sql)
for(const key of [owner,join,gift,note.id])assert.equal(view(key).group,'Class of 96')
assert(!view(gift).notes)
Date.now=()=>after
assert.equal(view(id(3)).group,'')
assert.equal(view(gift).group,'Class of 96')
act('claim',{key:gift,secret:id(80)})
assert.equal(view(id(80)).notes[0].text,'School days')
db.close()
console.log('PASS legacy gift, repeat migration, group validation, creation retry and fixed title in all roles')
