import {fieldColors} from './swan3d.js'
const $=s=>document.getElementById(s), cache={}
const plot=$('cutPlot'),canvas=$('cellsPlot')
const field={pressure:fieldColors('pressure'),velocity:fieldColors('velocity')}
const path=arr=>'M'+arr.map(v=>v.join(',')).join('L')+'Z'
const num=x=>Math.round(x).toLocaleString('en-US')
const U=(s,v)=>num(s.mph*v*(s.unit==='mph'?1:1.609344))+' '+s.unit
let prev='',sample
export async function section(S,id,meta,read,isCurrent){
  const key=[id,S.plot,S.vectors].join('/')
  const profile=await (cache.profile??=read('profile.json','json'))
  if(!isCurrent())return
  const d=profile[S.gap],Q=meta[id].passage
  const isOutline=S.plot==='outline',on=S.split
  const cut=isOutline?null:await (cache[id]??=read(id+'-cut.json','json'))
  if(!isCurrent())return
  const crest=d.x-3800,b=1250-d.z,t=b-d.clearance
  $('cutstat').innerHTML=Q?'<b>'+d.min2d.toFixed(1)+' mm</b> shortest gap<br><b>'+Q.cells+'</b> cells across opening':'<b>Wing only</b><br>Dashed lip for reference'
  if(prev===key)return
  prev=key;sample=null
  const ratio=3
  canvas.width=606*ratio;canvas.height=341*ratio
  const ctx=canvas.getContext('2d')
  ctx.scale(ratio,ratio)
  if(isOutline){
    ctx.lineWidth=.6;ctx.strokeStyle='#283d51'
    ctx.beginPath()
    for(let i=0;i<=600;i+=25){ctx.moveTo(i,0);ctx.lineTo(i,341);ctx.moveTo(0,i);ctx.lineTo(606,i)}
    ctx.stroke()
  }else{
    const color=field[S.plot],occ=new Set()
    const regions=[]
    const arrows=new Path2D()
    for(const row of cut.cells){
      const [cp,xu,zu]=row
      let x=0,y=0
      const p=new Path2D()
      for(let j=3;j<row.length;j+=2){p[j===3?'moveTo':'lineTo'](row[j],row[j+1]);x+=row[j];y+=row[j+1]}
      p.closePath()
      x*=2/(row.length-3);y*=2/(row.length-3)
      if(x< -30||x>640||y< -30||y>385)continue
      const length=Math.hypot(xu,zu)
      regions.push([x,y,p,cp,length])
      ctx.fillStyle=ctx.strokeStyle=color(S.plot==='pressure'?cp:length)
      ctx.lineWidth=.45;ctx.fill(p);ctx.stroke(p)
      const bin=Math.floor(x/25)+','+Math.floor(y/20)
      if(!S.vectors||length<.10||occ.has(bin))continue
      if(Math.abs(x%25-12.5)>6||Math.abs(y%20-10)>5.5)continue
      occ.add(bin)
      const a=xu*6.5,c=-zu*6.5,m=3.1/length,dx=-xu*m,dy=zu*m
      arrows.moveTo(x-a,y-c);arrows.lineTo(x+a,y+c)
      arrows.lineTo(x+a+dx-dy*.54,y+c+dy+dx*.54)
      arrows.moveTo(x+a,y+c);arrows.lineTo(x+a+dx+dy*.54,y+c+dy-dx*.54)
    }
    ctx.lineJoin='round';ctx.lineCap='round'
    ctx.lineWidth=1.9;ctx.strokeStyle='rgba(0,15,36,.40)';ctx.stroke(arrows)
    ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.82)';ctx.stroke(arrows)
    sample=(x,y)=>regions.find(([a,b,p])=>Math.abs(x-a)<35&&Math.abs(y-b)<35&&ctx.isPointInPath(p,x*ratio,y*ratio))
  }
  const tag=(x,y,w,label,fill='#fff',px=16)=>`<g transform="translate(${x},${y})"><rect x="${-w/2}" width="${w}" y="-15" height="30" rx="6" fill="#091625" fill-opacity=".94"/><text fill="${fill}" y="5" font-size="${px}" text-anchor="middle">${label}</text></g>`
  const dim=(x,y1,y2)=>`<path d="M${x} ${y1}V${y2}M${x-7} ${y1}h14M${x-7} ${y2}h14" stroke="#071622" stroke-width="4"/><path d="M${x} ${y1}V${y2}M${x-7} ${y1}h14M${x-7} ${y2}h14" stroke="#fff" stroke-width="1.7"/><path d="M${x} ${y1}l-4 9h8zM${x} ${y2}l-4 -9h8z" fill="#fff" stroke="#071622" stroke-width=".7"/>`
  const leader=v=>'<path d="'+v+'" fill="none" stroke="#0a182b" stroke-width="3.1"/><path d="'+v+'" fill="none" stroke="#eaf2ff" stroke-width="1.5"/>'
  const yLE=d.blade.find(a=>a[0]===254)?.[1]??t-10
  const lipColor='#72f6d7'
  plot.innerHTML=`
  <g stroke-linejoin="round" stroke-width="1.6">
    <path d="${path(d.shell)}" fill="#28394e" stroke="#aec2d9"/>
    <path d="${path(d.lip)}" fill="${on?'#19695f':'none'}" stroke="${lipColor}" ${on?'':'stroke-dasharray="5 4"'}/>
    <path d="${path(d.blade)}" fill="#152137" stroke="#f2f7ff"/>
  </g>
  ${leader('M254 '+yLE+'h-20l-29 -28H151')}
  ${tag(102,yLE-28,124,'AT-R1 section')}
  ${leader('M363 231l45 33H463')}${tag(507,264,on?110:148,on?'Duckbill':'Lip removed',lipColor)}
  ${on?dim(crest,t,b)+tag(crest+56,(t+b)/2,90,S.gap+' mm','#fff',19):''}
  <g fill="#e0e8f6" font-size="15">
   <text x="24" y="307">Trunk</text>
   <path d="M120 310v-8m0 4h100m0-4v8" stroke="#e0e8f6" stroke-width="1.7"/><text x="170" y="327" text-anchor="middle">100 mm</text>
  </g>
  ${tag(514,26,148,'Centerline  •  XZ','#cfe2ff',15)}`
}
export function stats(S,m){
  const p=m?.passage
  if(!p||!S.split)return
  if(S.plot!=='outline')$('cutstat').innerHTML='<b>'+U(S,p.mean)+'</b> mean speed<br><b>'+p.cells+'</b> cells in gap'
}
export function bindProbe(S){
  const target=$('cut')
  const inspect=e=>{
    const t=$('probe')
    if(!sample){t.hidden=true;return}
    const box=target.getBoundingClientRect()
    const row=sample(606*(e.clientX-box.left)/box.width,341*(e.clientY-box.top)/box.height)
    if(!row){t.hidden=true;return}
    t.hidden=false;t.textContent='Cₚ '+row[3].toFixed(2)+'  ·  '+U(S,row[4])
    const st=$('stage').getBoundingClientRect()
    t.style.left=Math.max(4,Math.min(st.width-t.offsetWidth-5,e.clientX-st.left+12))+'px'
    t.style.top=Math.max(6,e.clientY-st.top-46)+'px'
  }
  target.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')inspect(e)})
  target.addEventListener('pointerup',inspect)
  target.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')$('probe').hidden=true})
}
