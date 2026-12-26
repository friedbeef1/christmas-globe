import {openSheet,base,btn,esc,primary,yearOf,zoneName} from './cards.js'
import {calendarEvent,calendarFile,googleURL} from './calendar.mjs'

const $=id=>document.getElementById(id)
const secretKey='globe-calendar-key'
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const encode=b=>btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
const keyFor=raw=>crypto.subtle.importKey('raw',decode(raw),'AES-GCM',false,['encrypt','decrypt'])
const toBytes=s=>new TextEncoder().encode(s)

// Only the calendar holds the encrypted route. Only this browser keeps the key.
// A missing key always falls back to the original link, never a public lookup.
async function prepare(route){
 const id=encode(random(16))
 try{
  const uid=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',toBytes('calendar:'+route))).slice(0,16))
  const raw=localStorage.getItem(secretKey)||encode(random(32))
  const iv=random(12)
  const box=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFor(raw),toBytes(route))
  const url=base+'reminder-'+encode(new Uint8Array([...iv,...new Uint8Array(box)]))
  return {uid,url,save(){
   try{
    if(!localStorage.getItem(secretKey))localStorage.setItem(secretKey,raw)
    return localStorage.getItem(secretKey)===raw
   }catch{return false}
  }}
 }catch{return {uid:id,url:'',save:()=>false}}
}
export async function recoverReminder(hash){
 try{
  const raw=localStorage.getItem(secretKey)
  if(!raw||!/^reminder-[A-Za-z0-9_-]{82,510}$/.test(hash))return
  const bytes=decode(hash.slice(9))
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await keyFor(raw),bytes.slice(12))
  const route=new TextDecoder().decode(plain)
  if(/^s[A-Za-z0-9_-]{32}$/.test(route)||/^[a-f0-9]{48}(?:\.[A-Za-z0-9_-]{43,300})?$/.test(route))return route
 }catch{}
}
const bell='<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true"><path d="M5 10a7 7 0 1 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7Zm5 10a2.5 2.5 0 0 0 4 0M12 1v2"/></svg>'
export function reminderButton(owner=false){
 const label=owner?'Remind me on Christmas Day':'Remind me'
 return '<button id="remind"'+(owner?' class="secondary"':'')+'>'+bell+'<span>'+label+'</span></button>'
}
export function offerReminder(v,route){
 const owner=v.role==='owner'
 const sheet=$('sheet')
 const title=v.community?'Open our group tree':owner?'Remember to share':'Remember to open'
 const prompt=v.community?'Come back to read everyone’s wishes together.':owner?'Share the tree or tell '+v.name+' their wishes are ready.':'Come back to read your Christmas wishes.'
 const missing=owner?'Keep your private organiser link to send the tree later.':'Keep the original message.'
 $('content').innerHTML='<section id="calendar">'+
  '<div class="eyebrow">Just for you</div><h2 id="heading">'+title+'</h2>'+
  '<div class="calendarDate"><strong>25 December '+yearOf(v)+'</strong><span>9 am · '+esc(zoneName(v))+'</span></div>'+
  '<p>'+esc(prompt)+'</p>'+
  (owner?'<label><input type="checkbox" id="includeName"><span>Include '+esc(v.name)+'’s name in my calendar</span></label>':'')+
  '<small id="returnInfo"></small>'+
  '<div id="calendarStatus" role="status">Check the alert and tap Save in your calendar.</div>'+
  primary('googleCalendar','Add to Google Calendar')+btn('calendarFile','Download calendar file (.ics)','secondary')+
  btn('dismissReminder','Not now')+'</section>'
 const card=$('calendar')
 $('dismissReminder').onclick=()=>sheet.close()
 const google=$('googleCalendar'),file=$('calendarFile')
 google.disabled=file.disabled=true
 openSheet('remind')
 sheet.scrollTop=0
 prepare(route).then(prepared=>{
  if(!card.isConnected||!sheet.open)return
  const fallback='No shortcut available. '+missing
  $('returnInfo').textContent=prepared.url?'The shortcut works only in this browser. '+missing:fallback
  function make(){
   const url=prepared.save()?prepared.url:''
   if(!url)$('returnInfo').textContent=fallback
   return calendarEvent(v,$('includeName')?.checked,url,prepared.uid)
  }
  function next(message){
   $('calendarStatus').textContent=message
   $('dismissReminder').textContent='Back'
   $('calendarStatus').scrollIntoView({block:'nearest'})
  }
  google.onclick=()=>{
   window.open(googleURL(make()),'_blank','noopener,noreferrer')
   next('Tap Save in Google Calendar. Only seeing your calendar? Download the file below and open it on your phone.')
  }
  file.onclick=()=>{
   const blob=new Blob([calendarFile(make())],{type:'text/calendar;charset=utf-8'})
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob);a.download='Little Lights.ics'
   document.body.append(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   next('Open Little Lights.ics in your calendar, check the alert and tap Save.')
  }
  google.disabled=file.disabled=false
 })
}
