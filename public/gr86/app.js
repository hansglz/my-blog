import {analysis,exportStudy,topline,studyFiles} from './rear.js'
import {makeViewer,makeSliceViewer,scale} from './viewer.js'
const $=id=>document.getElementById(id), all=sel=>[...document.querySelectorAll(sel)]
const glyph={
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
const rear=document.body.classList.contains('rearLab')
const ids=rear?['base','duck','wing','both']:['base','split','wing','kit'],names=rear?{base:'Bare deck',duck:'Duckbill',wing:'Wing',both:'Both'}:{base:'Baseline',split:'Splitter',wing:'Wing',kit:'Both parts'}
const S={mph:100,unit:'mph',force:'N',mode:'pressure',geo:'model',detail:true,flow:true,play:!matchMedia('(prefers-reduced-motion: reduce)').matches,split:rear,wing:rear}
const meta={},stored={},requests={}
let view,car,token=0
const setup=()=>ids[(S.split?1:0)+(S.wing?2:0)]
const part1=rear?'duck':'splitter'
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
  const r=await fetch((rear?'data/rear/':'data/')+file)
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
      }else if(type==='u'){
        const v=new Uint16Array(buf,off,len)
        out[field]=new Float32Array(len)
        for(let i=0;i<len;i++)out[field][i]=v[i]===65535?-1:v[i]/32768
      }else out[field]=new (type==='i'?Uint32Array:Float32Array)(buf,off,len)
    }
    if(name!=='car'&&car)for(const k of ['shell','wing',part1]){
      if(out[k]&&out[k].length!==car[k].length/3)throw Error('Field and geometry sizes differ. Reload this page.')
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
  const el=$('legend')
  if(S.mode==='geometry'){
    el.innerHTML={
      model:'Simulation surface<div class="key">Symmetric reconstruction</div>',
      distance:'Distance to scan<div class="key"><span><b style="background:#5acbdb"></b>≤ 18 mm</span><span><b style="background:#ffac51"></b>&gt; 18 mm or estimated</span></div>',
      raw:'Original preview<div class="key">29,999 triangles · Gaps visible</div>'
    }[S.geo]
    return
  }
  if(S.mode==='change'){
    el.innerHTML='Pressure change <em>ΔCₚ</em><div class="scale" style="background:'+scale('change')+'"></div><div class="ticks"><span style="left:0%">−0.3</span><span style="left:50%">0</span><span style="left:100%">+0.3</span></div>'
    return
  }
  let pressure=S.mode==='pressure',first=pressure?-1.2:0,end=pressure?1:1.4
  let ticks=pressure?[-1.2,-.6,0,.5,1]:[0,.35,.7,1.05,1.4]
  el.innerHTML=(pressure?'Pressure coefficient <em>Cₚ</em>':'Centerline speed <em>'+S.unit+'</em>')+
    '<div class="scale" style="background:'+scale(S.mode)+'"></div><div class="ticks">'+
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
  $('warning').textContent=(S.mph===100?'100 mph CFD':'Scaled from 100 mph CFD')+' · '+(rear?'Estimated geometry. Pressure only. See model notes.':'Reconstructed model. Pressure only, excluding skin friction.')
  legend();forces();view?.update(S)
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
  if(rear){
    $('dragchange').textContent=id==='base'?'':signed((d.drag-base.drag)*k)+' '+S.force+' vs bare'
    $('liftchange').textContent=id==='base'?'':signed((base.lift-d.lift)*k)+' '+S.force+' down vs bare'
    if(ids.every(i=>meta[i]))topline($('context'),meta,k,S)
    return
  }
  if($('interaction')&&meta.split&&meta.wing&&meta.kit){
    const sum=2*base.lift-meta.split.lift-meta.wing.lift, gain=base.lift-meta.kit.lift
    const fmt=n=>(n*k).toFixed(1)+' '+S.force
    $('interaction').textContent='Wing × splitter at '+round(S.mph*conversion())+' '+S.unit+' · Separate downforce gains total '+fmt(sum)+'. Together they add '+fmt(gain)+' vs baseline. Interaction '+fmt(gain-sum)+'. This result applies only to these four runs.'
  }
  const delta=(a,b,vertical)=>id==='base'?'':'<strong>'+signed((a-b)*k)+' '+S.force+'</strong> '+(vertical?'lift':'drag')+' vs base'
  $('dragchange').innerHTML=delta(d.drag,base.drag,false)
  $('liftchange').innerHTML=delta(d.lift,base.lift,true)
}
function flowUI(){
  const change=S.mode==='change'
  $('detail').hidden=S.mode!=='pressure'&&!change
  if(rear){
    $('diff').hidden=$('detail').hidden
    $('diff').setAttribute('aria-pressed',String(change))
  }
  $('detail').setAttribute('aria-pressed',String(S.detail))
  $('flow').setAttribute('aria-pressed',String(S.flow))
  $('play').disabled=!S.flow
  iconButton('play',S.play?'pause':'play',S.play?'Pause streamlines':'Animate streamlines')
  view?.update(S)
}
async function refresh(){
  if(view?.sliceOnly)S.mode='velocity'
  sel('mode',S.mode==='change'?'pressure':S.mode);sel('geo',S.geo)
  const geom=S.mode==='geometry',vel=S.mode==='velocity'
  $('stream').hidden=geom;$('geoModes').hidden=!geom
  document.querySelector('.camera').hidden=vel;$('slice').hidden=!vel
  const mobile=matchMedia('(pointer: coarse)').matches
  $('hint').textContent=vel?'Drag to pan  ·  Scroll to zoom':(mobile?'Drag to orbit  ·  Pinch to zoom':'Drag to orbit  ·  Scroll to zoom')
  if(geom&&S.geo==='raw')$('hint').textContent='Scan only  ·  Setup applies to CFD'
  if(S.mode==='change')$('hint').textContent=S.wing?'Both minus wing only · Gray lip is new':'Duckbill minus bare deck · Gray lip is new'
  $(part1).setAttribute('aria-checked',String(S.split));$('wing').setAttribute('aria-checked',String(S.wing))
  $('probe').hidden=true
  units();flowUI()
  if(!view)return
  const my=++token,id=setup(),isDelta=S.mode==='change',refId=S.wing?'wing':'base'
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
  S.split=key===ids[1]||key===ids[3];S.wing=key===ids[2]||key===ids[3]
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
if(rear)$('diff').onclick=()=>{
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
  Object.assign(S,{mph:100,detail:true,mode:'pressure',geo:'model',split:rear,wing:rear,flow:true,play:!matchMedia('(prefers-reduced-motion: reduce)').matches})
  refresh().then(()=>view?.position('orbit'))
}
listen('speed',v=>{S.unit=v;units()});listen('force',v=>{S.force=v;units()})
listen('mode',mode=>{if(S.mode==='change')leaveChange();S.mode=mode;refresh()})
listen('camera',id=>view?.position(id))
listen('geo',geo=>{S.geo=geo;refresh()})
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
  const v=d.checks.slice(rear?-6:-4).map(x=>x[j])
  return [Math.min(...v),Math.max(...v)].map(x=>x.toFixed(1).replace('-','−')).join(' to ')
}
$('notes').onclick=$('disclaimer').onclick=()=>{
  $('content').replaceChildren($('details').content.cloneNode(true))
  if(ids.every(id=>meta[id]))$('stability').innerHTML='<table><thead><tr><th>100 mph</th><th>Drag (N)</th><th>Lift (N)</th></tr></thead><tbody>'+
    ids.map(id=>'<tr><td>'+names[id]+'</td><td>'+range(meta[id],1)+'</td><td>'+range(meta[id],2)+'</td></tr>').join('')+'</tbody></table>'
  if(rear)studyFiles($('sensNotes'))
  show('Model notes')
}
$('compare').onclick=()=>{
  const k=mult()
  if(rear){
    analysis($('content'),meta,S,k,setup(),id=>{changeCase(id);$('dialog').close()})
    show('Wing and duckbill')
    return
  }
  $('content').innerHTML='<p>Pressure forces at <b>'+round(S.mph*conversion())+' '+S.unit+'</b>. Select a row to load its simulation.</p>'+
    '<div class="comparerow comparehead"><span>Setup</span><span>Drag ('+S.force+')</span><span>Lift ('+S.force+')</span></div>'+
    ids.map(id=>{
      const m=meta[id],val=prop=>'<span>'+(prop==='lift'?signed(m[prop]*k):round(m[prop]*k))+'<small>'+(id==='base'?'Reference':signed((m[prop]-meta.base[prop])*k)+' vs base')+'</small></span>'
      return '<button class="comparerow" data-load="'+id+'" aria-pressed="'+(id===setup())+'"><span>'+names[id]+'</span>'+val('drag')+val('lift')+'</button>'
    }).join('')+
    '<p class="smallprint">Negative lift means downforce. The splitter alone is close to zero lift within the limits of this model. All figures exclude skin friction. '+(S.mph===100?'Each setup was solved at 100 mph.':'Loads scale with speed squared from 100 mph.')+'</p>'
  listen('load',id=>{changeCase(id);$('dialog').close()})
  show('Compare setups')
}
$('export').onclick=()=>{
  if(rear){exportStudy(meta,S,mult());return}
  const rows=[['setup','geometry','solver','iteration','half_mesh_cells','CFD_speed_mph','display_speed_mph','display_speed_kmh','method','force_unit','pressure_drag','pressure_lift_positive_up','delta_drag_vs_baseline','delta_lift_vs_baseline','last_four_drag_min_N_at_100mph','last_four_drag_max_N_at_100mph','last_four_lift_min_N_at_100mph','last_four_lift_max_N_at_100mph','notes']]
  for(const id of ids){
    const d=meta[id],b=meta.base,k=mult(),spread=j=>{const v=d.checks.slice(rear?-6:-4).map(x=>x[j]);return [Math.min(...v),Math.max(...v)].map(x=>x.toFixed(2))}
    rows.push([names[id],'reconstructed GR86 preview with generic parts','OpenFOAM v1912 simpleFoam kOmegaSST',d.iters,d.cells,100,S.mph.toFixed(4),(S.mph*1.609344).toFixed(4),S.mph===100?'CFD':'speed squared scaling',S.force,...[d.drag,d.lift,d.drag-b.drag,d.lift-b.lift].map(n=>(n*k).toFixed(2)),...spread(1),...spread(2),'Unvalidated pressure-only estimate excluding skin friction'])
  }
  const href=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8;'}))
  const a=document.createElement('a');a.href=href;a.download='GR86-pressure-'+Math.round(S.mph*conversion())+S.unit.replace('/','')+'.csv'
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000)
}
function inspectStudy(){
  if(!rear||$('compare').disabled)return
  const index=['#interaction','#loads','#sensitivity'].indexOf(location.hash)
  if(index!==-1){
    if(!$('dialog').open)$('compare').click()
    document.querySelector('[data-sheet="'+index+'"]')?.click()
  }else if(location.hash==='#delta'&&S.mode!=='change')$('diff').click()
}
if(rear){
  $('quick').onclick=()=>$('compare').click()
  window.addEventListener('hashchange',inspectStudy)
  $('dialog').addEventListener('close',()=>{
    if(['#interaction','#loads','#sensitivity'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)
  })
}
async function init(){
  refresh()
  const surfaces=load('car'),initial=load(setup())
  await Promise.all(ids.map(async id=>{meta[id]=await read(id+'.json','json')}))
  forces()
  if(rear)meta.sens=await read('sensitivity.json','json')
  $('compare').disabled=$('export').disabled=false
  if(rear){
    $('quick').disabled=false
    if(location.hash!=='#delta')inspectStudy()
  }
  car=await surfaces;await initial
  try {
    view=makeViewer(car)
  } catch (error) {
    console.warn('Switching to the 2D flow field', error)
    view=makeSliceViewer()
    all('[data-mode]:not([data-mode=velocity])').forEach(button=>{
      button.disabled=true
      button.title='3D requires WebGL 2'
    })
  }
  await refresh()
  if(rear&&!view.sliceOnly&&location.hash==='#delta')inspectStudy()
  if(!navigator.connection?.saveData&& !navigator.connection?.effectiveType?.includes('2g')){
    const more=async()=>{for(const id of (rear?['wing','duck','base']:ids.slice(1)))try{await load(id)}catch{}}
    setTimeout(more,1500)
  }
}
init().catch(loadError)
