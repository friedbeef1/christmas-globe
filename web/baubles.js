import {design as regularDesign} from './ornaments.mjs'

// Only for the sample. Real wishes retain the twelve supported designs.
const sampleDesigns=[
 {id:'skateboard',name:'Skateboard',color:'#157965'},
 {id:'saxophone',name:'Saxophone',color:'#824288'},
 {id:'pacifier',name:'Pacifier',color:'#e44c87'},
 {id:'rocker',name:'Rocking chair',color:'#3468b1'}
]
export const design=id=>regularDesign(id)||sampleDesigns.find(d=>d.id===id)

// Each little engraving is drawn once, in a 100 unit square. The same curves
// become the gold leaf in the WebGL texture and the illustration on the card.
const shapes={
 skateboard:'M3 46Q7 41 12 46L20 53H80L88 46Q93 41 97 46Q95 57 80 64H20Q5 57 3 46ZM20 76A9 9 0 1 0 38 76A9 9 0 1 0 20 76ZM62 76A9 9 0 1 0 80 76A9 9 0 1 0 62 76Z',
 saxophone:'M27 13L48 6Q63 2 68 17L82 63C93 98 35 107 27 76L22 60L9 53L46 41L40 55L46 70Q51 80 60 72Q63 68 60 60L51 21Q50 14 43 16L29 22ZM62 27a3 3 0 1 0 .01 0ZM66 40a3 3 0 1 0 .01 0ZM70 53a3 3 0 1 0 .01 0Z',
 pacifier:'M39 32C39 27 34 24 34 19A16 16 0 0 1 66 19C66 24 61 27 61 32ZM10 37H90Q90 60 50 60Q10 60 10 37ZM25 47a4 4 0 1 0 .01 0ZM67 47a4 4 0 1 0 .01 0ZM25 58L36 62A16 16 0 1 0 64 62L75 58A27 27 0 1 1 25 58Z',
 rocker:'M11 13L20 9L33 43H73V52H67V59H78V67H69L76 81L68 83L60 67H40L34 83L26 81L32 66ZM36 52L39 59H59V52ZM22 11L29 8L41 39H34ZM8 77Q48 96 92 77L95 85Q51 107 5 85Z',
 cocoa:'M14 36H72V40H79C105 40 97 76 68 73Q62 87 48 87H37Q14 87 14 58ZM72 48V65C88 64 91 48 78 48ZM42 56C32 43 18 58 42 73C66 58 52 43 42 56ZM27 29C39 20 18 14 33 4C30 16 49 21 27 29ZM49 29C61 21 40 15 56 4C52 17 71 20 49 29Z',
 tree:'M50 3L74 34H63L84 58H70L92 81H56V94H44V81H8L30 58H16L37 34H26ZM40 48A4 4 0 1 0 48 48A4 4 0 1 0 40 48ZM57 67A4 4 0 1 0 65 67A4 4 0 1 0 57 67Z',
 star:'M50 2L63 34L98 37L71 60L79 94L50 75L21 94L29 60L2 37L37 34ZM50 30L53 47L66 51L53 54L50 66L47 54L34 51L47 47Z',
 cabin:'M4 47L50 7L70 24V13H81V34L96 47L90 54L50 20L10 54ZM17 54L50 27L83 54V88H17ZM30 57V72H44V57ZM55 54V84H70V54Z',
 mitten:'M28 72L13 50C4 33 18 28 28 42L31 45V28C31 1 79 0 79 29V49Q79 62 72 72ZM54 27L57 38L68 42L57 45L54 56L51 45L40 42L51 38ZM25 77H76V92H25Z',
 snow:Array.from({length:6},(_,i)=>[[46,50],[46,31],[31,18],[36,12],[46,20],[46,3],[54,3],[54,20],[64,12],[69,18],[54,31],[54,50]].map(([x,y],j)=>{
  const a=i*Math.PI/3
  return (j?'L':'M')+Math.round(50+(x-50)*Math.cos(a)-(y-50)*Math.sin(a))+' '+Math.round(50+(y-50)*Math.cos(a)+(x-50)*Math.sin(a))
 }).join('')+'Z').join(''),
 bell:'M44 16A6 6 0 1 1 56 16C87 22 69 55 89 70V77H11V70C31 55 13 22 44 16ZM39 82H61C60 97 40 97 39 82ZM31 48H38Q38 35 46 28Q31 30 31 48Z',
 parcel:'M8 32H44C5 24 33 -12 50 22C67 -12 95 24 56 32H92V49H55V32H45V49H8ZM45 26Q32 5 30 18Q31 24 45 26ZM55 26Q68 5 70 18Q69 24 55 26ZM14 54H45V90H14ZM55 54H86V90H55Z',
 moon:'M56 7C30 41 58 72 91 61C74 105 9 97 9 49C9 26 31 6 56 7ZM75 10L79 25L93 29L79 33L75 47L71 33L57 29L71 25Z',
 cookie:'M30 25A20 20 0 1 1 70 25L66 35L84 31C99 31 99 49 86 53L71 57L82 77C88 92 71 98 62 86L50 70L38 86C29 98 12 92 18 77L29 57L14 53C1 49 1 31 16 31L34 35ZM39 21a3 3 0 1 0 6 0a3 3 0 1 0-6 0ZM55 21a3 3 0 1 0 6 0a3 3 0 1 0-6 0ZM40 29Q50 44 60 29Q50 34 40 29ZM46 47a4 4 0 1 0 8 0a4 4 0 1 0-8 0ZM46 59a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z',
 candle:'M51 1C54 16 70 22 59 33C44 46 28 29 41 17ZM31 43H69V82H31ZM45 53H51V71H45ZM16 86H84V93H16ZM20 11L23 22L33 25L23 28L20 39L17 28L7 25L17 22ZM82 28L85 38L94 41L85 44L82 54L79 44L70 41L79 38Z',
 heart:'M50 89C43 82 5 58 5 32C5 6 36 2 50 24C64 2 95 6 95 32C95 58 57 82 50 89Z'
}
export function engrave(c,id){
 c.save()
 c.translate(38,38);c.scale(1.8,1.8)
 c.fillStyle='#fff'
 c.fill(new Path2D(shapes[id]),id==='snow'?'nonzero':'evenodd')
 c.restore()
}
const images=new Map()
export function bauble(id,decorative=false){
 const d=design(id)
 if(!d)return ''
 if(!images.has(id)){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 136">
   <defs>
    <radialGradient id="glass" cx=".36" cy=".28" r=".75"><stop stop-color="#fff" stop-opacity=".32"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset=".83" stop-color="#17071b" stop-opacity=".36"/><stop offset=".95" stop-color="#fdc574" stop-opacity=".4"/><stop offset="1" stop-color="#42171a" stop-opacity=".6"/></radialGradient>
    <linearGradient id="gold"><stop stop-color="#9a5811"/><stop offset=".32" stop-color="#fff4bd"/><stop offset=".7" stop-color="#d18c2b"/><stop offset="1" stop-color="#74411e"/></linearGradient>
   </defs>
   <circle cx="60" cy="10" r="7" fill="none" stroke="#bd802b" stroke-width="3"/>
   <rect x="47" y="14" width="26" height="14" rx="4" fill="url(#gold)"/>
   <circle cx="60" cy="76" r="54" fill="${d.color}"/><circle cx="60" cy="76" r="54" fill="url(#glass)" stroke="url(#gold)" stroke-width="2"/>
   <circle cx="60" cy="76" r="44" fill="none" stroke="#ffe4a2" stroke-width="2.7" stroke-linecap="round" stroke-dasharray=".2 11.32"/>
   <path d="${shapes[id]}" transform="translate(25 41) scale(.70)" fill="#ffedb3" fill-rule="${id==='snow'?'nonzero':'evenodd'}"/>
   <path d="M23 57Q29 43 46 37" stroke="white" stroke-opacity=".55" stroke-width="6" stroke-linecap="round" fill="none"/>
  </svg>`
  images.set(id,'data:image/svg+xml,'+encodeURIComponent(svg))
 }
 return `<img class="bauble" data-design="${id}" alt="${decorative?'':d.name+' ornament'}" src="${images.get(id)}">`
}
