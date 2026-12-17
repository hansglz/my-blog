const order=['base','duck','wing','both']
const titles=['Bare deck','Duckbill','Wing','Both']
const force=x=>-x.lift
function metrics(m){
  const b=force(m.base),w=force(m.wing),d=force(m.duck),c=force(m.both)
  const a=w-b,t=d-b,expected=a+t,actual=c-b
  return {
    w:a,d:t,expected,actual,
    synergy:actual-expected,
    dragInteraction:m.both.drag-m.wing.drag-m.duck.drag+m.base.drag,
    withWing:c-w,withDuck:c-d,drag:m.both.drag-m.wing.drag,
    onWing:m.both.wing-m.wing.wing,front:m.both.front-m.wing.front,rear:m.both.rear-m.wing.rear
  }
}
function ranges(m){
  const bounds=x=>{const y=x.checks.slice(-6).map(v=>-v[2]);return [Math.min(...y),Math.max(...y)]}
  const sub=(a,b)=>[a[0]-b[1],a[1]-b[0]]
  const bareGain=sub(bounds(m.duck),bounds(m.base)),wingGain=sub(bounds(m.both),bounds(m.wing))
  return {bareGain,wingGain,interaction:sub(wingGain,bareGain)}
}
const num=(x,sign=true)=>Math.abs(x)<.5?'0':(x<0?'−':sign?'+':'')+Math.round(Math.abs(x)).toLocaleString('en-US')
function tag(k,s){return (v,sign=true)=>num(v*k,sign)+' '+s.force}
const speed=s=>Math.round(s.mph*(s.unit==='mph'?1:1.609344))+' '+s.unit
export function topline(el,m,k,s){
  const f=tag(k,s),r=metrics(m)
  const add=s.wing?r.withWing:r.d,drag=s.wing?r.drag:m.duck.drag-m.base.drag
  el.hidden=false
  el.innerHTML='<div>Adding the duckbill '+(s.wing?'with':'without')+' the wing</div><div><b>'+f(add)+'</b> downforce<span>·</span><b>'+f(drag)+'</b> drag</div>'
}
function sensitivity(m,k,s){
  if(!m.sens)return ''
  const f=tag(k,s)
  const rows=[[40,m.sens.low,m.sens.lowWing],[60,m.duck,m.both],[80,m.sens.high,m.sens.highWing]]
  return '<h3>How much does the assumed height matter?</h3><table><thead><tr><th>Rise</th><th>Added alone</th><th>With wing</th><th>Interaction</th></tr></thead><tbody>'+
  rows.map(([h,d,w])=>{
    const a=force(d)-force(m.base),b=force(w)-force(m.wing)
    return '<tr'+(h===60?' class="selected"':'')+'><td>'+h+' mm</td><td>'+f(a)+'</td><td>'+f(b)+'</td><td>'+f(b-a)+'</td></tr>'
  }).join('')+'</tbody></table><p class="smallprint">These are changes in whole-car downforce from adding the lip. The interaction is the difference between its contribution with and without the wing.</p>'+
    '<h3>Wing load and drag by height</h3><p>In each row the same wing is installed. The last two columns give changes from wing only.</p>'+
    '<table><thead><tr><th>Rise</th><th>On wing</th><th>Δ wing</th><th>Δ drag¹</th></tr></thead><tbody>'+
    rows.map(([h,d,w])=>'<tr'+(h===60?' class="selected"':'')+'><td>'+h+' mm</td><td>'+f(w.wing,false)+'</td><td>'+f(w.wing-m.wing.wing)+'</td><td>'+f(w.drag-m.wing.drag)+'</td></tr>').join('')+
    '</tbody></table><p class="smallprint">¹ Drag is for the entire car. Only the 60 mm lip is shown in 3D. The 40 and 80 mm cases use 400 iterations, initialized from the earlier study at the same wing setting. Some loads are still drifting, particularly at 80 mm with the wing, so treat these as rough sensitivity checks. All eight tests share the corrected deck and no splitter.</p>'
}
export function analysis(el,m,s,k,selected,loadCase){
  const f=tag(k,s),r=metrics(m),peak=Math.max(Math.abs(r.actual),Math.abs(r.expected),1)
  const pct=Math.abs(100*r.synergy/r.expected)
  const band=(label,v,css)=>'<div class="band"><div>'+label+'</div><div class="bar"><span class="'+css+'" style="width:'+(100*Math.abs(v)/peak).toFixed(3)+'%"></span></div><b>'+f(v)+'</b></div>'
  const cases=()=>'<div class="comparerow comparehead"><span>Setup</span><span>Down ('+s.force+')</span><span>Drag ('+s.force+')</span></div>'+
    order.map((id,i)=>{
      const d=m[id],val=(x,y,sign)=>'<span>'+num(x*k,sign)+'<small>'+(id==='base'?'Reference':num((x-y)*k)+' vs bare')+'</small></span>'
      return '<button class="comparerow" data-load="'+id+'" aria-pressed="'+(id===selected)+'"><span>'+titles[i]+'</span>'+val(force(d),force(m.base),true)+val(d.drag,m.base.drag,false)+'</button>'
    }).join('')
  const difference=(name,a,b)=>'<tr><td>'+name+'</td><td>'+num(a*k,false)+'</td><td>'+num(b*k,false)+'</td><td>'+num((b-a)*k)+'</td></tr>'
  const breakdown=()=>{
    const diff=key=>m.both[key]-m.wing[key]
    const terms=[['Wing assembly',r.onWing],['Duckbill',diff('duck')],['Rear slope',diff('slope')],['Trunk area',diff('deck')]]
    terms.push(['Other surfaces',r.withWing-terms.reduce((total,t)=>total+t[1],0)])
    const lim=Math.max(...terms.map(t=>Math.abs(t[1])))
    return '<div class="distribution">'+terms.map(([label,v])=>'<div class="distrow"><span>'+label+'</span><span class="disttrack"><i class="'+(v<0?'loss':'gain')+'" style="width:'+(49*Math.abs(v)/lim).toFixed(2)+'%"></i></span><b>'+f(v)+'</b></div>').join('')+'</div>'
  }
  const balance=()=>'<h3>What changes when you keep the duckbill?</h3>'+
    '<p>With the lip installed, higher pressure on the rear slope and trunk adds <b>'+f(m.both.deck+m.both.slope-m.wing.deck-m.wing.slope,false)+'</b> of downforce there. Weaker suction underneath the wing costs <b>'+f(m.wing.wingUnderside-m.both.wingUnderside,false)+'</b>. The remaining surfaces also contribute.</p>'+
    '<p>Values in '+s.force+' are positive downward and negative upward. Deltas use unrounded forces.</p>'+
    '<table><thead><tr><th>Downforce</th><th>Wing</th><th>Both</th><th>Change</th></tr></thead><tbody>'+
    difference('Wing assembly',m.wing.wing,m.both.wing)+
    difference('Rest of car',force(m.wing)-m.wing.wing,force(m.both)-m.both.wing)+
    difference('Whole car',force(m.wing),force(m.both))+
    '</tbody></table>'+
    '<h3>What makes up the '+f(r.withWing)+' change?</h3>'+
    breakdown()+
    '<p class="smallprint">Green adds downforce and orange removes it. The rear slope spans 2.9 to 3.8 m from the nose. The trunk area follows it. Both cover the body above 0.8 m, excluding the lip. These are approximate regions. Other surfaces include the wheels. The wing includes its mounts and endplates.</p>'+
    '<img class="profile" src="profile.svg" alt="Model centerline with a 60 mm rise above the deck and 248 mm from lip surface to wing at x = 4.10 m.">'+
    '<h3>Where the wing load changes</h3>'+
    '<table><thead><tr><th>Wing faces</th><th>Wing</th><th>Both</th><th>Change</th></tr></thead><tbody>'+
    difference('Upward facing',m.wing.wingTop,m.both.wingTop)+difference('Downward facing',m.wing.wingUnderside,m.both.wingUnderside)+
    '</tbody></table><p>With the duckbill, the downward-facing surfaces contribute <b>'+f(m.both.wingUnderside-m.wing.wingUnderside)+'</b> of the wing load change. Choose <b>Duckbill Δ</b> in the viewer and rotate under the wing. Blue indicates a pressure decrease and red an increase. On the underside, a pressure increase reduces suction.</p>'+
    '<h3>Equivalent axle loads</h3><table><thead><tr><th>Axle</th><th>Wing</th><th>Both</th><th>Change</th></tr></thead><tbody>'+
    difference('Front',m.wing.front,m.both.front)+difference('Rear',m.wing.rear,m.both.rear)+
    '</tbody></table><p>These equivalents include the pitch moment of pressure drag about the ground. The sum equals the whole-car vertical pressure force, apart from rounding. Static weight and suspension movement are excluded.</p>'
  const limits=ranges(m)
  const span=x=>f(x[0])+' to '+f(x[1])
  const crosses=limits.interaction[0]<0&&limits.interaction[1]>0
  const effects=()=>'<div class="effect"><div>Adding the duckbill to the wing</div><div class="effectMain"><div><b>'+f(r.withWing)+'</b> downforce</div><div><b>'+f(r.drag)+'</b> drag</div></div></div>'+
    '<h3>Do their gains add up?</h3><p>Relative to the same bare deck, the wing adds <b>'+f(r.w,false)+'</b> of downforce and the duckbill adds <b>'+f(r.d,false)+'</b> on its own.</p>'+
    band('Separate gains',r.expected,'muted')+band('Together',r.actual,'together')+
    '<p class="conclusion"><b>'+f(r.synergy)+' interaction</b> · The combined gain is '+pct.toFixed(1)+'% '+(r.synergy<0?'below':'above')+' the sum in this model. The wing itself '+(r.onWing<0?'loses':'gains')+' '+f(Math.abs(r.onWing),false)+' of downforce ('+Math.abs(r.onWing*100/m.wing.wing).toFixed(1)+'%).</p>'+
    '<p class="smallprint">'+(crosses?'The solver variation spans both signs of the interaction. The exact direction is uncertain.':'The sign holds across all combinations of six saved samples per run. See Sensitivity for the range and alternative lip heights.')+'</p>'+
    '<h3>Four matched runs</h3><p>Choose a row to inspect that setup. Negative downforce means lift.</p>'+cases()+
    '<p class="smallprint">Gains are relative to the bare car. The values in the table are net loads. Small arithmetic differences come from rounding.</p>'
  const height=()=>sensitivity(m,k,s)+
    '<h3>How sensitive is the answer to the solver?</h3><p>Taking the smallest and largest loads from each run in every combination gives these ranges at '+speed(s)+'.</p>'+
    '<table><tbody><tr><td>Duckbill with wing</td><td>'+span(limits.wingGain)+'</td></tr><tr><td>Duckbill alone</td><td>'+span(limits.bareGain)+'</td></tr><tr><td>Interaction</td><td>'+span(limits.interaction)+'</td></tr></tbody></table>'+
    '<p class="smallprint">These ranges only capture variation across saved iterations. Geometry, turbulence modeling and mesh errors could be larger.</p>'+
    '<h3>Six pressure samples at 100 mph</h3><p>Net downforce in N from iterations 760 to 960. All results use the mean of the last six samples, spaced 40 iterations apart.</p>'+
    '<table><thead><tr><th>Setup</th><th>Min</th><th>Max</th><th>Mean</th></tr></thead><tbody>'+
    order.map((id,i)=>{const vals=m[id].checks.slice(-6).map(v=>-v[2]);return '<tr><td>'+titles[i]+'</td><td>'+Math.min(...vals).toFixed(1)+'</td><td>'+Math.max(...vals).toFixed(1)+'</td><td>'+force(m[id]).toFixed(1)+'</td></tr>'}).join('')+
    '</tbody></table><p>The body uses an estimated floor, sealed vents and a corrected deck. The coarse wall mesh, generic wing and uncertain mount location limit how well these forces predict a specific car.</p>'
  el.innerHTML='<div class="metaLine">'+speed(s)+' · '+(s.mph===100?'OpenFOAM':'Scaled from 100 mph')+' · Pressure only</div>'+
    '<div class="analysisTabs group"><button data-sheet="0">Interaction</button><button data-sheet="1">Load split</button><button data-sheet="2">Sensitivity</button></div><div id="sheet"></div>'+
    '<p class="smallprint foot">Exploratory CFD on an estimated lip and generic wing. The values average six late iterations. No wind tunnel validation. All results exclude skin friction.</p>'
  const buttons=[...el.querySelectorAll('[data-sheet]')]
  function show(page){
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===page?'true':'false'))
    const box=el.querySelector('#sheet')
    box.innerHTML=[effects,balance,height][page]()
    box.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>loadCase(b.dataset.load))
  }
  buttons.forEach((b,i)=>b.onclick=()=>show(i))
  show(0)
}
export function studyFiles(el){
  el.innerHTML='<p>The 40 and 80 mm lip tests use 400 iterations. They start from the previous study’s 960-iteration solution at the same wing setting without a front splitter. Their reported values average six samples from iterations 200 through 400. See Compare all four setups → Sensitivity. The interaction equals the gain with both parts minus the two separate gains, all relative to the same bare deck.</p>'
}
export function exportStudy(m,s,k){
  const head=['setup','duckbill_rise_mm','wing_present','solver_steps','half_mesh_cells','CFD_speed_mph','display_speed_mph','display_speed_kmh','force_unit','pressure_drag','downforce_positive_down','lift_positive_up','down_gain_vs_bare','drag_gain_vs_bare','on_wing_down','on_lip_down','front_down_equiv','rear_down_equiv','wing_upper_down','wing_lower_down','lip_gain_same_wing_setting','interaction_down','interaction_drag','last6_min_down','last6_max_down','load_method','limits']
  const rows=[head]
  const add=(title,height,hasWing,d,partner)=>{
    const base=hasWing?m.wing:m.base,tail=d.checks.slice(-6).map(x=>-x[2])
    const term=height&&hasWing&&partner
    const values=[d.drag,-d.lift,d.lift,m.base.lift-d.lift,d.drag-m.base.drag,d.wing,d.duck,d.front,d.rear,d.wingTop,d.wingUnderside,
      height?base.lift-d.lift:null,term?(m.wing.lift-d.lift)-(m.base.lift-partner.lift):null,term?d.drag-m.wing.drag-partner.drag+m.base.drag:null,Math.min(...tail),Math.max(...tail)]
    rows.push([title,height,+hasWing,d.iters,d.cells,100,s.mph.toFixed(4),(1.609344*s.mph).toFixed(4),s.force,...values.map(n=>n===null?'':(n*k).toFixed(3)),s.mph===100?'OpenFOAM v1912 mean of 6 pressure samples':'speed squared scaling','Unvalidated estimated geometry and generic wing. No skin friction.'])
  }
  order.forEach((id,i)=>add(titles[i],i%2?60:0,i>=2,m[id],m.duck))
  if(m.sens)for(const [n,h] of [['low',40],['high',80]]){
    add('Lip '+h,h,false,m.sens[n]);add('Both '+h,h,true,m.sens[n+'Wing'],m.sens[n])
  }
  const url=URL.createObjectURL(new Blob([rows.map(line=>line.join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8;'}))
  const a=document.createElement('a')
  a.download='GR86-rear-aero-'+speed(s).replace(/[^a-z0-9]/g,'')+'.csv'
  a.href=url;document.body.appendChild(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
