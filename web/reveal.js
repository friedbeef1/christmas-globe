import {cover,expanded,measure,segmentAxis,foldAxis} from './cover.cjs'
import {mountLid} from './lid.js'
import {frame,posture} from './progress.cjs'
import {native} from './portal.js'
const $=id=>document.getElementById(id)
export function wrap(name,reduce,onOpen,initial,onGesture,group){
 const main=document.querySelector('main'),area=$('wrap')
 const first=initial||measure(),compact=!native&&!!cover(first)
 delete area.dataset.fold
 area.classList.toggle('cover',compact)
 area.hidden=false;main.classList.add('wrapped')
 const restore=mountLid(area,name,'',group)
 area.insertAdjacentHTML('beforeend','<div id="foldControl" hidden><select id="direction" aria-label="Fold direction"><option value="book">Book</option><option value="flip">Flip</option></select><input type="range" id="angle" min="0" max="180" value="0" aria-label="Simulated hinge angle"><span id="degrees">0°</span><button id="endSim">Use touch</button></div>')
 const present=$('present'),label=$('tip')
 let p=0,drag,sim=false,done=false,playing=0,old=navigator.devicePosture?.type
 let hinge=compact,step=0
 const postureMedia=matchMedia('(device-posture: folded)')
 let pending,axis=segmentAxis()
 function detach(){
  clearTimeout(pending)
  area.onsimulate=null;removeEventListener('resize',displayChange)
  document.removeEventListener('visibilitychange',displayChange)
  removeEventListener('pageshow',displayChange)
  removeEventListener('globehinge',nativeAngle)
  navigator.devicePosture?.removeEventListener('change',postureChange)
  postureMedia.removeEventListener?.('change',postureChange)
 }
 function displayChange(){
  axis=segmentAxis()||axis
  clearTimeout(pending)
  pending=setTimeout(()=>{
   if(done||sim||drag||document.hidden||$('sheet').open||playing)return
   const current=measure()
   if(expanded(first,current))auto(false,axis||foldAxis(first,current))
  },150)
 }
 const fold=p=>update(p<.5?p*1.54:.77+(p-.5)*.46,true)
 function unwrap(t){
  // Release the bow as the hinged lid starts moving. Keep the tree warm
  // behind the paper even on the very first frame of an automatic unfold.
  const bow=Math.min(1,t*2.1),band=Math.min(1,Math.max(0,(t-.08)*2))
  main.style.setProperty('--r',bow*bow)
  main.style.setProperty('--x',band*band)
  update(.59+.41*t,true)
 }
 function update(n,keepBow=false){
 p=Math.min(1,Math.max(0,n))
 let f=frame(p)
 if(!keepBow){main.style.setProperty('--r',f.ribbon);main.style.setProperty('--x',f.paper)}
 main.classList.toggle('revealing',p>.5)
 const lift=Math.min(1,Math.max(0,(p-.59)/.41))
 area.style.setProperty('--lift',String(lift))
 let state=p<.29?0:p<.59?1:p<1?2:3
 if(state>step&&native&&!sim)window.GlobeControls?.tick()
 step=state
 let tip=sim?'Slide to unfold':hinge?'Unfold or tap to open':state===0?'Tap to open':state===1?'Slide the ribbon apart':'Lift the lid ↑'
 if((sim||!keepBow)&&label.textContent!==tip)label.textContent=tip
 if(p>=1&&!done){
 done=true;if(native)window.GlobeControls?.stop();area.hidden=true;main.classList.remove('wrapped','revealing')
 restore();detach()
 onOpen()
 }}
 function auto(gesture=false,direction){
 if(done||playing||drag||sim)return
 if(gesture)onGesture?.()
 if(direction)area.dataset.fold=direction
 let previous=performance.now(),elapsed=0;const initial=Math.max(.59,p)
 // Warm the globe under the still-opaque lid before the first moving frame.
 update(initial,true)
 function animate(t){
 if(!document.hidden&&!$('sheet').open)elapsed+=Math.max(0,Math.min(70,t-previous))
 previous=t
 const a=reduce()?1:Math.min(1,elapsed/(direction?1120:790))
 const eased=a*a*(3-2*a)
 if(direction)unwrap(eased)
 else update(initial+(1-initial)*eased,true)
 playing=a<1?requestAnimationFrame(animate):0
 }
 playing=requestAnimationFrame(animate)}
 $('unseal').onclick=()=>auto(true)
 const toggle=()=>{
  if(playing||drag||done)return
  sim=!sim;hinge=false;$('foldControl').hidden=!sim
  if(sim)area.dataset.fold=$('direction').value
  else delete area.dataset.fold
  $('angle').value=0;$('degrees').textContent='0°';update(0)
 }
 area.onsimulate=toggle
 $('endSim').onclick=toggle
 $('direction').onchange=e=>{area.dataset.fold=e.target.value}
 $('angle').oninput=e=>{$('degrees').textContent=e.target.value+'°';unwrap(e.target.value/180)}
 present.onpointerdown=e=>{if(e.target.closest('button')||playing||sim||done||drag)return;hinge=false;present.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,i:e.pointerId,start:p,step};main.dataset.busy='1'}
 present.onpointermove=e=>{
 if(!drag||drag.i!==e.pointerId)return
 const x=e.clientX-drag.x,y=drag.y-e.clientY,j=drag.step
 let delta=(j===2?y:j===1?Math.abs(x):x)/(Math.min(present.clientWidth,present.clientHeight,450)*.245)
 let a=[0,.29,.59][j],b=[.29,.59,1][j]
 update(Math.min(.999,b,Math.max(a,drag.start+delta*(b-a))))
 }
 function release(e){if(!drag||drag.i!==e.pointerId)return
 const i=drag.step,tap=e.type==='pointerup'&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7;drag=null;delete main.dataset.busy
 if(tap&&!done){auto(true);return}
 if(!done){const a=[0,.29,.59][i],b=[.29,.59,1][i];const complete=e.type==='pointerup'&&p>=a+.56*(b-a)
 if(complete&&i===2)onGesture?.()
 update(complete?b:a)}}
 present.onpointerup=present.onpointercancel=present.onlostpointercapture=release
 function postureChange(){
  const d=measure(),n=d.folded?'folded':'continuous'
  axis=segmentAxis()||axis
  if(!native&&!sim&&!drag&&!done&&!playing&&!document.hidden&&!$('sheet').open){
   if(n==='folded'){hinge=true;update(0)}
   if(posture(old,n)){
    // A closed cover can also report continuous. Do not expose the contents on that display.
    // A tall Flip inner screen resembles a narrow book cover. A vertical
    // pair of panels on that display resolves the ambiguity.
    const tallFlip=axis==='flip'&&d.sh>575&&d.sh>=first.sh&&d.sh>d.sw
    if(tallFlip||!cover({...d,folded:false})||expanded(first,d))auto(false,axis||foldAxis(first,d))
    else displayChange()
   }
  }
  old=n
 }
 if(!native){
  old=first.folded?'folded':old
  navigator.devicePosture?.addEventListener('change',postureChange)
  postureMedia.addEventListener?.('change',postureChange)
  addEventListener('resize',displayChange)
  addEventListener('pageshow',displayChange)
  document.addEventListener('visibilitychange',displayChange)
  displayChange()
 }
 function nativeAngle(e){
 if(!native||sim||drag||done||playing||document.hidden||$('sheet').open)return
 const v=Number(e.detail)
 if(v<0||v>1||!Number.isFinite(v))return
 hinge=true;fold(v)}
 addEventListener('globehinge',nativeAngle)
 if(native){hinge=window.hasHinge===true;window.armGlobe?.()}
 update(0)
 return ()=>{if(!done)restore();done=true;cancelAnimationFrame(playing);delete main.dataset.busy;detach()}
}
