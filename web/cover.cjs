// Compare both the physical screen in CSS pixels and the viewport. Rotation preserves area.
function cover(d){
 if(!d.touch)return false
 const short=Math.min(d.sw,d.sh),long=Math.max(d.sw,d.sh)
 const compact=long<=490&&short/long>=.71
 // A Flip's tall screen is the inside. Only its small display is a cover.
 if(d.folded||compact)return true
 if(d.flip)return long<550
 // Without a model hint, a tall display alone is ambiguous. Prefer the
 // manual reveal unless the display also looks like a narrow book cover.
 const narrow=short<=350&&long/short>=2.32
 const outer=(d.w===382&&d.h>=570&&d.h<=628)||(d.w===594&&d.h>=358&&d.h<=416)
 return narrow||outer||(!!d.known&&short<500&&long/short>=1.4)
}
function expanded(a,b){
 if(!a.touch||!b.touch||b.sw*b.sh<a.sw*a.sh*1.38||b.w*b.h<a.w*a.h*1.28)return false
 const small=Math.min(a.sw,a.sh),large=Math.max(a.sw,a.sh)
 const isBook=small<500&&Math.min(b.sw,b.sh)>=Math.max(535,small*1.35)&&Math.min(b.w,b.h)>=480
 const isFlip=large<550&&Math.max(b.sw,b.sh)>large*1.5&&Math.max(b.w,b.h)>575
 return isBook||isFlip
}
// Segments describe the hinge in the current orientation. They can disappear
// as the device becomes flat, so remember them while the gift is wrapped.
function segmentAxis(){
 const pair=window.viewport?.segments
 if(pair?.length===2){
  const [a,b]=pair
  return Math.abs(a.left-b.left)>Math.abs(a.top-b.top)?'book':'flip'
 }
 if(matchMedia('(horizontal-viewport-segments: 2)').matches)return 'book'
 if(matchMedia('(vertical-viewport-segments: 2)').matches)return 'flip'
}
function foldAxis(a,b){
 if(expanded(a,b))return b.sw/a.sw>b.sh/a.sh?'book':'flip'
 // Posture-only event on an already full-size inner screen.
 return b.sh>b.sw*1.55?'flip':'book'
}
function measure(){
 return {w:innerWidth,h:innerHeight,sw:screen.width,sh:screen.height,touch:navigator.maxTouchPoints>0,folded:navigator.devicePosture?.type==='folded'||matchMedia('(device-posture: folded)').matches}
}
// Use a model hint only locally to recognise less unusually proportioned Samsung cover screens.
async function identify(d){
 if(!d.touch||d.folded||Math.min(d.sw,d.sh)>=500||Math.max(d.sw,d.sh)<550)return d
 let m=navigator.userAgent
 try{
  const answer=await Promise.race([navigator.userAgentData?.getHighEntropyValues?.(['model']),new Promise(resolve=>setTimeout(resolve,180))])
  m=answer?.model||m
 }catch{}
 d.known=/\bSM-F[79]\d\d|Galaxy Z (Fold|Flip)/i.test(m)
 d.flip=/\bSM-F7\d\d|Galaxy Z Flip/i.test(m)
 return d
}
module.exports={cover,expanded,measure,identify,segmentAxis,foldAxis}
