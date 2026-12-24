import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {nested} from '../scripts/folder_index.mjs'
import {originals} from '../web/model.mjs'

test('folder requires both sibling manifests, public original and exactly one path separator',()=>{
 const dir='tucows_001_New_Record'
 const file=(name,opts={})=>({name:dir+'/'+name,source:'original',size:10,...opts})
 const raw=[file(dir+'_files.xml'),file(dir+'_meta.xml'),file('title.zip')]
 assert.deepEqual(nested(raw),[[dir,[['title.zip',10]]]])
 assert.deepEqual(originals(raw),[])
 assert.deepEqual(nested(raw.slice(1)),[])
 for(const f of [file('deep/title.zip'),file('a.zip',{private:true}),file('one.jpg'),file('two.zip',{source:'derivative'})])
  assert.deepEqual(nested([...raw.slice(0,2),f]),[])
})

test('real child zip does not contribute to Lotto3a totals',()=>{
 const read=name=>JSON.parse(readFileSync(new URL('../web/data/'+name+'-2026-12-24.json',import.meta.url)))
 const id='tucows_10852_Lotto3a'
 const rows=read('folders').folders[id]
 assert.deepEqual(rows.find(r=>r[0]==='tucows_10790_Psion_Pong')[1],[['psionpong.zip',4843]])
 assert.ok(read('files').files[id].every(([k])=>k!=='psionpong.zip'))
})
