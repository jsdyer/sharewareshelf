export function seconds(bytes,speed,efficiency) {
 if(!Number.isSafeInteger(bytes)||bytes<1||bytes>1e12||!(speed>0)||!(efficiency>0&&efficiency<=100))return null
 return Math.ceil(bytes*8/(speed*1000*(efficiency/100)))
}
export function duration(t){
 if(!t)return '—'
 return [[86400,'d'],[3600,'h'],[60,'min'],[1,'s']].map(([n,unit])=>{
  const part=Math.floor(t/n);t%=n
  return part?part+' '+unit:''
 }).filter(Boolean).join(' ')
}
export function index(items,files){
 return items.map(([id,title,date,tags])=>({id,title,date,tags,file:files[id],
  year:date?.slice(0,4)||'Undated',text:[id,title,...tags].join(' ').toLowerCase()}))
}
export function search(records,{query='',year='',subject='',sized=false,order=''}){
 const words=query.trim().toLowerCase().split(/\s+/)
 const matches=records.filter(r=>(!sized||r.file)&&(!year||r.year===year)&&(!subject||r.tags.some(t=>t.toLowerCase()===subject.toLowerCase()))&&words.every(s=>r.text.includes(s)))
 if(order==='large'||order==='small'){
  const sign=order==='large'?-1:1
  return matches.filter(r=>r.file).sort((a,b)=>sign*(a.file[1]-b.file[1]))
 }
 return matches
}

// An archive item's total also counts previews and administrative files.
// The same allowlist is used by the offline indexer and the optional lookup.
const packageName=/\.(exe|zip|sitx?|bin|gz|tgz|tar|bz2|tbz2?|xz|7z|rar|hqx|dmg|sea|cpt|rpm|deb|jar|cab|msi|prc|pdb|sis|ipk|lzh|lha|arj|ace|pkg|xpi|wsz|wal|z)$/i
export function originals(files){
 if(!Array.isArray(files))throw Error('File list unavailable')
 const matches=new Map()
 for(const f of files){
  if(f?.source!=='original'||f.private===true||f.private==='true'||typeof f.name!=='string')continue
  if(!packageName.test(f.name)||f.name.includes('/')||f.name.includes('\\')||/[\x00-\x1f]/.test(f.name)||/(_meta|_files|_archive|_thumb|_jp2)\b/i.test(f.name))continue
  if(!/^[1-9][0-9]*$/.test(String(f.size))||+f.size>1e12)continue
  if(matches.has(f.name)&&matches.get(f.name)!==+f.size)throw Error('Conflicting sizes')
  matches.set(f.name,+f.size)
 }
 return [...matches.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0)
}

export function queueTotals(queue,speed,eff){
 const bytes=queue.reduce((total,entry)=>total+entry.file[1],0)
 const time=queue.reduce((total,entry)=>total+seconds(entry.file[1],speed,eff),0)
 return {time,bytes}
}
