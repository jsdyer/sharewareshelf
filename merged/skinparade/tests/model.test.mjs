import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalogue,compare,csv,filter,fold,read} from '../web/model.mjs'
const data=JSON.parse(readFileSync(new URL('../web/data/skins.json',import.meta.url)))
const items=catalogue(data.rows)
test('edition contains one row per record, with valid publication dates and reviewed samples',()=>{
 assert.equal(items.length,106369)
 const keys=new Set(items.map(i=>i.id))
 assert.equal(keys.size,items.length)
 for(const i of items)assert.ok(i.name&&i.date>=data.range[0]&&i.date<=data.range[1]&&i.date<=data.edition)
 assert.equal(Object.keys(data.palettes).length,13)
 for(const [key,colors] of Object.entries(data.palettes)){
  assert.ok(keys.has(key))
  assert.equal(colors.length,6)
  assert.ok(colors.every(([c,n])=>/^#[a-f0-9]{6}$/.test(c)&&Number.isInteger(n)&&n>0))
 }
})
test('punctuation, accents, overlap and empty queries',()=>{
 assert.equal(fold(' _Café- test !! '),'cafe test')
 const r=compare(items,'Blue','red')
 assert.deepEqual([r.A,r.B,r.both],[2677,1441,38])
 assert.equal(filter(r.hits,'both','').length,r.both)
 assert.equal(r.hits.length,r.A+r.B-r.both)
 assert.equal(compare(items,'','_').hits.length,0)
})
test('release cohorts reconcile to the search and the whole archive',()=>{
 const r=compare(items,'Team Fortress','half-life')
 assert.deepEqual([r.A,r.B,r.both],[5,44,0])
 assert.equal(filter(r.hits,'a','2019').length,4)
 for(const [key,k] of [['a','A'],['b','B']])assert.equal(r.bins.reduce((s,v)=>s+v[key],0),r[k])
 assert.equal(r.bins.reduce((s,v)=>s+v.total,0),items.length)
 assert.equal(compare(items,'Netscape','Linux').hits.length,38)
})
test('ignore unknown options and guard spreadsheet formulas',()=>{
 assert.deepEqual(read('#a=A+B&b=&side=no&year=1970',new Set(['2020'])),{a:'A B',b:'',side:'all',year:''})
 assert.ok(csv([{name:'=evil',date:'2018-03-20',id:'test1'}]).includes("'=evil"))
})

test('custom presets remain editable',()=>{
 const pair=['Classic','ICQ']
 const {a,b}=read('',new Set(),pair)
 assert.equal(a,'Classic')
 assert.ok(compare(items,a,b).B>0)
 const cfg=JSON.parse(readFileSync(new URL('../web/data/settings.json',import.meta.url)))
 assert.ok(cfg.sample in data.palettes)
 assert.ok(cfg.mixes.every(p=>p.length===2&&p.every(t=>typeof t==='string'&&t.length>0)))
 assert.ok(cfg.pageSize>0&&cfg.playlistLimit>0)
})
