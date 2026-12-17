export function art(){
 const gradient=(id,colors,dir='x')=>'<linearGradient id="'+id+'" x2="'+(dir==='x'?1:0)+'" y2="'+(dir==='x'?0:1)+'">'+colors.split(' ').map((x,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+x+'"/>').join('')+'</linearGradient>'
 const glints=[[79,173],[391,70],[486,259],[432,440],[55,385],[183,63],[343,127],[59,265],[436,202],[367,495],[21,319],[126,463]].map(([x,y],i)=>'<g transform="translate('+x+' '+y+') scale('+(i%3===1?.58:1)+')"><path class="glint" style="animation-delay:-'+i*.47+'s" fill="#ffe6a6" d="M0-14Q1-1 9 0Q1 1 0 14Q-1 1-9 0Q-1-1 0-14"/></g>').join('')
 return `<svg viewBox="0 0 520 520" aria-hidden="true"><defs>
 ${gradient('red','57091e a91b32 ca2b3a a7192e 790d24 53071b')}
 ${gradient('lid','690c1f c32a39 e44245 b91d2a 820c1d')}
 ${gradient('wine','410e1a 871b25 a12631','y')}
 ${gradient('gold','87461a efad53 ffe8a7 e6a642 fff0a2 b86723')}
 ${gradient('satin','fff4b8 d88f2c 84401a e79c40 ffe29a ffb943','y')}
 ${gradient('silk','aa541e f9b848 ffeeaa dc8d2b a75520 ffc85b','y')}
 ${gradient('inner','ffce78 c07928 652213 371223','y')}
 ${gradient('cedar','0e2e30 14544b 0a3435 082928')}
 <filter id="shadow" x="-45%" width="190%" y="-60%" height="230%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#1b0306" flood-opacity=".56"/></filter>
 <radialGradient id="shine"><stop stop-color="#fffdeb"/><stop offset=".38" stop-color="#ffdb7c" stop-opacity=".85"/><stop offset="1" stop-color="#ffad31" stop-opacity="0"/></radialGradient>
 <g id="ice" stroke="#ffdc8e" stroke-width="1.15">${[0,60,120,180,240,300].map(d=>'<path transform="rotate('+d+')" d="M0 0V-14M-4-10L0-6 4-10M-2-5 0-3 2-5"/>').join('')}</g>
 <pattern id="print" width="82" height="76" patternUnits="userSpaceOnUse" opacity=".73">
 <use href="#ice" x="22" y="20"/><use href="#ice" transform="translate(64 57) scale(.55)"/>
 <path fill="#fff0ab" d="M63 13q0 7 6 7-6 0-6 7 0-7-6-7 6 0 6-7M20 50l2 4-2 4-2-4z"/>
 <circle cx="42" cy="37" r="1.6" fill="#ffd379"/><circle cx="4" cy="71" r="1.3" fill="#ffefa4"/></pattern>
 <g id="bow"><path fill="url(#silk)" stroke="#f8c16d" d="M258 149C222 78 144 24 112 93Q85 168 255 158Z"/>
 <path fill="url(#inner)" d="M248 151Q135 81 117 113C106 144 186 158 248 151"/>
 <path fill="none" stroke="#ffde7e" stroke-width="2" d="M251 148Q158 36 118 87M246 148Q142 174 114 127"/>
 <path fill="url(#gold)" d="M259 152C229 162 180 149 140 219L161 213 170 237Q191 179 259 159Z"/>
 <path fill="none" stroke="#ffdf86" stroke-width="2" d="M164 214Q186 163 251 157"/></g>
 </defs>
 <ellipse cx="260" cy="468" rx="202" ry="28" fill="#020913" opacity=".48"/>
 <g class="pack">
 <rect x="87" y="193" width="346" height="262" rx="9" fill="url(#cedar)" stroke="#daa756" stroke-width="3"/>
 <rect x="96" y="219" width="328" height="226" rx="5" stroke="#dab05c" stroke-width="1.5"/>
 <use href="#ice" transform="translate(260 334) scale(3.6)"/>
 <g class="left"><path fill="url(#red)" d="M84 205H261V456H93Q84 456 84 445Z"/><path fill="url(#print)" opacity=".65" d="M84 205H261V456H84Z"/></g>
 <g class="right"><path fill="url(#red)" transform="translate(520) scale(-1 1)" d="M84 205H261V456H93Q84 456 84 445Z"/><path fill="url(#print)" opacity=".65" d="M260 205H436V456H260Z"/></g>
 <path d="M86 445H434M86 450H434" stroke="#ffe3a1" opacity=".6"/>
 <g class="gleam"><ellipse cx="260" cy="201" rx="174" ry="28" fill="url(#satin)"/><ellipse cx="260" cy="171" rx="237" ry="211" fill="url(#shine)"/></g>
 <g class="top" filter="url(#shadow)">
 <path d="M68 174L110 135Q114 131 122 131H398Q405 131 412 137L452 174Z" fill="#e24a45"/>
 <path d="M68 174L110 135Q114 131 122 131H398Q405 131 412 137L452 174Z" fill="url(#print)" opacity=".65"/>
 <rect x="66" y="172" width="388" height="78" rx="7" fill="url(#lid)" stroke="#ff8781" stroke-width="1.2"/>
 <rect x="69" y="176" width="382" height="70" rx="4" fill="url(#print)" opacity=".52"/>
 <path d="M68 181H452M68 241H452" stroke="#ffda76" stroke-width="1.6"/>
 </g>
 <g class="band"><path fill="url(#gold)" d="M231 132H289L297 173V250H293V457H227V250H223V173Z"/>
 <path d="M231 175V247L235 250V453M289 175V247L285 250V453" stroke="#fff4bf" stroke-width="1.5" opacity=".88"/></g>
 <g class="tie" filter="url(#shadow)">
 <use href="#bow"/><use href="#bow" transform="translate(520) scale(-1 1)"/>
 <rect x="237" y="129" width="46" height="51" rx="14" fill="url(#gold)" stroke="#ffe3a2"/>
 <path stroke="#eed591" stroke-width="3" d="M267 165Q330 201 326 258"/>
 <g transform="translate(326 256) rotate(-25)"><path d="M0-14L49 12V117Q49 125 41 125H-41Q-49 125-49 117V12Z" fill="#fff2d4" stroke="#debd78" stroke-width="2"/>
 <circle r="6" fill="#7a3320" stroke="#c69548" stroke-width="3"/>
 <path d="M-36 25H36M-36 111H36" stroke="#d6ad69"/>
 <g stroke="#92263a" stroke-width="3" stroke-linecap="round" fill="none" transform="translate(0 65)">
 <path d="M0-29L-13-9H-7L-19 6H-11L-24 22H24L11 6H19L7-9H13ZM0 22V31"/></g></g></g></g>${glints}</svg>`
}
