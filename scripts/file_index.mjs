// Keep the original edition immutable. Only the compact size supplement is published.
import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {originals} from '../web/model.mjs'

const [, ,cache,edition='2026-12-24']=process.argv
if(!cache||!/^\d{4}-\d{2}-\d{2}$/.test(edition))throw Error('node scripts/file_index.mjs CACHE YYYY-MM-DD')
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const data=read('web/data/'+edition+'.json'), path='web/data/files-'+edition+'.json'
const out=existsSync(path)?read(path):{edition,files:{},unmatched:[]}
if(out.edition!==edition||data.edition!==edition)throw Error('Wrong edition')
const unmatched=new Set(out.unmatched)
for(const [id] of data.items){
 if(!/^tucows_[A-Za-z0-9._-]+$/.test(id))continue
 const file=join(cache,id+'.json')
 if(!existsSync(file))continue
 const raw=read(file)
 if(raw.metadata?.identifier!==id)throw Error('File list for wrong item '+id)
 const picks=originals(raw.files)
 if(!picks.length){
  if(out.files[id]||data.files[id])throw Error('Missing original for '+id)
  unmatched.add(id)
  continue
 }
 const chosen=data.files[id]
 if(chosen&&!picks.some(([name,size])=>chosen[0]===name&&chosen[1]===size))throw Error('File changed for '+id)
 if(out.files[id]&&JSON.stringify(out.files[id])!==JSON.stringify(picks))throw Error('Review changed original for '+id)
 out.files[id]=picks
 unmatched.delete(id)
}
out.unmatched=[...unmatched].sort()
out.files=Object.fromEntries(Object.keys(out.files).sort().map(k=>[k,out.files[k]]))
writeFileSync(path+'.tmp',JSON.stringify(out)+'\n')
renameSync(path+'.tmp',path)
console.log({items:Object.keys(out.files).length,files:Object.values(out.files).flat().length,unmatched:out.unmatched.length})
