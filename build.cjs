const fs=require('fs'),esbuild=require('esbuild')
const data=(name,type)=>'data:'+type+';base64,'+fs.readFileSync(name).toString('base64')
const modules='node_modules/'
const illustrations=Object.fromEntries(['key','tree','filled','letter','parcel','bow','foil'].map(id=>[id,data('assets/design/'+id+'.svg','image/svg+xml')]))
// Keep the illustrated forest still. Group the original stars into four
// transparent layers so the browser can drift them without a JS render loop.
const sky=fs.readFileSync('assets/design/sky.svg','utf8')
const layers=['','','','']
let count=0
const forest=sky.replace(/<circle\b[^>]*\/>/g,circle=>{
 layers[count++%layers.length]+=circle
 return ''
})
if(!layers.every(Boolean))throw Error('Missing stars in the stationery artwork')
const svgURL=svg=>'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
const stars=layers.map(dots=>{
 const svg=sky.slice(0,sky.indexOf('>')+1)+dots+'</svg>'
 return '<img alt="" src="'+svgURL(svg)+'">'
}).join('')
const cards=fs.readFileSync('web/cards.css','utf8').replace('SKY_URL',svgURL(forest))
let index=fs.readFileSync('web/index.html','utf8')
 .replace('<!--cardStars-->',stars)
 .replace('/*giftcss*/',fs.readFileSync('web/gift.css','utf8')+'\n'+cards)
const lock=fs.readFileSync('web/wish-lock.js','utf8')
if(/<\/script/i.test(lock))throw Error('Unsafe script')
index=index.replace('<script>/*script*/',()=>'<script id="wish-lock">'+lock+'</script>\n<script>/*script*/')
index=index.replace('/*playlist*/',require('./music.cjs')().toString('base64'))
let fonts=['@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal','@fontsource/great-vibes/files/great-vibes-latin-400-normal','@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal']
index=index.replace('/*fonts*/',fonts.map((f,i)=>'@font-face{font-family:'+['Fir','Script','Sans'][i]+';src:url('+data(modules+f+'.woff2','font/woff2')+');font-weight:100 900;font-display:swap}').join(''))
index=index.replace('</style>',"@font-face{font-family:Display;src:url("+data(modules+'@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2','font/woff2')+");font-weight:600}</style>")
// Static face from @fontsource/dm-sans 5.3.1. Same OFL as the variable font below.
index=index.replace('</style>',"@font-face{font-family:TagInk;src:url("+data(modules+'@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2','font/woff2')+");font-weight:700;font-display:swap}</style>")
const script=esbuild.buildSync({entryPoints:['web/globe.js'],bundle:true,write:false,minify:true,target:'es2020',define:{ILLUSTRATIONS:JSON.stringify(illustrations)}}).outputFiles[0].text
const licenses=fs.readFileSync('LICENSE','utf8')+'\n'+['three/LICENSE','@fontsource/cormorant-garamond/LICENSE','@fontsource/great-vibes/LICENSE','@fontsource-variable/dm-sans/LICENSE'].map(f=>fs.readFileSync(modules+f,'utf8')).join('\n')
fs.mkdirSync('public',{recursive:true})
fs.writeFileSync('public/index.html',index.replace('/*script*/',()=>script.replace(/<\/script/gi,'<\\/script'))+'\n<!--\n'+licenses.replaceAll('--','–')+'\n-->')
