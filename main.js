import * as T from './lib/three.module.min.js'
import {sculpture} from './fluid.js'
import {sample,choose,message,pickFile} from './input.js'
import {softwareRenderer} from './fallback.js'
const $=id=>document.getElementById(id)
let day=true
try{day=localStorage.getItem('viscera-theme')!=='night'}catch{}
function theme(){
 document.body.classList.toggle('day',day)
 $('theme').setAttribute('aria-checked',String(!day))
 $('theme').title=day?'Switch to night':'Switch to day'
}
theme()
$('theme').onclick=()=>{
 day=!day;theme()
 try{localStorage.setItem('viscera-theme',day?'day':'night')}catch{}
}
const dust=$('dust'),ctx=dust.getContext('2d')
let glow=0,wind=0,light=Number(day),swell=0
const seeds=Array.from({length:740},(_,i)=>[
 i*2.399963,Math.random(),.4+Math.random()*.9,Math.random()*6.283,Math.random()**3
])
function particles(x,y,size,t,b,m,h,p,dt){
 light+=(Number(day)-light)*(1-Math.exp(-dt*6))
 wind+=dt*speed*(.22+.34*m+.14*b)
 glow+=(h-glow)*(1-Math.exp(-dt*10))
 swell+=(b*.6+p*.4-swell)*(1-Math.exp(-dt*6))
 ctx.clearRect(0,0,width,height)
 const N=width<700?335:quality<.7?475:740
 const {sin,cos}=Math
 const colors=[[206,156,255],[134,223,255],[255,182,237]].map((color,i)=>
  'rgb('+color.map((v,k)=>Math.round(v+light*([[120,65,204],[36,106,196],[185,49,170]][i][k]-v))).join(',')+')')
 for(let i=0;i<N;i++){
  const [a,d,r,f,j]=seeds[i]
  const u=a+wind*r+.08*sin(t+f),depth=sin(u*2+f)*.5+.5
  const radius=.78+d*d*.94+.085*sin(u*4+t*.6)+swell*(.09+.08*j)
  const X=x+size*(1.55*radius*cos(u)+.13*sin(3*u+f+t*.54))
  const Y=y-size*(radius*(.77*sin(u)+.16*cos(u))+.15*sin(3*u-t*.49)+.12*cos(f+t*.59))
  const alpha=(.24+.43*depth+.24*glow)*(.71+.29*sin(f+t*1.5))*(1-.67*d**6)
  const R=(.53+j*1.54)*(.77+.38*depth+.43*glow)*Math.min(1.2,.5+size/370)
  ctx.fillStyle=colors[i%3];ctx.globalAlpha=Math.min(.95,alpha)
  ctx.beginPath();ctx.arc(X,Y,R,0,6.284);ctx.fill()
  if(j>.8){
   ctx.globalAlpha=alpha*.14
   ctx.beginPath();ctx.arc(X,Y,R*2.5,0,6.284);ctx.fill()
  }
 }
}
const canvas=$('stage')
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
const renderer=gl?new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):softwareRenderer(canvas)
const cam=new T.OrthographicCamera(-2,2,2,-2,.05,30)
cam.position.z=8
const art=sculpture(!gl)
let width,height,scale,center,centerX,wideScale,wideCenter,studio=false,quality=1
let autoHide
let mode=0,selected=0,phase=0,speed=1,twist=1,react=1
const modes=['Liquid glass','Halo','Helix']
const finishes=[
 ['Prism','#aa69fc',[.58,.15,1.],3],
 ['Obsidian','#2a244d',[.18,.068,.68],.28],
 ['Chrome','#a5b1c3',[.76,.835,.93],1.34],
 ['Plasma','#ab244c',[1.95,.016,.078],.47],
 ['Lagoon','#0089a1',[.0,.69,.94],.62],
 ['Amber','#cd7423',[1.52,.376,.024],.71]]
function resize(){
 width=canvas.clientWidth;height=canvas.clientHeight
 const portrait=(width<=800&&width<=height)||width/height<=.9
 const d=Math.min(devicePixelRatio||1,2,Math.sqrt((gl?2850000*quality:880000)/(width*height)))
 if(gl)renderer.setSize(Math.round(d*width),Math.round(d*height),false)
 else renderer.resize(Math.round(d*width),Math.round(d*height))
 const ratio=Math.min(1.5,d)
 dust.width=Math.round(width*ratio);dust.height=Math.round(height*ratio)
 ctx.setTransform(ratio,0,0,ratio,0,0)
 const bar=document.querySelector('header').offsetHeight
 const bottom=document.querySelector('footer').offsetTop
 const start=portrait?document.querySelector('.hero').offsetTop+document.querySelector('.hero').offsetHeight:bar*.4
 centerX=width*(portrait?.5:.641)
 center=(start+bottom)*.5
 scale=Math.min(width*(portrait?.222:.159),Math.max(40,(bottom-start)/2.81))
 wideCenter=(bar+bottom)*.5
 wideScale=Math.min(width/4.75,(bottom-bar)/2.93)

}
const sizes=new ResizeObserver(resize)
for(const el of [canvas,document.querySelector('.hero'),document.querySelector('footer')])sizes.observe(el)
resize()
const boxes={controls:'panel',source:'sources',presets:'library',about:'info'}
function toggle(key){
 for(let [button,dialog] of Object.entries(boxes)){
  let hide=button!==key||!$(dialog).hidden
  $(dialog).hidden=hide
  $(button).setAttribute('aria-expanded',!hide)
 }
}
for(let [button,dialog] of Object.entries(boxes)){
 $(button).onclick=()=>toggle(button)
 $(dialog).querySelector('.heading button').onclick=()=>toggle()
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('section,#controls,#source,#presets,#about'))toggle()})
document.querySelectorAll('[data-src]').forEach(b=>b.onclick=()=>{toggle();choose(b.dataset.src)})
for(const id of ['speed','sensitivity','twist']){
 const r=$(id)
 r.oninput=()=>{
  r.previousElementSibling.querySelector('output').textContent=Number(r.value).toFixed(1)+'×'
  r.style.setProperty('--value',100*(r.value-r.min)/(r.max-r.min)+'%')
 }
 r.oninput()
}
function finish(i){
 $('finish').textContent=finishes[i][0]
 art.uniforms.tint.value.fromArray(finishes[i][2])
 art.uniforms.bright.value=finishes[i][3]
 art.scene.traverse(o=>{if(o.isMesh)o.material.userData.table=null})
 Array.from($('palette').children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
}
finishes.forEach(([name,color],i)=>{
 let b=document.createElement('button')
 b.title=name;b.setAttribute('aria-label',name)
 b.style.background='radial-gradient(at 29% 18%,#fff 0%, '+color+' 36%, #090910 70%, '+color+' 94%)'
 b.onclick=()=>finish(i);$('palette').append(b)
})
finish(0)
function shape(i){
 selected=(i+3)%3
 document.querySelectorAll('[data-mode]').forEach((button,i)=>button.setAttribute('aria-pressed',i===selected))
 if(selected!==mode)phase=.001
}
function stageOnly(open){
 studio=open
 document.body.classList.toggle('studio',studio)
 $('launch').textContent=studio?'Exit studio':'Launch app'
 toggle();resize()
}
$('launch').onclick=()=>stageOnly(!studio)
$('brand').onclick=()=>stageOnly(false)
$('visualizer').onclick=()=>stageOnly(true)
$('upload').onclick=()=>choose('file')
$('demo').onclick=()=>{choose('demo');stageOnly(true)}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
 shape(Number(b.dataset.mode));toggle()
})
$('prev').onclick=()=>{shape(selected-1);message(modes[selected])}
$('next').onclick=()=>{shape(selected+1);message(modes[selected])}
$('reset').onclick=()=>{
 for(let id of ['speed','sensitivity','twist']){$(id).value=1;$(id).oninput()}
 finish(0);shape(0)
}
window.ondragover=e=>{e.preventDefault();$('drop').hidden=false}
window.ondragleave=e=>{if(!e.relatedTarget)$('drop').hidden=true}
window.ondrop=e=>{
 e.preventDefault();$('drop').hidden=true;toggle()
 if(e.dataTransfer.files.length)pickFile(e.dataTransfer.files[0])
}
function focusMode(){
 let entered=!!document.fullscreenElement||document.body.classList.contains('focus')
 $('full').setAttribute('aria-label',entered?'Exit fullscreen':'Fullscreen')
 $('full').querySelector('use').setAttribute('href',entered?'#i-exit':'#i-full')
 document.body.classList.toggle('immersive',entered);reveal();resize()
}
$('full').onclick=async()=>{
 if(document.body.classList.contains('focus'))document.body.classList.remove('focus')
 else if(document.fullscreenElement)await document.exitFullscreen()
 else{
   try{await document.documentElement.requestFullscreen()}
   catch{document.body.classList.add('focus')}
 }
 focusMode()
}
function reveal(){
 document.body.classList.remove('quiet')
 clearTimeout(autoHide)
 if(document.body.classList.contains('immersive'))autoHide=setTimeout(()=>{
  if(Object.values(boxes).every(id=>$(id).hidden))document.body.classList.add('quiet')
 },2450)
}
document.addEventListener('fullscreenchange',focusMode)
window.addEventListener('pointermove',reveal);window.addEventListener('pointerdown',reveal)
window.onkeydown=e=>{
 reveal()
 if(e.key==='Escape'){if(studio&&Object.values(boxes).every(id=>$(id).hidden)&&!document.fullscreenElement)stageOnly(false);toggle();document.body.classList.remove('focus');focusMode()}
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='INPUT')return
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('play').click()}
 if(e.key.toLowerCase()==='f')$('full').click()
 if(e.key==='ArrowLeft')$('prev').click()
 if(e.key==='ArrowRight')$('next').click()
}
// Less motion when the visitor's device asks for it: the sculpture still follows the music, gently
const pace=matchMedia('(prefers-reduced-motion: reduce)').matches?.3:1
let drift=0,clock=0,last=0,slow=0,focusAmount=0,studioAmount=0
const levels=document.querySelectorAll('.levels i')
function loop(now){
 requestAnimationFrame(loop)
 if(document.hidden)return
 let dt=Math.min(.1,(now-last)*.001);last=now
 const band=sample(now,dt)
 let mix=1-Math.exp(-dt*9)
 react+=($('sensitivity').value-react)*mix
 speed+=($('speed').value-speed)*mix
 twist+=($('twist').value-twist)*mix
 let [bass,mids,high,transient]=band.map(x=>Math.min(1.4,x*react))
 drift+=(.43*bass+.63*mids+.25*transient-drift)*(1-Math.exp(-dt*6))
 clock+=dt*speed*pace*(.81+drift)
 art.update(clock,bass,mids,high,twist,mode,dt,transient)
 levels.forEach((el,i)=>el.style.transform='scaleY('+(1+band[i]*.45)+')')
 const t=clock
 art.root.rotation.y+=.33*Math.sin(t*.62)+.14*Math.sin(t*.93)
 art.root.rotation.x+=.19*Math.cos(t*.58)+.1*Math.sin(t*.91)
 art.root.rotation.z+=.086*Math.sin(t*.53)
 const z=.95+.031*Math.sin(t*.77)+.017*Math.cos(t*.4)
 if(phase){
   phase+=dt*1.92
   if(phase>=.5)mode=selected
   art.root.scale.multiplyScalar(1-.96*Math.sin(Math.PI*Math.min(1,phase))**3)
   if(phase>=1)phase=0
 }
 let immersive=document.body.classList.contains('quiet')
 focusAmount+=(Number(immersive)-focusAmount)*mix
 studioAmount+=(Number(studio||document.body.classList.contains('immersive'))-studioAmount)*mix
 const mx=centerX+(width/2-centerX)*studioAmount
 let s=scale+(wideScale-scale)*studioAmount
 let mid=center+(wideCenter-center)*studioAmount
 s+=(Math.min(width/4.66,height/3.16)-s)*focusAmount
 mid+=(height/2-mid)*focusAmount
 particles(mx,mid,s*z,t,bass,mids,high,transient,dt)
 cam.left=-mx/s/z;cam.right=(width-mx)/s/z;cam.top=mid/s/z;cam.bottom=(mid-height)/s/z;cam.updateProjectionMatrix()
 if(gl)renderer.render(art.scene,cam)
 else{
   art.root.position.x=(mx-width/2)/s/z
   art.root.position.y=(height/2-mid)/s/z
   renderer.render(art.scene,cam,art.root.position.x,art.root.position.y)
 }
 if(gl&&quality>.51){
   slow=dt>.041?slow+1:Math.max(0,slow-1)
   if(slow>29){quality*=.69;slow=0;resize()}
 }
}
requestAnimationFrame(loop)
