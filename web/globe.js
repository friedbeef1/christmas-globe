import {extras} from './lights.js'
import {portraitMode} from './portrait.js'
import {fromContributor,count as recordAction} from './counts.mjs'
import {openReport} from './report.js'
import {offerThanks} from './thanks.js'
import {templates,illustrated,appearance,useGiftReveal} from './tree.js'
import {bauble,design} from './baubles.js'
import {groupLine,yearOf,share} from './cards.js'
import {capacity,fill,label} from './wishes.cjs'
import {detector,twist,gravity} from './snow.cjs'
import {titleForTree,route,site,native,go,esc,creatorCredit,purpose,sourceLink,usageControl,bindUsage} from './portal.js'
import {wrap} from './reveal.js'
import {identify,measure} from './cover.cjs'
import {build} from './world.js'
import {land} from './land.js'
const $=id=>document.getElementById(id),stage=$('stage'),dlg=$('sheet'),body=$('content')
const icons={sound:'M9 18V5l11-2v13M9 18a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 16a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M9 9a3 3 0 1 1 4.3 2.7Q12 12.5 12 14 M12 17v.25',close:'M6 6l12 12M6 18 18 6',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',mail:'M3 5h18v14H3zM3 6l9 7 9-7',done:'M4 13l5 5L20 6'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
for(let k of ['sound','help','prev','next'])$(k).innerHTML=icon(k)
dlg.querySelector('.close').innerHTML=icon('close')
$('flake').innerHTML=Array.from({length:6},(_,i)=>'<path transform="rotate('+i*60+' 16 16)" d="M16 16V1m-4 4 4 4 4-4m-7 6 3 3 3-3"/>').join('')
let items=[],slots=[],dim=new Set(),gift,scope='',unwrapped=false,disposeWrap
const main=document.querySelector('main')
function noteKey(i){return gift?.notes[i]?.ref??i}
let preview
const sampleGroup='Random Family in Springfield'
// The sample post is deliberately confined to this page, even on a signed-in browser.
const sampleReply={name:'Homer',sampleThanks:true,publishThanks:async({text})=>({thankYou:text||''})}
function start(g,first){
 if(!g&&site)titleForTree({group:sampleGroup})
 $('portal').hidden=true
 if(!preview)$('portal').replaceChildren()
 if(g&&yearOf(g))g.year=yearOf(g)
 gift=g;scope=g?.uid||'sample-homer'
 setOrnaments(g)
 const who=g?.name||'Homer'
 const name=$('title').querySelector('em')
 name.textContent=g?.community?who:who.length>12?who.slice(0,12)+'…':who
 if(g?.community){
  name.style.setProperty('--group-size',Math.min(12,142/Math.max(1,who.length))+'vw')
 }
 name.title=who
 name.classList.toggle('longName',who.length>8)
 $('title').querySelector('.eyebrow').textContent=preview?'Tree preview':g?(g.practice?'Practice tree':'Your Christmas keepsake'):'Sample tree'
 stage.setAttribute('aria-label','Christmas tree with glowing wishes'+(g&&!g.group?'':' · '+(g?.group||sampleGroup)))
 if(g?.community&&(g.sealed||(!preview.actions.wrapped&&(g.community==='now'||preview.opened)))){
  main.classList.remove('wrapped','revealing')
  unwrapped=true;stage.inert=false;lastTouch=performance.now();dirty=true
  restart();centreView(true);status();startMusic();startMotion(false)
  if(preview.actions.saved){
   toast(preview.actions.waiting?'Wish saved for review':'Wish added to the tree')
   if(!reduce&&!preview.actions.waiting&&items.length){
    angle=to=-items[items.length-1].a
    stir(.82,1,-.12,0)
   }
  }
 }else showGift(who,first)
 if(g?.sampleThanks)$('wrap').querySelector('.dedication').textContent='Sample tree for'
 if(!g&&site)$('wrap').querySelector('.dedication').textContent='Sample tree for'
}
function setOrnaments(g){
 items=g?g.notes.map((n,i)=>{
 const shape=appearance(i,g.notes.length,n.ornament)
 if(preview)return shape
 return {...shape,from:esc(n.from),type:esc(n.type),text:esc(n.text),photo:n.photo||undefined,sign:esc(n.from)}
 }):templates.map(item=>illustrated(item,item.sampleDesign))
 const seen=new Set(preview?[]:get('read',[]))
 read=new Set(items.flatMap((item,i)=>seen.has(noteKey(i))?[i]:[]));finish=items.length&&read.size===items.length?6:0
 hits.forEach(b=>b.remove());hits=[]
 if(render){render.dispose();render=null}
 stage.replaceChildren();slots=initialSlots();setup();updateTree(slots);zoomButtons.hidden=!render
}
let countedReveal=false
function showGift(who=gift?.name||'Homer',first){
 idleSpin=0
 if(items.length<=2)angle=to=0
 centreView(true);render?.calm();snowMotion.clear()
 unwrapped=false;stage.inert=true;dirty=true;opening=false;zoom=0;sel=-1;hover=-1;drag=null;to=angle
 status()
 startMusic()
 disposeWrap?.();disposeWrap=wrap(who,()=>reduce,()=>{
  if(site&&!preview&&!countedReveal){
   if(!gift)recordAction('sample_opens')
   else if(gift.publishThanks&&!gift.practice&&!gift.sampleThanks&&!gift.immediate)recordAction('recipient_opens')
   countedReveal=true
  }
  if(preview?.actions){preview.opened=true;put(preview.openKey,true)}
  unwrapped=true;stage.inert=false;lastTouch=performance.now();dirty=true;delete main.dataset.busy;restart();if(preview)$('album').focus({preventScroll:true});stir(.69,1,-.12,0);startMotion(false);startMusic()},first,()=>{startMusic();startMotion(true)},gift?.community?'':gift?gift.group:sampleGroup)
}
let read=new Set(),memory={},reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
function storeFor(k){return k==='read'&&gift?.practice?sessionStorage:localStorage}
function get(k,f){try{return JSON.parse(storeFor(k).getItem('globe-2-'+(k==='read'?scope:'prefs')+k)??'null')??f}catch{return memory[k]??f}}
function put(k,v){memory[k]=v;try{storeFor(k).setItem('globe-2-'+(k==='read'?scope:'prefs')+k,JSON.stringify(v))}catch{}}
let delay
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(delay);delay=setTimeout(()=>$('toast').hidden=true,2900)}
// One continuous stereo mix keeps the crossfades sample-aligned across mobile browsers.
const songs=[['Paper Stars',0],['Snow in the Lamplight',58.44],['When the House Sleeps',116.21]]
let audio,source,volume,buffer,music=false
// A locked screen and a background tab both hide the document.
let pageAway=document.hidden,resumeOnReturn=false
function backgroundPause(){return pageAway&&!get('keepVolume',false)}
function syncMusicVisibility(hidden){
 pageAway=hidden
 if(backgroundPause()){
  if(!audio)return
  resumeOnReturn=music||sound.disabled||resumeOnReturn
  if(volume){
   volume.gain.cancelScheduledValues(audio.currentTime)
   volume.gain.setValueAtTime(0,audio.currentTime)
  }
  playing(false)
  audio.suspend().catch(()=>{})
 }else if(!hidden&&resumeOnReturn){
  resumeOnReturn=false
  startMusic()
 }
}
document.addEventListener('visibilitychange',()=>syncMusicVisibility(document.hidden))
addEventListener('pagehide',()=>syncMusicVisibility(true))
addEventListener('pageshow',()=>syncMusicVisibility(document.hidden))
// Opening the lid is a trusted gesture. A hinge-only reveal may need a first tap.
function startMusic(){
 if(music||sound.disabled||!get('music',true))return
 if(backgroundPause()){resumeOnReturn=true;return}
 play(undefined,true)
}
const musicGestures=['pointerup','touchend','keydown','click']
function retryMusic(e){
 if(e.target.closest?.('#sound,[data-track]'))return
 startMusic()
}
function waitForMusicGesture(){
 for(const event of musicGestures)document.addEventListener(event,retryMusic,true)
}
function cancelMusicRetry(){
 for(const event of musicGestures)document.removeEventListener(event,retryMusic,true)
}
const sound=$('sound')
icons.paused='M9 18V5l11-2v13M9 18a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M20 16a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M3 3l18 18'
icons.keep='M7 17V5l6-1M7 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M12 12h10v9H12zM14 12V9a3 3 0 0 1 6 0v3'
function playing(on){
 music=on
 const keep=get('keepVolume',false)
 const paused=!on&&!get('music',true)
 const mode=on?(keep?'keep':'normal'):paused?'paused':'ready'
 const label={normal:'Pause music',paused:'Resume and keep playing when locked',keep:'Return to normal playback and pause when locked',ready:'Play music'}[mode]
 sound.dataset.mode=mode
 sound.innerHTML=icon(mode==='normal'||mode==='ready'?'sound':mode)
 sound.setAttribute('aria-pressed',String(on))
 sound.setAttribute('aria-label',label)
 sound.title=label
}
playing(false)
async function play(index,automatic=false){
 if(sound.disabled)return
 cancelMusicRetry()
 sound.disabled=true
 try{
  if(!audio)audio=new AudioContext()
  const context=audio
  if(music&&index===undefined){
   put('music',false)
   volume.gain.setTargetAtTime(0,audio.currentTime,.033)
   await new Promise(r=>setTimeout(r,140))
   await context.suspend();playing(false)
   return
  }
  // Don't leave the button disabled while waiting for a mobile browser gesture.
  if(automatic&&audio.state==='suspended'&&!navigator.userActivation?.isActive){
   waitForMusicGesture()
   // A permitted resume can take more than one event loop turn. If blocked,
   // leave the normal controls available and retry during the first gesture.
   audio.resume().then(()=>{
    if(audio===context&&context.state==='running')startMusic()
   }).catch(()=>{})
   return
  }
  await Promise.race([audio.resume(),new Promise(resolve=>setTimeout(resolve,1200))])
  if(audio!==context||backgroundPause())return
  if(audio.state!=='running')throw Error('Audio needs a gesture')
  if(!buffer){
   const raw=atob($('score').content.textContent.trim())
   buffer=await audio.decodeAudioData(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer)
   if(audio!==context||backgroundPause())return
  }
  if(!source||index!==undefined){
   if(source){
    volume.gain.setTargetAtTime(0,audio.currentTime,.018)
    source.stop(audio.currentTime+.1)
   }
   source=audio.createBufferSource();source.buffer=buffer;source.loop=true
   volume=audio.createGain();volume.gain.value=0
   source.connect(volume).connect(audio.destination)
   source.start(0,songs[index??0][1])
  }
  volume.gain.setTargetAtTime(.528,audio.currentTime,.125)
  playing(true)
  if(!automatic)put('music',true)
 }catch{
  playing(false)
  if(automatic)waitForMusicGesture()
  else toast('Music is unavailable in this browser.')
 }
 finally{sound.disabled=false}
}
sound.onclick=async()=>{
 // Keep the current song and position when changing only the background policy.
 if(music&&get('keepVolume',false)){
  put('keepVolume',false)
  playing(true)
  toast('Music on · Pauses when locked')
  return
 }
 const resume=sound.dataset.mode==='paused'
 await play()
 if(resume&&music){
  put('keepVolume',true)
  playing(true)
 }
 if(music)toast(get('keepVolume',false)?'Music on · Keep playing when locked':'Music on · Pauses when locked')
 else if(!get('music',true))toast('Paused · Tap again to resume and keep playing when locked')
}
let idleSpin=0
function showTapCue(hint){
 const one=items.length===1
 const sealed=preview&&!gift.notes.some(n=>n.shared&&!preview.seen.has(n.shared.ref))
 const text=sealed?'Dim ornaments keep private wishes sealed':one?'Tap the glowing ornament':'Tap a glowing ornament'
 hint.innerHTML='<span class="tapCue">'+text.replace('glowing ornament','<em>glowing ornament</em>')+'</span>'
}
function sendOwn(){
 history.pushState({fromGift:true,recipient:!!gift?.copyRecovery&&!preview&&!gift?.immediate,test:!!(gift?.immediate||gift?.sampleThanks)},'','#personal')
 location.reload()
}
function addSendOwn(){
 if(!site||preview||gift?.practice)return
 body.insertAdjacentHTML('beforeend','<button class="sendOwn" id="sendOwn">Send your own tree</button>')
 $('sendOwn').onclick=sendOwn
}
$('shareApp').hidden=!site
$('shareApp').onclick=()=>share(null,false,'shareApp')
$('sendNext').onclick=sendOwn
$('createFromGroup').onclick=()=>{
 const a=preview?.actions
 if((a?.saved||a?.mine)&&!a.closed){leavePreview();a.invite();return}
 if(a?.mine||a?.saved)return fromContributor()
 location.assign('/#create')
}
function status(){
$('sendNext').hidden=!site||!!preview||!!gift?.practice
const hint=$('hint')
if(items.length&&read.size===items.length){
 hint.innerHTML=site&&gift?'<button id="another"></button>':'✦ &nbsp; All wishes opened &nbsp; ✦'
}else if(!render){
 hint.textContent='3D requires WebGL 2.'
}else showTapCue(hint)
if($('another')){
 if(gift?.practice)$('another').textContent='Back to practice'
 else if(gift)$('another').textContent=gift.copyRecovery?'Keep my tree link':'All wishes opened'
 $('another').onclick=()=>gift.practice?go('practice'):keep()
}
if(preview){
 if(preview.actions){
  const a=preview.actions, second=$('sendNext')
  if(!items.length)hint.textContent=a.waiting?'Awaiting review':a.closed?'No wishes yet':'Turn the tree'
  else if(gift.sealed)hint.textContent='Wishes open 25 Dec'
  else if(!gift.notes.some(n=>n.shared&&!preview.seen.has(n.shared.ref)))hint.textContent='Tap to read again'
  const signed=!!a.mine||!!a.saved
  const justSigned=signed&&!a.closed
  const primary=a.closed?a.invite:a.write
  $('createFromGroup').querySelector('span').textContent=justSigned?'Invite more friends':'Send your own tree'
  $('createFromGroup').querySelector('svg').style.display=justSigned?'none':''
  $('album').textContent=justSigned?'Add another wish':a.closed?'Share the tree':'Leave a wish'
  $('album').setAttribute('aria-label',$('album').textContent)
  $('album').onclick=()=>{leavePreview();primary()}
  second.hidden=false
  second.querySelector('span').textContent=gift.sealed?'Remind me on Christmas Day':preview.hasShared?'Read wishes':'Tree options'
  second.onclick=()=>{if(gift.sealed){leavePreview();a.remind()}else if(preview.hasShared)sharedAlbum();else leavePreview()}
  return
 }
 if(!items.length)hint.textContent='Waiting for the first wish'
 else if(preview.example&&render)hint.textContent='Imagine your ornament here'
 $('album').textContent=preview.hasShared?'Shared wishes':preview.label
 $('album').setAttribute('aria-label',$('album').textContent)
 return
}
const title=label(gift?.signed??items.length)
$('album').innerHTML=icon('mail')+((gift?.signed??items.length)>=1000?(gift?.signed??items.length).toLocaleString('en-US')+' wishes':title)
$('album').setAttribute('aria-label',title)
}
let hits=[]
let render,drawSky,angle=0,to=0,hover=-1,zoom=0,sel=-1,opening=false,mode='',time=0,finish=items.length&&read.size===items.length?6:0,tx=0,ty=0,mx=0,my=0,drag=null,tilt=false,lastTouch=0,dirty=true,last=0,raf
function initialSlots(){return items.slice(0,capacity).map((_,i)=>i)}
function updateTree(current){
 idleSpin=0
 slots=fill(current,items.length,read)
 dim.clear()
 slots.forEach((id,i)=>{
   const shared=preview&&gift.notes[id]?.shared
  if(read.has(id)||preview&&!preview.example&&(!shared||preview.seen.has(shared.ref)))dim.add(i)
  hits[i].setAttribute('aria-label',preview?(shared?'Shared ':gift.notes[id]?.mine?'Your private ':'Sealed ')+(design(items[id].mark)?.name||'Christmas')+' ornament':(read.has(id)?'Reopen':'Open')+' '+(design(items[id].mark)?.name||'')+' ornament from '+(gift?gift.notes[id].from:items[id].from))
  render?.decorate(i,items[id])
 })
 dirty=true
}
function setup(){
 $('prev').hidden=$('next').hidden=false
 try{render=build(stage,items.slice(0,capacity),gift?.year,gift?gift.group:sampleGroup);$('snow').hidden=false}catch(err){$('snow').hidden=true;console.warn(err);stage.innerHTML='<button class="pill" id="simple" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:230px">Open memories without 3D</button>';if(preview)$('simple').textContent='See the sealed wish'
 $('simple').onclick=()=>preview?sealedWish(0):album();$('prev').hidden=$('next').hidden=true}
hits=slots.map((_,i)=>{
let b=document.createElement('button');b.className='hit';b.hidden=true;stage.append(b)
b.onpointerenter=()=>{hover=i;dirty=true};b.onpointerleave=()=>{hover=-1;dirty=true};b.onclick=e=>{if(e.detail===0)openNote(i)};return b})
render?.resize()
}
function resize(){stopGesture();drawSky=land($('land'),$('flakes'));render?.resize();dirty=true}

function near(a,b){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))}
function turnBy(radians){
 if(!unwrapped||opening||dlg.open||drag||!render)return
 lastTouch=performance.now();to+=radians;idleSpin=0;stir(.29,-Math.sign(radians),0,0);dirty=true
}
function turn(d){turnBy(d*Math.PI/3)}
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1)
// Each additional finger changes the gesture, never the selected note.
const fingers=new Map()
resize();addEventListener('resize',resize)
let pitch=0,scale=1,offsetX=0,offsetY=0,returning=false,priorAngle=0
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const resetView=document.createElement('button')
resetView.id='resetView';resetView.hidden=true;resetView.textContent='Reset view'
$('hint').after(resetView)
function updateView(){
 const outside=Math.abs(pitch)>.01||scale>1.005
 resetView.hidden=!outside
 $('hint').hidden=outside
 stage.classList.toggle('lens',scale>1.08)
 dirty=true
}
function stopGesture(){
 fingers.clear();drag=null;hover=-1
}
function centreView(immediate=false){
 stopGesture()
 returning=!immediate&&!reduce
 if(!immediate){to=near(angle,0);if(reduce)angle=to}
 if(!returning){pitch=offsetX=offsetY=0;scale=1;updateView()}
 lastTouch=performance.now()
}
resetView.onclick=()=>centreView()
const zoomButtons=document.createElement('div')
zoomButtons.id='zoomButtons'
zoomButtons.innerHTML='<button class="circle" id="zoomIn" aria-label="Zoom in">+</button><button class="circle" id="zoomOut" aria-label="Zoom out">−</button>'
main.append(zoomButtons)
for(const [id,d] of [['zoomIn',1],['zoomOut',-1]])$(id).onclick=()=>{
 if(opening||!unwrapped||!render)return
 stopGesture();returning=false;lastTouch=performance.now()
 if(d<0&&scale<=1.25){scale=1;offsetX=offsetY=0;updateView()}
 else focusAt(scale+d*.25,0,0,0,0)
}
function focusAt(next,x,y,dx=0,dy=0){
 const prev=scale
 scale=clamp(next,1,2.15)
 const bound=(scale-1)*.72
 offsetX=clamp(x+dx-(x-offsetX)*scale/prev,-bound,bound)
 offsetY=clamp(y+dy-(y-offsetY)*scale/prev,-bound,bound)
 updateView()
}
function pair(){
 const [a,b]=fingers.values(),r=stage.getBoundingClientRect()
 return {gap:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x-2*r.left)/r.width-1,y:(a.y+b.y-2*r.top)/r.height-1}
}
function single(pt,t,i){
 return {...pt,t,a:angle,p:pitch,moved:false,i,spin:twist(angle,t),lift:twist(pitch,t)}
}
stage.onpointerdown=e=>{
 if(e.button!==0||opening||!unwrapped||!render||dlg.open||fingers.size>=2)return
 stage.setPointerCapture(e.pointerId)
 const pt={x:e.clientX,y:e.clientY}
 // Pick the closest projected centre where two 44px touch targets overlap.
 let index=hits.indexOf(e.target),best=Infinity
 if(index>=0)hits.forEach((b,i)=>{
  if(b.hidden)return
  const r=b.getBoundingClientRect()
  const dist=Math.hypot(pt.x-r.x-r.width/2,pt.y-r.y-r.height/2)
  if(dist<best&&dist<=r.width*.52){index=i;best=dist}
 })
 fingers.set(e.pointerId,pt);returning=false;lastTouch=performance.now();to=angle
 drag=fingers.size===2?{pair:pair()}:single(pt,e.timeStamp,index)
}
function rotateTree(e){
 if(!drag||!fingers.has(e.pointerId))return
 const pt={x:e.clientX,y:e.clientY},d=drag
 fingers.set(e.pointerId,pt)
 if(d.pair){
  const before=d.pair,now=pair()
  focusAt(scale*now.gap/before.gap,before.x,before.y,now.x-before.x,now.y-before.y)
  d.pair=now
  return
 }
 const x=pt.x-d.x,y=pt.y-d.y
 if(Math.hypot(x,y)>6)d.moved=true
 if(!d.moved)return
 const length=stage.clientWidth*Math.sqrt(scale)
 angle=to=d.a+(Math.abs(x)<Math.abs(y)*.09?0:x/length*5.3)
 pitch=clamp(d.p+(Math.abs(y)<Math.abs(x)*.12?0:y/length*2.04),-.36,.75)
 updateView()
 const spin=d.spin(angle,e.timeStamp),lift=d.lift(pitch*1.65,e.timeStamp)
 if(spin){d.speed=spin;d.at=e.timeStamp}
 const power=Math.min(1,Math.hypot(spin,lift))
 if(power&&canStir(true))render.stir(power,-spin/power,0,-lift/power)
}
stage.onpointermove=rotateTree
stage.onpointerup=e=>{
 if(!fingers.has(e.pointerId))return
 rotateTree(e)
 const d=drag
 fingers.delete(e.pointerId);lastTouch=performance.now()
 if(fingers.size){
  drag=single(fingers.values().next().value,e.timeStamp,-1)
  drag.afterPinch=true
  return
 }
 drag=null
 if(d.afterPinch)return
 const up=d.y-e.clientY,elapsed=Math.max(32,e.timeStamp-d.t)
 if(up>27&&up>Math.abs(e.clientX-d.x)*5&&up/elapsed>.55){
  pitch=d.p;angle=to=d.a;updateView()
  stir(Math.min(1,.53+up/elapsed*.39),manualDirection*=-1,-.38,0)
 }else if(!d.moved&&d.i>=0)openNote(d.i)
 else if(!d.moved)openRandomWish()
 else{
  if(!reduce&&d.speed&&e.timeStamp-d.at<95)to+=.20*d.speed*Math.abs(d.speed)
 }
}
stage.onpointercancel=stage.onlostpointercapture=e=>{if(fingers.has(e.pointerId))stopGesture()}
stage.addEventListener('wheel',e=>{
 if(!unwrapped||!render||drag||dlg.open||opening)return
 e.preventDefault();returning=false;lastTouch=performance.now()
 const r=stage.getBoundingClientRect()
 focusAt(scale*Math.exp(-e.deltaY*(e.deltaMode ? .04 : .0024)),2*(e.clientX-r.left)/r.width-1,2*(e.clientY-r.top)/r.height-1)
},{passive:false})
addEventListener('pointermove',e=>{if(!tilt&&!drag&&!dlg.open&&!opening&&e.pointerType==='mouse'){mx=(e.clientX/innerWidth-.5)*2;my=(.5-e.clientY/innerHeight)*2}})
document.addEventListener('keydown',e=>{if(!dlg.open){if(unwrapped&&render&&!opening&&!drag){
 if(e.key==='Home')centreView()
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  returning=false;pitch=clamp(pitch+(e.key==='ArrowUp' ? .12 : -.12),-.36,.75);updateView()
 }
 if(['+','=','-'].includes(e.key)&&!e.ctrlKey&&!e.metaKey){returning=false;focusAt(scale*(e.key==='-' ? .8 : 1.25),0,0)}
}
if(e.key==='ArrowLeft')turn(-1);if(e.key==='ArrowRight')turn(1);if(e.key==='Escape'&&opening){opening=false;dirty=true}}})
function modal(m,html){
stopGesture()
snowMotion.clear();reset=null;mode=m;body.innerHTML=html
if(!dlg.open)dlg.showModal()
dlg.scrollTop=0;dlg.querySelector('.close').focus({preventScroll:true})}
function pickWish(options,seen){
 const unread=options.filter(x=>!seen(x))
 const pool=unread.length?unread:options
 return pool[Math.floor(Math.random()*pool.length)]
}
async function openRandomWish(){
 if(!items.length||opening||dlg.open)return
 if(!preview){
  priorAngle=angle
  return showNote(pickWish(items.map((_,i)=>i),i=>read.has(i)))
 }
 if(gift.sealed)return
 const state=preview
 const choices=gift.notes.filter(n=>n.shared||n.mine&&state.readMine)
 const seen=n=>n.shared?state.seen.has(n.shared.ref):state.mineRead
 // The globe displays at most 16 ornaments. Look beyond them once those are read.
 if(items.length>=16&&state.list&&!choices.some(n=>!seen(n))){
  if(state.searching)return
  state.searching=true
  try{
   let after=0,repeat,count=0
   do{
    const page=await state.list(after)
    if(preview!==state||dlg.open||drag||opening)return
    const notes=page.shared.filter(Boolean)
    const unread=notes.filter(n=>!state.seen.has(n.ref))
    if(unread.length)return sharedWish(unread[Math.floor(Math.random()*unread.length)])
    for(const note of notes)if(Math.random()<1/++count)repeat=note
    after=page.next
   }while(after)
   if(repeat)return sharedWish(repeat)
  }catch{if(preview===state)toast('Couldn’t load wishes. Try again.');return}
  finally{state.searching=false}
 }
 if(choices.length)sealedWish(gift.notes.indexOf(pickWish(choices,seen)))
}
function openNote(i){
if(opening||drag)return
if(dlg.open)dlg.close()
priorAngle=angle;sel=i;opening=true;hover=-1;to=near(angle,-items[i].a);dirty=true
if(!render)showNote()
}
function saveOpened(){
 if(preview){
  if(preview.actions)put(preview.readKey,[...preview.seen].slice(-2000))
 }else put('read',[...read].map(noteKey))
 updateTree(slots);status()
}
function unreadAction(anchor,id){
 const opened=preview?preview.seen:read
 const all=id===undefined
 if(!opened.size)return
 const button=document.createElement('button')
 button.className='unreadAction'
 button.textContent=all?'Mark all as unread':'Mark as unread'
 button.onclick=()=>{
  if(all)opened.clear()
  else opened.delete(id)
  finish=0
  saveOpened()
  dlg.close()
 }
 anchor.before(button)
}
async function showNote(id=slots[sel],list=null){
 opening=false;to=priorAngle
 if(preview)return sealedWish(id)
 let {photo,from,type,text,sign}=items[id]
 const editorial=gift?.notes[id]?.editorial
 if(gift?.load&&!editorial){
  modal('loading','<h2 id="heading">Opening your wish…</h2>')
  const pending=$('heading')
  try{
   const note=await gift.load(id)
   if(!pending.isConnected||!dlg.open)return
   photo=note.photo||undefined;type=esc(note.type);text=esc(note.text)
  }catch{
   if(!pending.isConnected||!dlg.open)return
   modal('error','<h2 id="heading">Wish unavailable</h2><p>Check your connection or reopen the tree to refresh the list.</p><button id="retryWish" class="primary">Try again</button>')
   $('retryWish').onclick=()=>showNote(id,list)
   return
  }
 }
 read.add(id);saveOpened()
 modal('note','<div class="eyebrow">'+type+'</div><h2 id="heading">'+(editorial?'':'From ')+from+'</h2>'+(bauble(items[id].mark)||(photo?'' :'<div style="font-size:46px;color:#b68139">'+items[id].mark+'</div>'))+(photo?'<img class="photo" alt="Attached memory" src="'+esc(photo)+'">':'')+'<p class="letter">'+text+'</p><div class="signature">'+(editorial?'Little Lights':sign)+'</div><button id="back" class="primary">'+(render?'Back to the tree':'Back to memories')+'</button>')
 if(!editorial&&(typeof gift?.publishThanks==='function'||(site&&!gift))){
  $('back').insertAdjacentHTML('beforebegin','<small class="personalReply">Want to thank '+from+' personally? Reach out to them directly.</small>')
 }
 unreadAction($('back'),id)
 addSendOwn()
 $('back').onclick=()=>render?dlg.close():album(list)
 if(list){
  const back=document.createElement('button')
  back.className='primary';back.id='backList';back.textContent='Back to your wishes'
  back.onclick=()=>album(list)
  $('back').before(back)
  $('back').className='secondary'
  if(!render)$('back').hidden=true
 }
}
function album(previous){
 const state=previous||{query:'',filter:'all',limit:40}
 modal('album','<div class="eyebrow">Christmas'+(gift?.year?' '+gift.year:'')+'</div><h2 id="heading">'+label(gift?.signed??items.length)+'</h2>'+groupLine(gift||{group:sampleGroup})+
  (items.length>10?'<div class="wishTools"><input type="search" id="findWish" aria-label="Search by name" placeholder="Search by name"><div class="wishFilters"><button data-kind="all">All</button><button data-kind="new">Unopened</button><button data-kind="seen">Opened</button></div></div>':'')+
  '<div id="wishes"></div><div class="actions"><button id="return" class="primary">Close</button></div>')
 unreadAction(body.querySelector('.wishTools')||$('wishes'))
 offerThanks(gift||site&&sampleReply,modal,()=>album(state))
 if(gift?.foldClaim){
  body.insertAdjacentHTML('beforeend',recoveryControls())
  bindRecovery()
 }
 addSendOwn()
 const results=$('wishes')
 function draw(){
  const q=state.query.trim().toLocaleLowerCase()
  const rows=[]
  let more=false
  for(let i=0;i<items.length;i++){
   if(state.filter!=='all'&&read.has(i)!==(state.filter==='seen'))continue
   if(q&&!(gift?.notes[i].from??items[i].from).toLocaleLowerCase().includes(q))continue
   if(rows.length>=state.limit){more=true;break}
   const {from,color,mark}=items[i]
   rows.push('<button class="row" data-index="'+i+'">'+(bauble(mark,true)||'<b class="token" style="--color:'+color+'">'+mark+'</b>')+from+(gift?.notes[i]?.editorial?' · Little Lights':'')+'<span>'+(read.has(i)?'Opened':'Unopened')+'</span>'+icon('next')+'</button>')
  }
  results.innerHTML=(rows.join('')||'<p>No matching wishes.</p>')+(more?'<button class="secondary" id="moreWishes">Show more</button>':'')
  if(more)$('moreWishes').onclick=()=>{state.limit+=40;draw()}
  body.querySelectorAll('[data-kind]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.kind===state.filter))
 }
 if($('findWish')){
  $('findWish').value=state.query
  $('findWish').oninput=e=>{state.query=e.target.value;state.limit=40;draw()}
  body.querySelectorAll('[data-kind]').forEach(el=>el.onclick=()=>{state.filter=el.dataset.kind;state.limit=40;draw()})
 }
 results.onclick=e=>{
  const row=e.target.closest('[data-index]')
  if(!row)return
  const id=+row.dataset.index
  state.focus=id
  state.scroll=dlg.scrollTop
  priorAngle=angle;showNote(id,state)
 }
 draw()
 dlg.scrollTop=state.scroll||0
 if(state.focus!=null)results.querySelector('[data-index="'+state.focus+'"]')?.focus({preventScroll:true})
 $('return').onclick=()=>dlg.close()
}
$('album').onclick=()=>preview?(preview.hasShared?sharedAlbum():leavePreview()):album()
dlg.onclose=()=>{if(!dlg.open){dirty=true;mode='';lastTouch=performance.now();hover=-1}}
dlg.querySelector('.close').onclick=()=>{if(!$('submitNote')?.disabled)dlg.close()}
dlg.addEventListener('click',e=>{if(e.target===dlg&&mode!=='report'&&!$('submitNote')?.disabled)dlg.close()})
function loop(stamp){
raf=requestAnimationFrame(loop)
if(document.hidden||dlg.open)return
let dt=Math.min(.19,(stamp-last)/1000)
if(!dirty&&dt<(unwrapped?1/65:1/34))return
last=stamp
if(!reduce)time+=dt
let k=reduce?1:1-Math.exp(-dt*8.4)
if(!drag)angle+=(to-angle)*k
if(returning){
 pitch*=1-k;scale+=(1-scale)*k;offsetX*=1-k;offsetY*=1-k
 if(Math.abs(pitch)<.002&&scale<1.002){returning=false;pitch=offsetX=offsetY=0;scale=1}
 updateView()
}
// Use the renderer’s visibility for each physical slot, including replacement
// wishes. A visible edge ornament needs no help. A resting phone still sends tilt.
if(unwrapped&&render&&!reduce&&scale===1&&!returning&&Math.abs(pitch)<.01&&
 !drag&&!opening&&zoom===0&&stamp-lastTouch>3600&&hover<0&&
 !stage.contains(document.activeElement)&&!asking){
 const hidden=hits.findIndex((hit,i)=>hit.hidden&&!dim.has(i))
 if(hidden<0)idleSpin=0
 else{
  // Start toward the nearest side of this wish. Continue in one direction
  // while other ornaments pass behind, so dense trees never rock in place.
  if(!idleSpin)idleSpin=Math.sign(near(angle,-items[hidden].a)-angle)||1
  to+=idleSpin*dt*.09
 }
}else idleSpin=0
tx+=((reduce||opening?0:mx)-tx)*k;ty+=((reduce||opening?0:my)-ty)*k
if(opening&&Math.abs(to-angle)<.15){zoom=reduce?1:Math.min(1,zoom+dt*1.86)}
if(!opening&&zoom>0)zoom=reduce?0:Math.max(0,zoom-dt*2.35)
if(!opening&&zoom===0&&sel>=0){sel=-1;dirty=true}
if(unwrapped&&items.length&&read.size===items.length&&!opening&&zoom===0&&finish<6){finish=reduce?6:finish+dt*2.65}
if(reduce&&!dirty&&!opening&&(unwrapped||!main.classList.contains('revealing')))return
dirty=false
drawSky(time)
if(unwrapped||main.classList.contains("revealing"))render?.frame(time,angle,tx,ty,zoom*zoom*(3-2*zoom),sel,dim,finish,hover,reduce?0:dt,pitch,scale,offsetX,offsetY,tilt&&!reduce?downVector:null).forEach(({x,y,size,visible},i)=>{
const b=hits[i];b.hidden=!visible;if(!visible)return
b.style.width=b.style.height=size.toFixed(1)+'px';b.style.transform='translate3d('+(x-size/2).toFixed(1)+'px,'+(y-size/2).toFixed(1)+'px,0)'})
if(unwrapped&&zoom===1&&opening)showNote()
}
requestAnimationFrame(loop)
let shake=get('shake',true),sensor=native||typeof window.DeviceMotionEvent!=="undefined"&&!window.DeviceMotionEvent.requestPermission,reset,baseB,baseG,cool=0,lastMotion=0
function eligible(){return !main.dataset.busy&&shake&&sensor&&!dlg.open&&!opening&&!document.hidden&&!drag&&zoom===0&&performance.now()>Math.max(lastTouch+700,cool)}
const snowMotion=detector()
function canStir(turning=false){
 return unwrapped&&render&&!reduce&&!document.hidden&&!dlg.open&&!opening&&(turning||!drag)&&zoom===0
}
function stir(...force){
 if(!canStir())return
 render.stir(...force);dirty=true
}
let manualDirection=1,lastSignal=-Infinity
let downVector=null
let motionOn=get('globeMotion',true),asked=false,asking=false,orientationOK=false
const needsTap=()=>!native&&[window.DeviceMotionEvent,window.DeviceOrientationEvent].some(api=>typeof api?.requestPermission==='function')
function readyForMotion(){return motionOn&&!reduce&&render&&available()}
// A direct group link skips the wrapping gesture. Ask once on its first
// globe interaction on browsers that require activation for sensor access.
stage.addEventListener('pointerup',e=>{
 if(fingers.has(e.pointerId)&&unwrapped&&!blockedByRotation()&&needsTap())startMotion(true)
},true)
function motionHint(){
 if(reduce)return 'Snow is paused while Reduce motion is on.'
 if(!motionOn)return 'Motion is off. Spin the tree or tap the snowflake.'
 if(tilt||performance.now()-lastSignal<2500)return 'Motion detected. Shake or spin for snow.'
 if(!asked&&needsTap())return 'Tap the globe to allow tilt and shake.'
 if(asked&&!sensor&&!orientationOK)return 'Allow motion in your browser settings to use tilt and shake.'
 return 'No motion detected. Spin the tree or tap the snowflake.'
}
// Both permission requests must begin in the opening gesture, before the first await.
async function startMotion(gesture,manual=false){
 if(asking||reduce||(!manual&&(!readyForMotion()||asked)))return
 if(!gesture&&needsTap())return
 asked=true;asking=true
 const ask=async api=>{
  if(!api)return false
  if(native||!api.requestPermission)return true
  try{return await api.requestPermission()==='granted'}catch{return false}
 }
 const [o,m]=await Promise.all([ask(window.DeviceOrientationEvent),ask(window.DeviceMotionEvent)])
 asking=false
 orientationOK=o
 sensor=native||m
 if(!manual&&(!motionOn||reduce))return
 if(manual){motionOn=true;put('globeMotion',true)}
 tilt=false;baseB=baseG=null;snowMotion.clear()
 if(manual&&mode==='help'&&dlg.open){
  if(!o&&!sensor){$('sensorinfo').textContent='Motion is unavailable. You can still drag and pinch.';return}
  dlg.close()
 }
 if(!o&&!sensor)toast('Spin the tree or tap the snowflake for snow.')
 else if(manual)toast('Tilt gently or shake for snow.')
}
$('snow').onclick=()=>{
 if(reduce){toast('Snow is paused while Reduce motion is on.');return}
 if(!canStir())return
 stir(.79,manualDirection*=-1,0,0)
 if(motionOn&&!asked&&needsTap())startMotion(true)
 else toast(motionHint())
}
function motion(e){
if(blockedByRotation())return
if(!document.hidden&&[e.acceleration,e.accelerationIncludingGravity].some(a=>a&&[a.x,a.y,a.z].every(Number.isFinite)&&Math.hypot(a.x,a.y,a.z)>.1)){
 lastSignal=performance.now()
 if(!window.DeviceMotionEvent?.requestPermission)sensor=true
}
if(unwrapped&&render){
 reset=null
 if(!motionOn||!sensor||!canStir()){snowMotion.clear();return}
 const pulse=snowMotion.read(e,performance.now())
 if(pulse)stir(...pulse)
 return
}
if(!eligible()){reset=null;return}
const a=e.acceleration
if(!a||!Number.isFinite(a.x)||!Number.isFinite(a.y)||!Number.isFinite(a.z))return
let v=[a.x,a.y,a.z],len=Math.hypot(...v),now=performance.now()
if(len>23||Math.hypot(e.rotationRate?.alpha||0,e.rotationRate?.beta||0,e.rotationRate?.gamma||0)>180){reset=null;cool=now+550;return}
if(len<5.2)return
if(reset&&now-lastMotion<75)return
if(reset&&now-lastMotion<445&&v.reduce((s,x,i)=>s+x*reset[i],0)<-.58*len*Math.hypot(...reset)){reset=null;report();return}
reset=v;lastMotion=now}
function orient(e){if(blockedByRotation()||!orientationOK||!motionOn||!unwrapped||document.hidden||reduce||dlg.open||drag||!Number.isFinite(e.gamma)||!Number.isFinite(e.beta))return
tilt=true;downVector=gravity(e.beta,e.gamma)
if(baseB==null){baseB=e.beta;baseG=e.gamma}
const limit=x=>Math.min(1,Math.max(-1,x/19))
mx=limit(e.gamma-baseG);my=limit(baseB-e.beta)}
function restart(){downVector=null;stopGesture();snowMotion.clear();baseB=baseG=null;reset=null;mx=my=0;cool=performance.now()+800}
const blockedByRotation=portraitMode(dlg,restart)
addEventListener('orientationchange',restart);document.addEventListener('visibilitychange',restart)
addEventListener('deviceorientation',orient);if(native)addEventListener('globeaccel',e=>motion({acceleration:e.detail}));else addEventListener('devicemotion',motion)
function available(){return native||'DeviceOrientationEvent' in window||'DeviceMotionEvent' in window}
function recoveryControls(){
 return typeof gift?.copyRecovery==='function'?'<button id="copyRecovery" class="secondary">Copy private recovery link</button><small id="recoveryStatus" role="status">Anyone with this link can read your wishes. Keep it private.</small>':''
}
function bindRecovery(){
 if($('copyRecovery'))$('copyRecovery').onclick=gift.copyRecovery
}
function keep(){
 const message=gift.copyRecovery?'<h2 id="heading">Keep your tree link</h2><p>Open your original link in this browser to come back. Use your private recovery link on another device.</p>':'<h2 id="heading">All wishes opened</h2>'
 modal('keep',message+recoveryControls()+'<div class="actions"><button class="secondary" id="toTree">Back to the tree</button><button class="secondary" id="makeAnother">Send your own tree</button></div>')
 offerThanks(gift,modal,keep)
 bindRecovery()
 $('toTree').onclick=()=>dlg.close()
 $('makeAnother').onclick=sendOwn
}
function help(){
 const title=native?esc(window.globeBuild||'Little Lights QA'): 'Little Lights · Web · 251226 v1'
 const version=native?esc(window.globeVersion||'Android'): 'Build 2026122501'
 const about='<div class="eyebrow">Help and settings</div><h2 id="heading" style="font-size:26px">'+title+'</h2><small>'+version+'</small><small class="creatorCredit">'+creatorCredit+'</small><div class="actions"><button class="primary" id="problem">Report a problem</button></div><p><strong>'+purpose+'</strong></p><small>Someone may still remember a kindness you’ve forgotten. Little Lights gives us a little nudge to tell each other what stayed with us.</small>'
 const credit='<section class="musicCredit"><strong>Christmas lo-fi</strong><small>Tap the music note to pause, keep playing when locked, or return to normal. Background playback depends on your browser.</small><small>Created with Google Flow Music · Loops all three</small>'+songs.map(([title],i)=>'<button type="button" data-track="'+i+'" aria-label="Play '+title+'">'+title+'</button>').join('')+'</section>'
 const wrapping=!$('wrap').hidden
 const onCover=$('wrap').classList.contains('coverSequence')&&wrapping
 const intro=gift?.community?'Use More to invite friends or manage your own wishes. Anyone with the group link can read included wishes once open. The organiser can always review and remove them.':onCover?'Tap the tag or follow each arrow to undo the bow, pull the ribbon right and slide the last band up. Then unfold your phone to open the box. If you unfold early, the wrapping comes off automatically.':preview?'Undo the bow, pull the ribbon and flip the lid. Turn the tree and tap a glowing ornament. Glowing ornaments open shared wishes. Private wishes stay sealed. Go back to pick up where you left off.':$('portal').hidden?'Tap the tag for each step, or undo the bow to the left, pull the ribbon right and flip the lid up. Drag in any direction to look around. Spread two fingers to zoom in, pinch to pull back or tap Reset view. Tap a glowing ornament to open a wish. Snow falls automatically. Spin the tree faster for a bigger flurry. Flick up, shake gently or tap the snowflake. Glowing ornaments have unread notes. Try the cover sequence under Simulate Fold. Remove both ribbons and the bow, then slide to unfold.':'Choose Send a tree, then Someone special or A group. On a personal tree, one recipient unwraps the wishes on 25 December. On a group tree, anyone with the invitation can read included wishes when it opens. Share each link only with its intended readers. Keep organiser and edit links private.'

 const extras=wrapping?'<div class="actions">'+(site&&!preview?'<button class="secondary" id="newGift">Send your own tree</button>':'')+(onCover?'':'<button class="secondary" id="simulate">Simulate Fold</button>')+'</div>':''
modal('help',about+(site?usageControl('usageCounts')+'<div class="wishPrivacy"><strong>Who can read private wishes?</strong><small>On personal trees, you can read your own wish. The sender (tree organiser) can read or remove wishes, even after opening on new trees. The recipient can then read all included wishes.</small><small>Your device encrypts your words. Even the app creator can’t read them from the database alone.</small></div><p><a href="https://friedbeef1.github.io/christmas-globe/" target="_blank" rel="noopener noreferrer">Guide and privacy table</a> · <a href="/#privacy" target="_blank" rel="noopener noreferrer">How we protect your wishes · Privacy policy</a></p><details class="sourceInfo"><summary>Open source on GitHub · MIT</summary>'+sourceLink+'</details>':'')+(gift?.practice?'<div class="actions"><button id="practiceReturn" class="primary">Back to practice</button></div>':'')+extras+(unwrapped?'<small class="signal">'+motionHint()+'</small>':'')+credit+'<p>'+intro+'</p>'+($('portal').hidden?'<div class="actions">'+(unwrapped?'<button id="replay" class="primary">Wrap it again</button>':'')+recoveryControls()+'</div>':'')+'<hr><label><input type="checkbox" id="less">Reduce motion</label>'+
(available()?'<button id="sensors" class="secondary">'+(motionOn?'Turn off tilt and shake':'Enable tilt and shake')+'</button><small id="sensorinfo">Tilt your phone to move the globe or shake it for snow. Dragging works without sensors.</small><label><input id="shake" type="checkbox">Shake to report a problem</label><small>On the open globe, shaking stirs the snow. You can always report a problem here.</small>':'')+
'<div class="actions"><button class="secondary" id="restart">Reset opened notes</button></div><small>Progress stays in this browser when local storage is available.</small>')
if(site)bindUsage('usageCounts')
for(const button of body.querySelectorAll('[data-track]'))button.onclick=()=>{
  if(sound.disabled)return
  dlg.close();play(+button.dataset.track)
 }
 if(wrapping){
  if($('newGift'))$('newGift').onclick=sendOwn
  if($('simulate'))$('simulate').onclick=()=>{dlg.close();$('wrap').onsimulate?.()}
 }
 if($('practiceReturn'))$('practiceReturn').onclick=()=>go('practice')
 if($('replay'))$('replay').onclick=async e=>{
  const button=e.currentTarget
  const first=site?await identify(measure()):null
  if(!dlg.open||!button.isConnected)return
  dlg.close();showGift(undefined,first)
 }
 bindRecovery()
 if(!$('portal').hidden||preview)$('restart').hidden=true
 if(preview){
  $('restart').parentElement.nextElementSibling.hidden=true
 }
 $('less').checked=reduce
$('less').onchange=e=>{reduce=e.target.checked;put('reduced',reduce);main.classList.toggle('static',reduce);if(reduce){render?.calm();tilt=false}
 if(unwrapped)status();restart();dirty=true
 if($('sensors'))$('sensors').disabled=reduce
 if(!reduce&&unwrapped&&motionOn&&!asked)startMotion(true)}
if($('shake')){$('sensors').disabled=reduce;$('shake').checked=shake;$('shake').onchange=e=>{shake=e.target.checked;put('shake',shake);reset=null};$('sensors').onclick=()=>{if(motionOn){
 motionOn=false;tilt=false;asked=true;put('globeMotion',false);restart();status();help()
 }else startMotion(true,true)}}
$('problem').onclick=report
$('restart').onclick=()=>{modal('reset','<h2 id="heading">Start again?</h2><p>All notes will be marked unopened. The messages and your preferences will stay here.</p><div class="actions"><button class="secondary" id="cancel">Cancel</button><button class="primary" id="yes">Reset progress</button></div>');$('cancel').onclick=help;$('yes').onclick=()=>{read.clear();put('read',[]);updateTree(initialSlots());finish=0;to=near(angle,0);status();dlg.close()}}
}
reduce=get('reduced',reduce);if(reduce)document.querySelector('main').classList.add('static')
$('help').onclick=help
function report(){
 if(site)return openReport({modal,help,toast,fromHelp:mode==='help'})
 const fromHelp=mode==='help'
 modal('report','<h2 id="heading">Report a problem</h2><label for="details">What happened?</label><textarea id="details" rows="5" placeholder="Please leave out personal details."></textarea><p>Offline copy. Open Little Lights on the web to send your report.</p><div class="actions"><button id="cancel" class="secondary">Cancel</button><button id="save" class="primary" disabled>Copy text</button></div>')
 $('details').oninput=()=>$('save').disabled=!$('details').value.trim()
 $('cancel').onclick=()=>fromHelp?help():dlg.close()
 $('save').onclick=()=>{$('details').select();if(document.execCommand('copy')){dlg.close();toast('Text copied. Nothing was sent.')}}
}
dlg.addEventListener('close',()=>{cool=performance.now()+2000;reset=null;if(!dlg.open)body.replaceChildren()})

window.addEventListener('hashchange',()=>location.reload())
window.closeGlobePanel=()=>{if(dlg.open){dlg.close();return true}return false}
if(site){
 const brand=document.querySelector('.brand')
 const home=document.createElement('a');home.href='/';home.className='brand';home.setAttribute('aria-label','Little Lights home');home.append(...brand.childNodes);brand.replaceWith(home)
}
// Preview read state is independent of the recipient’s unopened ornaments.
useGiftReveal((info,data,first,load,trigger,list,readMine,actions)=>{
 const portal=$('portal'),writer=$('author'),editing=!!$('withdraw')
 const label=writer?(editing?'Back to my wish':$('text').value.trim()?'Finish my wish':'Write my wish'):
   $('editWish')||editing?'Back to my wish':'Back to tree'
 const state=preview={label,trigger,list,readMine,seen:new Set(),scroll:portal.scrollTop}
 if(actions){
  state.actions=actions
  state.readKey='group-read-'+data.communityId
  state.openKey='group-open-'+data.communityId
  state.opened=get(state.openKey,false)
  state.seen=new Set(get(state.readKey,[]))
  main.classList.add('groupView')
  main.querySelector('footer').append($('toast'))
 }
 const selected=writer&&!editing&&portal.querySelector('input[name=ornament]:checked')?.value
 function designs({ornaments:list,shared,moreShared,myIndex}){
  const extra=list.length?extras(info.lights):[]
  state.extra=info.sealed?[]:extra
  state.hasShared=!!state.list&&(state.extra.length||moreShared||shared?.some(Boolean))
  state.example=!list.length&&!!selected
  return (state.example?[selected]:list).map((ornament,i)=>({ornament,shared:shared?.[i],mine:i===myIndex})).concat(extra.map(n=>({ornament:n.ornament,shared:info.sealed?null:n}))).slice(0,capacity)
 }
 main.classList.add('previewing')
 const back=document.createElement('button')
 back.id='exitPreview';back.textContent=actions?'More':'‹ Back';back.onclick=leavePreview
 main.append(back)
 const refresh=document.createElement('button')
 refresh.id='treeRefresh';refresh.className='circle'
 refresh.setAttribute('aria-label','Refresh tree');refresh.textContent='↻'
 document.querySelector('.tools').prepend(refresh)
 let current=JSON.stringify(data)
 async function update(){
  if(preview!==state||refresh.disabled||document.hidden||drag||opening||dlg.open)return
  refresh.disabled=true
  try{
   const next=await load()
   if(preview!==state||drag||opening||dlg.open)return
   if(actions&&(!!next.sealed!==info.sealed||next.gathering!==data.gathering))return location.reload()
   if(current!==JSON.stringify(next)){
    current=JSON.stringify(next)
    gift.notes=designs(next)
    setOrnaments(gift);status()
   }
  }catch(error){
   if(preview!==state)return
   if(error.status===404){leavePreview();$('issue').textContent='This tree is no longer available.'}
   else toast('Couldn’t refresh the tree. Try again.')
  }finally{refresh.disabled=false}
 }
 refresh.onclick=update
 const timer=setInterval(update,20000)
 document.addEventListener('visibilitychange',update)
 state.stop=()=>{
  clearInterval(timer);document.removeEventListener('visibilitychange',update)
  back.remove();refresh.remove()
 }
 angle=to=0
 try{
  start({...info,notes:designs(data)},first)
  if(actions){
   const control=unwrapped?$('album'):$('unseal')
   control.focus({preventScroll:true})
   return
  }
  $('unseal').focus({preventScroll:true})
  history.pushState({giftPreview:true},'')
 }catch(error){leavePreview();throw error}
})
function leavePreview(){
 if(!preview)return
 const {stop,trigger,scroll,actions}=preview
 if(actions){
  main.classList.remove('groupView')
  $('toast').hidden=true;main.append($('toast'))
  $('sendNext').querySelector('span').textContent='Send your own tree'
  $('sendNext').onclick=sendOwn
 }
 stopPageMusic()
 preview=null
 if(dlg.open)dlg.close()
 stop();disposeWrap?.();disposeWrap=null
 $('wrap').hidden=true;$('wrap').replaceChildren()
 main.classList.remove('previewing','revealing')
 main.classList.add('wrapped')
 $('snow').hidden=zoomButtons.hidden=true
 unwrapped=opening=tilt=false;zoom=0;sel=-1
 restart();centreView(true);stage.inert=true
 render?.dispose();render=null;stage.replaceChildren()
 hits=[];slots=[];items=[];gift=null;read.clear()
 $('portal').hidden=false;$('portal').scrollTop=scroll
 trigger.focus({preventScroll:true})
 if(history.state?.giftPreview)history.back()
}
addEventListener('popstate',()=>{if(preview)leavePreview()})
addEventListener('keydown',e=>{if(e.key==='Escape'&&preview&&!dlg.open)leavePreview()})
async function sharedAlbum(after=0){
 const state=preview
 modal('shared','<h2 id="heading">Shared wishes</h2><p>Opening wishes…</p>')
 const marker=$('heading')
 try{
  const {shared,next}=await state.list(after)
  if(state!==preview||!marker.isConnected||!dlg.open)return
  const entries=shared.filter(Boolean).concat(next?[]:state.extra)
  modal('shared','<h2 id="heading">Shared wishes</h2>'+
   (entries.length?entries.map((n,i)=>'<button class="row" id="shared'+i+'">'+bauble(n.ornament,true)+esc(n.from)+(n.editorial?' · Little Lights':'')+'</button>').join(''):'<p>No shared wishes here yet.</p>')+
   (next?'<button id="moreShared" class="secondary">More wishes</button>':'')+
   '<button id="stayTree" class="primary">Back to the tree</button>')
  unreadAction($('shared0')||$('moreShared')||$('stayTree'))
  entries.forEach((n,i)=>$('shared'+i).onclick=()=>sharedWish(n,after))
  if(next)$('moreShared').onclick=()=>sharedAlbum(next)
  $('stayTree').onclick=()=>dlg.close()
 }catch{if(state===preview&&marker.isConnected&&dlg.open)modal('shared','<p>Couldn’t load shared wishes. Close this window and try again.</p>')}
}
function sharedWish(note,after){
 preview.seen.add(note.ref);saveOpened()
 modal('shared','<div class="eyebrow">'+(note.editorial?'Little Lights':'Shared wish for '+esc(gift.name))+'</div>'+
  '<h2 id="heading">'+(note.editorial?'':'From ')+esc(note.from)+'</h2>'+bauble(note.ornament)+
  '<p class="letter reviewText" dir="auto">'+esc(note.text)+'</p>'+
  '<div class="actions"><button class="primary" id="stayTree">Back to the tree</button>'+
  (after===undefined?'':'<button class="secondary" id="backShared">All shared wishes</button>')+'</div>')
 $('stayTree').onclick=()=>dlg.close()
 unreadAction($('stayTree').parentElement,note.ref)
 if($('backShared'))$('backShared').onclick=()=>sharedAlbum(after)
}
function sealedWish(id){
 if(preview.actions&&!gift.notes[id]?.shared){
  if(!gift.sealed)return
  modal('shared','<h2 id="heading">A Christmas surprise</h2><p>Open this link again on 25 December at midnight in '+esc(gift.zone.split('/').at(-1).replaceAll('_',' '))+'.'+'</p><button id="stayTree" class="primary">Back to the tree</button>')
  $('stayTree').onclick=()=>dlg.close()
  return
 }
 if(gift.notes[id]?.mine&&!gift.notes[id].shared&&preview.readMine){
  const current=preview
  modal('mine','<h2 id="heading">Opening your wish…</h2>')
  const marker=$('heading')
  current.readMine().then(({note})=>{
   if(current!==preview||!marker.isConnected||!dlg.open)return
   current.mineRead=true
   modal('mine','<div class="eyebrow">Your private wish</div><h2 id="heading">From '+esc(note.from)+'</h2>'+bauble(note.ornament)+
    '<p class="letter reviewText" dir="auto">'+esc(note.text)+'</p><div class="actions"><button class="primary" id="stayTree">Back to the tree</button><button class="secondary" id="returnWish">Back to my wish</button></div>')
   $('stayTree').onclick=()=>dlg.close()
   $('returnWish').onclick=leavePreview
  }).catch(()=>{if(current===preview&&marker.isConnected&&dlg.open)modal('mine','<p>Couldn’t open your wish. Close this window and refresh the tree.</p>')})
  return
 }
 const shared=gift.notes[id]?.shared
 if(shared)return sharedWish(shared)
 const name=esc(gift.name)
 const example=!items.length||preview.example
 const message=preview.example?'The first wish could be yours. Imagine '+name+(gift.immediate?' opening your wish.':' opening it on Christmas morning.'):
  !items.length?'There are no wishes on this tree yet.':
  'This wish is private. '+name+' can open it after claiming the tree'+(gift.immediate?'.':' on Christmas Day.')
 modal('sealed','<div class="eyebrow">For '+name+'</div>'+
  (bauble(items[id]?.mark)||'<div class="sealedStar">✦</div>')+
  '<h2 id="heading">'+(example?'A place for your wish':'A private wish for '+name)+'</h2><p>'+message+'</p>'+
  '<div class="actions"><button class="primary" id="returnWish">'+preview.label+'</button><button class="secondary" id="stayTree">Back to the tree</button></div>')
 $('returnWish').onclick=leavePreview
 $('stayTree').onclick=()=>dlg.close()
}
function stopPageMusic(){
 resumeOnReturn=false
 cancelMusicRetry()
 if(audio){audio.close().catch(()=>{});audio=source=volume=null;playing(false)}
}
// Arm the first gesture before setup or link data finishes loading.
if(site&&location.hash!=='#privacy')startMusic()
route(start).then(()=>{
 const page=$('portal')
 if(page.matches('.sealed:not([hidden])')||page.querySelector('#claimGift,#greeting,#simulate'))startMusic()
})
