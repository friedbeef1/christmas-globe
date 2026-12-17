// Accelerations are in m/s². Count a reversal once, regardless of the sensor sample rate.
function detector(){
 let peak,gravity,last=0
 function clear(){peak=gravity=null;last=0}
 function vector(v){return v&&[v.x,v.y,v.z].every(Number.isFinite)?[v.x,v.y,v.z]:null}
 function read(e,now){
  if(now-last>450||now<last)clear()
  let a=vector(e.acceleration)
  const raw=vector(e.accelerationIncludingGravity)
  if(raw){
   if(!gravity)gravity=raw.slice()
   const k=1-Math.exp(-Math.max(0,now-last)/280)
   const filtered=raw.map((x,i)=>x-gravity[i])
   for(let i=0;i<3;i++)gravity[i]+=filtered[i]*k
   // Some mobile browsers deliver zeros even while the raw accelerometer moves.
   if(!a||Math.hypot(...a)<.15)a=filtered
  }
  if(!a)return
  last=now
  const magnitude=Math.hypot(...a)
  if(magnitude>55){clear();return}
  if(magnitude<1.65)return
  const unit=a.map(x=>x/magnitude)
  const next={unit,magnitude,t:now}
  if(!peak||now-peak.t>430){
   peak=next
   if(magnitude>=5.6)return [Math.min(.96,.44+magnitude/32),...unit]
   return
  }
  const dot=unit.reduce((n,x,i)=>n+x*peak.unit[i],0)
  if(dot<-.32&&now-peak.t>=43){
   const force=Math.min(1,.12+(magnitude+peak.magnitude)/35)
   peak=next
   return [force,...unit]
  }
  if(dot>=0&&magnitude>peak.magnitude){next.t=peak.t;peak=next}
 }
 return {clear,read}
}

// Sample intentional rotation in radians. Ignore tiny adjustments, and limit bursts
// by elapsed time as well as distance so a high-refresh display adds no extra force.
function twist(start,stamp){
 let last=start,t=stamp
 return (angle,now)=>{
  const delta=angle-last,ms=now-t
  if(Math.abs(delta)<.22||ms<105&&Math.abs(delta)<.55)return 0
  last=angle;t=now
  const speed=Math.abs(delta)*1000/Math.max(32,ms)
  if(speed<.38)return 0
  return Math.sign(delta)*Math.min(1,.085+speed*.103)
 }
}

// A bed of snow sits on the curved base beneath the tree. Only raised flakes need integrating.
function flurry(random){
 const xyz=new Float32Array(2688*3),velocity=new Float32Array(xyz.length)
 let energy=0,spin=0,active=false
 const radius=2.59
 function floor(x,z){return -1.93+.19*Math.sqrt(Math.max(0,1-(x*x+z*z)/3.31))}
 function settle(){
  energy=spin=0;active=false;velocity.fill(0)
  for(let j=0;j<xyz.length;j+=3){
   const a=random()*Math.PI*2,r=Math.sqrt(1+random()*2)
   xyz[j]=r*Math.cos(a);xyz[j+2]=r*Math.sin(a)
   xyz[j+1]=floor(xyz[j],xyz[j+2])
  }
 }
 settle()
 function kick(force,x,y,z){
  active=true
  energy=Math.min(1,energy+.68*force)
  const power=Math.min(1,.82*force+.45*energy)
  spin=spin*.58+(x<0?-1:1)*power*1.9
  for(let j=0;j<xyz.length;j+=3){
   if(random()>.14+.85*power)continue
   const s=power*(.4+random()*.8)
   velocity[j]=velocity[j]*.53+s*(6*random()-3-2.2*x)-spin*xyz[j+2]
   velocity[j+2]=velocity[j+2]*.53+s*(6*random()-3-2.2*z)+spin*xyz[j]
   // Let eddies carry suspended snow sideways and down again instead of pinning it to the lid.
   const height=xyz[j+1],lift=2.55+power*8.8
   const toss=height< -1.42 ? lift*(.33+random()*.87) : lift*(random()*1.2-.28-.17*height)
   velocity[j+1]=Math.max(-9,Math.min(12,velocity[j+1]*.46+toss-s*y))
  }
 }
 function step(dt,gx=0,gz=0){
  if(!active||dt<=0)return false
  const steps=Math.ceil(Math.min(dt,.15)*60),h=Math.min(dt,.15)/steps
  for(let n=0;n<steps;n++){
   energy*=Math.exp(-h*1.3);spin*=Math.exp(-h*1.55)
   const drag=Math.exp(-h*1.85)
   active=false
   for(let j=0;j<xyz.length;j+=3){
    if(!velocity[j]&&!velocity[j+1]&&!velocity[j+2])continue
    active=true
    let x=xyz[j],y=xyz[j+1],z=xyz[j+2]
    const g=1.06+(j%17)*.073
    let vx=velocity[j]*drag+h*(g*gx-spin*z),vy=velocity[j+1]*drag-h*g,vz=velocity[j+2]*drag+h*(spin*x+g*gz)
    x+=vx*h;y+=vy*h;z+=vz*h
    const r2=x*x+y*y+z*z
    if(r2>radius*radius){
     const scale=radius/Math.sqrt(r2)
     x*=scale;y*=scale;z*=scale
     const bounce=1.35*Math.max(0,x*vx+y*vy+z*vz)/(radius*radius)
     vx-=bounce*x;vy-=bounce*y;vz-=bounce*z
    }
    const base=floor(x,z)
    if(y<=base){y=base;vx=vy=vz=0}
    xyz[j]=x;xyz[j+1]=y;xyz[j+2]=z
    velocity[j]=vx;velocity[j+1]=vy;velocity[j+2]=vz
   }
  }
  return true
 }
 return {xyz,kick,step,settle}
}
module.exports={detector,flurry,twist}
