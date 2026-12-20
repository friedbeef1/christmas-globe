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
const rename=(key,group,previousGroup='Class of 96')=>act('renameGroup',{key,group,previousGroup})
for(const key of [join,gift,note.id,id(80)])assert.throws(()=>rename(key,'Other'),{status:404})
for(const bad of [undefined,null,42,'x'.repeat(25),'Bad\nName'])assert.throws(()=>rename(owner,bad),{status:400})
rename(owner,' Class of 97 ')
assert.throws(()=>rename(owner,'Stale'),{status:409})
for(const key of [owner,join,gift,note.id,id(80)]){
 assert.equal(view(key).group,'Class of 97')
 assert.equal(view(key).name,'June')
}
assert.equal(view(id(80)).notes[0].text,'School days')
rename(owner,'','Class of 97')
assert.equal(view(join).group,'')
rename(id(1),'Family','')
assert.equal(view(id(3)).group,'Family')
db.close()
console.log('PASS legacy gift, repeat migration, group validation, creation retry and owner-only rename after claim and original links')
