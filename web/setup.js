import {count as recordAction} from './counts.mjs'
import {action,btn,date,esc,form,local,primary,read,remember,yearOf} from './cards.js'
const $=id=>document.getElementById(id)

export function create({api,go,key,practiceData,beginPractice},resume=false,personal=false){
 const pendingKey=personal?'pending-personal':'pending-create'
 const old=practiceData()
 const home=(resume&&old?.zone)||Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Kuala_Lumpur'
 const zones=[...new Set([home,'Asia/Kuala_Lumpur','UTC',...(Intl.supportedValuesOf?.('timeZone')||['Europe/London','America/New_York','Australia/Sydney'])])]
 const field=(id,label)=>`<label>${label}<input id="${id}" maxlength="36" autocomplete="off" aria-describedby="${id}Error"></label><div hidden class="err" id="${id}Error">Enter ${label.toLowerCase()}.</div>`
 form(personal?'Send a tree':'Who’s it for?',`${personal?'<p>Pick an ornament and write a wish. We’ll make a new tree just for them.</p>':''}${field('sender','Your name')+field('name','Recipient’s name')}
 <label ${personal?'hidden':''}>Group name (optional)<input id="group" dir="auto" maxlength="24" autocomplete="off" placeholder="e.g. Our Little Circle, Family" aria-describedby="groupHelp"></label>
 <small id="groupHelp" ${personal?'hidden':''}>Up to 24 characters. This appears on the globe and in messages. You can’t change it later.</small>
 <label id="zoneField">Their time zone<select id="zone">${zones.map(z=>'<option value="'+esc(z)+'">'+esc(z.replaceAll('_',' '))+'</option>').join('')}</select></label>
 <p id="dateLabel" aria-live="polite"></p>
 ${local?'<small>Local preview. Use sample names.</small>':''}
  ${personal?'':'<small>You can read and remove wishes until the tree is claimed. Friends see this before signing.</small><small id="confirmGroup"></small>'}
 ${primary('make','Create a tree')}
 ${btn('practice',old?'Resume practice':'Try a practice tree')}
 ${btn('home','Back')}`,'A new tree')
 if(resume&&old){$('name').value=old.name;$('sender').value=old.sender;$('group').value=old.group||''}
 if(!personal){
  const label=()=>{$('confirmGroup').textContent=$('group').value.trim()?'On the plaque · '+$('group').value.trim():''}
  $('group').addEventListener('input',label)
  label()
 }
 const blank=()=>!['name','sender','group'].some(id=>$(id).value.trim())
 const make=$('make')
 const controls=['sender','name','group','zone','practice','home']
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
  const invalid=fields.filter(id=>!$(id).value.trim())
  for(const id of fields){
   $(id+'Error').hidden=!invalid.includes(id)
   $(id).setAttribute('aria-invalid',invalid.includes(id))
  }
  if(invalid.length){$(invalid[0]).focus();return}
  return {name:$('name').value.trim(),sender:$('sender').value.trim(),group:$('group').value.trim(),zone:$('zone').value,expected}
 }
 for(const id of fields)$(id).oninput=()=>{$(id+'Error').hidden=true;$(id).removeAttribute('aria-invalid')}
 action('practice',()=>{
  if(old&&blank())return go('practice')
  const data=values()
  if(data)beginPractice(data)
 })
 action('home',()=>personal&&history.state?.fromGift?history.back():go(''))
 async function schedule(){
  const current=++request
  $('practice').hidden=personal
  make.textContent=personal?'Create tree & write my wish':'Create a tree'
  expected=undefined;make.disabled=true;$('dateLabel').textContent='Checking the opening date…'
  try{
   const v=await api('schedule',{zone:$('zone').value})
   if(current!==request||!make.isConnected)return
   expected=v.when
   const year=yearOf({...v,when:v.now})
   $('dateLabel').textContent=(yearOf(v)>year?'This tree opens next Christmas. ':'Opens ')+date(v)+'.'
   make.disabled=false
  }catch(e){if(current===request&&make.isConnected){$('dateLabel').innerHTML=btn('retry','Check the date again');$('retry').onclick=schedule}}
 }
 $('zone').onchange=schedule
 async function submit(data){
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
   if(personal){history.replaceState({personal:true},'','#'+result.owner);location.reload();return}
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
 action('make',async()=>{
  const data=values()
  if(!data||expected===undefined)return
  const pending=JSON.parse(read(pendingKey)||'null')
  const same=pending&&Object.keys(data).every(field=>data[field]===(pending[field]??''))
  const reuse=same&&pending.pair
  return submit({...data,short:reuse?pending.short:WishLock.shortKey(),request:reuse?pending.request:key(),pair:reuse?pending.pair:await WishLock.generate()})
 })
 const pending=JSON.parse(read(pendingKey)||'null')
 if(pending&&!resume){
  for(const id of [...fields,'group','zone'])$(id).value=pending[id]??''
  $('issue').textContent='Your last request was interrupted. Try again with the same details to recover your tree.'
 }
 schedule()
}
