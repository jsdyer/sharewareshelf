// A separate metadata reader. Neither its rows nor its file sizes can
// enter the main directory, queue or the timed-coverage denominator.
import {duration,seconds} from './model.mjs'
const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('en-CA')
function el(tag,text){const e=document.createElement(tag);e.textContent=text;return e}

export function folderBrowser(meta,byId,cfg,params,edition){
 const pane=$('folders')
 const folders=meta?.edition===edition?meta.folders:null
 const ids=Object.keys(folders||{}).filter(id=>byId.has(id))
 pane.hidden=!ids.length
 pane.open=false
 if(!ids.length)return ()=>{}
 const parents=$('parent'),q=$('inside')
 const pick=params.get('folders')
 let start=0,previous=''
 const all=ids.flatMap(id=>folders[id].map(([folder,files])=>({id,folder,files})))
 parents.replaceChildren(new Option('All enclosing items',''),...ids.map(id=>new Option(byId.get(id).title+' ('+fmt(folders[id].length)+')',id)))
 $('folderTotal').textContent=fmt(all.length)+' folders inside '+fmt(ids.length)+' records'
 $('folderSource').href='./data/folders-'+edition+'.json'
 parents.value=ids.includes(pick)?pick:pick==='all'?'':ids.includes(cfg.folderExample)?cfg.folderExample:ids[0]
 q.value=(params.get('inside')||'').slice(0,100)
 function draw(){
  const words=q.value.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
  const id=parents.value
  const state=new URLSearchParams({folders:id||'all',edition,speed:$('speed').value,eff:$('eff').value})
  if(q.value)state.set('inside',q.value)
  $('folderLink').href='#'+state
  if(previous===state.toString())return
  previous=state.toString()
  const rows=all.filter(r=>(!id||r.id===id)&&words.every(word=>(r.folder+' '+r.files.map(f=>f[0]).join(' ')).toLowerCase().includes(word)))
  const end=Math.min(rows.length,start+cfg.folderPageSize)
  const cards=rows.slice(start,end).map(r=>{
   const entry=el('div',''),link=el('a',byId.get(r.id).title+' file list ↗')
   link.href='https://archive.org/metadata/'+encodeURIComponent(r.id)+'/files'
   link.target='_blank'
   link.rel='noreferrer'
   entry.append(el('b',r.folder.replace(/^tucows_[0-9]+_/,'').replaceAll('_',' ')),link)
   for(const [name,bytes] of r.files){
    const t=duration(seconds(bytes,+$('speed').value,+$('eff').value))
    entry.append(el('code',r.folder+'/'+name),el('small',fmt(bytes)+' bytes · '+t))
   }
   return entry
  })
  $('nested').replaceChildren(...cards)
  $('folderPage').textContent=rows.length?fmt(start+1)+'–'+fmt(end)+' of '+fmt(rows.length):'No matching folder'
  $('folderPrev').disabled=!start
  $('folderNext').disabled=end>=rows.length
  $('folderRate').textContent=$('speed').value+' kbps · '+$('eff').value+'% efficiency'
 }
 parents.onchange=q.oninput=()=>{start=0;draw()}
 $('folderShowAll').onclick=()=>{q.value='';parents.value='';start=0;draw();q.focus()}
 for(const [id,d] of [['folderNext',1],['folderPrev',-1]]){
  $(id).onclick=()=>{start+=cfg.folderPageSize*d;previous='';draw();$('folderControls').scrollIntoView()}
 }
 if(pick==='all'||ids.includes(pick))pane.open=true
 return draw
}
