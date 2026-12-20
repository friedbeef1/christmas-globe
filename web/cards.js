import {count as recordAction} from './counts.mjs'
import {icon} from './icons.js'
const $=id=>document.getElementById(id)
export const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const local=['127.0.0.1','localhost'].includes(location.hostname)
export function openWhatsApp(text,action){
 if(action)recordAction(action)
 window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener,noreferrer')
}
export const base=location.origin+'/#'
export const invitationLink=join=>location.origin+'/?invite#'+join
export const art=id=>`<img class="art" data-art="${id}" alt="" src="${ILLUSTRATIONS[id]}">`
export const btn=(id,label,cls='quiet',glyph='')=>`<button class="${cls}" id="${id}">${glyph?icon(glyph):''}<span>${esc(label)}</span></button>`
export const primary=(id,label,glyph)=>btn(id,label,'primary',glyph)
export function action(id,fn){
 $(id).onclick=async e=>{
  const b=e.currentTarget
  b.disabled=true
  try{if($('issue'))$('issue').textContent='';await fn()}
  catch(err){if($('issue')){$('issue').textContent=err.message;$('issue').scrollIntoView({block:'nearest'})}}
  finally{b.disabled=false}
 }
}
export function form(title,body,tag='Little Lights',image='',cls=''){
 const el=$('portal')
 el.hidden=false
 el.className='cards '+cls
 el.innerHTML=`<div class="inside"><div class="eyebrow">${esc(tag)}</div>${image?art(image):''}<h2 tabindex="-1">${esc(title)}</h2>${body}<p id="issue" role="alert" class="err"></p></div>`
 el.scrollTop=0
 document.querySelector('header #more')?.remove()
 el.querySelector('h2').focus({preventScroll:true})
}
export const zoneName=v=>v.zone.split('/').at(-1).replaceAll('_',' ')
export const yearOf=v=>Number.isFinite(v.when)?Number(new Intl.DateTimeFormat('en-US',{timeZone:v.zone,year:'numeric'}).format(v.when)):undefined
export const groupLine=v=>v?.group?'<div class="groupName" dir="auto">'+esc(v.group)+'</div>':''
export const wishesClosed=v=>v.community?v.gathering!=='open':v.immediate?v.claimed:!v.ongoing&&v.now>=v.when
export const date=v=>'25 Dec '+yearOf(v)+' at midnight in '+zoneName(v)
export function read(k){try{return sessionStorage.getItem('globe-'+k)}catch{return null}}
export function remember(k,v){
 try{if(v)sessionStorage.setItem('globe-'+k,v);else sessionStorage.removeItem('globe-'+k);return true}catch{return false}
}
// The raw payload only appears when the user explicitly requests a manual copy.
export async function copy(text,status,success,label){
 const box=$(status)
 try{await navigator.clipboard.writeText(text);box.textContent=success;return true}
 catch{
  box.innerHTML=`<label>${esc(label)}<textarea id="${status==='editStatus'?'manualEditCopy':'manualCopy'}" readonly rows="3"></textarea></label><small>Use Copy on your device to copy the selected text.</small>`
  const input=box.querySelector('textarea')
  input.value=text;input.focus();input.select();input.setSelectionRange(0,text.length)
  return false
 }
}
// Triggers may be disabled during an action or redrawn before a dialog opens.
let pendingRestore
export function openSheet(returnTo){
 const sheet=$('sheet'),target=$(returnTo),previous=document.activeElement
 if(pendingRestore)sheet.removeEventListener('close',pendingRestore)
 sheet.showModal()
 // A queued close from the previous draft may arrive after this one opens.
 function restoreFocus(){
  if(sheet.open)return
  sheet.removeEventListener('close',restoreFocus)
  pendingRestore=null
  // Never take focus back after the user has moved on to another control.
  const active=document.activeElement
  if(target?.isConnected&&(active===previous||active===document.body||sheet.contains(active)))target.focus()
 }
 pendingRestore=restoreFocus
 sheet.addEventListener('close',restoreFocus)
}
function reassurance(v){
 return (v.pub?'🔒 Encrypted wishes. ':'')+'No sign-up. No downloads.'
}
export function linkInfo(v){
 const why=v.pub?'The extra letters and numbers after # carry a key for this tree. It gives you access without signing in. Your browser keeps that part out of the request when it loads the page.':'The part after # gives access to this tree without an account.'
 return '<details class="linkInfo"><summary>Why is the link so long?</summary><small>'+why+' Keep the link intact when you share it.</small></details>'
}
function invitationTiming(v){
 if(v.immediate)return 'This test tree closes when '+v.name+' claims the tree.'
 if(!v.ongoing)return 'Please sign by the end of 24 Dec '+yearOf(v)+', '+zoneName(v)+' time.'
 return v.now>=v.when?v.name+' can open the tree now.':v.name+' can open the tree at midnight on 25 Dec '+yearOf(v)+', '+zoneName(v)+' time, unless it opens early.'
}
function approvalLine(v){
 return v.approvalRequired?'\nOnly approved wishes appear on the tree.':''
}
function groupMessage(v){
 const invite=wishesClosed(v)?'Come see our Christmas tree 🎄':'Hey! Let’s fill our Christmas tree with little thank-yous 🎄\nHang an ornament and tell someone in our group why you’re grateful for them.'
 return invite+'\nAnyone with this link can read included wishes '+(v.sealed?'from '+date(v)+', unless the organiser opens it early.':'now.')+approvalLine(v)
}
export function friendInvitation(v,join){
 return (v.group?v.group+'\n\n':'')+'Hey, I just left a little Christmas wish for '+v.name+' 🎄\nCome add yours too! Let’s fill up the tree ❤️\n'+invitationTiming(v)+approvalLine(v)+'\n\n'+reassurance(v)+'\n'+invitationLink(join)
}
export function share(v,invite,trigger='passLink'){
 const spread=!v
 const practice=v?.practice,opened=v?.now>=v?.when
 // Describe only the wishes currently included. Never reveal the count or a signature.
 const included=v?.approvalRequired?v.approvedCount:v?.count??v?.notes?.length
 const greeting=!included?'Sending you warm Christmas wishes and a little Christmas magic.':
  included===1?'There’s a Christmas wish for you inside this snow globe.':
  'We’ve tucked our Christmas wishes for you inside this snow globe.'
 const lines=spread?'This is quite cute 🎄\nMake a tree of thank-yous with friends. Free, no sign-up.':v.community?groupMessage(v):invite?
  'Hey! I’m making a little Christmas tree for '+v.name+' 🎄\nWhat’s one thing you’d love to thank '+v.name+' for? Even a sentence would mean a lot. ❤️\n'+invitationTiming(v)+approvalLine(v):
  'Hi '+v.name+',\nMerry Christmas! 🎄 '+greeting+'\n'+(practice||opened?'You can open it now.'+(included?' Tap a glowing ornament to read a wish.':''):'It opens at midnight on 25 Dec '+yearOf(v)+', '+zoneName(v)+' time.')+approvalLine(v)
 const sign=spread?'':(invite?'':'With love, ')+(v.sender||'your friend')
 // Forward only the site invitation. Gift, organiser and edit links stay separate.
 const link=spread?base+'create':!invite?location.origin+'/?open#'+v.gift:
  v.community&&wishesClosed(v)?base+v.join:invitationLink(v.join)
 const personal=!spread&&!invite&&!v.community
 const text=spread?lines+'\n\n'+link:(!personal&&v.group?v.group+'\n\n':'')+lines+'\n\n'+sign+(personal&&v.group?'\n'+v.group:'')+'\n\n'+reassurance(v)+'\n'+link
 const dlg=$('sheet')
 const hint=practice?'Practice only. Nothing will be sent.':local?
  'Preview only. Opens '+(spread?'a new tree':invite?'the wish form':'the wishes')+' on this Mac. Nothing will be sent.':
  'Choose '+(spread||invite?'a chat':v.name+'’s chat')+' in WhatsApp. You can edit the message before sending.'
 const label=local?(spread?'Preview new tree':invite?'Preview invitation':'Preview wishes'):'Open WhatsApp'
 $('content').innerHTML=`<div class="eyebrow">${spread?'Little Lights':invite?'For friends':'For '+esc(v.name)}</div>
 ${art(spread?'tree':invite?'letter':'parcel')}<h2 id="heading">${spread?'Share Little Lights':invite?'Invite friends':'Ready for '+esc(v.name)}</h2>
 <div id="draft">${personal?'':groupLine(v)}<span style="white-space:pre-line">${esc(lines)}</span><div class="sign">${esc(sign)}</div>${personal?groupLine(v):''}
 ${spread||practice?"":"<small>"+reassurance(v)+"</small>"}
 ${practice?'':`<small>${icon('link')}${spread?'Opens a new tree. Your tree and wishes stay private.':(invite?'Invitation':'Private tree')+' link included'}</small>`}</div>
 ${!spread&&!invite&&!practice&&v.approvalRequired&&v.canReview?'<small>'+v.approvedCount+' approved · '+(v.count-v.approvedCount)+' pending. Only approved wishes will be included. '+(v.ongoing?'Edits need fresh approval.':'Claiming closes review.')+'</small>':''}
 ${!spread&&!invite&&!practice&&!included?'<small>No wishes yet. Without a wish, '+esc(v.name)+' will see a greeting only.</small>':''}
 <div class="send">${!spread&&!invite&&!practice?'<small>Send only to '+esc(v.name)+'. The first person to claim the tree can read the wishes.</small>':''}<small>${esc(hint)}</small><div id="copyStatus" role="status"></div>
 ${practice?'':primary(local?'previewShare':'whatsapp',label,local?'arrow':'chat')+btn('copyMessage',spread?'Copy message':invite?'Copy invitation':'Copy message')}
 ${spread||practice?'':linkInfo(v)}
 </div>${btn('cancelShare','Back','quiet','back')}`
 openSheet(spread?trigger:invite?'inviteMessage':$('giftMessage')?'giftMessage':'more')
 $('cancelShare').onclick=()=>dlg.close()
 if(practice)return
 const editStatus=spread&&trigger==='passLink'&&$('editStatus')
 action('copyMessage',async()=>{
  if(spread&&$('inviteStatus'))$('inviteStatus').textContent=''
  const copied=await copy(text,'copyStatus',(invite?'Invitation':'Message')+' copied with its link.',spread?'Website message':invite?'Invitation and link':'Christmas wishes and link')
  if(editStatus?.isConnected){
   // Manual copying has no reliable success signal. Clear stale instructions.
   editStatus.textContent=copied?'Website message copied. To keep your edit link, copy it again.':''
   $('copyEdit').querySelector('span').textContent='Copy private edit link'
  }
 })
 $(local?'previewShare':'whatsapp').onclick=()=>{
  if(local)window.open(link,'_blank','noopener,noreferrer')
  else openWhatsApp(text,v?.immediate?null:spread?'whatsapp_app':invite?'whatsapp_invites':'whatsapp_trees')
  dlg.close()
 }
}
