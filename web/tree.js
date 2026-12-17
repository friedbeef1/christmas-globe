import {design} from './ornaments.mjs'
import {capacity} from './wishes.cjs'
import {action} from './cards.js'
import {measure,identify} from './cover.cjs'

// Near profile, with enough glass visible for a direct tap.
const edgeWish={a:1.48,peek:true}
export const templates=[
{from:'Mum',a:-.58,y:.97,color:'#ee2335',mark:'♥',type:'A favourite memory',text:'You laid every last sprig on the table, then made us eat in the kitchen so we wouldn’t spoil it. I still set out the red berries every December.',sign:'Love, Mum'},
{from:'Nina',a:.77,y:.20,color:'#009d98',mark:'❄',type:'A little adventure',text:'That morning by the lake, you got up at five just to keep me company. I remember the view. I remember you bringing two pairs of socks even more.',sign:'Love, Nina'},
{from:'Ben',a:-.33,y:-.69,color:'#e79116',mark:'✦',type:'A gift of time',text:'One long Sunday breakfast, the three of us, phones in a drawer. I’ll find the café and pick you up. Coffee’s on me this time.',sign:'Your brother, Ben'},
{from:'Aunt May',...edgeWish,y:-.67,color:'#3677ee',mark:'☾',type:'A Christmas wish',text:'James, I hope next year brings slow mornings, a full table and plenty of reasons to put another chair out. There’s always one here for you.',sign:'Aunt May'},
{from:'Sofia',a:3.88,y:.16,color:'#d62757',mark:'✧',type:'A little thank you',text:'You called every evening in my first week in the new flat. We only talked about dinner, but it made the place feel a lot less empty. I never told you that.',sign:'Love, Sofia'},
{from:'Dad',a:2.52,y:-.78,color:'#04866a',mark:'★',type:'A note for you',text:'Every year you claim the lights are tangled beyond repair. Then I find you on the floor, quietly working through every knot. You’ve always had that patience with people, too.',sign:'Merry Christmas, Dad'}]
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
   reveal({name,group,zone,when,immediate},data,first,load,trigger,list,()=>api('view',{key}))
  }finally{trigger.removeAttribute('aria-busy')}
 })
}
