import {nativeShare,btn,copy,esc,openWhatsApp,primary} from './cards.js'

const $=id=>document.getElementById(id)

// The shared card contains only the recipient's own words and their name.
export function sharedThanks(v){
 if(!v.thankYou)return ''
 return `<section class="sharedThanks"><div class="eyebrow">A thank-you from ${esc(v.name)}</div>
  <p dir="auto">${esc(v.thankYou)}</p></section>`
}

// Only the unlocked online gift has a publish function. Never pass it into
// the tree preview, a downloaded file, a contributor form or a group draft.
export function offerThanks(gift,modal,back){
 if(typeof gift?.publishThanks!=='function')return
 const heading=$('heading')
 heading.insertAdjacentHTML('afterend',btn('thankAll',gift.thankYou?'Your thank-you to everyone':'Thank everyone','secondary'))
 const sample=gift.sampleThanks
 const shareActions='<div class="send">'+primary('shareThanks',nativeShare?'Share thank-you…':'Share on WhatsApp',nativeShare?'share':'chat')+
  btn('copyThanks','Copy thank-you')+'<div id="thanksStatus" role="status"></div></div>'
 function bindShare(readText){
  const signed=()=>readText()+'\n\n— '+gift.name
  $('shareThanks').onclick=()=>{
   const status=$('thanksStatus')
   if(!nativeShare)status.textContent='If WhatsApp didn’t open, copy your thank-you and paste it into the chat.'
   openWhatsApp(signed(),sample||gift.immediate?null:'whatsapp_thanks',status)
  }
  $('copyThanks').onclick=()=>copy(signed(),'thanksStatus','Thank-you copied with your name.','Your thank-you')
 }
 function posted(){
  modal('thanks','<div class="eyebrow">For everyone</div><h2 id="heading">'+(sample?'Sample thank-you':'Your thank-you')+'</h2>'+
   sharedThanks(gift)+'<small>'+(sample?'This preview stays here. Sharing opens a real draft.':'Anyone who reopens the invitation can see this. No notifications were sent.')+'</small>'+
   shareActions+btn('reviseThanks','Edit thank-you')+btn('removeThanks','Remove')+
   '<div class="actions">'+btn('thanksDone','Done','secondary')+'</div>')
  bindShare(()=>gift.thankYou)
  $('thanksDone').onclick=back
  $('reviseThanks').onclick=write
  $('removeThanks').onclick=()=>{
   if(confirm('Remove this thank-you from the invitation? Copies people have made will remain.'))save(true)
  }
 }
 async function save(remove){
  const input=$('thanksText')
  const status=$('thanksStatus')
  const buttons=[...$('content').querySelectorAll('button')]
  const sheet=$('sheet')
  const hold=e=>e.preventDefault()
  sheet.addEventListener('cancel',hold)
  buttons.forEach(b=>b.disabled=true)
  if(input)input.readOnly=true
  status.textContent='Saving…'
  try{
   const result=await gift.publishThanks(remove?{remove:true}:{text:input.value.trim()})
   gift.thankYou=result.thankYou
   if(status.isConnected&&sheet.open)remove?back():posted()
  }catch{
   if(!status.isConnected)return
   status.textContent='Couldn’t confirm the change. Please try again.'
   buttons.forEach(b=>b.disabled=false)
   if(input)input.readOnly=false
  }finally{sheet.removeEventListener('cancel',hold)}
 }
 function write(){
  const editing=!!gift.thankYou
  modal('thanks','<div class="eyebrow">From '+esc(gift.name)+'</div><h2 id="heading">Thank everyone</h2>'+
   '<p id="thanksAudience">Choose who to thank in your chat app, then tap Send. Repeat for separate chats. Only your note and name are included.</p>'+
   '<textarea dir="auto" aria-label="Your thank-you" id="thanksText" aria-describedby="thanksAudience" maxlength="500" rows="4" placeholder="What did their wishes mean to you?"></textarea>'+
   (sample?'<small>Sample tree · WhatsApp opens a real draft.</small>':'')+shareActions+
   '<div class="invitationOption">'+btn('postThanks',sample?'Preview invitation post':editing?'Update invitation post':'Post on the invitation')+
   '<small>'+(sample?'This preview stays on this screen.':'Optional. Anyone with the invitation can read this post.')+'</small></div>'+
   btn('cancelThanks','Cancel','secondary'))
  const input=$('thanksText')
  input.value=gift.thankYou||''
  bindShare(()=>input.value.trim())
  input.oninput=()=>{
   $('thanksStatus').textContent=''
   for(const id of ['shareThanks','copyThanks','postThanks'])$(id).disabled=!input.value.trim()
  }
  input.oninput()
  $('postThanks').onclick=()=>save(false)
  $('cancelThanks').onclick=editing?posted:back
 }
 $('thankAll').onclick=gift.thankYou?posted:write
}
