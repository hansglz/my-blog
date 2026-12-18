// Illustrative 2D streamfunction sections. These paths never feed the load model.
// Intersect triangles with a vertical plane and close the outer body envelope.
const nx=168,nz=72,step=.045,origin=-1.6
function section(meshes,y){
  const hull=new Map(),foil=new Map()
  for(const mesh of meshes){
    const {name,pos,i,d,stride,both}=mesh
    if(name==='front'||name==='rear')continue
    const target=['adro','he','bottom','matched','swan'].includes(name)?foil:hull
    const plane=both?Math.abs(y):y
    for(let k=0;k<i.length;k+=stride){
      let left=Infinity,right=-Infinity,zl,zr
      for(let e=0;e<3;e++){
        const a=i[k+e]*d,b=i[k+(e+1)%3]*d
        if((pos[a+1]>plane)===(pos[b+1]>plane))continue
        const t=(plane-pos[a+1])/(pos[b+1]-pos[a+1])
        const x=(pos[a]+t*(pos[b]-pos[a])-origin)/step
        const z=(pos[a+2]+t*(pos[b+2]-pos[a+2]))/step
        if(x<left){left=x;zl=z}
        if(x>right){right=x;zr=z}
      }
      for(let x=Math.round(left);x<=Math.round(right);x++){
        const z=zl+(zr-zl)*Math.min(1,Math.max(0,(x-left)/(right-left||1)))
        const range=target.get(x)||[nz,0]
        range[0]=Math.min(range[0],z)
        range[1]=Math.max(range[1],z)
        target.set(x,range)
      }
    }
  }
  const psi=Float32Array.from({length:nx*nz},(_,i)=>Math.floor(i/nx))
  const solid=new Uint8Array(psi.length)
  function mask(profile,value){
    for(const [x,[min,max]] of profile){
      for(let j=Math.max(1,Math.floor(min));j<=Math.min(nz-2,Math.ceil(max));j++){
        solid[x+j*nx]=1
        psi[x+j*nx]=value
      }
    }
  }
  // Relax Laplace's equation with uniform outer flow. The assumed split
  // between floor and roof flow is fixed, not inferred from pressure.
  function relax(n){
    for(let pass=0;pass<n;pass++)for(let z=1;z<nz-1;z++){
      for(let i=z*nx+1;i<(z+1)*nx-1;i++){
        if(!solid[i])psi[i]+=.465*(psi[i-1]+psi[i+1]+psi[i-nx]+psi[i+nx]-4*psi[i])
      }
    }
  }
  mask(hull,3.3)
  relax(78)
  if(foil.size){
    let total=0
    for(const [x,[lo,hi]] of foil)total+=psi[x+nx*Math.round((lo+hi)*.5)]
    mask(foil,total/foil.size)
    relax(48)
  }
  const lines=[]
  for(const level of [1,2.45,4.6,7.5,11,15,20,26,33,41]){
    const line=[]
    let time=0
    for(let x=0;x<nx;x++){
      let z=1
      while(z<nz-1&&psi[x+nx*z]<level)z++
      const p=x+nx*z,u=Math.max(.16,psi[p]-psi[p-nx])
      time+=step/Math.min(2.6,u)
      line.push([origin+x*step,y,(z-1+(level-psi[p-nx])/u)*step,time])
    }
    lines.push(line)
  }
  return lines
}

export function airflow(canvas){
  const ctx=canvas.getContext('2d')
  const toggle=document.getElementById('air'), play=document.getElementById('playAir')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  let enabled=true,playing=!reduce,visible=true,clock=0,last=0,frame=0,speed=1
  let geometry=null,lines=[],projection=null
  function paint(now){
    frame=0
    if(!visible||!projection||!enabled||document.hidden)return
    if(playing){
      clock+=Math.min(80,now-last)*.001*speed
      frame=requestAnimationFrame(paint)
    }
    last=now
    const {W,H,sc,a,b,c,s,x0,z0,depth}=projection
    ctx.clearRect(0,0,W,H)
    ctx.lineCap='round'
    const scale=W/(canvas.clientWidth||W)
    // Sample the existing z-buffer so hidden streaks stay behind the car.
    for(let layer=0;layer<3;layer++){
      ctx.beginPath()
      for(let j=0;j<lines.length;j++){
        const line=lines[j]
        let down=false
        for(let i=0;i<line.length;i++){
          const [X,y,Z,t]=line[i]
          const phase=(t+j*.417-clock%1.18+1.18)%1.18
          if(layer&&(phase>.32||layer===2&&phase<.22)){down=false;continue}
          const x=X-x0,z=Z-z0,h=x*b+y*a
          const u=W*.5+sc*(x*a-y*b),v=H*.519-sc*(z*c-h*s)
          if(u<0||u>=W||v<0||v>=H||depth[(v|0)*W+(u|0)]>h*c+z*s){down=false;continue}
          if(down)ctx.lineTo(u,v)
          else ctx.moveTo(u,v)
          down=true
        }
      }
      ctx.lineWidth=scale*[.8,1.35,1.85][layer]
      ctx.strokeStyle=['#86dfff36','#72dfed98','#dcffffea'][layer]
      ctx.stroke()
    }
  }
  function update(){
    cancelAnimationFrame(frame)
    canvas.hidden=!enabled||!projection
    play.disabled=!enabled
    toggle.setAttribute('aria-pressed',enabled)
    play.textContent=playing?'Pause':'Play'
    play.setAttribute('aria-label',play.textContent+' airflow')
    if(!canvas.hidden&&visible)frame=requestAnimationFrame(paint)
  }
  toggle.onclick=()=>{enabled=!enabled;update()}
  play.onclick=()=>{playing=!playing;update()}
  document.addEventListener('visibilitychange',update)
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;update()}).observe(canvas.parentNode)
  update()
  return {
    clear(){projection=null;update()},
    speed(mph){speed=mph/100},
    project(model,view){
      if(model!==geometry){
        geometry=model
        lines=[-.56,-.28,0,.28,.56].flatMap(y=>section(model,y))
      }
      projection=view
      if(canvas.width!==view.W||canvas.height!==view.H){canvas.width=view.W;canvas.height=view.H}
      update()
    }
  }
}
