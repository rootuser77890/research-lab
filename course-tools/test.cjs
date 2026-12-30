const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
process.chdir(require('node:path').join(__dirname,'../websites/lab'))
const old={subjects:[{id:'s',name:'Lab',color:1}],topics:[{id:'original',s:'s',name:'Cybersecurity Study',tags:[],phases:Array.from({length:18},(_,i)=>({id:'p'+i,name:'Legacy '+i}))}],cards:[{id:'first',t:'original',name:'History',kind:'note',lessonPhase:'p0',tags:[],studied:true,journal:'keep'}],edges:[],positions:{}}
const nodes={},document={documentElement:{dataset:{}},addEventListener(){},querySelectorAll(){return []},querySelector(q){return nodes[q]??={value:'',classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},style:{},showModal(){},close(){}}}}
const context=vm.createContext({atob,fixture:fs.readFileSync("labs/events.csv","utf8").replaceAll("\r","").trim(),document,window:{jspdf:require('./../websites/lab/jspdf.umd.min.js'),addEventListener(){},scrollTo(){}},location:{hash:'#topic/cyber-practical'},history:{},localStorage:{getItem:k=>k==='research-v1'?JSON.stringify(old):null},console,assert,old,URL,setTimeout,clearTimeout})
for(const file of ['cyber','foundations','linux','systems','practicum','cases','field','study','script']) vm.runInContext(fs.readFileSync(file+'.js','utf8'),context,{filename:file})
vm.runInContext(`
assert.equal($('#page').innerHTML,undefined,'Wait for library selection before rendering')
location.hash='#phase/cyber-02'
openLibrary()
assert.match($('#page').innerHTML,/Networking and packet analysis/)
assert.equal(libraryLoading,false)
assert.equal($('header').inert,false)
location.hash='#phase/missing'
openLibrary()
assert.match($('#page').innerHTML,/current library/)
location.hash='#topic/cyber-practical'
openLibrary()
assert.match($('#page').innerHTML,/Start with the evidence/)
assert.ok($('#page').innerHTML.indexOf('FIELD LABS')>$('#page').innerHTML.lastIndexOf('phaseCard'))
assert.doesNotMatch($('#page').innerHTML,/Reference archive/)
hydrateCyber(db)
assert.equal(db.cards.length,90)
assert.equal(db.topics.length,2)
assert.equal(JSON.stringify(db.cards[0]),JSON.stringify(old.cards[0]))
assert.equal(courseCards().length,89)
assert.equal(new Set(db.cards.map(c=>c.id)).size,90)
assert.equal(cyberUnits.map(u=>u.ids.length).join(','),'6,8,6,6,6,8,7,9,8,8,6,6')
for(const [phase,cmd,expected] of [
 [4,'decode QQ==','A'],[5,'edit editor other','Deny'],[6,'port true','Rejected'],
 [7,'mask 022','644'],[8,'window 5','09:04:10 no match'],[9,'order receipt','09:05:10 Modified'],
 [10,'retention 30','23 days'],[11,'respond private yes','Abstain'],[12,'metrics 2 0 1','Recall 66.7%']
])assert.ok(runCase(workbookIds.indexOf(cyberUnits[phase-1].ids[0]),cmd).includes(expected))
for(const phase of by(cyberId).phases){
 const {items}=phaseInfo(phase.id)
 const cards=lessonList(items)
 assert.equal((cards.match(/<article class="lessonItem">/g)||[]).length,items.length)
 assert.match(lessonList([items[1]],items),/Lesson 02/)
 assert.match(cards,/Study PDF/)
 assert.match(cards,/Link lesson chat/)
 const page=phasePage(phase.id,'')
 assert.ok(page.indexOf('PHASE PROJECT')>page.indexOf('YouTube videos'))
 assert.doesNotMatch(page,/How to demonstrate mastery|Reference archive|Phase overview/)
 assert.match(page,/Edit phase/)
 if(phase.id==='cyber-01'){
  assert.equal(items.map(c=>c.id).join(),foundationOrder.join())
  assert.match(page,/Open module →/)
  assert.doesNotMatch(page,/conceptModel|caseReading/)
  for(const c of items){
   const i=systemIndex(c),html=linuxWorkbook(c),m=systemModules[i]
   assert.match(html,/Practice command/)
   assert.equal((html.match(/data-section-tab=/g)||[]).length,3)
   if(m?.foundation===undefined)continue
   const state={}
   assert.equal(m.tasks.length,6)
   const results=m.tasks.map(t=>systemRun(i,t[2],state))
   assert.equal(m.exam.length,5)
   assert.equal((lessonContent(c).match(/data-try/g)||[]).length,6)
   if(m.foundation===8)assert.ok(results[3].indexOf('Modified')<results[3].indexOf('Error'))
   if(m.foundation===4)assert.match(results[5],/reviewed/)
   assert.ok(!html.includes('undefined'))
  }
 }else assert.match(page,/Open module →/)
 assess(phase.id)
 assert.equal(($('#inside').innerHTML.match(/<fieldset>/g)||[]).length,items.length)
 for(const c of items){
  const x=cyberExercises[c.id]
  assert.equal(new Set(x.choices).size,3)
  assert.ok(x.choices.every(Boolean))
  assert.match(lessonContent(c),phase.id==='cyber-01'?/Worked answer/:/Guided practice/)
  assert.match(fieldPanel(c),/LAB TOOLS/)
  assert.match(fieldCheck(c),/QUICK CHECK/)
  if(phase.id==='cyber-01'){
    assert.ok(c.studyAnswer.split(/ +/).length>400)
    assert.match(fieldPanel(c),/Try in browser/)
    assert.ok(!/^::/m.test(c.studyAnswer))
  }
  assert.match(cyberLab(c),/practice.zip/)
  assert.ok(makeStudyPDF(c,c.studyAnswer).output().startsWith('%PDF'))
 }
}
const first=by('cyber-01-01'), second=by('cyber-01-02')
assert.equal(workbookIds.length,89)
assert.match(practiceRun(7,'address 190',{}),/hosts .129 to .190/)
assert.match(practiceRun(7,'route 10 70',{}),/Different prefixes/)
assert.match(packetFilter('udp.port == 53'),/^2 of 2/)
assert.match(packetFilter('dns.flags.response == 1'),/^1 of 2/)
assert.match(packetFilter('tcp'),/^0 of 2/)
assert.match(packetFilter('dns.id == 0x1234'),/^2 of 2/)
for(let i=6;i<84;i++){
 const c=by(workbookIds[i]),m=systemModules[i],html=linuxWorkbook(c),sim={}
 assert.equal(systemIndex(c),i)
 assert.equal(m.tasks.length,6)
 assert.equal(m.exam.length,5)
 for(const [q,options,correct,why] of m.exam){
  assert.ok(q&&options[correct]&&why)
  assert.equal(new Set(options).size,3)
 }
 assert.equal((html.match(/data-section-tab=/g)||[]).length,3)
 assert.equal((html.match(/<fieldset>/g)||[]).length,5)
 assert.ok(html.includes('linuxTerminal')&&!html.includes('undefined'))
 for(let mode=0;mode<3;mode++)assert.match(fieldWidget(i,mode),/<table>/)
 const rendered=lessonContent(c)
 assert.equal((rendered.match(/data-try/g)||[]).length,i>=20?8:i===14||i===15?7:6)
 if(i>=20){
  assert.ok(c.studyAnswer.length>3000)
  assert.equal(m.records.length,3)
  for(const record of m.records)assert.equal(record.length,3)
  const wrong=Number(m.tasks[1][2].at(-1))%3+1
  assert.throws(()=>systemRun(i,'decide A '+wrong,{}),/Reconsider/)
  assert.throws(()=>systemRun(i,'read ../secret',{}),/practice kit/)
  const [file,,,term,expected]=caseBench[m.phase]
  assert.ok(runCase(i,'find '+file+' '+term).includes(expected))
 }
 assert.ok(c.studyAnswer.length>(i>=20?2200:3500)&&!c.studyAnswer.includes('::Map'))
 const results=m.tasks.map(t=>systemRun(i,t[2],sim))
 if(i>=8&&i<=10)assert.deepEqual(results.map(x=>+x[0]).join(''),['221211','121111','211102'][i-8])
 if(i===14)assert.equal(results[2],'8')
 if(i===15)assert.match(results[3],/8 LAB01/)
 if(i===16)assert.match(results[4],/LAB01.:8/)
 if(i===17)assert.equal(results[4],'80')
 if(i===18)assert.equal(results[5],'122')
 if(i===19)assert.match(results[4],/AssertionError/)
 const chunks=c.studyAnswer.split(labFence),saved={}
 for(let j=1;j<chunks.length;j+=2){
  if(/(CLI|Model|Filter|Python|Bash|PowerShell)$/.test(chunks[j-1].trim())){
   for(const cmd of systemLines(chunks[j],i))systemRun(i,cmd,saved)
  }
 }
 const original=c.studyAnswer
 c.studyAnswer='personal lesson';hydrateCyber(db);assert.equal(c.studyAnswer,'personal lesson')
 c.studyAnswer=stockCyberAnswer(cyberExercises[c.id],cyberUnits.find(u=>u.ids.includes(c.id)).goal)
 hydrateCyber(db);assert.equal(c.studyAnswer,original)
}
console.log('Verified 78 workbooks, 468 exercises, 390 questions, 234 comparison views and upgrade behavior')
for(let i=1;i<=5;i++){
 const c=by(cyberUnits[0].ids[i]),m=systemModules[i],html=linuxWorkbook(c)
 assert.equal((html.match(/data-section-tab=/g)||[]).length,3)
 assert.equal((html.match(/<fieldset>/g)||[]).length,5)
 assert.ok(html.includes(m.title))
 assert.equal(m.tasks.length,6)
 const state={},guided={}
 const results=m.tasks.map(task=>systemRun(i,task[2],state))
 if(i===1)assert.equal(results[5],'-rw-r----- 640')
 if(i===2){assert.match(results[4],/517 420 S/);assert.equal(state.running,false)}
 if(i===3)assert.match(results[5],/09:06:20,HTTP200/)
 if(i===4){assert.doesNotMatch(results[2],/4820/);assert.match(results[5],/4820/)}
 if(i===5){assert.match(results[5],/ReadFile,SUCCESS,Offset 0 Length 34/);assert.doesNotMatch(results[5],/3100/)}
 assert.equal((lessonContent(c).match(/data-try/g)||[]).length, c.studyAnswer.split(labFence).filter((s,n)=>n%2===0&&/(Bash|PowerShell)$/.test(s.trim())).length)
 const parts=c.studyAnswer.split(labFence)
 let count=0
 for(let n=1;n<parts.length;n+=2){
  if(!/(Bash|PowerShell)$/.test(parts[n-1].trim()))continue
  for(const cmd of systemLines(parts[n],i)){systemRun(i,cmd,guided);count++}
 }
 console.log(i+1,count,'commands',c.studyAnswer.split(/ +/).length,'words')
 c.studyAnswer=fieldText(i,true)
 hydrateCyber(db)
 assert.equal(c.studyAnswer,fieldText(i))
}
first.studyAnswer=stockCyberAnswer(cyberExercises[first.id],cyberUnits[0].goal)
first.journal='retain';second.studyAnswer='personal edit'
hydrateCyber(db)
assert.equal(first.studyAnswer,fieldText(0))
assert.equal(first.journal,'retain')
assert.equal(second.studyAnswer,'personal edit')
first.studyAnswer=fieldText(0,true)
hydrateCyber(db)
assert.equal(first.studyAnswer,fieldText(0))
assert.match(linuxWorkbook(first),/Practice command/)
assert.equal(lessonTitle(first),linuxTitle)
const sim={work:false},results=linuxTasks.map(task=>linuxRun(task[2],sim))
assert.equal(results[2],'8')
assert.match(results[3].split(String.fromCharCode(10))[1],/Modified/)
assert.match(results[4].split(String.fromCharCode(10))[4],/Modified/)
assert.match(results[5],/2 Restart/)
assert.throws(()=>linuxRun('unknown',sim))
linuxRun('cd work',sim)
assert.equal(linuxRun('wc -l ../events.csv',sim),'10')
assert.equal(linuxCSV,fixture)
assert.equal((linuxWorkbook(first).match(/data-section-tab=/g)||[]).length,3)
assert.match(lessonContent(first),/Run in terminal/)
const guided={work:false},lines=[]
const blocks=first.studyAnswer.split(labFence)
for(let n=1;n<blocks.length;n+=2){
 if(blocks[n-1].trim().endsWith('Bash')){
  for(const cmd of blocks[n].trim().split(String.fromCharCode(10))){
   lines.push([cmd,linuxRun(cmd,guided)])
  }
 }
}
assert.equal(guided.report.get('lab01.csv').length,8)
assert.equal(guided.report.get('with-header.csv').length,9)
assert.equal(lines.find(([cmd])=>cmd==='echo $?')[1],'1')
console.log('Simulated',lines.length,'commands from the study guide')
assert.match(fieldWidget(1,'000'),/000 · ----------/)
console.log('Verified 89 lessons, PDFs, phase pages, migration and archive isolation')
`,context)
const p=fs.readFileSync('labs/dns.pcap')
let offset=24
for(let i=0;i<2;i++){
 assert.equal(p.readUInt32LE(offset+4),i*25000)
 const length=p.readUInt32LE(offset+8)
 const ip=offset+30
 assert.equal(length,p.readUInt16BE(ip+2)+14)
 assert.equal(p.readUInt16BE(ip+20),i?53:49152)
 assert.equal(p.readUInt16BE(ip+28),0x1234)
 offset+=length+16
}
assert.equal(offset,p.length)
console.log('Packet lengths, timing and transaction ID verified')
