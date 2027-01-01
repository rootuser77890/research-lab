const databaseLab=(()=>{
 const quote=s=>'"'+s.replaceAll('"','""')+'"'
 const example=`CREATE TABLE authors (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author_id INTEGER NOT NULL REFERENCES authors(id));
INSERT INTO authors VALUES (1,'Mira'), (2,'Noah');
INSERT INTO books VALUES (1,'Ocean life',1), (2,'The night sky',1), (3,'River stories',2);`
 const join=`SELECT books.title, authors.name
FROM books
JOIN authors ON books.author_id = authors.id
ORDER BY authors.name;`
 const get=id=>document.getElementById('db'+id)
 const btn=(key,text,extra='')=>'<button type="button" data-db="'+key+'" '+extra+'>'+text+'</button>'
 let host,source,send,bytes,previous,tables=[],current,worker,timer,store,rev=0,loaded=false,busy=false,result,draft=''
 function message(text){if(get('Msg'))get('Msg').textContent=text}
 function connect(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('research-sqlite',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('snapshots')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
  })
 }
 function snapshot(next){
  return new Promise((resolve,reject)=>{
   const tx=store.transaction('snapshots',next?'readwrite':'readonly')
   const records=tx.objectStore('snapshots'),read=records.get('main')
   let stale=false
   read.onsuccess=()=>{
    if(!next)return
    if((read.result?.rev||0)!==rev){stale=true;tx.abort();return}
    records.put(next,'main')
   }
   tx.oncomplete=()=>resolve(read.result)
   tx.onabort=()=>reject(Error(stale?'Another tab changed the database. Reload before editing.':'Unable to save. Check available browser storage.'))
  })
 }
 function stop(){
  clearTimeout(timer);worker?.terminate();worker=null
  if(get('Stop'))get('Stop').hidden=true
 }
 function run(job,success){
  if(busy)return
  busy=true
  message('Opening SQLite…')
  get('Stop').hidden=false
  worker=new Worker('database-worker.js?v=1')
  const fail=text=>{stop();busy=false;message(text)}
  timer=setTimeout(()=>fail('Stopped after 30 seconds. Try a smaller operation.'),30000)
  worker.onerror=()=>fail('SQLite could not load. Check your connection and reopen Database.')
  worker.onmessage=async({data})=>{
   stop()
   if(data.error)return fail(data.error.includes('FOREIGN KEY constraint')?'This link needs a matching parent row. Check the ID or remove dependent records first.':data.error)
   const mutation=!['list','browse'].includes(job.action)&&(!bytes||data.bytes.length!==bytes.length||data.bytes.some((b,i)=>b!==bytes[i]))
   if(mutation){
    try{
     if(data.bytes.length>24000000)throw Error('Database exceeds the 24 MB local limit.')
     await snapshot({rev:rev+1,bytes:data.bytes,previous:bytes})
     previous=bytes;bytes=data.bytes;rev++
    }catch(e){return fail(e.message)}
   }
   bytes??=data.bytes
   tables=data.tables;current=data.name;result=data.result
   busy=false
   if(!get('Msg'))return
   layout()
   message(mutation?'Saved in this browser. You can undo the last change.':tables.length?'Your database is stored in this browser.':'Start with two linked sample tables or create your own.')
   success?.()
  }
  worker.postMessage({bytes:job.action==='undo'?previous:bytes,name:current,...job})
 }
 function layout(){
  get('Tables').innerHTML=tables.map((t,i)=>btn('pick:'+i,esc(t.name)+' · '+t.count,'aria-pressed="'+(current===t.name)+'"')).join('')
  get('Undo').disabled=!previous
  get('Sample').hidden=tables.some(t=>['books','authors'].includes(t.name.toLowerCase()))
  get('Row').disabled=!current
  get('Join').hidden=!['books','authors'].every(name=>tables.some(t=>t.name===name))
  get('Download').disabled=!tables.length
  get('Form').replaceChildren()
  get('Schema').innerHTML=tables.map(t=>'<article><strong>'+esc(t.name)+'</strong>'+t.fields.map(f=>'<div>'+esc(f.name)+' <small>'+esc(f.type)+(f.pk?' · PK':'')+(f.required?' · required':'')+'</small></div>').join('')+t.links.map(l=>'<p>'+esc(l.from)+' → '+esc(l.target)+'.'+esc(l.to||'primary key')+'</p>').join('')+(t.indexes.length?'<small>Indexes · '+esc(t.indexes.join(', '))+'</small>':'')+'</article>').join('')
  get('Schema').parentElement.hidden=!tables.length
  get('Results').innerHTML=result?.cols.length?
   '<div class="dlStrip"><strong>'+result.rows.length+(result.truncated?' rows shown · limited to 200':' rows')+'</strong>'+btn('send','Open result in Data Lab',!result.rows.length||result.truncated?'disabled':'')+'</div><div class="dlGrid"><table><thead><tr>'+result.cols.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+result.rows.map(row=>'<tr>'+row.map(v=>'<td>'+(v===null?'<em>NULL</em>':esc(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':''
  get('SQL').value=draft
 }
 function browse(name){
  draft='SELECT * FROM '+quote(name)+' LIMIT 100;'
  run({action:'browse',name})
 }
 function sql(code,name=current,args){
  run({action:'query',sql:code,name,args})
 }
 function openForm(kind){
  const area=get('Form')
  if(kind==='copy'){
   area.innerHTML='<label>New table name <input required name="title" value="'+esc(source.name)+'"></label> '+source.rows.length+' rows · Empty cells become NULL. '+ '<button class="primary">Copy dataset</button>'
  }else if(kind==='create'){
   area.innerHTML='<label>Table name <input required name="title" placeholder="e.g. customers"></label><p>Each row gets a unique <b>id</b> automatically. Link a column to another table to create a relationship.</p><div id="dbFields"></div>'+btn('field','＋ Column')+' <button class="primary">Create table</button>'
   field()
  }else{
   const t=tables.find(t=>t.name===current)
   if(!t)return
   area.innerHTML='<strong>Add to '+esc(current)+'</strong>'+t.fields.map((f,i)=>'<label>'+esc(f.name)+' · '+esc(f.type)+' <input name="v'+i+'" placeholder="'+(f.pk&&f.type.toUpperCase()==='INTEGER'?'Automatic ID':f.required?'Required':'Optional')+'"></label>').join('')+'<button class="primary">Add row</button>'
  }
  area.insertAdjacentHTML('beforeend',btn('cancel','Cancel'))
  area.onsubmit=e=>{
   e.preventDefault()
   const fd=new FormData(area),name=fd.get('title')?.trim()
   if(kind==='add'){
    const cols=[],args=[]
    tables.find(t=>t.name===current).fields.forEach((f,i)=>{
     const v=fd.get('v'+i)
     if(v!==''){cols.push(quote(f.name));args.push(v)}
    })
    sql('INSERT INTO '+quote(current)+(cols.length?' ('+cols.join(',')+') VALUES ('+cols.map(()=>'?').join(',')+')':' DEFAULT VALUES'),current,args)
    return
   }
   if(!name)return message('Enter a table name.')
   if(kind==='copy'){
    const types=source.cols.map((_,j)=>{
     const values=source.rows.map(r=>r[j]).filter(v=>v.trim())
     return values.length&&values.every(v=>dataTools.number(v)&&!/^[-+]?0\d/.test(v)&&Math.abs(+v)<=Number.MAX_SAFE_INTEGER)?'NUMERIC':'TEXT'
    })
    run({action:'copy',name,cols:source.cols,rows:source.rows,types})
   }else{
    const defs=['id INTEGER PRIMARY KEY']
    for(const row of get('Fields').children){
     const column=row.querySelector('input').value.trim()
     if(!column)return message('Enter a column name.')
     const [type,ref]=row.querySelectorAll('select')
     const target=tables[+ref.value]
     defs.push(quote(column)+' '+(target?'INTEGER REFERENCES '+quote(target.name)+'("id")':type.value))
    }
    sql('CREATE TABLE '+quote(name)+' ('+defs.join(', ')+')',name)
   }
  }
 }
 function field(){
  get('Fields').insertAdjacentHTML('beforeend','<div class="dlStrip"><input aria-label="Column name" placeholder="Column name" required><select aria-label="Data type"><option>TEXT</option><option>INTEGER</option><option>REAL</option></select><select aria-label="Link to parent"><option value="-1">No link</option>'+tables.map((t,i)=>t.fields.filter(f=>f.pk).length===1&&t.fields.some(f=>f.name==='id'&&f.pk&&f.type.toUpperCase()==='INTEGER')?'<option value="'+i+'">Link to '+esc(t.name)+'.id</option>':'').join('')+'</select>'+btn('remove','Remove')+'</div>')
  const row=get('Fields').lastElementChild
  const [type,link]=row.querySelectorAll('select')
  link.onchange=()=>{type.disabled=link.value!=='-1';if(type.disabled)type.value='INTEGER'}
 }
 function click(e){
  const button=e.target.closest('[data-db]')
  if(!button)return
  const [cmd,index]=button.dataset.db.split(':')
  if(cmd==='stop'&&worker){stop();busy=false;message('Stopped. Saved tables are unchanged.');return}
  if(busy||!loaded)return
  if(cmd==='sample'){
   draft=join
   run({action:'query',sql:example+'\n'+join,name:'books'},()=>{get('Schema').parentElement.open=true;message('The result pairs each book with its author. Click either table to inspect its rows.')})
  }
  if(cmd==='join'){draft=join;get('SQL').value=join;get('SQL').focus()}
  if(cmd==='pick')browse(tables[+index].name)
  if(['add','create','copy'].includes(cmd))openForm(cmd)
  if(cmd==='field')field()
  if(cmd==='cancel')get('Form').replaceChildren()
  if(cmd==='remove')button.parentElement.remove()
  if(cmd==='run')sql(get('SQL').value)
  if(cmd==='undo')run({action:'undo'})
  if(cmd==='save'){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.sqlite3'}))
   a.download='research.sqlite';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  if(cmd==='send'){
   if(new Set(result.cols).size!==result.cols.length)return message('Give each result column a unique name using AS.')
   send({name:'Query result',cols:result.cols,rows:result.rows.map(r=>r.map(v=>v==null?'':String(v)))})
  }
 }
 async function open(root,dataset,transfer){
  host=root;source=dataset;send=transfer
  host.innerHTML=`<div class="dlStrip"><h2>Database</h2>
   ${btn('sample','Try linked tables','id="dbSample" class="primary"')}
   ${dataset?btn('copy','Copy current dataset'):''}
   ${btn('create','＋ New table')}${btn('add','＋ Add row','id="dbRow" disabled')}
   ${btn('undo','Undo change','id="dbUndo" disabled')}${btn('save','Download .sqlite','id="dbDownload" disabled')}</div>
   <div id="dbMsg" role="status">Opening your local database…</div>
   <div id="dbTables" class="dlTabs"></div>
   <form id="dbForm"></form>
   <details hidden><summary>Tables & relationships</summary>
   <p>PK identifies one row. An arrow points to the parent column that a value must match.</p>
   <div id="dbSchema"></div></details>
   <label for="dbSQL">SQL editor</label>
   <textarea id="dbSQL" spellcheck="false" placeholder="Choose a table above or try the linked tables example."></textarea>
   <div class="dlStrip">${btn('run','▶ Run SQL','class="primary"')}${btn('stop','Stop','id="dbStop" hidden')}${btn('join','Example join','id="dbJoin" hidden')} Changes save locally. Only the last change can be undone.</div>
   <div id="dbResults"></div>`
  host.onclick=click
  get('SQL').oninput=e=>{draft=e.target.value}
  try{
   if(!loaded){
    store=await connect()
    const saved=await snapshot()
    if(saved){bytes=saved.bytes;previous=saved.previous;rev=saved.rev}
    loaded=true
   }
   if(!busy&&get('Msg'))run({action:'list'})
  }catch{message('Storage unavailable. Allow browser storage to use Database.')}
 }
 return {open}
})()
