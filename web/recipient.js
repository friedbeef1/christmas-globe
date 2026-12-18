import {action,base,btn,copy,esc,form,groupLine,primary} from './cards.js'

import {mountLid} from './lid.js'
import {cover,identify,measure} from './cover.cjs'
const $=id=>document.getElementById(id)

// Store a new random secret before contacting the server. Even if the reply
// is lost, the original link can resume in this browser with the same secret.
export async function claimGift(v,link,api,generate,openRecipient){
 const slot='globe-recipient-'+link
 let secret
 try{secret=localStorage.getItem(slot)}catch{}
 if(v.waitingForReview){
  form('A little more time',groupLine(v)+
   '<p>Your tree is still being prepared. You can come back using the same link.</p>'+
   '<small>If you’re still waiting, check with the person who sent it.</small>'+
   primary('checkReady','Check again'),'For '+v.name,'parcel','hero')
  action('checkReady',()=>location.reload())
  return
 }
 if(v.claimed){
  if(secret)return secret
  form('This tree has been claimed',groupLine(v)+
   '<p id="claimed">Open it in the browser where you claimed it or use your private recovery link.</p>'+
   '<small>If you didn’t claim it, contact the person who sent it to you.</small>',
   'For '+v.name,'parcel','hero')
  return
 }
 const first=await identify(measure())
 let restore
 if(openRecipient&&cover(first)){
  const host=$('portal')
  host.hidden=false
  host.className='sealed landing claimTag'
  restore=mountLid(host,v.name,
   '<div class="claimWarning">Claim only if this is for you. The first claim locks this tree to your browser.</div>'+
   primary('claimGift','Claim my tree')+btn('declineGift','This isn’t for me')+
   '<div id="issue" role="alert"></div>',v.group)
 }else form('Are these wishes for you?',groupLine(v)+
  '<p>These Christmas wishes are for '+esc(v.name)+'. Only the first person to claim this tree can read the wishes here.</p>'+
  (v.immediate?'<small>This test tree opens now. Claiming it closes the tree to new wishes and edits.</small>':'')+
  '<small>Claim it only on your own device. This browser will remember you.</small>'+
  primary('claimGift','Claim my tree')+btn('declineGift','This isn’t for me'),
  'For '+v.name,'parcel','hero')
 action('declineGift',()=>location.replace('/'))
 action('claimGift',async()=>{
  try{
   secret=localStorage.getItem(slot)||(generate()+(v.pub?'.'+WishLock.parts(link)[1]:''))
   localStorage.setItem(slot,secret)
   if(localStorage.getItem(slot)!==secret)throw Error()
  }catch{throw Error('Open the link in a browser that allows storage so you can keep your wishes.')}
  $('declineGift').disabled=true
  try{await api('claim',{key:link,secret})}
  catch(error){
   $('declineGift').disabled=false
   if(error.status===409&&localStorage.getItem(slot)===secret)localStorage.removeItem(slot)
   throw error
  }
  if(restore){
   restore()
   $('portal').replaceChildren()
   return openRecipient(secret,first)
  }
  form('Keep your wishes safe',
   '<p>Save your recovery link somewhere private. You’ll need it if you change browsers or clear your data.</p>'+
   '<small>Anyone with this link can read the wishes and post a thank-you as you.</small>'+
   '<div id="recoveryStatus" role="status"></div>'+
   primary('copyRecovery','Copy private recovery link')+btn('unwrapGift','Continue to my tree'),
   'For '+v.name,'key','hero')
  action('copyRecovery',()=>copyRecovery(secret))
  // Reuse the same authorised recipient fetch as the cover reveal. Reloading
  // here would discard the music session started by the claim gesture.
  action('unwrapGift',()=>openRecipient(secret))
 })
}
export function copyRecovery(secret){
 return copy(base+secret,'recoveryStatus','Recovery link copied. Keep it private.','Private recovery link')
}
