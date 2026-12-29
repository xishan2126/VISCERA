// Rasterize the same animated meshes when WebGL is not available.
const clamp=x=>Math.max(0,Math.min(1,x))
function metalLut(material){
 const table=new Uint8ClampedArray(256*256*4),tint=material.uniforms.tint.value.toArray()
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){
   let x=i/127.5-1,y=j/127.5-1,z=Math.sqrt(Math.max(0,1-x*x-y*y))
   let X=x*z*2,Y=y*z*2,Z=z*z*2-1
   let u=Y*.91-X*.415,v=X*.81-Y*.586
   const box=(v,w,b=.05)=>clamp((w-Math.abs(v))/b+.5)
   let front=clamp(.5+Z*4)
   let sky=.48*Math.max(0,Y)**5+.16*Math.max(-Y,0)**8
   let key=front*(4.5*box(u-.57,.145)+.36*box(u-.34,.06,.16)+3.1*box(u-.216,.014,.027)+1.4*box(v+.766,.066)+.62*box(v-.881,.037))
   let back=(1-front)*(1.85*box(Z+.62,.098)+.62*box(Z+.36,.049)+1.55*clamp((-Z-.79)/.18))
   let col=.8*box(X+.48,.117,.19)*box(Z+.26,.55,.2)+.6*front*box(v-.487,.026)
   let f=(1-z)**3
   for(let c=0;c<3;c++){
     let e=(.004+sky+key+back)*(1+c*.08)+tint[c]*col
     let a=(.26+.59*f)*e+.002+.006*Math.max(y,0)+tint[c]*.016+.38*(1-z)**8
     table[(j*256+i)*4+c]=255*clamp((a*(2.51*a+.03))/(a*(2.43*a+.59)+.14))**.455
   }
 }
 return table
}
export function softwareRenderer(canvas){
 const ctx=canvas.getContext('2d'),noise=Float32Array.from({length:8192},()=>Math.random()-.5)
 let w,h,rgba,img,zbuf,sc,cx,cy
 function resize(a,b){
  canvas.width=w=a;canvas.height=h=b
  img=ctx.createImageData(w,h);rgba=img.data;zbuf=new Float32Array(w*h)
 }
 function draw(o){
  const g=o.geometry,e=o.matrixWorld.elements,idx=g.index?.array,m=o.material.userData
  const glass=o.material.uniforms.bright.value>2,uv=g.attributes.uv.array
  const lut=m.table??=metalLut(o.material)
  const pos=g.attributes.position.array,nor=g.attributes.normal.array
  const a=g.userData.scratch??=new Float32Array(pos.length*2)
  const x0=w/2+e[12]*sc,y0=h/2-e[13]*sc
  let s=1/Math.hypot(e[0],e[1],e[2])
  if(!g.boundingSphere)g.computeBoundingSphere()
  const sphere=g.boundingSphere
  let px=x0+sc*(e[0]*sphere.center.x+e[4]*sphere.center.y+e[8]*sphere.center.z)
  let py=y0-sc*(e[1]*sphere.center.x+e[5]*sphere.center.y+e[9]*sphere.center.z)
  let r=sphere.radius*sc/s
  if(r<.84||px+r<0||px-r>=w||py+r<0||py-r>=h)return
  for(let i=0,j=0;i<pos.length;i+=3){
   let x=pos[i],y=pos[i+1],z=pos[i+2]
   a[j++]=x0+sc*(e[0]*x+e[4]*y+e[8]*z)
   a[j++]=y0-sc*(e[1]*x+e[5]*y+e[9]*z)
   a[j++]=e[2]*x+e[6]*y+e[10]*z+e[14]
   x=nor[i];y=nor[i+1];z=nor[i+2]
   a[j++]=(e[0]*x+e[4]*y+e[8]*z)*s
   a[j++]=(e[1]*x+e[5]*y+e[9]*z)*s
   a[j++]=(e[2]*x+e[6]*y+e[10]*z)*s
  }
  const len=idx?idx.length:pos.length/3
  for(let i=0;i<len;i+=3){
   const u=6*(idx?idx[i]:i),v=6*(idx?idx[i+1]:i+1),b=6*(idx?idx[i+2]:i+2)
   const ax=a[u],ay=a[u+1],bx=a[v],by=a[v+1],cx1=a[b],cy1=a[b+1]
   const dx=bx-ax,dy=by-ay,rx=cx1-ax,ry=cy1-ay,det=dx*ry-dy*rx
   if(det>=-.004)continue
   const sx=Math.max(0,Math.ceil(Math.min(ax,bx,cx1))),ex=Math.min(w-1,Math.floor(Math.max(ax,bx,cx1)))
   const sy=Math.max(0,Math.ceil(Math.min(ay,by,cy1))),ey=Math.min(h-1,Math.floor(Math.max(ay,by,cy1)))
   if(sx>ex||sy>ey)continue
   const ds=ry/det,dt=-dy/det
   for(let y=sy;y<=ey;y++){
    let l=(sx-ax)*ds-(y-ay)*rx/det,t=(sx-ax)*dt+(y-ay)*dx/det
    for(let x=sx;x<=ex;x++,l+=ds,t+=dt){
     let f=1-l-t
     if(f<0||t<0||l<0)continue
     let k=y*w+x,z=a[u+2]*f+a[v+2]*l+a[b+2]*t
     if(z<zbuf[k])continue
     zbuf[k]=z
     const nx=a[u+3]*f+a[v+3]*l+a[b+3]*t+.073*(x-cx)/sc
     const ny=a[u+4]*f+a[v+4]*l+a[b+4]*t-.073*(y-cy)/sc
     const j=(Math.max(0,Math.min(255,128+126*nx))|0)+(Math.max(0,Math.min(255,128+126*ny))|0)*256
     let at=k*4,br=.82+noise[k&8191]*.014+.23*z
     for(let c=0;c<3;c++)rgba[at+c]=lut[4*j+c]*br
     if(glass){
       let ux=uv[u/3]*f+uv[v/3]*l+uv[b/3]*t,uy=uv[u/3+1]*f+uv[v/3+1]*l+uv[b/3+1]*t
       let angle=Math.atan2(uy,ux),px=(x-cx)/sc,py=(y-cy)/sc,form=angle+.18*Math.sin(3*px+2*py+2*z)
       let light=(.5+.5*Math.sin(form*44))**5
       let blue=(.5+.5*Math.cos(px*4+py*3+angle*2))**6
       let gold=(.5+.5*Math.cos(3.6*px-4.7*py+angle*2))**9
       let a=.5+.5*Math.sin(5*form+px*1.3),e=.5+.5*Math.cos(form*3+py*2)
       let shine=(.72+z*.41)*(.35+.65*e+a**4*.86+.34*light)
       rgba[at]=rgba[at]*.76+(99+gold*72-blue*65)*shine
       rgba[at+1]=rgba[at+1]*.7+(40+blue*124+gold*48+20*a)*shine
       rgba[at+2]=rgba[at+2]*.66+(162+blue*62-gold*79)*shine
     }
     rgba[at+3]=255
    }
   }
  }
 }
 function render(scene,cam,x,y){
   scene.updateMatrixWorld();sc=w/(cam.right-cam.left);cx=w/2+x*sc;cy=h/2-y*sc
   zbuf.fill(-1000);rgba.fill(0)
   scene.traverseVisible(o=>{if(o.isMesh)draw(o)})
   ctx.putImageData(img,0,0)
 }
 return {software:true,render,resize}
}
