import {recent,showRecent} from './recent.js'
import {withLights} from './lights.js'
import {groupPage,groupPrivacy} from './community.js'
import {fromContributor,count as recordAction,sharing,setSharing,blocked,publicSite,storageAvailable,unsavedOptOut} from './counts.mjs'
import {claimGift,copyRecovery} from './recipient.js'
import {sharedThanks} from './thanks.js'
import {treeLink,bindTree} from './tree.js'
import {wishIdea} from './ideas.js'
import {ornaments,design} from './ornaments.mjs'
import {bauble} from './baubles.js'
import {tally} from './wishes.cjs'
import {mountLid} from './lid.js'
import {measure,identify} from './cover.cjs'
import {nativeShare,openSheet,openWhatsApp,linkInfo,friendInvitation,invitationLink,local,base,form,groupLine,action,btn,primary,copy,share,esc,date,yearOf,wishesClosed,read,remember} from './cards.js'
import {create} from './setup.js'
import {organiserHint,manage,bindRecipientCopy,collectionActions,deliveryActions,bindRelease,bindOwnerReminder} from './organiser.js'
import {offerReminder,reminderButton,recoverReminder} from './reminders.js'
export {esc} from './cards.js'
const $=id=>document.getElementById(id)
export const purpose='Say the thank-you you’ve been carrying.'
export const creatorCredit='Created by James Yeang · An Any Inkling project'
export const sourceLink='<a class="sourceLink" href="https://github.com/friedbeef1/christmas-globe" target="_blank" rel="noopener noreferrer">friedbeef1/christmas-globe</a>'
export const native=location.hostname==='globe.invalid'
export const site=!native && (local||location.protocol==='https:')
const encryptionNotice='Your browser encrypts your wish before sending it. The app creator can’t read it from the database alone. Your name and ornament stay visible to the service.'
export function usageControl(id){
 return `<div class="countSettings">
  <label class="usageChoice"><input id="${id}" type="checkbox" aria-describedby="${id}Info ${id}Status">Allow anonymous daily counts</label>
  <small id="${id}Info">Google Analytics receives only anonymous daily totals, like trees created and wishes added. These counts never include names, messages, private links or visitor IDs.</small>
  <small role="status" id="${id}Status"></small>
 </div>`
}
function refreshUsage(){
 for(const id of ['usageCounts','shareCounts']){
  const check=$(id)
  if(!check)continue
  check.checked=sharing();check.disabled=blocked()||!publicSite()||!storageAvailable()
  $(id+'Status').textContent=!publicSite()?'Off on this site.':blocked()?'Off by browser preference.':
   unsavedOptOut()?'Off for this page. Your browser couldn’t save the change.':
   check.disabled?'Off because browser storage is unavailable.':
   check.checked?'On by default. Uncheck to stop counting in this browser.':'Off in this browser. All features still work.'
 }
}
export function bindUsage(id){
 $(id).onchange=event=>{setSharing(event.target.checked);refreshUsage()}
 refreshUsage()
}
window.addEventListener('storage',refreshUsage)
window.addEventListener('pageshow',refreshUsage)
const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('')
export function go(h){if(location.hash.slice(1)===h)location.reload();else location.hash=h}
export function checkGift(g){
if(typeof g.name!=='string'||!g.name.trim()||g.name.length>36||!/^[a-f0-9]{48}$/.test(g.uid)||!Array.isArray(g.notes)||g.notes.length<1)throw Error('This tree could not be opened. Check your private link.')
for(let n of g.notes){
 if(n.ornament!=null&&!design(n.ornament))throw Error('Unknown ornament.')
 if(n.ref!==undefined&&(typeof n.ref!=='string'||!/^([a-f0-9]{64})$/.test(n.ref)))throw Error('Invalid note identifier.')
 for(let [prop,max] of [['from',36],['type',44],['text',1200]])if(typeof n[prop]!=='string'||!n[prop].trim()||n[prop].length>max)throw Error('This note is incomplete.')
 if(n.photo!=null&&(typeof n.photo!=='string'||n.photo.length>850000||!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(n.photo)))throw Error('Unreadable picture.')
}
if(g.group!=null&&(typeof g.group!=='string'||g.group.length>24||/[\r\n]/.test(g.group)))throw Error('Invalid group name.')
if(!Number.isInteger(g.year)||g.year<2000||g.year>9999)delete g.year
return g}
// Only the unlocked recipient route supplies this closure. Never write its private key to a file.
async function collection(v,key){
 const notes=v.notes
 let cursor=v.next
 while(cursor){
  const page=await api('view',{key,after:cursor})
  if(page.uid!==v.uid||!page.index||page.next&&page.next<=cursor)throw Error('Please reopen the tree.')
  notes.push(...page.notes)
  cursor=page.next
 }
 return {name:v.name,group:v.group,year:yearOf(v),uid:v.uid,notes,async load(i){
  const {slot,ref}=notes[i]
  const {note}=await api('view',{key,slot,ref})
  if(note?.ref!==ref)throw Error('This wish has changed. Please reopen the tree.')
  return note
 }}
}
const api=(op,data)=>WishLock.request(op,data,wire)
async function wire(op,data){
 let r
 try{r=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})}catch{throw Error('Connection lost. Your draft is still here. Try again.')}
 let v=await r.json()
 if(!r.ok)throw Object.assign(Error(v.error),{status:r.status})
 return v
}
function landing(start){
 recordAction('home_views')
 const el=$('portal')
 el.hidden=false
 el.className='sealed landing'
 const restore=mountLid(el,'Christmas wishes',`<p>Who deserves a thank-you this Christmas?<br><span>Each ornament holds a note of thanks.</span></p>
  ${primary('startTree','Make a free tree')}
  <div class="tagLinks">${recent().length?btn('recent','Your trees'):''}${btn('sample','See an example')}</div>`)
 el.querySelector('.dedication').textContent='Little Lights'
 const footer=document.createElement('div');footer.setAttribute('role','contentinfo')
 footer.className='creatorCredit'
 footer.textContent=creatorCredit
 el.append(footer)
 if($('recent'))$('recent').onclick=()=>showRecent(go)
 $('startTree').onclick=()=>go('create')
 // Keep the audio context unlocked by this tap, including on mobile.
 action('sample',async()=>{
  const first=await identify(measure())
  restore()
  history.pushState(null,'','#demo')
  start(null,first)
 })

}

function locked(v,k){
  const portal=$('portal')
  portal.hidden=false;portal.className='sealed'
  if(v.moderated){
   const check=async()=>{
    if(!timer.isConnected)return
    if(!document.hidden&&!$('sheet').open)try{
     const fresh=await api('view',{key:k})
     if(timer.isConnected&&fresh.now>=fresh.when)return location.reload()
    }catch{}
    setTimeout(check,20000)
   }
   setTimeout(check,20000)
  }
  mountLid(portal,v.name,`<div class="openDate">Opens ${esc(date(v))}<br>${v.moderated?'The organiser can also open it early.':'Come back to this link on Christmas Day.'}</div>
  <div id="countdown" role="timer"></div>
  ${reminderButton()}`,v.group)
  $('remind').onclick=()=>offerReminder(v,k)
 const timer=$('countdown')
 const then=performance.now()
 const tick=()=>{
  if(!timer.isConnected)return
  let left=Math.ceil((v.when-v.now-performance.now()+then)/1000)
  if(left<=0){
   if($('sheet').open){$('countdown').textContent='Ready to open';return setTimeout(tick,400)}
   return location.reload()
  }
  const units=['days','hours','minutes','seconds']
  const values=[Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60]
timer.innerHTML=values.map((x,i)=>'<span>'+String(x).padStart(2,'0')+'<small>'+units[i]+'</small></span>').join('')
  setTimeout(tick,1000)
 }
 tick()
}
// A rehearsal is confined to this tab. It never receives real links or contributions.
const trialSlot='globe-practice-1'
function practiceData(){
 try{return JSON.parse(sessionStorage.getItem(trialSlot)||'null')}catch{return null}
}
function savePractice(v){
 try{sessionStorage.setItem(trialSlot,JSON.stringify(v))}
 catch{throw Error('This tab could not save the practice tree. Check browser storage and try again.')}
}
function beginPractice({name,sender,zone,group='',lights=0,starters=[]},owner=null){
 const old=practiceData()
 if(!name||!sender)throw Error('Enter both names to try a practice tree.')
 if(old&&old.name===name&&old.sender===sender&&old.zone===zone&&(old.group||'')===group){remember('practice-owner',owner);return go('practice')}
 if(old&&!confirm('Replace your practice tree for '+old.name+' in this tab? Your Christmas wishes will stay sealed.'))return
 savePractice({uid:key(),practice:true,name,sender,zone,group,lights,notes:starters.map(n=>({...n,ref:key()+key().slice(0,16)}))});remember("practice-owner",owner)
 go('practice')
}
function practiceCard(note,index){
 const image=bauble(note.ornament)||(note.photo
  ?'<img loading="lazy" src="'+esc(note.photo)+'" alt="Attached photo">'
  :'<span class="envelope" aria-hidden="true"><svg viewBox="0 0 32 32"><rect x="3" y="7" width="26" height="18" rx="2"/><path d="m4 9 12 9 12-9M4 24l9-8m6 0 9 8"/></svg></span>')
 return '<button class="practiceNote" data-edit="'+index+'">'+image+
  '<span class="noteCopy"><b>'+esc(note.from)+'</b><span>'+esc(note.text)+'</span></span>'+
  '<span class="editNote">Edit</span></button>'
}
function practicePanel(v){
 const count=v.notes.length
 const owner=read('practice-owner')
 const done=read('played')===v.uid
 form('For '+v.name,`${groupLine(v)}<p class="mini" id="total">${count>10?tally(count)+' · ':''}Only in this tab. Nothing sent.</p>
  ${count?'<div class="practiceList">'+v.notes.map(practiceCard).join('')+'</div>':''}
  ${count?primary('openPractice','Open practice tree')+btn('join','Add another wish'):primary('join','Add a practice wish')}
  ${btn('setupAgain',owner?'Return to '+v.name+'’s tree':done?'Create a real tree for '+v.name:'Back to setup')}
  <details><summary>Practice options</summary>
  ${btn('inviteMessage','Preview invitation')+(count?btn('giftMessage','Preview message'):'')}
  ${btn('clearPractice','Delete practice tree')}</details>`,'Practice tree',count?'':'tree')
 action('join',()=>go('practice-note'))
 if(count){
  action('openPractice',()=>go('practice-open'))
  action('giftMessage',()=>share(v,false))
 }
 action('inviteMessage',()=>share(v,true))
 for(const el of document.querySelectorAll('[data-edit]'))el.onclick=()=>go('practice-edit-'+el.dataset.edit)
 action('setupAgain',()=>go(owner||'setup'))
 action('clearPractice',()=>{
  if(confirm('Delete just this practice tree and its notes?')){
   sessionStorage.removeItem(trialSlot);remember('practice-owner',null)
   go(owner||'create')
  }
 })
}
// Only the tree label or recipient belongs in the browser's history.
export function titleForTree(v){
 const group=v?.group?.trim()||(v?.community?v.name?.trim():'')
 const name=v?.name?.trim()
 document.title=group?group+' · Little Lights':name?name+'’s Little Lights':'Little Lights'
}
function practiceRoute(k,start){
 const v=practiceData()
 if(!v)return create(context)
 titleForTree(v)
 if(k==='practice-open'&&v.notes.length){
  remember('played',v.uid)
  return identify(measure()).then(first=>start(withLights({...checkGift(v),practice:true},v.lights),first))
 }
 const edit=k.match(/^practice-edit-(\d+)$/)
 if(edit&&v.notes[+edit[1]])return compose({...v,role:'edit',note:v.notes[+edit[1]]},+edit[1])
 if(k==='practice-note')return compose({...v,note:{from:v.notes.at(-1)?.from||''}})
 return practicePanel(v)
}

function changePractice(v,i,note){
 const current=practiceData()
 if(!current||current.uid!==v.uid)throw Error('This practice tree is no longer available.')
 if(i!==undefined){
  if(!current.notes[i]||current.notes[i].ref!==v.note.ref)throw Error('This note has changed. Return to practice.')
  if(note)current.notes[i]={...note,ref:v.note.ref}
  else current.notes.splice(i,1)
 }else{
  current.notes.push({...note,ref:key()+key().slice(0,16)})
 }
 savePractice(current)
 go('practice')
}

function passAlong(personal=false,contributor=false){
 if(contributor)return '<div class="passAlong"><p>Who else would you like to thank?</p>'+primary('newTree','Make a tree for someone','tree')+'</div>'
 return '<div class="passAlong">'+primary('newTree',personal?'Send your own tree':'Make a tree for a friend')+btn('passLink','Share Little Lights')+'</div>'
}
function bindPassAlong(personal=false,contributor=false,signature=""){
 action('newTree',()=>{
  if(contributor){
   return fromContributor(()=>create(context,false,false,null,signature))
  }
  if(!personal)return go('create')
  history.pushState({fromGift:true,recipient:true},'','#personal')
  location.reload()
 })
 action('passLink',()=>share(null,false))
}
// Keep edit capabilities in the current tab only. Never put these in an invitation.
function savedEdits(join){
 if(!join)return []
 let earlier=[]
 try{earlier=JSON.parse(read('earlier-'+join)||'[]')}catch{}
 return [...new Set([read('receipt-'+join),...earlier].filter(Boolean))]
}
function rememberEdits(join,items){
 if(!join)return
 const [first,...others]=[...new Set(items)]
 remember('earlier-'+join,others.length?JSON.stringify(others):null)
 remember('receipt-'+join,first||null)
}
function forgetEdit(join,id){rememberEdits(join,savedEdits(join).filter(k=>k!==id))}
// The organiser gets a share action at midnight. Writers only get their own read-only wish.
// Recheck server time after composing, on return, and at the opening time.
function watchReceipt(owner,onOpen,trigger=$('remind'),changed=()=>false){
 const root=trigger.closest('.inside'),sheet=$('sheet')
 const controller=new AbortController(),options={signal:controller.signal}
 let timer,pending=false
 function stop(){clearTimeout(timer);controller.abort()}
 async function check(){
  if(!trigger.isConnected)return stop()
  if(pending)return
  clearTimeout(timer)
  pending=true
  let wait=20000
  try{
   if(document.hidden||sheet.open)return
   const fresh=await api('view',{key:owner})
   if(!trigger.isConnected)return stop()
   if(sheet.open)return
   if($('portal').hidden)return
   if(wishesClosed(fresh)||changed(fresh)){
    stop()
    onOpen(fresh)
   }else if(!fresh.immediate&&fresh.when>fresh.now)wait=Math.min(wait,Math.max(100,fresh.when-fresh.now))
  }catch{
   // Keep the saved wish available while offline and retry on return.
  }finally{
   pending=false
   if(!controller.signal.aborted)timer=setTimeout(check,wait)
  }
 }
 root.addEventListener('click',e=>{if(e.target.closest('#returnOwner'))stop()},options)
 document.addEventListener('visibilitychange',check,options)
 window.addEventListener('pageshow',check,options)
 window.addEventListener('focus',check,options)
 sheet.addEventListener('close',check,options)
 check()
}
function receipt(v,edit,note,changed=false,join=null,owner=null){
 const closed=wishesClosed(v)
 const personal=owner&&v.personal
 const otherEdits=savedEdits(join).filter(k=>k!==edit)
 const waiting=v.approvalRequired&&!v.approved
 const invite=!owner&&join&&!closed?friendInvitation(v,join):null
 form(waiting?(v.reviewClosed?'Wish not included':'Wish saved for review'):changed?'Changes saved':'Your wish is on '+v.name+'’s tree',`
  ${groupLine(v)}${sharedThanks(v)}${bauble(note.ornament)}${note.photo?`<img class="savedPhoto" alt="Photo saved with your wish" src="${esc(note.photo)}"><p>Your photo is saved with your wish.</p>`:''}
  ${v.approvalRequired?'<small>'+(v.approved?'Approved for the tree.':v.reviewClosed?'Review has ended. Your wish was not included.':closed?'The organiser can still approve your wish until the tree is claimed.':'While review is on, only approved wishes will reach '+esc(v.name)+'. Edits need fresh approval.')+'</small>':''}
  ${v.canShare&&!waiting?'<small>'+(note.shared?'Everyone with the invitation':'Private wish')+'</small>':''}
  <p class="excerpt">${esc(note.text)}</p>
  ${personal?deliveryActions(v)+'<small>Send the private tree link only to '+esc(v.name)+'.</small>':owner&&!closed?collectionActions(false,v,true):''}
  ${!owner&&join&&!closed?btn('anotherWish','Add another wish','secondary','tree'):''}
  ${owner?'':passAlong(false,true)}
  ${invite?`<div class="inviteAgain">
   ${btn('inviteFriends',local?'Preview invitation':'Invite more friends to this tree','secondary',local?'arrow':nativeShare?'share':'chat')}
   <small>Friends can add a wish to this tree. ${note.shared?(waiting?'Friends can read this once approved or if review is turned off.':'Anyone with the invitation can read this wish.'):'Your wish stays private from other contributors.'}</small>
   <div class="inviteLinks">${treeLink}${btn('copyInvitation','Copy invitation')}${btn('copyInviteLink','Copy link')}</div>
   <div id="inviteStatus" role="status"></div>
  </div>`:''}
  ${owner?'':(invite?'':treeLink)+'<small>Save your private edit link to manage your wish later.</small>'}
  ${invite?'<details class="sourceInfo" id="manageWish"><summary>Manage my wish</summary>':''}
  ${personal?'<small>'+organiserHint(v)+' Anyone with this link can manage this tree.</small>':`<small>${closed||v.immediate||v.now>=v.when?'':'Reopen your invitation on Christmas Day to see if '+esc(v.name)+' left a thank-you. '}Keep your edit link private. Anyone with it can ${closed?'withdraw':'edit or withdraw'} your wish.</small>`}
  <div id="editStatus" role="status"></div>
  ${personal?btn('copyOwner','Copy my private organiser link','secondary','copy'):btn('copyEdit','Copy private edit link',owner&&closed?'primary':'secondary','copy')}
  <div class="wishActions">${owner?treeLink:""}${btn('editWish',closed?'Review my wish':'Edit wish')}
  </div>
  ${otherEdits.length?'<details id="earlier"><summary>Other wishes in this tab</summary>'+otherEdits.map((_,i)=>btn('saved'+i,'Open earlier wish '+(otherEdits.length-i))).join('')+'</details>':''}
  ${owner?btn('returnOwner',personal?'Manage tree':'Back to '+v.name+'’s tree'):(invite?linkInfo(v)+'</details>':'')+btn('passLink','Share Little Lights')}`,changed?'For '+v.name:'Wish saved',note.photo||note.ornament?'':'letter','receipt')
 bindTree(v,edit,api)
 otherEdits.forEach((key,i)=>action('saved'+i,async()=>{
  try{
   const prior=await api('view',{key})
   if(prior.role==='edit')receipt({...prior,personal:v.personal},key,prior.note,false,join,owner)
  }catch(e){
   if(e.status!==404)throw e
   forgetEdit(join,key)
   $('saved'+i).remove()
   $('issue').textContent='That wish is no longer available.'
  }
 }))
 const reopen=fresh=>receipt({...fresh,personal:v.personal},edit,fresh.note,false,join,owner)
 const statusChanged=fresh=>(fresh.now>=fresh.when)!==(v.now>=v.when)||!!v.approvalRequired!==!!fresh.approvalRequired||!!v.approved!==!!fresh.approved||!!v.reviewClosed!==!!fresh.reviewClosed
 if(!closed&&!personal)watchReceipt(edit,reopen,$('editWish'),statusChanged)
 async function current(){
  const trigger=$('editWish')
  const fresh=await api('view',{key:edit})
  if(!trigger?.isConnected)return
  if((!closed&&wishesClosed(fresh))||statusChanged(fresh)){
   reopen(fresh)
   return
  }
  return fresh
 }
 if(!owner)bindPassAlong(false,true,note.from)
 if(invite){
  action('inviteFriends',async()=>{
   const fresh=await current()
   if(!fresh)return
   if(!local&&nativeShare)return share({...fresh,join},true,'inviteFriends')
   if(local)window.open(invitationLink(join),'_blank','noopener,noreferrer')
   else openWhatsApp(invite,'whatsapp_invites',$('inviteStatus'))
  })
  for(const onlyLink of [false,true])action(onlyLink?'copyInviteLink':'copyInvitation',async()=>{
   if(!await current())return
   $('editStatus').textContent=''
   $('copyEdit').querySelector('span').textContent='Copy private edit link'
   if(onlyLink)return copy(invitationLink(join),'inviteStatus','Invitation link copied.','Invitation link')
   await copy(invite,'inviteStatus','Invitation copied. Only the link to sign is included.','Invitation for friends')
  })
 }
 if(owner&&!closed){
  bindOwnerReminder(v,owner,api)
  action('inviteMessage',async()=>{
   const trigger=$('inviteMessage')
   const fresh=await api('view',{key:owner})
   if(!trigger.isConnected)return
   if(wishesClosed(fresh))return go(owner)
   share(fresh,true)
  })
 }
 if(personal){
  bindRelease(v,owner,api)
  if($('remind'))watchReceipt(owner,fresh=>receipt({...v,...fresh,personal:true},edit,note,changed,join,owner),$('remind'),fresh=>fresh.now>=fresh.when)
  const currentRecipient=async()=>{
   const trigger=$('giftMessage')
   const fresh=await api('view',{key:owner})
   if(!trigger.isConnected)return
   if(!fresh.count||(fresh.approvalRequired&&!fresh.approvedCount))return go(owner)
   return fresh
  }
  const preview=async()=>{const fresh=await currentRecipient();if(fresh)share(fresh,false)}
  bindRecipientCopy(currentRecipient)
  action('giftMessage',preview)
  action('copyOwner',()=>{
   $('recipientStatus')?.replaceChildren()
   return copy(base+owner,'editStatus','Private organiser link copied. Save it in your notes to send the tree later.','Private organiser link')
  })
 }else action('copyEdit',async()=>{
  if($('inviteStatus'))$('inviteStatus').textContent=''
  const label=$('copyEdit').querySelector('span')
  const copied=await copy(base+edit,'editStatus','Edit link copied. Paste it into your notes before copying anything else.','Private edit link')
  label.textContent=copied?'Copy again':'Copy private edit link'
 })
 action('editWish',async()=>{
  const saved=await current()
  if(saved)compose({...saved,personal:v.personal},edit,join,owner)
 })
 if($('anotherWish'))action('anotherWish',async()=>{
  const saved=await current()
  if(saved)addOrnament({...saved,personal:v.personal,join},owner,edit,saved.note)
 })
 if(owner)action('returnOwner',()=>go(owner))
}
function addOrnament(v,owner,previous=null,last=null){
 const index=last?ornaments.findIndex(o=>o.id===last.ornament)+1:v.count
 const note={from:last?.from||(v.community&&read('signature-'+v.join))||v.sender,ornament:ornaments[index%ornaments.length]?.id}
 compose({...v,role:'join',personal:owner&&!v.community?true:v.personal,note,previous},v.join,v.join,owner)
}
async function writer(v,k,owner=null){
 for(const edit of savedEdits(k)){
  try{
   const saved=await api('view',{key:edit})
   if(saved.role==='edit')return receipt(saved,edit,saved.note,false,k,owner)
  }catch(e){if(e.status!==404)throw e;forgetEdit(k,edit)}
 }
 const trial=practiceData()
 const mine=owner&&trial?.name===v.name&&trial.sender===v.sender&&trial.zone===v.zone&&(trial.group||'')===(v.group||'')?
  trial.notes.filter(n=>n.from.trim()===v.sender):[]
 if(mine.length){
  form('A wish for '+v.name,`<p>These practice wishes match your name. Only choose one you wrote. Review it before adding it to the real tree.</p>
   <div class="practiceList">${mine.map(practiceCard).join('')}</div>
   ${primary('blankWish','Write a new wish')+btn('backHub','Back to the tree')}`,'Your own wishes')
  for(const el of document.querySelectorAll('[data-edit]')){
   el.querySelector('.editNote').textContent='Review'
   el.onclick=()=>compose({...v,note:mine[+el.dataset.edit]},k,k,owner)
  }
  action('blankWish',()=>compose(v,k,k,owner))
  action('backHub',()=>go(owner))
  return
 }
 compose(v,k,k,owner)
}
function firstGroupWish(v,k){
 compose({...v,role:'join',firstGroup:true},v.join,v.join,k)
}
const context={api,go,key,rememberEdits,titleForTree,firstGroupWish,practiceData,beginPractice,addOrnament,write:(v,k)=>writer({...v,role:'join'},v.join,k)}

// The composer and confirmation must describe the same audience, including after a review change.
function wishPrivacy(v,shared,wasShared,preview=false){
 if(v.community)return groupPrivacy(v)
 if(v.practice)return ''
 const friends=shared
  ?'Anyone with the invitation can read your name and wish '+(v.approvalRequired?'after approval or if review is turned off.':'right away.')
  :v.canShare?'Friends see only a dim ornament.':'Friends see only ornaments.'
 const organiser=v.ongoing?'The organiser sees your name and can read or remove your wish, even after opening.':v.moderated?'The organiser sees your name and can read or remove your wish until the tree is claimed.':'The organiser sees your signed name.'
 const claim='The first person to claim the tree can read and save your wish'+(v.now>=v.when?' now.':' when the tree opens. The organiser can open it early.')
 const storage=v.pub?(preview?'The app creator can’t read your encrypted wish from the database alone.':encryptionNotice):'This older tree stores wishes as readable text on our server.'
 const policy='<a target="_blank" rel="noopener noreferrer" href="/#privacy">How privacy works</a>'
 const copies=!shared&&wasShared?'People may still have copies of your shared wish.':''
 const review=v.approvalRequired?'Your wish needs approval while review is on.':'The organiser can require approval.'
 return `<div class="wishPrivacyNotes">
  ${!preview&&v.canShare?'<small id="scopeHelp">'+(shared?friends+' Anyone can forward the invitation.':copies)+'</small>':''}
  ${preview?'':'<small class="privacyLine">'+storage+' '+policy+'</small>'}
  <details class="sourceInfo">
   <summary>Who can read my wish?</summary>
   <ul${preview?'':' id="audience"'}>
    ${v.personal&&!v.canShare?'':'<li>'+friends+'</li>'}
    ${copies?'<li>'+copies+'</li>':''}
    ${v.personal&&!v.moderated?'':'<li>'+organiser+'</li>'}
    <li>${claim}</li>
    ${v.moderated&&!(shared&&v.approvalRequired)?'<li>'+review+'</li>':''}
    <li>Only you can edit your wish.</li>
    ${shared?'<li>Anyone can forward the invitation.</li>':''}
    ${preview?'<li>'+storage+'</li>':''}
   </ul>
   ${preview?policy:''}<div>GitHub · ${sourceLink}</div>
  </details>
 </div>`
}

const enterGroup=(v,join,saved)=>groupPage(v,join,{api,go,edits:savedEdits,write:compose,forget:forgetEdit,start:()=>create(context,false,false,null,saved?.from)},saved)
function compose(v,k,join=null,owner=null,sample=null){
 const edit=v.role==='edit',id=edit?k:key()+(v.pub?'.'+WishLock.editKey():'')+(v.canShare?'.'+WishLock.parts(k)[2]:''),old=v.note||{}
 const backToGroup=()=>go(join||k)
 if(v.community&&edit&&wishesClosed(v)){
  form('Your wish',bauble(old.ornament)+'<p class="letter">'+esc(old.text)+'</p><small>Signing is paused or closed. You can still withdraw your wish.</small>'+btn('withdraw','Withdraw my wish')+(join?btn('backGroup','Back to tree'):''),v.name)
  action('withdraw',withdraw)
  if(join&&!owner&&!v.firstGroup)action('backGroup',backToGroup)
  return
 }
 let photo=old.photo,active=true
 let chosen=design(old.ornament)||ornaments[0]
 // Reusing an old practice wish may bring its words, never its photo.
 if(!edit)photo=null
 if(!v.practice&&wishesClosed(v)&&!edit){
  form(v.thankYou?'A thank-you from '+v.name:'Wishes have closed',groupLine(v)+
   (v.thankYou?'<p class="letter" dir="auto">'+esc(v.thankYou)+'</p>':'')+
   '<p>Want to say something personal? Reach out to '+esc(v.name)+' directly.</p>'+treeLink+passAlong(),
   v.thankYou?'For everyone':'For '+v.name,'letter')
  bindTree(v,k,api);bindPassAlong();return
 }
 if(edit&&wishesClosed(v)){
  form('Your note for '+v.name,groupLine(v)+sharedThanks(v)+bauble(old.ornament)+'<p>The tree is open. You can still withdraw this note. Copies already saved will remain.</p><p class="letter">'+esc(old.text)+'</p>'+(photo?'<img alt="Your attachment" src="'+esc(photo)+'">':'')+treeLink+'<button class="quiet" id="withdraw">Withdraw my wish</button>')
  bindTree(v,k,api)
  $('withdraw').insertAdjacentHTML('beforebegin',primary('backReceipt','Back to my wish'))
  action('backReceipt',()=>receipt(v,k,old,false,join,owner))
  action('withdraw',withdraw);return
 }
 form((v.firstGroup?'Hang the first ornament on ':edit?'Edit your wish for ':'Leave a little Christmas wish for ')+v.name,`${v.community?'':groupLine(v)}<p class="mini">${v.firstGroup?'Add your wish, then invite friends.':v.community?'Group tree · '+esc(v.sender)+' invited you':sample?'Sample invitation · Nothing will be sent':v.practice?'Practice only · Nothing will be sent':v.ongoing&&v.now>=v.when?'Open now · Friends can still sign':v.immediate?'Test tree · Sign before '+esc(v.name)+' claims the tree.':'Opens '+esc(date(v))}</p>
 ${v.ongoing?sharedThanks(v):''}
  ${v.community?(join&&!owner&&!v.firstGroup?btn('backGroup','Back to the tree'):''):v.practice?'':treeLink}
 <label>Your name<input id="author" maxlength="36" value="${esc(old.from||(v.community&&join?read('signature-'+join):'')||(v.personal||v.firstGroup?v.sender:''))}"></label>
 <fieldset class="ornamentPicker"><legend>Your ornament</legend>

 <div class="ornamentGrid">${ornaments.map(d=>`<label><input type="radio" name="ornament" value="${d.id}" aria-label="${d.name}" ${chosen===d?'checked':''}>${bauble(d.id,true)}</label>`).join('')}</div></fieldset>
 <label for="text">Your wish</label>
 <p id="prompt" aria-live="polite" aria-atomic="true"></p>
 <button id="idea" type="button" class="quiet" aria-controls="prompt">Give me another idea <span aria-hidden="true">↻</span></button>
 <textarea aria-describedby="prompt" rows="3" maxlength="1200" id="text" placeholder="Use the idea above or write your own…">${esc(old.text||'')}</textarea>
 ${photo?`<div id="photobox"><img id="thumb" src="${esc(photo)}" alt="Your attachment"><button class="quiet" id="remove">Remove photo</button></div>`:''}
 ${!v.community&&v.canShare&&v.moderated?'<small id="privateIntro">Only you, the sender (tree organiser) and the recipient can read your private wish. Keep your links private.</small>':''}
 ${v.community?'<input type="hidden" id="visibility" value="shared">':v.canShare?`<label for="visibility">Wish visibility</label>
 <select id="visibility"><option value="private">Private</option><option value="shared" ${old.shared?'selected':''}>Everyone with the invitation</option></select>
 `:''}
 ${v.practice?'':'<div id="wishAccess">'+(v.canShare?'':wishPrivacy(v,false,old.shared))+'</div>'}
 <div class="actions">${v.practice?'<button id="practiceBack" class="secondary">Back</button>':''}<button class="primary" id="review">Preview wish</button></div>
 ${edit?'<button class="quiet" id="withdraw">Withdraw my wish</button>':''}
 `,v.practice?'Practice tree':edit?'Your wish':v.personal?'Your tree':owner?'Your tree':(v.sender||'A friend')+' invited you','','composer')
 if(!edit&&!v.practice&&!sample&&!v.immediate){
  $('text').addEventListener('input',()=>recordAction('wish_starts'),{once:true})
 }
 if(v.canShare){
  const describe=()=>{
   const shared=$('visibility').value==='shared'
   if($('privateIntro'))$('privateIntro').hidden=shared
   $('wishAccess').innerHTML=wishPrivacy(v,shared,old.shared)
  }
  $('visibility').onchange=describe
  describe()
 }
 if(v.community){
  if(join&&!owner&&!v.firstGroup)action('backGroup',backToGroup)
  if(edit){
   $('withdraw').insertAdjacentHTML('beforebegin',btn('copyEdit','Copy my private edit link')+'<div id="editStatus" role="status"></div>')
   action('copyEdit',()=>copy(base+k,'editStatus','Private edit link copied.','Edit link'))
  }
 }else if(!v.practice)bindTree(v,k,sample?async()=>({ornaments:sample}):api)
 if(edit&&!v.practice&&!v.community){
  $('review').insertAdjacentHTML('afterend',btn('cancelEdit','Cancel changes'))
  action('cancelEdit',()=>receipt(v,k,old,false,join,owner))
 }else if(v.previous){
  $('review').insertAdjacentHTML('afterend',btn('previousWish','Back to my saved wish'))
  action('previousWish',async()=>{
   const saved=await api('view',{key:v.previous})
   receipt({...saved,personal:v.personal},v.previous,saved.note,false,join,owner)
  })
 }else if(owner&&!v.firstGroup){
  $('review').insertAdjacentHTML('afterend',btn('backHub','Back to the tree'))
  action('backHub',()=>go(owner))
 }

 if(v.practice)action('practiceBack',()=>go('practice'))
 let idea=0
 function suggest(){
  $('prompt').textContent=wishIdea(chosen.id,v.community?'someone in this group':v.name,idea)
 }
 suggest()
 $('idea').onclick=()=>{idea++;suggest()}
 for(const input of document.querySelectorAll('.ornamentGrid input'))input.onchange=()=>{
  chosen=design(input.value);idea=0;suggest()
 }
 if(photo)$('remove').onclick=()=>{photo=null;$('photobox').remove()}
 async function withdraw(){
  if(v.practice){if(confirm('Remove this practice note?'))changePractice(v,k,null);return}
  if(confirm('Remove this note? Any downloaded copies remain.')){await api('withdraw',{key:k});if(join)forgetEdit(join,k)
   if(v.community&&join)return go(join)
   form('Wish withdrawn','<p id="withdrawn">Your edit link no longer works. You can close this page.</p>'+(owner?btn('backHub','Back to the tree'):''),'For '+v.name,'letter')
   if(owner)action('backHub',()=>go(owner))}
 }
 if(edit)action('withdraw',withdraw)
 action('review',()=>{
 const shared=v.canShare&&$('visibility').value==='shared'
 let from=$('author').value.trim(),text=$('text').value.trim(),type=chosen.type,ornament=chosen.id
 if(!text||!from){$(from?'text':'author').focus();throw Error('Please enter your name and a message.')}
 const dialog=$('sheet')
 $('content').innerHTML='<h2 id="heading">From '+esc(from)+'</h2>'+bauble(ornament)+(photo?'<img class="photo" alt="Preview" src="'+esc(photo)+'">':'')+'<p class="letter">'+esc(text)+'</p>'+wishPrivacy(v,shared,old.shared,true)+'<div class="actions"><button class="secondary" id="change">Edit</button><button class="primary" id="submitNote">'+(edit?'Save changes':v.practice?'Save practice wish':v.community?'Add to our tree':'Add to '+esc(v.name)+'’s tree')+'</button></div><p id="err" class="err" role="alert"></p>'
 openSheet('text');$('change').onclick=()=>dialog.close()
 if(sample){
  $('submitNote').remove()
  return
 }
 $('submitNote').onclick=async()=>{if(!active)return;active=false;$('submitNote').disabled=true
 try{if(v.practice){changePractice(v,k,{from,text,type,photo,ornament});dialog.close();return}
 const save=$('submitNote'),label=save.textContent
 $('err').textContent=''
 save.textContent='Saving your wish…';$('change').disabled=true
 const hold=e=>e.preventDefault()
 dialog.addEventListener('cancel',hold)
 try{
  let result
  try{result=await api(edit?'update':'add',{key:k,id,expectedApproval:v.approvalRequired,from,text,type,ornament,shared,moderated:v.moderated,pub:v.pub,removePhoto:!!old.photo&&!photo})}
  catch(err){
   if(err.status===412){
    v.approvalRequired=false
    $('visibility').onchange()
    dialog.close()
    active=true
    $('issue').textContent=err.message
    $('visibility').focus()
    return
   }
   if(err.status===409&&/opening time/.test(err.message)){
    $('err').textContent='Signing has closed. Your words are still here to copy and send directly.'
    save.hidden=true
    $('change').textContent='Back to my words'
    $('review').textContent='Copy my words'
    $('review').onclick=()=>copy($('text').value,'issue','Your words were copied.','Your wish')
    return
   }
   if(err.status)throw err
   save.textContent='Checking your wish…'
   const check=await api('view',{key:id}).catch(()=>null)
   result=check
   if(!check||!!check.note?.shared!==!!shared||!['text','type','from','photo','ornament'].every(x=>(check.note?.[x]||null)===({text,type,from,photo,ornament}[x]||null)))throw err
  }
  dialog.close()
  if(!edit&&!v.immediate){recordAction('wishes_added');if(result.firstWish)recordAction('first_wishes')}
  if(join&&!edit)rememberEdits(join,[id,...savedEdits(join)])
  if(join&&v.community)remember('signature-'+join,from)
  if(v.community){
   if(owner)return go(owner)
   if(!join)return go(k)
   try{await enterGroup(await api('view',{key:join}),join,{ornament,from,approvalRequired:!!result.approvalRequired})}
   catch{form('Wish saved',primary('backGroup','Return to the tree'),v.name);action('backGroup',backToGroup)}
   return
  }
  receipt({...v,approvalRequired:!!result.approvalRequired,approved:false},id,{from,text,type,photo,ornament,shared},edit,join,owner)
 }finally{dialog.removeEventListener('cancel',hold);save.textContent=label;if($('change'))$('change').disabled=false}
 }catch(e){active=true;if($('err')){$('err').textContent=e.message;$('submitNote').disabled=false}else $('issue').textContent=e.message}}
 })
}
export async function route(start,confirmed){
 titleForTree()
 let k=location.hash.slice(1)
 if(site&&k.startsWith('reminder-')){
  const original=await recoverReminder(k)
  if(!original){
   form('Use your original link','<p id="reminderHelp">This shortcut needs the browser where you set the reminder. Try that browser, or use your saved organiser link or the original message.</p>'+primary('home','Back home'),'Christmas reminder','key','hero')
   action('home',()=>go(''))
   return
  }
  k=original
  history.replaceState(null,'','#'+k)
 }
 if(k==='privacy')return privacy()
 if(!site||k==='demo')return start(null,site?await identify(measure()):null)
 if(!k)return landing(start)
 if(k==='group')return create(context,false,false,history.state?.preset||{})
 if(k==='personal')return create(context,false,true)
 if(k==='create'||k==='setup')return create(context,k==='setup')
 if(k==='practice'||k.startsWith('practice-'))return practiceRoute(k,start)
 try{
 if(confirmed)k=confirmed.secret
 let v=await api('view',{key:k})
 if(confirmed&&v.role!=='recipient')throw Error('Please reopen your original link.')
 titleForTree(v)
 if(v.role==='gift'&&v.now>=v.when){
  const onCover=(secret,first)=>route(start,{secret,first})
  const secret=await claimGift(v,k,api,key,onCover)
  if(!secret)return
  k=secret
  v=await api('view',{key:k})
  if(v.role!=='recipient')throw Error('Use your private recovery link.')
 }
 if(v.role==='join'&&!v.immediate)recordAction('invitation_opens')
 if(v.community&&v.role==='join')return await enterGroup(v,k)
 if(v.role==='owner'&&v.community&&!v.count&&!wishesClosed(v)&&(read('new')===k||history.state?.created))return firstGroupWish(v,k)
 if(v.role==='owner'&&history.state?.personal){
  history.replaceState(null,'')
  if(!v.count&&!wishesClosed(v))return compose({...v,role:'join',personal:true},v.join,v.join,k)
 }
 if(v.role==='owner')return manage(v,k,context)
 if(v.role==='join')return await writer(v,k)
 if(v.role==='edit')return compose(v,k)
 if(v.notes?.length){
  const opened=v.index?await collection(v,k):checkGift(v)
  opened.copyRecovery=()=>copyRecovery(k)
  opened.thankYou=v.thankYou
  opened.publishThanks=payload=>api('thanks',{...payload,key:k})
  opened.foldClaim=!!confirmed?.first
  return start(withLights(opened,v.lights),confirmed?.first||await identify(measure()))
 }
 if(v.notes){
  if(!v.immediate)recordAction('recipient_opens')
  form('Merry Christmas, '+v.name+'!',`${groupLine(v)}<p id="greeting">Thinking of you today and wishing you a little Christmas magic.</p><div class="signature">With love, ${esc(v.sender||'your friends')}</div>`+passAlong(true),'For '+v.name,'tree','hero');bindPassAlong(true)
  return
 }
 locked(v,k)
 }catch(e){
  titleForTree()
  const missing=e.status===404
  form(missing?'Tree unavailable':'Couldn’t load this tree',`<p>${missing?'Ask the person who shared this link for the latest one.':e.linkError?esc(e.message):'Check your connection and try again.'}</p>
   ${missing?primary('home','Back home'):primary('retry','Try again')}`,'Little Lights','parcel','hero')
  if(missing)action('home',()=>go(''))
  else action('retry',()=>location.reload())
 }
}

function privacy(){
 form('How we protect your wishes',`
 <div class="policy">
 <p><strong>On new trees, your words are encrypted on your device.</strong> The app creator can’t read your words from the database alone. It stores encrypted wishes without the key needed to read them. The organiser can review them. Anyone with a group tree link can read included wishes when the tree opens.</p>
 <p>Names, group titles and ornament choices are visible to the service. Older trees may store readable text.</p>
 <p><a href="https://github.com/friedbeef1/christmas-globe-privacy" target="_blank" rel="noopener noreferrer">Check the published code and release</a></p>
 <h3>Try encryption here</h3>
 <p>Use made-up words. This example runs on this page with fresh keys and the same encryption as a real tree. It sends and saves nothing.</p>
 <label for="exampleWish">Sample wish</label><textarea autocomplete="off" spellcheck="false" id="exampleWish" maxlength="1200" rows="2">Thanks for saving me a seat.</textarea>
 ${primary('tryLock','Encrypt and open my example')}
 <div id="lockResult" hidden aria-live="polite"><h4>Encrypted wish text</h4><pre id="cipher"></pre><h4>Decrypted wish</h4><p id="plain"></p></div>
 <p>This example checks one message on this device. It can’t prove what the server runs or what every visitor receives. A changed website could read words or keys in your browser.</p>
 <h3>Who can read my wish?</h3><p><a href="https://friedbeef1.github.io/christmas-globe/" target="_blank" rel="noopener noreferrer">Read the guide and privacy table</a></p>
 <p><strong>You</strong> can read and edit your own wish with your edit link. Only you can change your words.</p>
 <p><strong>The sender</strong> is the tree organiser. On new personal trees, anyone with the organiser link can see signed names and read or remove wishes even after opening. On older trees review ends at claim. This includes private wishes, even when approval is off. The organiser could keep a copy. Older trees without review show the organiser names and counts only.</p>
 <p><strong>The recipient of a personal tree</strong> can read and save all included wishes after claiming the tree. If approval is on, only approved versions appear. An edit needs fresh approval. Turning approval off includes pending wishes immediately.</p>
 <p><strong>Other friends on a personal tree</strong> see only a dim ornament for a private wish. If you choose “Everyone with the invitation”, anyone with that link can read your name and wish immediately, or once approved if review is on. Links can be forwarded. Switching back to private cannot recall copies. Older trees may have no sharing option.</p>
 <p><strong>Group trees.</strong> Anyone with the group link can read included names and wishes, immediately or from Christmas Day as shown before signing. The organiser can open a scheduled tree early. The organiser can always review and remove them. When approval is on, new and edited wishes wait for approval. The link can be forwarded. No one needs to claim a group tree.</p>
 <p>Even on a group tree, keep your organiser and edit links to yourself. Share only the group invitation.</p>
 <p><strong>Why are the links so long?</strong> Each link includes its own access code so you don’t need an account. The invitation has a separate key for shared wishes. The secret after # stays in your browser when you open a link. For new trees we store a lookup code and encrypted keys. The website needs the secret in your link to unlock them.</p>
 <p>Personal trees open immediately by default. Scheduled trees open at midnight on 25 December in the chosen time zone unless the organiser opens them early. Friends can keep signing new trees after opening. The first person to claim the tree gets recipient access. We don’t check identity. The organiser has the recipient link and could claim it first. Share it privately. The server enforces the date and claim. Someone with both the encrypted records and the full recipient or organiser link could read them earlier.</p>
 <h3>Privacy policy</h3>
 <p>We use Cloudflare to serve trees and store names, group titles, opening times, ornaments, categories, link identifiers and encrypted wishes. These details except the wish text are readable. So is a shared thank-you. Keep private details out of those fields. Cloudflare handles connection information such as IP addresses for delivery and abuse prevention. No account or email is needed.</p>
 <p>Older trees without the encryption notice store readable wishes and may include photos. Adding a wish there keeps the older format. Practice stays in this tab.</p>
 <h3>Anonymous daily counts</h3>
 ${usageControl('shareCounts')}
 <p>This setting only affects counting. It never changes who can read your wishes. You can also change it in Help and settings. Your choice lasts until you change it or clear site data.</p>
 <p>We count home page views, sample and recipient openings, new trees, wishes added and taps to share on WhatsApp. We count invitation openings, when someone starts writing, when an empty tree gets a wish, group trees created and how often contributors start and create trees or recipients create one. A tap doesn’t tell us whether you sent anything.</p>
 <p>We combine counts by Malaysia day and send only daily totals to Google Analytics. Turning this off stops new counts. We can’t separate past counts to remove them. We leave out names, wishes, reports, private links, keys, visitor IP addresses and device details. We don’t record sessions or track individual visitors. We skip counting when your browser sends Global Privacy Control or Do Not Track.</p>
 <h3>Problem reports</h3>
 <p>Opening the form sends nothing. When you select Send report, the text you enter goes to James’s private Little Lights inbox in Cloudflare. Authorised administrators can read it. A daily cleanup removes reports older than 30 days. Leave out private wishes, links and personal details. The form doesn’t attach screenshots or tree details. A random reference helps check delivery and prevent duplicates.</p>
 <h3>Copies and recovery</h3>
 <p>If you leave recovery on, this browser keeps up to ten private organiser shortcuts. Anyone using it can open them from Your trees. Forget removes a shortcut without deleting the tree. Clearing browser data loses these shortcuts. Save your private organiser link separately so you can return to send the tree.</p><p>Your chosen sharing app receives the message and link you choose to share when you open it. Keep private links out of groups. Browser history, clipboard, chat copies and device backups can contain keys. Calendar shortcuts need the original browser. Earlier downloads may contain readable wishes. Keep them private.</p>
 <p>Keep the edit and organiser links safe. After claiming, save the recovery link privately. The claiming browser remembers access. If you lose it and the recovery link, we can’t restore your access. A sender can resend an unclaimed tree from their organiser link.</p>
 <p>We keep trees until the organiser deletes them. Writers can withdraw their wish through their edit link. The recipient can remove their shared thank-you. Removal from the tree cannot recall saved copies or instantly erase provider backups.</p>
 <details class="sourceInfo"><summary>Open source on GitHub · MIT</summary>
 <p>Explore the code on GitHub at ${sourceLink}. You can use, change and share the original project code, even commercially, under the MIT licence. Keep the copyright and licence notice with copies or substantial portions of the software. The public repository includes sample wishes and its own music. Your tree and private links stay out of it.</p>
 <p>Compare the version in Help with the release listed on GitHub. The checker compares every byte of the public page. If it differs, the page is unverified. Never paste a private link into a checker.</p>
 </details>
 </div>`+btn('home','Back to Little Lights'),'Privacy · 19 December 2026')
 action('home',()=>go(''))
 bindUsage('shareCounts')
 action('tryLock',async()=>{
  const n={from:'Friend',type:'Memory',ornament:'star',text:$('exampleWish').value}
  if(!n.text.trim())throw Error('Enter a sample wish.')
  const input=$('exampleWish')
  const pair=await WishLock.generate()
  const text=await WishLock.seal(pair.pub,n,WishLock.editKey())
  const plain=await WishLock.open(pair.pub,{...n,text},pair.priv)
  if(!input.isConnected||input.value!==n.text)return
  $('cipher').textContent=text
  $('plain').textContent=plain
  $('lockResult').hidden=false
 })
 $('exampleWish').oninput=()=>{$('lockResult').hidden=true;$('plain').textContent='';$('cipher').textContent=''}
}
