const infraLab=(()=>{
const names=['index.html','style.css','app.js']
const starter=[
`<main>
  <small>FIELD NOTES / 01</small>
  <h1>My first website</h1>
  <p>Made in Infrastructure Lab.</p>
  <button>Say hello</button>
</main>`,
`body {
  margin: 0;
  background: #e4f5ee;
  color: #113d39;
  font: 18px system-ui;
}
main { padding: 14% 9%; }
small { letter-spacing: 3px; }
h1 { font: 48px Georgia; }
button {
  background: #115c52;
  color: white;
  padding: 12px 22px;
  border: none;
  border-radius: 30px;
  cursor: pointer;
}`,
`const button = document.querySelector('button')
button.onclick = () => {
  button.textContent = 'Hello, world!'
}`]
const tabs=['Web editor','Linux & server','Networking','Git & GitHub']
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function project(name){
 return {name,files:[...starter],history:[{name:'Starter website',files:[...starter]}],running:true,dns:true,link:true,logs:['Server started · site.test'],terminal:'',tab:0,file:0}
}
function build([html,css,js]){
 return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"><style>${css.replace(/<\/style/gi,'<\\/style')}</style><body>${html}<script>${js.replace(/<\/script/gi,'<\\/script')}</script>`
}
function open(){
 if(document.getElementById('infraRoot'))return
 const page=document.getElementById('page')
 page.innerHTML='<section id="infraRoot"></section>'
 const root=page.firstElementChild,q=id=>root.querySelector('#il'+id)
 const key='infra-projects-v1'
 let store={projects:[project('My website')],current:0},timer
 try{store=JSON.parse(localStorage.getItem(key))||store}catch{}
 let p=store.projects[store.current]
 function save(){
 try{localStorage.setItem(key,JSON.stringify(store));q('Status').textContent='Saved in this browser'}
 catch{q('Status').textContent='Unable to save · export your website'}
 }
 function show(){
 clearTimeout(timer)
 root.innerHTML=`<div class="ilRow"><button data-do="go" data-id="library">← Library</button><h1>Infrastructure Lab</h1><select id="ilProjects" aria-label="Project">${store.projects.map((x,j)=>`<option value="${j}" ${j===store.current?'selected':''}>${esc(x.name)}</option>`).join('')}</select><button id="ilNew">+ Project</button><button id="ilExport">Export HTML ↓</button><a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT ↗</a></div>
 <div class="ilTabs">${tabs.map((x,j)=>`<button data-tab="${j}" aria-pressed="${p.tab===j}"><small>0${j+1}</small> ${x}</button>`).join('')}</div>
 <div class="ilRow ilInfo"><strong>${p.tab===3?'Version control · ':p.tab?'Simulation · ':'Live preview · '}${esc(p.name)}</strong><span>site.test · server ${p.running?'on':'off'}</span><span id="ilStatus"></span></div><div id="ilWork"></div>`
 q('Projects').onchange=e=>{store.current=+e.target.value;p=store.projects[store.current];show()}
 q('New').onclick=()=>{
 const title=prompt('Name your new website project')?.trim()
 if(!title)return
 if(store.projects.some(x=>x.name===title))return alert('Choose a different project name.')
 p=project(title);store.current=store.projects.push(p)-1;show()
 }
 q('Export').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([build(p.files)],{type:'text/html'}));a.download='index.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 root.querySelectorAll('[data-tab]').forEach(x=>x.onclick=()=>{p.tab=+x.dataset.tab;show()})
 ;[web,server,network,git][p.tab]();save()
 }
 const frame='<iframe title="Website preview" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>'
 function preview(){root.querySelector('iframe').srcdoc=build(p.files)}
 function web(){
 q('Work').innerHTML=`<div class="ilGrid"><section><div class="ilRow">${names.map((name,j)=>`<button data-file="${j}" aria-pressed="${p.file===j}">${name}</button>`).join('')}</div>
 <textarea id="ilCode" spellcheck="false" aria-label="${names[p.file]}"></textarea><span>${['Change the heading between &lt;h1&gt; and &lt;/h1&gt;.','Change the background color in body.','Change the greeting, then click the preview button.'][p.file]}</span></section>
 <section><div class="ilRow"><h2>Preview</h2><button id="ilSize">Phone view</button><button id="ilRun">Run ↻</button></div>${frame}<span>Local preview runs independently of the simulated server.</span></section></div>`
 root.querySelectorAll('[data-file]').forEach(x=>x.onclick=()=>{clearTimeout(timer);p.file=+x.dataset.file;web();save()})
 q('Code').value=p.files[p.file]
 q('Code').oninput=e=>{p.files[p.file]=e.target.value;save();clearTimeout(timer);timer=setTimeout(()=>{if(root.isConnected)preview()},500)}
 q('Run').onclick=preview
 q('Size').onclick=e=>{e.target.textContent=root.querySelector('iframe').classList.toggle('ilPhone')?'Full width':'Phone view'}
 preview()
 }
 function log(text){p.logs=[text,...p.logs].slice(0,20)}
 function server(){
 q('Work').innerHTML=`<div class="ilGrid"><section><h2>Linux terminal</h2><span>Practice inside /site. No commands run on your device.</span>
 <pre id="ilOut"></pre><form class="ilRow" id="ilShell"><label for="ilCmd">$</label><input id="ilCmd" autocomplete="off" placeholder="Type help"><button>Run</button></form>
 <div class="ilRow">${['ls','pwd','cat index.html','status','help','clear'].map(x=>`<button data-cmd="${x}">${x}</button>`).join('')}</div></section>
 <section><h2>Web service · ${p.running?'Running':'Stopped'}</h2><span>site.test · 192.0.2.10 · /site</span><div class="ilRow"><button id="ilPower">${p.running?'Stop':'Start'} server</button><button id="ilRestart">Restart</button><button id="ilTest">Test request →</button></div><h2>Service logs</h2><pre>${esc(p.logs.join('\n'))}</pre></section></div>`
 const out=q('Out');out.textContent=p.terminal||'Try ls to see your website files.';out.scrollTop=out.scrollHeight
 function run(cmd){
 const j=names.indexOf(cmd.slice(4))
 let answer=({ls:names.join('  '),pwd:'/site',status:p.running?'Running':'Stopped',help:'ls · pwd · cat filename · status · start · stop · restart · clear'})[cmd]
 if(cmd.startsWith('cat '))answer=j<0?'File not found':p.files[j]
 if(['start','stop','restart'].includes(cmd)){p.running=cmd!=='stop';answer='Server '+(cmd==='restart'?'restarted':p.running?'started':'stopped');log(answer)}
 p.terminal=cmd==='clear'?'':(p.terminal+'$ '+cmd+'\n'+(typeof answer==='string'?answer:'Unknown command. Type help.')+'\n').slice(-12000)
 show();q('Cmd').focus()
 }
 q('Shell').onsubmit=e=>{e.preventDefault();run(q('Cmd').value.trim())}
 root.querySelectorAll('[data-cmd]').forEach(x=>x.onclick=()=>run(x.dataset.cmd))
 q('Power').onclick=()=>run(p.running?'stop':'start')
 q('Restart').onclick=()=>run('restart')
 q('Test').onclick=()=>{p.tab=2;show();q('Send').click()}
 }
 function network(){
 q('Work').innerHTML=`<div class="ilGrid"><section><h2>Request a web page</h2><p>Send a request, then turn off a connection and try again.</p>
 <div class="ilRow"><button id="ilLink">Network · ${p.link?'On':'Off'}</button><button id="ilDNS">DNS · ${p.dns?'On':'Off'}</button><button id="ilService">Server settings →</button></div>
 <div class="ilPath"><b>Browser</b> → <b>DNS</b> → <b>Server</b></div>
 <button id="ilSend">Send request · GET site.test →</button><div id="ilSteps" role="status"></div></section><section><h2>Response</h2><div id="ilResponse">Waiting for a request</div></section></div>`
 q('Link').onclick=()=>{p.link=!p.link;show()}
 q('DNS').onclick=()=>{p.dns=!p.dns;show()}
 q('Service').onclick=()=>{p.tab=1;show()}
 q('Send').onclick=()=>{
 const steps=!p.link?['Offline. Turn Network on.']:!p.dns?['Browser connected','Name lookup failed. Turn DNS on.']:['Browser connected','DNS · site.test → 192.0.2.10',p.running?'GET / · 200 OK':'Connection refused. Start the server in Server settings.']
 q('Steps').innerHTML=steps.map((x,j)=>`<p style="animation-delay:${j*.2}s">${j+1}. ${x}</p>`).join('')
 root.querySelectorAll('.ilPath b').forEach((x,j)=>x.classList.toggle('ilPass',j<steps.length-1||j===2&&p.running&&p.link&&p.dns))
 if(p.link&&p.dns&&p.running){log('GET / · 200 OK');q('Response').innerHTML=frame;preview();save()}
 else q('Response').textContent='No HTTP response'
 }
 }
 function sync(changes){
 const branch='infra-practice',repo='rootuser77890/research-lab'
 const slug=p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'project'
 const path='infra-projects/'+slug+'.json',url='https://api.github.com/repos/'+repo+'/contents/'+path
 const panel=document.createElement('section')
 panel.className='ilSync'
 panel.innerHTML=`<div class="ilRow"><h2>GitHub · public branch</h2><a href="https://github.com/${repo}/tree/${branch}/infra-projects" target="_blank" rel="noopener noreferrer">View branch ↗</a></div>
 <div>${repo} / <b>${branch}</b> / ${path}</div>
 <div class="ilRow"><button id="ilPull">Pull from GitHub</button><button id="ilPush" ${changes?'disabled':''}>Push latest commit ↑</button><span id="ilSyncMsg" role="status">${changes?'Commit your edits locally before pushing.':'Pull to compare this project with GitHub.'}</span></div>
 <details id="ilAuth"><summary>Authorize a push</summary><p>Use a short-lived fine-grained GitHub token limited to research-lab with Contents read and write. Enter it only here, never in chat. It is cleared when you push.</p><input type="password" id="ilToken" aria-label="GitHub token" autocomplete="off" placeholder="GitHub token"><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer"> GitHub token settings ↗</a></details>`
 q('Work').prepend(panel)
 const msg=q('SyncMsg'),pull=q('Pull'),push=q('Push'),target=p
 async function run(write){
 const token=q('Token').value.trim();q('Token').value=''
 pull.disabled=push.disabled=true
 msg.textContent='Checking GitHub…'
 try{
 const response=await fetch(url+'?ref='+branch,{cache:'no-store',credentials:'omit'})
 if(!panel.isConnected||target!==p)return
 if(!response.ok&&response.status!==404)throw Error('GitHub read failed ('+response.status+'). Try again later.')
 let remote,sha
 if(response.ok){
 const file=await response.json()
 sha=file.sha
 remote=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))))
 if(remote.name!==p.name||!Array.isArray(remote.files)||remote.files.length!==3||!remote.files.every(f=>typeof f==='string'))throw Error('Different project or unsupported file. Choose a unique project name.')
 }
 if(!panel.isConnected||target!==p)return
 const same=files=>remote&&files.every((v,i)=>v===remote.files[i])
 if(!write){
 if(!remote){msg.textContent='No remote copy yet. Push to create one.';return}
 if(same(p.files)){p.remoteSha=sha;save();msg.textContent='Your files match GitHub.';return}
 if(!confirm('Load the public GitHub copy? Your current files will be saved in local history. Only proceed if you trust this code.')){msg.textContent='Pull cancelled.';return}
 p.history.unshift({name:'Before pull',files:[...p.files]})
 p.files=remote.files;p.remoteSha=sha;p.history.unshift({name:'Pulled '+sha.slice(0,7),files:[...p.files]})
 show();q('SyncMsg').textContent='Pulled from GitHub. Open the editor to preview.';return
 }
 if(same(p.files)){p.remoteSha=sha;save();msg.textContent='Already up to date.';return}
 if(remote&&sha!==p.remoteSha&&(p.remoteSha||!same(starter)))throw Error('GitHub has different changes. Pull first. Your current files will be kept in history.')
 if(!token){q('Auth').open=true;q('Token').focus();msg.textContent='Enter a token, then click Push again.';return}
 if(!confirm('Publish all three files and the latest commit message publicly to '+repo+' / '+branch+' / '+path+'? Check for secrets first.')){msg.textContent='Push cancelled.';return}
 const bytes=new TextEncoder().encode(JSON.stringify({name:p.name,files:p.files},null,2))
 if(bytes.length>950000)throw Error('Project exceeds the 950 KB sync limit.')
 const content=btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''))
 const result=await fetch(url,{method:'PUT',credentials:'omit',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({message:p.history[0].name,content,sha,branch})})
 if(!result.ok)throw Error(result.status===409?'Remote changed. Pull before retrying.':'Push failed ('+result.status+'). Check repository permissions and token.')
 const info=await result.json();target.remoteSha=info.content.sha
 if(root.isConnected)save()
 msg.textContent='Published commit '+info.commit.sha.slice(0,7)
 }catch(e){msg.textContent=e.message}
 finally{pull.disabled=false;push.disabled=!!changes}
 }
 pull.onclick=()=>run(false);push.onclick=()=>run(true)
 }

 function git(){
 const last=p.history[0],changes=names.map((name,j)=>{
 if(p.files[j]===last.files[j])return ''
 const before=last.files[j].split('\n'),after=p.files[j].split('\n'),lines=[]
 for(let k=0;k<Math.max(before.length,after.length);k++){
 if(before[k]===after[k])continue
 if(k<before.length)lines.push('- '+before[k])
 if(k<after.length)lines.push('+ '+after[k])
 }
 return `<details open><summary>${name}</summary><pre>${esc(lines.join('\n'))}</pre></details>`
 }).join('')
 q('Work').innerHTML=`<div class="ilGrid"><section><h2>Local changes</h2><p>Commit here first. Push separately to publish the latest snapshot.</p>${changes||'<p>No changes yet. Edit your website first.</p>'}<button id="ilEdit">Open editor →</button>
 <form class="ilRow" id="ilCommit"><input required maxlength="100" aria-label="Commit message" placeholder="Describe your change"><button ${changes?'':'disabled'}>Commit locally</button></form></section>
 <section><h2>Local history</h2><span>Restore a version to the editor. Your commit history stays intact.</span>${p.history.map((x,j)=>`<div class="ilRow"><strong>${esc(x.name)}</strong><button data-restore="${j}">Restore</button></div>`).join('')}<a href="https://github.com/" target="_blank" rel="noopener noreferrer">Open GitHub ↗</a></section></div>`
 sync(changes)
 q('Edit').onclick=()=>{p.tab=0;show()}
 q('Commit').onsubmit=e=>{e.preventDefault();const name=e.target.elements[0].value.trim();if(changes&&name){p.history.unshift({name,files:[...p.files]});show()}}
 root.querySelectorAll('[data-restore]').forEach(x=>x.onclick=()=>{if(changes&&!confirm('Replace uncommitted edits with this version?'))return;p.files=[...p.history[+x.dataset.restore].files];p.tab=0;show()})
 }
 show()
}
return {open}
})()
