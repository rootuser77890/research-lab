// Parse in a disposable worker so a large or malformed workbook can't block the editor.
function objects(input){
 if(!Array.isArray(input)||!input.length||input.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('Choose a list of records, with one object per row.')
 const keys=[...new Set(input.flatMap(Object.keys))]
 limits(input.length,keys.length)
 return [keys,...input.map(r=>keys.map(k=>Object.hasOwn(r,k)?r[k]:null))]
}
function limits(n,m){
 if(n>50000||m>200||n*m>500000)throw Error('Choose a smaller table (up to 50,000 rows, 200 columns and 500,000 cells).')
}
function cell(v){
 if(v==null)return ''
 if(v instanceof Date)return v.toISOString()
 if(typeof v==='object')return JSON.stringify(v,(_,x)=>typeof x==='bigint'?String(x):x)
 return String(v)
}
async function parse(file){
 const type=file.name.split('.').pop().toLowerCase()
 if(type==='json')return objects(JSON.parse(await file.text()))
 if(type==='parquet'){
  importScripts('data-vendor/parquet.js')
  const bytes=await file.arrayBuffer()
  const metadata=await parquet.parquetMetadataAsync(bytes)
  limits(Number(metadata.num_rows),metadata.schema.length-1)
  return objects(await parquet.parquetReadObjects({file:bytes}))
 }
 if(['xls','xlsx'].includes(type)){
  importScripts('data-vendor/xlsx.js')
  const book=XLSX.read(await file.arrayBuffer(),{type:'array',sheets:0,cellHTML:false})
  const sheet=book.Sheets[book.SheetNames[0]]
  if(!sheet?.['!ref'])throw Error('The first worksheet is empty.')
  const {s,e}=XLSX.utils.decode_range(sheet['!ref'])
  limits(e.r-s.r,e.c-s.c+1)
  return XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:'',blankrows:false})
 }
 importScripts('data-vendor/papaparse.min.js')
 const res=Papa.parse((await file.text()).replace(/\r\n?/g,'\n'),{skipEmptyLines:true,delimiter:type==='tsv'?'\t':''})
 if(res.errors.some(e=>e.type==='Quotes'))throw Error('Check the quotation marks in the file.')
 return res.data
}
self.onmessage=async({data:file})=>{
 try{
  const [header,...rows]=await parse(file)
  if(!header?.length||!rows.length)throw Error('Include column names and at least one row.')
  limits(rows.length,header.length)
  const used=new Set()
  const cols=header.map((v,i)=>{
   const base=cell(v).trim()||'Column '+(i+1)
   let name=base,n=2
   while(used.has(name.toLowerCase()))name=base+' '+n++
   used.add(name.toLowerCase())
   return name
  })
  const values=rows.map((r,i)=>{
   if(r.length>cols.length)throw Error('Row '+(i+2)+' has more cells than the header. Check its separators.')
   return cols.map((_,j)=>cell(r[j]))
  })
  postMessage({cols,rows:values})
 }catch(e){postMessage({error:e.message||'Unable to read this file.'})}
}
