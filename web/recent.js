// Only successful creation registers a shortcut. Never collect incoming links.
import {btn,openSheet} from './cards.js'
const slot='little-lights-created-v1'
const valid=k=>typeof k==='string'&&/^s[A-Za-z0-9_-]{32}$/.test(k)
export function recent(){
 try{
  return JSON.parse(localStorage.getItem(slot)||'[]').filter(r=>valid(r?.key)&&Number.isSafeInteger(r.time)).slice(0,10)
 }catch{return []}
}
export function saveTree(key,remove=false){
 if(!valid(key))return false
 try{
  const list=recent().filter(r=>r.key!==key)
  if(!remove)list.unshift({key,time:Date.now()})
  if(list.length)localStorage.setItem(slot,JSON.stringify(list.slice(0,10)))
  else localStorage.removeItem(slot)
  return recent().some(r=>r.key===key)!==remove
 }catch{return false}
}
export function showRecent(go){
 const $=id=>document.getElementById(id),list=recent()
 $('content').innerHTML='<h2 id="heading">Your trees</h2><small>Anyone using this browser can manage these trees. Forget removes a shortcut only. Save your private organiser link first so you can send the tree later.</small>'+
 list.map((r,i)=>'<div class="send">'+btn('resume'+i,'Open tree · '+new Date(r.time).toLocaleString(),'secondary')+btn('forget'+i,'Forget on this browser')+'</div>').join('')+
 '<small id="recentStatus" role="status"></small>'+btn('doneRecent','Back')
 const close=()=>$('sheet').close()
 $('doneRecent').onclick=close
 list.forEach(({key},i)=>{
  $('resume'+i).onclick=()=>{close();go(key)}
  $('forget'+i).onclick=()=>{
   if(!saveTree(key,true)){$('recentStatus').textContent='Couldn’t remove this shortcut.';return}
   $('forget'+i).parentElement.remove()
   if(!recent().length){$('recent').remove();close()}
  }
 })
 openSheet('recent')
}
