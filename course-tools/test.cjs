const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
process.chdir(require('node:path').join(__dirname,'../websites/lab'))
const old={subjects:[{id:'s',name:'Lab',color:1}],topics:[{id:'original',s:'s',name:'Cybersecurity Study',tags:[],phases:Array.from({length:18},(_,i)=>({id:'p'+i,name:'Legacy '+i}))}],cards:[{id:'first',t:'original',name:'History',kind:'note',lessonPhase:'p0',tags:[],studied:true,journal:'keep'}],edges:[],positions:{}}
const nodes={},document={documentElement:{dataset:{}},addEventListener(){},querySelectorAll(){return []},querySelector(q){return nodes[q]??={value:'',classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},style:{},showModal(){},close(){}}}}
const context=vm.createContext({fixture:fs.readFileSync("labs/events.csv","utf8").replaceAll("\r","").trim(),document,window:{jspdf:require('./../websites/lab/jspdf.umd.min.js'),addEventListener(){},scrollTo(){}},location:{hash:'#topic/cyber-practical'},history:{},localStorage:{getItem:k=>k==='research-v1'?JSON.stringify(old):null},console,assert,old,URL,setTimeout,clearTimeout})
for(const file of ['cyber','linux','systems','field','study','script']) vm.runInContext(fs.readFileSync(file+'.js','utf8'),context,{filename:file})
vm.runInContext(`
assert.match($('#page').innerHTML,/Start with the evidence/)
assert.ok($('#page').innerHTML.indexOf('FIELD LABS')>$('#page').innerHTML.lastIndexOf('phaseCard'))
assert.doesNotMatch($('#page').innerHTML,/Reference archive/)
hydrateCyber(db)
assert.equal(db.cards.length,85)
assert.equal(db.topics.length,2)
assert.equal(JSON.stringify(db.cards[0]),JSON.stringify(old.cards[0]))
assert.equal(courseCards().length,84)
assert.equal(new Set(db.cards.map(c=>c.id)).size,85)
assert.equal(cyberUnits.map(u=>u.ids.length).join(','),'6,8,6,6,6,8,7,9,8,8,6,6')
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
 if(phase.id==='cyber-01')assert.match(page,/Open module →/)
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
console.log('Verified 84 lessons, PDFs, phase pages, migration and archive isolation')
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
