import {count as recordAction} from './counts.mjs'
import {action,btn,date,esc,form,local,primary,read,remember,yearOf} from './cards.js'
import {icon} from './icons.js'
const $=id=>document.getElementById(id)

export function create({api,go,key,practiceData,beginPractice},resume=false,personal=false,preset=null){
 const pendingKey=personal?'pending-personal':'pending-create'
 const old=practiceData()
 const home=(resume&&old?.zone)||Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Kuala_Lumpur'
 const zones=[...new Set([home,'Asia/Kuala_Lumpur','UTC',...(Intl.supportedValuesOf?.('timeZone')||['Europe/London','America/New_York','Australia/Sydney'])])]
 const field=(id,label)=>`<label>${label}<input id="${id}" maxlength="36" autocomplete="off" aria-describedby="${id}Error"></label><div hidden class="err" id="${id}Error">Enter ${label.toLowerCase()}.</div>`
 form(personal?'Send a tree':'Who is this tree for?',`${personal?'':`<div class="treeChoice" role="group" aria-label="Who is this tree for?"><button id="forOne" type="button" aria-pressed="true">${icon("heart")}Someone special</button><button id="forAll" type="button" aria-pressed="false">${icon("tree")}A group</button></div><p id="audienceHint" aria-live="polite">Send it yourself or invite friends to add wishes.</p>`}${personal?'<p>Pick an ornament and write a wish. We’ll make a new tree just for them.</p>':''}${field('sender','Your name')+field('name','Recipient’s name')}
 <label ${personal?'hidden':''}><span id="groupLabel">Group name (optional)</span><input id="group" dir="auto" maxlength="24" autocomplete="off" placeholder="e.g. Our Little Circle, Family" aria-describedby="groupHelp"></label>
 <small id="groupHelp" ${personal?'hidden':''}>Up to 24 characters. This appears on the globe and in messages. You can’t change it later.</small>
 <div hidden class="err" id="groupError">Enter your group’s name.</div>
 <label id="timing"><span id="timingLabel">When can they open the tree?</span><select id="groupMode"><option value="now" selected>Open immediately</option><option value="christmas">Open on Christmas Day</option></select></label>
 <label id="zoneField"><span id="zoneLabel">Their time zone</span><select id="zone">${zones.map(z=>'<option value="'+esc(z)+'">'+esc(z.replaceAll('_',' '))+'</option>').join('')}</select></label>
 <p id="dateLabel" aria-live="polite"></p>
 ${local?'<small>Local preview. Use sample names.</small>':''}
  ${personal?'':'<small id="personalReview">You can review and remove wishes even after opening. Friends see this before signing.</small><small id="confirmGroup"></small>'}
 ${primary('make','Create a tree')}
 ${personal?'':btn('inviteFirst','Invite friends first')}
 ${btn('practice',old?'Resume practice':'Try a practice tree')}
 ${btn('home','Back')}`,'A new tree')
 if(resume&&old){$('name').value=old.name;$('sender').value=old.sender;$('group').value=old.group||''}
 if(!personal){
  const label=()=>{$('confirmGroup').textContent=$('group').value.trim()?'On the plaque · '+$('group').value.trim():''}
  $('group').addEventListener('input',label)
  label()
 }
 let together=false
 function audience(all){
  together=all
  $('forOne').setAttribute('aria-pressed',String(!all))
  $('forAll').setAttribute('aria-pressed',String(all))
  $('name').parentElement.hidden=all
  $('nameError').hidden=$('groupError').hidden=true
  $('audienceHint').textContent=all?'Add the first wish, then invite everyone to join in.':'Send it yourself or invite friends to add wishes.'
  $('inviteFirst').hidden=all
  $('personalReview').hidden=all
  $('confirmGroup').hidden=all
  $('timingLabel').textContent=all?'When can everyone read the wishes?':'When can they open the tree?'
  $('groupLabel').textContent=all?'Group name':'Group name (optional)'
  $('zoneLabel').textContent=all?'Group time zone':'Their time zone'
  $('groupHelp').textContent=all?'This name goes on your tree’s plaque. You can remove wishes at any time.':'Up to 24 characters. This appears on the globe and in messages. You can’t change it later.'
  schedule()
 }
 if(!personal){
  $('forAll').onclick=()=>audience(true)
  $('forOne').onclick=()=>audience(false)
 }
 $('groupMode').onchange=schedule
 const blank=()=>!['name','sender','group'].some(id=>$(id).value.trim())
 const make=$('make')
 const controls=['sender','name','group','zone','practice','home','groupMode',...(personal?[]:['forOne','forAll','inviteFirst'])]
 if(old){
  const label=()=>{
   const name=$('name').value.trim(),sender=$('sender').value.trim()
   $('practice').textContent=(blank()||old.name===name&&old.sender===sender&&old.zone===$('zone').value&&(old.group||'')===$('group').value.trim())?'Resume practice':'Try a practice tree'
  }
  for(const id of ['name','sender','group','zone'])$(id).addEventListener('input',label)
  label()
 }
 let expected,request=0
 const fields=['sender','name']
 function values(){
  const fields=together?['sender','group']:['sender','name']
  const invalid=fields.filter(id=>!$(id).value.trim())
  for(const id of fields){
   $(id+'Error').hidden=!invalid.includes(id)
   $(id).setAttribute('aria-invalid',invalid.includes(id))
  }
  if(invalid.length){$(invalid[0]).focus();return}
  return {...(together?{community:$('groupMode').value}:{opening:$('groupMode').value}),name:$(together?'group':'name').value.trim(),sender:$('sender').value.trim(),group:$('group').value.trim(),zone:$('zone').value,expected}
 }
 for(const id of [...fields,'group'])$(id).oninput=()=>{$(id+'Error').hidden=true;$(id).removeAttribute('aria-invalid')}
 action('practice',()=>{
  if(old&&blank())return go('practice')
  const data=values()
  if(data)beginPractice(data)
 })
 action('home',()=>personal&&history.state?.fromGift?history.back():go(''))
 async function schedule(){
  const current=++request
  const live=$('groupMode').value==='now'
  $('zoneField').hidden=live
  $('practice').hidden=personal||together
  make.textContent='Create tree & write my wish'
  if(!personal)$('inviteFirst').disabled=true
  expected=undefined;make.disabled=true;$('dateLabel').textContent='Checking the opening date…'
  try{
   const v=await api('schedule',{zone:$('zone').value})
   if(current!==request||!make.isConnected)return
   expected=v.when
   const year=yearOf({...v,when:v.now})
   $('dateLabel').textContent=(yearOf(v)>year?'This tree opens next Christmas. ':'Opens ')+date(v)+'.'
   if(live)$('dateLabel').textContent='They can open it as soon as you share it. Friends can keep adding wishes.'
   if(together)$('dateLabel').textContent='Anyone with the link can read names and wishes '+(live?'as they arrive.':'from '+date(v)+'. Until then, only ornaments show.')+(live?'':' You can open it early.')+' The link can be forwarded.'
   make.disabled=false
   if(!personal)$('inviteFirst').disabled=false
  }catch(e){if(current===request&&make.isConnected){$('dateLabel').innerHTML=btn('retry','Check the date again');$('retry').onclick=schedule}}
 }
 $('zone').onchange=schedule
 async function submit(data,inviteFirst){
  for(const id of controls)$(id).disabled=true
  make.disabled=true;make.textContent='Creating your tree…'
  remember(pendingKey,JSON.stringify(data))
  try{
   let result
   try{result=await api('create',data)}
   catch(e){
    if(e.status)throw e
    make.textContent='Checking your tree…'
    result=await api('create',data)
   }
   remember(pendingKey,null)
   recordAction('trees_created')
   if(personal&&history.state?.recipient)recordAction('recipient_creations')
   if(!together&&!inviteFirst){history.replaceState({personal:true},'','#'+result.owner);location.reload();return}
   if(remember('new',result.owner))go(result.owner)
   else{history.replaceState({created:true},'','#'+result.owner);location.reload()}
  }catch(e){
   if(e.status)remember(pendingKey,null)
   for(const id of controls)$(id).disabled=false
   make.textContent='Try again'
   if(e.status===409)await schedule()
   throw e
  }
 }
 let creating=false
 async function begin(inviteFirst){
  if(creating||inviteFirst&&together)return
  const data=values()
  if(!data||expected===undefined)return
  const pending=JSON.parse(read(pendingKey)||'null')
  const same=pending&&pending.community===data.community&&Object.keys(data).every(field=>data[field]===(pending[field]??''))
  const reuse=same&&pending.pair
  creating=true
  try{
   const pair=reuse?pending.pair:await WishLock.generate()
   if(!make.isConnected||expected!==data.expected||JSON.stringify(values())!==JSON.stringify(data))return
   await submit({...data,short:reuse?pending.short:WishLock.shortKey(),request:reuse?pending.request:key(),pair},inviteFirst)
  }finally{creating=false}
 }
 action('make',()=>begin(false))
 if(!personal)action('inviteFirst',()=>begin(true))
 const pending=JSON.parse(read(pendingKey)||'null')
 if(pending&&!resume){
  $('groupMode').value=pending.opening||pending.community||'christmas'
  for(const id of [...fields,'group','zone'])$(id).value=pending[id]??''
  $('issue').textContent='Your last request was interrupted. Try again with the same details to recover your tree.'
 }
 if(!personal&&(preset||pending?.community&&!resume)){
  if(preset){
   $('sender').value=preset.sender||''
   $('group').value=preset.group||''
   if(zones.includes(preset.zone))$('zone').value=preset.zone
   $('confirmGroup').textContent=''
  }else $('groupMode').value=pending.community
  audience(true)
 }else schedule()
}
