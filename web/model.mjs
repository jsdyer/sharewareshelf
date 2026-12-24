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
export function search(records,{query='',year='',subject='',sized=false}){
 const words=query.trim().toLowerCase().split(/\s+/)
 return records.filter(r=>(!sized||r.file)&&(!year||r.year===year)&&(!subject||r.tags.some(t=>t.toLowerCase()===subject.toLowerCase()))&&words.every(s=>r.text.includes(s)))
}
