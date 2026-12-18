const $=id=>document.getElementById(id)
// Separate from the gift API. Never include the open route or other form fields.
async function request(op,payload){
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),12000)
 try{
  const response=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify(payload),referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal})
  const data=await response.json()
  if(response.ok&&data.id===payload.id&&['delivered','pending','unknown','failed'].includes(data.state))return data.state
  if(op==='report'&&[400,403,413,429,503].includes(response.status)&&data.state==='rejected')
   return response.status===429?'limited':response.status===403?'denied':'failed'
 }catch{}
 return 'unknown'
}
let unresolved
export function openReport({modal,help,toast,fromHelp}){
 const sheet=$('sheet')
 modal('report','<h2 id="heading" tabindex="-1">Report a problem</h2>'+
  '<label for="details">What happened?</label><textarea id="details" rows="5" maxlength="1200" aria-describedby="reportPrivacy" placeholder="What did you try, and what went wrong?"></textarea>'+
  '<p id="reportPrivacy">Only what you type goes to the site operator’s private Cloudflare inbox. Leave out names, private wishes and links.</p>'+
  '<p id="reportStatus" role="status"></p><div class="actions"><button id="cancel" class="secondary">Cancel</button><button id="save" class="primary" disabled>Send report</button></div>')
 const box=$('details'),send=$('save'),cancel=$('cancel'),status=$('reportStatus')
 const close=sheet.querySelector('.close')
 let busy=false,attempt=unresolved
 if(attempt)box.value=attempt.text
 const validate=()=>{
  const text=box.value.trim()
  const link=/https?:\/\/|(?:^|\s)www\.|[a-f0-9]{48}|s[A-Za-z0-9_-]{32}|#reminder-/i.test(text)
  if(!unresolved)status.textContent=link?'Remove links and private codes before sending.':''
  send.disabled=busy||!text||link
 }
 box.oninput=()=>{
  if(attempt&&attempt.text!==box.value.trim())attempt=null
  validate()
 }
 function waiting(state){
  box.readOnly=true
  cancel.textContent='Discard draft'
  send.textContent='Check status'
  status.textContent=state==='pending'?'Delivery is pending. Check again in a moment.':'Delivery is unconfirmed. Check the status before sending again.'
 }
 if(unresolved)waiting('unknown')
 validate()
 $('heading').focus({preventScroll:true})
 cancel.onclick=()=>{
  if(busy)return
  if(unresolved&&!confirm('Discard this draft? This cannot undo a report that may already have reached the site operator.'))return
  unresolved=null
  if(fromHelp){help();$('problem').focus()}else sheet.close()
 }
 send.onclick=async()=>{
  if(busy||send.disabled)return
  const checking=!!unresolved
  if(!checking&&navigator.onLine===false){status.textContent='Not sent. Reconnect and try again.';return}
  if(!attempt)attempt={id:crypto.randomUUID(),text:box.value.trim()}
  busy=box.readOnly=send.disabled=cancel.disabled=close.disabled=true
  const prevent=e=>e.preventDefault()
  sheet.addEventListener('cancel',prevent)
  send.textContent=checking?'Checking…':'Sending…'
  status.textContent=''
  const state=checking?await request('report-status',{id:attempt.id}):await request('report',attempt)
  sheet.removeEventListener('cancel',prevent)
  busy=cancel.disabled=close.disabled=false
  unresolved=state==='unknown'||state==='pending'?attempt:null
  if(!box.isConnected)return
  if(state==='delivered'){
   sheet.close()
   toast('Report sent to the site operator. Thank you!')
   return
  }
  send.disabled=false
  if(unresolved)waiting(state)
  else{
   box.readOnly=false
   cancel.textContent='Cancel'
   send.textContent='Try again'
   status.textContent=state==='limited'?'Not sent. Please wait a minute and try again.':state==='denied'?'Not sent. Reopen your invitation and try again.':'Not sent. Please try again later.'
  }
  status.scrollIntoView({block:'nearest'})
 }
}
