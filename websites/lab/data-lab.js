const dataTools=(()=>{
 const blank=v=>v.trim()===''
 const number=v=>/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim())&&Number.isFinite(+v)
 function inspect({cols,rows}){
  const seen=new Set(),dupes=new Set(),missing=new Set()
  const fields=cols.map(()=>({empty:0,numeric:true,unique:new Set(),sum:0,min:Infinity,max:-Infinity}))
  rows.forEach((row,i)=>{
   const key=JSON.stringify(row)
   if(seen.has(key))dupes.add(i)
   seen.add(key)
   row.forEach((v,j)=>{
    const f=fields[j]
    if(blank(v)){f.empty++;missing.add(i);return}
    f.unique.add(v)
    if(!number(v)){f.numeric=false;return}
    f.sum+=+v;f.min=Math.min(f.min,+v);f.max=Math.max(f.max,+v)
   })
  })
  fields.forEach(f=>{f.numeric&&=f.unique.size>0;f.count=f.unique.size;delete f.unique})
  return {fields,missing,dupes}
 }
 function csv(rows){
  return rows.map(row=>row.map(v=>{
   const value=/^\s*[=+@-]/.test(v)&&!number(v)?"'"+v:v
   return '"'+value.replaceAll('"','""')+'"'
  }).join(',')).join('\r\n')
 }
 function groups(rows,key,value){
  const map=new Map()
  for(const row of rows){
   const label=row[key]
   if(value>=0&&blank(row[value]))continue
   map.set(label,(map.get(label)||0)+(value<0?1:+row[value]))
  }
  return [...map].sort((a,b)=>b[1]-a[1])
 }
 const sample=()=>({name:'Bookshop sales',cols:['Day','Category','Book','Units','Revenue'],rows:[
 ['Mon','Science','Ocean life','4','60'],['Mon','History','Ancient cities','2','36'],
 ['Tue','Fiction','Northern lights','5','75'],['Tue','Science','The night sky','3','48'],
 ['Wed','History','Trade routes','1','18'],['Wed','Fiction','River stories','2','30'],
 ['Thu','Science','Ocean life','3','45'],['Thu','Fiction','River stories','4','60'],
 ['Fri','History','Ancient cities','2','36'],['Fri','Science','The night sky','1',''],
 ['Fri','Fiction','Northern lights','6','90'],['Fri','Fiction','Northern lights','6','90']
 ]})
 return {blank,number,inspect,csv,groups,sample}
})()
const dataLab=(()=>{
 const {blank,inspect,csv,groups,sample}=dataTools
 let table,original,stats,undo=[],redo=[],selection='all',query='',field=-1,sort=-1,dir=1,page=0,tab='Table',visible=[],runner,worker,watch,job,changed=false,listener
 const el=id=>document.getElementById('dl'+id)
 const button=(key,title,extra='')=>'<button type="button" data-lab="'+key+'" '+extra+'>'+title+'</button>'
 const opts=(cols,sel)=>cols.map((name,i)=>'<option value="'+i+'" '+(i===sel?'selected':'')+'>'+esc(name)+'</option>').join('')
 const fmt=v=>v.toLocaleString('en',{maximumFractionDigits:3})
 const note=text=>{if(el('Note'))el('Note').textContent=text}
 function storage(mode,fn){
  return new Promise((ok,bad)=>{
   const req=indexedDB.open('research-data-local',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('datasets',{keyPath:'id'})
   req.onerror=()=>bad(req.error)
   req.onsuccess=()=>{
    const db=req.result,tx=db.transaction('datasets',mode)
    const result=fn(tx.objectStore('datasets'))
    tx.oncomplete=()=>{db.close();ok(result.result)}
    tx.onabort=()=>{db.close();bad(tx.error)}
   }
  })
 }
 async function savedList(){
  try{
   const items=await storage('readonly',s=>s.getAll())
   if(el('Saved'))el('Saved').innerHTML='<option value="">Open saved…</option>'+items.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')
  }catch{note('Browser storage is unavailable. Use Export to keep your work.')}
 }
 function reset(){selection='all';query='';field=-1;sort=-1;page=0;dir=1}
 function load(t){
  table=t;original=t.original||t.rows;undo=[];redo=[];changed=false;reset();tab='Table'
  stats=inspect(table);draw()
  note(t.id?'Opened from this browser.':t.sample?'Click the duplicate count to see the repeated sale. Then open Clean to remove it.':'Loaded locally. Use Save locally to keep a copy in this browser.')
 }
 function update(rows,action,history=true){
  if(history){
   if(rows.length===table.rows.length&&rows.every((r,i)=>r===table.rows[i]))return note('No changes needed.')
   undo.push({rows:table.rows,action});if(undo.length>25)undo.shift()
   redo=[]
  }
  table.rows=rows;changed=true;stats=inspect(table);reset();draw();note(action+' · Unsaved changes')
 }
 function filter(){
  const q=query.toLowerCase(),rows=table.rows
  visible=rows.map((_,i)=>i).filter(i=>(selection==='all'||stats[selection].has(i))&&(!q||(field<0?rows[i]:[rows[i][field]]).some(v=>v.toLowerCase().includes(q))))
  if(sort>=0)visible.sort((a,b)=>{
   const x=rows[a][sort],y=rows[b][sort]
   if(blank(x)||blank(y))return Number(blank(x))-Number(blank(y))
   return dir*(stats.fields[sort].numeric?+x-+y:x.localeCompare(y))
  })
 }
 function draw(){
  stop()
  const t=table
  el('Host').innerHTML=`<div class="dlStrip">
    <input id="dlName" aria-label="Dataset name" maxlength="120" value="${esc(t.name)}">
    ${button('save','Save locally')}${button('export','Export CSV')}
    ${button('undo','↶ Undo',undo.length?'':'disabled')}${button('redo','↷ Redo',redo.length?'':'disabled')}
    </div><div class="dlStats">${[['all','Rows',t.rows.length],['profile','Columns',t.cols.length],['missing','Rows with blanks',stats.missing.size],['dupes','Duplicate rows',stats.dupes.size]].map(([k,v,n])=>button(k,'<strong>'+fmt(n)+'</strong>'+(n===1?v.replace(/rows/i,x=>x.slice(0,-1)).replace('Columns','Column'):v),'aria-pressed="'+(selection===k&&tab==='Table')+'"')).join('')}</div>
    <div class="dlTabs">${['Table','Profile','Clean','Charts','SQL','Python'].map(k=>button(k,k,'aria-pressed="'+(tab===k)+'"')).join('')}</div>
    <div class="dlStrip" id="dlFilter"><input type="search" id="dlSearch" aria-label="Search rows" placeholder="Search rows…" value="${esc(query)}">
    <select aria-label="Search column" id="dlField"><option value="-1">All columns</option>${opts(t.cols,field)}</select>
    <span>${selection==='dupes'?'Duplicates only':selection==='missing'?'Rows with blanks':''}</span>${button('reset','Clear filters')}<strong id="dlCount"></strong></div>
    <div id="dlBody"></div>`
  el('Name').oninput=e=>{table.name=e.target.value;changed=true;note('Unsaved changes')}
  el('Filter').hidden=tab==='Clean'
  el('Search').oninput=e=>{query=e.target.value;page=0;body()}
  el('Field').onchange=e=>{field=+e.target.value;page=0;body()}
  body()
 }
 function body(){
  filter()
  const {cols,rows}=table
  el('Count').textContent=fmt(visible.length)+' of '+fmt(rows.length)+' rows'
  const out=el('Body')
  if(tab==='Table'){
   const start=page*50
   out.innerHTML=`<div class="dlGrid"><table><thead><tr><th>#</th>${cols.map((c,i)=>'<th>'+button('sort:'+i,esc(c)+(i===sort?(dir===1?' ↑':' ↓'):' ↕'))+'</th>').join('')}</tr></thead><tbody>${visible.slice(start,start+50).map(i=>'<tr><th>'+(i+1)+'</th>'+rows[i].map((v,j)=>'<td class="'+(blank(v)?'dlBlank':stats.fields[j].numeric?'dlNum':'')+'">'+button('edit:'+i+':'+j,blank(v)?'Blank':esc(v),'title="Edit cell"')+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
   <div class="dlStrip">${button('prev','←',page?'':'disabled')}${visible.length?(start+1)+'–'+Math.min(start+50,visible.length):'No matching rows'}${button('next','→',start+50<visible.length?'':'disabled')}Click a value to edit it or a heading to sort.</div>`
   return
  }
  if(tab==='Profile'){
   const report=inspect({cols,rows:visible.map(i=>rows[i])})
   out.innerHTML='<div class="dlGrid"><table><thead><tr><th>Column</th><th>Type</th><th>Blanks</th><th>Distinct values</th><th>Min</th><th>Average</th><th>Max</th></tr></thead><tbody>'+report.fields.map((f,i)=>'<tr>'+[cols[i],f.numeric?'Number':f.count?'Text':'Empty',f.empty,f.count,...(f.numeric?[fmt(f.min),fmt(f.sum/(visible.length-f.empty)),fmt(f.max)]:['—','—','—'])].map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
   return
  }
  if(tab==='Clean'){
   out.innerHTML='<p>Cleaning applies to the whole dataset. You can undo each change.</p><div class="dlStrip">'+button('dedupe','Keep first copy of each row')+button('trim','Trim extra spaces')+button('restore','Restore original')+'</div><div class="dlStrip"><select id="dlTarget" aria-label="Column to fill">'+opts(cols,0)+'</select><input id="dlValue" aria-label="Replacement" placeholder="Replace blanks with…">'+button('fill','Fill blanks')+'</div><h3>Changes this session</h3>'+ (undo.map(x=>'<p>'+esc(x.action)+'</p>').join('')||'No changes yet.')
   return
  }
  if(tab==='Charts'){
   const key=stats.fields.findIndex(f=>!f.numeric)
   out.innerHTML='<div class="dlStrip"><label>Group by <select id="dlKey">'+opts(cols,Math.max(0,key))+'</select></label><label>Show <select id="dlMetric"><option value="-1">Row count</option>'+cols.map((v,i)=>stats.fields[i].numeric?'<option value="'+i+'">Sum of '+esc(v)+'</option>':'').join('')+'</select></label>'+button('summary','Download summary')+'</div><div id="dlPlot"></div>'
   el('Key').onchange=el('Metric').onchange=plot;plot();return
  }
  if(el('Code')){stop();el('Output').textContent='Rows changed. Run again to update results.';return}
  const sql=tab==='SQL'
  out.innerHTML='<p>'+(sql?'Query the visible rows in SQLite using the table named <b>dataset</b>.':'The visible rows are ready as a Pandas table named <b>df</b>. Use print() to see results.')+' Your original data stays unchanged.</p><textarea id="dlCode" spellcheck="false" aria-label="Code">'+(sql?'SELECT * FROM dataset LIMIT 10;':'print(df.head(10))')+'</textarea><div class="dlStrip">'+button('run','▶ Run','id="dlRun"')+'<span>First run downloads the tools. Your data stays in this browser.</span></div><pre id="dlOutput" role="status"></pre>'
  const code=el('Code')
  if(table.scripts?.[tab])code.value=table.scripts[tab]
  code.oninput=()=>{
   table.scripts={...table.scripts,[tab]:code.value}
   changed=true;note('Save locally to keep your code with this table.')
  }
 }
 function summary(){
  return groups(visible.map(i=>table.rows[i]),+el('Key').value,+el('Metric').value)
 }
 function plot(){
  const list=summary(),max=list.reduce((m,r)=>Math.max(m,Math.abs(r[1])),1)
  el('Plot').innerHTML=(list.length>30?'<p>Showing the top 30 groups. Download for all groups.</p>':'')+(list.slice(0,30).map(([v,n])=>'<div class="dlBar"><span>'+esc(v||'(blank)')+'</span><div><i style="width:'+Math.abs(n)*100/max+'%;background:'+(n<0?'#d17a58':'#218473')+'"></i></div><b>'+fmt(n)+'</b></div>').join('')||'No matching numbers.')
 }
 function stop(){
  clearTimeout(watch);runner?.remove();runner=null
  if(listener)window.removeEventListener('message',listener)
  listener=null
  if(el('Run'))el('Run').textContent='▶ Run'
 }
 function run(){
  const output=el('Output')
  if(runner){stop();output.textContent='Stopped';return}
  output.textContent='Preparing '+tab+'…';el('Run').textContent='■ Stop'
  const records=visible.map(i=>table.rows[i].map((v,j)=>blank(v)?null:stats.fields[j].numeric&&!/^[+-]?0\d/.test(v)&&Math.abs(+v)<=Number.MAX_SAFE_INTEGER?+v:v))
  const payload={code:el('Code').value,lines:[],mode:tab,dataset:JSON.stringify([table.cols,records])}
  runner=document.createElement('iframe');runner.hidden=true;runner.title='Isolated data analysis'
  runner.setAttribute('sandbox','allow-scripts');runner.src='python-runtime.html?v=data1'
  el('Host').append(runner)
  const frame=runner
  const onmessage=e=>{
   if(e.source!==frame.contentWindow||runner!==frame)return
   const {type,text}=e.data||{}
   if(type==='ready'){frame.contentWindow.postMessage(payload,'*');output.textContent='';return}
   if(type==='failed')output.textContent='Could not load the tools. Check your connection and try again.'
   if((type==='out'||type==='error')&&typeof text==='string')output.textContent=(output.textContent+text).slice(0,38000)
   if(['error','done','failed'].includes(type)){if(!output.textContent)output.textContent='Finished without output.';stop()}
  }
  listener=onmessage
  window.addEventListener('message',listener)
  watch=setTimeout(()=>{stop();output.textContent='Stopped after 90 seconds. Try fewer rows.'},90000)
 }
 function download(rows){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff',csv(rows)],{type:'text/csv;charset=utf-8'}))
  a.download=(table.name||'Table')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 function canReplace(){return !changed||confirm('Leave this dataset without saving the latest changes?')}
 function importFile(file){
  if(!file)return
  if(file.size>10000000)return note('Choose a file smaller than 10 MB.')
  note('Opening '+file.name+'…')
  worker?.terminate();clearTimeout(job)
  const current=worker=new Worker('data-import.js?v=1')
  function finish(){clearTimeout(job);current.terminate();worker=null}
  current.onerror=()=>{finish();note('Unable to open the file. Try a CSV export.')}
  current.onmessage=({data})=>{
   finish()
   if(data.error)return note(data.error)
   if(changed&&!canReplace())return
   database(false);load({...data,name:file.name.replace(/\.[^.]+$/,'')})
  }
  job=setTimeout(()=>{finish();note('Import took too long. Try a smaller file.')},30000)
  current.postMessage(file)
 }
 function database(show){
  el('Database').hidden=!show
  el('Host').hidden=el('Note').hidden=show
  el('Toggle').textContent=show?'← Dataset':'Database'
  if(show){
   stop()
   databaseLab.open(el('Database'),table,t=>{
    if(canReplace()){database(false);load(t);note('Working on a separate copy of the query result.')}
   })
  }
 }
 async function action(key){
  if(key==='database'){database(el('Database').hidden);return}
  const [cmd,a,b]=key.split(':')
  if(cmd==='open'){el('File').click();return}
  if(cmd==='sample'){if(canReplace()){database(false);load({...sample(),sample:true})}return}
  const {rows,cols}=table
  if(cmd==='save'){
   if(!table.name.trim())return note('Give the dataset a name first.')
   const current=table,id=table.id||uid(),name=table.name,scripts=table.scripts
   try{
    await storage('readwrite',s=>s.put({id,name,cols,rows,original,scripts}))
    if(current===table){
     table.id=id
     if(rows===table.rows&&name===table.name&&scripts===table.scripts){changed=false;note('Saved in this browser. Use Open saved to return.')}
    }
    savedList()
   }catch{note('Could not save in this browser. Export a CSV to keep your data.')}
   return
  }
  if(cmd==='export')return download([cols,...visible.map(i=>rows[i])])
  if(cmd==='summary')return download([[cols[+el('Key').value],el('Metric').selectedOptions[0].text],...summary().map(([v,n])=>[v,String(n)])])
  if(cmd==='undo'||cmd==='redo'){
   const [from,to]=cmd==='undo'?[undo,redo]:[redo,undo],item=from.pop()
   if(item){to.push({rows,action:item.action});update(item.rows,cmd+' · '+item.action,false)}
   return
  }
  if(cmd==='edit'){
   const v=prompt('Row '+(+a+1)+' · '+cols[b],rows[a][b])
   if(v===null||v===rows[a][b])return
   const copy=rows.slice();copy[a]=rows[a].slice();copy[a][b]=v
   update(copy,'Edited '+cols[b]+' in row '+(+a+1));return
  }
  if(cmd==='trim')return update(rows.map(r=>r.some(v=>v.trim()!==v)?r.map(v=>v.trim()):r),'Trimmed spaces')
  if(cmd==='restore')return update(original,'Restored original rows')
  if(cmd==='dedupe')return update(rows.filter((r,i)=>!stats.dupes.has(i)),'Removed '+stats.dupes.size+' duplicate '+(stats.dupes.size===1?'row':'rows'))
  if(cmd==='fill'){
   const k=+el('Target').value,v=el('Value').value
   if(blank(v))return note('Enter a replacement first.')
   return update(rows.map(r=>blank(r[k])?r.map((x,j)=>j===k?v:x):r),'Filled blanks in '+cols[k])
  }
  if(cmd==='sort'){dir=sort===+a?-dir:1;sort=+a;page=0;body();return}
  if(cmd==='prev'||cmd==='next'){page+=cmd==='prev'?-1:1;body();return}
  if(cmd==='run')return run()
  if(['all','missing','dupes'].includes(cmd)){reset();selection=cmd;tab='Table'}
  else if(cmd==='reset')reset()
  else if(cmd==='profile'){reset();tab='Profile'}
  else tab=cmd
  if(tab==='Clean')reset()
  draw()
 }
 function open(){
  if(el('Root'))return
  document.body.classList.add('dataOpen')
  $('#page').innerHTML=`<section id="dlRoot">
   <div class="dlStrip dlHead"><button data-do="go" data-id="library">← Library</button><h1>Data Lab</h1>
   ${button('database','Database','id="dlToggle"')}
   <select id="dlSaved" aria-label="Saved datasets"><option value="">Open saved…</option></select>
   ${button('sample','Try sample')}${button('open','＋ Import file','class="primary"')}<input id="dlFile" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls,.json,.parquet" hidden>
   <a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT ↗</a></div>
   <div id="dlDatabase" hidden></div><div id="dlNote" role="status"></div>
   <div id="dlHost"><div class="dlWelcome"><small>YOUR FIRST DATASET</small><h2>Explore a table, one change at a time.</h2><p>Try a small bookshop dataset or open a file from your device.</p>
   <div>${button('sample','Try the sample →','class="primary"')}${button('open','Choose a file')}</div>
   <p>CSV, Excel (first sheet), JSON, TSV, TXT or Parquet · Up to 10 MB</p>
   <p>Files stay in this browser. Your original file is never edited.</p></div></div></section>`
  el('Root').onclick=e=>{const key=e.target.closest('[data-lab]')?.dataset.lab;if(key)action(key)}
  el('File').onchange=e=>{importFile(e.target.files[0]);e.target.value=''}
  el('Saved').onchange=async e=>{
   const id=e.target.value;e.target.value=''
   if(!id||!canReplace())return
   try{const item=await storage('readonly',s=>s.get(id));if(item&&el('Root')){database(false);load(item)}}
   catch{note('Could not read the saved dataset.')}
  }
  if(table){draw();note(changed?'You have unsaved changes.':'Data stays in this browser.')}
  savedList()
 }
 function close(){stop();worker?.terminate();clearTimeout(job);document.body.classList.remove('dataOpen')}
 window.addEventListener('beforeunload',e=>{if(changed){e.preventDefault();e.returnValue=true}})
 return {open,close}
})()

