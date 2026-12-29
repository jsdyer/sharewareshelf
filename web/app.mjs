import {mixes} from './skin-mixes.mjs'
import {folderBrowser} from './folders.mjs'
import {mixedPackages,diskBytes,boundaries,index,search,titleMatchesFirst,seconds,duration,originals,previews,queueTotals,distribution,coverage,byteLimit,exportTimes} from './model.mjs'
const $=id=>document.getElementById(id),fmt=new Intl.NumberFormat('en-CA').format
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
const get=async key=>{const r=await fetch('./data/'+key+'.json');if(!r.ok)throw Error(key);return r.json()}
const fail=e=>{$('error').textContent='This snapshot could not load. Try reloading the page.';$('title').textContent='Catalogue unavailable';console.error(e)}
let generation=0
function setup(cfg,d,supplement,folders){
 const version=++generation
 const basket=[], unmatched=new Set(supplement.unmatched)
 $('snapshot').textContent='Snapshot · '+d.edition
 const params=new URLSearchParams(location.hash.slice(1))
 const records=index(d.items,d.files),byId=new Map(records.map(r=>[r.id,r]))
 const speed=$('speed'),eff=$('eff'),input=$('bytes'),size=cfg.pageSize
 for(const r of records){
  r.files=supplement.files[r.id]|| (r.file?[r.file]:[])
  r.file=r.file||r.files[0]
  r.defaultName=r.file?.[0]
  r.previews=supplement.previews?.[r.id]||[]
  if(r.file)r.text+=' '+r.files.map(f=>f[0]).join(' ').toLowerCase()
 }
 let selected,matches,offset,request,group,stats,previousRate
 function choices(id,values,all){
  const node=$(id);node.replaceChildren()
  if(all)node.add(new Option(all,''))
  for(const v of values)node.add(new Option(v,v))
 }
 choices('year',[...new Set(records.map(x=>x.year))].sort().reverse(),'All years')
 choices('subject',cfg.subjects,'All subjects')
 choices('speed',cfg.rates)
 choices('batchSpeed',cfg.rates)
 choices('budgetSpeed',cfg.rates)
 $('budgetEff').replaceChildren(...Array.from(eff.options,o=>o.cloneNode(true)))
 $('budgetSpeed').onchange=()=>{speed.value=$('budgetSpeed').value;dial()}
 $('budgetEff').onchange=()=>{eff.value=$('budgetEff').value;dial()}
 $('goBudget').onclick=e=>{e.preventDefault();$('budget').scrollIntoView({block:'start'})}
 $('minutes').value=byteLimit(+params.get('minutes'),56,100)?+params.get('minutes'):cfg.defaultMinutes
 $('minutes').oninput=apply
 const disks=$('disks')
 disks.replaceChildren(...cfg.diskChoices.map(n=>new Option(n===1?'1 floppy':n+' floppies',n)))
 if(cfg.diskChoices.includes(+params.get('disk')))disks.value=params.get('disk')
 disks.onchange=apply
 $('goDisk').onclick=e=>{e.preventDefault();$('floppy').scrollIntoView({block:'start'})}
 $('smallDisk').onclick=()=>browse('disk')
 $('bigDisk').onclick=()=>browse('overdisk')
 $('switchDisk').onclick=()=>browse('split')
 $('goAll').onclick=e=>{e.preventDefault();$('marathon').scrollIntoView({block:'start'})}
 choices('allSpeed',cfg.rates)
 $('allEff').replaceChildren(...Array.from(eff.options,o=>o.cloneNode(true)))
 $('allSpeed').onchange=()=>{speed.value=$('allSpeed').value;dial()}
 $('allEff').onchange=()=>{eff.value=$('allEff').value;dial()}
 $('v90').onclick=()=>{speed.value='53.2';eff.value='90';dial()}
 function wholeShelf(link){
  $('allSpeed').value=speed.value
  $('allEff').value=eff.value
  const {time,bytes}=queueTotals(group.filter(r=>r.file),+speed.value,+eff.value)
  $('wholeTime').textContent=time?duration(time):'No timed titles for these filters'
  $('wholeBytes').textContent=fmt(stats.n)+' titles · '+fmt(bytes)+' bytes at '+fmt(+speed.value)+' kbps and '+eff.value+'% efficiency'
  const hash=new URLSearchParams(link)
  hash.delete('minutes');hash.delete('sized');hash.set('all','1')
  $('wholeLink').href='#'+hash
 }
 function media(bytes){
  const n=Math.ceil(bytes/diskBytes)
  return fmt(n)+(n===1?' floppy':' floppies')+(n>1?' with perfect splitting':'')
 }
 function showDisks(link){
  const capacity=diskBytes*+disks.value,fit=stats.count(capacity)
  const {below,above}=boundaries(group,capacity)
  const unit=+disks.value===1?'1 disk':disks.value+' disks'
  $('diskCount').textContent=stats.n?fmt(fit)+' of '+fmt(stats.n)+' titles fit on '+unit:'No known sizes for these filters'
  $('diskPercent').textContent=stats.n?(fit/stats.n*100).toFixed(1)+'%':'—'
  $('diskCapacity').textContent=fmt(capacity)+' usable bytes'+(+disks.value>1?' · '+fmt(fit-stats.count(diskBytes))+' more titles than on one disk':'')
  $('smallDisk').disabled=!below
  $('bigDisk').disabled=!above
  $('edges').replaceChildren()
  for(const r of [below,above]){
   if(!r)continue
   const gap=capacity-r.file[1],btn=el('button','')
   const amount=fmt(Math.abs(gap))+(Math.abs(gap)===1?' byte':' bytes')
   btn.append(el('span',gap===0?'Exact fit':gap>0?amount+' to spare':amount+' too big'),el('b',r.title+' ↗'),el('small',r.file[0]+' · '+fmt(r.file[1])+' B'))
   btn.onclick=()=>select(r)
   $('edges').append(btn)
  }
  const hash=new URLSearchParams(link)
  if(!['fit','long'].includes(hash.get('sized')))hash.delete('minutes')
  hash.set('disk',disks.value);hash.set('view','disk')
  $('diskLink').href='#'+hash
  const mixed=mixedPackages(group,capacity)
  $('variantDisk').hidden=!mixed.length
  $('variantCount').textContent='For '+fmt(mixed.length)+(mixed.length===1?' title':' titles')+', the answer depends on which file you pick.'
  return {capacity,mixed}
 }
 function browse(mode){
  $('sized').value=mode;apply()
  $('library').open=$('refine').open=true
  $('directory').scrollIntoView({block:'start'})
 }
 $('fits').onclick=()=>browse('fit')
 $('long').onclick=()=>browse('long')
 $('csv').onclick=()=>{
  const link=el('a','')
  link.download='shareware-shelf-'+d.edition+'.csv'
  link.href=URL.createObjectURL(new Blob([exportTimes(matches,+speed.value,+eff.value)],{type:'text/csv;charset=utf-8'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2500)
 }
 $('catalogueJSON').href='./data/'+d.edition+'.json'
 $('filesJSON').href='./data/files-'+d.edition+'.json'
 $('filesJSON').hidden=supplement.available===false
 $('batchSpeed').onchange=()=>{speed.value=$('batchSpeed').value;dial()}
 $('goQueue').onclick=e=>{e.preventDefault();$('batch').scrollIntoView({block:'start'})}
 $('showTimed').onclick=()=>{
  reset();browse('yes');$('q').focus({preventScroll:true})
 }
 const timed=records.filter(x=>x.file)
 // Only titles with an alternate package can add a variant to a saved link.
 const withVariants=timed.filter(r=>r.files.some(([name])=>name!==r.defaultName))
 const builtIn=new Set(timed.map(r=>r.id))
 $('showTimed').textContent='Browse '+fmt(timed.length)+' timed items ↑'
 $('coverage').textContent=d.edition+' · '+fmt(records.length)+' software items, including '+fmt(records.filter(x=>!x.date).length)+' without dates. Built-in times cover '+fmt(timed.reduce((n,r)=>n+r.files.length,0))+' files across '+fmt(timed.length)+' items.'
 const pictured=records.filter(r=>!r.file&&r.previews.length)
 const checked=timed.length+unmatched.size
 $('coverage').textContent+=' File lists checked for '+fmt(checked)+' of '+fmt(records.length)+' items. Counts below describe this edition before any live checks.'
 const audit=(count,label,mode)=>{
  const button=el('button','')
  button.append(el('strong',fmt(count)),el('span',label))
  button.onclick=()=>{reset();browse(mode)}
  button.disabled=!count
  return button
 }
 $('audit').replaceChildren(audit(timed.length,'Timed titles','yes'),audit(pictured.length,'Image only','preview'),audit(records.length-timed.length-pictured.length,'No file size','missing'))
 function controls(){
  const r=selected
  $('variants').hidden=r.files.length<2
  $('variant').replaceChildren(...r.files.map(([name,bytes])=>new Option(name+' · '+fmt(bytes)+' bytes',name)))
  if(r.file)$('variant').value=r.file[0]
  $('filename').textContent=r.file?r.file[0]+' · '+fmt(r.file[1])+' bytes':unmatched.has(r.id)?'No supported original package found':'No built-in file size for this item'
  $('handy').hidden=r.id!=='tucows_34374_HandyShopper'||r.file?.[0]!=='handyshopper.zip'
  const imageOnly=!r.file&&r.previews.length>0
  $('previewFiles').hidden=!imageOnly
  $('previewFiles').replaceChildren()
  if(imageOnly)$('previewFiles').append(el('b','Original image only · excluded from timer'),...r.previews.map(([name,n])=>el('div',name+' · '+fmt(n)+' bytes')))
  const nests=folders?.folders?.[r.id]
  $('childLink').hidden=!nests
  if(nests){
   $('childLink').textContent='Inspect '+fmt(nests.length)+' nested folders ↓'
   $('childLink').href='#'+new URLSearchParams({folders:r.id,edition:d.edition,speed:speed.value,eff:eff.value})
  }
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
   const raw=(await resp.json()).result,files=originals(raw,r.id)
   if(!active())return
   if(!files.length){
    r.previews=previews(raw,r.id)
    unmatched.add(r.id);controls();filter()
    $('notice').textContent='Pictures, previews and metadata are excluded. You can still enter a size.'
    return
   }
   r.previews=[];r.files=files;r.file=files.find(f=>f[0]===params.get('file'))||files[0]
   r.text+=' '+files.map(f=>f[0]).join(' ').toLowerCase()
   input.value='';controls();dial();filter()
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
  const packed=basket.reduce((n,x)=>n+Math.ceil(x.file[1]/512)*512,0)
  $('queueDisks').textContent=packed?'Queue on disk · '+media(packed)+' · each file rounded up to a 512-byte sector. Assumes enough directory entries.':''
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
 const drawFolders=folderBrowser(folders,byId,cfg,params,d.edition)
 function dial(){
  drawFolders()
  if(!$('shortcuts').hidden){
   for(const button of $('shortcuts').children){
    const r=byId.get(button.dataset.id)
    const estimate=duration(seconds(r.file?.[1],+speed.value,+eff.value))
    button.querySelector('small').textContent=estimate
    button.setAttribute('aria-label','Try '+r.title+' · '+estimate+' at '+speed.value+' kbps, '+eff.value+'%')
   }
  }
  $('budgetSpeed').value=speed.value
  $('budgetEff').value=eff.value
  const key=speed.value+'-'+eff.value
  if(group&&key!==previousRate){previousRate=key;apply()}
  const own=input.value!==''||input.validity.badInput
  const bytes=own?input.valueAsNumber:selected.file?.[1]
  const t=seconds(bytes,+speed.value,+eff.value)
  if(!$('childLink').hidden)$('childLink').href='#'+new URLSearchParams({folders:selected.id,edition:d.edition,speed:speed.value,eff:eff.value})
  $('type').textContent=own?'Custom size':selected.file?'Estimated download':'No verified size'
  $('time').textContent=duration(t)
  $('fileDisks').textContent=t?'On disk · '+media(bytes):''
  $('stub').hidden=own||!bytes||bytes>=1024
  $('filename').hidden=own
  $('bits').textContent=t?(own?fmt(bytes)+' bytes · ':'')+fmt(+speed.value)+' kbps at '+eff.value+'%':own?'Enter 1 to 1 trillion whole bytes.':'Try a custom size or another title.'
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
  const mix=mixes.get(r.id),skinLink=$('skinMix')
  skinLink.hidden=!mix
  if(mix){
   const [a,b]=mix
   skinLink.href='./skinparade/#'+new URLSearchParams({a,b})
   skinLink.textContent='Compare Winamp skins · '+a+' vs '+b+' →'
  }
  $('date').textContent=r.date?'Item date · '+r.date:'No date in the archive record'
  $('tags').textContent=[...new Set(r.tags.filter(tag=>tag.toLowerCase()!==r.title.toLowerCase()))].slice(0,4).join(' / ')||'No further subject tags'
  controls()
  $('record').href='https://archive.org/details/'+encodeURIComponent(r.id)
  $('meta').href='https://archive.org/metadata/'+encodeURIComponent(r.id)
  document.querySelectorAll('button[data-id]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.id===r.id)))
  dial()
  if(scroll){
   $('shortcuts').hidden=true
   $('library').open=false
   $('title').focus({preventScroll:true})
   $('directory').scrollIntoView({block:'start'})
  }
 }
 function makeButton(r,brief){
  const b=el('button','');b.dataset.id=r.id;b.onclick=()=>select(r)
  if(brief)b.textContent=r.title
  else{
   const name=el('span',r.title)
   const text=r.file?duration(seconds(r.file[1],+speed.value,+eff.value)):r.previews.length?'Image only':'No size'
   const time=el('strong',text)
   time.className='estimate'
   const info=el('small',r.year)
   if(r.file){
    info.append(' · '+r.file[0])
    const bytes=fmt(r.file[1])
    const size=el('small',($('sized').value?'Timed · ':'')+bytes+' B')
    size.className='size'
    b.title=r.file[0]+' · '+bytes+' bytes'
    b.append(name,time,info,size)
   }else b.append(name,time,info)
   if(cfg.featured.includes(r.id)){
    const badge=el('span','Featured')
    badge.className='featured'
    name.append(badge)
   }
  }
  b.setAttribute('aria-pressed',String(r===selected))
  return b
 }
 $('title').tabIndex=-1
 const featured=cfg.featured.map(id=>byId.get(id)).filter(Boolean)
 $('picks').replaceChildren(...featured.map(r=>makeButton(r,true)))
 // Only the initial example needs shortcuts. A saved record already has a selection.
 $('shortcuts').hidden=params.size>0
 $('shortcuts').replaceChildren(...featured.slice(1,3).map(r=>{
  const b=makeButton(r,true)
  b.append(el('small',''))
  return b
 }))
 function paginate(){
  $('shelf').replaceChildren(...matches.slice(offset,offset+size).map(r=>makeButton(r,false)))
  $('shelf').scrollTop=0
  if(!matches.length)$('shelf').append(el('p','No matches in this Tucows snapshot. Try a shorter name or clear filters.'))
  $('prev').disabled=!offset;$('next').disabled=offset+size>=matches.length
  $('page').parentNode.hidden=matches.length<=size
  $('random').disabled=!matches.length
  $('csv').disabled=!matches.some(r=>r.file)
  $('page').textContent=matches.length?fmt(offset+1)+'–'+fmt(Math.min(matches.length,offset+size)):'0'
 }
 function apply(){
  const minutes=$('minutes').valueAsNumber,mode=$('sized').value,rate=+speed.value,e=+eff.value
  const limit=byteLimit(minutes,rate,e)
  const fit=stats.count(limit),share=stats.n?100*fit/stats.n:0
  $('minutes').setAttribute('aria-invalid',String(!limit))
  $('fitCount').textContent=limit?fmt(fit)+' of '+fmt(stats.n):'Choose 1–1,440 minutes'
  $('fraction').textContent=!limit?'Use a whole number.':stats.n?share.toFixed(1)+'% fit in '+minutes+(minutes===1?' minute':' minutes'):'No timed titles for these filters.'
  $('meter').firstChild.style.width=share+'%'
  $('limit').textContent=limit?fmt(limit)+' bytes per download at '+fmt(rate)+' kbps · '+e+'%':''
  $('fits').disabled=!limit||!fit
  $('long').disabled=!limit||stats.n===fit
  $('typical').textContent=stats.n?'Median file size · '+fmt(stats.median)+' bytes':''
  $('basis').textContent='One selected package per timed title. Search, year and subject change the chart. Coverage and sorting only affect the list. Each bar includes all shorter transfers. Shared settings include your search and filters. Live checks stay in this tab.'
  const link=new URLSearchParams({minutes,speed:rate,eff:e,edition:d.edition})
  for(const key of ['q','year','subject','sized'])if($(key).value)link.set(key,$(key).value)
  for(const r of withVariants){
   if(r.file[0]!==r.defaultName)link.append('variant',r.id+'/'+r.file[0])
  }
  wholeShelf(link)
  const {capacity,mixed}=showDisks(link),diskMode=['disk','overdisk','split'].includes(mode)
  if(diskMode)link.set('disk',disks.value)
  $('budgetLink').hidden=!limit
  $('budgetLink').href='#'+link
  const focused=document.activeElement?.dataset.minutes
  $('bands').replaceChildren(...cfg.budgets.map(m=>{
   const count=stats.count(byteLimit(m,rate,e))
   const btn=el('button',''),track=el('span',''),bar=el('i','')
   btn.dataset.minutes=m
   btn.setAttribute('aria-pressed',String(m===minutes))
   bar.style.width=(stats.n?100*count/stats.n:0)+'%'
   track.append(bar)
   btn.append(el('span',m+' min'),track,el('b',fmt(count)))
   btn.onclick=()=>{$('minutes').value=m;apply()}
   return btn
  }))
  if(focused)$('bands').querySelector('[data-minutes="'+focused+'"]')?.focus({preventScroll:true})
  matches=mode==='split'?mixed:diskMode?coverage(group,mode==='disk'?'fit':'long',capacity):!limit&&['fit','long'].includes(mode)?[]:coverage(group,mode,limit)
  if(!mode)matches=titleMatchesFirst(matches,$('q').value,cfg.featured)
  const count=matches.length===records.length?fmt(records.length):fmt(matches.length)+' of '+fmt(records.length)
  $('result-rate').textContent=fmt(rate)+' kbps · '+e+'%'
  $('total').textContent=count+' items'+(['fit','long'].includes(mode)&&limit?' · '+(mode==='fit'?'up to ':'over ')+minutes+' min at '+fmt(rate)+' kbps · '+e+'%':'')
  if(mode==='split')$('total').textContent+=' · select a title to switch files at the '+fmt(capacity)+'-byte limit'
  else if(diskMode)$('total').textContent+=' · '+(mode==='disk'?'up to ':'over ')+fmt(capacity)+' bytes'
  const active=['year','subject','sized'].filter(id=>$(id).value).length
  $('refine').querySelector('summary').textContent=active?'Filters ('+active+')':'Filters'
  offset=0;paginate()
 }
 function filter(){
  group=search(records,{query:$('q').value,year:$('year').value,subject:$('subject').value})
  stats=distribution(group)
  apply()
 }
 function reset(){for(const id of ['sized','subject','year','q'])$(id).value='';filter()}
 $('random').onclick=()=>select(matches[Math.floor(Math.random()*matches.length)])
 $('reset').onclick=()=>{reset();$('q').focus()}
 for(const id of ['subject','year'])$(id).oninput=filter
 $('sized').oninput=apply
 $('q').oninput=()=>{filter();$('library').open=true; $('shortcuts').hidden=true}
 $('find').onsubmit=e=>{
  e.preventDefault()
  const q=$('q').value.trim().toLowerCase()
  const exact=matches.find(r=>r.title.toLowerCase()===q)
  if(q&&(exact||matches.length===1)){select(exact||matches[0]);return}
  $('library').open=true
  if(matches.length)$('shelf').firstChild.focus()
  else $('q').focus()
 }
 for(const [id,step] of [['prev',-1],['next',1]])$(id).onclick=()=>{offset+=step*size;paginate();$('shelf').scrollIntoView({block:'start'});$('shelf').firstChild.focus({preventScroll:true})}
 speed.onchange=eff.onchange=input.oninput=dial
 for(const pair of params.getAll('variant')){
  const [id,name]=pair.split('/')
  const r=byId.get(id)
  if(r?.files.length)r.file=r.files.find(f=>f[0]===name)||r.file
 }
 const opened=byId.get(params.get('item'))
 if(opened&&params.has('file'))opened.file=opened.files.find(f=>f[0]===params.get('file'))||opened.file
 speed.value=cfg.rates.includes(+params.get('speed'))?+params.get('speed'):cfg.defaultRate
 eff.value=['65','80','90','100'].includes(params.get('eff'))?params.get('eff'):'100'
 select(byId.get(params.get('item'))||byId.get(cfg.featured[0])||records[0],false)
 $('q').disabled=$('search').disabled=false
 $('library').open=$('refine').open=false
 if(params.has('minutes')||params.has('disk')||params.has('all')){
  for(const key of ['q','year','subject','sized']){
   const node=$(key),value=params.get(key)||''
   node.value=key==='q'?value.slice(0,160):[...node.options].some(o=>o.value===value)?value:''
  }
  filter()
  $('refine').open=['year','subject','sized'].some(id=>$(id).value)
  $('library').open=$('refine').open||Boolean($('q').value)
  $(params.has('all')?'marathon':params.get('view')==='disk'||!params.has('minutes')?'floppy':'budget').scrollIntoView({block:'start'})
 }else reset()
 if(opened&&!params.has('minutes')&&!params.has('disk')&&!params.has('all')&&scrollY>0)$('directory').scrollIntoView({block:'start'})
 if($('folders').open)$('folders').scrollIntoView({block:'start'})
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
  const [d,extra,folders]=await Promise.all([get(k),get('files-'+k).catch(()=>null),get('folders-'+k).catch(()=>null)])
  if(menu.value!==k)return
  const available=extra?.edition===k
  $('error').textContent=available?'':'The extra size index is unavailable. Featured picks and individual checks still work.'
  setup(cfg,d,available?extra:{files:{},unmatched:[],available:false},folders)
 }
 const fromURL=()=>{const k=new URLSearchParams(location.hash.slice(1)).get('edition');open(cfg.editions.includes(k)?k:cfg.editions.at(-1)).catch(fail)}
 menu.onchange=()=>open(menu.value).catch(fail)
 window.addEventListener('hashchange',()=>{if(!['#batch','#budget','#directory','#floppy','#marathon'].includes(location.hash))fromURL()});fromURL()
}
start().catch(fail)
