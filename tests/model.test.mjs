import {seconds,duration,index,search,titleMatchesFirst} from '../web/model.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
test('line rate in bits, ceil, overhead and missing data',()=>{
 assert.equal(seconds(4565928,56,100),653)
 assert.equal(duration(653),'10 min 53 s')
 assert.equal(seconds(14400,14.4,80),10)
 for(const n of [0,NaN,undefined,-1,1.1])assert.equal(seconds(n,56,100),null)
})
test('a new item works with tags, search and no date',()=>{
 const items=index([['a','Player','',['Linux']]],{})
 assert.equal(search(items,{query:'linux play',subject:'LINUX',year:'Undated'}).length,1)
 assert.equal(search(items,{sized:true}).length,0)
})
import {originals,queueTotals} from '../web/model.mjs'
import {readFileSync} from 'node:fs'
test('original packages only, numeric byte counts and no derivatives',()=>{
 const source='original',size='73'
 assert.deepEqual(originals([{source,size,name:'app.exe'},{source,size,name:'app.exe'},{source,size,name:'OS.SIT'},
  {source,size,name:'manual.jpg'},{source,size,name:'unverified'},{source:'derivative',size,name:'copy.exe'},
  {source,size,name:'_meta.zip'},{source,size,name:'tucows_123_other/title.zip'},{source,size,name:'folder\\foreign.exe'},{source,size,name:'file.bin',private:'true'},{source,size,name:'_archive.torrent'},
  {source,size:'1e5',name:'a.zip'},{source,size:'0',name:'b.exe'}]),[['OS.SIT',73],['app.exe',73]])
 assert.throws(()=>originals(undefined))
 assert.throws(()=>originals([{source,size,name:'app.zip'},{source,size:99,name:'app.zip'}]))
})
test('queue rounds each transfer, even for tiny files',()=>{
 assert.deepEqual(queueTotals([{file:['a.zip',1]},{file:['b.zip',2]}],56,80),{bytes:3,time:2})
})
test('supplement and reviewed picks agree, no unlisted ids or bad sizes',()=>{
 const read=key=>JSON.parse(readFileSync(new URL('../web/data/'+key+'.json',import.meta.url)))
 const d=read('2026-12-24'),extra=read('files-'+d.edition),ids=new Set(d.items.map(row=>row[0]))
 assert.equal(extra.edition,d.edition)
 assert.ok(Object.keys(extra.files).length>39)
 for(const [id,list] of Object.entries(extra.files)){
  assert.ok(ids.has(id)&&list.length)
  assert.deepEqual(originals(list.map(([name,size])=>({name,size,source:'original'}))),list)
 }
 for(const [id,[name,size]] of Object.entries(d.files))assert.ok(extra.files[id].some(f=>f[0]===name&&f[1]===size))
 for(const id of extra.unmatched)assert.ok(ids.has(id)&&!extra.files[id])
})

test('size order ignores unknown sizes without reordering the full catalogue',()=>{
 const records=index([['a','A','',[]],['b','B','',[]],['c','C','',[]]],{a:['a.exe',4],c:['c.exe',17]})
 assert.deepEqual(search(records,{order:'large'}).map(x=>x.id),['c','a'])
 assert.deepEqual(search(records,{order:'small'}).map(x=>x.id),['a','c'])
 assert.deepEqual(search(records,{}).map(x=>x.id),['a','b','c'])
})
test('exact title and featured package come first without dropping other versions',()=>{
 const rows=index([['a','My Player','',[]],['b','Player','',[]],['c','PLAYER','',[]]],{})
 assert.deepEqual(titleMatchesFirst(rows,' Player ',['c']).map(r=>r.id),['c','b','a'])
 assert.deepEqual(titleMatchesFirst(rows,'',[]).map(r=>r.id),['a','b','c'])
})
