// Pressure loads in lbf at 100 mph. Keep the 24 solver records immutable.
export const hardware = ['tunnel','diffuser','covers','dive','blade','dam','spats','fences','sides']
export const wings = ['adro','he','swan','bottom','matched']
const ladder = ['premium','tunnel','ramp','floor','one','dam','split','nose','plate','bare']
const anchors = {adro:'adrothree',he:'two',swan:'swan',bottom:'bottom',matched:'matched'}
const keyOf = ({parts,duck,hood}) => [...hardware,...wings].filter(p=>parts.includes(p))
  .concat(duck?['duck']:[],hood?[hood]:[]).join('.') || 'flat'

export function buildModel(runs){
  const specs = Object.fromEntries(Object.entries(runs).map(([id,r])=>[id,{
    parts:r.parts.slice(), duck:r.duck, hood:id==='finevented'?'open':id==='fineclosed'?'closed':''
  }]))
  const lookup = new Map(Object.keys(specs).map(id=>[keyOf(specs[id]),id]))
  function decode(token){
    if(Object.hasOwn(specs,token))return specs[token]
    if(!token?.startsWith('x-')||token.length>122)return null
    token=token.slice(2)
    const keys=token.split('.'), parts=[...hardware,...wings].filter(k=>keys.includes(k))
    if(parts.filter(p=>wings.includes(p)).length>1)return null
    if(!parts.includes('blade')&&(parts.includes('dam')||parts.includes('fences')))return null
    const spec={parts,duck:keys.includes('duck'),hood:keys.includes('closed')?'closed':keys.includes('open')?'open':''}
    return keyOf(spec)===token?spec:null
  }
  function encode(spec){return lookup.get(keyOf(spec)) || 'x-'+keyOf(spec)}
  const wingOf=spec=>spec.parts.find(p=>wings.includes(p))
  // Each body step has a different reference. Interpolate *changes in the
  // wing increment* between matched bodies, not the whole-car loads.
  function predict(spec,q){
    const has=p=>spec.parts.includes(p)
    const diff=(a,b)=>runs[a][q]-runs[b][q]
    const fraction=(start,end)=>hardware.slice(start,end).filter(has).length/(end-start)
    let value=runs.premium[q]
    hardware.forEach((part,i)=>{if(has(part))value+=diff(ladder[i+1],ladder[i])})
    const wing=wingOf(spec)
    if(wing==='adro'){
      const gains=['adro','adroone','adrotwo','adrothree'].map((k,i)=>diff(k,['premium','one','nose','bare'][i]))
      value+=gains[0]+fraction(0,4)*(gains[1]-gains[0])+fraction(4,7)*(gains[2]-gains[1])+fraction(7,9)*(gains[3]-gains[2])
    }else if(wing)value+=diff(anchors[wing],wing==='he'?'nose':'bare')
    if(!spec.duck){
      const stock=diff('flat','premium'),v3=diff('nolip','bare')
      value+=stock+fraction(0,9)*(v3-stock)
      if(wing==='adro'||wing==='swan'){
        value+=diff(wing==='adro'?'adrothreenolip':'nospoiler',anchors[wing])-v3
      }
    }
    if(spec.hood)value+=diff(spec.hood==='open'?'finevented':'fineclosed','swan')
    return value
  }
  function solve(spec){
    const id=lookup.get(keyOf(spec))
    if(id)return {id,load:runs[id]}
    const front=predict(spec,'front'),rear=predict(spec,'rear')
    return {load:{...spec,estimated:true,front,rear,df:front+rear,drag:predict(spec,'drag'),wing:null}}
  }
  // Compare the same wing with and without the selected body hardware or lip.
  // Do not report a zero interaction when we only have a constant wing offset.
  function interactions(spec){
    const wing=wingOf(spec), results=[]
    if(!wing)return results
    const body=spec.parts.filter(p=>p!==wing)
    const add=(label,base,other)=>{
      const [none,onlyWing,onlyOther,both]=[base,{...base,parts:[...base.parts,wing]},other,spec].map(solve)
      const simple=onlyWing.load.df+onlyOther.load.df-2*none.load.df
      const together=both.load.df-none.load.df
      results.push({label,simple,together,delta:together-simple,estimated:![none,onlyWing,onlyOther,both].every(r=>r.id)})
    }
    const noWing={...spec,parts:body}
    if(spec.duck && ['adro','swan'].includes(wing))add('duckbill',{...noWing,duck:false},noWing)
    if(body.length && wing==='adro')add('body hardware',{...noWing,parts:[]},noWing)
    return results
  }
  return {specs,solve,encode,decode,interactions,wingOf}
}
