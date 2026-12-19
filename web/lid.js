// One face fills the viewport. The cord connects the knot to the tag's eyelet.
const $=id=>document.getElementById(id)
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
function textile(){
 const star='<path id="spark" d="M0-13Q1-1 8 0Q1 1 0 13Q-1 1-8 0Q-1-1 0-13"/>'
 const flake='<g id="lace" fill="none" stroke="currentColor" stroke-width="1.2">'+repeat(6,i=>'<path transform="rotate('+60*i+')" d="M0 0V-24M-4-21L0-17L4-21M-6-16L0-11L6-16M-4-8L0-5L4-8M0-22L-2-25L0-28L2-25Z"/>')+'</g>'
 const leaf='<g id="pine" stroke="currentColor" fill="none" stroke-width="1.3"><path d="M0 24Q1 1 0-25"/>'+repeat(8,i=>'<path transform="translate(0 '+(14-i*4)+') scale('+(1.1-i*.087)+')" d="M0 1Q-8-2-12-12M0-1Q9-7 11-14"/>')+'</g>'
 return `<svg class="foil" aria-hidden="true"><defs>${star}${flake}${leaf}
 <pattern id="winter" width="228" height="228" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
 <g color="#ffcb77" fill="#ffda88">
 <use href="#lace" transform="translate(55 51) scale(.94)"/><use href="#lace" transform="translate(172 166) rotate(18) scale(.73)"/>
 <use href="#pine" transform="translate(52 163) rotate(-26) scale(.94)"/><use href="#pine" transform="translate(171 50) rotate(36) scale(.9)"/>
 <use href="#spark" transform="translate(110 105)"/><use href="#spark" transform="translate(18 210) scale(.6)"/>
 <use href="#spark" transform="translate(207 92) scale(.73)"/><use href="#spark" transform="translate(112 15) scale(.68)"/>
 <path d="M6 35l2 5 5 2-5 1-2 5-1-5-5-1 5-2zM115 171l2 8 6 1-6 2-2 7-2-7-6-2 6-1z"/>
 ${[[40,104],[100,48],[186,121],[82,138],[207,194],[71,217],[140,78],[22,154],[189,10],[93,201],[18,82],[158,210],[128,139],[209,65],[75,81]].map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i%3*.48+.81)+'"/>').join('')}</g></pattern></defs>
 <rect width="100%" height="100%" fill="url(#winter)"/></svg>`
}
function satin(){
 const grad=(id,angle,list)=>'<linearGradient id="'+id+'" x2="0" y2="1" gradientTransform="rotate('+angle+' .5 .5)">'+list.split(' ').map((s,i,a)=>'<stop offset="'+(i/(a.length-1))+'" stop-color="#'+s+'"/>').join('')+'</linearGradient>'
 return `<svg class="bowArt" viewBox="-250 -170 500 380" aria-hidden="true"><defs>
 ${grad('silken',-12,'a96025 fde098 fff6cd f7c664 d28632 9e5116 c57824 ffd979')}
 ${grad('lining',18,'4b170b 753009 ad5e20 e39b39 ffd77e')}
 ${grad('tuck',-38,'ffea9a af5d12 773305 b66b1e ffc964 fff1bf e6a642')}
 ${grad('tail',31,'73320e f2ae43 fff0a9 e69f37 ba6118 eeb357 ffe595 b9691f')}
 ${grad('clasp',82,'7b300a d47e20 ffcb5b fff3b9 ffe193 d78625 90400e f3b854')}
 <g id="streamer">
 <path d="M-6-11C-128 0-90 96-197 130L-129 142L-124 198C-52 151-78 52 7 20Z" fill="url(#tail)" stroke="#ffe6a6" stroke-width="1.6"/>
 <path d="M-185 129C-97 102-119 6-9-6M-120 190C-57 141-83 52 1 18" fill="none" stroke="#fff3b1" stroke-width="2"/>
 <path d="M-136 145C-88 124-101 48-31 28Q-100 70-103 115Z" fill="#fff7c9" opacity=".23"/></g>
 <g id="loopBow">
 <path d="M-8-9Q-185-199-220-93C-254 4-180 57-8 17Z" fill="url(#tuck)" stroke="#ffe194" stroke-width="2"/>
 <path d="M-10 9C-102-61-215-82-217-34C-219 9-145 52-10 9" fill="url(#lining)" stroke="#ffcc6b" stroke-width="2"/>
 <path d="M-12 6C-141 27-174-14-205-46Q-142-24-12 6" fill="#4e1609" opacity=".49"/>
 <path d="M-9-26C-86-75-147-167-204-119Q-228-98-223-38C-176-90-101 16-12 11Z" fill="url(#silken)" stroke="#fff0af" stroke-width="1.8"/>
 <path d="M-220-51C-166-94-86 7-17 5M-218-85C-190-192-78-65-15-23" fill="none" stroke="#fff0ad" stroke-width="2"/>
 <path d="M-14-12Q-89-65-139-71Q-62-42-14-4" fill="#8f3a0b" opacity=".47"/>
 <path d="M-16 1Q-105-37-128-38Q-70-14-16 7" fill="#fff8d4" opacity=".52"/>
 <path d="M-20 18Q-164 63-209-11" fill="none" stroke="#ffe5a5" stroke-width="3"/></g>
 </defs>
 <use href="#streamer" transform="rotate(5)"/><use href="#streamer" transform="scale(-1 .89) rotate(-7)"/>
 <g class="bowLoops"><use href="#loopBow" transform="rotate(-5)"/><use href="#loopBow" transform="scale(-1 1) rotate(4)"/></g>
 <g transform="rotate(-7)"><path d="M-38-33Q0-47 36-31Q45 1 33 39Q-4 31-35 37Q-48-6-38-33Z" fill="url(#clasp)" stroke="#ffdf89" stroke-width="2"/>
 <path d="M-32-30Q-39-8-30 33M31-27Q36-7 29 33" fill="none" stroke="#fff3ae" stroke-width="2"/>
 <path d="M-25-31Q-5-25 28-27Q-4-38-25-31" fill="#fff6c3"/></g></svg>`
}
export const unwrapHints=['← Undo the bow','Pull the ribbon →','Flip the lid ↑']
export function mountLid(host,name,locked='',group=''){
 const landing=host.classList.contains('landing')
 const claiming=host.classList.contains('claimTag')
 const tools=document.querySelector('.tools'),header=document.querySelector('header')
 const main=document.querySelector('main')
 main.classList.add('parcel')
 host.innerHTML=`<div id="present"><div class="lidFace">
 ${landing?'<img class="landingArt" alt="" src="'+ILLUSTRATIONS.foil+'">':textile()}<div class="ribbon length"></div><div class="ribbon across"></div>
 <svg class="thread" width="100%" height="100%" aria-hidden="true"><path/><path/><path/></svg>
 ${landing?'<img class="knot" alt="" src="'+ILLUSTRATIONS.bow+'">':'<div class="knot">'+satin()+'</div>'}
 <div class="labelShadow"><div class="paperShade" aria-hidden="true"></div><div class="labelPaper">
 <div class="eyelet"></div><div class="dedication">For</div>
 <div class="ink"><h1 id="who" dir="auto"></h1></div>
 <div class="flourish" aria-hidden="true">✦</div>
 ${locked||'<button id="unseal" aria-live="polite" aria-atomic="true" aria-description="Drag as shown or tap for the next step">'+unwrapHints[0]+'</button>'}
 </div></div></div></div>`
 $('who').textContent=name
 if(group){
  const mark=host.querySelector('.flourish')
  mark.className='groupName'
  mark.removeAttribute('aria-hidden')
  mark.dir='auto'
  mark.textContent=group
 }
 const tag=host.querySelector('.labelPaper'),knot=host.querySelector('.knot'),ink=host.querySelector('.ink')
 tag.append(tools)
 const layout=()=>{
  if(!tag.isConnected||host.hidden)return
  const w=host.clientWidth,h=host.clientHeight
  const short=h<=490||w/h>=1.28
  const size=Math.min(short?w*.46:w*.64,h*(short?.61:.366),350)
  const tagWidth=Math.max(Math.min(w*.78,188),size)
  const tw=claiming?Math.min(w*.78,285):landing?Math.min(short?w*.44:w*.79,290):tagWidth
  const th=claiming?Math.min(h*.84,365):landing?Math.min(short?h*.84:h*.67,365):Math.min(short?h*.77:h*.5,tw*1.42,420)
  const x=w*(short?(w/h<1.28?.26:.32):.465),y=h*(short?.44:.355)
  const left=claiming?w*.50:landing?(short?w*.703:w*.47):Math.min(w-tw*.545-th*(short?.13:.175),w*(short?.702:.566))
  const top=claiming?(h-th)*(short?.48:.69)+18:Math.min(h-th-(landing?tw*.046+35:tw*.12+Math.max(10,h*.038)),h*(short?.22:.55))
  const ang=claiming?-3:landing?-5:short?-7:-10
  const tx=left,ty=top+18
  const styles={'--kx':x,'--ky':y,'--tx':tx,'--ty':ty,'--tw':tw,'--th':th,'--bow':Math.min(w*(short?.51:.93),h*(short?.99:.80),740),'--band':Math.min(w*(short?.115:.183),h*.157,145)}
  for(let [k,v] of Object.entries(styles))host.style.setProperty(k,v+'px')
  host.style.setProperty('--slant',ang+'deg')
  const path='M'+x+' '+y+' Q'+(x+tw*.20)+' '+(y+th*.27)+' '+(tx-6)+' '+(ty-18)
  host.querySelectorAll('.thread path').forEach(el=>el.setAttribute('d',path))
  const who=$('who')
  who.classList.toggle('lengthy',name.length>16)
  let n=landing?Math.min(49,tw*.18):Math.min(tw*.297,th*.272)
  who.style.fontSize=n+'px'
  while(n>12&&(who.scrollWidth>ink.clientWidth+1||who.scrollHeight>ink.clientHeight+1)){
   n-=2;who.style.fontSize=n+'px'
  }
 }
 layout();document.fonts.ready.then(layout)
 const observer=new ResizeObserver(layout);observer.observe(host)
 return ()=>{observer.disconnect();header.append(tools);main.classList.remove('parcel')}
}
