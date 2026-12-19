// Only fixed public artwork. A preview never resolves a tree or reads a link fragment.
const cards={
 globe:['A tree full of little thank-yous','Create a Christmas tree for someone special or your whole group.','A snow globe filled with glowing ornaments.'],
 invite:['Add a wish to the tree','Pick an ornament and leave a little thank-you.','A Christmas tree waiting for your ornament.'],
 open:['A Christmas surprise for you','Someone has tucked Christmas wishes inside.','Red wrapping paper tied with a gold bow.']
}
function meta(kind){
 const [title,description,alt]=cards[kind]
 const image='https://christmas.anyinkling.com/share/'+kind+'-2.jpg'
 return Object.entries({
  'og:type':'website','og:site_name':'Little Lights','og:title':title,'og:description':description,
  'og:image':image,'og:image:type':'image/jpeg','og:image:width':'1200','og:image:height':'630','og:image:alt':alt,
  'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':description,'twitter:image':image
 }).map(([tag,value])=>'<meta '+(tag.startsWith('og:')?'property':'name')+'="'+tag+'" content="'+value+'">').join('\n')
}
module.exports={meta}
