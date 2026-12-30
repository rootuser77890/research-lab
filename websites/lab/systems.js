// Phase 01 practice uses only synthetic records and an in-memory model.
const systemModules=[null,
{
 title:'Who can read your working copy?',
 goal:'Protect a disposable report, model a reviewer and verify the resulting access bits.',
 flow:['Identity','Directory','File','Access'],
 demo:'Permission calculator',prompt:'Start at 600. Toggle Group Read and compare the result with your terminal. Then explore 604 and 660.',
 reason:'640 gives group members read access to the file under basic mode rules. They still need traversal permission on every directory in the path.',
 tasks:[
 ['Check the owner','Print the simulated account and group memberships.','id','The working identity is learner.'],
 ['Create a private folder','Store a temporary directory path in work.','work=$(mktemp -d)','The directory is private to the simulated user.'],
 ['Copy the evidence','Copy events.csv to private.csv in that directory.','cp events.csv "$work/private.csv"','The original is unchanged.'],
 ['Limit access','Give only the owner read and write.','chmod 600 "$work/private.csv"','The group and other classes are now empty.'],
 ['Model a reviewer','Add group read permission without changing the owner.','chmod g+r "$work/private.csv"','The new mode is 640.'],
 ['Verify the result','Display the symbolic and numeric modes.',"stat -c '%A %a' \"$work/private.csv\"",'Compare the output with the calculator. Restore mode 600 after recording the result.']
 ],
 exam:[
 ['Which mode gives only owner read and write?',['640','600','604'],1,'4 + 2 = 6 for the owner. Both other classes have zero.'],
 ['What changes when you add g+r to 600?',['Owner loses write','Others gain read','Group gains read'],2,'Only the middle digit changes.'],
 ['What does execute mean on a directory?',['Traverse it','Run every file','List every name'],0,'Traversal allows looking up a known name when the path permits it.'],
 ['A file has mode 640 inside a private 700 directory. Can an ordinary teammate reach it through that path?',['Yes, by group read','No, the directory blocks traversal','Always, if they know the filename'],1,'Directory checks occur before the file check.'],
 ['What does reading your own copy establish?',['Everyone can read it','The file is encrypted','Your current identity could read it'],2,'An owner test cannot establish another account’s effective access.']
 ],
 project:'Record the owner, the original and revised modes, and the role of the parent directory. Restore the private mode and verify the final result.',
 report:'The copy belonged to learner. I changed 600 to 640 by granting group read. The parent remained 700, so the file was still unreachable through that path by other ordinary users. I restored 600 and verified it with stat.'
},
{
 title:'Which process started the job?',
 goal:'Observe a short-lived child process and explain what remains after it exits.',
 flow:['Bash','Child','Snapshot','Exit'],
 demo:'Process lifetime',prompt:'Switch from Before launch to While running and After exit. Match each child PPID to its parent PID.',
 reason:'The parent continues after its child exits. A single later snapshot cannot prove whether the earlier process ran.',
 tasks:[
 ['Find the shell','Print the PID of your current shell.','echo $$','420 identifies this simulated shell.'],
 ['Read its parent','Display the shell with PID, PPID, user and command.','ps -p $$ -o pid,ppid,user,comm','The parent of 420 is 400.'],
 ['Start a child','Start a quiet sleep in the background.','sleep 30 &','The simulator advances to completion when you use wait.'],
 ['Keep its ID','Store the most recent background PID in child.','child=$!','The variable now points to that instance.'],
 ['Compare both rows','Request state and elapsed time for parent and child.','ps -p "$$,$child" -o pid,ppid,stat,etime,comm','The child PPID matches the shell PID.'],
 ['Collect the exit','Wait for the recorded child.','wait "$child"','Run echo $? to check success and inspect the PID again.']
 ],
 exam:[
 ['What does $$ expand to in the example?',['Last child PID','Shell PID','User ID'],1,'Bash substitutes the shell process ID.'],
 ['Which field joins a child to its current parent?',['PPID','ETIME','STAT'],0,'Match PPID on the child to PID on the parent.'],
 ['What does S in this example mean?',['Stopped permanently','System account','Interruptible sleep'],2,'A waiting process can be healthy.'],
 ['Which value is elapsed lifetime?',['PPID','ETIME','USER'],1,'Elapsed time includes periods of waiting.'],
 ['How should two rows with the same PID and different start times be handled?',['Check for separate instances','Always merge them','Assume simultaneous execution'],0,'The operating system can reuse an ID after exit.']
 ],
 project:'Draw the two-generation tree. Save one observation while the child runs and another after wait. Describe what you could infer if you had only the second snapshot.',
 report:'Bash 420 was the parent of sleep 517. After wait the child row disappeared while Bash remained. The final snapshot alone cannot establish when that child started.'
},
{
 title:'Did the restart restore service?',
 goal:'Compare the service manager, the journal and application checks before reporting recovery.',
 flow:['Restart','Log','Probe','Decision'],
 demo:'Service health timeline',prompt:'Compare the two restarts with the first probe that follows each. Filter to health checks to see how widely the samples are spaced.',
 reason:'Restart is an action. HTTP200 is evidence about one request. The 122-second gap between sampled outcomes is not a precise outage duration.',
 tasks:[
 ['Identify PID 1','Show the initial command name.','ps -p 1 -o comm=','This simulated host uses systemd.'],
 ['Read overall state','Request the system manager summary.','systemctl is-system-running','The system summary does not test the training app.'],
 ['Inspect logging','Ask whether journald is active.','systemctl is-active systemd-journald.service','An active logger may have limited retained history.'],
 ['Read recent entries','Limit the current boot to the last five entries for the journal service.','journalctl -b -u systemd-journald.service -n 5 --no-pager','This sample has fewer than five entries.'],
 ['Order the incident','Filter LAB01, sort and show time, source and event.',"grep ',LAB01,' events.csv | sort | cut -d, -f1,4,5",'There were two separate restarts.'],
 ['Check recovery','Show only Monitor rows, sorted by time, with fields 1 and 5.',"grep ',Monitor,' events.csv | sort | cut -d, -f1,5",'The first healthy check after failure occurred at 09:06:20.']
 ],
 exam:[
 ['What does journalctl -b select here?',['All archived logs','Current boot','Failed units only'],1,'Boot selection limits the time scope.'],
 ['Which event followed the first restart by five seconds?',['Parse error','Rollback','Healthy probe'],0,'09:04:10 to 09:04:15 is five seconds.'],
 ['What does an active logging unit prove?',['All users can connect','Every record was retained','The manager reports the logger active'],2,'Application health needs separate evidence.'],
 ['What interval separates the failed and next successful checks?',['80 seconds','122 seconds','15 seconds'],1,'The timestamps are 09:04:18 and 09:06:20.'],
 ['What strengthens a recovery claim?',['Repeat the restart','Count log lines','Verify another representative request'],2,'A second independent check adds coverage.']
 ],
 project:'Write a recovery note with the failure, rollback and healthy timestamps. Give a defensible interval and propose a second service check.',
 report:'A failed probe at 09:04:18 preceded rollback at 09:06:00 and a passing probe at 09:06:20. That is a 122-second observation gap. Verify a known training record before closing the incident.'
},
{
 title:'Which Notepad instance owns the document?',
 goal:'Match a Windows process across two tools using its ID and start time, then test a PID reuse scenario.',
 flow:['Baseline','Open file','Compare','Verify'],
 demo:'Process Explorer comparison',prompt:'Switch between the two snapshots. Look for an unchanged PID with a changed start time. The later snapshot is a separate hypothetical observation.',
 reason:'PID 4820 appears in both snapshots, but the second instance started later. The same number alone cannot link its history.',
 tasks:[
 ['Find the folder','Print your working location.','Get-Location','This is a fictional Windows practice directory.'],
 ['Check the input','Verify that the sample file exists.','Test-Path .\\demo.log','True confirms the path in this model.'],
 ['Take a baseline','List the existing Notepad processes.','Get-Process -Name notepad','One Notes document is already open.'],
 ['Open the sample','Open demo.log in the simulated Notepad.','notepad.exe .\\demo.log','The model adds a separate Notepad instance.'],
 ['Compare start times','Sort Notepad by StartTime and show Id, ProcessName, StartTime and MainWindowTitle.','Get-Process -Name notepad | Sort-Object StartTime | Select-Object Id,ProcessName,StartTime,MainWindowTitle','Match 4820 with the first graphical sample.'],
 ['Inspect one instance','Request the new process by ID.','Get-Process -Id 4820','This snapshot supports an identity match, not a file-read claim.']
 ],
 exam:[
 ['Which property helps distinguish a reused ID?',['StartTime','ProcessName alone','Window color'],0,'Use timestamp and host alongside the identifier.'],
 ['Which command verifies the input path?',['Sort-Object','Test-Path','Get-Date'],1,'Test-Path checks for the named item.'],
 ['What flows through this PowerShell pipeline?',['Only pixels','Only filenames','Process objects'],2,'The next command can inspect named properties.'],
 ['Two tabs share a process. How many processes does this prove?',['One','Two','Three'],0,'The number of tabs is not a process count.'],
 ['What would support a read of demo.log?',['A matching icon','A matching successful ReadFile event','A memory change alone'],1,'An operation linked to a process and path is stronger than a title.']
 ],
 project:'Compare an initial process list with a second sample. Record the PID, start time and document title, and describe one reason a title is insufficient.',
 report:'The sample window matched PID 4820 at 09:07:22. A later instance started at 14:59:03, so I kept the two observations separate. A window title alone cannot prove that data was read.'
},
{
 title:'Which operation actually read the file?',
 goal:'Separate metadata queries, file opens and successful reads in a fictional Process Monitor trace.',
 flow:['Path','PID','Operation','Result'],
 demo:'Process Monitor trace',prompt:'Filter first by PID 3100 and then 4820. Identify the operation that transfers data and compare the length to the sample file.',
 reason:'A metadata lookup and a successful open can occur without a content read. The matching ReadFile row supplies an offset and a nonzero byte count.',
 tasks:[
 ['Check the sample','Display the two lines in demo.log.','Get-Content .\\demo.log','The sample has two text records.'],
 ['Measure bytes','Read the file length.','(Get-Item .\\demo.log).Length','The synthetic file uses LF line endings and occupies 34 bytes.'],
 ['Load the trace','Display the sample CSV as rows.','Import-Csv .\\trace.csv','The same path has two different actors.'],
 ['Filter metadata','Select only PID 3100.','Import-Csv .\\trace.csv | Where-Object PID -eq 3100','Only an attribute query remains.'],
 ['Filter the reader','Select only PID 4820.','Import-Csv .\\trace.csv | Where-Object PID -eq 4820','Three operations form a short sequence.'],
 ['Isolate the read','Filter the Operation field to ReadFile.','Import-Csv .\\trace.csv | Where-Object Operation -eq ReadFile','A successful 34-byte read supports access by that process.']
 ],
 exam:[
 ['What does CreateFile establish by itself?',['The user read the text','An open or creation request','Exactly 34 bytes returned'],1,'Inspect result and detail to learn whether the request succeeded.'],
 ['Which PID queried attributes only?',['3100','4820','420'],0,'The trace has one metadata row for 3100.'],
 ['What does offset zero indicate?',['An empty file','A failed read','The start of the file'],2,'Offset and length describe different things.'],
 ['Why might an equivalent file be 36 bytes?',['An extra process','Two CRLF endings instead of LF','A changed PID'],1,'Each CR adds one byte to the two-line sample.'],
 ['A filtered view has no reads. What should you report?',['No matching read in the observation interval','The file was never read','The process never existed'],0,'Filters and observation windows limit the conclusion.']
 ],
 project:'Produce an evidence statement with the process, file, operation, result, offset and length. State what the trace cannot establish.',
 report:'At 09:07:23.012 in the synthetic trace, PID 4820 successfully read 34 bytes at offset 0 from demo.log. The event cannot establish whether a person viewed or understood the text.'
}]

const traceRows=`Time,PID,Path,Operation,Result,Detail
09:07:23.001,3100,demo.log,QueryBasicInformationFile,SUCCESS,Attributes
09:07:23.008,4820,demo.log,CreateFile,SUCCESS,Read access
09:07:23.012,4820,demo.log,ReadFile,SUCCESS,Offset 0 Length 34
09:07:23.015,4820,demo.log,CloseFile,SUCCESS,Handle released`
function systemIndex(c){return workbookIds.indexOf(c.id)}
function systemLines(text,i){
 if(i<4||i>=6)return text.trim().split('\n')
 return text.trim().replace(/\|\s*\n\s*/g,'| ').replace(/\{\s*\n\s*/g,'{').replace(/\n\s*\}\}/g,'}}').split('\n')
}
function systemRun(i,cmd,s){
 if(systemModules[i]?.foundation!==undefined)return foundationRun(systemModules[i],cmd,s)
 if(i>=6)return practiceRun(i,cmd,s)
 const mod=systemModules[i]
 if(!mod)return linuxRun(cmd,s)
 const fail=msg=>{throw new Error(msg)}
 if(cmd==='help')return mod.tasks.map(t=>t[2]).join('\n')
 if(i===1){
  if(cmd==='id')return 'uid=1000(learner) gid=1000(learner) groups=1000(learner)'
  if(cmd==='work=$(mktemp -d)'){s.dir=true;s.mode='';return ''}
  if(cmd==='echo "$work"')return s.dir?'/tmp/lab-private':''
  if(cmd.includes('$work')&&!s.dir)fail('Start with work=$(mktemp -d) to create the training folder.')
  if(cmd==='ls -ld "$work"')return 'drwx------ learner learner /tmp/lab-private'
  if(cmd==='cp events.csv "$work/private.csv"'){s.mode='644';return ''}
  if(cmd.includes('private.csv')){
   if(!s.mode)fail('Copy events.csv into the training folder first.')
   const change=cmd.match(/^chmod ([0-7]{3}|g[+-]r) "\$work\/private\.csv"$/)
   if(change){
    const mode=change[1]
    s.mode=mode.startsWith('g')?s.mode[0]+(mode==='g+r'?Number(s.mode[1])|4:Number(s.mode[1])&3)+s.mode[2]:mode
    return ''
   }
   const symbolic='-'+[...s.mode].map(v=>[...'rwx'].map((l,k)=>v&(4>>k)?l:'-').join('')).join('')
   if(cmd==='ls -l "$work/private.csv"')return symbolic+' learner learner private.csv'
   if(cmd==="stat -c '%A %a' \"$work/private.csv\"")return symbolic+' '+s.mode
   if(cmd==="stat -c '%A %a %U %G' \"$work/private.csv\"")return symbolic+' '+s.mode+' learner learner'
  }
 }
 if(i===2){
  if(cmd==='echo $$')return '420'
  if(cmd==='ps -p $$ -o pid,ppid,user,comm')return 'PID PPID USER COMMAND\n420 400 learner bash'
  if(cmd==='sleep 30 &'){
   if(s.running)fail('Finish the current job with child=$! and wait "$child" before starting another.')
   s.running=true;s.pid=(s.pid||516)+1;return '[1] '+s.pid
  }
  if(cmd==='child=$!'){if(!s.pid)fail('Start sleep 30 & first.');s.child=s.pid;return ''}
  if(cmd.includes('$child')&&!s.child)fail('Assign child=$! after starting sleep 30 &.')
  if(cmd==='echo "$child"')return String(s.child)
  const alive=s.child===s.pid&&s.running
  if(cmd==='ps -p "$$,$child" -o pid,ppid,stat,etime,comm')return 'PID PPID STAT ELAPSED COMMAND\n420 400 Ss 03:12 bash'+(alive?'\n'+s.child+' 420 S 00:01 sleep':'')
  if(cmd==='wait "$child"'){if(!alive)fail('No current job for that variable.');s.running=false;s.status=0;return ''}
  if(cmd==='ps -p "$child" -o pid,ppid,comm'){s.status=alive?0:1;return 'PID PPID COMMAND'+(alive?'\n'+s.child+' 420 sleep':'')}
  if(cmd==='ps -p $$ -o pid,lstart,etime,comm')return 'PID STARTED ELAPSED COMMAND\n420 Mon Jan 12 09:00:00 2026 03:12 bash'
 }
 if(i===3){
  if(cmd===mod.tasks[0][2])return 'systemd'
  if(cmd===mod.tasks[1][2])return 'running'
  if(cmd===mod.tasks[2][2])return 'active'
  if(cmd===mod.tasks[3][2])return '09:00:00 ubuntu systemd-journald: Journal started\n09:00:01 ubuntu systemd-journald: Runtime journal ready'
 }
 if(i<4)return linuxRun(cmd,s)
 const line=cmd.toLowerCase().replace(/\s+/g,' ')
 if(line==='get-location')return 'C:\\Lab\\Practice'
 if(line==='test-path .\\demo.log')return 'True'
 if(line==='get-content .\\demo.log')return 'LAB01 health=503\nLAB02 health=200'
 if(line==='(get-item .\\demo.log).length')return '34'
 if(i===4){
  if(line==='notepad.exe .\\demo.log'){s.opened=true;return ''}
  if(line==='get-process -id 4820'&&!s.opened)fail('Open the sample with notepad.exe .\\demo.log first.')
  const base='Get-Process -Name notepad -ErrorAction SilentlyContinue | Select-Object Id,ProcessName,StartTime'
  if(line.startsWith('get-process -name notepad | select-object id,starttime,@{name=')&&line.includes('workingset64'))return 'Id StartTime MemoryMiB\n3216 09:01:04 26.4'+(s.opened?'\n4820 09:07:22 31.7':'')
  if(line===base.toLowerCase()||[2,4,5].some(n=>line===mod.tasks[n][2].toLowerCase())){
   const titles=line.includes('mainwindowtitle')
   return 'Id ProcessName StartTime'+(titles?' MainWindowTitle':'')+(line.includes('-id')?'':'\n3216 Notepad 09:01:04'+(titles?' Notes - Notepad':''))+(s.opened?'\n4820 Notepad 09:07:22'+(titles?' demo.log - Notepad':''):'')
  }
 }
 if(i===5){
  const n=mod.tasks.findIndex(t=>t[2].toLowerCase()===line)
  if(n>=2)return traceRows.split('\n').filter((row,j)=>!j||n===2||row.includes(','+['3100','4820','ReadFile'][n-3]+',')).join('\n')
 }
 fail('Use help for the supported sample commands. This is a local simulation.')
}
function systemMaterials(c,i,m){
 const tools=cyberExercises[c.id].tools.map(k=>{
  const [name,url,guide]=cyberTools[k]
  return '<details><summary>'+esc(name)+' setup</summary><p>'+esc(guide)+'</p>'+external(url,'Official documentation')+'</details>'
 }).join('')
 return '<section class="liveTimeline"><small>INTERACTIVE EXAMPLE</small><h3>'+esc(m.demo)+'</h3><p>'+esc(m.prompt)+'</p><div data-widget="'+i+'">'+fieldWidget(i)+'</div><details><summary>Interpret the result</summary><p>'+esc(m.reason)+'</p></details><button data-start="3">Try in terminal →</button></section>'+
 '<section class="materials"><h3>Study materials</h3><p>Open More → Study PDF for the full reading. Use the simulated terminal here or try the documented commands in your own training environment.</p>'+tools+
   '<div class="resourceList"><a href="labs/practice.zip" download>Practice kit ↓</a>'+(i===5?'<a download="trace.csv" href="data:text/csv;charset=utf-8,'+encodeURIComponent(traceRows)+'">Simulated trace.csv ↓</a>':'')+
   (i>=8&&i<=13?'<a href="labs/dns.pcap" download>DNS capture ↓</a>':'')+
   (m.files?m.files.map(f=>'<a href="labs/'+f+'" download>'+esc(f)+' ↓</a>').join(''):i>=13?'<a href="labs/events.csv" download>Events CSV ↓</a>':'')+
   external(fieldRefs[i],'Reference manual')+'</div><h3>Exercise commands</h3>'+fieldTable([m.shell||(i>=4?'PowerShell':'Bash'),'Purpose'],m.tasks.map(t=>[t[2],t[0]]))+'</section>'
}
const systemChapters=[null,
`## How Linux makes an access decision
Think of the path as a sequence of checks. When a program opens a file by name, Linux must locate the directory entries along the path. Only then can it decide whether the program may perform the requested operation on the file. The owner name shown by a listing is a readable label for a numeric identity. Two accounts with similar names on different computers need not have the same numeric identifier.
For this exercise assume an ordinary process, basic Unix permissions and no additional access control list. The system compares the effective user with the file owner. If they match, the owner bits apply. Otherwise it checks the owning group against the process's groups. If there is a match, the group bits apply. Only when neither match does it use the other bits.
::Map
Is the process the file owner?
  yes → apply owner bits
  no  → does an eligible group match?
          yes → apply group bits
          no  → apply other bits
::
An important consequence is that the three sets are not added together. Suppose a file owned by Ari has mode 604 and belongs to the research group. Ari gets read and write. Bo, an ordinary non-owner in research, gets neither. Cy, outside that group, gets read. Many beginners expect Bo to inherit the last digit too. That would give a different result.
## Two ways to express a change
Numeric mode describes the complete basic permission pattern you want. Symbolic mode describes a change relative to what exists. Imagine receiving a file with mode 660. Adding group read does nothing because the group already has that right. Setting 640 removes group write. If a policy requires an exact final mode, always inspect the starting value and verify the resulting mode rather than relying on a successful command.
::Bash
work=$(mktemp -d)
cp events.csv "$work/private.csv"
chmod 660 "$work/private.csv"
chmod g+r "$work/private.csv"
stat -c '%A %a' "$work/private.csv"
chmod 640 "$work/private.csv"
stat -c '%A %a' "$work/private.csv"
chmod 600 "$work/private.csv"
::
The first observation should report 660. The second reports 640. The last line restores the owner-only mode. Repeat with the calculator in the interactive example. Change a single permission at a time and write down which digit moved. The calculator illustrates bit patterns independently of the temporary file in your terminal.
## Design a permission test
Write three questions before running anything. Who is making the request? What object are they reaching? Which operation do they need? A policy statement such as “share the evidence” leaves all three ambiguous. “A named reviewer can read a sanitized copy and cannot edit it” gives you two distinct acceptance tests.
Begin with a prediction for each actor. Then record the file mode, owning group and parent mode. For the private directory example, the expected reviewer outcome remains blocked even when the file is 640. That is a useful negative result. Do not loosen a real directory merely to make the experiment pass.
## When basic modes are insufficient
A shared volume may apply extra restrictions. An extended access control list may grant a named identity access through an additional entry. A read-only filesystem can reject a write even when the file permits it. A file opened before a permission change can also behave differently from a fresh open. These are reasons to document the environment and the operation you tested.
A complete review includes a baseline, proposed policy, test on a disposable copy, final verification and cleanup plan. Keep the source separate. The simulator resets its entire temporary workspace when you press Reset lab. Your Ubuntu terminal has its own files and is unaffected by that control.`,
`## From a command to a running process
A shell can handle an operation itself or start another program. For a common external command, the shell creates a child execution context and the child loads the requested program. The kernel schedules runnable threads on available CPU cores. When a program asks to wait for a timer, it can stop being runnable until the timer expires.
This distinction explains why a command can remain visible for thirty seconds while using very little CPU. Elapsed time measures the interval since launch. CPU time measures processor work. A program waiting for input, a disk operation or a timer can accumulate substantial elapsed time with almost no CPU time.
::Map
Launch → runnable → running → waiting
           ↑                     |
           +---- timer expires --+
                         ↓
                    exit → wait
::
The arrows describe possible transitions, not a schedule that every process must follow. A scheduler may run a different program between any two observations. The simulator deliberately advances the example when you use wait. A real operating system handles the timer independently, even if you stop typing.
## Start, identify and collect a child
Try running the full sequence as one block. Compare the first two numbers carefully. The first is your shell. The second belongs to the background job. You should be able to identify both without relying on the example's fixed IDs.
::Bash
echo $$
sleep 30 &
child=$!
echo "$child"
ps -p "$$,$child" -o pid,ppid,stat,etime,comm
wait "$child"
echo $?
ps -p "$child" -o pid,ppid,comm
::
The shell can continue accepting commands because the job runs in the background. The shell variable child stores a number. It does not keep a process alive. After termination the variable may still print the old number. Think of it as a note you took during the observation.
The final process query can itself return a nonzero status when no matching process exists. This is why the exercise checks the status of wait immediately. If you inspect the status only after the final query, you are asking about a different command.
## One snapshot versus a sequence
Consider three observations. At 09:00 the process table contains the shell. At 09:01 it contains the shell and a child. At 09:02 only the shell remains. You know the child existed during the second observation. Unless you have separate creation and exit records, the snapshots alone do not identify its exact lifetime.
Now imagine the same process number reappearing later. On a busy machine, numeric IDs are a limited resource. They may eventually be assigned to different processes. A single ID is therefore a weak long-term identifier. Add the host, boot identity, start time, executable and parent context whenever available.
## A parent disappears first
A child does not necessarily disappear the instant its original parent exits. Another process can become responsible for collecting its termination status. As a result, a later parent field may describe the current relationship rather than the process that originally started it. A creation log can answer a different question from the live process table.
For your report, distinguish what you observed from the story you infer. “At the time of this sample, the parent field of 517 matched PID 420” is precise. “The same person deliberately ran every command under that shell” would require evidence about identity and intent that the process list does not contain.
## Repeatability check
Run the sequence a second time after the first job has exited. Verify that the shell remains constant while the child changes. In a real shell the process numbers depend on other activity. An acceptable result is a consistent relationship, not matching the instructor's numbers. Record any discrepancy and the command you used to investigate it.`,
`## Separate three kinds of status
A supervisor asks whether a service is active. A support engineer asks whether a particular request succeeds. A user asks whether they can complete a task. These questions sound similar but each needs different evidence. A service manager may know that a process started. It may have no direct view of a database query or a page loaded by a browser.
Imagine an application that starts before loading its configuration. The manager sees a live process. The application rejects one malformed setting and continues serving an error page. A request to a health endpoint may fail, or it may pass if the endpoint only checks that the process responds. Understanding what a check actually measures is part of interpreting it.
::Map
Operating system → unit state and lifetime
Application      → errors and configuration
Monitoring       → sampled request outcomes
User journey     → completion of a real task
::
For this reason, the simulated Ubuntu journal and the LAB01 CSV represent separate sources. Their timestamps are illustrative. Do not combine them into one incident timeline merely because both appear in this lesson.
## Read a unit name
The name systemd-journald.service identifies the logging service in this Ubuntu example. The suffix distinguishes a service unit from other systemd unit types. A service can be enabled for startup yet currently inactive. It can also be started on demand without being configured to start automatically at every boot.
Suppose your command reports running for the overall system and active for journald. You can describe those two results exactly. You cannot conclude that an unrelated application is accepting requests or that all earlier logs remain available. On a system without systemd, use the built-in training records rather than changing the machine to match a screenshot.
## Build a change timeline
::Bash
grep ',Service,' events.csv | sort | cut -d, -f1,5,6
grep ',App,' events.csv | sort | cut -d, -f1,5,6
grep ',ChangeLog,' events.csv | sort | cut -d, -f1,5,6
::
The first view contains two restarts. The second contains a parse error. The third contains a rollback. None contains the health checks. Combine the observations by occurrence time, keeping each original source label. This lets a reviewer see which statements come from monitoring and which come from recorded changes.
## Quantify uncertainty
The previous passing check is at 09:02:00. The failed check is at 09:04:18. The next passing check is at 09:06:20. Across these three probes the widest bracket between known good samples is 260 seconds. The distance from the failed probe to the next good probe is 122 seconds. These values answer different questions.
If you assume one continuous failure between the good samples, the onset could have occurred shortly after the first success or just before the failure. Recovery could have occurred shortly after the failed check or just before the next success. Other patterns are also possible. State your assumptions rather than reporting a precise outage duration.
## Decide what to report
Write a brief message for someone deciding whether to resume the deployment. Lead with the latest measured outcome. Then state the earlier impact and the remaining uncertainty. A defensible next step is to repeat a harmless representative read and observe additional health checks before treating the service as stable.
A rollback occurring before a successful probe supports a hypothesis. To investigate that hypothesis, compare the exact deployed versions, confirm the relevant error message and examine whether any other dependency changed during the same window. Timing is useful for narrowing possibilities, but it does not by itself establish the cause.`,
`## Think in objects, not screen positions
A process viewer is a constantly changing presentation of operating-system data. The third row at one moment may be the seventh a second later. Sorting by memory makes row positions especially unstable. Before comparing two views, choose a property that you can use to find the same object again.
PowerShell exposes process objects. An object contains named properties such as Id and StartTime. A table is one way of displaying selected properties. Changing the table can change what you see without changing the underlying process. If you request only names, two instances may look identical. Add IDs and start times to make the distinction visible.
::Map
Windows process object
  Id               → instance number
  ProcessName      → executable label
  StartTime        → beginning of lifetime
  MainWindowTitle  → current UI clue
  WorkingSet64     → resident memory in bytes
::
A graphical view adds context such as a process tree and a changing resource display. A text pipeline makes it easy to repeat a selection. Use the same host and a short observation interval. Otherwise a changing value may reflect elapsed time rather than disagreement between the tools.
## Compare the same observation two ways
Use the simulated baseline first. The training directory contains demo.log. The model starts with one existing Notes window. Opening the sample creates a second process in this simulation. Real applications may instead reuse a tab.
::PowerShell
Get-Location
Test-Path .\\demo.log
Get-Process -Name notepad
notepad.exe .\\demo.log
Get-Process -Name notepad | Sort-Object StartTime | Select-Object Id,ProcessName,StartTime,MainWindowTitle
::
Start with the ID and work across the row. The original process remains present. The additional row has a later start time. Compare it with the first snapshot in the interactive example. If using a real machine, select only your own training window. Avoid copying titles of personal documents into a report.
## Interpret common mismatches
A window can remain visible while the title changes because another tab becomes active. An application can create a helper process that never owns the main window. An application can also finish between your PowerShell query and the next refresh in the graphical viewer. Each situation makes a simple name match insufficient.
If the title field is empty, check whether you are examining a background process or a window that has not finished opening. If the ID matches but the start time differs, first confirm that both tools use the same date, clock and time zone. If the difference remains, treat them as separate instances until better evidence is available.
## Convert a memory measurement
Suppose WorkingSet64 is 33,239,040 bytes. Divide by 1,048,576 to get approximately 31.7 MiB. This is a unit conversion. It does not show how much private memory the application owns or whether the application is wasting memory. The working set can include shared pages.
Consider a reader comparing 31.7 MiB with a later display of 32.1 MiB. The difference is 0.4 MiB at the displayed precision. It could reflect ordinary activity, different update intervals or rounding. A meaningful trend needs repeated comparable observations and a clear definition of the metric.
## Record the uncertainty
Draft a table with columns for tool, observation time, PID, start time and document clue. A match across the two tools supports the conclusion that you observed one process instance. It cannot independently establish that a file's contents were read. To test that stronger claim, retain the identity details and inspect matching file events in the next lesson.
The simulation has no access to the actual desktop. Reset lab returns to the one-process baseline. You can repeat the comparison without closing any of your real documents.`,
`## Evidence has several levels
A filename in a window title, a successful open and a successful data read are different observations. The first is a user-interface clue. The second can establish that a process obtained a reference to a file. The third can support a statement about bytes returned to that process. None of these observations alone establishes what a person saw or understood.
In this lesson you will use a small synthetic trace instead of recording your desktop. The sample contains two processes using the same path. The investigation is to determine which process obtained data and which one only checked attributes. The simulator reads the sample from memory. It does not inspect your device.
## Work with the saved trace
Download trace.csv under Study materials for an optional local exercise. Place it next to demo.log in your practice folder and open PowerShell there. For browser practice, the file is already available in the simulation. The columns use a simplified training schema, independent of the exact export format of any installed version.
::PowerShell
Import-Csv .\\trace.csv
Import-Csv .\\trace.csv | Where-Object PID -eq 3100
Import-Csv .\\trace.csv | Where-Object PID -eq 4820
Import-Csv .\\trace.csv | Where-Object Operation -eq ReadFile
::
Import-Csv treats the first line as property names. Where-Object tests one property of each record and forwards records that match the condition. The comparison operator -eq means equality. The first command gives the whole story. Each later command asks a narrower question. Keep an unfiltered copy so you can explain what each filter excluded.
## Follow the sequence
::Map
09:07:23.001  3100  query attributes
09:07:23.008  4820  open existing object
09:07:23.012  4820  read 34 bytes
09:07:23.015  4820  close handle
::
Seven milliseconds separate the first two rows. Four milliseconds separate the open and the read. These intervals describe the difference between event timestamps. They are not necessarily the duration of a particular operation. For duration you would need an appropriate duration field or paired start and completion observations.
The first actor touches the same path but has no matching content read in this sample. The later actor has a sequence consistent with opening, reading and closing the file. On a real system you might need a handle identifier, thread context and full path to distinguish overlapping operations. Here the fixture deliberately simplifies those details.
## Explain the byte count
Offset zero means the operation begins at the first byte. A successful read of 34 bytes beginning at zero covers offsets 0 through 33. The upper endpoint is 33 because numbering starts at zero. A second read beginning at offset 34 would begin immediately after that range.
Two reads of 17 bytes at offsets 0 and 17 would cover the same range. Two reads of 17 bytes both at offset 0 would repeat the first half, even though their lengths still total 34. This is why a report should include both offset and length wherever available.
## State a conclusion with limits
Compare “someone opened a confidential document” with “in the supplied trace, PID 4820 completed a successful ReadFile on demo.log at offset zero, length 34.” The second statement names the evidence, actor, operation and result. It avoids assumptions about a person, the classification of the file or the application's purpose.
If you are working only with the CSV, skip the optional VM capture. Use the original four rows for the phase project. A screenshot or exported trace from a real desktop could contain unrelated names and paths. Keep the report limited to the fictional evidence supplied here.`]
