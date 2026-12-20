import {design} from './baubles.js'
import {capacity} from './wishes.cjs'
import {action} from './cards.js'
import {measure,identify} from './cover.cjs'

// Near profile, with enough glass visible for a direct tap.
const edgeWish={a:1.48,peek:true}
export const templates=[
{from:"Marge",a:-.58,y:.97,color:'#ee2335',mark:'♥',type:"A little thank you",text:"Homey, after all these years, you still make me laugh when I’m trying very hard to be angry with you. And somehow, whenever something really matters, you always find your way back to us.\n\nI’d marry you all over again.",sign:"Love, Marge",sampleDesign:"heart"},
{from:"Bart",a:.77,y:.20,color:'#009d98',mark:'❄',type:"Something I’ve never told you",text:"Remember when you helped me build that soapbox racer? It was terrible. Seriously, Dad. Terrible.\n\nBut you spent the whole weekend with me.\n\nThat was the best part.",sign:"Your favourite son, Bart",sampleDesign:"skateboard"},
{from:"Lisa",a:-.33,y:-.69,color:'#e79116',mark:'✦',type:"A favourite memory",text:"Dad, I know jazz isn’t really your thing. But I remember looking out into the audience and seeing you applauding louder than anyone else.\n\nSometimes that’s all a little girl needs.",sign:"Love, Lisa",sampleDesign:"saxophone"},
{from:"Maggie",...edgeWish,y:-.67,color:'#3677ee',mark:'☾',type:"A Christmas wish",text:"Daddy. ❤️",sign:"Maggie",sampleDesign:"pacifier"},
{from:"Grandpa Simpson",a:3.88,y:.16,color:'#d62757',mark:'✧',type:"A little wisdom",text:"When I was your age, Christmas cost a nickel and we wore onions on our belts. Now, where was I?\n\nOh, yes.\n\nI’m proud of you, son. I don’t think I say that nearly enough.",sign:"Dad",sampleDesign:"rocker"},
{from:"Barney",a:2.52,y:-.78,color:'#04866a',mark:'★',type:"A gift of time",text:"You’ve saved me a seat at Moe’s more times than I can count.\n\nThis Christmas, breakfast is on me. Just you and me, a stack of pancakes and absolutely nowhere else to be.\n\nThanks for being my best friend, Homer.",sign:"Barney",sampleDesign:"cocoa"}]
export function illustrated(item,id){
 const d=design(id)
 return d?{...item,mark:d.id,color:d.color}:item
}

export function appearance(i,length,id){
 const t=templates[i%6]
 const ring=i%4
 const count=Math.ceil((Math.min(capacity,length)-ring)/4)
 const extra=length===1?{a:0,y:.025}:
    length===2?(i===0?{a:0,y:.20}:{a:1.47,y:-.58}):
    length>6?{
     ...(i===6?edgeWish:{a:(Math.floor(i/4)/count)*Math.PI*2+[-.24,.58,-.66,.1][ring],peek:false}),
     y:[1.01,.345,-.33,-1.005][ring]
    }:{}
 const {a,y,color,mark,peek}=t
 return illustrated({a,y,color,mark,peek,...extra},id)
}

export const treeLink='<button type="button" id="viewTree" class="quiet"></button>'

let reveal
export function useGiftReveal(fn){reveal=fn}
export function bindTree(v,key,api){
 const trigger=document.getElementById('viewTree')
 trigger.textContent=(v.immediate?v.claimed:v.now>=v.when)?'View the tree':'See what '+v.name+' will see'
 const load=()=>api('tree',{key})
 action('viewTree',async()=>{
  trigger.setAttribute('aria-busy','true')
  try{
   const [data,first]=await Promise.all([load(),identify(measure())])
   if(!trigger.isConnected||document.getElementById('sheet').open)return
   // Only designs and opt-in messages, never a role record or draft.
   const {name,group,zone,when,immediate}=v
   const list=v.canShare?(after=>api('sharedList',{key,after})):null
   reveal({name,group,zone,when,lights:v.lights,immediate:immediate||v.now>=when},data,first,load,trigger,list,()=>api('view',{key}))
  }finally{trigger.removeAttribute('aria-busy')}
 })
}

// A group invitation opens the real globe, with its actions accessible from More.
export async function groupGlobe(v,key,api,trigger,actions){
 const load=()=>api('tree',{key})
 const [data,first]=await Promise.all([load(),identify(measure())])
 if(!trigger.isConnected)return
 if(!!data.sealed!==v.sealed)return location.reload()
 const {name,group,zone,when,community,sealed}=v
 reveal({name,group,zone,when,lights:v.lights,community,sealed},data,first,load,trigger,
  after=>api('sharedList',{key,after}),null,actions)
}
