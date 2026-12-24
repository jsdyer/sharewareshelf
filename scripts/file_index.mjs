// Keep the original edition immutable. Only the compact size supplement is published.
import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {originals,previews} from '../web/model.mjs'

const [, ,cache,edition='2026-12-24']=process.argv
if(!cache||!/^\d{4}-\d{2}-\d{2}$/.test(edition))throw Error('node scripts/file_index.mjs CACHE YYYY-MM-DD')
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const data=read('web/data/'+edition+'.json'), path='web/data/files-'+edition+'.json'
const old=existsSync(path)?read(path):{edition,files:{},unmatched:[]}
if(old.edition!==edition||data.edition!==edition)throw Error('Wrong edition')
const ids=new Set(data.items.map(([id])=>id))
if(!Array.isArray(old.unmatched)||Array.isArray(old.files)||Array.isArray(old.previews))throw Error('Invalid supplement')
const files=old.files, images=old.previews??{}, unmatched=new Set(old.unmatched)
for(const id of [...Object.keys(files),...Object.keys(images),...unmatched,...Object.keys(data.files)]){
 if(!ids.has(id)||!/^tucows_[A-Za-z0-9._-]+$/.test(id))throw Error('Unknown item '+id)
 if(((files[id]||data.files[id])&&unmatched.has(id))||(images[id]&&!unmatched.has(id)))throw Error('Conflicting status for '+id)
}
// A fresh index starts with the edition's manually reviewed originals.
// A later pass may recover extra variants, but changed or missing bytes
// for any previous pick require review before replacing the supplement.
function checkPrevious(previous,picks,id){
 const sizes=new Map(picks)
 for(const [name,size] of previous){
  if(sizes.get(name)!==size)throw Error('Review changed or missing original for '+id+' / '+name)
 }
}
for(const [id,pick] of Object.entries(data.files)){
 files[id]??=[pick]
 checkPrevious([pick],files[id],id)
}
for(const id of ids){
 if(!/^tucows_[A-Za-z0-9._-]+$/.test(id))continue
 const file=join(cache,id+'.json')
 if(!existsSync(file))continue
 const raw=read(file)
 if(raw.metadata?.identifier!==id)throw Error('File list for wrong item '+id)
 const picks=originals(raw.files,id)
 if(files[id])checkPrevious(files[id],picks,id)
 if(picks.length){
  files[id]=picks
  delete images[id]
  unmatched.delete(id)
 }else{
  const pics=previews(raw.files,id)
  if(images[id])checkPrevious(images[id],pics,id)
  if(pics.length)images[id]=pics
  unmatched.add(id)
 }
}
// A partial run retains entries that were not rechecked. Never carry
// through foreign fields, invalid sizes or previously invalid names.
for(const [records,select] of [[files,originals],[images,previews]]){
 for(const [id,rows] of Object.entries(records)){
  const raw=rows.map(([name,size])=>({source:'original',name,size}))
  if(!rows.length||JSON.stringify(select(raw))!==JSON.stringify(rows))throw Error('Invalid supplement entry for '+id)
 }
}
// "unmatched" always means no recognized software file. Preview-only
// titles form a subset, so old readers and partial cache runs still work.
const sorted=obj=>Object.fromEntries(Object.keys(obj).sort().map(k=>[k,obj[k]]))
const out={edition,files:sorted(files),previews:sorted(images),unmatched:[...unmatched].sort()}
writeFileSync(path+'.tmp',JSON.stringify(out)+'\n')
renameSync(path+'.tmp',path)
const items=Object.keys(files).length, previewItems=Object.keys(images).length
const checked=items+unmatched.size
console.log({items,files:Object.values(files).flat().length,previewItems,previews:Object.values(images).flat().length,
 unmatched:unmatched.size,empty:unmatched.size-previewItems,checked,remaining:ids.size-checked})
