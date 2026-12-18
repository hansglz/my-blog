import {buildModel,wings} from './build-model.js'
import {viewer,names} from './ventus-view.js'
const $=id=>document.getElementById(id),$$=selector=>Array.from(document.querySelectorAll(selector))
const groups=[[23,24,25,26,27,5,28,29,30],[0,1,2,3],[6,7,8,9,10,11,12,13,14,15,16,17,18],[34,35,31,32,33,4],[20,21,22],[18,19]]
const titles=['Retain the ADRO wing','Kits vs Premium','Part-by-part changes','Same body, wing and lip varied','UCW height and mount','Inlet and extraction']
const modes=['adro','kits','parts','duckbill','height','hood']
const defaults=[25,3,10,34,21,18]
const cases={premium:'Premium with lip',one:'Ventus 1',two:'Ventus 2 · HE',bottom:'V3 · UCW bottom',swan:'V3 · UCW swan',nose:'V2 body without HE',floor:'V1 floor only',split:'V1 + blade, dam & rods',bare:'V3 body with lip',tunnel:'Premium + tunnel panels',dam:'V1 + blade only',nospoiler:'V3 · swan without lip',flat:'Base body without lip',ramp:'Tunnel panels + diffuser',plate:'Wingless V2 + endplates',nolip:'V3 body without wing or lip',adro:'ADRO + Premium lip',adroone:'ADRO + V1',adrotwo:'ADRO + V2 hardware',matched:'V3 · raised UCW swan',fineclosed:'UCW · plenum, hood closed',finevented:'UCW · plenum, hood open',adrothree:'ADRO + V3 hardware',adrothreenolip:'V3 · ADRO without lip'}
const labels=['Ventus 1','Ventus 2 · HE','Ventus 3 · UCW bottom','Ventus 3 · UCW swan','OEM-style lip on base car','ADRO added to Premium','Tunnel cover','Rear diffuser','Rear suspension covers','Dive planes','Front splitter blade','Air dam & support rods','Rear spats','HE wing','Splitter endplates','Side splitters','UCW bottom mount','UCW swan neck','Open hood outlets','Add inlet and floor exit','Swan vs bottom · estimated heights','Raise swan by 38 mm','Swan vs bottom · equal height','V1 with ADRO','V2 hardware with ADRO','V3 hardware with ADRO','V2 vs V1 · keep ADRO','V3 vs V2 · keep ADRO','ADRO instead of HE','ADRO instead of UCW swan','ADRO instead of UCW bottom','V3 body · duckbill only','V3 body · ADRO only','V3 body · swan only','Duckbill + ADRO · 75 mm','Duckbill + UCW swan · 116 mm']
const catalog=[
[1,3330,'A0415A','Dive planes',9,'The canards redirect flow around the front wheel openings. Their direct surface load misses that body response.'],
[1,357,'A0044A','Transmission tunnel cover',6,'Two panels smooth the route to the diffuser. The listed packet covers the earlier platform. Use the ZN8 report for this car.'],
[1,3630,'A0414A','Aluminum rear diffuser',7,'The ramp expands the underfloor flow toward the wake. Its result depends on the upstream floor and rear covers.'],
[1,3607,'A0479A','Suspension & differential covers',8,'These bridge the pocket ahead of the diffuser. The assumed cavity makes this the most uncertain floor result.'],
[2,3386,'A0433A','Front splitter',10,'The blade loads the nose through the pressure difference across it. Verus includes the dam and rods in the assembly.'],
[2,3388,'A0459A / A0004A','Two-piece front splitter',10,'The model uses the same assembled shape as the single blade. There is no seam or flex estimate.'],
[2,3539,'A0440A','Air dam',11,'The dam limits leakage above the blade. This step adds both the seal and support rods.'],
[2,3587,'A0480A','Rear spats',12,'These interact with the rear tire wake. The small downforce change falls within solver variation.'],
[2,5777,'A0466A','High-efficiency wing',13,'The HE is the V2 wing. Verus developed its position with the factory spoiler in place.'],
[3,4686,'A0441A','Front endplates',14,'The fences limit lateral flow around the blade tips. They move the modeled load forward.'],
[3,3502,'A0453A','Side splitters',15,'They restrict air entering the floor from the sides. A zero-yaw run cannot test their cornering benefit.'],
[3,3595,'A0432A','Hood louver',18,'A separate inlet and plenum pair tests extraction. Four outlets approximate the path. Cooling and heat transfer remain unresolved.'],
[3,5784,'A0790A / -CRB','UCW bottom mount',16,'This UCW option replaces the HE. The assumed wing section matches the swan model. Carbon plates are not isolated.'],
[3,5780,'A0738A / -CRB','UCW swan neck',17,'Top supports leave the suction side clearer. Compare both the assumed height and the same-height cases.']
]
const explanations=[
'The V1 floor and dive planes add mostly rear load. The drag reduction is smaller here than in the Verus chart.',
'The HE wing adds rear load to the splitter package. Its profile and position are approximations.',
'The lower supports intersect the wing’s low-pressure side. The modeled gap is 154 mm and the hood is sealed.',
'This model places the wing 116 mm above the lip. The hood is sealed. Open the hood flow study for the separate outlet test.',
'Adding the lip moves the load rearward. This case uses the base body, so it cannot be added to the V3 wing results.',
'The photo-based AT-R1 sits 75 mm above the lip at the centerline. Confirm the wing model and gap on the car.',
...Array.from({length:13},(_,i)=>catalog.find(r=>r[4]===6+i)[5]),
'This step changes the front intake and lower exit together. Its size shows why the open-hood case needs a matched closed-hood control.',
'The swan sits 38 mm lower here. This test changes both the supports and the air reaching the blade. Verus reports the opposite order.',
'Raising the same swan assembly moves it into faster centerline flow. This is a virtual change, not a Verus mounting option.',
'With the gaps matched, the remaining difference crosses zero across saved iterations. The support advantage is unresolved.',
'V1 loads the rear axle with little change to the wing itself. The tunnel and rear cavities are approximate.',
'The splitter acts ahead of the front axle. The rear axle loses load even though the ADRO wing itself gains a little.',
'The V3 hardware shifts load forward. The ADRO replaces the UCW at an estimated 75 mm gap. The hood stays sealed.',
'The blade, air dam, rods and spats change together. This is the largest forward balance shift with the ADRO fitted.',
'The endplates and side splitters join the V2 mix. The hood stays sealed to isolate these changes.',
'The ADRO and HE have different estimated sections and gaps. The V2 body stays fixed.',
'The 75 mm ADRO and 116 mm UCW change span, profile, supports and height together. The V3 hood is sealed.',
'The 75 mm ADRO replaces the higher 154 mm UCW bottom mount. The V3 hood is sealed.',
'This is the lip-only term in the four-case test. The V3 body is fixed and the hood stays sealed.',
'The ADRO stays at its lip-on height. The duckbill is absent, so the wing sees different incoming flow.',
'The UCW stays at its lip-on height. Its incremental gain is measured against the same wingless V3 floor.',
'Adding the lip reduces load on the ADRO itself, yet increases net downforce on the car. Both cases keep the wing fixed.',
'The lip redistributes pressure over the body and wing. Whole-car downforce increases as the wing itself loses load.'
]
let before=false,group=0,idx=25,mode='model',si=false,mph=100,focus='',data,scene
const force=()=>Math.pow(mph/100,2)*(si?4.4482216152605:1),unit=()=>si?'N':'lbf'
function f(value,dp=1){let n=+value*force(),r=Math.abs(n).toFixed(dp);return (+r===0?'':n<0?'−':'+')+r}
function fmt(v){return f(v)+' '+unit()}
function num(val){return val.toFixed(1).replace('-','−')}
function link(href,label){return href?'<a href="'+href.replaceAll('&','&amp;')+'" target="_blank" rel="noopener">'+label+'</a>':''}
function bar(label,v,limit,signed=false,color='var(--mint)'){
 let len=Math.min(1,Math.abs(v)/limit)*(signed?50:100)
 return '<div class="barrow"><span>'+label+'</span><span class="rail '+(signed?'dual':'')+'"><b style="width:'+len+'%;left:'+(signed?(v<0?50-len:50):0)+'%;background:'+(v<0?'var(--amber)':color)+'"></b></span><strong>'+f(v)+'</strong></div>'
}
function block(head,inner){return '<div class="block"><h2>'+head+'</h2>'+inner+'</div>'}
function table(head,body){return '<table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>'}
let model,builds,customRow,linkTimer
const currentRow=()=>group===-1?customRow:data.pairs[idx]
const isCustom=()=>group===-1
const side=()=>before?'before':'after'
function panel(custom){
 $('builder').hidden=!custom
 $('presets').hidden=$('compare').hidden=custom
 $('effects').hidden=!custom
 $('buildTab').setAttribute('aria-pressed',custom)
 document.querySelector('.result').classList.toggle('building',custom)
}
function saveLink(){
 clearTimeout(linkTimer)
 if(!isCustom())return
 const hash='#build?'+new URLSearchParams({from:model.encode(builds.before),to:model.encode(builds.after),mph,unit:si?'si':'us'})
 if(location.hash!==hash)history.replaceState(null,'',location.pathname+hash)
}
function renderBuild(){
 const spec=builds[side()]
 $('startCar').value=customRow[side()]
 $('wing').value=model.wingOf(spec)||''
 $('hood').value=spec.hood
 $$('[data-edit]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.edit===+before))
 $$('[data-piece]').forEach(b=>{
  const k=b.dataset.piece
  b.checked=k==='duck'?spec.duck:spec.parts.includes(k)
 })
}
function buildResults(a,b){
 const estimated=a.estimated||b.estimated
 const ref=cases[customRow.before],target=cases[customRow.after]
 $('baseline').textContent=ref+' → '+target
 $('insight').textContent=(estimated?'Estimate · Missing interactions can change even the sign. Maps require saved runs.':'OpenFOAM · Both setups simulated.')+' Pressure only.'+(mph===100?'':' Scaled by speed².')
 $('insight').className=estimated?'amber':'mint'
 const spec=builds.after
 const wing=model.wingOf(spec)
 const metrics=model.interactions(spec)
 let note=metrics.map(r=>{
   const label=names[wing]+' × '+r.label
   return '<p><b>'+label+'</b> · '+(r.estimated?'Estimate':'Four CFD runs')+'</p><p>Separate gains sum to '+fmt(r.simple)+'. Together they give '+fmt(r.together)+' of downforce. <b class="amber">Interaction '+fmt(r.delta)+'</b>.</p>'
 }).join('')
 if(!note)note=wing?'<p>This setup lacks a matched test of how the wing works with other selected parts. Its effect may differ on your car.</p>':'<p>Try the ADRO with a duckbill or body hardware to compare their combined gain with the sum of their individual gains.</p>'
 else note+='<p>Each test removes the two named items from After, then adds them separately and together. Other parts stay fixed. These interactions overlap and should not be summed.</p>'
 const method='<p>We use a saved run when the hardware matches. Custom loads use successive body changes from Premium through V3. Off that sequence, each change is a rough transfer from its original car.</p>'+
 '<p>ADRO gains vary across four body stages. Partial stages interpolate by the fraction of parts fitted. Duckbill removal interpolates from stock to V3, with the V3 wing correction for ADRO or UCW swan.</p>'+
 '<p>Other wing gains and plenum changes transfer from their tested setups. Remaining interactions are unknown and omitted. No new CFD runs or fitment checks are performed.</p>'
 $('effects').innerHTML=block('How parts interact · After',note+'<p><a href="/gr86/splitter">See the separate wing × splitter experiment →</a></p>')+block('About these numbers',method)
}
function refreshBuild(save=true){
 group=-1;focus=''
 panel(true)
 $$('[data-group]').forEach(b=>b.setAttribute('aria-pressed',false))
 customRow={}
 for(const key of ['before','after']){
  const {id,load}=model.solve(builds[key])
  const name=id||'custom'+key
  if(!id){
   data.lab[name]=load
   cases[name]='Custom '+key+' (est.)'
  }
  customRow[key]=name
 }
 showResult()
 show('model')
 if(save)saveLink()
}
function startBuild(from='premium',to='adrothree',save=true){
 before=false
 builds={before:model.decode(from)||model.specs.premium,after:model.decode(to)||model.specs.adrothree}
 refreshBuild(save)
}
function initBuild(){
 model=buildModel({...data.lab})
 $('startCar').innerHTML='<option disabled value="custombefore">Custom before · load a setup</option><option disabled value="customafter">Custom after · load a setup</option>'+Object.keys(model.specs).map(k=>'<option value="'+k+'">'+cases[k]+'</option>').join('')
 const parts={blade:'Front splitter',duck:'Rear duckbill',dam:'Dam & rods',spats:'Rear spats',fences:'Endplates',diffuser:'Diffuser',dive:'Dive planes',covers:'Rear covers',sides:'Side splitters',tunnel:'Tunnel panels'}
 $('hardware').innerHTML=Object.entries(parts).map(([k,label])=>'<label><input type="checkbox" data-piece="'+k+'">'+label+'</label>').join('')
 $('builder').onchange=e=>{
  const el=e.target,key=side(),spec=builds[key],piece=el.dataset.piece
  const next={...spec,parts:spec.parts.slice()}
  if(el.id==='startCar')builds[key]=model.specs[el.value]
  else{
   if(el.id==='wing'){
    next.parts=next.parts.filter(k=>!wings.includes(k))
    if(el.value)next.parts.push(el.value)
   }else if(el.id==='hood')next.hood=el.value
   else if(piece==='duck')next.duck=el.checked
   else if(piece){
    const parts=new Set(next.parts)
    if(el.checked){
     parts.add(piece)
     if(['dam','fences'].includes(piece))parts.add('blade')
    }else{
     parts.delete(piece)
     if(piece==='blade'){parts.delete('fences');parts.delete('dam')}
    }
    next.parts=[...parts]
   }
   builds[key]=next
  }
  refreshBuild()
 }
 $('swap').onclick=()=>{builds={before:builds.after,after:builds.before};refreshBuild()}
 $('restore').onclick=()=>startBuild()
 $('buildTab').onclick=()=>{
  if(isCustom())return
  const {before,after}=currentRow()
  startBuild(before,after)
 }
 $$('[data-edit]').forEach(b=>b.onclick=()=>{before=!!+b.dataset.edit;focus='';showResult();show('model')})
}

function showResult(){
 let row=currentRow(),a=data.lab[row.after],b=data.lab[row.before],df=a.df-b.df,drag=a.drag-b.drag
 scene.speed(mph)
 if(isCustom())renderBuild()
 $('speed').textContent=(si?Math.round(mph*1.609344)+' km/h':mph+' mph')
 $('mph').setAttribute('aria-valuetext',$('speed').textContent)
 $('numbers').innerHTML=[['Net downforce',df],['Pressure drag',drag],['Front axle',a.front-b.front],['Rear axle',a.rear-b.rear]].map(([label,n],i)=>'<div><span>Δ '+label+'</span><strong class="'+(i===0?'mint':i===1?'amber':'')+'">'+(a.estimated||b.estimated?'≈ '+f(n,0):f(n))+' <small>'+unit()+'</small></strong></div>').join('')
 if(isCustom())buildResults(a,b)
 else{
 $('baseline').textContent='Relative to '+cases[row.before]
 $('insight').textContent=explanations[idx]
 $('drift').textContent='Δ downforce across saved iterations · '+f(row.extreme_low_down_lbf)+' to '+fmt(row.extreme_high_down_lbf)+'. '+(mph===100?'100 mph solve.':'Scaled by airspeed squared.')
 }
 $('drift').hidden=isCustom()
 $('loads').innerHTML=table(['Whole-car pressure loads · '+unit(),'Downforce','Front','Rear','Drag','Wing downforce'],[row.before,row.after].map((k,n)=>{
  let c=data.lab[k]
  return '<tr class="'+(n===+!before?'current':'')+'"><td>'+(n?'After':'Before')+' · '+cases[k]+'</td>'+['df','front','rear','drag','wing'].map(q=>'<td>'+(c[q]===null?'—':c.estimated?'≈ '+f(c[q],0):f(c[q]))+'</td>').join('')+'</tr>'
 }).join(''))
 $('model').textContent=cases[before?row.before:row.after]+((before?b:a).estimated?' · Geometry only':' · '+(before?b:a).cells.toLocaleString('en-US')+' half-car cells')
 let scale=Math.max(...['front','rear','df'].map(k=>Math.abs(a[k]-b[k])),1)
 let left=block('Where the load moves · '+unit(),bar('Front axle',a.front-b.front,scale,true)+bar('Rear axle',a.rear-b.rear,scale,true)+bar('Whole car',df,scale,true)+'<p>Front and rear include the pitching moment from pressure drag. Negative values mean less vertical load on that axle.</p>')
 let hp=drag*force()/(si?4.4482216152605:1)*mph/375
 let right=block('Drag and power',bar('Δ drag',drag,Math.max(10,Math.abs(drag)),true,'var(--amber)')+'<p>At '+$('speed').textContent+' the change in pressure drag corresponds to <b>'+(Math.abs(hp)<.05?'about 0':(hp>0?'+':'')+num(hp*(si?.745699872:1)))+' '+(si?'kW':'hp')+'</b> at the wheels. Skin friction and drivetrain losses are excluded.</p>'+(a.gap?'<p>Estimated gap <b>'+Math.round(a.gap.height_mm)+' mm</b>. Airspeed there averages '+num(100*a.gap.ratio)+'% of freestream on the centerline.</p>':''))
 if(group===3&&idx!==4){
  let swan=idx===35||idx===33,k=swan?'swan':'adrothree',p=data.inter.find(x=>x.wing===k&&x.metric==='df'),sum=+p.gain_wing_lbf+(+p.gain_lip_lbf),wing=data.lab[k].wing-data.lab[swan?'nospoiler':'adrothreenolip'].wing
  left=block((swan?'UCW swan':'ADRO')+' + lip · '+unit(),bar('Wing alone',p.gain_wing_lbf,sum)+bar('Lip alone',p.gain_lip_lbf,sum)+bar('Simple sum',sum,sum,false,'#88acd6')+bar('Together',p.combined_gain_lbf,sum,false,'var(--amber)')+'<p>All four cases use the same V3 body with a sealed hood. Gains use the car without either device as the reference.</p>')
  right=block('Interaction &nbsp; <span class="amber">'+fmt(p.interaction_lbf)+'</span>','<p>Combined gain is '+num(-100*p.interaction_lbf/sum)+'% below the sum. The interaction stays between '+f(p.extreme_low_lbf)+' and '+fmt(p.extreme_high_lbf)+' across all 1,296 combinations of saved iterations.</p><p>Adding the lip with the wing fixed changes the wing’s own load by <b>'+fmt(wing)+'</b>. The remaining surfaces contribute <b>'+fmt(p.lip_with_wing_lbf-wing)+'</b>, leaving a whole-car change of <b>'+fmt(p.lip_with_wing_lbf)+'</b>.</p>')
 }else if(group===4){
  right=block('Mean gap airspeed', ['swan','matched','bottom'].map((k,i)=>'<p><b>'+['Lower swan','Raised swan','Bottom mount'][i]+'</b> · '+Math.round(data.lab[k].gap.height_mm)+' mm · '+num(100*data.lab[k].gap.ratio)+'% of freestream</p>').join('')+'<p>One vertical line at the lip crest. Raising the blade changes its position in the full wake.</p>')
 }else if(group===5){
  const flow=data.lab.finevented.flow
  right=block('Through the plenum · 100 mph','<p>Inlet <b>'+flow.intake.toFixed(2)+' m³/s</b> · Hood <b>'+flow.hood.toFixed(2)+' m³/s</b> · Floor <b>'+flow.floor.toFixed(2)+' m³/s</b>.</p><p>Four slots are open in the fine mesh. The fins are illustrative. No radiator losses, fan, oil cooler or heat. This test cannot predict temperatures.</p>')
 }
 $('details').innerHTML=left+right
 if(!isCustom()){
 let rows=groups[group].map(i=>{
  const r=data.pairs[i]
  return '<tr data-i="'+i+'" class="'+(idx===i?'current':'')+'"><td><button>'+labels[i]+'</button></td><td>'+cases[r.before]+'</td>'+['down','front','rear','drag'].map((n,j)=>'<td class="'+(j===0?'mint':'')+'">'+f(r['delta_'+n+'_lbf'])+'</td>').join('')+'</tr>'
 }).join('')
 $('table').innerHTML=table(['Change · '+unit(),'Reference','Δ Down','Δ Front','Δ Rear','Δ Drag'],rows)
 $('compareTitle').textContent=titles[group]
 $('explain').textContent='Choose a row to inspect the after case. Each change is relative to its own reference. '+(group===2?'The build order matters. Adding single-part values from different baselines can double count interactions. ':'')+'Iteration ranges show numerical drift only. They exclude geometry and model error.'
 }
 const band=(x,y)=>f(x,0)+(x===y?'':' to '+f(y,0))
 $('published').innerHTML=table(['Package · '+$('speed').textContent,'Wing setting','Δ Downforce · '+unit(),'Δ Drag · '+unit()],Object.entries(data.verus).map(([k,[a,b,c,d]],i)=>'<tr><td>'+labels[i]+'</td><td>'+['Fixed','0° to 12°','−1° to 12°','−1° to 12°'][i]+'</td><td class="mint">'+band(a,b)+'</td><td>'+band(c,d)+'</td></tr>').join(''))
 partInfo()
}
function partInfo(){
 let k=currentRow()[before?'before':'after'],r=data.partition[k]?.[focus]
 $('partinfo').textContent=data.lab[k].estimated?'Custom geometry · Select a surface to highlight it. No surface loads available.':!focus?'Select a surface to inspect its own pressure load.':r?names[focus]+' alone on this car · Down '+fmt(r[1])+' · Drag '+fmt(r[0])+' · Includes the mirrored half.':'Louver fins are for display. The hood slots belong to the shell.'
 $$('[data-part]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.part===focus))
}
function focusPart(k){
 focus=focus===k?'':k
 if(mode==='flow'||mode==='gap')show('model')
 scene.focus(focus);partInfo()
}
function show(m){
 let {after:o,before:b}=currentRow()
 for(const btn of $$('[data-mode]')){
  const view=btn.dataset.mode
  btn.disabled=view==='pressure'?!!data.lab[before?b:o].estimated:view!=='model'&&!!(data.lab[o].estimated||data.lab[b].estimated)
  btn.title=btn.disabled?'Requires saved CFD for the displayed setup'+(view==='pressure'?'':'s'):''
  if(btn.disabled&&view===m)m='model'
 }
 mode=m
 if((m==='gap'||m==='flow')&&before){before=false;focus='';showResult()}
 let k=before?b:o,r=data.lab[k]
 $$('[data-before]').forEach(el=>el.setAttribute('aria-pressed',+el.dataset.before===+before))
 $$('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===m))
 let surface=m==='model'||m==='pressure'
 $('car').hidden=$('cam').hidden=!surface
 $('switch').hidden=!surface
 $('fields').hidden=surface
 $('fields').className=m==='gap'?'gap':''
 $('hint').textContent=m==='pressure'?'Point at a face for Cp':surface?'Drag to orbit · Scroll to zoom':'Symmetry plane · 100 mph'
 $('fields').innerHTML=surface?'':[b,k].map((n,i)=>{
  let g=data.lab[n].gap
  return '<figure><figcaption>'+(i?'After':'Before')+' · '+cases[n]+(g&&m==='gap'?' · '+Math.round(g.height_mm)+' mm':'')+'</figcaption><img alt="'+cases[n]+' centerline speed field" src="fields/'+n+(m==='gap'?'-gap':'')+'.png"></figure>'
 }).join('')
 const key=(color,label)=>'<span><i class="dot" style="background:'+color+'"></i>'+label+'</span>'
 const legend=(title,low,high,stops)=>title+' '+low+' <span class="line" style="background:linear-gradient(to right,'+stops+')"></span> '+high
 $('legend').innerHTML=m==='model'?key('#a8bfdb','Scan surface')+(r.parts.some(q=>!['he','swan','bottom','adro','matched'].includes(q))?key('#39efd0','Body hardware'):'')+(r.duck||r.parts.some(p=>wings.includes(p))?key('#ffb255','Wing / lip'):''):m==='pressure'?legend('Pressure coefficient Cp','−1.2','+1.0','#372daa,#1851ea,#18aafe,#1addca,#ceebc9,#ffd255,#ff732b,#de2a41'):legend('Speed / freestream','0','1.4','#121740,#272b90 25.7%,#284ae4 46.4%,#158bf1 63.6%,#1bc5d5 71.4%,#8ae65a 78.6%,#ffe244 85.7%,#ff832c 92.9%,#ff2848')
 $('chips').innerHTML=[...(r.duck?['duck']:[]),...r.parts,...((k==='finevented'||r.hood==='open')&&m==='model'?['louver']:[]),'shell','front','rear'].map(p=>'<button data-part="'+p+'">'+names[p]+'</button>').join('')
 if(focus==='louver'&&m!=='model')focus=''
 partInfo()
 scene.set(k,m).then(()=>scene.focus(focus))
}
function setCase(i,g=group,auto=true){
 panel(false)
 $('insight').className=''
 group=g;idx=i;focus='';before=false
 $$('[data-group]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.group===g))
 $('pair').innerHTML=groups[g].map(n=>'<option value="'+n+'">'+labels[n]+'</option>').join('')
 $('pair').value=String(i)
 showResult()
 if(auto&&g===3)mode='gap'
 else if(auto&&g===5)mode='flow'
 else if(auto)mode='model'
 show(mode)
}
function docs(){
 $('report').href=data.docs[329417]+'#page=3'
 $('library').innerHTML=catalog.map(([v,id,sku,title,i,text])=>{
  let s=data.links[id]
  return '<article class="doc"><button data-test="'+i+'" title="View test">'+title+'<small>V'+v+' &nbsp; / &nbsp; '+sku+'</small></button><p>'+text+'</p><div class="files">'+link(s.page,'Product')+link(s.manual,s.manual.includes('#:~:')?'Manual via Verus':'Manual')+link(s.packet||data.docs[329417],s.packet?(s.packet.includes('#:~:')?'Packet via Verus':'Packet'):'Kit data')+link(s.video,'Video')+(id===3502?link(data.docs[144303],'Other manual'):'')+'</div></article>'
 }).join('')
 $('references').innerHTML='The 2025 diagrams govern kit membership. Older listings differ. See the '+link(data.docs[329417]+'#page=4','package diagrams')+', '+link('https://www.verus-engineering.com/blog/informative-8/verus-unveils-new-rear-wings-for-86-platform-189','Verus wing notes')+' and '+link('https://rk-online2020.net/pages/verus-ventus-aero-gr86-brz','RK-ONLINE Japan')+'. The Japanese guide draws on the same manufacturer data.'
}
async function start(){
 data=await (await fetch('fields/study.json')).json()
 docs()
 scene=await viewer(data,focusPart)
 initBuild()
 $$('[data-group]').forEach(b=>b.onclick=()=>{const g=Number(b.dataset.group);setCase(defaults[g],g);history.replaceState(null,'',location.pathname+'#'+modes[g])})
 $$('[data-unit]').forEach(b=>b.onclick=()=>{
  si=b.dataset.unit==='si'
  $$('[data-unit]').forEach(el=>el.setAttribute('aria-pressed',el===b));showResult();saveLink()
 })
 $$('[data-mode]').forEach(b=>b.onclick=()=>show(b.dataset.mode))
 $$('[data-before]').forEach(b=>b.onclick=()=>{before=Boolean(+b.dataset.before);focus='';showResult();show(mode)})
 $('pair').onchange=()=>setCase(+$('pair').value,group,false)
 $('mph').oninput=()=>{mph=+$('mph').value;showResult();clearTimeout(linkTimer);if(isCustom())linkTimer=setTimeout(saveLink,150)}
 $('chips').onclick=e=>{let b=e.target.closest('[data-part]');if(b)focusPart(b.dataset.part)}
 $('library').onclick=e=>{let b=e.target.closest('[data-test]');if(!b)return;let i=+b.dataset.test;setCase(i,i===18?5:2);$('tabs').scrollIntoView({block:'start'})}
 $('table').onclick=e=>{let b=e.target.closest('[data-i]');if(!b)return;setCase(+b.dataset.i,group,false);$('tabs').scrollIntoView({block:'start'})}
 function openLink(){
  const name=location.hash.slice(1)
  const selected=modes.indexOf(name)
  if(selected!==-1)setCase(defaults[selected],selected)
  else if(name==='sources'){
   if(!builds&&$('pair').options.length===0)startBuild(null,null,false)
   $('sources').scrollIntoView()
  }else{
   const params=new URLSearchParams(name.startsWith('build?')?name.slice(6):'')
   const speed=Number(params.get('mph'))
   if(Number.isInteger(speed)&&speed>=40&&speed<=150)$('mph').value=mph=speed
   si=params.get('unit')==='si'
   $$('[data-unit]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.unit===(si?'si':'us')))
   startBuild(params.get('from'),params.get('to'),false)
  }
 }
 openLink()
 window.addEventListener('hashchange',openLink)
}
start().catch(e=>{$('loading').textContent='Unable to read study data. Reload to retry.';console.error(e)})
