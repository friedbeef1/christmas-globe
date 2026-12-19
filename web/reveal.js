import {cover,expanded,measure,segmentAxis,foldAxis} from './cover.cjs'
import {mountLid,unwrapHints} from './lid.js'
import {frame,stops,coverStops,bare} from './progress.cjs'
import {native} from './portal.js'
const $=id=>document.getElementById(id)
export function wrap(name,reduce,onOpen,initial,onGesture,group){
 const main=document.querySelector('main'),area=$('wrap')
 const first=initial||measure(),compact=!native&&!!cover(first)
 delete area.dataset.fold
 area.classList.remove('coverSequence')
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
 // Never require a hinge solely because an ordinary phone has a narrow screen.
 let strict=compact&&!!first.known,step=0,pending,target=null
 const postureMedia=matchMedia('(device-posture: folded)')
 const finish=document.createElement('div')
 finish.setAttribute('role','status')
 finish.id='finishFold';finish.hidden=true;finish.textContent='Unfold fully to open'
 area.append(finish)
 const sequence=()=>strict||sim?coverStops:stops
 const blocked=()=>step>=3||target!==null
 function displayOnInside(){return compact&&expanded(first,measure())}
 function detach(){
  clearTimeout(pending)
  $('sheet').removeEventListener('close',displayChange)
  area.onsimulate=null;removeEventListener('resize',displayChange)
  document.removeEventListener('visibilitychange',displayChange)
  removeEventListener('pageshow',displayChange)
  removeEventListener('globehinge',nativeAngle)
  navigator.devicePosture?.removeEventListener('change',displayChange)
  postureMedia.removeEventListener?.('change',displayChange)
 }
 function displayChange(){
  if(!compact||done||sim)return
  clearTimeout(pending)
  // Wait for screen and visual viewport to agree. Rotation alone is insufficient.
  pending=setTimeout(()=>{
   if(done||sim||document.hidden||$('sheet').open)return
   const d=measure(),inside=expanded(first,d)
   if(!inside){
    if(target!==null){
     cancelAnimationFrame(playing);playing=0;target=null
     delete area.dataset.fold;finish.hidden=true;present.inert=false
     update(bare)
    }
    return
   }
   if(drag){const start=drag.start;drag=null;delete main.dataset.busy;update(start)}
   // A real display transition can identify a cover even if the model was hidden.
   strict=true
   if(playing&&target===null){displayChange();return}
   follow(d.folded ? .78 : 1,segmentAxis()||foldAxis(first,d))
  },150)
 }
 function follow(goal,direction){
  if(done||goal===target)return
  cancelAnimationFrame(playing)
  const start=p
  target=goal;area.dataset.fold=direction
  finish.hidden=true;present.inert=true
  tween(start,goal,Math.max(1,Math.abs(goal-start)*1980),unwrap)
 }
 function tween(start,goal,duration,draw){
  // Draw the first frame while the paper still covers the warming globe.
  draw(start)
  let previous=performance.now(),elapsed=0
  function animate(t){
   if(!document.hidden&&!$('sheet').open)elapsed+=Math.max(0,Math.min(70,t-previous))
   previous=t
   const a=reduce()?1:Math.min(1,elapsed/duration)
   draw(a===1?goal:start+(goal-start)*a)
   playing=a<1?requestAnimationFrame(animate):0
   if(!playing&&!done&&target!==null)finish.hidden=false
  }
  playing=requestAnimationFrame(animate)
 }
 function unwrap(t){update(t,true)}
 function update(n,folding=false){
 p=Math.min(1,Math.max(0,n))
 const {across,loosen,bow,length,lift,step:state}=frame(p,sequence())
 area.style.setProperty('--x',across)
 area.style.setProperty('--loosen',loosen)
 area.style.setProperty('--r',bow)
 area.style.setProperty('--lastBand',length)
 area.style.setProperty('--lift',lift)
 main.classList.toggle('revealing',p>.39)
 main.style.setProperty('--greeting',area.dataset.fold==='book'?Math.max(0,Math.min(1,(lift-.82)/.18)):1)
 if(state>step&&native&&!sim)window.GlobeControls?.tick()
 step=state
 // Keep the current instruction until the user releases a completed pull.
 if(!drag&&!folding&&p<1){
  const wait=step===3
  label.dataset.step=step
  label.disabled=wait
  if(wait)label.removeAttribute('aria-description')
  else label.setAttribute('aria-description','Drag as shown or tap for the next step')
  const tip=step===3?(sim?'Slide to unfold':'Unfold to open'):
   step===2&&(strict||sim)?'Slide ribbon off ↑':unwrapHints[step]
  if(label.textContent!==tip)label.textContent=tip
  area.classList.toggle('coverSequence',strict)
  if(sim&&step===3)$('foldControl').hidden=false
 }
 if(p>=1&&!done){
 done=true;if(native)window.GlobeControls?.stop();area.hidden=true;main.classList.remove('wrapped','revealing')
 restore();detach()
 onOpen()
 }}
 function auto(gesture=false){
 if(done||playing||drag||blocked()||displayOnInside())return
 if(gesture)onGesture?.()
 const goal=sequence()[step+1]
 tween(p,goal,Math.max(1,(goal-p)*1740),n=>update(n))
 }
 // Pointer taps are handled on release. Only keyboard/assistive clicks
 // should open here, or a synthetic click after a pull can skip the next step.
 label.onclick=e=>{if(!e.detail)auto(true)}
 const toggle=()=>{
  if(playing||drag||done||strict||target!==null)return
  sim=!sim;$('foldControl').hidden=true
  if(sim)area.dataset.fold=$('direction').value
  else delete area.dataset.fold
  $('angle').value=0;$('degrees').textContent='0°';update(0)
 }
 area.onsimulate=toggle
 $('endSim').onclick=toggle
 const simulatedLift=()=>bare+(1-bare)*Number($('angle').value)/180
 $('direction').onchange=e=>{area.dataset.fold=e.target.value;if(sim&&step===3)unwrap(simulatedLift())}
 $('angle').oninput=e=>{$('degrees').textContent=e.target.value+'°';if(sim&&step===3)unwrap(simulatedLift())}
 present.onpointerdown=e=>{
  if(e.button!==0||e.target.closest('button:not(#unseal)')||playing||blocked()||done||drag||displayOnInside())return
  present.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,i:e.pointerId,start:p,step}
  main.dataset.busy='1'
 }
 present.onpointermove=e=>{
 if(!drag||drag.i!==e.pointerId)return
 const x=e.clientX-drag.x,y=drag.y-e.clientY,j=drag.step
 if(Math.hypot(x,y)>=7)drag.moved=true
 let delta=(j===2?y:j===0?-x:x)/(Math.min(present.clientWidth,present.clientHeight,450)*.245)
 let a=sequence()[j],b=sequence()[j+1]
 update(Math.min(.999,b,Math.max(a,drag.start+delta*(b-a))))
 }
 function release(e){if(!drag||drag.i!==e.pointerId)return
 const i=drag.step,tap=e.type==='pointerup'&&!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7;drag=null;delete main.dataset.busy
 if(tap&&!done){auto(true);return}
 if(!done){const a=sequence()[i],b=sequence()[i+1];const complete=e.type==='pointerup'&&p>=a+.56*(b-a)
 if(complete&&i===2)onGesture?.()
 update(complete?b:a)}}
 present.onpointerup=present.onpointercancel=present.onlostpointercapture=release
 if(compact){
  $('sheet').addEventListener('close',displayChange)
  navigator.devicePosture?.addEventListener('change',displayChange)
  postureMedia.addEventListener?.('change',displayChange)
  addEventListener('resize',displayChange)
  addEventListener('pageshow',displayChange)
  document.addEventListener('visibilitychange',displayChange)
  displayChange()
 }
 function nativeAngle(e){
 if(!native||sim||drag||done||playing||document.hidden||$('sheet').open)return
 const v=Number(e.detail)
 if(v<0||v>1||!Number.isFinite(v))return
 area.dataset.fold=segmentAxis()||foldAxis(first,measure());unwrap(v)}
 addEventListener('globehinge',nativeAngle)
 update(0)
 // Already on the inner display. Play the same timeline without a hinge round trip.
 if(!native&&!compact&&first.known)follow(1,segmentAxis()||(first.flip?'flip':'book'))
 if(native)window.armGlobe?.()
 return ()=>{if(!done)restore();done=true;cancelAnimationFrame(playing);delete main.dataset.busy;detach()}
}
