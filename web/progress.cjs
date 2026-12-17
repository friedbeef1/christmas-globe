const limit=n=>Math.max(0,Math.min(n,1))
function frame(p){
 return {ribbon:limit(p/.29),paper:limit((p-.29)/.3),lid:limit((p-.59)/.29),rise:limit((p-.69)/.31)}
}
const posture=(prev,now)=>prev==='folded'&&now==='continuous'
module.exports={frame,posture}
