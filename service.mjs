// Adapt the tested website service to a single SQLite Durable Object.
import {design} from './web/ornaments.mjs'
import crypto from 'node:crypto'
function fail(code,message){throw Object.assign(new Error(message),{status:code})}
function clean(s,max){if(typeof s!=='string'||!s.trim()||s.length>max)fail(400,'Please check the length of your entry.');return s.trim()}
function groupName(value){
 if(typeof value!=='string'||value.length>24||/[\r\n]/.test(value))fail(400,'Use up to 24 characters for the group name.')
 return value.trim()
}
function digest(key){return crypto.createHash('sha256').update('recipient:'+key).digest('hex')}
function key(){return crypto.randomBytes(24).toString('hex')}
function christmas(zone,now){
 let fmt
 try{
  fmt=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'})
 }catch{fail(400,'Please choose a time zone.')}
 const wall=ms=>{
  const t=Object.fromEntries(fmt.formatToParts(ms).map(({type,value})=>[type,Number(value)]))
  return Date.UTC(t.year,t.month-1,t.day,t.hour,t.minute,t.second)
 }
 const midnight=year=>{
  const target=Date.UTC(year,11,25)
  let utc=target
  for(let n=0;n<4;n++){
   const delta=target-wall(utc)
   if(!delta)return utc
   utc+=delta
  }
  fail(400,'Unable to confirm midnight in this time zone.')
 }
 const year=new Date(wall(now)).getUTCFullYear()
 const when=midnight(year)
 return when>now?when:midnight(year+1)
}

export function storage(sql,{allowImmediate=false,requireEncryption=false}={}){
 sql.exec(`CREATE TABLE IF NOT EXISTS gifts(owner TEXT PRIMARY KEY,invite TEXT UNIQUE,gift TEXT UNIQUE,uid TEXT,name TEXT,opens INTEGER,zone TEXT,sender TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS tree_links(owner TEXT NOT NULL REFERENCES gifts(owner) ON DELETE CASCADE,role TEXT NOT NULL,lookup TEXT PRIMARY KEY,box TEXT NOT NULL,UNIQUE(owner,role));
 CREATE TABLE IF NOT EXISTS tree_lights(owner TEXT PRIMARY KEY REFERENCES gifts(owner) ON DELETE CASCADE,mask INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS group_trees(owner TEXT PRIMARY KEY REFERENCES gifts(owner) ON DELETE CASCADE, mode TEXT NOT NULL, gathering TEXT NOT NULL DEFAULT 'open');
 CREATE TABLE IF NOT EXISTS personal_opening(owner TEXT PRIMARY KEY REFERENCES gifts(owner) ON DELETE CASCADE,mode TEXT NOT NULL,released INTEGER);
 CREATE TABLE IF NOT EXISTS moderated_gifts(owner TEXT PRIMARY KEY REFERENCES gifts(owner) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS gift_crypto(owner TEXT PRIMARY KEY REFERENCES gifts(owner) ON DELETE CASCADE,pub TEXT NOT NULL,proof TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY,owner TEXT REFERENCES gifts(owner) ON DELETE CASCADE,author TEXT,kind TEXT,body TEXT,photo TEXT);
 CREATE TABLE IF NOT EXISTS sharing_keys(owner TEXT PRIMARY KEY REFERENCES gifts(owner) ON DELETE CASCADE,proof TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS shared_notes(note TEXT PRIMARY KEY REFERENCES notes(id) ON DELETE CASCADE,box TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS approval_mode(owner TEXT PRIMARY KEY REFERENCES gifts(owner) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS approval_confirmation(owner TEXT PRIMARY KEY REFERENCES approval_mode(owner) ON DELETE CASCADE, ref TEXT NOT NULL);
 CREATE TRIGGER IF NOT EXISTS confirmation_add AFTER INSERT ON notes BEGIN DELETE FROM approval_confirmation WHERE owner=NEW.owner; END;
 CREATE TRIGGER IF NOT EXISTS confirmation_edit AFTER UPDATE ON notes BEGIN DELETE FROM approval_confirmation WHERE owner=NEW.owner; END;
 CREATE TRIGGER IF NOT EXISTS confirmation_remove AFTER DELETE ON notes BEGIN DELETE FROM approval_confirmation WHERE owner=OLD.owner; END;
 CREATE TABLE IF NOT EXISTS approved_notes(note TEXT PRIMARY KEY REFERENCES notes(id) ON DELETE CASCADE);
 CREATE TRIGGER IF NOT EXISTS invalidate_approval AFTER UPDATE ON notes BEGIN DELETE FROM approved_notes WHERE note=OLD.id; END;
 CREATE TABLE IF NOT EXISTS decorations(note TEXT PRIMARY KEY REFERENCES notes(id) ON DELETE CASCADE,ornament TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS recipients(owner TEXT PRIMARY KEY REFERENCES gifts(owner) ON DELETE CASCADE,digest TEXT UNIQUE NOT NULL);
 CREATE TABLE IF NOT EXISTS thanks(owner TEXT PRIMARY KEY REFERENCES gifts(owner) ON DELETE CASCADE,body TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS notes_owner ON notes(owner);`)
 // Additive upgrade. Old code can ignore this column and existing links keep working.
 if(!sql.exec('PRAGMA table_info(gifts)').toArray().some(c=>c.name==='group_name')){
  sql.exec("ALTER TABLE gifts ADD COLUMN group_name TEXT NOT NULL DEFAULT ''")
 }
 const stmt=query=>({
  get:(...a)=>sql.exec(query,...a).toArray()[0],
  all:(...a)=>sql.exec(query,...a).toArray(),
  run:(...a)=>sql.exec(query,...a)
 })
 const lightMask=owner=>stmt('SELECT mask FROM tree_lights WHERE owner=?').get(owner)?.mask||0
 const opening=owner=>stmt('SELECT mode,released FROM personal_opening WHERE owner=?').get(owner)
 const community=owner=>stmt('SELECT mode,gathering FROM group_trees WHERE owner=?').get(owner)
 const allowsReview=owner=>!!stmt('SELECT 1 FROM moderated_gifts WHERE owner=?').get(owner)
 const sharing=owner=>stmt('SELECT proof FROM sharing_keys WHERE owner=?').get(owner)?.proof
 const protection=owner=>stmt('SELECT pub,proof FROM gift_crypto WHERE owner=?').get(owner)
 const missing=()=>fail(404,'This private link is unavailable. Check the link or ask the organiser.')
 function act(op,b){
 const now=Date.now()
 if(op==='resolve'){
  if(typeof b.lookup!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(b.lookup))missing()
  const row=stmt('SELECT l.role,l.box,g.owner,g.invite,g.gift FROM tree_links l JOIN gifts g ON g.owner=l.owner WHERE l.lookup=?').get(b.lookup)
  if(!row)missing()
  return {role:row.role,box:row.box,key:row.role==='join'?row.invite:row.role==='gift'?row.gift:row.owner}
 }
 if(op==='create'||op==='schedule'){
 // Zero is reserved for explicitly requested private test trees. Never
 // derive the mode of an existing gift from a request or client clock.
 const immediate=op==='create'&&b.immediate===true
 if(immediate&&!allowImmediate)fail(400,'Test gifts are unavailable here.')
 const zone=clean(b.zone,64),scheduled=christmas(zone,now)
 const when=immediate?0:scheduled
 if(op==='schedule')return {when,zone,now}
 if(b.expected!==undefined&&b.expected!==when)fail(409,'The Christmas date has changed. Check the new date before creating your tree.')
 if(b.shareProof!==undefined&&(typeof b.shareProof!=='string'||!/^[a-zA-Z0-9_-]{43}$/.test(b.shareProof)))missing()
 const encrypted=requireEncryption||b.pub!==undefined||b.proof!==undefined
 if(encrypted){
  if(typeof b.pub!=='string'||!/^B[A-Za-z0-9_-]{86}$/.test(b.pub)||typeof b.proof!=='string'||!(/^[A-Za-z0-9_-]{43}$/).test(b.proof))fail(400,'Reload this page to create an encrypted gift.')
  try{crypto.ECDH.convertKey(Buffer.from(b.pub,'base64url'),'prime256v1')}catch{fail(400,'Invalid tree key.')}
 }
 const name=clean(b.name,36),sender=clean(b.sender,36)
 const group=groupName(b.group===undefined?'':b.group)
 const mode=b.community
 if(b.opening!==undefined&&(!['now','christmas'].includes(b.opening)||mode||immediate||!encrypted||!b.links||!b.shareProof||b.moderated!==true))missing()
 if(mode!==undefined&&(!['now','christmas'].includes(mode)||immediate||!group||name!==group||!encrypted||!b.links||!b.shareProof||b.moderated!==true))fail(400,'Check the group name and opening time.')
 const mask=b.lights??0, starters=b.starters??[]
 if(!Number.isInteger(mask)||mask<0||mask>7||!Array.isArray(starters)||starters.length>3)missing()
 if(mask||starters.length){
  if(!encrypted||!b.links||!b.shareProof||!b.moderated||!(mode||b.opening))missing()
  const expected=['candle','mitten','heart'].filter((_,i)=>!(mask&1<<i))
  if(new Set(starters.map(n=>n?.ornament)).size!==starters.length||starters.some(n=>!expected.includes(n?.ornament)||!!n.shareBox!==!!mode)||new Set(starters.map(n=>n.id)).size!==starters.length)missing()
 }
 const roles=mode?['owner','join']:['owner','join','gift']
 const compact=b.links!==undefined
 if(compact){
  if(!encrypted||!b.shareProof||!b.request||!b.links||typeof b.links!=='object'||Object.keys(b.links).length!==roles.length)missing()
  const seen=new Set()
  for(const role of roles){
   const {lookup,box}=b.links[role]||{}
   if(typeof lookup!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(lookup)||seen.has(lookup)||typeof box!=='string'||!/^[A-Za-z0-9_-]{150,440}$/.test(box))missing()
   seen.add(lookup)
  }
 }
 // A private, random attempt token makes a retry safe after a dropped response.
 let owner=key(),join=key(),gift=key()
 if(b.request!==undefined){
  if(typeof b.request!=='string'||!/^[a-f0-9]{48}$/.test(b.request))fail(400,'Invalid creation request.')
  owner=crypto.createHash('sha256').update('globe-create:'+b.request).digest('hex').slice(0,48)
  const prior=stmt('SELECT * FROM gifts WHERE owner=?').get(owner)
  if(prior){
   if(lightMask(owner)!==mask||opening(owner)?.mode!==b.opening||community(owner)?.mode!==mode||sharing(owner)!==b.shareProof||allowsReview(owner)!==(b.moderated===true)||protection(owner)?.pub!==b.pub||protection(owner)?.proof!==b.proof||prior.name!==name||prior.sender!==sender||prior.zone!==zone||prior.opens!==when||prior.group_name!==group)fail(409,'Please start a new tree.')
   const saved=stmt('SELECT role,lookup FROM tree_links WHERE owner=?').all(owner)
   if(saved.length!==(compact?roles.length:0)||saved.some(r=>b.links[r.role].lookup!==r.lookup))fail(409,'Please start a new tree.')
   if(compact)return {compact:true}
   return {owner,join:prior.invite,gift:prior.gift}
  }
 }
 stmt('INSERT INTO gifts(owner,invite,gift,uid,name,opens,zone,sender,group_name) VALUES(?,?,?,?,?,?,?,?,?)').run(owner,join,gift,key(),name,when,zone,sender,group)
 if(b.opening)stmt('INSERT INTO personal_opening(owner,mode,released) VALUES(?,?,?)').run(owner,b.opening,b.opening==='now'?now:null)
 if(mode)stmt('INSERT INTO group_trees(owner,mode) VALUES(?,?)').run(owner,mode)
 if(encrypted)stmt('INSERT INTO gift_crypto(owner,pub,proof) VALUES(?,?,?)').run(owner,b.pub,b.proof)
 if(encrypted&&b.moderated===true)stmt('INSERT INTO moderated_gifts(owner) VALUES(?)').run(owner)
 if(encrypted&&b.shareProof)stmt('INSERT INTO sharing_keys(owner,proof) VALUES(?,?)').run(owner,b.shareProof)
 // The Worker's create transaction includes the organiser's encrypted rewrites.
 if(mask)stmt('INSERT INTO tree_lights(owner,mask) VALUES(?,?)').run(owner,mask)
 for(const {id,sealed,shareBox,ornament} of starters){
  act('add',{key:join,id,sealed,shareBox,ornament,from:sender,type:'A little gratitude',moderated:true})
 }
 if(compact){
  for(const role of roles){
   const {lookup,box}=b.links[role]
   stmt('INSERT INTO tree_links(owner,role,lookup,box) VALUES(?,?,?,?)').run(owner,role,lookup,box)
  }
  return {compact:true}
 }
 return {owner,join,gift}
 }
 if(typeof b.key!=='string'||!/^[a-f0-9]{48}$/.test(b.key))missing()
 const edit=stmt('SELECT owner FROM notes WHERE id=?').get(b.key)
 const recipient=!edit&&stmt('SELECT owner FROM recipients WHERE digest=?').get(digest(b.key))
 const g=edit||recipient?stmt('SELECT * FROM gifts WHERE owner=?').get((edit||recipient).owner):
  stmt('SELECT * FROM gifts WHERE owner=? OR invite=? OR gift=?').get(b.key,b.key,b.key)
 if(!g)missing()
 let role=edit?'edit':recipient?'recipient':b.key===g.owner?'owner':b.key===g.invite?'join':'gift'
 const groupTree=community(g.owner)
 const policy=groupTree?null:opening(g.owner)
 const personal=policy?.mode==='legacy'?null:policy
 if(policy?.released!=null)g.opens=policy.released
 if(op==='renameGroup'){
  if(role!=='owner')missing()
  const group=groupName(b.group)
  if(groupTree&&!group)fail(400,'Enter a group name.')
  if(group===g.group_name)return {ok:true}
  if(b.previousGroup!==g.group_name)fail(409,'The group name changed elsewhere. Reload this page and try again.')
  // Only group trees use the group label as their greeting. Never rename a recipient.
  if(groupTree)stmt('UPDATE gifts SET group_name=?,name=? WHERE owner=?').run(group,group,g.owner)
  else stmt('UPDATE gifts SET group_name=? WHERE owner=?').run(group,g.owner)
  return {ok:true}
 }
 if(op==='release'){
  if(role!=='owner'||(!groupTree&&!allowsReview(g.owner)))missing()
  if(now<g.opens){
   if(groupTree)stmt("UPDATE group_trees SET mode='now' WHERE owner=?").run(g.owner)
   else if(!policy)stmt("INSERT INTO personal_opening(owner,mode,released) VALUES(?,'legacy',?)").run(g.owner,now)
   else stmt('UPDATE personal_opening SET released=? WHERE owner=?').run(now,g.owner)
  }
  return {ok:true}
 }
 const sealed=groupTree?.mode==='christmas'&&now<g.opens
 if(groupTree){
  if(role==='gift'||role==='recipient'||op==='claim'||op==='thanks')missing()
  if(op==='gather'){
   if(role!=='owner'||!['open','paused','closed'].includes(b.state))missing()
   if(groupTree.gathering==='closed')fail(409,'Signing has closed.')
   stmt('UPDATE group_trees SET gathering=? WHERE owner=?').run(b.state,g.owner)
   return {ok:true}
  }
 }
 const immediate=allowImmediate&&g.opens===0
 const claimed=()=>!!stmt('SELECT 1 FROM recipients WHERE owner=?').get(g.owner)
 const reviewClosed=()=>!personal&&claimed()
 const gated=!!stmt('SELECT 1 FROM approval_mode WHERE owner=?').get(g.owner)
 const eligible=gated?' AND id IN (SELECT note FROM approved_notes)':''
 const eligibleCount=()=>stmt('SELECT COUNT(*) n FROM notes WHERE owner=?'+eligible).get(g.owner).n
 // Recheck at claim inside the same transaction, even for a link sent months ago.
 const waitingForReview=()=>gated&&!!stmt('SELECT 1 FROM notes WHERE owner=? LIMIT 1').get(g.owner)&&!eligibleCount()
 // The original gift URL can be copied by the organiser. It never authorises a read.
 // Claiming requires a deliberate action once eligible. The Durable Object
 // serialises first claim; a retry with the same browser secret is idempotent.
 if(op==='claim'){
  if(role!=='gift'||now<g.opens)missing()
  if(typeof b.secret!=='string'||!/^[a-f0-9]{48}$/.test(b.secret))missing()
  const proof=digest(b.secret)
  const taken=stmt('SELECT digest FROM recipients WHERE owner=?').get(g.owner)
  if(taken){
   if(taken.digest===proof)return {ok:true}
   fail(409,'This tree has already been claimed. Open it in the original browser or use your private recovery link.')
  }
  if(waitingForReview())fail(409,'The tree is still being prepared. Reopen your link in a little while.')
  if(immediate&&!stmt('SELECT 1 FROM notes WHERE owner=? LIMIT 1').get(g.owner))fail(409,'Wait for the first wish before claiming this test tree.')
  if(stmt('SELECT 1 FROM notes WHERE id=?').get(b.secret)||stmt('SELECT 1 FROM gifts WHERE owner=? OR invite=? OR gift=?').get(b.secret,b.secret,b.secret)||stmt('SELECT 1 FROM recipients WHERE digest=?').get(proof))missing()
  stmt('INSERT INTO recipients(owner,digest) VALUES(?,?)').run(g.owner,proof)
  return {ok:true}
 }
 // The same gate applies to counts, previews, inline notes, indexes and lazy reads.
 const count=op==='view'&&b.slot===undefined&&(role==='owner'||role==='recipient')?(role==='recipient'?eligibleCount():stmt('SELECT COUNT(*) n FROM notes WHERE owner=?').get(g.owner).n):undefined
 const lock=protection(g.owner)
 const shareProof=lock?sharing(g.owner):undefined
 const info={...(shareProof?{shareProof}:{}),...lock,role,now,when:g.opens,zone:g.zone,name:g.name,sender:g.sender,group:g.group_name}
 if(policy?.mode==='legacy')info.released=true
 if(personal)Object.assign(info,{ongoing:true,released:personal.released!=null})
 if(groupTree)Object.assign(info,{community:groupTree.mode,gathering:groupTree.gathering,sealed})
 const moderated=!!lock&&allowsReview(g.owner)
 if(op==='requireApproval'){
  if(!moderated||role!=='owner'||reviewClosed())missing()
  stmt('INSERT OR IGNORE INTO approval_mode(owner) VALUES(?)').run(g.owner)
  return {ok:true}
 }
 // A confirmation covers one unchanged queue, including edits that leave the count unchanged.
 if(op==='approvalSummary'||op==='disableApproval'){
  if(!moderated||role!=='owner'||reviewClosed())missing()
  if(!gated)fail(409,'Approval is already off. Return to the tree to refresh.')
  if(op==='approvalSummary'){
   stmt('INSERT OR IGNORE INTO approval_confirmation(owner,ref) VALUES(?,?)').run(g.owner,key())
   const {ref}=stmt('SELECT ref FROM approval_confirmation WHERE owner=?').get(g.owner)
   const counts=stmt('SELECT COUNT(*) AS pending,COUNT(s.note) AS shared FROM notes n LEFT JOIN shared_notes s ON n.id=s.note WHERE n.owner=? AND n.id NOT IN (SELECT note FROM approved_notes)').get(g.owner)
   return {...counts,ref}
  }
  if(!b.ref||stmt('SELECT ref FROM approval_confirmation WHERE owner=?').get(g.owner)?.ref!==b.ref)
   fail(409,'The wishes changed. Cancel and check the list before turning approval off.')
  stmt('DELETE FROM approval_mode WHERE owner=?').run(g.owner)
  return {ok:true}
 }
 if(gated){
  info.approvalRequired=true
  if(role==='owner')info.approvedCount=eligibleCount()
  if(role==='edit')info.reviewClosed=reviewClosed()
  if(role==='edit')info.approved=!!stmt('SELECT 1 FROM approved_notes WHERE note=?').get(b.key)
 }
 if(moderated){
  info.moderated=true
  if(role==='owner')info.canReview=!reviewClosed()
 }
 if(immediate&&op==='view')Object.assign(info,{immediate:true,when:now,claimed:claimed()})
 if(count!==undefined)info.count=count
 // The shared card is deliberately separate from individual wishes.
 if(op==='thanks'){
  if(role!=='recipient'||now<g.opens)missing()
  if(b.remove===true){
   stmt('DELETE FROM thanks WHERE owner=?').run(g.owner)
   return {thankYou:''}
  }
  const thankYou=clean(b.text,500)
  stmt('INSERT INTO thanks(owner,body) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET body=excluded.body').run(g.owner,thankYou)
  return {thankYou}
 }
 // A preview carries designs only, except for explicitly shared encrypted versions.
 // Never expose private authors, edit IDs, or the recipient envelope.
 if(op==='tree'||op==='sharedList'){
  if(!['owner','join','edit'].includes(role))missing()
  const list=op==='sharedList', after=list?(b.after??0):0
  if(!Number.isSafeInteger(after)||after<0)missing()
  // Withhold both the content and its decryption envelope until the group opens.
  const groupInfo=groupTree?{communityId:digest(g.uid),gathering:groupTree.gathering}:{}
  if(sealed){
   if(list)return {shared:[],next:null,sealed:true}
   return {...groupInfo,sealed:true,ornaments:stmt('SELECT d.ornament FROM notes n JOIN decorations d ON d.note=n.id WHERE n.owner=?'+eligible+' ORDER BY n.rowid LIMIT 16').all(g.owner).map(r=>r.ornament)}
  }
  const rows=stmt('SELECT n.rowid AS slot,n.id AS editId,d.ornament,s.box,CASE WHEN s.box IS NOT NULL THEN n.author END AS author,CASE WHEN s.box IS NOT NULL THEN n.kind END AS kind,CASE WHEN s.box IS NOT NULL THEN n.body END AS body FROM notes n LEFT JOIN decorations d ON d.note=n.id LEFT JOIN shared_notes s ON s.note=n.id WHERE n.owner=? AND n.rowid>?'+eligible+(list?' AND s.box IS NOT NULL':'')+' ORDER BY n.rowid LIMIT '+(list?51:16)).all(g.owner,after)
  const shared=rows.slice(0,50).map(r=>r.box?{from:r.author,type:r.kind,ornament:r.ornament,box:r.box,body:r.body.split('.').at(-1)}:null)
  const result=list?{next:rows.length>50?rows[49].slot:null}:{...groupInfo,ornaments:rows.map(r=>r.ornament)}
  if(!list&&lock&&role==='edit'){
   const mine=rows.findIndex(row=>row.editId===b.key)
   if(mine>=0)result.myIndex=mine
  }
  if(!list&&rows.length===16&&!shared.some(Boolean)&&shareProof&&stmt('SELECT 1 FROM notes n JOIN shared_notes s ON s.note=n.id WHERE n.owner=?'+eligible+' LIMIT 1').get(g.owner))result.moreShared=true
  if(list||shared.some(Boolean))Object.assign(result,{shared,pub:lock?.pub})
  return result
 }
 if(op==='signers'){
  if(role!=='owner')missing()
  const start=b.start??0
  if(!Number.isSafeInteger(start)||start<0)missing()
  // Only new illustrated signatures carry the name-sharing notice. Keep legacy names private.
  const rows=stmt('SELECT n.rowid AS slot,n.id IN (SELECT note FROM approved_notes) AS approved,CASE WHEN d.note IS NOT NULL THEN n.author END AS name FROM notes n LEFT JOIN decorations d ON d.note=n.id WHERE n.owner=? ORDER BY n.rowid LIMIT 101 OFFSET ?').all(g.owner,start)
  const count=stmt('SELECT COUNT(*) n FROM notes WHERE owner=?').get(g.owner).n
  const slots=moderated&&!reviewClosed()?rows.slice(0,100).map(row=>row.slot):undefined
  return {...(slots?{slots}:{}),...(gated?{approved:rows.slice(0,100).map(r=>!!r.approved),approvedCount:eligibleCount()}:{}),names:rows.slice(0,100).map(row=>row.name),count,next:rows.length>100?start+100:null}
 }
 const decoration='(SELECT ornament FROM decorations WHERE note=notes.id) AS ornament'
 const fields='author AS "from",kind AS type,body AS text,photo,'+decoration+(shareProof?',EXISTS(SELECT 1 FROM shared_notes WHERE note=notes.id) AS shared':'')
 // Never expose an edit credential. Bind removal to this tree and the exact
 // version that was reviewed, even if SQLite later recycles the row number.
 if(op==='review'||op==='moderate'||op==='approve'){
  if(role!=='owner'||!moderated||!Number.isSafeInteger(b.slot)||b.slot<1)missing()
  if(reviewClosed())fail(409,'This tree has been claimed. Review has closed.')
  const found=stmt('SELECT id,'+fields+' FROM notes WHERE owner=? AND rowid=?').get(g.owner,b.slot)
  if(!found)fail(409,'That wish is no longer here. Return to the list.')
  const {id,...note}=found
  const ref=crypto.createHash('sha256').update(JSON.stringify([g.uid,id,note])).digest('hex')
  if(op==='review')return {...lock,role,ref,note,approvalRequired:gated,approved:gated&&!!stmt('SELECT 1 FROM approved_notes WHERE note=?').get(id)}
  if(ref!==b.ref)fail(409,'This wish changed. Return to the list and read it again before deciding.')
  if(op==='approve'){
   if(!gated)missing()
   stmt('DELETE FROM approval_confirmation WHERE owner=?').run(g.owner)
   stmt('INSERT OR IGNORE INTO approved_notes(note) VALUES(?)').run(id)
   return {ok:true}
  }
  stmt('DELETE FROM notes WHERE owner=? AND id=?').run(g.owner,id)
  return {ok:true}
 }
 if(op==='view'){
 if(role!=='gift'&&b.slot===undefined&&!b.after){
  const mask=lightMask(g.owner)
  if(mask)info.lights=mask
 }
 if(role==='gift'){
  if(!immediate&&now>=g.opens)info.claimed=claimed()
  if(now>=g.opens&&!info.claimed&&waitingForReview())info.waitingForReview=true
  return info
 }
 if(now>=g.opens&&b.slot===undefined){
  const shared=stmt('SELECT body FROM thanks WHERE owner=?').get(g.owner)
  if(shared)info.thankYou=shared.body
 }
 if(role==='owner')return {...info,join:g.invite,...(groupTree?{}:{gift:g.gift})}
 if(role==='recipient'&&now>=g.opens){
  const identify=({id,...note})=>({...note,ref:crypto.createHash('sha256').update(g.uid+id).digest('hex')})
  if(b.slot!==undefined){
   if(!Number.isSafeInteger(b.slot)||b.slot<1)missing()
   const found=stmt('SELECT id,'+fields+' FROM notes WHERE owner=? AND rowid=?'+eligible).get(g.owner,b.slot)
   if(!found)missing()
   const note=identify(found)
   if(note.ref!==b.ref)missing()
   return lock?{note,...lock,role}:{note}
  }
  // Keep large photos out of the index. A cursor also tolerates withdrawals between pages.
  if(count<=16&&b.after===undefined&&b.index!==true)
   return {...info,uid:g.uid,notes:stmt('SELECT id,'+fields+' FROM notes WHERE owner=?'+eligible+' ORDER BY rowid').all(g.owner).map(identify)}
  const after=b.after??0
  if(!Number.isSafeInteger(after)||after<0)missing()
  const rows=stmt('SELECT rowid AS slot,id,author AS "from",'+decoration+' FROM notes WHERE owner=? AND rowid>?'+eligible+' ORDER BY rowid LIMIT 257').all(g.owner,after)
  const next=rows.length>256?rows[255].slot:null
  return {...info,uid:g.uid,notes:rows.slice(0,256).map(identify),next,index:true}
 }
 if(role==='edit')return {...info,note:stmt('SELECT '+fields+' FROM notes WHERE id=?').get(b.key)}
 return info
 }
 if(op==='destroy'&&role==='owner'){stmt('DELETE FROM gifts WHERE owner=?').run(b.key);return {ok:true}}
 if(op==='withdraw'&&role==='edit'){stmt('DELETE FROM notes WHERE id=?').run(b.key);return {ok:true}}
 if((op==='add'&&role==='join')||(op==='update'&&role==='edit')){
 if(groupTree){
  if(groupTree.gathering!=='open')fail(409,'Signing is paused or closed. Keep your draft and check with the organiser.')
  if(!b.shareBox)fail(400,'Group wishes must be shared with the tree.')
 }else if(!personal&&(immediate?claimed():now>=g.opens))fail(409,'This tree has reached its opening time. New notes and edits are closed.')
 const id=op==='add'?b.id:b.key
 const firstWish=op==='add'&&!stmt('SELECT 1 FROM notes WHERE owner=? LIMIT 1').get(g.owner)
 if(typeof id!=='string'||!/^[a-f0-9]{48}$/.test(id))fail(400,'Invalid note ID.')
 if(b.photo!=null)fail(400,'Photo uploads have ended. Reload to choose an ornament instead.')
 if(b.ornament!==undefined&&!design(b.ornament))fail(400,'Please choose an ornament.')
 if(moderated&&b.moderated!==true)fail(409,'Reload this tree to see who can review wishes before sending yours.')
 if(b.shareBox!==undefined&&b.expectedApproval===true&&!gated)
  fail(412,'Review was turned off. Check who can read your wish before sharing.')
 if(b.shareBox!==undefined&&(!shareProof||typeof b.shareBox!=='string'||!/^[a-zA-Z0-9_-]{80}$/.test(b.shareBox)))missing()
 if(lock){
  if(!b.ornament||b.text!==undefined||typeof b.sealed!=='string'||!/^v[12]\.B[A-Za-z0-9_-]{86}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{80}\.[A-Za-z0-9_-]{39,4838}$/.test(b.sealed))fail(400,'This tree needs an encrypted wish. Please reload.')
 }else if(b.sealed!==undefined)missing()
 if(lock&&b.sealed.startsWith('v2.')!==!!b.shareBox)missing()
 const args=[clean(b.from,36),clean(b.type,44),lock?b.sealed:clean(b.text,1200)]
 if(op==='update'){
  stmt('UPDATE notes SET author=?,kind=?,body=?,photo=CASE WHEN ?=1 THEN NULL ELSE photo END WHERE id=?').run(...args,b.removePhoto===true?1:0,id)
 }else{
  const old=stmt('SELECT owner FROM notes WHERE id=?').get(id)
  if(old&&old.owner!==g.owner)missing()
  if(old)return {ok:true,approvalRequired:gated}
  if(stmt('SELECT 1 AS found FROM gifts WHERE owner=? OR invite=? OR gift=?').get(id,id,id)||stmt('SELECT 1 FROM recipients WHERE digest=?').get(digest(id)))missing()
  stmt('INSERT INTO notes(id,owner,author,kind,body) VALUES(?,?,?,?,?)').run(id,g.owner,...args)
 }
 if(b.shareBox)stmt('INSERT INTO shared_notes(note,box) VALUES(?,?) ON CONFLICT(note) DO UPDATE SET box=excluded.box').run(id,b.shareBox)
 else if(op==='update')stmt('DELETE FROM shared_notes WHERE note=?').run(id)
 if(b.ornament)stmt('INSERT INTO decorations(note,ornament) VALUES(?,?) ON CONFLICT(note) DO UPDATE SET ornament=excluded.ornament').run(id,b.ornament)
 return {ok:true,approvalRequired:gated,...(firstWish?{firstWish:true}:{})}
 }
 missing()
 }

 return act
}
