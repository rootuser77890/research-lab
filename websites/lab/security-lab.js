const securityLab=(()=>{
const cases=[
 {name:'An unfamiliar sign-in',area:'Identity',question:'Did someone get access, or did the sign-in stop at a challenge?',events:[
 ['08:10','Device','Known laptop','Mira signed in on her registered laptop. Device check passed.'],
 ['08:17','Identity','New device challenge','A new browser requested access to Mira’s account. A challenge was issued. This alone does not establish access.'],
 ['08:18','Identity','Session issued','The identity service created session S42 for the new browser. The challenge was accepted.'],
 ['08:19','Files','Folder listing','S42 listed the project folder. No file download appears in this record.'],
 ['08:23','Support','Owner response','Support verified Mira through a known contact. She did not authorize the new browser.']],
 proof:[2,4],options:['Close as a blocked attempt','Revoke S42 and escalate for account review','Declare every project file stolen'],answer:1,
 why:'A session was issued and the verified owner denies authorizing it. Revoke the session, preserve logs and review account activity. A directory listing does not prove a download.'},
 {name:'The traffic spike',area:'Network',question:'Is the large transfer consistent with an approved backup?',events:[
 ['21:55','Policy','Approved job','Job B17 may transfer up to 5 GB from archive to vault over an encrypted connection at 22:00.'],
 ['21:58','Network','Name lookup','The internal resolver mapped vault to 192.0.2.20. A lookup alone does not prove a transfer.'],
 ['22:00','Network','Volume alert','Archive exceeded its usual traffic level. The alert threshold is 1 GB.'],
 ['22:04','Network','Transfer summary','Job B17 · archive → vault (192.0.2.20) · encrypted · 4.2 GB sent.'],
 ['22:06','Device','Routine update','A workstation installed an approved printer update.']],
 proof:[0,3],options:['Disconnect the entire network','Permanently disable volume alerts','Document the matching backup and close this alert'],answer:2,
 why:'The job ID, endpoints, time, encryption and volume match the approval. Record the match for this alert. A high byte count alone does not establish data theft.'},
 {name:'The changed report',area:'File integrity',question:'Which copy can you trust before restoring the report?',events:[
 ['14:00','Policy','Verified baseline','The signed release record lists report.pdf with digest label A17. Labels represent full hashes in this simulation.'],
 ['14:05','Files','Integrity alert','The working copy of report.pdf now has digest label C82. No change was approved.'],
 ['14:06','Files','Recent copy','The newest shared copy has digest label C82. Its filename matches the release.'],
 ['14:08','Backup','Protected snapshot','The read-only snapshot of report.pdf was verified against digest label A17.'],
 ['14:09','Device','Account activity','A shared workstation was active. This does not identify who changed the report.']],
 proof:[0,3],options:['Preserve the changed file and restore the verified snapshot','Overwrite the snapshot with the recent copy','Attribute the change to the workstation owner'],answer:0,
 why:'The protected snapshot matches the signed baseline. Preserve the changed file for review, restore the verified copy and verify it again. A digest identifies content, not the person responsible.'}
]
function open(){
 if(document.getElementById('secLab'))return
 const page=document.getElementById('page')
 page.innerHTML='<section id="secLab"></section>'
 const root=page.firstElementChild,el=id=>root.querySelector('#sl'+id)
 let state={},i=0,n=0,c,d
 try{state=JSON.parse(localStorage.getItem('securityCases1'))||{};i=Number(state.current)||0;if(!cases[i])i=0}catch{}
 function save(){
 state.current=i
 try{localStorage.setItem('securityCases1',JSON.stringify(state));el('Saved').textContent='Saved in this browser'}catch{el('Saved').textContent='Storage unavailable · export your report'}
 }
 function render(){
 c=cases[i];d=state[i]??={pins:[],notes:'',choice:-1,checked:false}
 root.innerHTML=`<div class="slRow"><button data-do="go" data-id="library">← Library</button><h1>Cybersecurity Lab</h1><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT ↗</a><button id="slExport">Export report ↓</button></div>
 <div class="slHero"><div><small>INCIDENT DESK &nbsp; / &nbsp; FICTIONAL DATA</small><h2>${c.name}</h2><p>${c.question}</p></div><label>Switch investigation<select id="slCase">${cases.map((x,j)=>`<option value="${j}" ${i===j?'selected':''}>0${j+1} · ${x.area}</option>`).join('')}</select></label></div>
 <div class="slGrid"><div><section><div class="slRow"><h3>01 &nbsp; Inspect events</h3><input id="slFind" type="search" aria-label="Filter evidence" placeholder="Search logs…"></div><div id="slList"></div>
 <article id="slDetail"></article></section>
 <details><summary>Log console · simulation</summary><p>Try <code>list</code>, <code>show 2</code> or <code>find vault</code>. Only these sample records are available.</p><pre id="slOut" aria-live="polite">Ready. Type help for commands.</pre><form id="slCmd"><input aria-label="Log command" placeholder="help" autocomplete="off"><button>Run</button></form></details></div>
 <section><h3>02 &nbsp; Pin two key records</h3><p>Choose the strongest evidence for your decision.</p><div id="slPins"></div><label>Investigation notes<textarea id="slNotes" rows="3" placeholder="What happened? What remains uncertain?"></textarea></label>
 <h3>03 &nbsp; Choose a response</h3>${c.options.map((x,j)=>`<label class="slOption"><input type="radio" name="slChoice" value="${j}" ${d.choice===j?'checked':''}>${x}</label>`).join('')}
 <button class="slAction" id="slCheck">Check decision</button><div role="status" id="slResult"></div><div class="slRow"><span id="slSaved"></span><button id="slReset">Reset case</button></div></section></div>`
 el('Notes').value=d.notes
 el('Notes').oninput=e=>{d.notes=e.target.value;save()}
 el('Case').onchange=e=>{i=+e.target.value;n=0;render()}
 el('Find').oninput=list
 root.querySelectorAll('input[type=radio]').forEach(x=>x.onchange=()=>{d.choice=+x.value;changed()})
 el('Check').onclick=()=>{d.checked=true;feedback();save()}
 el('Reset').onclick=()=>{if(confirm('Clear your notes, pins and decision for this case?')){delete state[i];n=0;render()}}
 el('Export').onclick=()=>{
 const body=[c.name,'Fictional investigation',c.question,...d.pins.map(j=>c.events[j].join(' | ')),d.notes,'Response: '+(c.options[d.choice]||'Pending'),el('Result').textContent].join('\n\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/plain'}));a.download='investigation-0'+(i+1)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 el('Cmd').onsubmit=e=>{
 e.preventDefault();const input=e.target.elements[0],cmd=input.value.trim().toLowerCase()
 let out='Commands: list | show 1–5 | find text | clear'
 if(cmd==='clear')out=''
 if(cmd==='list'||cmd.startsWith('find '))out=c.events.map((r,j)=>[j+1,...r].join(' · ')).filter(s=>cmd==='list'||s.toLowerCase().includes(cmd.slice(5))).join('\n')||'No matches'
 if(/^show [1-5]$/.test(cmd))out=c.events[Number(cmd.slice(5))-1].join(' · ')
 el('Out').textContent=out;input.value=''
 }
 refresh();save()
 }
 function list(){
 const q=el('Find').value.trim().toLowerCase()
 el('List').innerHTML=c.events.map(([time,src,title],j)=>c.events[j].join(' ').toLowerCase().includes(q)?`<button data-event="${j}" aria-pressed="${n===j}"><code>${time}</code><span>${src}</span><b>${title}</b>${d.pins.includes(j)?'◆':'›'}</button>`:'').join('')||'No matches'
 el('List').querySelectorAll('button').forEach(x=>x.onclick=()=>{n=+x.dataset.event;refresh()})
 }
 function toggle(j){
 if(d.pins.includes(j))d.pins=d.pins.filter(x=>x!==j)
 else if(d.pins.length<2)d.pins.push(j)
 changed();refresh()
 }
 function changed(){d.checked=false;feedback();save()}
 function refresh(){
 list()
 const r=c.events[n],pinned=d.pins.includes(n),full=!pinned&&d.pins.length===2
 el('Detail').innerHTML=`<small>RECORD 0${n+1} · ${r[1]}</small><h3>${r[2]}</h3><p>${r[3]}</p><button id="slPin" ${full?'disabled':''}>${pinned?'Unpin record':full?'Unpin a record to swap':'+ Pin record'}</button>`
 el('Pin').onclick=()=>toggle(n)
 el('Pins').innerHTML=d.pins.map(j=>`<button data-pin="${j}">${c.events[j][2]} ×</button>`).join('')||'No records pinned yet'
 el('Pins').querySelectorAll('button').forEach(x=>x.onclick=()=>toggle(+x.dataset.pin))
 feedback()
 }
 function feedback(){
 el('Result').textContent=!d.checked?'':d.pins.length!==2?'Pin two records first.':d.choice<0?'Select a response first.':!c.proof.every(j=>d.pins.includes(j))?['Look for proof of access and the owner’s statement.','Compare the approval with the actual transfer.','Compare the trusted baseline with a protected copy.'][i]:d.choice!==c.answer?'Your evidence fits. Reconsider which action is supported by those records.':'Case resolved. '+c.why
 }
 render()
}
return {open}
})()
