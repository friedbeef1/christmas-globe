import {wishGlow} from './wish-glow.mjs'
import {engrave,design} from './baubles.js'
import * as T from 'three'
import {flurry,snowfall} from './snow.cjs'
export function seed(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
const tau=Math.PI*2,sin=Math.sin,cos=Math.cos, V=T.Vector3
export function build(stage,items,year,group){
const rnd=seed(801),renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
stage.prepend(renderer.domElement)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(29.45,1,.1,40),root=new T.Group(),tree=new T.Group()
scene.add(root);root.add(tree)
function mesh(parent,g,m,x=0,y=0,z=0){let obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj}
const basic=(color,opts)=>new T.MeshBasicMaterial({color,...opts}),phong=(color,opts)=>new T.MeshPhongMaterial({color,shininess:35,...opts})
const cylinder=(p,r1,r2,h,y,m)=>mesh(p,new T.CylinderGeometry(r1,r2,h,96),m,0,y)
const ring=(p,r,w,y,m)=>{let t=mesh(p,new T.TorusGeometry(r,w,10,120),m,0,y);t.rotation.x=Math.PI/2;return t}
function canvasMap(w,h,paint){let c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex}
const light=(color,power,x,y,z)=>{let l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l)}
scene.add(new T.HemisphereLight(0xfff7e6,0x99b4d7,1.13));light(0xffe1b6,2.1,-4,6,5);light(0xb4ebff,1.8,2,4,-3)
const gold=phong(0xd99846,{specular:0xffebc4,shininess:19}),edge=phong(0xffd883,{specular:0xfff6d1,shininess:24})
const base=new T.Group();root.add(base)
let wood=canvasMap(1536,128,(c,w,h)=>{
let g=c.createLinearGradient(0,0,0,h);['#39121b','#893024','#61201a','#41131c','#220b10'].forEach((color,i)=>g.addColorStop(i/4,color));c.fillStyle=g;c.fillRect(0,0,w,h)
for(let i=0;i<380;i++){let a=rnd()*h;c.strokeStyle=rnd()>.4?'#ffa65a13':'#21070b25';c.beginPath();for(let x=0;x<=w;x+=15)c.lineTo(x,a+3*sin(9*x/w+a)+1.6*rnd());c.stroke()}
for(let i=0;i<96;i++){c.save();c.translate(i*16,64);c.fillStyle='#efb964';c.beginPath();c.moveTo(-3,0);c.lineTo(0,i%3?6:17);c.lineTo(3,0);c.lineTo(0,i%3?-6:-17);c.fill();c.restore()}
})
const walnut=phong(0xffffff,{map:wood,shininess:52,specular:0x614136}),dark=phong(0x45191a)
cylinder(base,1.86,1.98,.32,-2.22,walnut)
for(let [y,r,w,m] of [[-2.05,1.87,.06,gold],[-2.005,1.84,.026,edge],[-2.115,1.88,.018,edge],[-2.36,1.971,.021,gold],[-2.415,2,.06,dark],[-2.46,2.01,.026,gold],[-2.50,1.97,.036,dark]])ring(base,r,w,y,m)
cylinder(base,2,1.96,.15,-2.445,dark)
// A wider plate follows the taper of the walnut base, including when turned sideways.
const span=group?Math.min(1.72,Math.max(1.08,.46+group.length*.065)):0
const plaque=canvasMap(group?Math.round(span*1000):512,144,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,w,h)
 const colors=group?['#a86c34','#ffecaf','#f6cb79','#fff0b7','#ac6d32']:['#8c5029','#ffe9a4','#d89b46','#fff5c2','#9c5a23']
 colors.forEach((co,i)=>g.addColorStop(i/4,co))
 c.fillStyle=g;c.beginPath();c.roundRect(0,0,w,h,60);c.fill()
 c.strokeStyle='#663b1c';c.lineWidth=4;c.beginPath();c.roundRect(10,10,w-20,h-20,51);c.stroke()
 c.fillStyle='#4a2614';c.textAlign='center'
 if(group){
  const size=96
  c.font='bold '+size+'px Georgia,serif'
  const fit=Math.min(size,Math.floor(size*(w-176)/c.measureText(group).width))
  c.font='bold '+Math.max(65,fit)+'px Georgia,serif'
  const m=c.measureText(group),y=(h+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2
  c.fillStyle='#fff5cd';c.fillText(group,w/2,y+4,w-176)
  c.fillStyle='#351609';c.fillText(group,w/2,y,w-176)
 }else{
  c.font='bold 89px Georgia,serif'
  c.fillText(year?String(year).split('').join(' '):'✦',w/2,101)
 }
 c.fillStyle='#4a2614'
 for(const x of [55,w-55]){c.beginPath();c.arc(x,72,7,0,tau);c.fill()}
})
const plate=group?new T.CylinderGeometry(1.897,2.005,.278,64,1,true,-span/2,span):new T.PlaneGeometry(.94,.268)
mesh(base,plate,basic(0xffffff,{map:plaque,transparent:true}),0,-2.225,group?0:1.994)
const snow=phong(0xe8f5ff,{specular:0x8496ad})
cylinder(base,1.77,1.84,.1,-1.998,snow)
const ell=new T.SphereGeometry(1,32,18)
mesh(base,ell,snow,0,-1.965,0).scale.set(1.82,.21,1.82)
function instances(geo,m,arr,parent=tree){let batch=new T.InstancedMesh(geo,m,arr.length),o=new T.Object3D()
arr.forEach(([x,y,z,w,h,d,c,rot=0],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=rot;o.updateMatrix();batch.setMatrixAt(i,o.matrix);if(c)batch.setColorAt(i,new T.Color(c))});parent.add(batch);return batch}
let drifts=[]
for(let i=0;i<84;i++){let a=i*2.4,r=1.2+rnd()*.43;drifts.push([r*sin(a),-1.91+rnd()*.05,r*cos(a),.12+rnd()*.11,.06+rnd()*.065,.18])}
instances(new T.SphereGeometry(1,9,6),snow,drifts)
let shadow=canvasMap(128,128,(c)=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#102536ee');g.addColorStop(.56,'#183047bb');g.addColorStop(1,'#18304700');c.fillStyle=g;c.fillRect(0,0,128,128)})
mesh(tree,new T.PlaneGeometry(3.4,3.4),basic(0xffffff,{map:shadow,transparent:true,depthWrite:false}),0,-1.735,0).rotation.x=-Math.PI/2
cylinder(tree,.06,.14,3.55,0,dark)
// Individually modelled evergreen sprays. Each shoot carries staggered tapered needles.
let verts=[],colors=[]
function tri(a,b,c,col,t=1){verts.push(...a,...b,...c);for(let f of [.68,.87,t]) colors.push(col[0]*f,col[1]*f,col[2]*f)}
function spray(x,y,z,ang,L,slope,size,frost,lit){
let dx=sin(ang),dz=cos(ang),v=rnd()*.4+.62,k=(.70+.30*cos(ang+1))*lit*v
let green=[.009*k,.102*k,.062*k],ice=[.26*k,.47*k,.52*k]
for(let i=0;i<13;i++){
let t=i/13,scale=size*(1-.68*t),xx=x+dx*t*L,zz=z+dz*t*L,yy=y+(slope*t+.19*t*t)*L
for(let j=0;j<3;j++){
let a=ang+(j-1)*(.68+rnd()*.59)+rnd()*.4-.2,b=scale*(.82+rnd()*.52),w=scale*.21,sy=(j==1?.66:.22)+rnd()*.5
let col=frost&&j==1&&t>.25&&rnd()>.08?ice:green
tri([xx-w*dz,yy,zz+w*dx],[xx+w*dz,yy+.02,zz-w*dx],[xx+sin(a)*b,yy+b*(sy+slope*.3),zz+cos(a)*b],col,col==ice?1.45:1.75)
}
}
}
for(let i=0;i<15;i++){
let f=i/14,y=-1.15+f*2.842,r=(1-f)*1.45+.12,n=Math.floor((1-f)*11+6),shift=rnd()*tau
for(let j=0;j<n;j++){
let a=shift+j/n*tau+.13*rnd(),l=r*(.9+rnd()*.15),s=-.25-rnd()*.16,yy=y+rnd()*.09
for(let q=0;q<6;q++){
let t=.12+q*.135,sz=.08+.092*(1-f),lit=.43+t*.84+f*.18
for(let d of [-1,1])spray(t*l*sin(a),yy+t*l*s,t*l*cos(a),a+d*(.49+rnd()*.52),l*(.415-.049*q)+.034,s+.09,sz,rnd()<.34&&q>2,lit)
}
spray(0,yy,0,a,l,s-.06,.14,rnd()<.12,1)
}}
function triangles(v,c,p){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));return mesh(p,geo,basic(0xffffff,{vertexColors:true,side:T.DoubleSide}))}
triangles(verts,colors,tree);verts=[];colors=[]
// Five-point double pyramid topper, faceted on both faces.
for(let i=0;i<10;i++){
const corner=j=>[sin(tau*j/10)*(j%2?.157:.337),cos(tau*j/10)*(j%2?.157:.337),0]
for(let d of [1,-1])tri(corner(i),corner(i+1),[0,0,.129*d],i%2?[1.23,.52,.086]:[1.85,1.29,.43],1.94)
}
const star=triangles(verts,colors,tree);star.position.y=2.095
// Soft contact beneath each parcel and a deep core beneath the evergreen sprays.
for(let j=0;j<10;j++){
const t=j/10
cylinder(tree,.03,1.27*(1-t)+.028,.79-t*.17,-.999+t*2.91,phong(0x04281c))
}
const bulbGeo=new T.SphereGeometry(1,10,7),presents=[],gilt=[],baubles=[],bulbs=[]
for(let i=0;i<6;i++){
let a=[-.7,.07,.86,2.3,3.34,4.32][i],r=1.28,w=[.41,.31,.39][i%3],h=[.32,.26,.39][i%3],x=r*sin(a),z=r*cos(a),y=-1.8+h/2
const shade=mesh(tree,new T.PlaneGeometry(.93,.91),basic(0xffffff,{map:shadow,transparent:true,depthWrite:false}),x,-1.802,z)
shade.rotation.x=-Math.PI/2
let color=[0xa12026,0xe0ac58,0x166762][i%3],ribbon=i%3==1?0x9f2228:0xffda84
presents.push([x,y,z,w,h,w,color,a],[x,y+h*.38,z,w*1.08,h*.28,w*1.08,color,a])
gilt.push([x,y,z,w*.19,h*1.09,w*1.1,ribbon,a],[x,y,z,w*1.1,h*1.1,w*.17,ribbon,a])
for(let d of [-1,1]){const b=mesh(tree,new T.TorusGeometry(.051,.013,6,15),i%3==1?dark:edge,x+d*.05*cos(a),y+h*.55+.04,z-d*.05*sin(a));b.rotation.order='YXZ';b.rotation.y=a;b.rotation.z=d*.55;b.scale.y=.6}
}
instances(new T.BoxGeometry(),phong(0xffffff),presents.concat(gilt))
const solo=items.length===1,pair=items.length===2,featured=items.length<=2
// Keep the second wish close enough to the needles for them to hide part of it in profile.
const mains=items.map(({a,y,peek},i)=>{
 const offset=pair?(i===0?.14:.055):solo?.36:peek?.085:.221
 const r=(1.8-y)*.453+offset
 return new V(sin(a)*r,y,cos(a)*r)
})
for(let i=0;i<135;i++){
let t=i/135,a=t*5.15*tau+1,y=1.65-3.01*t+.068*sin(a*3.0),r=(1.8-y)*.442+.112
let x=r*sin(a),z=r*cos(a)
if(mains.some(v=>v.distanceTo(new V(x,y,z))<(featured?.55:.34)))continue
bulbs.push([x,y,z,.032,.032,.032])
}
const wire=new T.CatmullRomCurve3(bulbs.map(([x,y,z])=>new V(x,y,z)))
mesh(tree,new T.TubeGeometry(wire,400,.008,5,false),gold)
for(let i=0;i<94;i++){
let a=i*2.4,y=1.52-2.8*rnd(),r=(1.8-y)*.45+.093,x=r*sin(a),z=r*cos(a),b=.044+rnd()*.048
if(mains.some(v=>v.distanceTo(new V(x,y,z))<(featured?.60:.42))||bulbs.some(([u,v,w])=>Math.hypot(x-u,y-v,z-w)<.11))continue
baubles.push([x,y,z,b,b,b,[0xb11224,0xffba54,0xfeda93,0xb41417][i%4]])
}
instances(bulbGeo,phong(0xffffff,{shininess:30,specular:0xffe6aa}),baubles)
instances(bulbGeo,basic(0xfff7bc),bulbs)
function points(parent,data,vertex,fragment,extra={}){
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data.flatMap(a=>a.slice(0,3)),3));g.setAttribute('id',new T.Float32BufferAttribute(data.map((a,i)=>i*13.417),1))
const mat=new T.ShaderMaterial({vertexShader:'attribute float id; uniform float t,sz,finish; varying float v;'+vertex,fragmentShader:'varying float v;'+fragment,uniforms:{t:{value:0},sz:{value:1},finish:{value:0}},transparent:true,depthWrite:false,...extra})
let obj=new T.Points(g,mat);parent.add(obj);obj.frustumCulled=false;return {uniforms:mat.uniforms,position:g.attributes.position}}
const storm=flurry(seed(20261225))
const loose=new T.BufferGeometry()
const positions=new T.BufferAttribute(storm.xyz,3).setUsage(T.DynamicDrawUsage)
loose.setAttribute('position',positions)
loose.setAttribute('grain',new T.Float32BufferAttribute(Array.from({length:positions.count},(_,i)=>(i*.61803399)%1),1))
const snowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{sz:{value:1},slide:{value:0}},vertexShader:`
attribute float grain; uniform float sz,slide; varying float brightness;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;
 brightness=max(slide*step(.73,grain),smoothstep(-1.735,-1.58,position.y))*(.49+.49*grain);
 gl_PointSize=max(2.0,sz*(.0022+.006*grain*grain)*11.5/(-p.z));
}`,fragmentShader:`
varying float brightness;
void main(){
 float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(.90,.97,1.,(1.-smoothstep(.19,.5,r))*brightness);
}`})
const snowCloud=new T.Points(loose,snowMat)
snowCloud.frustumCulled=false; snowCloud.visible=false; snowCloud.renderOrder=2; root.add(snowCloud)
function stir(...args){storm.kick(...args);snowCloud.visible=true}
function calm(){storm.settle();snowCloud.visible=false}
const {uniforms:gleam}=points(tree,bulbs.concat([[0,2.092,0]]),`
void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.05;gl_Position=projectionMatrix*p;
float wave=exp(-pow(abs((position.y+1.55)-finish)*2.2,2.))*step(0.01,finish);
v=(.74+.22*sin(id+t*1.8))*(position.y>1.85?1.:.78)+wave*.95+step(4.,finish)*.19;
gl_PointSize=(position.y>1.85?.31:.087)*sz*v*11./(-p.z);}`,`
void main(){vec2 p=gl_PointCoord-.5;float d=length(p);gl_FragColor=vec4(1.,.54,.12,(exp(-d*8.)+exp(-d*27.))*v);}`,{blending:T.AdditiveBlending})
let flakes=[]
for(let i=0;i<1250;i++){let r=rnd()**.5*2.53,a=rnd()*tau;flakes.push([sin(a)*r,rnd()*4.45-1.91,cos(a)*r])}
const {uniforms:snowing,position:floating}=points(root,flakes,`
void main(){vec3 p=position;p.x+=.065*sin(id+t*.67);
v=(1.-smoothstep(2.38,2.59,length(p)))*smoothstep(-1.92,-1.77,p.y)*(.53+.44*fract(id*21.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=max(2.,sz*(.0027+.0057*fract(id*9.)));}`,`
void main(){gl_FragColor=vec4(.95,.99,1.,(1.-smoothstep(.14,.5,length(gl_PointCoord-.5)))*v);}`)
// Glass baubles with hand-painted metallic motifs and view-dependent reflections.
const ornamentGeo=new T.SphereGeometry(1,40,32)
const motifs=new Map()
// The featured ornaments share a fine gold border and twelve engraved stars.
function medallion(c,mark){
 c.translate(128,128)
 c.fillStyle=c.strokeStyle='#fff'
 if(mark==='♥'){
  c.beginPath()
  c.moveTo(0,57)
  c.bezierCurveTo(-12,43,-65,12,-60,-22)
  c.bezierCurveTo(-56,-55,-17,-59,0,-32)
  c.bezierCurveTo(17,-59,56,-55,60,-22)
  c.bezierCurveTo(65,12,12,43,0,57)
  c.fill()
 }else{
  c.lineWidth=9;c.lineCap='round'
  c.beginPath()
  for(let arm=0;arm<6;arm++){
   c.rotate(tau/6)
   c.moveTo(0,0);c.lineTo(0,-58)
   c.moveTo(-16,-44);c.lineTo(0,-29);c.lineTo(16,-44)
  }
  c.stroke()
 }
 c.lineWidth=3
 c.beginPath();c.arc(0,0,108,0,tau);c.stroke()
 for(let j=0;j<12;j++){
  c.rotate(tau/12)
  c.beginPath()
  const h=j%3===2?15:10
  for(const [x,y] of [[0,-h],[3,-3],[9,0],[3,3],[0,h],[-3,3],[-9,0],[-3,-3]])c.lineTo(x,y-85)
  c.fill()
  c.beginPath();c.arc(22,-82,2.6,0,tau);c.fill()
 }
}
function ribbon(o,y){
 const knot=mesh(o,ell,edge,0,y,.038)
 knot.scale.set(.052,.046,.05)
 for(const side of [-1,1]){
  const loop=mesh(o,new T.TorusGeometry(.097,.025,12,40),gold,side*.107,y+.037,.017)
  loop.scale.y=.61;loop.rotation.z=side*.42
  const tail=new T.Shape()
  tail.moveTo(0,0);tail.quadraticCurveTo(.043,-.08,.185,-.163)
  tail.lineTo(.131,-.163);tail.lineTo(.122,-.21)
  tail.quadraticCurveTo(.028,-.127,-.021,-.015);tail.closePath()
  const fold=mesh(o,new T.ExtrudeGeometry(tail,{depth:.009,bevelSize:.004,bevelThickness:.005,bevelSegments:2}),gold,0,y,0)
  fold.scale.x=side;fold.rotation.x=-.64
 }
}
function motif(mark){
 if(motifs.has(mark))return motifs.get(mark)
const art=canvasMap(256,256,(c)=>{
if(design(mark)){
 engrave(c,mark)
 c.strokeStyle='#fff';c.lineWidth=featured?4:6
 c.setLineDash([3,25]);c.lineCap='round'
 c.beginPath();c.arc(128,128,107,0,tau);c.stroke()
 return
}
if(featured)return medallion(c,mark)
c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
c.font='136px "Apple Symbols","Segoe UI Symbol",serif';c.fillText(mark+'\uFE0E',128,131)
for(let j=0;j<20;j++){let a=tau*j/20;c.beginPath();c.arc(128+sin(a)*92,128+cos(a)*92,j%5?2.5:4,0,tau);c.fill()}
})
 motifs.set(mark,art)
 return art
}
function decorate(i,item){
 const {ink,paint}=ornaments[i].mat.uniforms
 ink.value=motif(item.mark)
 paint.value.set(item.color).convertLinearToSRGB()
}
const ornaments=items.map((item,i)=>{
const o=new T.Group();o.position.copy(mains[i]);tree.add(o)
// Keep room between neighbours on the four rings of a crowded tree.
const crowded=items.length>6
const rad=solo?.328:featured?.275:crowded?(i%4===0?.183:.217):i%3===0?.237:.269
const litScale=solo?1.5:crowded?1.28:1.46
const art=motif(item.mark)
const mat=new T.ShaderMaterial({defines:{...(featured?{HEIRLOOM:1}:{}),...(pair||item.peek?{WRAPPED:1}:{})},uniforms:{ink:{value:art},paint:{value:new T.Color(item.color).convertLinearToSRGB()},read:{value:0},shine:{value:0}},vertexShader:`
varying vec3 n;varying vec3 eye;varying vec3 face;
void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;face=normal;eye=-p.xyz;gl_Position=projectionMatrix*p;}
`,fragmentShader:`
varying vec3 n;varying vec3 eye;varying vec3 face;uniform sampler2D ink;uniform vec3 paint;uniform float read,shine;
void main(){
vec3 N=normalize(n),E=normalize(eye);float rim=1.-max(0.,dot(N,E));
vec3 R=reflect(-E,N);float I=.54+.46*max(0.,dot(N,normalize(vec3(-.46,.49,.72))));
vec3 col=paint*I+vec3(.18,.1,.035)*pow(max(0.,-R.y),4.);
col+=vec3(.94,.50,.07)*pow(rim,1.9)*.81;
#ifdef WRAPPED
vec3 local=normalize(face);
float m=texture2D(ink,clamp(local.xy*.67+.5,0.,1.)).a*step(.0,local.z);
#else
float m=texture2D(ink,clamp(N.xy*.67+.5,0.,1.)).a;
#endif
col=mix(col,vec3(1.,.895,.62),m);
float s=max(0.,dot(R,normalize(vec3(-.62,.72,.16))));
col+=vec3(1.,.94,.8)*(.9*pow(s,44.)+.38*pow(s,5.));
col+=vec3(.7,.95,1.)*.76*pow(max(0.,dot(R,normalize(vec3(.83,.3,-.47)))),30.);
// Preserve coloured lacquer, specular highlights and the gold mark after reading.
vec3 lacquer=col*.55+vec3(.22,.18,.12)*m;
vec3 lit=col*1.18+vec3(1.,.63,.21)*(.14+.40*rim);
lit=mix(lit,vec3(1.,.94,.69),smoothstep(.43,.69,rim));
#ifdef HEIRLOOM
vec3 gilt=vec3(1.,.81,.36)+vec3(.0,.13,.32)*smoothstep(-.45,.45,N.y);
lit=mix(lit,gilt,m);
lacquer=mix(lacquer,gilt*.89,m);
lacquer+=vec3(.65,.39,.12)*smoothstep(.58,.84,rim);
#endif
col=mix(lit,lacquer,read)+vec3(1.,.69,.32)*.10*shine*(.28+rim);
gl_FragColor=vec4(col,1.);}
`})
let ball=mesh(o,ornamentGeo,mat);ball.scale.setScalar(rad)
// The design turns with the glass. Its edge is visible before the snowflake turns forward.
if(pair||item.peek)ball.rotation.y=item.a
let cap=cylinder(o,.082,.091,.078,rad+.008,edge);cap.rotation.y=item.a
if(pair){
 const bow=new T.Group();o.add(bow);bow.rotation.y=item.a;ribbon(bow,rad+.069)
}else if(solo)ribbon(o,rad+.069)
let hook=mesh(o,new T.TorusGeometry(.048,.012,8,24),gold,0,rad+.089,0);hook.rotation.y=item.a
let string=cylinder(o,.007,.007,.45,rad+.259,gold);string.rotation.order="YXZ";string.rotation.y=item.a;string.rotation.x=-1.03
string.position.x=-.193*sin(item.a);string.position.z=-.193*cos(item.a)
return {o,mat,rad,litScale}
})
// Front surface of the globe. Curved studio-window highlights and a soft Fresnel edge.
let glass=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
varying vec3 n,e;varying float h;
void main(){vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;n=normalMatrix*normal;h=position.y;gl_Position=projectionMatrix*p;}`,
fragmentShader:`varying vec3 n,e;varying float h;
float band(vec2 p,vec2 d,float a,float b){vec2 q=vec2(dot(p,d),dot(p,vec2(-d.y,d.x)));return exp(-pow(abs(q.x/a),2.)-pow(abs(q.y/b),2.));}
void main(){if(h< -1.98)discard;vec3 N=normalize(n);float d=max(0.,dot(N,normalize(e)));
vec2 p=N.xy;vec3 col=vec3(.71,.91,1.);
float a=.019+.22*pow(1.-d,2.)+.65*pow(1.-d,14.)+.11*exp(-pow(abs(d-.17)*39.,2.));
a+=.26*band(p-vec2(-.59,.54),vec2(.68,.74),.23,.058)+.51*band(p-vec2(-.575,.55),vec2(.68,.74),.13,.023);
a+=.18*band(p-vec2(-.47,.62),vec2(.68,.74),.08,.021);
a+=.25*band(p-vec2(.82,.05),vec2(.06,-1.),.24,.029);
a+=.32*band(p-vec2(.69,-.42),vec2(-.54,-.84),.18,.025);
a+=.13*band(p-vec2(-.79,-.12),vec2(.15,-.99),.22,.04);
a+=.15*exp(-pow(abs(d-.31)*13.,2.))*smoothstep(.12,.88,p.y);
a+=.12*band(p-vec2(.59,.57),vec2(-.67,.74),.19,.062);
a+=.1*band(p-vec2(-.64,-.52),vec2(.65,-.76),.2,.03);
gl_FragColor=vec4(col,a);}`})
const globe=mesh(root,new T.SphereGeometry(2.64,104,76),glass);globe.renderOrder=4
const aura=canvasMap(256,256,(c)=>{
let g=c.createRadialGradient(128,128,0,128,128,128)
g.addColorStop(0,'#ffffcbff');g.addColorStop(.16,'#ffc449d0');g.addColorStop(.38,'#ffac2766');g.addColorStop(1,'#ff9b1600');c.fillStyle=g;c.fillRect(0,0,256,256)})
// The gold light starts at the glass edge. Leave the star's softer falloff alone.
const lamp=canvasMap(256,256,c=>{
 const g=c.createRadialGradient(128,128,0,128,128,128)
 g.addColorStop(0,'#fff4bf');g.addColorStop(.40,'#ffda83');g.addColorStop(.47,'#ffad46be')
 g.addColorStop(.60,'#ff981e60');g.addColorStop(.78,'#ffaf241c');g.addColorStop(1,'#ffbe4600')
 c.fillStyle=g;c.fillRect(0,0,256,256)
})
function halo(p,w,map=aura){let o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));p.add(o);o.scale.set(w,w,1);return o}
let topLight=halo(star,1.78);topLight.position.z=.14
ornaments.forEach((item,i)=>{
 item.halo=halo(item.o,item.rad*4.8,lamp)
 // A wider wash behind the needles, just outside the glass. Keep the small gifts unchanged.
 if(items.length>=4){
  const glow=item.spill=halo(item.o,item.rad*8.2)
  glow.position.set(.10*sin(items[i].a),0,.10*cos(items[i].a))
 }
})
floating.setUsage(T.DynamicDrawUsage)
const fall=snowfall(floating.array,seed(1225))
let pullX=0,pullZ=0,pullDown=1
let width=600,spot=new V(),target=new V(),last=new V()
function resize(){width=stage.clientWidth;let px=Math.min(1550,Math.round(width*Math.min(2.2,devicePixelRatio*1.28)));renderer.setSize(px,px,false);gleam.sz.value=snowing.sz.value=snowMat.uniforms.sz.value=px}
resize()
function frame(time,angle,tx,ty,zoom,sel,read,finish,hover,dt,pitch=0,scale=1,offsetX=0,offsetY=0,gravity=null){
const [gx,down,gz]=gravity||[0,1,0]
const k=1-Math.exp(-dt*6)
pullX+=(gx-pullX)*k
pullDown+=(down*cos(pitch)-gz*sin(pitch)-pullDown)*k
pullZ+=(gz*cos(pitch)+down*sin(pitch)-pullZ)*k
if(dt>0){
 const vertical=Math.max(.35,pullDown)
 fall(dt,pullX,vertical,pullZ)
 floating.needsUpdate=true
 snowMat.uniforms.slide.value=Math.min(.76,Math.max(0,Math.hypot(pullX,pullZ)-.09)*3)
 snowCloud.visible=storm.step(dt,pullX,pullZ,vertical)
 if(snowCloud.visible)positions.needsUpdate=true
}
base.rotation.y=tree.rotation.y=angle;star.rotation.y=-angle+.32*sin(angle)
let chosen=ornaments[sel]
target.set(0,-.214,0)
if(chosen){chosen.o.getWorldPosition(spot);target.lerp(spot,zoom)}
// Orbit the centre at a fixed radius. Ease out of inspection as a letter opens.
const height=.774+ty*.34
cam.position.set(tx*1.45,-.214+height*cos(pitch)+11.62*sin(pitch),11.62*cos(pitch)-height*sin(pitch))
const mag=1+(scale-1)*(1-zoom)
cam.zoom=mag
cam.setViewOffset(2,2,-offsetX*(1-zoom),-offsetY*(1-zoom),2,2)
cam.position.lerp(new V(spot.x*.72,spot.y+.24,spot.z+2.4),zoom);cam.lookAt(target);cam.updateMatrixWorld()
gleam.t.value=snowing.t.value=time;gleam.finish.value=finish
globe.visible=zoom<.47
let hits=[]
topLight.material.opacity=finish>3?.91:.16+.05*sin(time*2)
ornaments.forEach(({o,mat,rad,litScale,halo,spill},i)=>{
const opened=read.has(i)
// Keep the original touch footprint while reducing only the glowing artwork.
const tapScale=opened?(featured?1.03:.84):litScale
o.scale.setScalar(opened?tapScale:tapScale*.7)
const wave=wishGlow(halo,rad,opened,time,i,i===hover,dt===0)
mat.uniforms.read.value=opened?1:0;mat.uniforms.shine.value=i==hover?1:0
o.getWorldPosition(last)
let distance=cam.position.distanceTo(last)
// An elevated view reveals ornaments just beyond either edge of the tree.
const depth=last.z*cos(tx*.12)+last.x*sin(tx*.12)
const radius=Math.hypot(last.x,last.z)
if(spill){
 const side=1-T.MathUtils.smoothstep(Math.abs(depth)/radius,.08,.39)
 spill.visible=!opened&&side>0&&zoom<1
 if(spill.visible)spill.material.opacity=side*(.64+.16*wave)*(1-zoom)
}
let visible=depth>-.035-Math.max(0,sin(pitch))*.58*radius
last.project(cam);let x=(last.x*.5+.5)*width,y=(.5-last.y*.5)*width
let size=Math.max(44,rad*tapScale*width*4.55*mag/distance)
visible=visible&&x>0&&x<width&&y>0&&y<width&&(scale<=1.08||Math.hypot(last.x,last.y)<.97)
hits.push({x,y,size,visible:visible&&zoom<.1})})
renderer.render(scene,cam);return hits}
function dispose(){
scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
motifs.forEach(art=>art.dispose())
renderer.dispose()
}
return {frame,resize,dispose,stir,calm,decorate}
}
