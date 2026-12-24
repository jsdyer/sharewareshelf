import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {originals,previews} from '../web/model.mjs'

const entry=(name,size='50',fields={})=>({source:'original',name,size,...fields})

test('desktop extras, source and reviewed originals survive compact metadata',()=>{
 const names=['spin.ANI','arrow.cur','clock.ico','screen.scr','sample.c','wizard.lnw','provahttp.pl']
 const records=[...names.map(n=>entry(n)),entry('p4_linux2.4.0','240164'),
  entry('eurocalcosxsit',952312),entry('p4web_linux2.4.0','1210792'),entry('jyteosxsit',12404220)]
 const picks=originals([...records,entry('other.0'),entry('unknown',77,{operatingsystem:'Console'})])
 assert.deepEqual(picks.map(p=>p[0]),records.map(x=>x.name).sort())
 assert.deepEqual(originals(picks.map(([name,size])=>entry(name,size))),picks)
 assert.deepEqual(originals([entry('p4_linux2.4.0','240165'),entry('abc.osxsit',952312),
  entry('unconfirmed',50,{operatingsystem:'Windows'}),entry('image.ico',50,{format:'Item Image'}),
  entry('shot.exe',50,{title:'Screenshot of this program'})]),[])
})

test('only original previews are eligible and no preview times a software item',()=>{
 const original=entry('night-640x480.jpg',29947,{format:'Item Image',title:'Screenshot of Night'})
 const images=[original,original,entry('another.jpe'),entry('view.GIF'),entry('thumb.jpg'),
  entry('__ia_thumb.jpg'),entry('tile.png',2,{format:'Item Tile'}),entry('night.jpg',2,{source:'derivative'})]
 const pics=[['another.jpe',50],['night-640x480.jpg',29947],['view.GIF',50]]
 assert.deepEqual(originals(images),[])
 assert.deepEqual(previews(images),pics)
 assert.deepEqual(previews([...images,entry('actual.zip')]),[])
 assert.throws(()=>previews([original,entry(original.name,1)]),/Conflicting/)
})

test('previews and packages reject private, unsafe, invalid and administrative records',()=>{
 for(const ext of ['jpg','exe']){
  const n='test.'+ext
  const invalid=[null,{},entry('nested/'+n),entry('other\\'+n),entry('\n'+n),entry('test_meta.'+ext),
   entry('_reviews.'+ext),entry('test_jp2.'+ext),entry('a_thumb.'+ext),entry(n,5,{format:'Metadata'}),
   ...['True',true,1,'1'].map(value=>entry(n,5,{private:value})),
   ...[0,-2,'1.2','Infinity',' 57',1e12+1,['42'],null].map(size=>entry(n,size))]
  assert.deepEqual(originals(invalid),[])
  assert.deepEqual(previews(invalid),[])
 }
})

const script=fileURLToPath(new URL('../scripts/file_index.mjs',import.meta.url))
function sandbox(t){
 const cwd=mkdtempSync(join(tmpdir(),'shelf-test-'))
 t.after(()=>rmSync(cwd,{recursive:true,force:true}))
 const edition='2026-01-01',cache=join(cwd,'cache'),data=join(cwd,'web/data')
 mkdirSync(cache)
 mkdirSync(data,{recursive:true})
 const path=join(data,'files-'+edition+'.json')
 const save=(p,x)=>writeFileSync(p,JSON.stringify(x))
 save(join(data,edition+'.json'),{edition,items:['a','b','c','d'].map(s=>['tucows_'+s]),files:{tucows_a:['a.exe',8]}})
 const put=(key,files,identifier=key)=>save(join(cache,'tucows_'+key+'.json'),{metadata:{identifier:'tucows_'+identifier},files})
 const run=(err=null)=>{
  const result=spawnSync(process.execPath,[script,cache,edition],{cwd,encoding:'utf8'})
  if(err){
   assert.notEqual(result.status,0)
   assert.match(result.stderr,err)
   assert.equal(existsSync(path+'.tmp'),false)
  }else assert.equal(result.status,0,result.stderr)
  return JSON.parse(readFileSync(path))
 }
 return {edition,put,run,path,save}
}

test('cache growth preserves legacy picks, adds variants and promotes previews exactly once',t=>{
 const {edition,put,run,path,save}=sandbox(t)
 save(path,{edition,files:{tucows_a:[['a.exe',8]]},unmatched:['tucows_b']})
 put('a',[entry('a.exe',8),entry('mac.sit',123)])
 put('b',[entry('art.jpg'),entry('__ia_thumb.jpg')])
 put('c',[])
 const first=run()
 assert.deepEqual(first,{edition,files:{tucows_a:[['a.exe',8],['mac.sit',123]]},
  previews:{tucows_b:[['art.jpg',50]]},unmatched:['tucows_b','tucows_c']})
 const before=readFileSync(path)
 run()
 assert.deepEqual(readFileSync(path),before)
 put('b',[entry('art.jpg'),entry('new.ani',73)])
 const next=run()
 assert.deepEqual(next.previews,{})
 assert.deepEqual(next.files.tucows_b,[['new.ani',73]])
 assert.deepEqual(next.unmatched,['tucows_c'])
})

test('missing cache records stay unchecked and conflicting refreshes leave the last good index intact',t=>{
 const {put,run}=sandbox(t)
 put('b',[entry('b.gif')])
 const good=run()
 assert.deepEqual(good.files,{tucows_a:[['a.exe',8]]})
 assert.deepEqual(good.unmatched,['tucows_b'])
 put('b',[entry('b.gif',71)])
 assert.deepEqual(run(/changed or missing/),good)
 put('b',[],'d')
 assert.deepEqual(run(/wrong item/),good)
 put('b',null)
 assert.deepEqual(run(/File list unavailable/),good)
 put('a',[entry('a.exe',9)])
 assert.deepEqual(run(/changed or missing/),good)
})

test('partial cache runs validate prior entries before publishing',t=>{
 const {edition,run,path,save}=sandbox(t)
 for(const [entry,pattern] of [
  [{files:{tucows_foreign:[['file.zip',1]]}},/Unknown item/],
  [{previews:{tucows_b:[['b.gif',7]]}},/Conflicting status/],
  [{files:{tucows_b:[['other/fake.zip',7]]}},/Invalid supplement entry/],
  [{files:{tucows_b:[['b.zip',4,'extra field']]}},/Invalid supplement entry/],
  [{edition:'2000-01-01'},/Wrong edition/]
 ]){
  const old={edition,files:{},unmatched:[],...entry}
  save(path,old)
  assert.deepEqual(run(pattern),old)
 }
})

test('a reviewed startup screen is distinct from its screenshot',()=>{
 const bitmap=entry('tekken.bmp',129078,{format:'Bitmap Image',operatingsystem:'Win 98'})
 const screenshot=entry('tekken.jpg',15696,{format:'JPEG',title:'Screenshot of Tekken'})
 assert.deepEqual(originals([bitmap,screenshot,entry('different.bmp',129078)]),[['tekken.bmp',129078]])
 assert.deepEqual(originals([{...bitmap,title:'Screenshot of another item'}]),[])
 assert.deepEqual(previews([bitmap,screenshot]),[])
})

test('disc images, shell installers and reviewed version-number names',()=>{
 const names=[entry('recovery.ISO'),entry('installer.sh'),entry('sarep-1.1',6924),entry('for2html1.3',12754)]
 assert.equal(originals(names).length,names.length)
 assert.deepEqual(originals([entry('sarep-1.1',6925),entry('not-a-package.1',6924)]),[])
})

test('a contradictory archive screenshot label needs exact evidence',()=>{
 const id='tucows_34374_HandyShopper'
 const file=entry('handyshopper.zip',89019,{format:'Item Image',title:'Screenshot of HandyShopper'})
 assert.deepEqual(originals([file],id),[['handyshopper.zip',89019]])
 assert.deepEqual(originals([file],'tucows_other'),[])
 assert.deepEqual(originals([{...file,size:89020}],id),[])
 assert.deepEqual(originals([{...file,private:true}],id),[])
})
