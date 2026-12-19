const fs=require('fs'),esbuild=require(process.argv[2]==='--verify'?'esbuild-audit':'esbuild')
const audit=process.argv[2]==='--verify'
const hash=value=>require('node:crypto').createHash('sha256').update(value).digest('hex')
const expected='99cd3ae06701163943da4c89786dd192738838efb401f17f8aa38169ca2474a8'
function soundtrack(){
 if(!audit)return require('./music.cjs')().toString('base64')
 const page=fs.readFileSync(process.argv[3])
 if(hash(page)!==expected)throw Error('The complete response differs from Web 191226 v27')
 // Reuse only the pinned non-code audio bytes, without redistributing them.
 const score=page.toString().split('<template id="score">')[1].split('</template>')[0]
 if(!/^[A-Za-z0-9+/]+=*$/.test(score))throw Error('Unexpected audio')
 return score
}
const data=(name,type)=>'data:'+type+';base64,'+fs.readFileSync(name).toString('base64')
const modules='node_modules/'
fs.mkdirSync('public',{recursive:true})
const previews=Object.fromEntries(['globe','invite','open'].map(id=>[id,fs.readFileSync('assets/design/share-'+id+'.jpg','base64')]))
fs.writeFileSync('public/previews.mjs','export default '+JSON.stringify(previews)+'\n')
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
 .replace('<!--preview-->',require('./previews.cjs').meta('globe'))
 .replace('FAVICON_URL',data('assets/design/favicon.svg','image/svg+xml'))
 .replace('<!--cardStars-->',stars)
 .replace('/*giftcss*/',fs.readFileSync('web/gift.css','utf8')+'\n'+cards)
const lock=fs.readFileSync('web/wish-lock.js','utf8')
if(/<\/script/i.test(lock))throw Error('Unsafe script')
index=index.replace('<script>/*script*/',()=>'<script id="wish-lock">'+lock+'</script>\n<script>/*script*/')
index=index.replace('/*playlist*/',soundtrack())
let fonts=['@fontsource/cormorant-garamond/files/cormorant-garamond-latin-500-normal','@fontsource/great-vibes/files/great-vibes-latin-400-normal','@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal']
index=index.replace('/*fonts*/',fonts.map((f,i)=>'@font-face{font-family:'+['Fir','Script','Sans'][i]+';src:url('+data(modules+f+'.woff2','font/woff2')+');font-weight:100 900;font-display:swap}').join(''))
index=index.replace('</style>',"@font-face{font-family:Display;src:url("+data(modules+'@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-normal.woff2','font/woff2')+");font-weight:600}</style>")
// Static face from @fontsource/dm-sans 5.3.1. Same OFL as the variable font below.
index=index.replace('</style>',"@font-face{font-family:TagInk;src:url("+data(modules+'@fontsource/dm-sans/files/dm-sans-latin-700-normal.woff2','font/woff2')+");font-weight:700;font-display:swap}</style>")
let script=esbuild.buildSync({entryPoints:['web/globe.js'],bundle:true,write:false,charset:audit?'ascii':'utf8',minify:true,target:'es2020',define:{ILLUSTRATIONS:JSON.stringify(illustrations)}}).outputFiles[0].text
if(!audit)script=script
 .replaceAll('191226 v27','Source · 191226 v2').replaceAll('2026121927','2026121902')
 .replaceAll('https://christmas.anyinkling.com','https://counts.example')
 .replaceAll('James’s private','the site operator’s private').replaceAll('to James.','to the site operator.').replaceAll('reached James.','reached the site operator.')
 .replaceAll('Verify this website','Verify the original website')
const licenses=fs.readFileSync('LICENSE','utf8')+'\n'+['three/LICENSE','@fontsource/cormorant-garamond/LICENSE','@fontsource/great-vibes/LICENSE','@fontsource-variable/dm-sans/LICENSE'].map(f=>fs.readFileSync(modules+f,'utf8')).join('\n')
fs.mkdirSync('public',{recursive:true})
const result=index.replace('/*script*/',()=>script.replace(/<\/script/gi,'<\\/script'))+'\n<!--\n'+licenses.replaceAll('--','–')+'\n-->'
if(audit){
 if(hash(result)!==expected)throw Error('Rebuilt page mismatch '+hash(result))
 console.log('Matched complete Web 191226 v27 page from source',expected)
}else fs.writeFileSync('public/index.html',result)
