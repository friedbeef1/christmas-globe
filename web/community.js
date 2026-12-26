import {fromContributor} from './counts.mjs'
import {action,base,btn,copy,date,esc,form,primary,share,wishesClosed} from './cards.js'
import {groupGlobe} from './tree.js'
import {reminderButton,offerReminder} from './reminders.js'
import {bauble} from './baubles.js'
const $=id=>document.getElementById(id)
export function groupPrivacy(v){
 const timing=v.sealed?' from '+esc(date(v)):v.approvalRequired?' once included':' now'
 return `<div class="wishPrivacyNotes">
 <small id="groupNote">Anyone with the tree link can read your name and wish${timing}.${v.sealed?' The organiser can open the tree early.':''}${v.approvalRequired?' Approval is on. Pending wishes stay hidden while it’s on.':''}</small>
 <small class="privacyLine">Your device encrypts your words. The service can see your name and ornament. <a href="/#privacy" target="_blank" rel="noopener noreferrer">How privacy works</a></small>
 <details class="sourceInfo"><summary>Who can read my wish?</summary>
 <ul><li>Anyone can forward this link. The organiser can open the tree early.</li><li>The organiser can read and remove wishes at any time, including before Christmas.</li>
 <li>Only you can edit your wish. Edits need fresh approval if review is on.</li>
 <li>Your device encrypts your words. The database alone can’t unlock them.</li></ul>
 </details></div>`
}
export async function groupPage(v,join,{api,go,edits,write,forget,start},saved){
 const closed=wishesClosed(v), mine=edits(join)
 const waiting=saved?.approvalRequired&&!saved.approved
 const prompt=v.sealed?'Wishes open on '+date(v)+'.':'Anyone with this link can read the wishes now.'
 const state=closed?(v.gathering==='paused'?'Signing is paused.':'Signing has closed.'):v.approvalRequired?'The organiser reviews new wishes.':''
 form(v.name,`<p class="groupStatus">${esc(prompt)} ${esc(state)}</p>
 ${saved?'<div class="groupReceipt">'+bauble(saved.ornament,true)+'<p>'+(waiting?'Your wish is waiting for review.':'Your wish is on the tree.')+'</p></div>':''}
 ${saved?'<div class="passAlong"><p>Who else would you like to thank?</p>'+primary('sendGroup','Make a tree for someone','tree')+'</div>':''}
 <div class="groupActions">${(saved?(id,label,icon)=>btn(id,label,'secondary',icon):primary)('inviteMessage',closed?'Share the tree':'Invite more friends','chat')}
 ${btn('viewTree','View the tree','secondary','tree')}
 ${v.sealed?reminderButton(true):''}</div>
 ${closed?'':btn('join',mine.length||saved?'Add another wish':'Leave a wish','secondary','tree')}
 ${mine.map((_,i)=>btn('mine'+i,(closed?'View':'Edit')+' my wish'+(mine.length>1?' '+(mine.length-i):''))).join('')}
 ${saved?'':btn('sendGroup','Send your own tree')}`,'Our group tree','','hero')
 action('inviteMessage',async()=>share({...await api('view',{key:join}),join},true))
 if(v.sealed)action('remind',()=>offerReminder(v,join))
 action('sendGroup',()=>saved||mine.length?fromContributor(saved?start:null):go('create'))
 const compose=async edit=>{
  const key=edit||join
  try{
   const fresh=await api('view',{key})
   if(!edit&&wishesClosed(fresh))return go(join)
   if(!edit&&saved)fresh.note={from:saved.from}
   write(fresh,key,join)
  }catch(error){
   if(edit&&error.status===404){forget(join,edit);return go(join)}
   throw error
  }
 }
 if(!closed)action('join',()=>compose())
 mine.forEach((edit,i)=>action('mine'+i,()=>compose(edit)))
 const trigger=$('viewTree')
 const show=(wrapped=false)=>groupGlobe(v,join,api,trigger,{
  wrapped,saved,waiting,create:()=>$('sendGroup').click(),closed,paused:v.gathering==='paused',mine:mine.length,
  invite:()=>$('inviteMessage').click(),write:()=>$('join').click(),
  remind:()=>$('remind').click()
 })
 action('viewTree',()=>show())
 await show(!saved&&new URLSearchParams(location.search).has('open'))
}
