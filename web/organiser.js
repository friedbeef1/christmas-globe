import {saveTree} from './recent.js'
import {bauble} from './baubles.js'
import {sharedThanks} from './thanks.js'
import {treeLink,bindTree} from './tree.js'
import {action,base,btn,copy,recipientLink,date,wishesClosed,esc,form,groupLine,primary,read,remember,share} from './cards.js'
import {offerReminder,reminderButton} from './reminders.js'
export function organiserHint(v){
 const who=v.community?'your group':esc(v.name)
 return `Save your private organiser link. You’ll need it to come back and send the tree to ${who}. Keep it to yourself. Use “Give the tree” to share.`
}
const $=id=>document.getElementById(id)

// Start clipboard access in the tap gesture, even when WebKit needs to
// wait for the server to confirm that there are included wishes.
export function bindRecipientCopy(load){
 const status=$('recipientStatus')
 if(!status)return
 action('copyRecipient',async()=>{
  status.replaceChildren()
  if($('editStatus'))$('editStatus').textContent=''
  const ready=load().then(fresh=>{
   if(!status.isConnected||!fresh?.gift||fresh.community)throw Error('No recipient link available.')
   return fresh
  })
  const clipboard=navigator.clipboard
  let pending
  if(clipboard?.write&&window.ClipboardItem){
   const data=ready.then(v=>new Blob([recipientLink(v)],{type:'text/plain'}))
   data.catch(()=>{}) // Permission can fail before the clipboard consumes the promise.
   try{pending=clipboard.write([new ClipboardItem({'text/plain':data})]).then(()=>true,()=>false)}
   catch{} // Fall back to writeText or manual selection below.
  }
  const fresh=await ready
  if(!status.isConnected)return
  const success='Link copied. Paste it into a chat or email.'
  if(pending&&await pending)status.textContent=success
  else await copy(recipientLink(fresh),'recipientStatus',success,'Private link for '+fresh.name)
 })
}

// Personal receipts and signed group trees share the same delivery choices.
export function collectionActions(first=false,v={},blocked=false){
 const ready=!first&&!blocked
 const give=ready?primary('giftMessage','Give the tree','tree'):''
 const invite=btn('inviteMessage',first?'Invite friends':'Invite more friends',ready?'secondary':'primary','chat')
 const another=first?'':btn('anotherWish','Add another wish','secondary','tree')
 const now=v.ongoing&&v.now>=v.when
 return '<div class="groupActions">'+give+(ready&&now?btn('copyRecipient','Copy link','secondary','copy'):'')+invite+another+(now?'':reminderButton(true))+'</div>'
}
export function deliveryActions(v){
 if(wishesClosed(v))return primary('giftMessage','Give the tree','tree')
 return collectionActions(false,v)+(v.ongoing&&v.now>=v.when?'<div id="recipientStatus" role="status"></div>':releaseButton(v))
}
function releaseButton(v){
 return v.sealed||!v.community&&v.moderated&&v.now<v.when?btn('releaseTree','Open early instead'):''
}
export function bindRelease(v,key,api){
 if(!$('releaseTree'))return
 action('releaseTree',async()=>{
  const notice=v.community?'Everyone with the group link will be able to read included wishes immediately.':'Anyone who already has the private recipient link can claim the tree immediately.'
  const legacy=!v.ongoing&&!v.community?' Signing and edits on this older tree will close immediately.':''
  if(!confirm(notice+legacy+' You can’t seal it again. Open now?'))return
  await api('release',{key})
  location.reload()
 })
}
export function bindOwnerReminder(v,k,api){
 if(!$('remind'))return
 action('remind',async()=>{
  const trigger=$('remind')
  // An open-today rehearsal still needs a real Christmas calendar date.
  const schedule=v.immediate?await api('schedule',{zone:v.zone}):null
  if(trigger.isConnected)offerReminder({...v,...schedule,role:'owner'},k)
 })
}

export function manage(initial,k,{api,go,titleForTree,beginPractice,write,addOrnament,firstGroupWish}){
 let v=initial,active=false,skip=false,pending=false
 const open=()=>wishesClosed(v)
 // Recheck server time at the opening boundary between regular polls.
 let openingTimer
 function watchOpening(){
  clearTimeout(openingTimer)
  const left=v.when-v.now
  if(!v.immediate&&left>0&&left<=20000)openingTimer=setTimeout(refresh,left)
 }
 const giftTitle=()=>v.community?v.name:v.name+'’s Christmas tree'
 const row=(title,id,label)=>`<div class="option"><span>${title}</span>${btn(id,label)}</div>`
 function access(){
  active=false
  form('Save your private link',`<p>${organiserHint(v)}</p><small>Anyone with this link can ${v.community||v.ongoing?'review and remove wishes and ':v.moderated?'read and remove wishes before the tree is claimed and ':''}manage this tree.</small>
   <div id="ownerStatus" role="status"></div>
   ${primary('copyOwner','Copy my private link','copy')}${btn('skipOwner','Continue without copying my link')}`,'Just for you','key','hero')
  action('copyOwner',copyPrivate)
  action('skipOwner',()=>{skip=true;hub()})
 }
 async function copyPrivate(){
  const target=$('ownerStatus')
  const ok=await copy(base+k,'ownerStatus','Private link copied.','Private organiser link. Keep this just for you.')
  if(!target.isConnected||!ok)return
  skip=false
  form('Private link copied',`<p>Paste it into your private notes before copying anything else. Open it later and choose “Give the tree”. Keep this link private.</p><div id="ownerStatus" role="status"></div>
   ${primary('continueGift','Continue to '+v.name+'’s tree')+btn('copyOwner','Copy again')}`,'Just for you','key','hero')
  action('copyOwner',copyPrivate);action('continueGift',hub)
 }
 const total=n=>n.toLocaleString('en-US')+(n===1?' signed wish':' signed wishes')
 async function review(slot,start){
  const {note,ref,approvalRequired,approved}=await api('review',{key:k,slot})
  const body=bauble(note.ornament)+(v.canShare?'<small>'+(note.shared?'Everyone with the invitation':'Private wish')+'</small>':'')+'<p class="letter reviewText" dir="auto">'+esc(note.text)+'</p>'
  const decision=approvalRequired?(approved?'<small>Approved for the tree</small>':note.unreadable?'<small>Unable to approve an unreadable wish.</small>':primary('approveWish','Approve for '+v.name)):''
  function show(confirming){
   form(confirming?'Remove this wish?':'From '+note.from,body+
    (confirming?'<small>This permanently removes the wish and its ornament from '+esc(v.name)+'’s tree. You can’t undo this.</small>'+
     primary('cancelRemoval','Keep wish')+btn('confirmRemoval','Yes, remove wish','secondary'):
     decision+'<small>You can remove this wish, but only the writer can edit it.</small>'+btn('removeWish','Remove wish','secondary'))+
    btn('backHub','Back to wishes'),giftTitle())
   action('backHub',()=>signers(start))
   if($('approveWish'))action('approveWish',async()=>{
    const trigger=$('approveWish')
    $('removeWish').disabled=$('backHub').disabled=true
    try{
     await api('approve',{key:k,slot,ref})
     await signers(start)
    }finally{if(trigger.isConnected)$('removeWish').disabled=$('backHub').disabled=false}
   })
   if(!confirming)return action('removeWish',()=>show(true))
   action('cancelRemoval',()=>show(false))
   action('confirmRemoval',async()=>{
    $('backHub').disabled=$('cancelRemoval').disabled=true
    try{
     await api('moderate',{key:k,slot,ref})
     form('Wish removed','<p>The ornament has been taken off the tree.</p>'+primary('backHub','Back to wishes'),giftTitle())
     action('backHub',()=>signers(start))
    }catch(e){
     $('backHub').disabled=$('cancelRemoval').disabled=false
     throw e
    }
   })
  }
  show(false)
 }
 async function requireApproval(cancel){
  const off=!!v.approvalRequired
  const trigger=$('requireApproval')
  const summary=off?await api('approvalSummary',{key:k}):null
  if(!trigger.isConnected)return
  active=false
  const pending=summary?.pending, shared=summary?.shared
  const impact=pending?(pending===1?'One pending wish will':pending+' pending wishes will')+' be included for '+esc(v.name)+'.':'No wishes are waiting for approval.'
  const visible=v.community&&v.sealed?'The group still has to wait until Christmas.':shared?(shared===1?'One of these wishes will':shared+' of these wishes will')+' be readable immediately by anyone with the invitation.':''
  form(off?'Turn off approval?':'Review every wish?',(off?
   `<p>${impact} ${visible}</p>
   <small>New and edited wishes will go on the tree automatically. ${v.community?'':'Private wishes stay private. '}Removed wishes stay removed.</small>`:
   `<p>For an easier Christmas, leave approval off. You can still remove a wish if you need to.</p>
   <p>Only approved wishes will be included. ${v.community||v.ongoing?'Existing wishes will be hidden until approved. Edits need a new review. Anyone who already read a wish may have saved it.':'If none are approved, the tree will wait for your review. Check new or edited wishes before '+esc(v.name)+' claims it.'}</p>
   <small>We don’t send emails or notifications. Your tree shows how many wishes need review.</small>`)+
   (off?primary('disableApproval','Turn off approval'):primary('enableApproval','Only send approved wishes'))+btn('backHub',off?'Cancel':'Keep approval off'),giftTitle())
  action('backHub',cancel)
  action(off?'disableApproval':'enableApproval',async()=>{
   $('backHub').disabled=true
   try{
    await api(off?'disableApproval':'requireApproval',{key:k,ref:summary?.ref})
    v=await api('view',{key:k})
    if(v.count)await signers()
    else hub()
   }finally{if($('backHub'))$('backHub').disabled=false}
  })
 }
 async function signers(start=0){
  const trigger=$('signers')||$('backHub')||$('giftMessage')||$('enableApproval')||$('disableApproval')
  const page=await api('signers',{key:k,start})
  if(!trigger.isConnected)return
  if(start&&!page.names.length)return signers()
  active=false
  v.count=page.count
  v.canReview=!!page.slots
  v.approvalRequired=!!page.approved
  v.approvedCount=page.approvedCount
  const rows=page.slots?page.names.map((name,i)=>'<li><button class="readWish" id="wish'+i+'"><bdi>'+esc(name)+'</bdi>'+(page.approved?'<span class="reviewState">'+(page.approved[i]?'Approved':'Pending')+'</span>':'')+'</button></li>').join(''):page.names.map(name=>'<li>'+(name===null?'<i>Private signature</i>':'<bdi>'+esc(name)+'</bdi>')+'</li>').join('')
  form(page.slots?'Review wishes':'Who signed?',`<p id="signedCount">${total(page.count)}</p>
   <small>${page.approved?page.approvedCount+' approved · '+(page.count-page.approvedCount)+' pending. Only approved wishes are included.' :v.community||v.ongoing?'Tap a name to review or remove a wish.':page.slots?'Tap a name to read the wish. You decide what stays in the tree. Check again for new or edited wishes before it’s claimed.':'One name per wish. Names can repeat. Only signatures appear here.'}</small>
   ${page.approved&&page.slots&&(v.community||v.ongoing)?'<small>Edits need a new review. No alerts are sent.</small>':page.approved&&page.slots?'<small>'+(!page.approvedCount&&page.count?'The tree will wait for your first approval. ':'')+'Edits need a new review. No alerts are sent. Review ends when the tree is claimed.</small>':''}
   ${page.names.includes(null)?'<small>Earlier wishes were signed before name sharing.</small>':''}
   <ol class="signers" start="${start+1}">${rows}</ol>
   <div class="actions">${start?btn('previousNames','Previous'):''}${page.next?btn('nextNames','Next'):''}</div>
   ${primary('backHub','Back to '+v.name+'’s tree')}
   ${page.slots?btn('requireApproval',page.approved?'Turn off approval':'Turn on approval'):''}`,giftTitle())
  if($('requireApproval'))action('requireApproval',()=>requireApproval(()=>signers(start)))
  page.slots?.forEach((slot,i)=>action('wish'+i,()=>review(slot,start)))
  if(start)action('previousNames',()=>signers(start-100))
  if(page.next)action('nextNames',()=>signers(page.next))
  action('backHub',()=>{hub();refresh()})
 }
 function hub(){
  titleForTree(v)
  active=true
  watchOpening()
  const first=!open()&&!v.count
  const caption=total(v.count)
  const waiting=v.canReview&&v.approvalRequired?v.count-v.approvedCount:0
  if(v.community){
   const timing=v.sealed?'Wishes open on '+date(v)+'.':'Everyone with the link can read the wishes now.'
   form(v.name,`<p id="total">${esc(caption)}</p>
    <small>${esc(timing)} ${open()?(v.gathering==='paused'?'Signing paused.':'Signing closed.'):'Anyone can forward the link.'}</small>
    ${skip?'<small>Save your organiser link in More so you can send the tree later.</small>':''}
    <div class="groupActions">${first?primary('join','Write the first wish','tree'):primary('giveGroup','Give the tree','tree')+btn('inviteMessage',open()?'Share the tree':'Invite more friends','secondary','chat')+
     btn('join',open()?'View group tree':'View the tree','secondary','tree')}
    ${!first&&!open()?btn('anotherWish','Add another wish','secondary','tree'):''}
    ${v.sealed?reminderButton(true):''}</div>${releaseButton(v)}
    ${btn('signers',waiting?'Review pending wishes ('+waiting+')':'Review wishes')}
`,'Your group tree',v.count?'filled':'tree','hero hub')
   document.querySelector('header .tools').insertAdjacentHTML('afterbegin',btn('more','More','circle'))
   action('more',settings)
   if(!first){
    action('giveGroup',async()=>share(await api('view',{key:k}),true,'giveGroup'))
    action('inviteMessage',async()=>share(await api('view',{key:k}),true))
   }
   bindRelease(v,k,api)
   if(v.sealed)bindOwnerReminder(v,k,api)
   if($('anotherWish'))action('anotherWish',()=>{active=false;addOrnament(v,k)})
   action('join',()=>first?firstGroupWish(v,k):go(v.join))
   action('signers',signers)
   return
  }
  const blocked=waiting>0&&!v.approvedCount
  const timing=v.ongoing?(v.now>=v.when?'Ready to open. Friends can keep adding wishes.':'Opens '+date(v)+'. Friends can keep adding wishes afterwards.'):v.immediate?(open()?'Tree claimed. Wishes have closed.':'Test the countdown and open today. Friends can sign until '+v.name+' claims the tree.'):first?'Opens '+date(v):'Friends can still add wishes until the tree opens on '+date(v)+'.'
  form(giftTitle(),`${groupLine(v)}<p id="total" aria-live="polite">${esc(caption)}</p>
   ${waiting?btn('signers',waiting===1?'Review 1 pending wish':'Review '+waiting+' pending wishes',blocked?'primary':'quiet'):v.canReview&&v.approvalRequired?'<small>Approval on · Nothing waiting for review</small>':''}
   ${blocked?'<small>Nothing approved yet. '+esc(v.name)+' can open the tree once you approve a wish.</small>':waiting?'<small>'+v.approvedCount+' approved. Pending wishes stay hidden until approved.</small>':''}
   ${sharedThanks(v)}<div class="treeLinks">${treeLink}</div>
   ${open()&&!v.immediate&&!v.released&&!blocked?'<small>Available since '+esc(date(v))+'</small>':''}
   ${skip?'<small>Save your private organiser link in More so you can send the tree later.</small>':''}
   ${open()&&!v.immediate?'':'<small>'+esc(timing)+'</small>'}
   ${first?collectionActions(true,v)+btn('join','Write the first wish')+releaseButton(v):
     blocked?(open()?'':collectionActions(false,v,true)+releaseButton(v)):deliveryActions(v)}
   ${open()?btn('settings','Tree settings'):''}
   <div class="treeLinks">${v.count&&!waiting?btn('signers',v.canReview?'Review wishes':'See who signed'):''}${btn('passLink','Share Little Lights')}</div>`,
   v.immediate?'Test tree':'Your tree',v.count?'filled':'tree','hero hub')
  document.querySelector('header .tools').insertAdjacentHTML('afterbegin',btn('more','More','circle'))
  action('more',settings)
  action('passLink',()=>share(null,false))
  bindTree(v,k,api)
  bindRelease(v,k,api)
  if($('signers'))action('signers',signers)
  bindOwnerReminder(v,k,api)
  if($('settings'))action('settings',settings)
  if($('join'))action('join',add)
  if($('anotherWish'))action('anotherWish',()=>{active=false;addOrnament(v,k)})
  if($('inviteMessage'))action('inviteMessage',async()=>share(await api('view',{key:k}),true))
  if($('giftMessage'))action('giftMessage',prepare)
  bindRecipientCopy(async()=>{
   const fresh=await api('view',{key:k})
   if(!fresh.count||(fresh.approvalRequired&&!fresh.approvedCount)){if($('recipientStatus')){v=fresh;hub()}return}
   return fresh
  })
 }
 async function add(){active=false;try{await write(v,k)}catch(e){hub();throw e}}
 function editGroup(){
  const previousGroup=v.group||''
  form('Edit group name',`<label>Group name${v.community?'':' (optional)'}<input id="group" maxlength="24" dir="auto" autocomplete="off" aria-describedby="groupHelp" placeholder="e.g. Our Little Circle, Family"></label>
   <small id="groupHelp">Up to 24 characters. Everyone will see the new name when they reopen the same link. Messages already sent won’t change.</small>
   ${primary('saveGroup','Save changes')}${btn('cancelGroup','Cancel')}`,giftTitle())
  const input=$('group'),cancel=$('cancelGroup')
  input.value=previousGroup
  input.focus()
  input.select()
  input.onkeydown=e=>{
   if(e.isComposing)return
   if(e.key==='Enter')$('saveGroup').click()
   if(e.key==='Escape')cancel.click()
  }
  action('cancelGroup',settings)
  action('saveGroup',async()=>{
   const group=input.value.trim()
   if(v.community&&!group){input.focus();throw Error('Enter a group name.')}
   cancel.disabled=input.disabled=true
   try{
    await api('renameGroup',{key:k,group,previousGroup})
    if(!input.isConnected)return
    v={...v,group,...(v.community?{name:group}:{})}
    hub()
   }finally{cancel.disabled=input.disabled=false}
  })
 }
 function settings(){
  active=false
  form('Tree settings',`${groupLine(v)}<div id="ownerStatus" role="status"></div>
   ${row('Group name','editGroup',v.group?'Edit':'Add')}
   ${row('Organiser link','copyOwner','Copy link')}<small>${organiserHint(v)}</small>
   ${open()||v.community?'':row('Your wish','join','Write')}
   ${v.community?(v.gathering==='closed'?'<small>Signing closed permanently.</small>':row('Signing','toggleSigning',open()?'Resume':'Pause')+row('Close signing','stopSigning','Review')):row('Recipient link','giftMessage','Preview & share')}
   ${v.canReview?row('Wish approval','requireApproval',v.approvalRequired?'Turn off':'Turn on'):''}
   ${v.community?'':row('Practice','practice','Try it')+row('New group tree','newGroup','Start fresh')}
   ${row('Delete tree','destroy','Review')}
   ${primary('backHub','Back to '+v.name+'’s tree')}`,giftTitle())
  action('editGroup',editGroup)
  if(v.canReview)action('requireApproval',()=>requireApproval(settings))
  action('backHub',()=>{hub();refresh()});action('copyOwner',copyPrivate)
  if(v.community){
   async function change(state){
    await api('gather',{key:k,state})
    v=await api('view',{key:k});hub()
   }
   if($('toggleSigning'))action('toggleSigning',()=>change(open()?'open':'paused'))
   if($('stopSigning'))action('stopSigning',()=>{
    form('Close signing for good?','<p>No more wishes or edits. People can still read included wishes once open and withdraw their own. To reopen later, use Pause instead.</p>'+primary('backHub','Cancel')+btn('closeSigning','Permanently close signing'),v.name)
    action('backHub',settings);action('closeSigning',()=>change('closed'))
   })
  }else{
   if(!open())action('join',add)
   action('giftMessage',prepare)
   action('practice',()=>beginPractice(v,k))
   action('newGroup',()=>{
    form('Start a new group tree?','<p>Everyone with the new link can read the group wishes when they open. Your current tree stays separate. No wishes or links are copied.</p>'+primary('freshGroup','Create a separate tree')+btn('backHub','Cancel'),'Our group')
    action('backHub',settings)
    action('freshGroup',()=>{
     history.pushState({preset:{group:v.group,sender:v.sender,zone:v.zone}},'','#group')
     location.reload()
    })
   })
  }
  action('destroy',()=>{
   form('Delete '+v.name+'’s tree?',`<p>This permanently removes the tree, wishes and photos. Downloaded copies will remain.</p>
    ${primary('keepGift','Keep the tree')+btn('confirmDelete','Delete permanently')}`,'Tree settings','parcel','hero')
   action('keepGift',settings)
   action('confirmDelete',async()=>{await api('destroy',{key:k});saveTree(k,true);go('')})
  })
 }
 async function prepare(){
  const trigger=$('giftMessage')
  const fresh=await api('view',{key:k})
  if(!trigger.isConnected)return
  v=fresh
  if(v.canReview&&v.approvalRequired&&v.count&&!v.approvedCount)return signers()
  if(!v.count&&!open()){
   active=false
   if(v.immediate){
    form('Invite friends first',primary('inviteMessage','Invite friends')+btn('join','Write the first wish')+btn('backHub','Back'),giftTitle(),'tree','hero')
    action('join',add);action('backHub',hub)
    action('inviteMessage',()=>{hub();share(v,true)})
    return
   }
   form('The tree is still empty',`<p>If no wishes arrive, ${esc(v.name)} will see a Christmas greeting from you.</p>
    ${primary('join','Write the first wish')+btn('inviteMessage','Invite friends')+btn('early','Preview greeting anyway')+btn('backHub','Back')}`,giftTitle(),'tree','hero')
   action('join',add);action('backHub',hub)
   action('inviteMessage',()=>{hub();share(v,true)})
   action('early',()=>{hub();share(v,false)})
  }else{hub();share(v,false)}
 }
 async function refresh(){
  if(!active||$('portal').hidden||pending||document.hidden||$('sheet').open)return
  pending=true
  try{
   const fresh=await api('view',{key:k})
   if(!active||$('portal').hidden||$('sheet').open)return
   const changed=fresh.group!==v.group||(fresh.now>=fresh.when)!==(v.now>=v.when)||fresh.sealed!==v.sealed||fresh.gathering!==v.gathering||fresh.approvedCount!==v.approvedCount||fresh.approvalRequired&&fresh.count!==v.count||fresh.canReview!==v.canReview||fresh.thankYou!==v.thankYou||open()!==wishesClosed(fresh)||!!v.count!==!!fresh.count
   v=fresh
   $('issue').textContent=''
   if(changed)hub()
   else{watchOpening();$('total').textContent=total(v.count)}
  }catch(e){if(active)$('issue').textContent=e.message}
  finally{pending=false}
 }
 if(read('new')===k||history.state?.created===true){remember('new',null);history.replaceState(null,'');access()}else hub()
 document.addEventListener('visibilitychange',refresh)
 addEventListener('focus',refresh)
 $('sheet').addEventListener('close',refresh)
 let timer=setInterval(refresh,20000)
 addEventListener('pagehide',()=>{clearInterval(timer);clearTimeout(openingTimer)})
 addEventListener('pageshow',e=>{if(e.persisted){timer=setInterval(refresh,20000);refresh()}})
}
