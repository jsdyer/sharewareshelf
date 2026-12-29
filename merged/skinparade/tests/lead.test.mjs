import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {compare,catalogue} from '../web/model.mjs'
import {reading} from '../web/lead.mjs'

test('a lead of one reverses twice in the archive',()=>{
 const {rows}=JSON.parse(readFileSync(new URL('../web/data/skins.json',import.meta.url)))
 const [a,b]=JSON.parse(readFileSync(new URL('../web/data/settings.json',import.meta.url))).opening
 const result=compare(catalogue(rows),a,b)
 assert.deepEqual(reading({a,b},result),{title:'Britney leads by 1',left:109,right:108,next:'2019'})
 assert.deepEqual(reading({a,b,year:'2019'},result),{title:'Christina leads by 55',left:24,right:79,next:'2024'})
 assert.deepEqual(reading({a,b,year:'2024'},result),{title:'Britney leads by 32',left:41,right:9,next:''})
})

test('additional terms, ties, overlap, one search and no matches',()=>{
 const items=catalogue([['a','Time after Time','2005-01-02'],['b','Time travel','2005-03-03'],['c','Travel','2006-07-05']])
 const show=(a,b,year)=>reading({a,b,year},compare(items,a,b))
 assert.equal(show('Time','Travel').title,'Both names tie')
 assert.equal(show('Time','Travel','2006').next,'2005')
 assert.equal(show('Time','Travel','2005').next,'')
 assert.equal(show('Time','Time').next,'2005')
 assert.equal(show('Time','').title,'2 matching titles')
 assert.equal(show('Travel','', '2006').title,'1 matching title')
 assert.equal(show('Clear','Skip').next,undefined)
})
