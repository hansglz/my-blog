const heights=[45,75,115]
export const ids=['base','duck',...heights.flatMap(h=>['wing'+h,'both'+h])]
export const names={base:'Bare deck',duck:'Duckbill only'}
for(const h of heights){names['wing'+h]='Wing · '+h+' mm';names['both'+h]='Both · '+h+' mm'}
const num=n=>Math.round(n).toLocaleString('en-US')
const fmt=n=>Math.abs(n)<.5?'0':(n>0?'+':'−')+num(Math.abs(n))
const span=(values)=>[Math.min(...values),Math.max(...values)]
const spread=(w,c,i=2)=>{
  const a=span(w.checks.map(q=>q[i])),b=span(c.checks.map(q=>q[i]))
  return i===2?[a[0]-b[1],a[1]-b[0]]:[b[0]-a[1],b[1]-a[0]]
}
function compare(m,h,alt=false){
  const src=alt?m.refined:m,w=src['wing'+h],c=src['both'+h]
  const down=w.lift-c.lift,drag=c.drag-w.drag,wing=c.wing-w.wing,lip=c.duck
  const base=m.base.lift-m.duck.lift
  return {w,c,down,drag,wing,lip,base,interaction:down-base,other:down-wing-lip,interval:spread(w,c)}
}
export function topline(el,m,k,S){
  const d=compare(m,S.gap),u=' '+S.force
  el.hidden=false
  const pair=(v,t)=>'<b>'+fmt(v*k)+u+'</b> '+t
  el.innerHTML=S.wing?
    '<div>Adding the lip at '+S.gap+' mm</div><div>'+pair(d.down,'car')+'<span>·</span>'+pair(d.wing,'wing')+'</div>':
    '<div>Adding the lip without a wing</div><div>'+pair(d.base,'down')+'<span>·</span>'+pair(m.duck.drag-m.base.drag,'drag')+'</div>'
}
function table(head,rows,selected=-1){
  return '<table><thead><tr>'+head.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map((r,i)=>'<tr'+(i===selected?' class="here"':'')+'>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function button(id,label,mode=''){
  return '<button class="jump" data-load="'+id+'" data-view="'+mode+'">'+label+'</button>'
}
function bars(data,value){
  const norm=Math.max(...data.map(row=>Math.abs(row[1])))
  return '<div class="distribution">'+data.map(([label,v])=>'<div class="distrow"><div>'+label+'</div><div class="disttrack"><i class="'+(v<0?'loss':'gain')+'" style="width:'+Math.min(50,50*Math.abs(v)/(norm||1))+'%"></i></div><b>'+value(v)+'</b></div>').join('')+'</div>'
}
function across(rows,h){
  const points=rows.filter(r=>r[h]!=null)
  const graph=points.map(r=>[44+r.y*.93,158-r[h]*.67])
  const path='M'+graph.map(pt=>pt.join(',')).join('L')
  const lines=[0,50,100,150,200].map(f=>'<text x="34" text-anchor="end" y="'+(163-f*.67)+'">'+f+'</text><path d="M44 '+(158-f*.67)+'h465" stroke="#364757"/>').join('')
  return '<svg class="across" viewBox="0 0 560 204" role="img" aria-label="Vertical separation at the local lip crest changes from '+Math.round(points[0][h])+' to '+Math.round(points.at(-1)[h])+' millimeters between the center and 500 millimeters outboard.">'+lines+
  '<path d="'+path+'V158H44Z" fill="#42d6be" opacity=".11"/><path d="'+path+'" stroke="#4ce3cd" fill="none" stroke-width="3"/>'+
  graph.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#7dfbe5"/>'+(i===0||i===3||i===graph.length-1?'<text x="'+(i===0?x+14:x)+'" y="'+(y-12)+'" text-anchor="middle" fill="#b9fff1">'+num(points[i][h])+'</text>':'')).join('')+
  [0,100,200,300,400,500].map(v=>'<text x="'+(44+.93*v)+'" y="179" text-anchor="middle">'+v+'</text>').join('')+
  '<text x="275" y="201" text-anchor="middle">Distance from centerline (mm)</text></svg>'
}
export function analysis(el,m,S,k,active,pick,hash,webgl){
  const u=S.force,units=S.unit,mph=S.mph*(units==='mph'?1:1.609344),speed=v=>num(v*mph)
  const val=n=>fmt(k*n),full=n=>val(n)+' '+u
  const choices=heights.map(h=>compare(m,h))
  let focus=S.gap
  el.innerHTML='<div class="metaLine">'+num(mph)+' '+units+' · '+(S.mph===100?'OpenFOAM':'Scaled from 100 mph')+' · Pressure forces in '+u+'</div>'+
    '<div class="group analysisTabs" role="group" aria-label="Comparison"><button data-sheet="0">Duckbill effect</button><button data-sheet="1">All loads</button><button data-sheet="2">Gap &amp; flow</button></div><div class="sheetbody"></div>'
  const box=el.querySelector('.sheetbody')
  function page(i){
    const j=heights.indexOf(focus),d=choices[j],r=compare(m,75,true)
    el.querySelectorAll('[data-sheet]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.sheet===i)))
    const choose='<div class="group analysisTabs choices" role="group" aria-label="Detail gap">'+heights.map(h=>'<button data-focus="'+h+'" aria-pressed="'+(focus===h)+'">'+h+' mm</button>').join('')+'</div>'
    if(i===0){
      box.innerHTML='<h3>What changes if you keep the duckbill?</h3><p class="smallprint">Each row subtracts the wing-only case from both parts at the same height. Positive vertical loads mean more downforce. Select a gap to see the pressure breakdown.</p>'+
      table(['Gap','Car down','Wing down','Drag'],choices.map((caseData,l)=>['<button class="jump" data-focus="'+heights[l]+'">'+heights[l]+' mm</button>',val(caseData.down),val(caseData.wing),val(caseData.drag)]),j)+
      '<p class="smallprint">The larger openings reduce the wing’s loss. From 75 to 115 mm, the extra car downforce attributable to the lip changes by <b>'+full(choices[2].down-choices[1].down)+'</b>. Refining the 75 mm mesh alone shifts that estimate by <b>'+full(r.down-choices[1].down)+'</b>. This study cannot establish an optimum gap.</p>'+
      '<div class="effect"><strong>'+focus+' mm · Whole-car downforce</strong><div class="effectMain"><div><b>'+full(-d.w.lift)+'</b> wing only</div><div><b>'+full(-d.c.lift)+'</b> both parts</div></div></div>'+
      '<h3>Where the change comes from</h3>'+bars([['Wing assembly',d.wing],['Duckbill',d.lip],['Rear slope',d.c.slope-d.w.slope],['Upper deck',d.c.deck-d.w.deck],['Other surfaces',d.other-(d.c.slope-d.w.slope)-(d.c.deck-d.w.deck)],['Total change',d.down]],full)+
      '<p>The lip changes pressure across the car. On the wing assembly, the contribution from lower faces changes by <b>'+full(d.c.wingUnderside-d.w.wingUnderside)+'</b> and upper faces by <b>'+full(d.c.wingTop-d.w.wingTop)+'</b>. These groups include the supports and endplates.</p>'+
      '<p class="smallprint">Rear slope and upper deck are portions of the shell above 0.80 m. The slope covers x = 2.90 to 3.80 m and the deck starts at 3.80 m. Other surfaces include the wheels.</p>'+
      '<h3>Where on the wing?</h3>'+
      table(['From center','Wing only','Both','Change'],['0–250 mm','250–500 mm','500 mm to tip'].map((t,z)=>{
        const x=m.bands['wing'+focus][z].down,y=m.bands['both'+focus][z].down
        return [t,val(x),val(y),val(y-x)]
      }))+
      '<p class="smallprint">Each row adds the pressure loads from both sides of the car. The first row spans 500 mm in total. Mounts and endplates count in their own regions. Rounding can change the sum by one unit.</p>'+
      (webgl?'<button class="jump" data-load="both'+focus+'" data-view="under">See the change in underside pressure</button>':'')+
      '<h3>Do the separate gains add up?</h3>'+
      '<p>The duckbill alone adds <b>'+full(d.base)+'</b> relative to the bare deck. With the wing at '+focus+' mm it adds <b>'+full(d.down)+'</b>. That puts the combination <b>'+num(Math.abs(d.interaction*k))+' '+u+' '+(d.interaction<0?'below':'above')+'</b> the sum of the two independent gains.</p>'+
      '<p class="smallprint">Interaction = both − wing only − lip only + bare deck. A negative interaction can coexist with a gain from keeping the lip.</p>'+
      '<button class="mainbtn" data-load="both'+focus+'" data-view="gap">Inspect '+focus+' mm opening</button>'+
      '<h3>How close is this to ADRO’s figure?</h3><p class="smallprint">ADRO quotes over 250 lbf at 110 mph. At the reference height, this model scales to 72 lbf on the assembly without the lip, or 22 lbf with it. The test setup and load definition are unknown. Treat these results as a sensitivity study of the assumed shape.</p>'+
      '<h3>How stable are these estimates?</h3>'+
      table(['Gap','Car Δ down','Interaction'],choices.map((v,l)=>[heights[l]+' mm',v.interval.map(val).join(' to '),val(v.interaction)]),j)+
      '<p class="smallprint">Car Δ down spans the lowest to highest difference from all pairings of the last six saved iterations of each case. It measures solver variation only. Model and mesh errors can be larger.</p>'+
      '<p class="smallprint">Using smaller cells near the 75 mm opening changes the car estimate from <b>'+full(choices[1].down)+'</b> to <b>'+full(r.down)+'</b> and the wing change from <b>'+full(choices[1].wing)+'</b> to <b>'+full(r.wing)+'</b>. See Gap &amp; flow for the test conditions.</p>'
    }else if(i===1){
      box.innerHTML='<p>Pressure loads on the whole car and directly on the wing assembly. Positive numbers in the vertical columns mean downforce. Select a case to view it.</p>'+
      table(['Setup','Car down','Wing down','Drag'],ids.map(id=>[!webgl&&['duck','base'].includes(id)?names[id]:button(id,names[id]),val(-m[id].lift),m[id].parts.wing?val(m[id].wing):'—',num(m[id].drag*k)]),ids.indexOf(active))+
      '<h3>Raising the wing with both parts fitted</h3><p>Going from 45 to 115 mm changes the wing assembly’s downforce by <b>'+full(choices[2].c.wing-choices[0].c.wing)+'</b>, total downforce by <b>'+full(choices[0].c.lift-choices[2].c.lift)+'</b> and pressure drag by <b>'+full(choices[2].c.drag-choices[0].c.drag)+'</b>. This includes the effect of moving the wing itself.</p>'+
      '<h3>Equivalent axle loads</h3><p class="smallprint">The moment about the front tire contact line includes drag acting above the road. These vertical increments sum to the car load before rounding.</p>'+
      table(['Setup','Front','Rear'],ids.map(id=>[names[id],val(m[id].front),val(m[id].rear)]),ids.indexOf(active))+
      '<p class="smallprint">A gap label with the lip removed identifies the same blade height as its paired run. The bare deck includes the metal trunk upturn. The separate lip is removed. All trials use the same front end without a splitter.</p>'
    }else{
      const section=m.span
      box.innerHTML='<h3>How much air speed changes</h3><p class="smallprint">Mean speed in '+units+' over the same vertical line at the lip crest in both cases. The values come from the final velocity field. They cover one section at the center of the car.</p>'+
      table(['Gap','Wing only','Both','Change'],choices.map((v,l)=>[button('both'+heights[l],heights[l]+' mm','gap'),speed(v.w.window),speed(v.c.window),fmt((v.c.window-v.w.window)*mph)]),j)+
      '<p class="smallprint">The lip slows the air at this centerline window. With the 75 mm gap, the lower wing faces lose <b>'+num((choices[1].w.wingUnderside-choices[1].c.wingUnderside)*k)+' '+u+'</b> of downforce. That figure integrates the pressures across the full assembly. A single line of speed samples cannot predict it.</p>'+
      '<h3>Vertical clearance across the trunk</h3>'+choose+across(section,focus)+
      '<p class="smallprint">Clearance in mm above the highest local point on the lip, sampled on one side of the symmetric CAD model. At 525 mm off center the lip crest has swept forward beyond the blade. The curve excludes the uprights.</p>'+
      '<h3>How well does the mesh resolve the opening?</h3>'+
      table(['Gap','Shortest¹','Mesh gap','Cells'],choices.map((v,l)=>[heights[l]+' mm',m.profile[heights[l]].min2d.toFixed(1),v.c.passage.gap.toFixed(1),v.c.passage.cells]),j)+
      '<p class="smallprint">¹ Shortest blade-to-lip distance in the center section. The mesh gap is the vertical distance after OpenFOAM fits the grid to the surfaces. Both are in mm.</p>'+
      '<h3>75 mm local refinement check</h3>'+
      table(['Resolution','Gap cells','Car Δ down','Wing Δ down'],[["Main",choices[1].c.passage.cells,val(choices[1].down),val(choices[1].wing)],["Finer",r.c.passage.cells,val(r.down),val(r.wing)]])+
      '<p class="smallprint">I reduced the target cell size in a box around the lip crest from 10 to 5 mm, starting from the matching 75 mm solutions. The refined runs continued for 400 iterations. Loads average six samples from 200 to 400. This tests local sensitivity. A full grid-convergence study would require further meshes.</p>'
    }
    box.querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>pick(b.dataset.load,b.dataset.view))
    box.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{
      const y=el.parentNode.scrollTop
      focus=+b.dataset.focus;page(i);el.parentNode.scrollTop=y
      box.querySelector('[data-focus="'+focus+'"]')?.focus({preventScroll:true})
    })
  }
  el.querySelectorAll('[data-sheet]').forEach(b=>b.onclick=()=>page(+b.dataset.sheet))
  page(hash==='#loads'?1:hash==='#sensitivity'?2:0)
}
export function exportStudy(m,S,k){
  const rows=[['configuration','lip_installed','blade_reference_gap_mm','speed_mph','load_unit','whole_car_down','wing_down','lip_down','pressure_drag','equivalent_front_down','equivalent_rear_down','delta_down_add_lip','delta_wing_down_add_lip','delta_drag_add_lip','interaction_down','gap_window_speed_mph','half_domain_cells','iterations','source','notes']]
  const n=v=>v==null?'':(v*k).toFixed(2)
  for(const id of [...ids,'refwing75','refboth75']){
    const ref=id.startsWith('ref'),key=ref?id.slice(3):id,h=Number(key.slice(4))||0,w=!!h,l=key==='duck'||key.startsWith('both'),a=ref?m.refined[key]:m[key],pair=h&&l?compare(m,h,ref):null
    rows.push([id,+l,h||'',S.mph.toFixed(4),S.force,...[-a.lift,w?a.wing:null,l?a.duck:null,a.drag,a.front,a.rear,pair?pair.down:l?m.base.lift-m.duck.lift:null,pair?.wing,pair?pair.drag:l?m.duck.drag-m.base.drag:null,pair?.interaction].map(n),w?(a.window*S.mph).toFixed(2):'',a.cells,a.iters,S.mph===100?'100 mph OpenFOAM':'speed scaled from 100 mph','Photo reconstruction. Unvalidated pressure only. '+(ref?'Local mesh sensitivity. ':'')+'Gap references the lip-on position.'])
  }
  const url=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8;'}))
  const a=document.createElement('a');a.href=url;a.download='GR86-AT-R1-'+num(S.mph)+'mph.csv'
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
