import {index,search,seconds,duration,originals,queueTotals} from './model.mjs'
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('en-CA')
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
const get=async key=>{const r=await fetch('./data/'+key+'.json');if(!r.ok)throw Error(key);return r.json()}
const fail=e=>{$('error').textContent='This snapshot could not load. Try reloading the page.';$('title').textContent='Catalogue unavailable';console.error(e)}
let generation=0
function setup(cfg,d,supplement){
 const version=++generation
 const basket=[], unmatched=new Set(supplement.unmatched)
 const params=new URLSearchParams(location.hash.slice(1))
 const records=index(d.items,d.files),byId=new Map(records.map(r=>[r.id,r]))
 const speed=$('speed'),eff=$('eff'),input=$('bytes'),size=cfg.pageSize
 for(const r of records){
  r.files=supplement.files[r.id]|| (r.file?[r.file]:[])
  r.file=r.file||r.files[0]
  if(r.file)r.text+=' '+r.files.map(f=>f[0]).join(' ').toLowerCase()
 }
 let selected,matches,offset,request
 function choices(id,values,all){
  const node=$(id);node.replaceChildren()
  if(all)node.add(new Option(all,''))
  for(const v of values)node.add(new Option(v,v))
 }
 choices('year',[...new Set(records.map(x=>x.year))].sort().reverse(),'All years')
 choices('subject',cfg.subjects,'All subjects')
 choices('speed',cfg.rates)
 choices('batchSpeed',cfg.rates)
 $('batchSpeed').onchange=()=>{speed.value=$('batchSpeed').value;dial()}
 $('goQueue').onclick=e=>{e.preventDefault();$('batch').scrollIntoView({block:'start'})}
 $('showTimed').onclick=()=>{
  reset();$('sized').value='yes';filter()
  $('directory').scrollIntoView({block:'start'});$('q').focus({preventScroll:true})
 }
 const timed=records.filter(x=>x.file)
 const builtIn=new Set(timed.map(r=>r.id))
 $('showTimed').textContent='Browse '+fmt(timed.length)+' timed items ↓'
 $('coverage').textContent=d.edition+' · '+fmt(records.length)+' software items, including '+fmt(records.filter(x=>!x.date).length)+' without dates. Built-in times cover '+fmt(timed.reduce((n,r)=>n+r.files.length,0))+' files across '+fmt(timed.length)+' items.'
 function controls(){
  const r=selected
  $('variants').hidden=r.files.length<2
  $('variant').replaceChildren(...r.files.map(([name,bytes])=>new Option(name+' · '+fmt(bytes)+' bytes',name)))
  if(r.file)$('variant').value=r.file[0]
  $('filename').textContent=r.file?r.file[0]+' · '+fmt(r.file[1])+' bytes':unmatched.has(r.id)?'No supported original package found':'No built-in file size for this item'
  $('lookup').hidden=Boolean(r.file)
  $('check').disabled=false
  $('notice').textContent=r.file&&!builtIn.has(r.id)?'From Internet Archive just now. Shared links open this item without repeating the request.':''
 }
 $('variant').onchange=()=>{
  selected.file=selected.files.find(f=>f[0]===$('variant').value)
  input.value='';controls();dial();filter()
 }
 $('check').onclick=async()=>{
  const r=selected,controller=new AbortController()
  request=controller
  const timer=setTimeout(()=>controller.abort(),12000)
  const active=()=>version===generation&&request===controller&&selected===r
  $('check').disabled=true;$('notice').textContent='Reading the archive file list…'
  try{
   const resp=await fetch($('meta').href+'/files',{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'})
   if(!resp.ok)throw Error('Archive unavailable')
   const files=originals((await resp.json()).result)
   if(!active())return
   if(!files.length){
    unmatched.add(r.id);controls()
    $('notice').textContent='Pictures, previews and metadata are excluded. You can still enter a size.'
    return
   }
   r.files=files;r.file=files.find(f=>f[0]===params.get('file'))||files[0]
   r.text+=' '+files.map(f=>f[0]).join(' ').toLowerCase()
   input.value='';controls();dial();paginate()
  }catch{
   if(active())$('notice').textContent='Could not read the file list. Try again, open the metadata link or enter a size.'
  }finally{clearTimeout(timer);if(active())$('check').disabled=false}
 }
 function included(r){return basket.some(x=>x.id===r.id&&x.file[0]===r.file?.[0])}
 function enqueue(r){if(r.file&&!included(r))basket.push({id:r.id,title:r.title,file:r.file})}
 function drawQueue(){
  const rate=+speed.value,efficiency=+eff.value
  const {bytes,time}=queueTotals(basket,rate,efficiency)
  $('queue').replaceChildren(...basket.map(({title,file},i)=>{
   const row=el('li',''),bar=el('i',''),remove=el('button','Remove')
   const t=seconds(file[1],rate,efficiency)
   bar.style.width=(100*t/time)+'%'
   remove.setAttribute('aria-label','Remove '+file[0])
   remove.onclick=()=>{basket.splice(i,1);drawQueue()}
   row.append(el('b',title),el('span',duration(t)),remove,el('small',file[0]+' · '+fmt(file[1])+' bytes'),bar)
   return row
  }))
  $('summary').textContent=time?duration(time)+' · '+fmt(bytes)+' bytes at '+fmt(rate)+' kbps, '+efficiency+'% efficiency':'Your queue is empty.'
  $('enqueue').disabled=!selected.file||input.value!==''||input.validity.badInput||included(selected)
  $('enqueue').textContent=included(selected)?'In queue ✓':'+ Add file to queue'
  $('clear').disabled=!basket.length
  $('batchSpeed').value=speed.value
  const key=Object.keys(cfg.queues).find(k=>cfg.queues[k].length===basket.length&&basket.every((x,i)=>x.id===cfg.queues[k][i]&&x.file[0]===byId.get(x.id).files[0]?.[0]))
  $('sharePreset').hidden=!key
  if(key)$('sharePreset').href='#'+new URLSearchParams({queue:key,speed:speed.value,eff:eff.value,edition:d.edition})
 }
 $('enqueue').onclick=()=>{enqueue(selected);drawQueue()}
 $('clear').onclick=()=>{basket.length=0;drawQueue()}
 function preset(key){
  for(const id of cfg.queues[key]){
   const r=byId.get(id)
   if(r?.files.length)enqueue({...r,file:r.files[0]})
  }
  drawQueue()
 }
 $('preset').onclick=()=>preset('pc')
 $('buddies').onclick=()=>preset('im')
 function dial(){
  const own=input.value!==''||input.validity.badInput
  const bytes=own?input.valueAsNumber:selected.file?.[1]
  const t=seconds(bytes,+speed.value,+eff.value)
  $('type').textContent=own?'Custom size':selected.file?'Selected file':'No verified size'
  $('time').textContent=duration(t)
  $('bits').textContent=t?fmt(bytes)+' bytes · '+fmt(+speed.value)+' kbps at '+eff.value+'%':own?'Enter 1 to 1 trillion whole bytes.':'Try your own size or choose a featured file.'
  const state=new URLSearchParams({item:selected.id,speed:speed.value,eff:eff.value,edition:d.edition})
  if(selected.files.length>1)state.set('file',selected.file[0])
  $('link').href='#'+state
  drawQueue()
  $('rates').replaceChildren()
  if(!t)return
  for(const rate of cfg.rates){
   const value=seconds(bytes,rate,+eff.value)
   const btn=el('button',''),bar=el('span',''),line=el('i','')
   line.style.width=(Math.min(...cfg.rates)/rate*100)+'%';bar.append(line)
   btn.setAttribute('aria-pressed',String(+speed.value===rate))
   btn.append(el('b',fmt(rate)),bar,el('span',duration(value)))
   btn.onclick=()=>{speed.value=rate;dial();$('rates').querySelector('[aria-pressed=true]').focus({preventScroll:true})}
   $('rates').append(btn)
  }
 }
 function select(r,scroll=true){
  request?.abort();request=null;selected=r;input.value='';$('custom').open=false
  $('title').textContent=r.title
  $('date').textContent=r.date?'Archive date · '+r.date:'No date in the archive record'
  $('tags').textContent=[...new Set(r.tags.filter(tag=>tag.toLowerCase()!==r.title.toLowerCase()))].slice(0,4).join(' / ')||'No further subject tags'
  controls()
  $('record').href='https://archive.org/details/'+encodeURIComponent(r.id)
  $('meta').href='https://archive.org/metadata/'+encodeURIComponent(r.id)
  document.querySelectorAll('button[data-id]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.id===r.id)))
  dial()
  if(scroll){$('title').focus({preventScroll:true});$('machine').scrollIntoView({block:'start'})}
 }
 function makeButton(r,brief){
  const b=el('button','');b.dataset.id=r.id;b.onclick=()=>select(r)
  if(brief)b.textContent=r.title
  else b.append(el('span',r.title),el('small',r.year+(r.file?' · Timed · '+fmt(r.file[1])+' B':' · '+r.id.split('_')[1])))
  b.setAttribute('aria-pressed',String(r===selected))
  return b
 }
 $('title').tabIndex=-1
 $('picks').replaceChildren(...cfg.featured.map(id=>byId.get(id)).filter(Boolean).map(r=>makeButton(r,true)))
 function paginate(){
  $('shelf').replaceChildren(...matches.slice(offset,offset+size).map(r=>makeButton(r,false)))
  if(!matches.length)$('shelf').append(el('p','No items found. Try a broader name or clear the filters.'))
  $('prev').disabled=!offset;$('next').disabled=offset+size>=matches.length
  $('random').disabled=!matches.length
  $('page').textContent=matches.length?fmt(offset+1)+'–'+fmt(Math.min(matches.length,offset+size)):'0'
 }
 function filter(){
  matches=search(records,{query:$('q').value,year:$('year').value,subject:$('subject').value,sized:Boolean($('sized').value),order:$('sized').value})
  $('total').textContent=fmt(matches.length)+' of '+fmt(records.length)+' items'
  offset=0;paginate()
 }
 function reset(){for(const id of ['sized','subject','year','q'])$(id).value='';filter()}
 $('random').onclick=()=>select(matches[Math.floor(Math.random()*matches.length)])
 $('reset').onclick=reset
 for(const id of ['sized','subject','year','q'])$(id).oninput=filter
 for(const [id,step] of [['prev',-1],['next',1]])$(id).onclick=()=>{offset+=step*size;paginate();$('shelf').scrollIntoView({block:'start'});$('shelf').firstChild.focus({preventScroll:true})}
 speed.onchange=eff.onchange=input.oninput=dial
 const opened=byId.get(params.get('item'))
 if(opened&&params.has('file'))opened.file=opened.files.find(f=>f[0]===params.get('file'))||opened.file
 speed.value=cfg.rates.includes(+params.get('speed'))?+params.get('speed'):cfg.defaultRate
 eff.value=['65','80','90','100'].includes(params.get('eff'))?params.get('eff'):'100'
 select(byId.get(params.get('item'))||byId.get(cfg.featured[0])||records[0],false)
 reset()
 const key=params.get('queue')
 if(Object.hasOwn(cfg.queues,key)){
  preset(key);$('batch').scrollIntoView({block:'start'})
 }
}
async function start(){
 const cfg=await get('settings'),menu=$('edition')
 for(const k of cfg.editions)menu.add(new Option(k,k))
 const open=async k=>{
  menu.value=k
  const [d,extra]=await Promise.all([get(k),get('files-'+k).catch(()=>null)])
  if(menu.value!==k)return
  const available=extra?.edition===k
  $('error').textContent=available?'':'The extra size index is unavailable. Featured picks and individual checks still work.'
  setup(cfg,d,available?extra:{files:{},unmatched:[]})
 }
 const fromURL=()=>{const k=new URLSearchParams(location.hash.slice(1)).get('edition');open(cfg.editions.includes(k)?k:cfg.editions.at(-1)).catch(fail)}
 menu.onchange=()=>open(menu.value).catch(fail)
 window.addEventListener('hashchange',()=>{if(location.hash!=='#batch')fromURL()});fromURL()
}
start().catch(fail)
