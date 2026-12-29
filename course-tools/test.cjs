const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
process.chdir(require('node:path').join(__dirname,'../websites/lab'))
const old={subjects:[{id:'s',name:'Lab',color:1}],topics:[{id:'original',s:'s',name:'Cybersecurity Study',tags:[],phases:Array.from({length:18},(_,i)=>({id:'p'+i,name:'Legacy '+i}))}],cards:[{id:'first',t:'original',name:'History',kind:'note',lessonPhase:'p0',tags:[],studied:true,journal:'keep'}],edges:[],positions:{}}
const nodes={},document={documentElement:{dataset:{}},addEventListener(){},querySelectorAll(){return []},querySelector(q){return nodes[q]??={value:'',classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},style:{},showModal(){},close(){}}}}
const context=vm.createContext({document,window:{jspdf:require('./../websites/lab/jspdf.umd.min.js'),addEventListener(){},scrollTo(){}},location:{hash:'#topic/cyber-practical'},history:{},localStorage:{getItem:k=>k==='research-v1'?JSON.stringify(old):null},console,assert,old,URL,setTimeout,clearTimeout})
for(const file of ['cyber','field','study','script']) vm.runInContext(fs.readFileSync(file+'.js','utf8'),context,{filename:file})
vm.runInContext(`
assert.match($('#page').innerHTML,/Reference archive/)
hydrateCyber(db)
assert.equal(db.cards.length,85)
assert.equal(db.topics.length,2)
assert.equal(JSON.stringify(db.cards[0]),JSON.stringify(old.cards[0]))
assert.equal(courseCards().length,84)
assert.equal(new Set(db.cards.map(c=>c.id)).size,85)
assert.equal(cyberUnits.map(u=>u.ids.length).join(','),'6,8,6,6,6,8,7,9,8,8,6,6')
for(const phase of by(cyberId).phases){
 const {items}=phaseInfo(phase.id)
 assert.match(phasePage(phase.id,''),/PHASE PROJECT/)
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
first.studyAnswer=stockCyberAnswer(cyberExercises[first.id],cyberUnits[0].goal)
first.journal='retain';second.studyAnswer='personal edit'
hydrateCyber(db)
assert.equal(first.studyAnswer,fieldText(0))
assert.equal(first.journal,'retain')
assert.equal(second.studyAnswer,'personal edit')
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
