import {analysis,exportStudy,topline,ids,names} from './findings.js'
import {section,stats,bindProbe} from './cut.js'
import {makeViewer,scale} from './swan3d.js'
const $=id=>document.getElementById(id), all=sel=>[...document.querySelectorAll(sel)]
const glyph={
  gap:'M3 4h18M3 20h18M12 7v10M9 10l3-3 3 3M9 14l3 3 3-3',
  edge:'M3 6h5V3M3 11v3m0 4h4v3m5-18h3m2 18h4v-4m0-10V3h-3M9 15l3-6 4 6H9zm2 6h2m8-11v3',
  book:'M12 6C9 4 6 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  layers:'m12 3 10 5-10 5L2 8zm-10 9 10 5 10-5M2 16l10 5 10-5',
  wind:'M3 8h8a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h10a3 3 0 1 1-3 3',
  cube:'m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10',
  expand:'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',
  shrink:'M4 8h4V4m8 0v4h4M8 20v-4H4m12 4v-4h4',
  reset:'M4 10a8 8 0 1 1 1.6 7M4 4v6h6',
  flow:'M2 7h5c4 0 6-4 10-4h5M2 12h5c4 0 6-4 10-4h5M2 17h5c4 0 6-4 10-4h5M2 22h5c4 0 6-4 10-4h5',
  pause:'M7 5v14M16 5v14',play:'M6 4v16l13-8Z',
  orbit:'M8 6c0-4 3-5 6-2s5 10 4 15c-1 3-3 4-6 1M5 16c-3 0-4-2-2-5s9-5 14-4c6 1 5 4 2 7s-8 4-12 3m1-4 1 4-4 2',
  arrow:'M3 12h18m-6-6 6 6-6 6',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.5',
  compare:'M4 4h6v16H4zM14 9h6v11h-6z',x:'M6 6l12 12M18 6 6 18'
}
function svg(name){
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyph[name]+'" '+(name==='pause'?'stroke-width="4"':name==='play'?'fill="currentColor"':'')+'/></svg>'
}
all('[data-icon]').forEach(i=>i.innerHTML=svg(i.dataset.icon))
const defaults=()=>({mph:100,mode:'geometry',geo:'model',detail:true,flow:true,play:!matchMedia('(prefers-reduced-motion: reduce)').matches,split:true,wing:true,gap:75,under:false,plot:'velocity',vectors:true})
const S={unit:'mph',force:'N',...defaults()}
const meta={},stored={},requests={}
let view,car,token=0,ready=false,webgl=false
const setup=()=>S.wing?(S.split?'both':'wing')+S.gap:S.split?'duck':'base'
const part1='duck'
const conversion=()=>S.unit==='mph'?1:1.609344
const mult=()=>Math.pow(S.mph/100,2)/(S.force==='N'?1:4.4482216152605)
const round=n=>Math.round(n).toLocaleString('en-US')
const signed=n=>Math.abs(n)<.5?'0':(n>0?'+':'−')+round(Math.abs(n))
function sel(attr,val){all('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===val)))}
function listen(attr,fn){all('[data-'+attr+']').forEach(b=>b.onclick=()=>fn(b.dataset[attr]))}
function iconButton(id,icon,desc){
  const el=$(id);el.title=desc;el.setAttribute('aria-label',desc)
  el.querySelector('i').innerHTML=svg(icon)
}
async function read(file,kind){
  const dir=/^(base|duck|car)\./.test(file)?'rear':'swan'
  const r=await fetch('data/'+dir+'/'+file.replace(/^wings\./,'car.'))
  if(!r.ok)throw Error('Unable to load '+file+' ('+r.status+')')
  return r[kind]()
}
async function load(name){
  if(stored[name])return stored[name]
  if(requests[name])return requests[name]
  requests[name]=(async()=>{
    const [info,buf]=await Promise.all([meta[name]||read(name+'.json','json'),read(name+'.bin','arrayBuffer')])
    const out={}
    for(const [field,[off,len,type]] of Object.entries(info.fields||info)){
      if(type==='s'){
        const v=new Int16Array(buf,off,len)
        out[field]=new Float32Array(323*421*4)
        for(let i=0;i<info.seeds.length;i++){
          const j=info.seeds[i]*421*4
          for(let k=0;k<421*4;k++)out[field][j+k]=v[i*421*4+k]/3000
        }
      }else if(type==='u'||type==='v'){
        const v=new Uint16Array(buf,off,len)
        out[field]=new Float32Array(len)
        for(let i=0;i<len;i++)out[field][i]=v[i]===65535?-1:v[i]/(type==='u'?32768:16384)
      }else out[field]=new (type==='i'?Uint32Array:Float32Array)(buf,off,len)
    }
    if(!['car','wings'].includes(name)&&car)for(const k of ['shell','wing',part1]){
      if(out[k]&&out[k].length!==car[k==='wing'?'w'+name.slice(4):k].length/3)throw Error('Field and geometry sizes differ. Reload this page.')
    }
    stored[name]=out
    return out
  })().finally(()=>delete requests[name])
  return requests[name]
}
function loadError(e){
  console.error(e)
  $('loading').textContent='Viewer unavailable. '+e.message
  $('loading').hidden=false
  $('loading').style.whiteSpace='normal'
}
function legend(){
  const el=$('legend');$('stage').classList.toggle('underMode',S.under)
  if(S.mode==='geometry'){
    el.innerHTML={
      model:(S.wing?'AT-R1  ·  Photo model':'Reconstructed GR86')+'<div class="key">'+(S.wing?'<span><b style="background:#526985"></b>Wing</span>':'')+(S.split?'<span><b style="background:#39c9b8"></b>Duckbill</span>':'<span>Bare deck</span>')+'</div>',
      distance:'Distance to scan<div class="key"><span><b style="background:#5acbdb"></b>≤ 18 mm</span><span><b style="background:#ffac51"></b>&gt; 18 mm or estimated</span></div>',
      raw:'Original preview<div class="key">29,999 triangles · Gaps visible</div>'
    }[S.geo]
    return
  }
  if(S.mode==='change'){
    el.innerHTML='Pressure change <em>ΔCₚ</em><div class="scale" style="background:'+scale('change')+'"></div><div class="ticks"><span style="left:0%">−0.3</span><span style="left:50%">0</span><span style="left:100%">+0.3</span></div>'
    return
  }
  if(S.mode==='gap'&&S.plot==='outline'){
    el.innerHTML=S.split?'Centerline section<div class="key">Vertical clearance at crest</div>':'Centerline section<div class="key">Fixed wing height</div>'
    return
  }
  const type=S.mode==='gap'?S.plot:S.mode
  let pressure=type==='pressure',first=pressure?-1.2:0,end=pressure?1:1.4
  let ticks=pressure?[-1.2,-.6,0,.5,1]:[0,.35,.7,1.05,1.4]
  el.innerHTML=(pressure?'Pressure coefficient <em>Cₚ</em>':'Centerline speed <em>'+S.unit+'</em>')+
    '<div class="scale" style="background:'+scale(type)+'"></div><div class="ticks">'+
    ticks.map(x=>'<span style="left:'+((x-first)/(end-first)*100)+'%">'+(pressure?(x===0?'0':x.toFixed(1).replace('-','−')):round(x*S.mph*conversion()))+'</span>').join('')+'</div>'
}
function units(){
  sel('speed',S.unit);sel('force',S.force)
  const el=$('speed'),k=conversion()
  el.min=Math.round(20*k);el.max=Math.round(180*k);el.value=Math.round(S.mph*k)
  el.style.setProperty('--n',((el.value-el.min)/(el.max-el.min)*100)+'%')
  el.setAttribute('aria-valuetext',el.value+' '+S.unit)
  $('lo').textContent=el.min;$('hi').textContent=el.max
  $('air').textContent=el.value;$('airunit').textContent=S.unit
  $('warning').textContent=(S.mph===100?'100 mph CFD':'Scaled from 100 mph CFD')+' · Pressure only. Unvalidated geometry and loads.'
  legend();forces();view?.update(S)
  if(S.mode==='gap')stats(S,meta[setup()])
}
function forces(){
  const id=setup(),d=meta[id],base=meta.base
  if(!d||!base)return
  const k=mult(),num=(n)=>round(Math.abs(n*k))+'<small>'+S.force+'</small>'
  $('cells').textContent=round(d.cells)+' cells'
  $('iteration').textContent=d.iters+' iterations'
  $('drag').innerHTML=num(d.drag);$('lift').innerHTML=num(d.lift)
  $('vert').style.transform='rotate('+(d.lift<0?'90':'-90')+'deg)'
  $('zlabel').textContent=d.lift<0?'Downforce':'Lift'
  $('dragchange').textContent=id==='base'?'':signed((d.drag-base.drag)*k)+' '+S.force+' vs bare'
  $('liftchange').textContent=id==='base'?'':signed((base.lift-d.lift)*k)+' '+S.force+' down vs bare'
  if(ready)topline($('context'),meta,k,S)
}
function flowUI(){
  const change=S.mode==='change',model=S.mode==='geometry'&&S.geo==='model'
  $('detail').hidden=S.under||S.mode!=='pressure'&&!change&&!model
  $('under').hidden=!S.wing||!(change||S.mode==='pressure')
  $('under').setAttribute('aria-pressed',String(S.under))
  $('under').textContent=S.under?'Show car':'Underwing'
  $('diff').hidden=S.mode!=='pressure'&&!change
  $('diff').setAttribute('aria-pressed',String(change))
  $('detail').setAttribute('aria-pressed',String(S.detail))
  $('flow').setAttribute('aria-pressed',String(S.flow))
  $('play').disabled=!S.flow
  iconButton('play',S.play?'pause':'play',S.play?'Pause streamlines':'Animate streamlines')
  view?.update(S)
}
async function refresh(){
  sel('mode',S.mode==='change'?'pressure':S.mode);sel('geo',S.geo)
  const geom=S.mode==='geometry',vel=S.mode==='velocity'
  if(!S.wing||!['pressure','change'].includes(S.mode))S.under=false
  const cut=S.mode==='gap'
  $('stage').classList.toggle('cutMode',cut)
  $('stream').hidden=S.under||geom||cut;$('geoModes').hidden=!geom
  $('gapFields').hidden=$('section').hidden=$('cutstat').hidden=!cut
  $('vectors').hidden=!cut||S.plot==='outline'
  $('vectors').setAttribute('aria-pressed',String(S.vectors))
  $('canvas').hidden=cut
  $('seeGap').innerHTML='<i>'+svg(cut?'cube':'gap')+'</i>'+(cut?'3D model':'Inspect gap')
  $('seeGap').disabled=cut&&!webgl
  $('seeGap').title=cut?'Return to 3D geometry':'Open the centerline section'
  sel('plot',S.plot);sel('gap',String(S.gap))
  all('[data-gap]').forEach(e=>e.disabled=!S.wing)
  $('gapnote').textContent=!S.wing?'Turn on the wing to select a gap.':!S.split?'Wing height held at the selected lip reference.':S.gap===75?'75 mm is estimated from the rear photo.':(S.gap<75?'30 mm below':'40 mm above')+' the estimated blade height.'
  document.querySelector('.camera').hidden=vel||cut||S.under;$('slice').hidden=!vel
  const mobile=matchMedia('(pointer: coarse)').matches
  $('hint').textContent=vel?'Drag to pan  ·  Scroll to zoom':(mobile?'Drag to orbit  ·  Pinch to zoom':'Drag to orbit  ·  Scroll to zoom')
  if(geom&&S.geo==='raw')$('hint').textContent='Scan only  ·  Setup applies to CFD'
  if(S.mode==='change')$('hint').textContent=S.wing?'Both minus wing only · Gray lip is new':'Duckbill minus bare deck · Gray lip is new'
  if(S.under)$('hint').textContent='Underside  ·  Car hidden for inspection'
  if(cut)$('hint').textContent=S.plot==='outline'?'Centerline  ·  Scale in mm':'Select a cell to read speed and pressure'
  $(part1).setAttribute('aria-checked',String(S.split));$('wing').setAttribute('aria-checked',String(S.wing))
  $('underkey').hidden=!S.under
  $('underkey').innerHTML=S.mode==='change'?'Wing underside · Lip added<br><span>Red means higher pressure</span>':'Wing underside · Car hidden'
  units();flowUI()
  $('probe').hidden=true

  if(!ready)return
  const my=++token,id=setup(),isDelta=S.mode==='change',refId=S.wing?'wing'+S.gap:'base'
  if(cut){
    $('section').style.opacity=.42
    try{
      await section(S,id,meta,read,()=>my===token)
      if(my!==token)return
      stats(S,meta[id]);$('section').style.opacity=1;$('loading').hidden=true
    }catch(e){if(my===token)loadError(e)}
    return
  }
  if(!view)return
  if(!stored[id]||(isDelta&&!stored[refId])){
    $('loading').hidden=false;$('loading').innerHTML='<span class="spinner"></span>Loading '+names[id].toLowerCase()+' data'
    $('canvas').style.opacity=.24
  }
  try{
    let d=await load(id)
    if(my!==token)return
    if(isDelta){
      const b=await load(refId)
      if(my!==token)return
      const values={...d}
      for(const part of ['wing','shell'])if(d[part])values[part]=d[part].map((v,i)=>v-b[part][i])
      d=values
    }
    if(my!==token)return
    view.set(d,S)
    $('canvas').style.opacity=1;$('loading').hidden=true
  }catch(e){if(my===token)loadError(e)}
}
function changeCase(key){
  S.split=key==='duck'||key.startsWith('both');S.wing=key.startsWith('wing')||key.startsWith('both')
  if(S.wing)S.gap=Number(key.slice(4))
  if(!S.wing&&S.mode==='gap')S.mode='geometry'
  if(!S.split&&S.mode==='change')leaveChange()
  if(S.mode==='geometry'&&S.geo==='raw')S.geo='model'
  refresh()
}
$('speed').oninput=e=>{
  const v=Number(e.target.value)
  S.mph=v===Math.round(100*conversion())?100:v===+e.target.min?20:v===+e.target.max?180:v/conversion()
  units()
}
let beforeChange
function leaveChange(){
  S.mode='pressure'
  if(beforeChange){
    S.flow=beforeChange.flow
    S.detail=beforeChange.detail
    view?.position(beforeChange.camera)
    beforeChange=null
  }
}
$('diff').onclick=()=>{
  if(S.mode==='change'){
    const wasOn=beforeChange?.split
    leaveChange()
    S.split=wasOn
    refresh()
  }else{
    beforeChange={flow:S.flow,detail:S.detail,split:S.split,camera:document.querySelector('[data-camera][aria-pressed=true]')?.dataset.camera||'orbit'}
    S.mode='change';S.split=true;S.flow=false;S.detail=false
    refresh().then(()=>{if(S.mode==='change')view?.position('tail')})
  }
}
$(part1).onclick=()=>{S.split=!S.split;changeCase(setup())}
$('wing').onclick=()=>{S.wing=!S.wing;changeCase(setup())}
$('reset').onclick=()=>{
  beforeChange=null
  Object.assign(S,defaults())
  if(!webgl)S.mode='gap'
  refresh().then(()=>view?.position('tail'))
}
function modeSelect(mode){
  if(S.mode==='change')leaveChange()
  S.under=false
  if(mode==='gap'&&!S.wing){S.wing=true;S.split=true}
  if(mode==='geometry')S.geo='model'
  S.mode=mode;refresh()
}
listen('gap',h=>{S.gap=Number(h);if(S.geo==='raw')S.geo='model';refresh()})
listen('plot',p=>{S.plot=p;refresh()})
$('vectors').onclick=()=>{S.vectors=!S.vectors;refresh()}
$('seeGap').onclick=()=>modeSelect(S.mode==='gap'?'geometry':'gap')
listen('speed',v=>{S.unit=v;units()});listen('force',v=>{S.force=v;units()})
listen('mode',modeSelect)
listen('camera',id=>view?.position(id))
listen('geo',geo=>{S.geo=geo;refresh()})
$('under').onclick=()=>{S.under=!S.under;refresh()}
$('detail').onclick=()=>{S.detail=!S.detail;flowUI()}
$('play').onclick=()=>{S.play=!S.play;flowUI()}
$('flow').onclick=()=>{S.flow=!S.flow;flowUI()}
$('slice').onclick=()=>view?.position('side')
$('expand').onclick=()=>{
  const big=$('stage').classList.toggle('big')
  iconButton('expand',big?'shrink':'expand',big?'Exit expanded view':'Expand viewer')
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open&&$('stage').classList.contains('big'))$('expand').click()})
function show(title){
  $('dialogtitle').textContent=title
  $('dialog').classList.toggle('analysis',title==='Wing and duckbill')
  $('dialog').showModal()
  $('dialog').scrollTop=0
}
$('close').onclick=()=>$('dialog').close()
$('dialog').onclick=e=>{
  const box=$('dialog').getBoundingClientRect()
  if(e.target===$('dialog')&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))$('dialog').close()
}
function range(d,j){
  const v=d.checks.slice(-6).map(x=>x[j])
  return [Math.min(...v),Math.max(...v)].map(x=>x.toFixed(1).replace('-','−')).join(' to ')
}
$('notes').onclick=$('disclaimer').onclick=()=>{
  $('content').replaceChildren($('details').content.cloneNode(true))
  if(ids.every(id=>meta[id]))$('stability').innerHTML='<table><thead><tr><th>100 mph</th><th>Drag (N)</th><th>Lift (N)</th></tr></thead><tbody>'+
    ids.map(id=>'<tr><td>'+names[id]+'</td><td>'+range(meta[id],1)+'</td><td>'+range(meta[id],2)+'</td></tr>').join('')+'</tbody></table>'

  show('Model notes')
}
$('compare').onclick=()=>{
  analysis($('content'),meta,S,mult(),setup(),(id,mode)=>{
    if(mode==='under'&&webgl){
      beforeChange={flow:S.flow,detail:S.detail,split:true,camera:'tail'}
      S.mode='change';S.under=true;S.flow=false;S.detail=false
    }else if(mode){S.mode=webgl?mode:'gap'}
    if(!webgl)S.mode='gap'
    if(!webgl&&!(id.startsWith('wing')||id.startsWith('both')))return
    changeCase(id);$('dialog').close()
  },location.hash,webgl)
  show('Wing and duckbill')
}
$('export').onclick=()=>exportStudy(meta,S,mult())
$('quick').onclick=()=>$('compare').click()
function inspectStudy(){
  if(!ready)return
  const hash=location.hash
  if(['#interaction','#loads','#sensitivity'].includes(hash))$('compare').click()
  else if(hash==='#delta'&&S.mode!=='change'&&webgl)$('diff').click()
  else if(hash==='#underwing'&&webgl){
    beforeChange={flow:S.flow,detail:S.detail,split:S.split,camera:'tail'}
    Object.assign(S,{mode:'change',wing:true,split:true,under:true,flow:false,detail:false});refresh()
  }
  else if(hash==='#gap')modeSelect('gap')
  else if(hash==='#notes')$('notes').click()
}
window.addEventListener('hashchange',inspectStudy)
$('dialog').addEventListener('close',()=>{
  if(['#interaction','#loads','#sensitivity','#notes'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)
})
async function init(){
  bindProbe(S)
  if(location.hash==='#gap')S.mode='gap'
  refresh()
  const gpu=document.createElement('canvas').getContext('webgl2')
  webgl=!!gpu
  gpu?.getExtension('WEBGL_lose_context')?.loseContext()
  const surfaces=webgl?Promise.all([load('car'),load('wings')]).catch(e=>{console.error(e);return null}):null
  await Promise.all([...ids,'refined','profile','span','bands'].map(async id=>{meta[id]=await read(id+'.json','json')}))
  ready=true
  $('compare').disabled=$('export').disabled=$('quick').disabled=false
  forces()
  if(webgl){
    try{
      const [body,wing]=await surfaces
      car={...body,...wing}
      view=makeViewer(car)
    }catch(e){console.error(e);webgl=false}
  }
  if(!webgl){
    S.mode='gap';S.wing=true
    all('[data-mode]:not([data-mode=gap])').forEach(b=>{b.disabled=true;b.title='3D requires WebGL 2'})
    $('wing').disabled=true
    $('gaplabel').textContent='Gap · 2D view'
  }
  await refresh()
  if(location.hash!=='#gap')inspectStudy()
}
init().catch(loadError)
