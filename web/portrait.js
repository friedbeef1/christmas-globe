// Use physical orientation, not the viewport ratio. A keyboard can make a
// portrait window wide, especially on an unfolded phone.
export function portraitMode(sheet,reset){
 const mobile=navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||
  (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 if(!mobile)return ()=>false
 const orientation=screen.orientation
 const notice=document.createElement('dialog')
 notice.id='portraitNotice'
 notice.setAttribute('aria-labelledby','portraitTitle')
 notice.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="13" y="3" width="22" height="42" rx="4"/><path d="M21 40h6M8 13Q1 20 6 29m-4-2 4 2 2-4M40 35q7-7 2-16m4 2-4-2-2 4"/></svg><h2 id="portraitTitle">Turn your device upright</h2><p>Your tree will be right here.</p>'
 notice.oncancel=e=>e.preventDefault()
 document.body.append(notice)
 function sideways(){
  if(orientation?.type)return orientation.type.startsWith('landscape')
  if(typeof window.orientation==='number')return Math.abs(window.orientation)===90
  return screen.width>screen.height
 }
 function sync(){
  const blocked=sideways()
  if(blocked===notice.open)return
  reset()
  if(blocked)notice.showModal()
  else notice.close()
 }
 // Keep a pending form or wish underneath the notice if it loads after rotation.
 new MutationObserver(()=>{
  if(sheet.open&&notice.open){notice.close();sync()}
 }).observe(sheet,{attributes:true,attributeFilter:['open']})
 async function lock(){
  try{await orientation?.lock?.('portrait')}catch{/* Regular browser tabs may refuse a lock. */}
  sync()
 }
 orientation?.addEventListener?.('change',sync)
 addEventListener('orientationchange',sync)
 addEventListener('resize',sync)
 addEventListener('pageshow',sync)
 document.addEventListener('fullscreenchange',lock)
 sync()
 lock()
 return ()=>notice.open
}
