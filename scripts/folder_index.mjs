// Preserve the parent item as provenance. These are child paths, never
// alternative downloads of the enclosing title or independent IA items.
import {readFileSync,writeFileSync,existsSync,renameSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {originals} from '../web/model.mjs'

export function nested(files){
 const grouped=new Map()
 for(const file of files){
  if(file.source!=='original'||![undefined,false,'false',0,'0'].includes(file.private))continue
  const parts=file.name?.split('/')||[]
  if(parts.length!==2||!/^tucows_[0-9]+_[A-Za-z0-9._-]+$/.test(parts[0]))continue
  const [id,name]=parts
  if(!grouped.has(id))grouped.set(id,[])
  grouped.get(id).push({...file,name})
 }
 const entries=[]
 for(const [id,folder] of grouped){
  const names=new Set(folder.map(f=>f.name))
  if(!names.has(id+'_files.xml')||!names.has(id+'_meta.xml'))continue
  const matches=originals(folder)
  if(matches.length)entries.push([id,matches])
 }
 return entries.sort(([a],[b])=>a<b?-1:a>b?1:0)
}
export function collect(cache,edition){
 if(!cache||!/^\d{4}-\d{2}-\d{2}$/.test(edition))throw Error('node scripts/folder_index.mjs CACHE YYYY-MM-DD')
 const read=p=>JSON.parse(readFileSync(p,'utf8'))
 const data=read('web/data/'+edition+'.json'),path='web/data/folders-'+edition+'.json'
 const old=existsSync(path)?read(path):{edition,folders:{}}
 if(data.edition!==edition||old.edition!==edition)throw Error('Wrong edition')
 const ids=new Set(data.items.map(([k])=>k)),out=new Map(Object.entries(old.folders))
 for(const id of ids){
  if(!/^tucows_[A-Za-z0-9_.-]+$/.test(id))throw Error('Invalid identifier')
  const p=join(cache,id+'.json')
  if(!existsSync(p))continue
  const raw=read(p)
  if(raw.metadata?.identifier!==id)throw Error('Item mismatch '+id)
  const found=nested(raw.files)
  if(out.has(id)&&JSON.stringify(out.get(id))!==JSON.stringify(found))throw Error('Review changes in '+id)
  if(found.length)out.set(id,found)
 }
 const owners=new Set()
 for(const [id,entries] of out){
  if(!ids.has(id))throw Error('Unknown enclosing item')
  for(const [child,files] of entries){
   if(!/^tucows_[0-9]+_[A-Za-z0-9._-]+$/.test(child)||!files.length||JSON.stringify(files)!==JSON.stringify(originals(files.map(([name,size])=>({source:'original',name,size})))))throw Error('Invalid folder '+child)
   owners.add(child)
  }
 }
 const folders=Object.fromEntries([...out].sort(([a],[b])=>a<b?-1:a>b?1:0))
 const entries=Object.values(folders).flat()
 writeFileSync(path+'.tmp',JSON.stringify({edition,folders})+'\n')
 renameSync(path+'.tmp',path)
 console.log({parents:out.size,folders:entries.length,files:entries.reduce((n,r)=>n+r[1].length,0),distinctNames:owners.size,inCatalogue:[...owners].filter(k=>ids.has(k)).length})
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)collect(process.argv[2],process.argv[3])
