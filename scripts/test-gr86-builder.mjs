// Run with node scripts/test-gr86-builder.mjs
import {buildModel,hardware,wings} from '../public/gr86/build-model.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const runs=JSON.parse(readFileSync(new URL('../public/gr86/fields/study.json',import.meta.url))).lab
const model=buildModel(runs)
const tokens=new Set()
let exact=0
for(let mask=0;mask<2**hardware.length;mask++){
  for(const duck of [true,false])for(const hood of ['','open','closed'])for(const wing of [...wings,'']){
    const parts=hardware.filter((_,i)=>mask>>i&1)
    if(!parts.includes('blade')&&(parts.includes('dam')||parts.includes('fences')))continue
    if(wing)parts.push(wing)
    const spec={parts,duck,hood}, token=model.encode(spec), result=model.solve(spec)
    const {load}=result
    assert.ok(!tokens.has(token))
    tokens.add(token)
    assert.deepEqual(model.solve(model.decode(token)),result)
    assert.ok(Math.abs(load.df-load.front-load.rear)<1e-7&&load.drag>0)
    if(result.id)exact++
    for(const r of model.interactions(spec))assert.ok(Number.isFinite(r.delta))
  }
}
assert.equal(exact,24)
assert.equal(tokens.size,11520)
assert.ok(Math.abs(model.interactions(model.specs.adrothree)[0].delta+24.97)<.01)
for(const invalid of ['x-dam','x-adro.swan','x-fences','__proto__','x-fake'])assert.equal(model.decode(invalid),null)
console.log(tokens.size,'builds checked, including',exact,'saved CFD runs')
