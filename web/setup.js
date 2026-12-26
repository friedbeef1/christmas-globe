import {saveTree} from './recent.js'
import {lights} from './lights.js'
import {bauble} from './baubles.js'
import {count as recordAction} from './counts.mjs'
import {action,btn,date,esc,form,local,primary,read,remember,yearOf} from './cards.js'
import {icon} from './icons.js'
const $=id=>document.getElementById(id)

export async function create({api,go,key,rememberEdits,practiceData,beginPractice},resume=false,personal=false,preset=null,signature=''){
 const pendingKey=personal?'pending-personal':'pending-create'
 const old=practiceData()
 const home=(resume&&old?.zone)||Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Kuala_Lumpur'
 const zones=[...new Set([home,'Asia/Kuala_Lumpur','UTC',...(Intl.supportedValuesOf?.('timeZone')||['Europe/London','America/New_York','Australia/Sydney'])])]
 const field=(id,label)=>`<label>${label}<input id="${id}" maxlength="36" autocomplete="off" aria-describedby="${id}Error"></label><div hidden class="err" id="${id}Error">Enter ${label.toLowerCase()}.</div>`
 form(personal?'Send a tree':'Who is this tree for?',`${personal?'':`<div class="treeChoice" role="group" aria-label="Who is this tree for?"><button id="forOne" type="button" aria-pressed="true">${icon("heart")}Someone special</button><button id="forAll" type="button" aria-pressed="false">${icon("tree")}A group</button></div><p id="audienceHint" aria-live="polite">Send it yourself or invite friends to add wishes.</p>`}${personal?'<p>Pick an ornament and write a wish. We’ll make a new tree just for them.</p>':''}${field('sender','Your name')+field('name','Recipient’s name')}
 <label><span id="groupLabel">Group name (optional)</span><input id="group" dir="auto" maxlength="24" autocomplete="off" placeholder="e.g. Our Little Circle, Family" aria-describedby="groupHelp"></label>
 <small id="groupHelp">Up to 24 characters. You can edit the name later in More.</small>
 <div hidden class="err" id="groupError">Enter your group’s name.</div>
 <label class="usageChoice"><input id="addLights" type="checkbox" checked><span id="lightsLabel">Include 3 wishes from Little Lights</span></label>
 <details id="lightEditor" class="sourceInfo"><summary>Preview or personalise</summary>
 <small>Write your own words to sign a wish with your name. Clear the text to leave it out.</small>
 ${lights.map(([mark,title,text],i)=>`<label class="lightCard">${bauble(mark,true)}${title}
 <textarea id="light${i}" maxlength="240" rows="4" aria-label="${title}">${esc(text)}</textarea>
 <span id="by${i}"></span></label><button type="button" class="quiet" id="restore${i}" hidden>Restore original</button>`).join('')}
 </details>
 <small id="lightAudience" role="status" hidden></small>
 <label id="timing"><span id="timingLabel">When can they open the tree?</span><select id="groupMode"><option value="now" selected>Open immediately</option><option value="christmas">Open on Christmas Day</option></select></label>
 <label id="zoneField"><span id="zoneLabel">Their time zone</span><select id="zone">${zones.map(z=>'<option value="'+esc(z)+'">'+esc(z.replaceAll('_',' '))+'</option>').join('')}</select></label>
 <p id="dateLabel" aria-live="polite"></p>
 ${local?'<small>Local preview. Use sample names.</small>':''}
  ${personal?'':'<small id="personalReview">You can review and remove wishes even after opening. Friends see this before signing.</small><small id="confirmGroup"></small>'}
 <label class="usageChoice"><input type="checkbox" id="recoverTree" aria-describedby="recoveryInfo" checked><span>Remember this tree in this browser</span></label>
 <small id="recoveryInfo">Anyone using this browser can manage it. Turn off on shared devices. Save your private organiser link so you can send the tree later.</small>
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
  signatures()
  $('forOne').setAttribute('aria-pressed',String(!all))
  $('forAll').setAttribute('aria-pressed',String(all))
  $('name').parentElement.hidden=all
  $('nameError').hidden=$('groupError').hidden=true
  $('audienceHint').textContent=all?'Add the first wish, then invite everyone to join in.':'Send it yourself or invite friends to add wishes.'
  $('personalReview').hidden=all
  $('confirmGroup').hidden=all
  $('timingLabel').textContent=all?'When can everyone read the wishes?':'When can they open the tree?'
  $('groupLabel').textContent=all?'Group name':'Group name (optional)'
  $('zoneLabel').textContent=all?'Group time zone':'Their time zone'
  $('groupHelp').textContent=all?'This goes on the plaque. You can edit it later in More.':'Up to 24 characters. You can edit the name later in More.'
  schedule()
 }
 const edits=()=>lights.flatMap(([ornament,title,text],i)=>{
  const value=$('light'+i).value.trim()
  return value&&value!==text?[{ornament,text:value,from:$('sender').value.trim(),type:'A little gratitude'}]:[]
 })
 function signatures(){
  const enabled=$('addLights').checked
  $('lightEditor').hidden=!enabled
  let included=0
  lights.forEach(([,title,text],i)=>{
   const value=$('light'+i).value.trim(),changed=value&&value!==text
   if(value)included++
   $('by'+i).textContent=!value?'Left out':changed?'From '+($('sender').value.trim()||'you'):'From Little Lights'
   $('restore'+i).hidden=value===text
  })
  const custom=enabled&&edits().length
  $('lightsLabel').textContent=included===3&&!edits().length?'Include 3 wishes from Little Lights':'Include extra wishes ('+included+')'
  $('lightAudience').hidden=!custom
  $('lightAudience').textContent=custom?(together?'Anyone with the group link can read your signed edits when the tree opens.':'Your edits are private wishes signed with your name.'):''

  $('make').textContent=custom?(custom===1?'Create tree & add my wish':'Create tree & add my wishes'):'Create tree & write my wish'
  if(!personal)$('inviteFirst').hidden=together||!!custom
 }
 $('addLights').onchange=signatures
 $('sender').addEventListener('input',signatures)
 lights.forEach(([,title,text],i)=>{
  $('light'+i).oninput=signatures
  $('restore'+i).onclick=()=>{$('light'+i).value=text;signatures();$('light'+i).focus()}
 })
 signatures()
 if(!personal){
  $('forAll').onclick=()=>audience(true)
  $('forOne').onclick=()=>audience(false)
 }
 $('groupMode').onchange=schedule
 const blank=()=>!['name','sender','group'].some(id=>$(id).value.trim())
 const make=$('make')
 const controls=['recoverTree','addLights',...lights.flatMap((_,i)=>['light'+i,'restore'+i]),'sender','name','group','zone','practice','home','groupMode',...(personal?[]:['forOne','forAll','inviteFirst'])]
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
  const enabled=$('addLights').checked
  const mask=enabled?lights.reduce((m,[,,text],i)=>$('light'+i).value.trim()===text?m|1<<i:m,0):0
  return {lights:mask,starters:enabled?edits():[],...(together?{community:$('groupMode').value}:{opening:$('groupMode').value}),name:$(together?'group':'name').value.trim(),sender:$('sender').value.trim(),group:$('group').value.trim(),zone:$('zone').value,expected}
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
  signatures()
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
   if($('recoverTree')?.checked&&!saveTree(result.owner))alert('This browser can’t remember your tree. Save your private organiser link before leaving so you can send the tree later.')
   remember(pendingKey,null)
   recordAction('trees_created')
   if(together)recordAction('group_creations')
   if(history.state?.contributor)recordAction('contributor_creations')
   if(data.starters?.length){
    recordAction('first_wishes')
    for(const starter of data.starters)recordAction('wishes_added')
   }
   if(personal&&history.state?.recipient)recordAction('recipient_creations')
   if(result.edits)rememberEdits(result.join,result.edits)
   if(!result.edits&&!together&&!inviteFirst){history.replaceState({personal:true},'','#'+result.owner);location.reload();return}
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
  const same=pending&&pending.community===data.community&&Object.keys(data).every(field=>field==='starters'?
   JSON.stringify(data.starters)===JSON.stringify(restored):data[field]===(pending[field]??''))
  const reuse=same&&pending.pair
  creating=true
  try{
   const pair=reuse?pending.pair:await WishLock.generate()
   const starters=reuse?pending.starters:await WishLock.prepareLights(pair,data.starters.map(n=>({...n,id:key(),edit:WishLock.editKey()})),together)
   if(!make.isConnected||expected!==data.expected||JSON.stringify(values())!==JSON.stringify(data))return
   restored=data.starters
   await submit({...data,starters,short:reuse?pending.short:WishLock.shortKey(),request:reuse?pending.request:key(),pair},inviteFirst)
  }finally{creating=false}
 }
 action('make',()=>begin(false))
 if(!personal)action('inviteFirst',()=>begin(true))
 const pending=JSON.parse(read(pendingKey)||'null')
 let restored=[]
 if(pending&&!resume){
  const starters=pending.starters||[]
  pending.lights??=0
  $('addLights').checked=!!(pending.lights||starters.length)
  for(const [i,[ornament]] of lights.entries()){
   const n=starters.find(n=>n.ornament===ornament)
   if(n){
    const note={ornament,from:pending.sender,type:'A little gratitude'}
    note.text=await WishLock.open(pending.pair.pub,{...note,text:n.sealed},n.edit,true)
    restored.push(note)
    $('light'+i).value=note.text
   }else if($('addLights').checked&&!(pending.lights&1<<i))$('light'+i).value=''
  }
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
 if(signature&&!pending&&!resume&&!preset){
  $('sender').value=signature
  signatures()
 }
}
