const capacity=16
const label=n=>n>10?n.toLocaleString('en-US')+' wishes for you':'Your wishes'
const tally=n=>n>10?n.toLocaleString('en-US')+' wishes received':n?'Wishes are tucked inside':'Ready for wishes'
// A read slot only changes if another unseen wish is waiting off the tree.
function fill(slots,total,read){
 const used=new Set(slots)
 let next=0
 return slots.map(id=>{
  if(!read.has(id))return id
  while(next<total&&(used.has(next)||read.has(next)))next++
  return next<total?next++:id
 })
}
module.exports={capacity,label,tally,fill}
