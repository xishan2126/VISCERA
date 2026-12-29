import * as T from './lib/three.module.min.js'
const PI=Math.PI,tau=PI*2,S=Math.sin,C=Math.cos
const V=T.Vector3
export const vert=`
varying vec3 P,N;
varying vec2 stream;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 P=p.xyz+vec3(0.,0.,8.);
 stream=uv;
 N=normalMatrix*normal;
 gl_Position=projectionMatrix*p;
}`
export const frag=`
varying vec3 P,N;
varying vec2 stream;
uniform float time,treble;
uniform vec3 tint;
uniform float bright;
float rect(vec2 p,vec2 size,float k){
 vec2 q=abs(p)-size;
 float d=length(max(q,0.))+min(max(q.x,q.y),0.);
 return 1.-smoothstep(-k,k,d);
}
vec3 lightRoom(vec3 r,vec3 p){
 vec2 u=r.xy+.212*p.xy;
 vec2 a=mat2(.91,-.415,.415,.91)*u;
 vec2 b=mat2(.81,.586,-.586,.81)*u;
 float front=smoothstep(-.12,.11,r.z);
 float back=1.-front;
 vec3 c=vec3(.004,.0045,.006);
 c+=vec3(.48,.54,.65)*pow(max(0.,r.y),5.);
 c+=vec3(.16,.166,.197)*pow(max(0.,-r.y),8.);
 c+=front*vec3(4.5,4.55,4.7)*rect(a-vec2(-.1,.57),vec2(.97,.145),.037);
 c+=front*vec3(.36,.38,.45)*rect(a-vec2(-.1,.34),vec2(.88,.06),.09);
 c+=front*vec3(3.1,3.2,3.5)*rect(a-vec2(-.15,.216),vec2(.61,.014),.017);
 c+=front*vec3(1.4,1.52,1.7)*rect(b-vec2(-.766,-.03),vec2(.066,.59),.035);
 c+=front*vec3(.62,.72,.88)*rect(b-vec2(.881,-.14),vec2(.037,.7),.028);
 c+=back*vec3(1.85,1.94,2.)*rect(vec2(a.x,r.z)+vec2(.2,.62),vec2(.75,.098),.043);
 c+=back*vec3(.62,.58,.72)*rect(vec2(b.y,r.z)+vec2(.17,.36),vec2(.58,.049),.039);
 c+=back*vec3(1.55)*smoothstep(.79,.97,-r.z);
 c+=tint*(.8*rect(vec2(r.x+.28*p.x,r.z)+vec2(.48,.26),vec2(.117,.55),.126)+.6*front*rect(b-vec2(.487,-.18),vec2(.026,.67),.052));
 return c;
}
void main(){
 vec3 v=normalize(vec3(-.093*P.xy,1.));
 vec3 n=normalize(N);
 if(!gl_FrontFacing)n=-n;
 float phase=dot(P,vec3(3.,6.,-4.))+1.42*sin(P.x*4.-time*.37)+time*.6;
 float az=atan(stream.y,stream.x);
 float bands=az+.13*sin(phase*.6)+.111*sin(P.x*3.+time*.56)+.084*sin(az*3.+time*.66);
 float stripe=sin(44.*bands+sin(13.*bands+phase*.22)*1.1+time);
 float line=pow(.5+.5*stripe,5.)*(1.-smoothstep(.04,.24,fwidth(bands)));
 float veil=.5+.5*cos(bands*5.+P.y*1.4-time*.3);
 float glow=.5+.5*cos(bands*3.+phase*.4-time*.82);
 n=normalize(n+(.014+.019*treble)*sin(phase*2.)*vec3(.7,.3,.7)+.005*sin(phase*4.17));
 vec3 r=reflect(-v,n);
 float facing=clamp(dot(n,v),0.,1.);
 float f=pow(1.-facing,3.);
 vec3 e=lightRoom(r,P);
 float cavity=smoothstep(-.86,.71,P.z+.24*dot(n,P));
 vec3 col=(.20+.59*f+.24*bright)*e;
 col+=tint*(.033+.09*f)*pow(.5+.5*sin(phase*.48+facing*11.),3.);
 col+=vec3(.0014,.0015,.0021)+.005*max(0.,n.y);
 col*=.14+1.02*cavity;
 col+=vec3(.38,.39,.43)*pow(1.-facing,8.);
 if(bright>2.){
  float sheen=dot(r,normalize(vec3(.4,.8,.5)));
  vec3 refr=refract(-v,n,.71);
  float arc=sin(phase*.82+bands*2.+refr.x*3.);
  float blue=pow(.5+.5*cos(P.x*4.-P.y*3.+bands*2.+time*.62),5.);
  float gold=pow(.5+.5*cos(3.6*P.x+4.7*P.y+2.*bands-time*.38),9.);
  float sp=pow(veil,6.)*(.16+.84*glow);
  vec3 ink=mix(vec3(.003,.001,.012),vec3(.048,.012,.142),glow*glow);
  vec3 caustic=mix(vec3(.32,.075,.91),vec3(.89,.29,1.26),max(arc,0.));
  caustic=mix(caustic,vec3(.05,.86,1.58),blue);
  caustic=mix(caustic,vec3(1.5,.39,.138),gold);
  float roll=pow(.5+.5*cos(9.*bands+phase*.32),2.);
  vec3 glass=ink+caustic*(.005+.051*roll+sp*(1.22+treble*.43)+(.013+.29*veil)*line);
  glass*=.14+.94*cavity;
  glass+=vec3(.095,.064,.246)*pow(1.-facing,1.6);
  glass+=e*(.041+f*.59)*(.27+1.7*roll)+vec3(.88,.77,1.)*pow(1.-facing,9.);
  glass+=vec3(.89,.71,1.22)*pow(max(0.,sheen),68.);
  glass+=vec3(.39,.34,.59)*pow(.5+.5*sin(r.x*19.+r.y*6.+phase*.7),10.)*pow(1.-facing,2.);
  float flash=pow(.5+.5*sin(phase*.88+az*4.+time*.79),9.);
  glass+=caustic*flash*pow(veil,2.)*.56;
  glass+=vec3(.65,.56,.98)*pow(.5+.5*sin(phase*.47+bands*17.+r.x*5.),8.)*f;
  vec3 ripple=lightRoom(normalize(refr+.32*sin(P.yzx*5.+phase*.2)),P);
  glass+=.032*ripple*pow(1.-facing, .57);
  glass+=vec3(.61,.55,.84)*pow(max(0.,dot(r,normalize(vec3(-.6,.5,.2)))),94.);
  glass+=caustic*(.04+.18*treble)*pow(.5+.5*cos(bands*77.+sin(phase)*2.),5.)*(1.-smoothstep(.03,.16,fwidth(bands)));
  col=glass*vec3(.93,.88,1.02);
 }
 col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.4545)),1.);
}`
// Closed, deforming spine. The normal frame is differentiated from the
// moving surface so twisted sections catch long uninterrupted reflections.
export function sculpture(reduced=false){
 const scene=new T.Scene(),root=new T.Group()
 scene.add(root)
 const uniforms={time:{value:0},treble:{value:0},tint:{value:new T.Vector3(.18,.068,.68)},bright:{value:.28}}
 const material=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms,side:T.DoubleSide})
 let curves=[],beads=[],seed=6521
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 function tube(length,count,kind){
  const geo=new T.BufferGeometry(),pos=new Float32Array(length*count*3),idx=[]
  for(let i=0;i<length;i++)for(let j=0;j<count;j++){
   let a=i*count+j,b=i*count+(j+1)%count,c=((i+1)%length)*count+j,d=((i+1)%length)*count+(j+1)%count
   if(kind<10||i<length-1)idx.push(a,b,c,c,b,d)
  }
  const uv=new Float32Array(length*count*2)
  for(let i=0;i<length*count;i++){uv[i*2]=C(tau*(i%count)/count);uv[i*2+1]=S(tau*(i%count)/count)}
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(pos.length),3).setUsage(T.DynamicDrawUsage))
  let mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;root.add(mesh)
  const lut=Array.from({length:count},(_,j)=>{
    let v=j*tau/count
    return [C(v),S(v),C(3*v),S(3*v),C(2*v),S(2*v),C(5*v),S(5*v),C(9*v),S(9*v)]
  })
  curves.push({geo,pos,length,count,kind,lut,mesh})
 }
 tube(reduced?188:360,reduced?32:72,0)
 for(let j=1;j<=5;j++)tube(reduced?182:436,reduced?8:16,j)
 const plumes=[
  [[1.12,.74,.23],[1.165,1.058,.24],[.985,1.33,.174],[.749,1.145,.076],.18,.044],
  [[1.327,.616,.085],[1.43,.857,.032],[1.73,1.035,.056],[1.625,.833,.07],.134,.035],
  [[1.454,.353,.027],[1.68,.329,.064],[1.621,.704,.05],[1.803,.579,.02],.086,.028],
  [[-1.44,-.203,.26],[-1.74,.022,.46],[-2.093,-.262,.29],[-1.937,-.406,.26],.123,.053],
  [[-.26,.336,-.112],[.04,.494,-.078],[.011,.9,.028],[.287,.794,.01],.062,.024],
  [[-.432,-.772,-.12],[-.377,-1.198,-.08],[-.99,-1.46,-.07],[-.93,-1.109,-.04],.132,.023]
 ]
 plumes.forEach((_,i)=>tube(reduced?30:64,reduced?10:23,10+i))
 let sphere=new T.SphereGeometry(1,reduced?12:28,reduced?10:20)
 const tips=plumes.map(()=>{let m=new T.Mesh(sphere,material);root.add(m);return m})
 for(let j=0;j<55;j++){
  let mesh=new T.Mesh(sphere,material);root.add(mesh)
  beads.push({mesh,a:random()*tau,d:1.04+random()*.59,s:.006+random()**3*.074,f:random()*6.28})
 }
 const A=new V(),B=new V(),p=new V(),q=new V(),tangent=new V(),a=new V(),b=new V()
 // Damped surface waves on a closed loop. Substep at 120 Hz so speed
 // and decay are independent of render frame rate.
 const countWave=128,h=new Float32Array(countWave),velocity=new Float32Array(countWave)
 let remain=0,lastPulse=0,sourceIndex=6
 function propagate(dt,pulse){
  remain+=Math.min(dt,.1)
  if(pulse>lastPulse+.018){
    if(lastPulse<.27)sourceIndex=(sourceIndex+37)%countWave
    for(let j=-11;j<=11;j++){
     const push=(pulse-lastPulse)*Math.exp(-j*j/29)*2.12
     velocity[(sourceIndex+countWave+j)%countWave]+=push
     velocity[(sourceIndex+64+j)%countWave]-=push*.84
    }
  }
  lastPulse=pulse
  while(remain>=1/120){
   for(let j=0;j<countWave;j++){
     const laplace=h[(j+1)%countWave]+h[(j+countWave-1)%countWave]-2*h[j]
     velocity[j]+=(laplace*2120-h[j]*112-velocity[j]*4.8)/120
   }
   for(let j=0;j<countWave;j++)h[j]+=velocity[j]/120
   remain-=1/120
  }
 }
 function update(t,bass,mid,high,twist,mode,dt=1/60,pulse=0){
  propagate(dt,pulse)
  uniforms.time.value=t;uniforms.treble.value=high
  const k=.39*t,offset=.37*S(.42*t)
  function path(u,out){
   const angle=u*2+.21*S(3*u+k)+offset
   let r=.665+.237*C(3*u+.22*S(k))+.089*S(5*u-.61*t)+.085*mid*S(u*7+k)
   out.set(C(angle)*r*1.12,S(angle)*r,.397*S(3*u)+.15*C(2*u+k))
   if(mode===1){
    const d=.77+.21*C(5*u+t*.46)+.096*mid*S(9*u-k)
    out.set(C(u)*d,S(u)*d,.46*S(4*u+k)+.16*C(3*u-t*.38))
   }
   if(mode===2){
    const d=.76+.208*S(u*2+.45*t)
    out.set(d*S(2*u),1.02*C(u),.35*C(3*u+k)+.175*S(u*4))
   }
   if(mode===0){
    const w=S(u),c=C(u)
    out.set(1.49*c+.093*S(3*u+k)+.044*mid*C(6*u+t),
      .608*w+.147*c-.122*C(4*u-.27+.66*S(k))-.036+.056*C(5*u+t*.55)+.034*mid*C(7*u-t),
      .224*S(u*3+.84+k)+.176*S(u*2-.63*t))
   }
   return out
  }
  for(let {geo,pos,length,count,kind,lut,mesh} of curves){
   const sprout=kind>=10
   if(sprout){
     mesh.visible=tips[kind-10].visible=mode===0
     if(mode)continue
   }
   let n=0
   for(let i=0;i<length;i++){
    const u=i*tau/length
    if(sprout){
     let [start,one,two,end,base,size]=plumes[kind-10]
     const d=i/(length-1),w=1-d,sw=S(t*.945+kind*1.73),sign=end[1]>0?1:-1
     const dx=(.063*sw+.07*mid)*d,dy=sign*(.042*sw+.085*bass+.038*high)
     const anchor=[.81,.59,.42,3.21,1.74,4.35][kind-10]
     path(anchor,A)
     function coord(z){
       return A.getComponent(z)*w*w*w+3*one[z]*d*w*w+3*two[z]*d*d*w+end[z]*d*d*d
     }
     function dir(z){
       return 3*((one[z]-A.getComponent(z))*w*w+2*(two[z]-one[z])*w*d+(end[z]-two[z])*d*d)
     }
     p.set(coord(0)+dx*d,coord(1)+dy*d,coord(2)+.058*d*sw)
     tangent.set(dir(0)+2*dx,dir(1)+dy,dir(2)+.058*sw).normalize()
     a.set(-tangent.y,tangent.x,0).normalize();b.crossVectors(tangent,a)
     let rad=(base*(.089+.91*w**2.48)+size*.47*d**13)*Math.min(1,d*9+.005)
     for(let j=0;j<count;j++){
      q.copy(p).addScaledVector(a,rad*lut[j][0]).addScaledVector(b,rad*lut[j][1])
      pos[n++]=q.x;pos[n++]=q.y;pos[n++]=q.z
     }
     if(i===length-1){tips[kind-10].position.copy(p);tips[kind-10].scale.setScalar(size*(1+.27*high))}
     continue
    }
    path(u,p)
    const cell=i*countWave/length,cellId=Math.floor(cell)
    const displacement=.12*Math.tanh((h[cellId]+(h[(cellId+1)%countWave]-h[cellId])*(cell-cellId))*7)
    p.y+=displacement*.85
    p.z+=displacement*1.25
    tangent.subVectors(path(u+.001,A),path(u-.001,B)).normalize()
    if(!mode)tangent.set(-1.29*S(u),.723*C(u)+.079*S(4*u+k),.23*C(3*u+k)).normalize()
    a.set(-tangent.y,tangent.x,0).normalize()
    b.crossVectors(tangent,a)
    let wave=3*u-k+.63*S(u*2+t*.3)
    let radius=(.252+.098*C(wave)+.056*S(5*u+t*.64)+.032*S(8*u-k)+.042*mid*C(10*u+t))*(mode===1?1.22:1)
    radius=Math.max(.064,radius)*(1+bass*.305)
    let roll=twist*(2.5*S(u*3+k*.8)+.48*S(u*6-k)+.37*t)+u*3
    let minor=.74+.15*S(4*u+k*.7)
    if(mode===0){
      radius=.306+.098*C(3*u-1.65+.72*S(k))+.053*C(5*u+.12+t*.51)+.057*S(2*u+.66*t)-.095*Math.pow(Math.max(0,C(u-1.76)),16)
      radius=Math.max(.093,radius)*(1+.23*bass+.082*mid*S(6*u+t))
      minor=.843+.16*S(3*u+k)
      roll=twist*(1.16*S(3*u+.57*t)+.38*S(6*u-.38*t)+t*.62)+u*2
    }
    radius*=1+displacement*1.45
    let strand=kind*2.39+roll+.39*C(u*4-kind+t*.53)
    let lift=.89+.66*(.5+.5*C(u*3+kind*3.13+k))**3
    if(mode===0&&kind){
      const theta=kind*1.46+.96*S(2*u+t*.52+kind)
      const extension=.65+.45*C(4*u+kind+k)
      const off=radius*(.36+.83*extension)+.04
      p.addScaledVector(a,off*C(theta)).addScaledVector(b,off*S(theta))
      radius=(.011+.036*extension**2)*(1+high*.47)*(kind>2?.48:1)
    }else if(kind){
      const off=radius*lift+.024+.038*high
      p.addScaledVector(a,off*C(strand)).addScaledVector(b,off*S(strand)*minor)
      radius=(kind<=2?.048:.022)*(.36+.64*(.5+.5*C(wave+kind)))*(1+high*.62)
    }
    let liftTop=(.338+.12*mid)*Math.pow(Math.max(0,C(u-.68-.07*S(t))),90)
    let lip=(.26+.21*high)*Math.pow(Math.max(0,C(u-3.36-.08*S(t))),71)
    const cr=C(roll),sr=S(roll),c2=C(roll+u*2),s2=S(roll+u*2),c5=C(u*4-roll),s5=S(u*4-roll)
    for(let j=0;j<count;j++){
      const l=lut[j]
      const f=radius*(1+.13*(l[2]*cr-l[3]*sr)+.098*(l[5]*c2+l[4]*s2)+(.046+.05*high)*(l[7]*c5+l[6]*s5)+.012*(l[9]*cr+l[8]*sr))
      let x=f*l[0],y=f*l[1]*minor
      if(!mode&&!kind){
        const rim=Math.max(0,-l[0])
        const edge=Math.max(0,.76*l[1]-.65*l[0])
        let v=liftTop*rim**5+lip*edge**6
        x-=v*.83
        y+=v*.28
      }
      q.copy(p).addScaledVector(a,x).addScaledVector(b,y)
      if(mode===0){
       let peak=liftTop*Math.max(0,-l[0])**5
       q.x-=kind?0:peak*peak*2.04
       q.y+=.029*C(q.x*5.1+k)+.024*S(6.*q.z+q.x*5.6+t*.88)
      }
      pos[n++]=q.x;pos[n++]=q.y;pos[n++]=q.z
    }
   }
   geo.attributes.position.needsUpdate=true
   const normal=geo.attributes.normal.array
   for(let i=0;i<length;i++){
    let next=((i+1)%length)*count,prev=((i+length-1)%length)*count
    if(sprout&&i===0)prev=0
    if(sprout&&i===length-1)next=i*count
    for(let j=0;j<count;j++){
      const m=3*(i*count+(j+1)%count),l=3*(i*count+(j+count-1)%count),h=3*(next+j),g=3*(prev+j)
      A.set(pos[m]-pos[l],pos[m+1]-pos[l+1],pos[m+2]-pos[l+2])
      B.set(pos[h]-pos[g],pos[h+1]-pos[g+1],pos[h+2]-pos[g+2])
      A.cross(B).normalize().toArray(normal,3*(i*count+j))
    }
   }
   geo.attributes.normal.needsUpdate=true
  }
  for(let {mesh,a,d,s,f} of beads){
    let v=a+.084*t+.161*S(t*.44+f),r=d+.103*C(t*.55+f)+.136*bass
    mesh.position.set(1.14*r*C(v),r*S(v)*.891,.39*S(f+t*.55))
    mesh.scale.set(s,s*(1.08+.37*S(t+f)+high*.79),s)
    if(!mode){
      const outer=d>1.21
      const dd=outer?1.08+(d-1.2)*.6:.44
      mesh.position.set((1.58*dd+.075*S(t+f)+.068*bass)*C(v),(.916*dd+.062*C(t+f)+.109*bass)*S(v)+.13*C(v),.47*S(3*v+f))
      mesh.scale.multiplyScalar(.72)
    }
    mesh.rotation.z=v-1.57
  }
  if(!mode){
    root.rotation.set(.091*S(k),.109*C(.44*t),.045*S(.38*t))
    root.scale.setScalar(1+bass*.061)
    return
  }
  root.rotation.set(.23+.235*S(.39*t),.33*C(t*.32),.48+.12*t)
  root.scale.setScalar((1+bass*.067)*(mode===0?1:mode===1?.83:.87))
 }
 return {scene,root,uniforms,update}
}
