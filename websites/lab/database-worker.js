// Each operation opens an independent snapshot. Failed scripts never replace the saved database.
importScripts('data-vendor/sql-wasm.js')
const runtime=initSqlJs({locateFile:f=>new URL('data-vendor/'+f,location.href).href})
const quote=s=>'"'+s.replaceAll('"','""')+'"'
function query(db,sql,args=[],limit=200){
 const stmt=db.prepare(sql)
 try{
  stmt.bind(args)
  const cols=stmt.getColumnNames(),rows=[]
  let truncated=false
  while(stmt.step()){
   if(rows.length===limit){truncated=true;break}
   rows.push(stmt.get().map(v=>v instanceof Uint8Array?'[binary]':v))
  }
  return {cols,rows,truncated}
 }finally{stmt.free()}
}
function catalog(db){
 const list=query(db,"SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",[],101).rows
 if(list.length>100)throw Error('This lab supports up to 100 tables.')
 return list.map(([name])=>({
  name,count:query(db,'SELECT count(*) FROM '+quote(name)).rows[0][0],
  fields:query(db,'PRAGMA table_info('+quote(name)+')',[],2000).rows.map(([,name,type,required,value,pk])=>({name,type,required,value,pk})),
  links:query(db,'PRAGMA foreign_key_list('+quote(name)+')').rows.map(([,,target,from,to])=>({target,from,to})),
  indexes:query(db,'PRAGMA index_list('+quote(name)+')').rows.map(r=>r[1])
 }))
}
function execute(db,job){
 db.run('PRAGMA foreign_keys=ON')
 let result
 if(job.action==='copy'){
  const {name,cols,rows}=job
  db.run('BEGIN')
  db.run('CREATE TABLE '+quote(name)+' ('+cols.map((c,i)=>quote(c)+' '+job.types[i]).join(',')+')')
  const insert=db.prepare('INSERT INTO '+quote(name)+' VALUES ('+cols.map(()=>'?').join(',')+')')
  try{for(const r of rows)insert.run(r.map(v=>v.trim()===''?null:v))}finally{insert.free()}
  db.run('COMMIT')
 }else if(job.action==='query'){
  for(const stmt of db.iterateStatements(job.sql)){
   if(job.args)stmt.bind(job.args)
   const cols=stmt.getColumnNames(),rows=[]
   let truncated=false
   while(stmt.step()){
    if(rows.length>=200){truncated=true;break}
    rows.push(stmt.get().map(v=>v instanceof Uint8Array?'[binary]':v))
   }
   result={cols,rows,truncated,changed:db.getRowsModified()}
  }
  if(!result)throw Error('Enter a SQL statement first.')
  db.run('BEGIN; COMMIT;')
  if(!query(db,'PRAGMA foreign_keys').rows[0][0]||query(db,'PRAGMA foreign_key_check').rows.length)throw Error('Keep foreign keys enabled and choose an existing parent row.')
 }
 const tables=catalog(db)
 const name=tables.find(t=>t.name===job.name)?.name||tables[0]?.name
 if(!result?.cols.length&&name)result=query(db,'SELECT * FROM '+quote(name))
 return {tables,name,result,bytes:db.export()}
}
onmessage=async({data})=>{
 let db
 try{
  const SQL=await runtime
  db=new SQL.Database(data.bytes)
  const response=execute(db,data)
  postMessage(response,[response.bytes.buffer])
 }catch(e){postMessage({error:e.message||String(e)})}
 finally{db?.close()}
}
