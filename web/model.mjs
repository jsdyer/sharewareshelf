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
 const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean)
 const matches=records.filter(r=>(!sized||r.file)&&(!year||r.year===year)&&(!subject||r.tags.some(t=>t.toLowerCase()===subject.toLowerCase()))&&words.every(s=>r.text.includes(s)))
 if(order==='large'||order==='small'){
  const sign=order==='large'?-1:1
  return matches.filter(r=>r.file).sort((a,b)=>sign*(a.file[1]-b.file[1]))
 }
 return matches
}

// Keep all matches. For duplicate titles, show the featured package first.
export function titleMatchesFirst(rows,query,featured){
 const q=query.trim().toLowerCase()
 if(!q)return rows
 const picks=[],exact=[],others=[]
 for(const row of rows){
  if(row.title.toLowerCase()!==q)others.push(row)
  else if(featured.includes(row.id))picks.push(row)
  else exact.push(row)
 }
 return picks.concat(exact,others)
}

// An archive item's total also counts previews and administrative files.
// The same allowlist is used by the offline indexer and the optional lookup.
const packageName=/\.(exe|zip|sitx?|bin|gz|tgz|tar|bz2|tbz2?|xz|7z|rar|hqx|dmg|sea|cpt|rpm|deb|jar|cab|msi|prc|pdb|sis|ipk|lzh|lha|arj|ace|pkg|xpi|wsz|wal|z|ani|cur|ico|scr|c|lnw|pl|iso|sh)$/i
const previewName=/\.(gif|jpe?g|jpe|png|bmp|webp|tiff?|jfif)$/i
// These originals have an OS in the archive's file metadata but no typical software
// extension. Match the reviewed name and byte count, never a generic ".0".
const reviewed=new Map([
 ['disi-poll-1.0.0',3023],    // tucows_54305_DiSi-poll (Console)
 ['snavelysit',950255],          // tucows_205635_Snavely (Mac Classic)
 ['linuxq3sdk-201.x86.run',7806403], // tucows_72093_Quake_III_SDK (X11)
 ['tabla.tz',9926],              // tucows_10531_Tabla (Console)
 ['startrekchris.asp',974653],   // tucows_241181_Star_Trek_Christine_Chapel (Win Me)
 ['killklez.com',237568],        // tucows_261028_killklez (Win XP)
 ['backup_php.rename',5023],     // tucows_329439_backup_dot_php (X11)
 ['gtk-font-hack-0.2-gtk-1.2.6.diff',19955], // tucows_52653_gtk-font-hack (X11)
 ['perfwiz-2.3.0.0-en.bff',972800], // tucows_168281_Automatos_Performance_Wizard (Console)
 ['badpad.static',2646380],   // tucows_221993_BadPad (X11)
 ['apexracingosxsit',931509], // tucows_350575_Apex_Racing (Mac OS X)
 ['for2html1.3',12754],       // tucows_50462_for2html (Console)
 ['sarep-1.1',6924],          // tucows_8644_Sarep (Console)
 ['starfishosxg4sit',435235], // tucows_204415_Starfish (Mac OS X)
 ['tekken.bmp',129078],       // tucows_23566_Tekken (Win 98 startup screen, separate JPG screenshot)
 ['pilot-bin.linux',486046],  // tucows_8554_Pilot
 ['p4_linux2.4.0',240164],       // tucows_175324_Perforce_Command_Line_Client
 ['p4web_linux2.4.0',1210792],   // tucows_175327_Perforce_Web_Client
 ['p4d_linux2.4.0',1068160],     // tucows_175330_Perforce_Server_Program
 ['eurocalcosxsit',952312],      // tucows_206796_EuroCalc (Mac OS X)
 ['jyteosxsit',12404220],        // tucows_368082_Jyte (Mac OS X)
])
function eligible(f){
 if(f?.source!=='original'||![undefined,false,'false',0,'0'].includes(f.private))return false
 const name=f.name
 if(typeof name!=='string'||!name.trim()||/[\/\\\x00-\x1f\x7f]/.test(name))return false
 if(/(_meta|_files|_archive|_thumb|_jp2|_reviews|_scandata)\b/i.test(name))return false
 if(/^(Item Tile|Metadata)$/i.test(f.format))return false
 return (typeof f.size==='string'||typeof f.size==='number')&&/^[1-9][0-9]*$/.test(String(f.size))&&+f.size<=1e12
}
function select(files,images,id){
 if(!Array.isArray(files))throw Error('File list unavailable')
 const matches=new Map()
 for(const f of files){
  if(!eligible(f))continue
  if(images){
   if(!previewName.test(f.name)||/^thumb(nail)?\./i.test(f.name))continue
  }else{
   // The archive calls this ZIP a screenshot. Its public member list
   // contains HandyShop2.prc, faq.txt and readme.txt (see README).
   const handy=id==='tucows_34374_HandyShopper'&&f.name==='handyshopper.zip'&&+f.size===89019
   if(!handy&&(/^(Item Image|Animated GIF|GIF|PNG|JPEG)$/i.test(f.format)||/^screenshot\b/i.test(f.title)))continue
   if(!packageName.test(f.name)&&reviewed.get(f.name)!==+f.size)continue
  }
  if(matches.has(f.name)&&matches.get(f.name)!==+f.size)throw Error('Conflicting sizes')
  matches.set(f.name,+f.size)
 }
 return [...matches.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0)
}
export function originals(files,id){
 return select(files,false,id)
}
// Some wallpaper records contain only a screenshot and an IA thumbnail.
// Keep image byte counts separate. They cannot establish a package size.
export function previews(files,id){
 return originals(files,id).length?[]:select(files,true,id)
}

export function queueTotals(queue,speed,eff){
 const bytes=queue.reduce((total,entry)=>total+entry.file[1],0)
 const time=queue.reduce((total,entry)=>total+seconds(entry.file[1],speed,eff),0)
 return {time,bytes}
}

// Budgets count titles once using the selected original. Binary search
// keeps the count and the shelf filter on the same exact byte boundary.
export function byteLimit(minutes,kbps,eff){
 if(!Number.isInteger(minutes)||minutes<1||minutes>1440||!Number.isFinite(kbps)||kbps<=0||!Number.isInteger(eff)||eff<1||eff>100)return 0
 return Math.floor(minutes*60*Math.round(kbps*1000)*eff/800)
}
export function distribution(rows){
 const bytes=rows.filter(r=>r.file).map(r=>r.file[1]).sort((a,b)=>a-b)
 const n=bytes.length
 return {
  n,median:n?(bytes[Math.floor((n-1)/2)]+bytes[Math.floor(n/2)])/2:null,
  count(limit){
   let lo=0,hi=n
   while(lo<hi){
    const mid=(lo+hi)>>>1
    if(bytes[mid]<=limit)lo=mid+1
    else hi=mid
   }
   return lo
  }
 }
}
export function coverage(rows,mode,limit){
 switch(mode){
  case 'fit':return rows.filter(r=>r.file&&r.file[1]<=limit)
  case 'long':return rows.filter(r=>r.file&&r.file[1]>limit)
  case 'preview':return rows.filter(r=>!r.file&&r.previews?.length)
  case 'missing':return rows.filter(r=>!r.file&&!r.previews?.length)
  case 'yes':case 'large':case 'small':return search(rows,{sized:true,order:mode})
  default:return rows
 }
}
export function exportTimes(matches,rate,eff){
 const cell=v=>{
  const text=String(v)
  return '"'+(/^[\s]*[-+=@]/.test(text)?"'":"")+text.replace(/"/g,'""')+'"'
 }
 const rows=[['archive_id','title','item_date','package','bytes','kbps','efficiency_percent','seconds','archive_record']]
 for(const r of matches)if(r.file)rows.push([r.id,r.title,r.date||'',...r.file,rate,eff,seconds(r.file[1],rate,eff),'https://archive.org/details/'+encodeURIComponent(r.id)])
 return rows.map(row=>row.map(cell).join(',')).join('\r\n')
}

// One FAT12 floppy, 512-byte sectors. Reserve boot, two FATs and root directory.
export const diskBytes=(2880-1-2*9-14)*512
export function boundaries(rows,limit){
 let below=null,above=null
 for(const r of rows){
  if(!r.file)continue
  const bytes=r.file[1]
  if(bytes<=limit){
   if(!below||bytes>below.file[1])below=r
  }else if(!above||bytes<above.file[1])above=r
 }
 return {below,above}
}

export function mixedPackages(rows,limit){
 return rows.filter(r=>r.files.length>1&&r.files.some(f=>f[1]<=limit)&&r.files.some(f=>f[1]>limit))
}
