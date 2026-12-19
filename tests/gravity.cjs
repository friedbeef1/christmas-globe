const assert=require('node:assert/strict')
const {gravity,snowfall,flurry}=require('../web/snow.cjs')
const seed=()=>{let s=7;return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
function simulate(beta,gamma,fps,kick=false){
 const [x,d,z]=gravity(beta,gamma)
 const storm=flurry(seed()),pt=new Float32Array([0,0,0]),fall=snowfall(pt,seed())
 const mean=()=>storm.xyz.reduce((sum,v,i)=>sum+(i%3===0?v:0),0)/2688
 const before=mean()
 if(kick)storm.kick(.75,0,0,0)
 for(let i=0;i<fps;i++){fall(1/fps,x,d,z);storm.step(1/fps,x,z,d)}
 const delta=mean()-before
 assert(pt[1]<0)
 for(let i=0;i<fps*14;i++)storm.step(1/fps,x,z,d)
 for(let i=0;i<storm.xyz.length;i+=3){
  const [a,b,c]=storm.xyz.subarray(i,i+3)
  assert(b< -1.69&&b>=-1.95&&a*a+b*b+c*c<2.61**2)
 }
 return [pt[0],delta,pt[2]]
}
for(const fps of [30,60,120]){
 for(const kick of [false,true]){
  const right=simulate(50,45,fps,kick),left=simulate(50,-45,fps,kick)
  assert(right[0]>.07&&left[0]<-.07)
  assert(right[1]>.03&&left[1]<-.03)
  assert(right[2]<0&&simulate(130,45,fps,kick)[2]>0)
 }
}
const xyz=new Float32Array(3),fall=snowfall(xyz,seed())
fall(.05,1,0,0);const x=xyz[0];fall(0,-1,0,0);assert.equal(xyz[0],x)
fall(.05,-1,0,0);assert(Math.abs(xyz[0])<1e-6)
console.log('PASS gravity direction, reversal without jumps, loose base grains and shake settling at 30/60/120 fps')
