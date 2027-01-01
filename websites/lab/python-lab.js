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
  $('#page').innerHTML=`<section id="pythonLab">
   <div class="pyTop"><div><button data-do="go" data-id="library">← Library</button><h1>Python Lab</h1></div>
   <div><select id="pyFiles" aria-label="Saved experiments"></select><button id="pyNew">＋ New</button><button id="pyImport">Import .py</button><input id="pyUpload" type="file" accept=".py,.txt" hidden></div></div>
   <div class="pySplit"><a id="pyChatOpen" target="_self" rel="noreferrer" href="https://chatgpt.com/">Open ChatGPT →</a><span>For side-by-side chat in Chrome, right-click the link and choose <b>Open link in split view</b>.</span><button id="pyFocus" aria-pressed="false">Hide question tools</button></div>
   <div class="pyLayout">
    <div class="pyStudio">
     <div class="pyTools"><input id="pyName" aria-label="Experiment name" maxlength="70"><span id="pySaveState" role="status"></span><button id="pySave">Save</button><button id="pyDownload" aria-label="Download Python file" title="Download .py">↓ .py</button><button id="pyRun">▶ Run</button></div>
     <div class="pyEditor"><textarea id="pySource" aria-label="Python code" spellcheck="false"></textarea></div>
     <details id="pyInputs"><summary>Program input <span>For input() · one answer per line</span></summary><textarea id="pyLines" rows="3" placeholder="Type answers here before running" aria-label="Program input"></textarea></details>
     <div class="pyConsole"><strong>Output</strong><span id="pyStatus" role="status"></span><input id="pySize" type="range" min="12" max="45" value="23" aria-label="Output height" title="Adjust output height"><button id="pyClear">Clear</button></div>
     <pre id="pyResult" tabindex="0" aria-live="polite"></pre>
     <div class="pyMeta">Python in your browser · Ctrl + Enter to run · Stop resets Python</div>
    </div>
    <section class="pyChat" aria-label="ChatGPT companion">
     <small>LEARNING COMPANION</small><h2>ChatGPT</h2>
     <p>Type directly in ChatGPT in split view, or prepare a question here and paste it into your chat.</p>
     <button id="pyBeside">Open in a side window ↗</button>
     <details><summary>Use an existing chat</summary><label>ChatGPT conversation link<input id="pyLink" type="url" placeholder="https://chatgpt.com/c/…"></label><button id="pyConnect">Save link</button></details>
     <label for="pyQuestion">Your question</label>
     <textarea id="pyQuestion" rows="4" placeholder="What would you like to try?"></textarea>
     <div class="pyPrompts"><button>Explain my code</button><button>Help me fix this error</button><button>Give me a hint</button></div>
     <div class="pyChecks"><label><input id="pyCode" type="checkbox"> Include code</label><label><input id="pyOutput" type="checkbox"> Include output</label></div>
     <button id="pyCopy">Copy question</button><span id="pyFeedback" role="status"></span>
     <textarea id="pyManual" aria-label="Copy manually" readonly hidden></textarea>
     <p class="pyPrivacy">Only paste what you want to share. Leave passwords and private data out of your experiments and chats.</p>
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
   $('#pyLink').value=f.chat||'';chatLink()
   $('#pyQuestion').value='';feedback.textContent='';$('#pyManual').hidden=true
   $('#pyCode').checked=$('#pyOutput').checked=false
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
   link.textContent=valid?'Continue in ChatGPT →':'Open ChatGPT →'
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
  const narrow=matchMedia('(max-width: 1150px)')
  function focusMode(hidden){
   $('#pythonLab').classList.toggle('pyFocused',hidden)
   $('#pyFocus').textContent=hidden?'Show question tools':'Hide question tools'
   $('#pyFocus').setAttribute('aria-pressed',String(hidden))
   editor.refresh()
  }
  const autoFocus=()=>focusMode(narrow.matches)
  narrow.addEventListener('change',autoFocus)
  $('#pyFocus').onclick=()=>focusMode(!$('#pythonLab').classList.contains('pyFocused'))
  autoFocus()
  const size=$('#pySize')
  size.value=localStorage.getItem('python-output-height')||'23'
  size.oninput=()=>{
   $('#pythonLab').style.setProperty('--output-height',size.value+'dvh')
   localStorage.setItem('python-output-height',size.value)
  }
  size.oninput()
  $('#pyBeside').onclick=()=>{
   const width=Math.min(540,screen.availWidth)
   window.open($('#pyChatOpen').href,'_blank','popup,noopener,noreferrer,width='+width+',height='+Math.min(900,screen.availHeight)+',left='+(screen.availWidth-width)+',top=0')
  }
  $('#pyConnect').onclick=()=>{
   const value=$('#pyLink').value.trim()
   if(value&&!/^https:\/\/chatgpt\.com\/c\/[\w-]+\/?$/.test(value)){feedback.textContent='Use the address of a chat at chatgpt.com/c/…';return}
   file.chat=value;chatLink();if(storeFile())feedback.textContent=value?'Chat linked to this experiment.':'Chat link removed.'
  }
  for(const b of document.querySelectorAll('.pyPrompts button'))b.onclick=()=>{
   $('#pyQuestion').value=b.textContent+'.';$('#pyQuestion').focus()
  }
  $('#pyCopy').onclick=async()=>{
   let question=$('#pyQuestion').value.trim()
   if(!question){$('#pyQuestion').focus();feedback.textContent='Write a question or choose a suggestion.';return}
   let text='I am a beginner using Python in a browser. Please explain in simple steps.\n'+question
   if($('#pyCode').checked)text+='\n\nMy Python code:\n'+editor.getValue()
   if($('#pyOutput').checked&&result.textContent!==hint)text+='\n\nOutput:\n'+result.textContent
   const box=$('#pyManual');box.hidden=true
   try{await navigator.clipboard.writeText(text);feedback.textContent='Copied. Paste into ChatGPT when ready.'}
   catch{box.hidden=false;box.value=text;box.select();feedback.textContent='Copy the selected text and paste into ChatGPT.'}
  }
  const flush=()=>{if(dirty)storeFile()}
  window.addEventListener('pagehide',flush)
  dispose=()=>{flush();narrow.removeEventListener('change',autoFocus);resize.disconnect();reset();window.removeEventListener('message',receive);window.removeEventListener('pagehide',flush);editor.toTextArea()}
  show(file)
 }
 return {open,close}
})()

