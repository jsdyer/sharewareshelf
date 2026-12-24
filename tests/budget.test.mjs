import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {byteLimit,coverage,distribution,exportTimes,seconds,previews} from '../web/model.mjs'
const read=key=>JSON.parse(readFileSync(new URL('../web/data/'+key+'.json',import.meta.url)))
const settings=read('settings')
test('exact threshold includes the last byte and rejects the next at every rate',()=>{
 assert.equal(byteLimit(5,53.2,90),1795500)
 for(const rate of settings.rates)for(const m of [...settings.budgets,1440])for(const e of [65,80,90,100]){
  const limit=byteLimit(m,rate,e)
  assert.equal(seconds(limit,rate,e),m*60)
  assert.equal(seconds(limit+1,rate,e),m*60+1)
 }
 for(const bad of [0,NaN,1.5,-5,1441])assert.equal(byteLimit(bad,53.2,100),0)
})
test('counts include ties once per title and no missing files',()=>{
 const rows=[{file:['1.zip',40]},{file:['2.zip',20]},{file:['3.zip',20]},{previews:[['4.jpg',20]]},{}]
 const summary=distribution(rows)
 assert.deepEqual([summary.n,summary.median,summary.count(20),summary.count(19),summary.count(40)],[3,20,2,0,3])
 for(const [mode,n] of Object.entries({yes:3,fit:2,long:1,missing:1,preview:1}))assert.equal(coverage(rows,mode,20).length,n)
 assert.equal(distribution(rows.slice(0,2)).median,30)
 assert.equal(distribution([]).median,null)
})
test('CSV retains exact named packages, neutralizes formulas and ignores previews',()=>{
 const text=exportTimes([{id:'id1',title:' =1',file:['"test".zip',1795500]},{id:'id2',previews:[['z.jpg',40]]}],53.2,90)
 assert.match(text,/"' =1"/)
 assert.match(text,/"""test""\.zip","1795500","53.2","90","300"/)
 assert.ok(!text.includes('id2'))
})
test('supplement reconciles and preview entries are never software',()=>{
 const data=read('2026-12-24'),extra=read('files-2026-12-24')
 const ids=new Set(data.items.map(row=>row[0])),unmatched=new Set(extra.unmatched)
 assert.equal(unmatched.size,extra.unmatched.length)
 assert.equal(unmatched.size+Object.keys(extra.files).length,ids.size)
 for(const [id,list] of Object.entries(extra.previews)){
  assert.ok(ids.has(id)&&unmatched.has(id)&&!extra.files[id]&&list.length)
  assert.deepEqual(previews(list.map(([name,size])=>({name,size,source:'original'}))),list)
 }
})

test('five-minute example reconciles with the selected originals',()=>{
 const data=read('2026-12-24'),e=read('files-2026-12-24')
 const rows=data.items.map(([id])=>({file:data.files[id]||e.files[id]?.[0]}))
 const summary=distribution(rows)
 assert.equal(summary.n,30181)
 assert.equal(summary.count(byteLimit(5,53.2,90)),20869)
 assert.equal(summary.count(byteLimit(1,53.2,90)),10523)
 assert.equal(Object.values(e.files).flat().length,31024)
 assert.equal(Object.keys(e.previews).length,2122)
 assert.equal(e.unmatched.length-Object.keys(e.previews).length,9)
})
