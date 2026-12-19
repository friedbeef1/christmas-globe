// A single reversible timeline for the real hinge, simulator and hand gestures.
// The last pull clears the vertical band before the lid starts to travel.
const bare=.56
// One ribbon action clears both bands on a normal screen. A cover
// releases each band separately and reserves the lid for unfolding.
const stops=[0,.20,bare,1],coverStops=[0,.20,.42,bare]
function phase(p,start,end){
 const t=Math.max(0,Math.min(1,(p-start)/(end-start)))
 return t*t*(3-2*t)
}
function frame(p,sequence=stops){
 return {
  across:phase(p,.20,.41),
  loosen:phase(p,0,.12),
  bow:phase(p,.065,.19),
  length:phase(p,.42,.55),
  lift:phase(p,bare,1),
  step:p<sequence[1]?0:p<sequence[2]?1:p<sequence[3]?2:3
 }
}
module.exports={frame,stops,coverStops,bare}
