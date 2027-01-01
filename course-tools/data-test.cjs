const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
process.chdir(require('node:path').join(__dirname,'../websites/lab'))
const ctx=vm.createContext({window:{addEventListener(){}},console,TextDecoder,TextEncoder,ArrayBuffer,Uint8Array,DataView,setTimeout,clearTimeout})
ctx.self=ctx
ctx.importScripts=file=>vm.runInContext(fs.readFileSync(file,'utf8'),ctx)
ctx.importScripts('data-lab.js')
const {inspect,sample,csv,groups}=vm.runInContext('dataTools',ctx)
const t=sample(),s=inspect(t)
assert.equal(s.dupes.size,1)
assert.equal(s.missing.size,1)
assert.equal(s.fields[4].numeric,true)
assert.equal(groups(t.rows,0,-1)[0][1],4)
assert.equal(csv([['a"b','=2+2','-4']]),'"a""b","\'=2+2","-4"')
ctx.importScripts('data-import.js')
async function check(name,bytes,expected){
 let result
 ctx.postMessage=data=>result=data
 await ctx.onmessage({data:new File([bytes],name)})
 assert.ok(!result.error,result.error)
 assert.equal(JSON.stringify(result.rows),JSON.stringify(expected))
}
async function test(){
 await check('a.csv','title,value\n"abc, def",001\r\n"two\nlines",2',[['abc, def','001'],['two\nlines','2']])
 await check('a.tsv','a\tb\nx\ty',[['x','y']])
 await check('a.json','[{"a":1},{"b":2}]',[['1',''],['','2']])
 const X=require('../websites/lab/data-vendor/xlsx.js')
 const b=X.utils.book_new()
 X.utils.book_append_sheet(b,X.utils.aoa_to_sheet([['item','amount'],['Book',2]]),'Data')
 await check('a.xlsx',X.write(b,{type:'buffer',bookType:'xlsx'}),[['Book','2']])
 if(process.argv[2])await check('a.parquet',fs.readFileSync(process.argv[2]),[['Book','2']])
 console.log('Data Lab import, quality, grouping and CSV checks passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})

