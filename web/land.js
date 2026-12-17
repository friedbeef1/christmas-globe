import {seed} from './world.js'
export function land(canvas,fx){
let w=innerWidth,h=innerHeight,s=Math.min(2,devicePixelRatio),rnd=seed(136);let ctx=canvas.getContext('2d'),f=fx.getContext('2d')
for(let c of [ctx,f]){c.canvas.width=w*s;c.canvas.height=h*s;c.scale(s,s)}
const c=ctx
function haze(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
function pin(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,6.29);c.fill()}
for(let i=0;i<w*h/1700;i++){
let x=rnd()*w,y=rnd()*h*.8,r=rnd()
pin(x,y,.28+r*.81,'#dcf1ff'+(35+rnd()*129|0).toString(16))
if(r>.968){haze(x,y,11,'#ffe2a98f');c.fillStyle='#ffe7b7';c.beginPath();for(let j=0;j<8;j++){let a=j*.7854,d=j%2?.91:3+rnd()*3;c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}c.fill()}
}
function fir(x,y,size,color,snow){
c.save();c.translate(x,y);c.scale(size,size)
function path(t,co){c.fillStyle=co;c.beginPath();for(let side of [1,-1]){c.moveTo(0,-1);for(let k=1;k<=17;k++){let z=k/17,u=z*(.13+rnd()*.13)*t;c.lineTo(u*side,-1+z);c.lineTo(u*.29*side,-1+z*.89)}c.lineTo(0,0)}c.fill()}
path(1,color)
if(snow){c.globalAlpha=.33;path(.74,'#77a0ba');c.globalAlpha=1}
c.restore()}
function ridge(i,x){return h*(.68+i*.063+.067*Math.sin(x/w*4.9+i*.92)+.038*Math.cos(x/w*11+i))}
for(let i=0;i<4;i++){
let col=['#24475f','#163750','#0e293e','#071e32'][i]
c.fillStyle=col;c.beginPath();c.moveTo(0,h)
for(let x=0;x<=w+6;x+=5)c.lineTo(x,ridge(i,x));c.lineTo(w,h);c.fill()
for(let x=0;x<w;x+=3+rnd()*8)fir(x,ridge(i,x)+8,h*(.03+rnd()*.082)*(1+.16*i),col,false)
}
for(let i=0;i<49;i++){let x=rnd()*w,y=h*(.67+rnd()*.22);haze(x,y,8+rnd()*14,'#ffb558a6');pin(x,y,.7+rnd()*1.75,'#ffdf98')}
for(let side of [-1,1]){
for(let j=0;j<7;j++){let z=(j+1)/9;fir((side<0?0:w)-side*w*(1-z)*.22,h*.965,h*(.09+z*(.36+rnd()*.25)),'#061829',true)}
for(let j=0;j<19;j++){let z=rnd(),x=(side<0?0:w)-side*w*z*.18,y=h*(.48+z*.3+rnd()*.29);let r=rnd()*4+.9;haze(x,y,r*7,'#ffbb5399');pin(x,y,r,'#ffda978a')}
}
let g=c.createLinearGradient(0,h*.62,0,h);g.addColorStop(0,'#06162b00');g.addColorStop(.68,'#06162bbe');g.addColorStop(1,'#041222');c.fillStyle=g;c.fillRect(0,h*.62,w,h*.38)
let bits=Array.from({length:Math.min(w*h/5300,310)},()=>[rnd()*w,rnd()*h,rnd()**2,6*rnd()])
return (t)=>{f.clearRect(0,0,w,h);f.fillStyle='#f0fcff';for(let [x,y,k,a] of bits){f.globalAlpha=.15+k*.45;f.beginPath();f.arc(x+Math.sin(a+t*.43)*16,(y+t*(6+k*29))%(h+10)-5,.5+k*1.6,0,6.29);f.fill()}}}
