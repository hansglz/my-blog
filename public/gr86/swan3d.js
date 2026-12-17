import * as T from './vendor/three.module.min.js'
import { OrbitControls } from './vendor/OrbitControls.js'
const $=s=>document.getElementById(s)
const V=(x,y,z)=>new T.Vector3(x,y,z)
const ramps={
  change:[[-.30,'#0933d8'],[-.16,'#2184fd'],[-.055,'#49cbff'],[0,'#dce6ef'],[.055,'#ffbf70'],[.16,'#ff582d'],[.30,'#b91443']],
  pressure:[[-1.2,'#3227bd'],[-.72,'#143afe'],[-.42,'#0078ff'],[-.225,'#00c5ff'],[-.035,'#00e8b6'],[.175,'#94ed53'],[.40,'#ffe945'],[.68,'#ff9425'],[.91,'#ff422a'],[1.0,'#e92139']],
  velocity:[[0,'#121740'],[.36,'#272b90'],[.65,'#284ae4'],[.89,'#158bf1'],[1,'#1bc5d5'],[1.1,'#8ae65a'],[1.2,'#ffe244'],[1.3,'#ff832c'],[1.4,'#ff2848']]
}
function ramp(type){
  let rows=ramps[type].map(([v,c])=>[v,new T.Color(c)])
  return (f,c)=>{
    let j=1
    while(j<rows.length-1 && f>rows[j][0])j++
    const [a,c0]=rows[j-1],[b,c1]=rows[j]
    return c.copy(c0).lerp(c1,T.MathUtils.clamp((f-a)/(b-a),0,1))
  }
}
export function scale(type){
  const r=ramps[type],a=r[0][0],b=r[r.length-1][0]
  return 'linear-gradient(90deg,'+r.map(([f,c])=>c+' '+((f-a)/(b-a)*100).toFixed(2)+'%').join(',')+')'
}
const dcColor=ramp('change'),cpColor=ramp('pressure'),speedColor=ramp('velocity')
const neutral=new T.Color('#a6bfdb'),near=new T.Color('#5acbdb'),far=new T.Color('#ffac51')
function wheel(cx,cy){
  const wheel=new T.Group(),side=Math.sign(cy)
  wheel.position.set(cx,cy,.305)
  wheel.rotation.x=-side*Math.PI/2
  const mat=(color,specular=0x26303e,shininess=33)=>new T.MeshPhongMaterial({color,specular,shininess})
  const rubber=mat(0x141a25,0x0c101b),rim=mat(0x515f74),face=mat(0x121824),lip=mat(0x78899a)
  function part(g,z,m){
    const w=new T.Mesh(g,m)
    w.position.z=z
    wheel.add(w)
    return w
  }
  const disk=(r,d,z,m)=>{
    const mesh=part(new T.CylinderGeometry(r,r,d,72),z,m)
    mesh.rotation.x=Math.PI/2
    return mesh
  }
  const ring=(r,t,z,m)=>part(new T.TorusGeometry(r,t,10,72),z,m)
  disk(.317,.205,0,rubber)
  ring(.305,.011,.096,rubber);ring(.272,.002,.103,rubber)
  disk(.237,.008,.104,face)
  disk(.178,.004,.109,mat(0x343d48))
  disk(.152,.003,.111,mat(0x272c34))
  ring(.226,.008,.112,lip);ring(.216,.003,.113,rim)
  for(let i=0;i<10;i++){
    const a=i*2*Math.PI/10
    const spoke=part(new T.BoxGeometry(.024,.191,.014),.116,rim)
    spoke.rotation.z=a
    spoke.position.set(-Math.sin(a)*.131,Math.cos(a)*.131,.116)
  }
  disk(.060,.013,.119,rim);disk(.030,.009,.131,face)
  for(let i=0;i<5;i++){const a=i*2*Math.PI/5;disk(.007,.006,.128,lip).position.set(.044*Math.cos(a),.044*Math.sin(a),.128)}
  return wheel
}
function floor(){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:'varying vec2 xy; void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
    varying vec2 xy;
    float grid(float m){
      vec2 u=xy/m;
      vec2 dx=max(fwidth(u),vec2(.0001));
      vec2 k=abs(fract(u-.5)-.5)/dx;
      return max(0.,1.-min(k.x,k.y))*(1.-smoothstep(.16,.6,max(dx.x,dx.y)));
    }
    void main(){
      float d=length(xy*vec2(.155,.23));
      float intensity=(grid(.4)*.19+grid(2.)*.11)*exp(-d*d);
      float shadow=exp(-pow(abs(xy.x/2.05),4.)-pow(abs(xy.y/.86),4.));
      vec2 tire=abs(xy)-vec2(1.29,.765);
      float contact=exp(-pow(abs(tire.x)/.5,2.)-pow(abs(tire.y)/.19,2.));
      float dim=clamp(.95*shadow+.81*contact,0.,.98);
      gl_FragColor=vec4(mix(vec3(.33,.48,.65),vec3(.003,.008,.022),dim/(dim+intensity+.0001)),max(dim,intensity));
    }`
  })
  const obj=new T.Mesh(new T.PlaneGeometry(40,28),mat)
  obj.position.set(2.132,0,0);obj.renderOrder=-2
  return obj
}
function lineSet(d,mid){
  const pos=[],phase=[],strength=[]
  const seeds=mid?[0]:[0,2,4,5,7,11,14,16]
  const heights=mid?[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]:[1,3,5,7,8,9,10,11,12,13,14]
  for(const sheet of seeds) for(const h of heights){
    if(!mid && ((sheet===16&&h%3!==0)||(sheet>=11&&sheet<15&&h%2===0)||(sheet===7&&h%2!==0)))continue
    const id=sheet*17+h
    let a=((id*19+21)%83)/17
    const alpha=mid?.85:(sheet===16?.18:sheet>9?.40:.84)
    const push=(i,t)=>{
      pos.push(d[i],d[i+1]-(mid?.025:0),d[i+2])
      phase.push(t);strength.push(alpha)
    }
    for(let j=0;j<420;j++){
      const i=(id*421+j)*4
      if(d[i+7]<0)break
      if(d[i]>7.9)break
      if(d[i]<-2.8)continue
      push(i,a)
      a+=.036/Math.max(.18,d[i+3])
      push(i+4,a)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('phase',new T.Float32BufferAttribute(phase,1))
  geo.setAttribute('opacity',new T.Float32BufferAttribute(strength,1))
  return geo
}
function makeLines(){
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{t:{value:0},mid:{value:0}},
    vertexShader:`attribute float phase; attribute float opacity;
    varying float v; varying float a;
    void main(){
      v=phase;
      a=opacity*smoothstep(-2.7,-.32,position.x)*(1.-smoothstep(4.85,7.67,position.x));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`uniform float t; uniform float mid; varying float v; varying float a;
    void main(){
      float h=fract((v-t)*.56);
      float streak=pow(h,5.0)*(1.-smoothstep(.94,1.,h));
      vec3 color=mix(mix(vec3(.23,.75,1.),vec3(.84,.99,1.),mid),vec3(.89,1.,1.),streak);
      gl_FragColor=vec4(color,clamp(a*(.46+streak*1.26),0.,.98));
    }`
  })
  const obj=new T.LineSegments(new T.BufferGeometry(),mat)
  obj.renderOrder=4
  return obj
}
function makeSlice(data){
  const colors=new Uint8Array(900*360*4),c=new T.Color()
  for(let i=0;i<data.length;i++){
    const v=data[i],x=i%900,z=360-Math.floor(i/900)
    if(v<0)c.setRGB(.038,.067,.102)
    else speedColor(v,c).convertLinearToSRGB()
    const edge=Math.min(1,Math.min(x,899-x)/85,(360-z)/75)
    colors[i*4]=c.r*255;colors[i*4+1]=c.g*255;colors[i*4+2]=c.b*255
    colors[i*4+3]=255*edge
  }
  const tex=new T.DataTexture(colors,900,360,T.RGBAFormat)
  tex.colorSpace=T.SRGBColorSpace;tex.flipY=true;tex.needsUpdate=true
  tex.magFilter=tex.minFilter=T.LinearFilter
  return tex
}
export function fieldColors(key) {
  const f=ramp(key),c=new T.Color()
  return v=>f(v,c).getStyle()
}
export function makeViewer(car){
  const canvas=$('canvas'),probe=$('probe')
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2))
  renderer.domElement.setAttribute('aria-label','GR86 model. Drag to rotate and pinch or scroll to zoom.')
  canvas.appendChild(renderer.domElement)
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,2,-2,.01,100)
  cam.up.set(0,0,1);cam.position.set(-2,-7,3)
  const controls=new OrbitControls(cam,renderer.domElement)
  controls.enableDamping=false;controls.enablePan=false;controls.minZoom=.52;controls.maxZoom=5
  controls.rotateSpeed=.75;controls.zoomSpeed=.84;controls.maxPolarAngle=Math.PI-.01
  const hemi=new T.HemisphereLight(0xe5f2ff,0x9aacdc,1.72)
  scene.add(hemi)
  function light(x,y,z,power,color){
    const li=new T.DirectionalLight(color,power)
    li.position.set(x,y,z);scene.add(li)
  }
  light(-4,-3,7,1.95,0xfffaff);light(2,4,3,1.38,0xcce8ff);light(4,-2,-.6,.52,0xc4d4ff)
  const grid=floor(),paths=makeLines()
  const tires=new T.Group()
  for(const s of [-1,1])tires.add(wheel(.855,s*.76),wheel(3.43,s*.775))
  const slice=new T.Mesh(new T.PlaneGeometry(10,4),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide}))
  slice.position.set(2.5,0,2);slice.rotation.x=Math.PI/2
  scene.add(grid,paths,tires,slice)
  const objs={}
  for(const n of ['shell','wing',car.duck?'duck':'splitter','raw']){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(car[n],3))
    g.setIndex(new T.BufferAttribute(car[n+'Idx'],1))
    g.computeVertexNormals()
    g.setAttribute('color',new T.BufferAttribute(new Float32Array(car[n].length),3))
    const mat=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x232c35,shininess:38})
    const m=new T.Mesh(g,mat)
    m.name=n;scene.add(m);objs[n]=m
  }
  const wings={}
  for(const h of [45,75,115]){
    const g=wings[h]=new T.BufferGeometry(),p=car['w'+h]
    g.setAttribute('position',new T.BufferAttribute(p,3))
    g.setIndex(new T.BufferAttribute(car['w'+h+'Idx'],1))
    g.computeVertexNormals()
    g.setAttribute('color',new T.BufferAttribute(new Float32Array(p.length),3))
  }
  objs.wing.geometry.dispose()
  const wingShaded=objs.wing.material
  const wingColorMap=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  const edgeGeos={}
  const feature=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
    color:'#a4c5e3',opacity:.30,transparent:true,depthWrite:false
  }))
  scene.add(feature)
  const outlineGeo=new T.BufferGeometry()
  outlineGeo.setAttribute('position',objs.raw.geometry.attributes.position)
  outlineGeo.setIndex(new T.BufferAttribute(car.contour,1))
  const detail=new T.LineSegments(outlineGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader:`void main(){
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      float deck=smoothstep(3.74,4.05,position.x)*smoothstep(.845,.93,position.z);
      gl_Position.z-=mix(.00081,.00004,deck)*gl_Position.w;
    }`,fragmentShader:'void main(){gl_FragColor=vec4(.008,.039,.09,.26);}'
  }))
  detail.renderOrder=2
  scene.add(detail)
  const orangeTires=tires.clone()
  const orangeMat=new T.MeshPhongMaterial({color:far,specular:0x1b1c20})
  for(const w of orangeTires.children)for(const o of w.children)o.material=orangeMat
  scene.add(orangeTires)
  let underneath=false
  let mode='pressure',geo='model',preset='tail',data,isPlaying=false,enabled=true,ratio=1,unit='mph',dirty=true,drag=false
  let width=0,height=0
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight
    if(!width||!height)return
    renderer.setSize(width,height,false)
    const narrow=width<600,mid=mode==='velocity'
    const worldWidth=underneath?Math.max(1.86,width/height*1.12):!mid&&preset==='tail'?Math.max(1.88,width/height*1.28):Math.max(mid?7.65:(preset==='rear'?1.88:narrow?5.14:5.58),width/height*(mid?3.75:preset==='rear'?1.25:preset==='top'?3.25:preset==='side'?2.6:3.35))
    const worldHeight=worldWidth*height/width
    cam.left=-worldWidth/2;cam.right=worldWidth/2
    cam.top=worldHeight*.5;cam.bottom=-worldHeight*.5
    cam.updateProjectionMatrix()
    dirty=true
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas)
  function position(which){
    const mid=mode==='velocity'
    if(!mid)preset=which
    const dir=underneath?V(1,-.20,-2):mid?V(0,-1,0):{orbit:car.duck?V(.74,-1,.422):V(-.63,-1,.395),tail:V(1.23,-1,.32),side:V(0,-1,0),top:V(0,-.00001,1),rear:V(1,0,.03)}[preset]
    controls.target.set(2.12,0,mid?1.10:preset==='orbit'?.59:.655)
    if(!mid&&preset==='tail')controls.target.set(3.95,0,1.00)
    if(!mid&&preset==='rear')controls.target.set(4.12,0,1.036)
    if(underneath)controls.target.set(4.115,0,1.105)
    cam.position.copy(controls.target).addScaledVector(dir.normalize(),10)
    controls.minZoom=mid?.9:.52
    cam.zoom=1
    controls.enableRotate=!mid
    controls.enablePan=mid
    controls.mouseButtons.LEFT=mid?T.MOUSE.PAN:T.MOUSE.ROTATE
    controls.touches.ONE=mid?T.TOUCH.PAN:T.TOUCH.ROTATE
    controls.update();resize()
    for(const b of document.querySelectorAll('[data-camera]'))b.setAttribute('aria-pressed',String(b.dataset.camera===preset))
    probe.hidden=true
  }
  function set(d,state){
    const last=mode,prevUnder=underneath;underneath=state.under
    data=d;mode=state.mode;geo=state.geo;objs.wing.geometry=wings[state.gap]
    let raw=mode==='geometry'&&geo==='raw',diff=mode==='geometry'&&geo==='distance',mid=mode==='velocity'
    objs.wing.material=underneath?wingColorMap:wingShaded
    feature.visible=mode==='geometry'&&geo==='model'&&!!d.wing
    if(feature.visible){
      const h=state.gap
      feature.geometry=edgeGeos[h]??=new T.EdgesGeometry(wings[h],40)
    }
    for(const [n,obj] of Object.entries(objs)){
      obj.visible=underneath?n==='wing':!mid&&(raw?n==='raw':!!d[n])
      if(!obj.visible)continue
      const attr=obj.geometry.attributes.color,cc=new T.Color()
      for(let i=0;i<attr.count;i++){
        if(mode==='change'){
          if(n==='duck')cc.set('#505760')
          else dcColor(d[n][i],cc)
        }else if(mode==='pressure')cpColor(d[n][i],cc)
        else if(diff)cc.copy(n==='shell'&&car.distance[i]<=.018?near:far)
        else if(n==='wing')cc.set('#3b4b62')
        else if(n==='duck')cc.set('#39c9b8')
        else if(n==='shell')cc.set('#91abc4')
        else cc.copy(neutral)
        attr.setXYZ(i,cc.r,cc.g,cc.b)
      }
      attr.needsUpdate=true
      if(obj.material.specular)obj.material.specular.set(mode!=='geometry'?0x131d24:n==='wing'?0x6b7f9a:0x344154)
    }
    grid.visible=!mid&&!raw
    tires.visible=!underneath&&!mid&&!diff&&!raw
    orangeTires.visible=diff
    slice.visible=mid
    if(mid){
      if(!d.tex)d.tex=makeSlice(d.plane)
      slice.material.map=d.tex;slice.material.needsUpdate=true
    }
    if(mode!=='geometry'){
      const tag=mid?'stream2':'stream3'
      if(!d[tag])d[tag]=lineSet(d.lines,mid)
      paths.geometry=d[tag];paths.material.uniforms.mid.value=mid?1:0
    }
    if(prevUnder!==underneath||(last==='velocity')!==mid)position(preset)
    update(state);dirty=true;probe.hidden=true
  }
  function update(state){
    ratio=state.mph/100;unit=state.unit
    detail.visible=!underneath&&((mode==='pressure'||mode==='change')&&state.detail)||(!underneath&&mode==='geometry'&&geo==='model'&&state.detail)
    enabled=!underneath&&state.flow&&mode!=='geometry'&&state.mode!=='gap'
    paths.visible=enabled
    isPlaying=state.play&&enabled
    dirty=true
  }
  controls.addEventListener('change',()=>{dirty=true;probe.hidden=true})
  controls.addEventListener('start',()=>{drag=true;probe.hidden=true})
  controls.addEventListener('end',()=>{drag=false})
  const ray=new T.Raycaster()
  function inspect(e){
    if(drag||!data)return
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
    ray.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),cam)
    let label=''
    if(mode==='velocity'){
      const hit=ray.intersectObject(slice,false)[0]
      if(hit){
        let v=data.plane[Math.floor((1-hit.uv.y)*360)*900+Math.floor(hit.uv.x*900)]
        if(v>=0)label=(v*ratio*(unit==='mph'?100:160.9344)).toFixed(1)+' '+unit
      }
    }else if(mode==='pressure'||mode==='change'||geo==='distance'){
      const hits=ray.intersectObjects([...Object.values(objs).filter(o=>o.visible),tires.visible?tires:orangeTires],true)
      if(hits.length&&objs[hits[0].object.name]){
        const h=hits[0],n=h.object.name,f=h.face,weights=h.barycoord
        const ar=mode==='geometry'?car.distance:data[n]
        if(weights){
          const v=weights.x*ar[f.a]+weights.y*ar[f.b]+weights.z*ar[f.c]
          if(mode==='change')label=n==='duck'?'New surface':'ΔCₚ  '+(v>0?'+':'')+v.toFixed(3)
          else if(mode==='pressure')label='Cₚ  '+v.toFixed(2)
          else label=n==='shell'?(v*1000).toFixed(0)+' mm to scan':'Estimated part'
        }
      }else if(hits.length&&mode==='geometry')label='Estimated tire'
    }
    probe.hidden=!label
    if(label){
      probe.textContent=label
      probe.style.left=Math.max(4,Math.min(width-probe.offsetWidth-5,x+14))+'px'
      probe.style.top=Math.max(4,y-(e.pointerType==='touch'?60:40))+'px'
    }
  }
  let down
  canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY])
  canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<5)inspect(e);down=null})
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons)inspect(e)})
  canvas.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')probe.hidden=true})
  let then=0
  function frame(t){
    requestAnimationFrame(frame)
    if(!dirty&&(!isPlaying||t-then<26)||!canvas.clientWidth)return
    if(isPlaying)paths.material.uniforms.t.value+=Math.min(70,t-then)*.00125*ratio
    then=t
    if(mode!=='velocity')grid.visible=!underneath&&cam.position.z>0&&!(mode==='geometry'&&geo==='raw')
    renderer.render(scene,cam);dirty=false
  }
  position('tail');requestAnimationFrame(frame)
  return {set,update,position}
}
