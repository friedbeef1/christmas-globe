// Only these literal action names cross the analytics boundary. No event properties.
export const actions=Object.freeze([
 'home_views','sample_opens','trees_created','wishes_added','recipient_opens',
 'recipient_creations','whatsapp_invites','whatsapp_trees','whatsapp_app','whatsapp_thanks',
 'invitation_opens','wish_starts','contributor_taps','contributor_creations','first_wishes','group_creations'
])
const optOut='globe-ga4-optout-v1'
let temporaryOff=false
export function publicSite(){return location.origin==='https://christmas.anyinkling.com'}
export function blocked(){return navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'}
function preference(){
 try{return localStorage.getItem(optOut)}catch{return undefined}
}
export function storageAvailable(){return preference()!==undefined}
export function sharing(){
 return publicSite()&&!blocked()&&!temporaryOff&&preference()===null
}
export function setSharing(value){
 if(!publicSite()||blocked())return false
 temporaryOff=!value
 try{
  if(value)localStorage.removeItem(optOut)
  else localStorage.setItem(optOut,'yes')
  temporaryOff=false
 }catch{} // A failed opt-out write still stops counts in this document.
 return sharing()
}
export function unsavedOptOut(){return temporaryOff}
export function count(action){
 try{
  if(!sharing()||!actions.includes(action))return
  void fetch('/api/count/'+action,{method:'POST',mode:'same-origin',credentials:'omit',
   referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',keepalive:true}).catch(()=>{})
 }catch{} // Counting must never prevent opening, signing, saving or sharing.
}

// A boolean on the new history entry is enough for attribution. Never copy the invitation.
export function fromContributor(start){
 count('contributor_taps')
 history.pushState({contributor:true},'','/#create')
 if(start)return start()
 location.reload()

}
