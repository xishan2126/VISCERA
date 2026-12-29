import waveform from './wave.js'
const $=id=>document.getElementById(id)
const media=$('player'),seek=$('progress'),chart=$('wave'),ctx=chart.getContext('2d')
const time=s=>Math.floor(s/60)+':'+('0'+Math.floor(s%60)).slice(-2)
const icon=(id,key)=>$(id).querySelector('use').setAttribute('href','#i-'+key)
const clamp=x=>Math.min(1,Math.max(0,x))
let captured=null,context,analyser,bins,source,stream,monitor,request=0,blob,stamp=0
let active='demo',peaks=waveform,dirty=true,lastPos=-1,liveStart=0,timer
export function message(text){
 $('message').textContent=text;$('message').hidden=false
 clearTimeout(timer);timer=setTimeout(()=>$('message').hidden=true,5200)
}
async function unlock(){
 if(!context){
   context=new AudioContext()
   analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.53
   analyser.minDecibels=-86;analyser.maxDecibels=-17
   bins=new Uint8Array(analyser.frequencyBinCount)
   source=context.createMediaElementSource(media)
   monitor=context.createGain()
   source.connect(monitor);monitor.connect(context.destination)
   source.connect(analyser)
   volume()
 }
 if(context.state!=='running')await context.resume()
}
function volume(){
 const val=Number($('gain').value)
 if(monitor)monitor.gain.setTargetAtTime(val,context.currentTime,.015)
 icon('mute',val?'speaker':'mute')
 $('gain').style.setProperty('--value',val*100+'%')
 $('mute').setAttribute('aria-label',val?'Mute':'Unmute')
}
let prev=.72
$('gain').oninput=volume
$('mute').onclick=()=>{
 const v=Number($('gain').value)
 if(v)prev=v
 $('gain').value=v?0:prev;volume()
}
volume()
function update(){
 const live=!!stream,playing=live||!media.paused
 const txt=live?'Stop listening':playing?'Pause':'Play'
 icon('play',live?'stop':playing?'pause':'play')
 $('play').title=txt+' (Space)';$('play').setAttribute('aria-label',txt)
 $('volume').hidden=live;seek.disabled=live
 $('artist').textContent=live?'Live input':active==='file'?'Local file':'Viscera Studio'
 $('title').textContent=live?(active==='share'?'Tab audio':'Microphone'):active==='file'?blob.name:'Undertow'
 $('title').title=$('title').textContent
 $('end').textContent=live?'LIVE':time(media.duration||0)
 seek.max=media.duration||1
 document.querySelectorAll('[data-src]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.src===active))
 dirty=true
}
for(const ev of ['play','pause','loadedmetadata','durationchange','ended'])media.addEventListener(ev,update)
function stopCapture(){
 if(!stream)return
 const old=stream;stream=null
 captured?.disconnect();captured=null
 old.getTracks().forEach(t=>t.stop())
 source.connect(analyser)
 active=blob?'file':'demo'
 peaks=blob?.peaks||waveform
 update()
}
async function play(){
 try{await unlock();await media.play()}
 catch(e){if(e.name!=='AbortError')message('Unable to play this track. Try an MP3 or WAV file.')}
}
$('play').onclick=()=>{
 request++
 if(stream)stopCapture()
 else if(media.paused)play()
 else media.pause()
}
function cleanup(){
 stopCapture()
 if(blob){URL.revokeObjectURL(blob.url);blob=null}
}
export function pickFile(file){
 if(!file)return
 request++;cleanup();media.pause()
 const url=URL.createObjectURL(file)
 const current=blob={url,name:file.name.replace(/\.[a-zA-Z0-9]+$/,'')||'Local track',peaks:Array(176).fill(28)}
 active='file';peaks=current.peaks
 media.src=url;update();play()
 // Limit memory usage for long uploads; large files stream directly.
 if(file.size<=22000000)file.arrayBuffer().then(buf=>context.decodeAudioData(buf)).then(buffer=>{
  if(current!==blob)return
  let a=buffer.getChannelData(0),max=.0001,res=[]
  for(let i=0;i<176;i++){
    let sum=0,count=0
    for(let j=Math.floor(a.length*i/176);j<a.length*(i+1)/176;j+=17){sum+=a[j]**2;count++}
    res[i]=(sum/Math.max(1,count))**.32;max=Math.max(max,res[i])
  }
  current.peaks=res.map(v=>100*v/max)
  if(!stream)peaks=current.peaks
  dirty=true
 }).catch(()=>{})
}
$('file').onchange=e=>{pickFile(e.target.files[0]);e.target.value=''}
function demo(){
 request++;cleanup();active='demo';peaks=waveform
 media.src='undertow.mp3';update();play()
}
async function capture(type){
 let token=++request,shared=type==='share',s
 try{
  if(!(shared?navigator.mediaDevices?.getDisplayMedia:navigator.mediaDevices?.getUserMedia)){
    message(shared?'Audio sharing unavailable here. Use the microphone or an audio file.':'Microphone access requires a secure page and browser permission.');return
  }
  // Keep capture in the user activation event. No video element, recorder or network upload.
  const ready=unlock()
  let prompt=shared?navigator.mediaDevices.getDisplayMedia({video:true,audio:true,systemAudio:'include',selfBrowserSurface:'exclude'}):
    navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,echoCancellation:false,noiseSuppression:false}})
  s=await prompt
  await ready
  if(token!==request){s.getTracks().forEach(t=>t.stop());return}
  if(!s.getAudioTracks().length){
   s.getTracks().forEach(t=>t.stop())
   message('No audio shared. Select the tab playing music and turn on “Share tab audio”.');return
  }
  const feed=context.createMediaStreamSource(s)
  stopCapture();media.pause();source.disconnect(analyser)
  feed.connect(analyser);captured=feed
  stream=s;active=type;liveStart=performance.now()
  for(let track of s.getTracks()){
   track.addEventListener('ended',()=>{if(stream===s)stopCapture()},{once:true})
   if(track.kind==='video')track.enabled=false
  }
  update();message('Listening locally. Press stop to disconnect.')
 }catch(e){
  if(s)s.getTracks().forEach(t=>t.stop())
  if(e.name==='NotAllowedError')message('Audio access was cancelled or blocked. You can also open an audio file.')
  else message(shared?'Unable to capture shared audio. Try a music tab with audio sharing enabled.':'Unable to access your microphone. Check device permissions.')
 }
}
if(!navigator.mediaDevices?.getDisplayMedia){
 document.querySelector('[data-src=share]').hidden=true
 $('shareHelp').textContent='Tab audio sharing is unavailable here. Use a local file or the microphone for music playing nearby.'
}
export function choose(type){
 if(type==='demo')demo()
 else if(type==='file')$('file').click()
 else capture(type)
}
window.addEventListener('pagehide',()=>{request++;stopCapture();media.pause()})
seek.oninput=()=>{if(Number.isFinite(media.duration))media.currentTime=Number(seek.value)}
new ResizeObserver(()=>dirty=true).observe(chart)
let wasDay
function draw(fraction){
 const day=document.body.classList.contains('day')
 wasDay=day
 let w=chart.clientWidth,h=chart.clientHeight,d=Math.min(devicePixelRatio,2)
 if(w<1)return
 if(chart.width!==Math.round(w*d)||chart.height!==Math.round(h*d)){
  chart.width=Math.round(w*d);chart.height=Math.round(h*d)
 }
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
 const n=Math.min(176,Math.floor(w/4)),step=w/n
 ctx.lineWidth=Math.max(1.6,step*.51);ctx.lineCap='round'
 for(let i=0;i<n;i++){
  let j=i/n
  let height=stream?bins[1+Math.floor(460**j)]/255:(peaks[Math.floor(j*peaks.length)]*.01)**2.85
  let x=(i+.5)*step,r=1+height*(h*.423)
  ctx.strokeStyle=(stream||j<fraction)?(day?'#7235ca':'#d6a5ff'):(day?'#c3bdcd':'#55525e')
  ctx.beginPath();ctx.moveTo(x,h*.5-r);ctx.lineTo(x,h*.5+r);ctx.stroke()
 }
 if(!stream){
   ctx.fillStyle=day?'#171021':'#fff';ctx.fillRect(Math.min(w-2,Math.floor(w*fraction)),h*.05,1.5,h*.9)
   ctx.beginPath();ctx.arc(Math.max(4,Math.min(w-4,w*fraction)),h*.5,3.6,0,Math.PI*2);ctx.fill()
 }
}
let bass=0,mid=0,high=0,pulse=0,avg=0
export function sample(now,dt){
 let on=!!stream||!media.paused
 if(on&&analyser)analyser.getByteFrequencyData(bins)
 function band(lo,hi){
   if(!on||!analyser)return 0
   let ratio=analyser.fftSize/context.sampleRate,start=Math.max(1,Math.round(lo*ratio)),end=Math.min(bins.length,Math.ceil(hi*ratio)),s=0
   for(let i=start;i<end;i++)s+=bins[i]*bins[i]
   return Math.sqrt(s/Math.max(1,end-start))/255
 }
 let b=band(30,155),m=band(170,1850),h=band(2600,12000)
 const smooth=(v,d,rate)=>v+(d-v)*(1-Math.exp(-dt*rate))
 avg=smooth(avg,b,3)
 pulse=Math.max(clamp((b-avg)*2.1),pulse*Math.exp(-dt*7))
 bass=smooth(bass,b*b*.73+pulse*.58,b>bass?23:8)
 mid=smooth(mid,m*m*1.48,9)
 high=smooth(high,h*1.36,h>high?21:9)
 if(wasDay!==document.body.classList.contains('day'))dirty=true
 if(dirty||now-stamp>33){
  const pos=stream?(now-liveStart)/1000:media.currentTime
  if(dirty||stream||pos!==lastPos){
    $('now').textContent=time(pos)
    if(!stream)seek.value=pos
    draw(pos/(media.duration||64));dirty=false;lastPos=pos
  }
  stamp=now
 }
 return [bass,mid,high,pulse]
}
