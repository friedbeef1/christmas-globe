// Little Lights. Legacy v1 protocol identifiers below must remain byte-identical for existing trees. This file runs unchanged in the page.
globalThis.WishLock = (() => {
 const subtle=crypto.subtle, curve={name:'ECDH',namedCurve:'P-256'}
 const bytes=s=>new TextEncoder().encode(s)
 const random=n=>crypto.getRandomValues(new Uint8Array(n))
 const encode=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 const decode=s=>{
  const u=Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  if(encode(u)!==s)invalid()
  return u
 }
 function invalid(){throw Object.assign(Error('Use the complete original link, including everything after #. Ask the sender for a fresh copy if needed.'),{linkError:true})}
 const fingerprint=async(pub,priv)=>encode(await subtle.digest('SHA-256',bytes(pub+'.'+priv)))
 async function generate(){
  const pair=await subtle.generateKey(curve,true,['deriveBits'])
  const pub=encode(await subtle.exportKey('raw',pair.publicKey))
  const priv=encode(await subtle.exportKey('pkcs8',pair.privateKey))
  return {pub,priv,proof:await fingerprint(pub,priv)}
 }
 const editKey=()=>encode(random(32))
 async function wrappingKey(priv,pub,salt){
  const local=await subtle.importKey('pkcs8',decode(priv),curve,false,['deriveBits'])
  const peer=await subtle.importKey('raw',decode(pub),curve,false,[])
  const shared=await subtle.deriveBits({name:'ECDH',public:peer},local,256)
  const base=await subtle.importKey('raw',shared,'HKDF',false,['deriveKey'])
  return subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:decode(salt),info:bytes('Christmas Globe wish v1')},
   base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 const aes=raw=>subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
 const aad=(pub,n)=>bytes(JSON.stringify([pub,n.from.trim(),n.type.trim(),n.ornament]))
 async function encrypt(key,plain,additionalData){
  const iv=random(12)
  const sealed=await subtle.encrypt({name:'AES-GCM',iv,additionalData},key,plain)
  return encode([...iv,...new Uint8Array(sealed)])
 }
 function decrypt(key,s,additionalData){
  const raw=decode(s)
  return subtle.decrypt({name:'AES-GCM',iv:raw.slice(0,12),additionalData},key,raw.slice(12))
 }
 // Domain-separated keys. A reader of a shared revision never learns the
 // writer's edit secret or the key for a later private revision.
 async function derive(raw,salt,label){
  const base=await subtle.importKey('raw',raw,'HKDF',false,['deriveBits'])
  return new Uint8Array(await subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info:bytes(label)},base,256))
 }
 const audienceKey=async priv=>encode(await derive(decode(priv),new Uint8Array(32),'Globe invitation v1'))
 const versionKey=(edit,salt)=>derive(edit,decode(salt),'Globe shared version v2')
 async function seal(pub,n,edit,group){
  if(!n.text.trim()||n.text.length>1200||decode(edit).length!==32)invalid()
  const temp=await generate(), salt=encode(random(16)), context=aad(pub,n)
  const key=await wrappingKey(temp.priv,pub,salt)
  const wrapped=await encrypt(key,decode(edit),context)
  const content=group?await versionKey(decode(edit),salt):decode(edit)
  const body=await encrypt(await aes(content),bytes(n.text.trim()),context)
  if(group)return {sealed:['v2',temp.pub,salt,wrapped,body].join('.'),
   shareBox:await encrypt(await aes(decode(group)),content,context)}
  return ['v1',temp.pub,salt,wrapped,body].join('.')
 }
 async function open(pub,n,secret,writer=false){
  const [version,peer,salt,wrapped,body,...extra]=n.text.split('.')
  if(!['v1','v2'].includes(version)||extra.length)invalid()
  const context=aad(pub,n)
  const raw=writer?decode(secret):await decrypt(await wrappingKey(secret,peer,salt),wrapped,context)
  return new TextDecoder('utf-8',{fatal:true}).decode(await decrypt(await aes(version==='v2'?await versionKey(raw,salt):raw),body,context))
 }
 async function readShared(pub,entry,group){
  if(!entry||!group)return null
  try{
   const context=aad(pub,entry)
   const raw=await decrypt(await aes(decode(group)),entry.box,context)
   const plain=await decrypt(await aes(raw),entry.body,context)
   const text=new TextDecoder('utf-8',{fatal:true}).decode(plain)
   const ref=encode(await subtle.digest('SHA-256',bytes(entry.body)))
   return {from:entry.from,ornament:entry.ornament,text,ref}
  }catch{return null}
 }
 function split(link){
  if(!/^[a-f0-9]{48}(?:\.[A-Za-z0-9_-]{43,300})?(?:\.[A-Za-z0-9_-]{43})?$/.test(link))invalid()
  return link.split('.')
 }
 // A short fragment is a browser-held secret. Only a one-way index and an
 // authenticated encrypted key envelope for each role reach the service.
 const shortKey=()=> 's'+encode(random(24))
 const isShort=s=>/^s[A-Za-z0-9_-]{32}$/.test(s)
 const cache=new Map()
 const urlKey=(token,label)=>derive(decode(token.slice(1)),new Uint8Array(32),'Christmas Globe URL v1 '+label)
 async function tokens(owner){
  if(!isShort(owner))invalid()
  const child=async role=>'s'+encode((await urlKey(owner,'child '+role)).slice(0,24))
  return {owner,join:await child('join'),gift:await child('gift')}
 }
 const indexOf=async token=>encode(await subtle.digest('SHA-256',bytes(token)))
 const binding=(lookup,role)=>bytes('Christmas Globe URL v1 '+lookup+' '+role)
 async function envelopes(ids,priv,invitation){
  const links={}
  for(const [role,token] of Object.entries(ids)){
   const lookup=await indexOf(token),key=await aes(await urlKey(token,'wrap'))
   const box=await encrypt(key,bytes(role==='join'?invitation:priv),binding(lookup,role))
   links[role]={lookup,box}
  }
  return links
 }
 function parts(token){
  if(!isShort(token))return split(token)
  const entry=cache.get(token)
  if(!entry)invalid()
  return entry.parts.slice()
 }
 async function resolve(token,send){
  if(!isShort(token)||cache.has(token))return parts(token)
  const lookup=await indexOf(token)
  const {role,key,box}=await send('resolve',{lookup})
  if(!['owner','join','gift'].includes(role)||!/^[a-f0-9]{48}$/.test(key))invalid()
  try{
   const plain=await decrypt(await aes(await urlKey(token,'wrap')),box,binding(lookup,role))
   const suffix=new TextDecoder('utf-8',{fatal:true}).decode(plain)
   const values=split(key+'.'+suffix)
   if(role==='join'?values.length!==3:values.length!==2)invalid()
   cache.set(token,{parts:values,role})
   return values
  }catch{invalid()}
 }
 async function prepareLights(pair,notes,community){
  const audience=community?await audienceKey(pair.priv):null
  return Promise.all(notes.map(async({id,edit,...n})=>{
   const sealed=await seal(pair.pub,n,edit,audience)
   return {id,edit,ornament:n.ornament,...(community?sealed:{sealed})}
  }))
 }
 async function request(op,data,send){
  if(op==='schedule')return send(op,{zone:data.zone})
  if(op==='create'){
   const {request,name,sender,group,zone,expected,pair}=data
   const {pub,priv,proof}=pair
   if(!priv||await fingerprint(pub,priv)!==proof)invalid()
   const audience=await audienceKey(priv),shareProof=await fingerprint(pub,audience)
   const ids=data.short===undefined?null:await tokens(data.short)
   if(data.community&&ids)delete ids.gift
   const links=ids?await envelopes(ids,priv,pub+'.'+audience):undefined
   const edits=[],starters=[]
   for(const {id,edit,ornament,sealed,shareBox} of data.starters||[]){
    starters.push({id,ornament,sealed,shareBox})
    edits.push(id+'.'+edit+'.'+audience)
   }
   const r=await send(op,{lights:data.lights,starters,...(data.community?{community:data.community}:{opening:data.opening}),links,shareProof,request,name,sender,group,zone,expected,pub,proof,moderated:true})
   if(ids){
    if(!r.compact)invalid()
    if(edits.length)ids.edits=edits
    return ids
   }
   return {owner:r.owner+'.'+priv,join:r.join+'.'+pub+'.'+audience,gift:r.gift+'.'+priv}
  }
  const [key,secret,group]=await resolve(data.key,send)
  const {start,slot,after,ref,index}=data
  let payload={key,start,slot,after,ref,index}
  if(op==='renameGroup')payload={key,group:data.group,previousGroup:data.previousGroup}
  if(op==='gather')payload.state=data.state
  if(op==='claim')payload.secret=split(data.secret)[0]
  if(op==='thanks')payload={key,text:data.text,remove:data.remove}
  if(op==='add'||op==='update'){
   const [id,edit]=split(data.id)
   const {from,type,ornament,removePhoto,pub}=data
   payload={key,id,from,type,ornament,removePhoto}
   if(pub){
    if(!edit||!secret||secret!==(op==='add'?pub:edit))invalid()
    payload.moderated=data.moderated===true
    if(data.shared===true){
     if(data.expectedApproval)payload.expectedApproval=true
     if(!group)invalid()
     Object.assign(payload,await seal(pub,data,edit,group))
    }else payload.sealed=await seal(pub,data,edit)
   }else{
    if(secret||edit)invalid()
    payload.text=data.text
   }
  }
  const v=await send(op,payload)
  if(op==='tree'||op==='sharedList'){
   if(v.shared?.length){
    const reader=group||(secret?.length>100?await audienceKey(secret):null)
    v.shared=await Promise.all(v.shared.map(n=>readShared(v.pub,n,reader)))
   }
   return v
  }
  if(op!=='view'&&op!=='review')return v
  if(op==='view'&&isShort(data.key)&&v.role!==cache.get(data.key).role)invalid()
  if(!v.pub){if(secret)invalid();return v}
  if(!secret)invalid()
  if(v.shareProof&&['join','edit'].includes(v.role)){
   if(group&&await fingerprint(v.pub,group)!==v.shareProof)invalid()
   if(!group&&v.role==='join')invalid()
   v.canShare=!!group
  }
  if(v.role==='join'){
   if(secret!==v.pub)invalid()
  }else if(v.role!=='edit'){
   if(await fingerprint(v.pub,secret)!==v.proof)invalid()
   if(v.role==='owner'&&op==='view'){
    v.canShare=!!v.shareProof
    const audience=v.shareProof?await audienceKey(secret):null
    if(isShort(data.key)){
     const ids=await tokens(data.key)
     if(!audience||!/^[a-f0-9]{48}$/.test(v.join))invalid()
     cache.set(ids.join,{role:'join',parts:[v.join,v.pub,audience]})
     v.join=ids.join
     if(!v.community)v.gift=ids.gift
    }else{
     v.join+='.'+v.pub+(audience?'.'+audience:'')
     v.gift+='.'+secret
    }
   }
  }
  for(const note of v.note?[v.note]:v.notes||[]){
   if(v.index)continue
   try{note.text=await open(v.pub,note,secret,v.role==='edit')}
   catch{
    if(v.role==='edit')invalid()
    note.unreadable=true
    note.text='This wish could not be decrypted. Its contents may have changed.'
   }
  }
  return v
 }
 return Object.freeze({prepareLights,shortKey,parts,generate,editKey,seal,open,request})
})()
