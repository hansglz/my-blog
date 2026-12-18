import {airflow} from './airflow.js'
const $=id=>document.getElementById(id),canvas=$('car'),ctx=canvas.getContext('2d'),clamp=(n,l,h)=>Math.max(l,Math.min(n,h))
const colors=[[55,45,170],[24,81,234],[24,170,254],[26,221,202],[206,235,201],[255,210,85],[255,115,43],[222,42,65]]
const ramp=Array.from({length:2201},(_,i)=>{const t=i*7/2200,k=Math.min(6,t|0);return colors[k].map((v,j)=>Math.round(v+(colors[k+1][j]-v)*(t-k)))})
const names={shell:'Body',plenum:'Closed hood',outletbay:'Vented hood',front:'Front wheels',rear:'Rear wheels',duck:'Duckbill',dive:'Dive planes',diffuser:'Rear diffuser',covers:'Rear covers',tunnel:'Tunnel panels',blade:'Splitter',dam:'Dam & rods',spats:'Spats',fences:'Endplates',sides:'Side splitters',he:'HE wing',bottom:'UCW bottom',swan:'UCW swan',matched:'UCW raised',adro:'ADRO',louver:'Louver fins'}
const wing=['he','bottom','swan','matched','adro'],body=['shell','plenum','outletbay']
export async function viewer(data,select){
 const air=airflow($('wind'))
 let modelMeshes=[],mode='model',focus='',meshes=[],cache=new Map(),request=0,depth,labels,cp,screen,frame,drag,az,el,zoom,x0,z0
 const read=async k=>{let r=await fetch('fields/'+k+'.bin');if(!r.ok)throw Error('Could not load '+k);return r.arrayBuffer()}
 function parse(buf,desc,pressure){
  return Object.entries(desc).map(([name,[offset,n,t,flip]])=>{
   let d=pressure?3:6,stride=pressure?4:3
   const v=new Int16Array(buf,offset,n*d),i=new Uint16Array(buf,offset+2*v.length,t*stride),pos=new Float32Array(n*d)
   for(let k=0;k<n;k++){
    let h=k*d
    pos[h]=(v[h]<-12000?v[h]+65536:v[h])/1e4
    pos[h+1]=v[h+1]/1e4;pos[h+2]=v[h+2]/1e4
    if(!pressure)for(let j=3;j<6;j++)pos[h+j]=v[h+j]/32767
   }
   return {name,n,t,pos,i,d,stride,p:pressure,both:flip||pressure,tmp:new Float32Array(n*4)}
  })
 }
 const model=parse(await read('parts'),data.pieces,false)
 function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
 function reset(){
  az=.43;el=.23;zoom=1;x0=2.13;z0=.61
  queue()
 }
 function draw(){
  if(canvas.hidden||!meshes.length||!canvas.clientWidth)return
  const pixel=Math.min(drag?1:2.05,Math.sqrt((drag?275000:1570000)/canvas.clientWidth/canvas.clientHeight))
  const W=Math.round(canvas.clientWidth*pixel),H=Math.round(canvas.clientHeight*pixel)
  if(W!==canvas.width||H!==canvas.height||!screen){
   canvas.width=W;canvas.height=H;screen=ctx.createImageData(W,H)
   depth=new Float32Array(W*H);cp=new Float32Array(W*H);labels=new Uint8Array(W*H)
  }
  const pixels=screen.data;pixels.fill(0);depth.fill(-1e6);labels.fill(0)
  let a=Math.cos(az),b=Math.sin(az),c=Math.cos(el),s=Math.sin(el)
  let w=3.96*Math.abs(a)+1.55*Math.abs(b)+.39,h=(.96*c+Math.abs(s)*(3.65*Math.abs(b)+1.46*Math.abs(a))+.48)
  let sc=zoom*Math.min(.943*W/w,.946*H/h)
  for(let m=0;m<meshes.length;m++){
   let {name,n,t,pos,i,d,stride,p,both,tmp}=meshes[m]
   let tire=name==='front'||name==='rear',shell=body.includes(name),highlight=focus&&(focus===name||(focus==='shell'&&shell))
   let col=highlight?[255,238,112]:shell?[172,197,224]:tire?[57,70,88]:wing.includes(name)?[255,162,64]:name==='duck'?[255,211,121]:[57,240,207]
   let opacity=!p&&focus&&!highlight?.68:1
   for(let sign=1;sign>=(both?-1:1);sign-=2){
    for(let j=0;j<n;j++){
     let k=j*d,q=j*4,x=pos[k]-x0,y=sign*pos[k+1],z=pos[k+2]-z0,hor=x*b+y*a
     tmp[q]=W*.5+sc*(x*a-y*b);tmp[q+1]=H*.519-sc*(z*c-hor*s);tmp[q+2]=hor*c+z*s
     if(p)continue
     let nx=pos[k+3],ny=pos[k+4]*sign,nz=pos[k+5],eye=nx*b*c+ny*a*c+nz*s
     let sun=Math.max(0,-nx*.44+ny*.48+nz*.76),bounce=Math.max(0,nx*.71-ny*.45+nz*.41)
     let r=2*eye*nz-s, spec=Math.max(0,1-Math.abs(r-.35)*6)**2
     let base=.41+.28*nz+.33*sun+.17*bounce+.24*spec+.2*(1-Math.abs(eye))**3
     if(shell)base*=.65+.35*clamp((pos[k+2]-.05)*2,0,1)
     if(el<0)base+=Math.max(0,-nz)*Math.min(.53,-el*.55)*(shell?.67:1)
     if(tire)base=.54+sun*.31
     tmp[q+3]=highlight?1.06:Math.max(.24,base)
    }
    for(let j=0;j<t*stride;j+=stride){
     let A=i[j]*4,B=i[j+1]*4,C=i[j+2]*4,ax=tmp[A],ay=tmp[A+1],bx=tmp[B],by=tmp[B+1],cx=tmp[C],cy=tmp[C+1]
     let l=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),r=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)))
     let lo=Math.max(0,Math.ceil(Math.min(ay,by,cy))),hi=Math.min(H-1,Math.floor(Math.max(ay,by,cy)))
     if(l>r||lo>hi)continue
     let ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,det=ux*vy-vx*uy
     if(Math.abs(det)<.0001)continue
     let xx=vy/det,xy=-vx/det,yx=-uy/det,yy=ux/det
     let az0=tmp[A+2],dz=tmp[B+2]-az0,ez=tmp[C+2]-az0,shine=tmp[A+3],du=tmp[B+3]-shine,dv=tmp[C+3]-shine
     let press=p?(i[j+3]<<16>>16)/4000:0
     let rgb=p?ramp[clamp(Math.round(press*1000+1200),0,2200)]:col

     for(let y=lo;y<=hi;y++){
      let u=(l-ax)*xx+(y-ay)*xy,v=(l-ax)*yx+(y-ay)*yy
      for(let x=l,idx=l+y*W;x<=r;x++,idx++,u+=xx,v+=yx){
       if(u<-.00005||v<-.00005||u+v>1.00005)continue
       const z=az0+u*dz+v*ez
       if(z<=depth[idx])continue
       depth[idx]=z;labels[idx]=m+1;cp[idx]=press
       let light=opacity*(p?1:shine+du*u+dv*v),off=idx*4
       if(!p&&tire){
        const px=(x-W*.5)/sc,up=(H*.519-y)/sc
        const mx=px*a+(z*c-up*s)*b+x0-(name==='front'?.855:3.43),mz=z*s+up*c+z0-.305
        const d2=mx*mx+mz*mz
        if(d2<.05){light=opacity*(d2>.046||d2<.002?2.25:d2<.026?1.13:.72)}
       }
       pixels[off]=rgb[0]*light;pixels[off+1]=rgb[1]*light;pixels[off+2]=rgb[2]*light;pixels[off+3]=255
      }
     }
    }
   }
  }
  if(mode==='pressure'&&focus&&!drag){
   for(let idx=W+1;idx<W*(H-1)-1;idx++){
    let id=labels[idx]
    if(!id||meshes[id-1].name!==focus)continue
    if(labels[idx-W]!==id||labels[idx+W]!==id||labels[idx-1]!==id||labels[idx+1]!==id){
     pixels[4*idx]=pixels[4*idx+1]=pixels[4*idx+2]=255
    }
   }
  }
  if(mode==='model'&&!drag){
   for(let idx=5*W+5;idx<W*(H-5)-5;idx++){
    if(!labels[idx])continue
    let z=depth[idx]+.018,occ=(depth[idx-5]>z)+(depth[idx+5]>z)+(depth[idx-5*W]>z)+(depth[idx+5*W]>z)
    if(!occ)continue
    let gain=1-.105*occ
    pixels[4*idx]*=gain;pixels[4*idx+1]*=gain;pixels[4*idx+2]*=gain
   }
  }
  ctx.putImageData(screen,0,0)
  air.project(modelMeshes,{W,H,sc,a,b,c,s,x0,z0,depth})
 }
 function hit(e){
  if(!labels||canvas.hidden)return
  const rect=canvas.getBoundingClientRect(),j=Math.floor((e.clientX-rect.left)*canvas.width/rect.width)+Math.floor((e.clientY-rect.top)*canvas.height/rect.height)*canvas.width
  let m=meshes[labels[j]-1]
  if(!m)return
  return [body.includes(m.name)?'shell':m.name,names[m.name]+(m.p?'  ·  Cp '+cp[j].toFixed(3):'')]
 }
 canvas.onpointerdown=e=>{if(drag)return;drag={x:e.clientX,y:e.clientY,az,el,id:e.pointerId,moved:false};canvas.setPointerCapture(e.pointerId);$('probe').hidden=true}
 canvas.onpointermove=e=>{
  if(!drag){
   let t=hit(e);$('probe').hidden=!t;if(t)$('probe').textContent=t[1];return
  }
  if(e.pointerId!==drag.id)return
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<4)return
  drag.moved=true;az=drag.az-dx*.009;el=clamp(drag.el+dy*.008,-1.565,1.565);queue()
 }
 canvas.onpointerleave=()=>{$('probe').hidden=true}
 canvas.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return
  if(!drag.moved){let target=hit(e);if(target){select(target[0]);$('probe').textContent=target[1];$('probe').hidden=false}}
  drag=null;queue()
 }
 canvas.onpointercancel=()=>{drag=null;queue()}
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-.001*e.deltaY),.5,5);queue()}
 canvas.onkeydown=e=>{
  let f={ArrowLeft:()=>az-=.14,ArrowRight:()=>az+=.14,ArrowUp:()=>el+=.1,ArrowDown:()=>el-=.1,'+':()=>zoom*=1.2,'-':()=>zoom/=1.2}[e.key]
  if(f){e.preventDefault();f();el=clamp(el,-1.565,1.565);zoom=clamp(zoom,.5,5);queue()}
 }
 $('plus').onclick=()=>{zoom=clamp(zoom*1.25,.5,5);queue()}
 $('minus').onclick=()=>{zoom=clamp(zoom/1.25,.5,5);queue()}
 $('reset').onclick=reset
 $('full').onclick=()=>{let expand=document.querySelector('.view').classList.toggle('big');$('full').title=expand?'Exit expanded view':'Expand viewer';$('full').setAttribute('aria-label',$('full').title)}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.big'))$('full').click()})
 new ResizeObserver(queue).observe(canvas)
 reset()
 return {speed:air.speed,focus:k=>{focus=k;queue()},async set(k,style){
  let version=++request
  air.clear();mode=style;let info=data.lab[k];$('probe').hidden=true;focus=''
  if(style==='model'||style==='pressure'){
   const vent=k==='finevented'||info.hood==='open'
   const bay=k==='fineclosed'||info.hood==='closed'
   let active=[vent?'outletbay':bay?'plenum':'shell','front','rear',...info.parts]
   if(info.duck)active.push('duck')
   if(vent)active.push('louver')
   const next=model.filter(m=>active.includes(m.name))
   if(next.length!==modelMeshes.length||next.some((m,i)=>m!==modelMeshes[i]))modelMeshes=next
  }
  if(style==='model')meshes=modelMeshes
  else if(style==='pressure'){
   if(!cache.has(k)){
    meshes=[];ctx.clearRect(0,0,canvas.width,canvas.height);$('loading').hidden=false;$('loading').textContent='Reading surface pressures…'
    try{let buf=await read(k);if(version!==request)return
     if(cache.size>2)cache.delete(cache.keys().next().value)
     cache.set(k,parse(buf,info.wall,true))
    }catch(e){if(version===request)$('loading').textContent='Pressure file unavailable. Select Pressure to retry.';return}
   }
   meshes=cache.get(k)
  }else meshes=[]
  $('loading').hidden=true;queue()
 }}
}
export {names}
