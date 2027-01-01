// Python workspace uses the same persistence boundary as the library.
const pythonLab=(()=>{
 let active,dispose
 function close(){dispose?.();dispose=null;document.body.classList.remove('pythonOpen')}
 function open(){
  if($('#pythonLab'))return
  document.body.classList.add('pythonOpen')
  const files=db.pythonExperiments||[]
  active=history.state?.pythonExperiment||active
  let file=files.find(x=>x.id===active)||files[0]||fresh()
  function fresh(){return {id:uid(),name:'Experiment '+(files.length+1),code:'print("Hello, Python!")\n',output:'',lines:'',chat:''}}
  $('#page').innerHTML=`<section id="pythonLab" class="pyFocused">
   <div class="pyBar"><div class="pyScroll"><div class="pyTop"><div><button data-do="go" data-id="library">← Library</button><h1>Python Lab</h1></div>
   <div><select id="pyFiles" aria-label="Saved experiments"></select><button id="pyNew">＋ New</button><button id="pyImport">Import .py</button><input id="pyUpload" type="file" accept=".py,.txt" hidden></div></div>
   <div class="pySplit"><a id="pyChatOpen" title="Right-click and choose Open link in split view in Chrome" target="_self" rel="noreferrer" href="https://chatgpt.com/">ChatGPT →</a><button id="pyHistory" popovertarget="pyChats">Chats</button></div>
   <div class="pyTools"><input id="pyName" aria-label="Experiment name" maxlength="70"><span id="pySaveState" role="status"></span><button id="pySave">Save</button><button id="pyDownload" aria-label="Download Python file" title="Download .py">↓ .py</button></div></div><button id="pyRun">▶ Run</button></div><div class="pyLayout">
    <div class="pyStudio">
     
     <div class="pyEditor"><textarea id="pySource" aria-label="Python code" spellcheck="false"></textarea></div>
     <details id="pyInputs"><summary>Program input <span>For input() · one answer per line</span></summary><textarea id="pyLines" rows="3" placeholder="Type answers here before running" aria-label="Program input"></textarea></details>
     <div class="pyConsole"><strong>Output</strong><span id="pyStatus" role="status"></span><input id="pySize" type="range" min="12" max="45" value="23" aria-label="Output height" title="Adjust output height"><button id="pyClear">Clear</button></div>
     <pre id="pyResult" tabindex="0" aria-live="polite"></pre>
     <div class="pyMeta">Python in your browser · Ctrl + Enter to run · Stop resets Python</div>
    </div>
    <section id="pyChats" popover aria-label="Saved ChatGPT chats">
     <div><strong>Saved chats</strong><button popovertarget="pyChats" popovertargetaction="hide" aria-label="Close chats">×</button></div>
     <p>Save a conversation link to reopen its history in ChatGPT. Links are available across your Python experiments.</p>
     <div id="pyChatList"></div>
     <form id="pyChatForm">
      <label>Chat name<input id="pyChatName" maxlength="80" placeholder="Optional"></label>
      <label>Conversation link<input id="pyLink" type="url" required placeholder="https://chatgpt.com/c/…"></label>
      <button class="primary">Save chat</button> <a id="pyNewChat" href="https://chatgpt.com/">New chat ↗</a>
     </form>
     <span id="pyFeedback" role="status"></span>
    </section>
   </div>
  </section>`
  const editor=CodeMirror.fromTextArea($('#pySource'),{mode:'python',theme:'material-ocean',lineNumbers:true,indentUnit:4,tabSize:4,lineWrapping:true,screenReaderLabel:'Python code',extraKeys:{Tab:cm=>cm.somethingSelected()?cm.indentSelection('add'):cm.replaceSelection('    '),'Ctrl-Enter':run,'Cmd-Enter':run,'Ctrl-S':storeFile,'Cmd-S':storeFile}})
  let frame,timeout,dirty=false,delay,busy=false,ready=false,loading=false,runInput
  const status=$('#pyStatus'),result=$('#pyResult'),runBtn=$('#pyRun'),state=$('#pySaveState'),feedback=$('#pyFeedback')
  const resize=new ResizeObserver(()=>editor.refresh())
  resize.observe(editor.getWrapperElement())
  const hint='Press Run to see your result here.'
  function list(){
   const select=$('#pyFiles')
   select.replaceChildren()
   for(const f of files.includes(file)?files:[file,...files])select.add(new Option(f.name,f.id))
   select.value=file.id
  }
  function show(f){
   loading=true;file=f;active=f.id
   $('#pyName').value=f.name;editor.setValue(f.code);editor.clearHistory()
   $('#pyLines').value=f.lines||'';$('#pyInputs').open=!!f.lines
   result.textContent=f.output||hint;status.textContent=f.output?(f.stale?'Earlier output · run again':'Last run'):'Ready to run'
   $('#pyChatForm').reset();feedback.textContent='';chatLink()
   state.textContent=files.includes(f)?'In library':'New'
   list();loading=false;dirty=false
  }
  function storeFile(){
   clearTimeout(delay)
   file.name=$('#pyName').value.trim()||'Untitled'
   file.code=editor.getValue();file.lines=$('#pyLines').value
   if(!files.includes(file))files.unshift(file)
   db.pythonExperiments=files
   try{save();dirty=false;state.textContent='In library';list();return true}
   catch{state.textContent='Save failed · download .py';return false}
  }
  function change(source){
   if(loading)return
   if(source===editor||source.target===$('#pyLines')){
    file.stale=true
    if(!busy&&file.output)status.textContent='Earlier output · run again'
   }
   dirty=true;state.textContent='Editing…';clearTimeout(delay);delay=setTimeout(storeFile,900)
  }
  editor.on('change',change)
  $('#pyName').oninput=$('#pyLines').oninput=change
  $('#pySave').onclick=storeFile
  function switchTo(f){
   if(busy||dirty&&!storeFile()){list();return}
   reset();show(f)
  }
  $('#pyFiles').onchange=e=>switchTo(files.find(f=>f.id===e.target.value)||file)
  $('#pyNew').onclick=()=>switchTo(fresh())
  $('#pyImport').onclick=()=>$('#pyUpload').click()
  $('#pyUpload').onchange=async e=>{
   const source=e.target.files[0];e.target.value=''
   if(!source)return
   if(source.size>200000)return toast('Choose a text file under 200 KB.')
   const code=await source.text()
   if(!status.isConnected||busy)return
   switchTo({...fresh(),name:source.name.replace(/\.(py|txt)$/i,''),code})
  }
  $('#pyDownload').onclick=()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([editor.getValue()],{type:'text/plain'}))
   a.download=($('#pyName').value.trim()||'main')+'.py';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  function reset(){
   clearTimeout(timeout);frame?.remove();frame=null;ready=false;busy=false
   runBtn.textContent='▶ Run'
  }
  function stop(message){reset();status.textContent=message}
  function execute(){
   clearTimeout(timeout);status.textContent='Running…'
   frame.contentWindow.postMessage(runInput,'*')
   timeout=setTimeout(()=>stop('Stopped after 30 seconds'),30000)
  }
  function run(){
   if(busy)return stop('Stopped')
   if(!editor.getValue().trim()){status.textContent='Type some Python first';return}
   runInput={code:editor.getValue(),lines:$('#pyLines').value?$('#pyLines').value.split('\n'):[]}
   file.stale=false;file.output=''
   storeFile();busy=true;runBtn.textContent='■ Stop';result.textContent=''
   if(ready)return execute()
   status.textContent='Loading Python…'
   frame=document.createElement('iframe');frame.hidden=true
   frame.setAttribute('sandbox','allow-scripts');frame.src='python-runtime.html?v=py1'
   frame.title='Isolated Python runtime'
   $('#pythonLab').append(frame)
   timeout=setTimeout(()=>stop('Could not load Python. Try Run again.'),60000)
  }
  function receive(e){
   if(!frame||e.source!==frame.contentWindow||!busy)return
   const {type,text}=e.data||{}
   if(type==='failed')return stop('Python unavailable. Check your connection and retry.')
   if(type==='ready'&&!ready){ready=true;execute();return}
   if(!ready)return
   if((type==='out'||type==='error')&&typeof text==='string')result.textContent=(result.textContent+text).slice(0,38000)
   if(type==='done'||type==='error'){
    clearTimeout(timeout);busy=false;runBtn.textContent='▶ Run'
    status.textContent=file.stale?'Earlier output · run again':type==='error'?'Python error':'Finished'
    if(!result.textContent)result.textContent='Finished without printed output.'
    file.output=result.textContent;storeFile()
   }
  }
  window.addEventListener('message',receive)
  runBtn.onclick=run
  $('#pyClear').onclick=()=>{if(!busy){result.textContent=hint;file.output='';storeFile()}}
  function chatLink(){
   const link=$('#pyChatOpen')
   const valid=/^https:\/\/chatgpt\.com\/c\/[\w-]+\/?$/.test(file.chat)
   link.href=valid?file.chat:'https://chatgpt.com/'
   link.textContent=valid?'Resume chat →':'ChatGPT →'
  }
  $('#pyChatOpen').onclick=async e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   e.preventDefault()
   const link=e.currentTarget,selected=file
   if(busy)return toast('Finish or stop Python before leaving this tab.')
   if(dirty&&!storeFile())return toast('Save your experiment before leaving.')
   if(persist.hasUnsavedChanges?.()){
    toast('Waiting for cloud save…')
    for(let i=0;i<80&&persist.hasUnsavedChanges();i++)await new Promise(resolve=>setTimeout(resolve,100))
   }
   if(!link.isConnected||selected!==file||busy)return
   if(dirty||persist.hasUnsavedChanges?.())return toast('Changes are still unsaved. Check sync and try again.')
   history.replaceState({...history.state,pythonExperiment:file.id},'')
   location.assign(link.href)
  }
  const size=$('#pySize')
  size.value=localStorage.getItem('python-output-height')||'23'
  size.oninput=()=>{
   $('#pythonLab').style.setProperty('--output-height',size.value+'dvh')
   localStorage.setItem('python-output-height',size.value)
  }
  size.oninput()
  $('#pyNewChat').onclick=$('#pyChatOpen').onclick
  function historyLinks(){
   const links=new Map()
   for(const entry of [...(db.pythonChats||[]),...files.map(f=>({url:f.chat,name:f.name}))]){
    if(!/^https:\/\/chatgpt\.com\/c\/[\w-]+\/?$/.test(entry.url))continue
    const url=entry.url.replace(/\/$/,'')
    if(!links.has(url))links.set(url,entry.name||'ChatGPT conversation')
   }
   return links
  }
  function drawHistory(){
   const list=$('#pyChatList')
   list.replaceChildren()
   for(const [url,name] of historyLinks()){
    const a=document.createElement('a')
    a.href=url;a.textContent=name;a.title=url;a.rel='noreferrer'
    a.onclick=$('#pyChatOpen').onclick
    list.append(a)
   }
   if(!list.children.length)list.textContent='No saved links yet.'
  }
  $('#pyHistory').onclick=drawHistory
  $('#pyChatForm').onsubmit=e=>{
   e.preventDefault()
   const url=$('#pyLink').value.trim().replace(/\/$/,'')
   if(!/^https:\/\/chatgpt\.com\/c\/[\w-]+$/.test(url)){feedback.textContent='Use the conversation address from chatgpt.com/c/…';return}
   const links=historyLinks()
   const name=$('#pyChatName').value.trim()||links.get(url)||$('#pyName').value.trim()||'Python chat'
   links.delete(url)
   db.pythonChats=[{url,name},...Array.from(links,([url,name])=>({url,name}))]
   file.chat=url
   if(storeFile()){
    chatLink();drawHistory();e.target.reset();feedback.textContent='Saved to your library.'
   }else feedback.textContent='Could not save this link.'
  }
  const flush=()=>{if(dirty)storeFile()}
  window.addEventListener('pagehide',flush)
  dispose=()=>{flush();resize.disconnect();reset();window.removeEventListener('message',receive);window.removeEventListener('pagehide',flush);editor.toTextArea()}
  show(file)
 }
 return {open,close}
})()

