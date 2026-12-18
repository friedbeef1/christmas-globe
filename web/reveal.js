import {cover,expanded,measure,segmentAxis,foldAxis} from './cover.cjs'
import {mountLid,unwrapHints} from './lid.js'
import {frame} from './progress.cjs'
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
 const present=area.querySelector('#present'),label=area.querySelector('#unseal')
 // Two decorative leaves share the foil pattern and a continuous paper texture.
 // The real tag, controls and ribbon stay on one layer, including during rewind.
 present.insertAdjacentHTML('afterbegin',['bookLeft','bookRight'].map(side=>
  '<div class="bookPanel '+side+'" aria-hidden="true"><div class="bookPaper"><svg class="foil"><rect width="100%" height="100%" fill="url(#winter)"/></svg></div></div>'
 ).join(''))
 let p=0,drag,sim=false,done=false,playing=0
 let hinge=compact,step=0
 const postureMedia=matchMedia('(device-posture: folded)')
 const finish=document.createElement('button')
 finish.id='finishFold';finish.hidden=true;finish.textContent='Unfold more or tap to finish'
 area.append(finish)
 let pending,axis=segmentAxis(),bent=!!first.folded,target=null,manual=false
 const partial=.60
 function onCover(d){
  // On a Flip, the tall inner display can look like a narrow Book cover.
  if(axis==='flip'&&d.sh>575&&d.sh>=first.sh&&d.sh>d.sw)return false
  return cover({...d,folded:false,known:first.known,flip:first.flip})
 }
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
  // Posture and viewport updates can arrive in either order. In particular,
  // "continuous" can mean flat on the inside OR back on the cover.
  pending=setTimeout(()=>{
   if(done||sim||drag||manual||document.hidden||$('sheet').open)return
   const d=measure(),inner=expanded(first,d)
   if(!inner&&onCover(d)){
    if(target!==null){
     cancelAnimationFrame(playing);playing=0;target=null;hinge=true
     delete area.dataset.fold;finish.hidden=true;present.inert=false;update(0)
    }
    bent=d.folded
    return
   }
   if(inner||bent||d.folded){
    bent ||= d.folded
    follow(d.folded?partial:1,axis||foldAxis(first,d))
   }
  },150)
 }
 // Web posture has no angle. Ease to the observed stage and hold there.
 // Never replay the bow when a late signal changes the destination.
 function follow(goal,direction){
  if(done||goal===target)return
  cancelAnimationFrame(playing)
  const start=target===null?0:(p-.59)/.41
  target=goal;area.dataset.fold=direction
  finish.hidden=true;present.inert=true
  tween(start,goal,Math.max(1,Math.abs(goal-start)*1120),unwrap)
 }
 function tween(start,goal,duration,draw){
  // Draw the first frame while the paper still covers the warming globe.
  draw(start)
  let previous=performance.now(),elapsed=0
  function animate(t){
   if(!document.hidden&&!$('sheet').open)elapsed+=Math.max(0,Math.min(70,t-previous))
   previous=t
   const a=reduce()?1:Math.min(1,elapsed/duration)
   draw(a===1?goal:start+(goal-start)*a*a*(3-2*a))
   playing=a<1?requestAnimationFrame(animate):0
   if(!playing&&!done)finish.hidden=false
  }
  playing=requestAnimationFrame(animate)
 }
 finish.onclick=()=>{
  manual=true;onGesture?.();follow(1,area.dataset.fold)
 }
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
 main.style.setProperty('--greeting',area.dataset.fold==='book'?Math.max(0,Math.min(1,(lift-.82)/.18)):1)
 let state=p<.29?0:p<.59?1:p<1?2:3
 if(state>step&&native&&!sim)window.GlobeControls?.tick()
 step=state
 // Keep the current instruction until the user releases a completed pull.
 if(!drag&&state<3&&(sim||!keepBow)){
  const tip=sim?'Slide to unfold':hinge?'Unfold to unwrap':unwrapHints[state]
  if(label.textContent!==tip)label.textContent=tip
 }
 if(p>=1&&!done){
 done=true;if(native)window.GlobeControls?.stop();area.hidden=true;main.classList.remove('wrapped','revealing')
 restore();detach()
 onOpen()
 }}
 function auto(gesture=false){
 if(done||playing||drag||sim)return
 if(gesture)onGesture?.()
 manual=true
 tween(Math.max(.59,p),1,790,n=>update(n,true))
 }
 // Pointer taps are handled on release. Only keyboard/assistive clicks
 // should open here, or a synthetic click after a pull can skip the next step.
 label.onclick=e=>{if(!e.detail)auto(true)}
 const toggle=()=>{
  if(playing||drag||done)return
  sim=!sim;hinge=false;$('foldControl').hidden=!sim
  if(sim)area.dataset.fold=$('direction').value
  else delete area.dataset.fold
  $('angle').value=0;$('degrees').textContent='0°';update(0)
 }
 area.onsimulate=toggle
 $('endSim').onclick=toggle
 $('direction').onchange=e=>{area.dataset.fold=e.target.value;unwrap($('angle').value/180)}
 $('angle').oninput=e=>{$('degrees').textContent=e.target.value+'°';unwrap(e.target.value/180)}
 present.onpointerdown=e=>{
  if(e.button!==0||e.target.closest('button:not(#unseal)')||playing||sim||done||drag)return
  hinge=false
  present.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,i:e.pointerId,start:p,step}
  main.dataset.busy='1'
 }
 present.onpointermove=e=>{
 if(!drag||drag.i!==e.pointerId)return
 const x=e.clientX-drag.x,y=drag.y-e.clientY,j=drag.step
 if(Math.hypot(x,y)>=7)drag.moved=true
 let delta=(j===2?y:j===1?Math.abs(x):x)/(Math.min(present.clientWidth,present.clientHeight,450)*.245)
 let a=[0,.29,.59][j],b=[.29,.59,1][j]
 update(Math.min(.999,b,Math.max(a,drag.start+delta*(b-a))))
 }
 function release(e){if(!drag||drag.i!==e.pointerId)return
 const i=drag.step,tap=e.type==='pointerup'&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7;drag=null;delete main.dataset.busy
 if(tap&&!done){auto(true);return}
 if(!done){const a=[0,.29,.59][i],b=[.29,.59,1][i];const complete=e.type==='pointerup'&&p>=a+.56*(b-a)
 if(complete&&i===2)onGesture?.()
 update(complete?b:a)}}
 present.onpointerup=present.onpointercancel=present.onlostpointercapture=release
 function postureChange(){
  if(sim||done||manual)return
  if(measure().folded){
   bent=true
   if(target===null&&!drag){hinge=true;update(0)}
  }
  displayChange()
 }
 if(!native){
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
 hinge=true;area.dataset.fold=segmentAxis()||foldAxis(first,measure());unwrap(v)}
 addEventListener('globehinge',nativeAngle)
 update(0)
 if(native){hinge=window.hasHinge===true;window.armGlobe?.()}
 return ()=>{if(!done)restore();done=true;cancelAnimationFrame(playing);delete main.dataset.busy;detach()}
}
