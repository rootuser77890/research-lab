const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
process.chdir(require('node:path').join(__dirname,'../websites/lab'))
async function test(){
 const SQL=await require('../websites/lab/data-vendor/sql-wasm.js')()
 const context=vm.createContext({importScripts(){},initSqlJs:()=>SQL})
 vm.runInContext(fs.readFileSync('database-worker.js','utf8'),context)
 const {execute}=context
 const db=new SQL.Database()
 const run=sql=>execute(db,{action:'query',sql})
 const source=fs.readFileSync('database.js','utf8')
 const sample=source.split('const example=`')[1].split('`')[0]
 const join=source.split('const join=`')[1].split('`')[0]
 const made=run(sample+join)
 assert.equal(made.tables.length,2)
 assert.equal(made.result.rows.length,3)
 assert.equal(made.tables[1].links[0].target,'authors')
 assert.throws(()=>run("insert into books values(4,'Test',99)"),/FOREIGN KEY/)
 const copied=execute(db,{action:'copy',name:'new table',cols:['item','qty'],types:['TEXT','NUMERIC'],rows:[['pen','4'],['book','3']]})
 assert.equal(run('select sum(qty) from "new table"').result.rows[0][0],7)
 assert.equal(run("SELECT * FROM books").bytes.length,copied.bytes.length)
 const restored=new SQL.Database(made.bytes)
 assert.equal(execute(restored,{action:'list'}).tables.length,2)
 console.log('Database creation, join, foreign keys, import and snapshot restore passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
