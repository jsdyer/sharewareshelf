import {seconds,duration,index,search} from '../web/model.mjs'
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
