const linuxCard='cyber-01-01'
const linuxTitle='Linux Fundamentals & Command Line'
const linuxIntro=String.raw`## The case of the late alert
You are reviewing a training application that returned an error. An operator remembers a restart. A colleague says a file was changed afterward. Before you decide whether the two events are related, you need to know where the records came from, what they measure and how to reproduce your analysis.
This module starts with an empty prompt. You will navigate a directory, inspect a log, build a pipeline, and explain why two accurate timestamps can tell apparently different stories. The practice data is fictional. No previous experience with Linux is required.
## From keyboard to operating system
Linux is the kernel at the center of the operating system. It manages memory, processes, devices and access to files. Ubuntu packages the kernel together with utilities, libraries and an environment for running programs. Bash is one of the shells you can use to interact with those programs.
A terminal displays text and accepts input. The shell reads the line you submit, interprets syntax such as quotes and pipes, and decides what to run. Some commands are built into the shell. Others are separate executable files. When a program wants to read a file, it asks the kernel, which checks access and returns bytes or an error.
::Map
Keyboard → terminal → Bash
                       ↓
                 head -n 2 events.csv
                       ↓
                kernel opens file
                       ↓
                 two lines of text
::
Why does this distinction matter? Closing one terminal usually ends its shell session. It does not erase the file you were reading. Opening another session gives you a different working directory and shell variables, even when both windows belong to the same user.
## Choose your lab
For a first pass, open the terminal in Study. The simulated terminal has a small sample filesystem and a fixed set of commands. It works without installing software. You can experiment with the incident without touching a real computer.
For the full exercises use Ubuntu with a regular user account. On the prepared Windows computer, finish the WSL setup first and open 05 - Ubuntu Lab. On another computer, extract the practice ZIP into your Linux home directory and open a terminal in the folder containing events.csv. PowerShell and Bash use different syntax. Run blocks labeled Bash in the Ubuntu terminal.
::Bash
whoami
pwd
type cd
type head
::
A typical Ubuntu session reports a username, a directory beginning with /home/, then identifies cd as a shell builtin and head as an external program. The exact paths vary. A shell must change its own working directory for the change to persist. Running a separate program that changes only its own directory would leave the parent shell where it was.
## Read a command before running it
::Map
head    -n    2    events.csv
  |      |    |        |
program  |  count   input file
       option
::
The first word chooses the command. Here -n takes a value, 2, and events.csv names the input. Spaces separate arguments unless they are quoted. If the file were named March events.csv, the expression head -n 2 "March events.csv" would pass one filename. Without the quotes, head would try two different names.
A line copied from documentation might begin with a dollar sign to represent a prompt. Leave that symbol out when typing the example. If the shell displays a continuation prompt after you press Enter, look for an unclosed quote. In a real terminal, Ctrl+C cancels unfinished input so you can begin again.
## Find your place in the filesystem
Linux presents a single directory tree beginning at /. A typical Ubuntu installation stores user homes under /home, system configuration under /etc, and many changing logs under /var/log. These are landmarks, not folders you need to modify. Stay inside the extracted practice folder for this lesson.
::Map
/
  home/
    learner/
      research-lab/
        phase-01/
          events.csv
          demo.log
          work/
::
The path /home/learner/research-lab/phase-01/events.csv is absolute. It names the same location regardless of where you start. A relative path depends on the current directory. The shell expands the tilde in ~/research-lab to your home directory followed by research-lab. A home directory is different from the root of the filesystem.
## Walk down and back up
Run this from the extracted folder. The simulator already provides work, so mkdir -p simply confirms that it exists.
::Bash
mkdir -p work
cd work
pwd
head -n 1 ../events.csv
cd ..
pwd
::
mkdir creates a directory. With -p, an existing directory is acceptable. cd work descends one level. The two dots in ../events.csv direct the lookup to the parent while you remain inside work. The separate cd .. changes your position. Compare the two printed paths before moving on.
If cd fails, the shell normally remains where it started. That matters when the following command writes a file. Check pwd after any unexpected navigation error. A safe habit is to confirm both the folder name and one expected input file before creating output.
## Inspect before interpreting
::Bash
ls -la
wc -l events.csv
head -n 2 events.csv
::
A long listing includes permissions, ownership, size and a modification time. That modification time belongs to the local file. It may reflect when the archive was extracted. It is not necessarily the time of any event inside the log.
wc -l counts newline characters. Our supplied file contains a header and nine records terminated by newlines, so the count is ten. A missing final newline can reduce the count by one. A quoted CSV field could also contain an embedded newline. Count logical records with a CSV reader when the format is more complex.
Read the header from left to right. The first two fields describe clocks. Host tells you which machine produced the record. Source tells you which component reported it. Event is a compact category. Detail is the human-readable description. Before sorting anything, write down which column would answer each of these questions: Which machine? What happened? When did the collector learn about it?
## Follow data through a pipeline
Programs commonly read from standard input and write normal results to standard output. Diagnostic messages normally go to standard error. A pipe connects the normal output of one command to the input of another. It does not automatically pass both streams along.
::Map
events.csv        10 lines including the header
    ↓ grep         8 matching records
    ↓ cut          8 event labels
    ↓ sort         identical labels together
    ↓ uniq -c      one count per distinct label
::
::Bash
grep ',LAB01,' events.csv | cut -d, -f5 | sort | uniq -c
::
::Output
1 Error
2 HTTP200
1 HTTP503
1 Modified
2 Restart
1 Rollback
::
Read one stage at a time. grep retains lines with the exact field pattern used in this simple file. cut -d, chooses comma as the delimiter and -f5 selects field five. sort puts identical event names next to one another. uniq -c combines only neighboring duplicates and prints their counts. Your terminal may use different spacing or ordering.
The numbers add to eight. This gives a useful cross-check against the host filter. Two successful probes and one failed probe do not imply that users had service two thirds of the time. The checks are a small sample, and the intervals between them differ.
## Keep results separate from inputs
Try the next block in Ubuntu or in the simulated terminal. It creates a new temporary directory for the report. Leave the original CSV untouched. Inspect the printed location and keep using the same shell for this example.
::Bash
report=$(mktemp -d)
echo "$report"
grep ',LAB01,' events.csv > "$report/lab01.csv"
wc -l "$report/lab01.csv"
::
The shell evaluates mktemp -d and stores its result in a variable named report. The output operator > creates the destination or replaces its existing contents. The destination is opened before the program reads the input. Using the source file as the destination can therefore destroy the source. Always use distinct paths. The >> operator appends instead. Running an append command twice can duplicate records.
The filtered file has eight rows and no header because the column names did not match the host filter. When handing a result to another person, include the column names or explicitly document the order. The following example writes a header first and appends the selected records once.
::Bash
head -n 1 events.csv > "$report/with-header.csv"
grep ',LAB01,' events.csv >> "$report/with-header.csv"
wc -l "$report/with-header.csv"
::
Expect nine lines. Compare this with the ten lines in the complete file. The difference is one record belonging to another host. This reconciliation can reveal an accidental omission before it affects the investigation.
## Interpret silence and errors
::Bash
grep ',LAB03,' events.csv
echo $?
::
In Bash, $? expands to the status of the last command. With this file, grep finds no matching line and returns 1. A match normally returns 0. An input problem such as an unreadable file generally returns 2 with GNU grep. Check the status immediately. Running another command first changes it.
An empty display does not automatically mean the system was quiet. Maybe the wrong host was selected, the source file was missing, or your time window excluded the event. Confirm a known positive example. In the next investigation LAB01 provides that control. If even that returns nothing, recheck your path, spelling and header.
`
const linuxOutro=String.raw`## Submit a reproducible investigation
Write a short report in Notes with four parts. Identify the source, state exactly how you selected the records, cite the timestamps that support your finding and name one limitation. Include the command another learner should run to reproduce the result. You can do this with the simulated data or your Ubuntu copy.
A strong report makes the difference between observation and explanation explicit. For instance, the change record was received after the error record. That is a direct observation. A collector buffered a message is one possible explanation. Testing it would require additional evidence about the collection system.
## Transfer the method
Suppose the first row in a second log is 23:59:58 and the next is 00:00:03. Sorting only the displayed time places the second row first. If the date advanced at midnight, the true interval was five seconds. A good analysis includes full dates, a common time zone and the original source for each value.
Now imagine two systems disagree by 40 seconds. An apparent 25-second gap is smaller than the possible clock difference. You may still know when a single collector received the messages, but you cannot safely infer which producer acted first without more information. Record the uncertainty instead of forcing an ordering.
## Completion criteria
You can navigate into and out of a directory, explain the difference between a filename and a path, reconcile a line count with a record count, construct a filter and explain each stage, and distinguish occurrence from arrival. Repeat the practical tasks without hints. Then answer the assessment questions and compare your written conclusion with the worked example.`

// The simulator only interprets these operations over in-memory fixtures.
const linuxCSV=`EventUTC,ReceivedUTC,Host,Source,Event,Detail
09:04:15,09:04:16,LAB01,App,Error,Config parse failed at line 12
09:03:00,09:03:01,LAB02,Backup,Success,Daily snapshot completed
09:03:50,09:05:10,LAB01,FileMonitor,Modified,app.json changed by deploy-service
09:04:10,09:04:11,LAB01,Service,Restart,App restarted
09:04:18,09:04:20,LAB01,Monitor,HTTP503,Health check failed
09:06:00,09:06:03,LAB01,ChangeLog,Rollback,Restored previous app.json
09:06:15,09:06:16,LAB01,Service,Restart,App restarted
09:06:20,09:06:21,LAB01,Monitor,HTTP200,Health check passed
09:02:00,09:02:02,LAB01,Monitor,HTTP200,Health check passed`
const linuxPath='/home/learner/research-lab/phase-01'
const linuxTasks=[
 ['Locate the evidence folder','Print your working directory.','pwd','The path tells you where relative filenames begin.'],
 ['Read the header','Show the header and first row of events.csv.','head -n 2 events.csv','The two clocks occupy fields 1 and 2.'],
 ['Isolate LAB01','Count only rows containing the LAB01 field.',"grep -c ',LAB01,' events.csv",'Eight of nine events belong to LAB01.'],
 ['Build the timeline','Keep LAB01, order by occurrence and display columns 1, 2 and 5.',"grep ',LAB01,' events.csv | sort -t, -k1,1 | cut -d, -f1,2,5",'The change comes before the error.'],
 ['Challenge the sequence','Repeat the pipeline using column 2 as the sorting key.',"grep ',LAB01,' events.csv | sort -t, -k2,2 | cut -d, -f1,2,5",'The change now appears after the failed check. Explain why in Notes.'],
 ['Reconcile the counts','Count how often each event label occurs on LAB01.',"grep ',LAB01,' events.csv | cut -d, -f5 | sort | uniq -c",'The six counts total eight. You have accounted for every LAB01 record.']
]
function linuxRun(line,state){
 const error=message=>{throw new Error(message)}
 if(!line.trim()||line.length>320)error('Enter a command of up to 320 characters.')
 const previous=state.status??0
 state.status=0
 if(line==='echo $?')return String(previous)
 if(line==='type cd')return 'cd is a shell builtin'
 if(line==='type head')return 'head is /usr/bin/head'
 if(line==='mkdir -p work'&&!state.work)return ''
 if(line==='file events.csv'&&!state.work)return 'events.csv: CSV text'
 if(line==='report=$(mktemp -d)'){state.report=new Map();return ''}
 if(line==='echo "$report"')return state.report?'/tmp/lab-report':''
 const redirect=line.match(/^([^>]+) (>>?) "\$report\/([\w-]+\.csv)"$/)
 if(redirect){
  if(!state.report)error('Create the temporary directory first with report=$(mktemp -d).')
  const [,command,operator,name]=redirect
  const output=linuxRun(command,state)
  const rows=operator==='>>'?state.report.get(name)||[]:[]
  const next=rows.concat(output?output.split('\n'):[])
  if(next.length>500||state.report.size>=20&&!state.report.has(name))error('Simulation limit reached. Reset the lab to clear temporary files.')
  state.report.set(name,next)
  return ''
 }
 const stages=line.split('|')
 if(stages.length>8)error('Use up to eight stages.')
 let rows=null
 for(const part of stages){
  const [cmd,...args]=part.trim().split(/\s+/)
  const arg=args.join(' ')
  if(!cmd)error('A pipe needs a command on both sides.')
  if(['pwd','cd','ls','whoami','help'].includes(cmd)){
   if(stages.length!==1)error('Run this command on its own in the simulator.')
   if(cmd==='help')return 'pwd · whoami · ls · cd work · cd .. · cat · head · tail · wc -l · grep · cut · sort · uniq -c\nFiles: events.csv and demo.log. Use | to connect filters.'
   if(cmd==='cd'){
    if(arg==='work'&&!state.work)state.work=true
    else if(arg==='..'&&state.work||arg===linuxPath)state.work=false
    else if(arg!=='.')error('Stay inside the lab. Use cd work or cd .. from work.')
    return ''
   }
   if(cmd==='ls'&&['','-la','-l'].includes(arg)){
    const files=state.work?[]:['demo.log','events.csv','work']
    if(arg==='-la')files.unshift('.','..')
    return files.map(f=>arg?(f.endsWith('.csv')||f.endsWith('.log')?'-rw-r--r--':'drwxr-xr-x')+' learner learner '+f:f).join('\n')
   }
   if(arg)error('Check the arguments. Use help to see the available commands.')
   return cmd==='pwd'?linuxPath+(state.work?'/work':''):'learner'
  }
  if(!['cat','head','tail','grep','wc','cut','sort','uniq'].includes(cmd))error('This practice shell supports a limited set of commands. Type help for the list.')
  if(rows===null){
   const file=args.pop()?.replace(/^\.\//,'')||''
   const prefix=state.work?'../':''
   const reportFile=file.match(/^"\$report\/([\w-]+\.csv)"$/)
   if(reportFile&&state.report?.has(reportFile[1]))rows=[...state.report.get(reportFile[1])]
   else if(file===prefix+'events.csv')rows=linuxCSV.split('\n')
   else if(file===prefix+'demo.log')rows=['LAB01 health=503','LAB02 health=200']
   else error('Cannot find that file here. Try ls or '+prefix+'events.csv. Names are case-sensitive.')
  }
  const opts=args.join(' ')
  if(cmd==='cat'&&!opts)continue
  if(cmd==='wc'&&opts==='-l'){rows=[String(rows.length)];continue}
  if(['head','tail'].includes(cmd)&&(!opts||/^-n [1-9]\d?$/.test(opts))){
   const n=Number(args[1]||10)
   rows=cmd==='head'?rows.slice(0,n):rows.slice(-n);continue
  }
  if(cmd==='grep'){
   const count=args[0]==='-c'
   if(count)args.shift()
   if(args.length!==1||args[0].startsWith('-'))error('Use grep with a single literal word or field. Add -c to count.')
   const term=args[0].replace(/^(['"])(.*)\1$/,'$2')
   rows=rows.filter(s=>s.includes(term))
   if(stages.at(-1)===part)state.status=rows.length?0:1
   if(count)rows=[String(rows.length)]
   continue
  }
  if(cmd==='sort'&&!opts){rows.sort();continue}
  if(cmd==='sort'&&/^-t, -k([12]),\1$/.test(opts)){
   const index=Number(args[1][2])-1
   rows.sort((a,b)=>a.split(',')[index].localeCompare(b.split(',')[index]));continue
  }
  if(cmd==='cut'&&/^-d, -f[1-6](,[1-6])*$/.test(opts)){
   const fields=args[1].slice(2).split(',').map(Number)
   rows=rows.map(s=>s.split(',').filter((_,n)=>fields.includes(n+1)).join(','));continue
  }
  if(cmd==='uniq'&&opts==='-c'){
   const groups=[]
   for(const r of rows){if(groups.at(-1)?.[1]===r)groups.at(-1)[0]++;else groups.push([1,r])}
   rows=groups.map(pair=>pair.join(' '));continue
  }
  error('Unsupported options for '+cmd+'. See the command reference or open a hint.')
 }
 return rows.join('\n')
}
const firstExam=[
 ['You are in work. Which path reaches the log in its parent?', ['work/events.csv','../events.csv','/events.csv'],1,'Two dots move up one level. A leading slash starts at the filesystem root.'],
 ['The file has ten newline-terminated lines and one header. How many records are in this sample?',['9','10','8'],0,'One header and nine records give ten lines. Eight records are for LAB01.'],
 ['Why put sort before uniq -c?',['To remove the header','To select column five','To group equal labels together'],2,'uniq combines adjacent equal lines. Sorting brings separated duplicates together.'],
 ['A change occurred at 09:03:50 and arrived at 09:05:10. What is the delay?',['20 seconds','80 seconds','54 seconds'],1,'Ten seconds to 09:04:00 plus seventy more equals eighty seconds.'],
 ['What can you conclude from the comparison?',['The change preceded the error on the recorded event clock','The change definitely caused the error','The collector clock is certainly wrong'],0,'Timing supports a hypothesis. Confirm cause using the actual configuration and additional evidence.']
]
const firstCommands=[
 ['pwd','Print the current directory'],['ls -la','Include hidden entries and modes'],['cd work','Enter the practice subfolder'],['cd ..','Return from work'],['cat demo.log','Display both health records'],['head -n 2 events.csv','Inspect the first two lines'],['tail -n 1 events.csv','Inspect the last record'],['wc -l events.csv','Count newline characters'],["grep ',LAB01,' events.csv",'Keep matching rows'],['cut -d, -f5 events.csv','Select the fifth field'],['sort events.csv','Sort lines as text'],['sort demo.log | uniq -c','Count adjacent duplicates']
]

function linuxWorkbook(c){
 const i=systemIndex(c),m=systemModules[i],linuxExam=m?.exam||firstExam,linuxReference=m?m.tasks.map(t=>[t[2],t[0]]):firstCommands
 const shell=m?.shell||(i>=4?'PowerShell':'Bash')
 const step=investigation[i]
 const tabs=[[0,'Overview'],[1,'Study'],[5,'Assessment']]
 return `<div class="linuxLab">
 <nav class="labTabs" aria-label="Module sections">${tabs.map(([i,t])=>'<button data-section-tab="'+i+'" aria-pressed="'+(i===0)+'">'+t+'</button>').join('')}<button class="railToggle" aria-controls="linuxTerminal" aria-expanded="false">Terminal</button></nav><div class="notesSlot"></div>
 <div class="labGrid"><div class="labPages">
 <section data-pane="0">
 ${m?`<div class="linuxCover"><small>${i>=20?esc(cyberUnits[m.phase-1].name.toUpperCase()):i<6?'OPERATING SYSTEMS':i<14?'NETWORKING':'PROGRAMMING & AUTOMATION'} · ${c.id.slice(-2)}</small><h2>${esc(m.title)}</h2><p>${esc(m.goal)}</p><div class="labFlow">${m.flow.map(v=>'<span>'+esc(v)+'</span>').join('→')}</div><button data-start="1">Start reading →</button><button data-start="3">Open simulator</button></div><h3>Learning path</h3><div class="labSteps">${m.tasks.map(([title,desc],n)=>'<button data-start="3" data-exercise="'+n+'"><b>'+padded(n+1)+'</b><span><strong>'+esc(title)+'</strong>'+esc(desc)+'</span>→</button>').join('')}</div>`:`
 <div class="linuxCover"><small>01 / OPERATING SYSTEMS</small><h2>Which event happened first?</h2><p>A file changed. An application failed. The alert arrived late. Use Linux to reconstruct the sequence from nine records.</p>
 <div class="labFlow"><span>events.csv</span>→<span>grep</span>→<span>sort</span>→<span>cut</span></div>
 <button data-start="1">Start reading →</button><button data-start="3">Try the terminal</button></div>
 <h3>Choose your starting point</h3>
 <div class="labSteps">${[['01','Understand the shell','Learn paths, files, pipes and output redirection.',1],['02','Compare two clocks','Reorder a timeline and inspect the conflicting evidence.',2],['03','Build your own pipeline','Solve six terminal exercises with immediate feedback.',3],['04','Defend your finding','Check your understanding and write a short report.',5]].map(([n,title,desc,t])=>'<button data-start="'+t+'"><b>'+n+'</b><span><strong>'+title+'</strong>'+desc+'</span>→</button>').join('')}</div>
 <p>No previous Linux experience required. Browser practice works without installation. For real commands, follow the Ubuntu setup in Study.</p>`}</section>
 <section data-pane="1" hidden>
 ${step?'<div class="caseBridge"><small>'+esc(step.topic)+'</small><p>'+esc(step.lead)+'</p></div>':''}
 <details class="studyIndex"><summary>${step?'In this investigation':'In this lesson'}</summary><div></div></details>
 <div class="studySlot"></div>${caseBridge(i)}
 ${m?systemMaterials(c,i,m):`<section class="liveTimeline"><small>WORKED EXAMPLE</small><h3>One log, two timelines</h3><p>Start in file order. Locate Modified and Error. Choose Event time, then Arrival time. Watch how their relative positions change. LAB02 is excluded here.</p>
 <div data-widget="0">${fieldWidget(0)}</div>
 <div class="fieldCode"><div>Bash<button data-try>Run in terminal</button><button data-copy>Copy</button></div><pre>${esc(linuxTasks[3][2])}</pre></div>
 <p>Read the pipeline from left to right. The first stage keeps eight LAB01 rows. The second orders them using field one. The final stage displays both clocks alongside each label.</p>
 <details><summary>Why does the order reverse?</summary><p>The modification occurred at 09:03:50, before the 09:04:15 error. Its record arrived at 09:05:10, after the 09:04:16 error record. Arrival order answers a different question. A delay alone does not establish a cause.</p></details>
<button data-start="3">Try it in the terminal →</button></section>
 <section class="materials"><small>FIELD KIT</small><h3>Study materials</h3><p>Use the Study PDF under More for the complete guide. Download the kit to repeat the investigation on your own machine.</p>
 <div class="resourceList"><a href="labs/practice.zip" download>Practice kit · ZIP ↓</a><a href="labs/events.csv" download>Original incident records · CSV ↓</a>${external('labs/case.html','Interactive incident report')}${external('https://ubuntu.com/tutorials/command-line-for-beginners','Ubuntu · beginner tutorial')}${external('https://www.gnu.org/software/bash/manual/html_node/Pipelines.html','Bash · pipelines')}${external('https://www.gnu.org/software/bash/manual/html_node/Redirections.html','Bash · redirection')}${external(fieldRefs[0],'GNU · sorting records')}</div>
 <h3>Command reference</h3>${fieldTable(['Bash','Purpose'],linuxReference)}
 <h3>From simulation to Ubuntu</h3><p>${esc(cyberTools.linux[2])}</p>${external(cyberTools.linux[1],'Microsoft WSL guide')}<p>Extract the kit into your Linux home directory. Open a terminal there. Confirm that pwd points to that folder and ls shows events.csv. On the prepared Windows PC, use 05 - Ubuntu Lab after finishing Ubuntu setup. Do not paste Bash commands at a PowerShell prompt.</p>
 <details><summary>Show the original nine records</summary><pre>${esc(linuxCSV)}</pre></details></section>`}

 ${step?'':'<button data-start="5">Continue to assessment →</button>'}</section>
 <section data-pane="5" hidden><small>KNOWLEDGE CHECK</small><h3>Can you explain your result?</h3>
 <form class="linuxExam">${linuxExam.map(([q,options],i)=>'<fieldset><legend>'+esc(q)+'</legend>'+options.map((a,j)=>'<label><input type="radio" required name="item'+i+'" value="'+j+'"> '+esc(a)+'</label>').join('')+'<output></output></fieldset>').join('')}<button>Check answers</button><output aria-live="polite"></output></form>
 <h3>Practical assessment</h3><p>${m?esc(m.project):'Repeat the investigation in Study without hints. In Notes, write your command, the two timestamps you compared, your finding and one limitation. Give yourself one point for each item a second learner could verify.'}</p>
 <details><summary>Example report</summary><p>${m?esc(m.report):'I used grep to select LAB01 in events.csv, then sorted by EventUTC. Modified occurred at 09:03:50 and Error at 09:04:15. The change came 25 seconds earlier. The log does not identify which configuration value was incorrect.'}</p></details>
 <p>This practice check is separate from the phase score. Use More → Mark as studied when you are ready.</p></section>
 </div>
 <div class="terminalDock" id="linuxTerminal" hidden>

 <div class="shellBox"><div><strong>${shell} · simulation</strong><button data-clear>Clear</button><button data-reset>Reset lab</button></div>
 <pre class="shellOutput" aria-live="polite">Type help or run the first command. No access to your device.</pre>
 <form class="shellLine"><label for="shellInput">${labPrompt(i)}</label><input id="shellInput" maxlength="320" aria-label="Practice command" autocomplete="off" autocapitalize="off" spellcheck="false"><button>Run ↵</button></form></div>
 <div class="dockExtras"><p class="shellFeedback" role="status"></p><div class="taskPrompt" aria-live="polite"></div><details><summary>Command reference · insert an example</summary>
 ${linuxReference.map(([cmd,why],n)=>'<button data-insert="'+n+'"><code>'+esc(cmd)+'</code> '+why+'</button>').join('')}</details>
 <p>Only the listed commands and guided pipelines are simulated. No programs run on your device. Progress in this terminal lasts until you close the lesson.</p></div>

 </div></div></div>`
}
function mountLinux(c){
 const i=systemIndex(c),m=systemModules[i]
 const tasks=m?.tasks||linuxTasks,exam=m?.exam||firstExam,commands=m?tasks.map(t=>[t[2],t[0]]):firstCommands
 const root=$('.focus'),body=$('.lessonBody'),notes=$('.annotations')
 root.classList.add('linuxFocus')
 root.querySelectorAll(':scope > .fieldPanel,:scope > .cyberGuide').forEach(el=>el.remove())
 root.insertAdjacentHTML('afterbegin',linuxWorkbook(c))
 const lab=root.querySelector('.linuxLab'),one=s=>lab.querySelector(s)
 one('.studySlot').append(body)
 one('.notesSlot').append(notes)
 for(const child of [...root.children]){
  if(child!==lab&&child.id!=='clipHint')one('.materials').append(child)
 }
 const toggle=one('.railToggle'),dock=one('.terminalDock'),pages=one('.labPages')
 const input=one('#shellInput'),history=one('.shellOutput'),feedback=one('.shellFeedback')
 let state={work:false}
 let task=0,active=0,readingOffset=0
 let visible=localStorage.getItem('linuxTerminal')!=='hidden'
 function terminal(open,remember=false){
  if(remember){
   visible=open
   localStorage.setItem('linuxTerminal',open?'shown':'hidden')
  }
  const anchor=[...body.querySelectorAll('h3,p,pre')].find(el=>el.getBoundingClientRect().bottom>pages.getBoundingClientRect().top)
  const before=anchor?.getBoundingClientRect().top
  dock.hidden=!open
  lab.classList.toggle('hasTerminal',open)
  toggle.setAttribute('aria-expanded',String(open))
  toggle.textContent=i>=6?(open?'Hide lab':'Show lab'):(open?'Hide terminal':'Terminal')
  if(anchor)pages.scrollTop+=anchor.getBoundingClientRect().top-before
 }
 function pane(n){
  if(active===1)readingOffset=pages.scrollTop
  active=n===0||n===5?n:1
  lab.querySelectorAll('[data-pane]').forEach(p=>p.hidden=+p.dataset.pane!==active)
  lab.querySelectorAll('[data-section-tab]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.sectionTab===active)))
  terminal(active===1&&(n===3||visible),n===3)
  pages.scrollTop=active===1?readingOffset:0
  if(n===2)one('.liveTimeline').scrollIntoView({block:'start'})
  if(n===3)input.focus({preventScroll:true})
 }
 function jump(index){
  const target=body.querySelectorAll('h3')[index]
  one('.studyIndex').open=false
  if(target)pages.scrollTop+=target.getBoundingClientRect().top-pages.getBoundingClientRect().top-10
 }
 one('.studyIndex div').innerHTML=[...body.querySelectorAll('h3')].map((h,i)=>'<button data-jump="'+i+'">'+esc(h.textContent)+'</button>').join('')+'<button data-start="2">Interactive example and resources</button>'
 pane(1)
 function promptTask(){
  const item=tasks[task]
  one('.taskPrompt').innerHTML=item?'<small>EXERCISE '+(task+1)+' / 6</small><h3>'+esc(item[0])+'</h3><p>'+esc(item[1])+'</p><details><summary>Show hint</summary><code>'+esc(item[2])+'</code><button data-hint>Insert command</button></details>':'<h3>All six exercises complete</h3><button data-start="5">Take assessment →</button>'
 }
 promptTask()
 lab.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(b===toggle){if(active!==1)pane(3);else terminal(dock.hidden,true)}
  if(d.jump!==undefined)jump(+d.jump)
  if(d.try!==undefined){
   terminal(true,true)
   for(const cmd of systemLines(b.closest('.fieldCode').querySelector('pre').textContent,i).filter(Boolean))if(!run(cmd))break
  }
  if(d.start!==undefined||d.sectionTab!==undefined)pane(Number(d.start??d.sectionTab))
  if(d.exercise!==undefined){
   input.value=tasks[Number(d.exercise)][2]
   feedback.textContent='Example loaded. Run earlier setup steps first if needed.'
  }
  if(d.insert!==undefined||d.hint!==undefined){
   input.value=d.hint!==undefined?tasks[task][2]:commands[d.insert][0]
   input.focus()
  }
  if(d.clear!==undefined)history.textContent=''
  if(d.reset!==undefined){
   state={work:false};task=0;input.value='';history.textContent='Lab reset.';feedback.textContent='';promptTask()
  }
 }
 function run(cmd){
  if(!cmd)return
  history.textContent+='\n'+labPrompt(i)+' '+cmd+'\n'
  try{
   const output=systemRun(i,cmd,state)
   history.textContent+=output
   if(task<tasks.length&&(m?cmd===tasks[task][2]:output===linuxRun(tasks[task][2],{work:false}))){
    feedback.textContent='Correct. '+tasks[task][3];task++;promptTask()
   }else feedback.textContent=cmd.startsWith('cd ')?'Now in '+linuxRun('pwd',state):task===tasks.length?'All tasks solved.':'Compare your output with the exercise above.'
   input.value=''
  }catch(err){state.status=2;feedback.textContent=err.message;history.textContent+=err.message;history.scrollTop=history.scrollHeight;return false}
  history.textContent=history.textContent.slice(-12000)
  history.scrollTop=history.scrollHeight;return true
 }
 one('.shellLine').onsubmit=e=>{
  e.preventDefault()
  run(input.value.trim())
  input.focus({preventScroll:true})
 }
 one('.linuxExam').onsubmit=e=>{
  e.preventDefault()
  const form=e.target,answers=new FormData(form)
  let score=0
  form.querySelectorAll('fieldset').forEach((el,i)=>{
   const right=Number(answers.get('item'+i))===exam[i][2]
   if(right)score++
   el.querySelector('output').textContent=(right?'Correct. ':'Review. ')+exam[i][3]
  })
  form.querySelector(':scope > output').textContent=score+' / '+exam.length+' correct'
 }
}
