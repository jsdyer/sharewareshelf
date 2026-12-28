import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {mixes} from '../web/skin-mixes.mjs'
import {catalogue,compare} from '../merged/skinparade/web/model.mjs'

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))

test('Each curated skin comparison opens two populated searches from a real shelf item',()=>{
 const settings=load('../web/data/settings.json')
 const ids=new Set(load('../web/data/'+settings.editions.at(-1)+'.json').items.map(([id])=>id))
 const titles=catalogue(load('../merged/skinparade/web/data/skins.json').rows)
 for(const [id,[a,b]] of mixes){
  assert.ok(ids.has(id),id)
  const result=compare(titles,a,b)
  assert.ok(result.A>0,a)
  assert.ok(result.B>0,b)
 }
})
