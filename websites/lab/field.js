// Phase 01 field guides. Plain-text blocks also feed the PDF and offline readers.
const fieldGuides=[
String.raw`## Which event happened first?
A colleague says the application failed before anyone changed a file. Their dashboard shows a red error above a file-change alert. Your job is to find out what that ordering actually means. You will work with a fictional incident on LAB01, using only the supplied events.csv.
By the end you should be able to locate the correct file, inspect it without changing it, and defend a timeline using two different clocks.
## Understand the workspace
A terminal is the window where you type. Bash is the shell that interprets your commands. It remembers a working directory, which is the starting location for relative paths. Two terminals can have different working directories even when they belong to the same user.
Open 05 - Ubuntu Lab after Ubuntu setup. On another computer, extract the kit into your Linux home folder and open a terminal in the extracted directory. If you only have a phone, use the timeline above and follow the sample output.
::Map
Home (~)
  research-lab/
    phase-01/      ← working directory
      events.csv   ← input
      work/        ← your copies
::
A path beginning with / starts at the filesystem root. A dot means here and two dots mean the parent directory. So ./events.csv refers to this folder's file. From inside work, the same file is ../events.csv. Linux normally distinguishes Events.csv from events.csv.
## 01   Confirm your input
::Bash
pwd
ls -la
file events.csv
head -n 2 events.csv
tail -n 1 events.csv
::
pwd prints your location. In ls, -l adds details and -a includes hidden entries. file estimates the file type from its content. head and tail read from opposite ends. The number after -n counts lines, so the first two lines include the header and only one event.
::Output
EventUTC,ReceivedUTC,Host,Source,Event,Detail
09:04:15,09:04:16,LAB01,App,Error,Config parse failed at line 12
09:02:00,09:02:02,LAB01,Monitor,HTTP200,Health check passed
::
The last record has an earlier timestamp than the first record. File position alone cannot tell us when something happened. EventUTC is when the producer says it happened. ReceivedUTC is when the collector saw it. Both use UTC on the same day in this exercise.
## 02   Compare the clocks
::Bash
grep -c ',LAB01,' events.csv
grep ',LAB01,' events.csv | sort -t, -k1,1 | cut -d, -f1,2,5
::
grep selects the rows for one host. The surrounding commas avoid matching LAB010. The count should be eight. A pipe passes output to the next command. sort uses the comma as separator and compares only column one. cut prints the two times and event label. Nothing writes back to the file.
::Output
09:02:00,09:02:02,HTTP200
09:03:50,09:05:10,Modified
09:04:10,09:04:11,Restart
09:04:15,09:04:16,Error
09:04:18,09:04:20,HTTP503
09:06:00,09:06:03,Rollback
09:06:15,09:06:16,Restart
09:06:20,09:06:21,HTTP200
::
Now sort by receipt time. Predict which record will move before running the pipeline.
::Bash
grep ',LAB01,' events.csv | sort -t, -k2,2 | cut -d, -f1,2,5
::
The modification happened 25 seconds before the error, but its record arrived 54 seconds after the error record. Its own delay was 80 seconds. These are three different comparisons. Draw each interval between the correct endpoints before quoting a number.
## Where the method breaks
No such file or directory usually means a different folder or a spelling mismatch. Compare pwd and ls before changing anything. An empty match can mean the host name differs. Inspect the header and one row again.
Text sorting works here because the times are zero-padded and all belong to one day. Across midnight you need dates. Quoted commas inside fields require a real CSV parser. Unsynchronized producer clocks can also undermine the order.
## Independent investigation
Find the unrelated host and its only event without editing the original. In Notes, write a two-sentence response to the colleague. State the timing evidence and name one missing piece of evidence that would help establish cause.
## Worked answer
LAB02 reports a successful backup at 09:03:00. For LAB01 the modification preceded the parse error by 25 seconds even though the alert arrived later. Request the actual deployed configuration and change record to test whether that edit caused the failure.`,
String.raw`## Who can read the working copy?
Imagine a shared Linux training computer. You need to make notes about the incident without letting other ordinary users edit your working file. Start by predicting what permissions you need. Then measure what the operating system actually grants.
Use 05 - Ubuntu Lab in a Linux home directory. A Windows-mounted path under /mnt/c can translate permissions differently. All changes below affect a new disposable copy.
## Read the permission string
::Map
-  rw-  r--  ---
|   |    |    |
|   |    |    other users
|   |    owning group
|   owner
regular file
::
Each group of three positions has the same order. Read is worth 4, write 2 and execute 1. Add only the enabled bits within each group. The example gives 6 for the owner, 4 for the group and 0 for others. A dash in a permission position means that bit is absent.
On an ordinary file, read permits reading bytes. Write permits changing them. Execute permits an attempt to run a program. A CSV needs no execute bit. On a directory, read permits listing names, execute permits traversing to a known entry, and write plus traversal usually allows creating or removing entries. This explains why making a file read-only does not by itself protect it from deletion.
## 01   Make an isolated copy
::Bash
id
pwd
work=$(mktemp -d)
echo "$work"
cp events.csv "$work/private.csv"
ls -ld "$work"
ls -l "$work/private.csv"
::
id shows your own identity and group memberships. mktemp -d creates a new private directory. The shell saves its path in work. Keep using the same terminal because a new shell will not have that variable. Quoting the path keeps it together even if it contains spaces.
The initial copy's permissions depend on the source and your environment. Record what you see instead of assuming a default.
## 02   Apply a private mode
::Bash
chmod 600 "$work/private.csv"
stat -c '%A %a %U %G' "$work/private.csv"
::
::Output
-rw------- 600 learner learner
::
The owner and group here are examples. %A prints the symbolic permissions, %a prints the numeric mode, and %U and %G print owner and group. Compare both representations. The mode says nothing about encryption or whether a backup exists elsewhere.
## 03   Model a reviewer
A teammate needs to read a report but should never edit it. Use the calculator above to predict the new mode, then make one symbolic change.
::Bash
chmod g+r "$work/private.csv"
stat -c '%A %a' "$work/private.csv"
chmod 600 "$work/private.csv"
stat -c '%A %a' "$work/private.csv"
::
::Output
-rw-r----- 640
-rw------- 600
::
g+r adds group read while leaving the other classes intact. The surrounding private directory still blocks ordinary teammates from reaching the file. This is intentional. You are modeling a permission change without publishing data. A real review would also check group membership, every directory in the path and any access control lists.
## Why a test might mislead you
Reading the file yourself tests the owner's permissions. It gives no evidence that a different group member can read it. Also, a file with mode 400 still belongs to an owner who may be able to change its mode again. Permission bits describe current access under ordinary rules, not an immutable record.
If chmod reports an error, confirm that you own the copy and that work still points to the directory you created. If the printed mode never changes, repeat inside your Ubuntu home directory. Avoid using administrator privileges to make a demonstration appear successful.
## Independent investigation
A second file has mode 604. Who can read it under basic mode rules? Is it appropriate for a confidential working copy? Save the two stat outputs and explain why the private directory matters.
## Worked answer
604 grants the owner read and write, the owning group no permissions, and other users read. An ordinary user outside the owning group may read it if the path is accessible. For this task choose 600, retain the private directory, and check the actual mode after restoring it.`,
String.raw`## Which program started this process?
A process list shows two commands with the same name but different numbers. Are they duplicates, or separate runs? You will start a harmless short-lived process, trace it to your own shell and watch what changes when it finishes.
Use a normal Bash session in 05 - Ubuntu Lab. This lesson needs no administrator privileges or outside connections.
## Program, process and thread
A program is stored instructions. A process is a running instance with its own address space, open resources and identity. A thread is a path of execution inside a process. Several threads may share a process and its files. Launching the same program twice can create two processes with different lifetimes.
The kernel assigns a process identifier, or PID. PPID is the identifier of its current parent. The shell's own PID is available as $$. A parent can finish before a child, causing reparenting. A later snapshot may therefore differ from the original creation relationship.
::Map
Terminal session
  bash  PID 420
    sleep  PID 517   PPID 420
    ps     PID 518   PPID 420
::
The diagram is illustrative. Your numbers will differ. A larger PID is not reliable proof of a later start.
## 01   Locate your shell
::Bash
echo $$
ps -p $$ -o pid,ppid,user,comm
::
-p selects one process. -o chooses columns. comm is the command name. Compare the number printed by echo with the first column. Your shell's parent depends on how you opened the terminal.
## 02   Observe a temporary child
Run these lines together in the same terminal. sleep waits quietly while Bash continues accepting input.
::Bash
sleep 30 &
child=$!
echo "$child"
ps -p "$$,$child" -o pid,ppid,stat,etime,comm
::
::Output
  PID  PPID STAT     ELAPSED COMMAND
  420   400 Ss         03:12 bash
  517   420 S          00:01 sleep
::
The ampersand runs sleep in the background. $! captures the most recently started background job's process ID here. The child row has PPID 420, matching the shell's PID. S indicates interruptible sleep. A waiting process can be healthy and use very little CPU. ELAPSED measures time since launch, not CPU consumed.
## 03   Look again after exit
::Bash
wait "$child"
echo $?
ps -p "$child" -o pid,ppid,comm
::
wait may pause until the job finishes. The next line reports its exit status. A normal sleep completion usually returns zero. The last command will normally print only a header because that instance has gone. This is expected. A snapshot only covers processes present when it was taken.
## A second example
At 10:00 a record lists PID 517 as sleep. At 15:00 a later record lists 517 as a text editor with a start time of 14:59. Combining them into one five-hour activity history would be wrong. Correlate host, boot context, PID, start time and executable when the data is available.
::Bash
ps -p $$ -o pid,lstart,etime,comm
::
lstart gives a wall-clock start time. etime gives elapsed lifetime. Record both before comparing observations across tools. A formatted local start time needs a time zone when you compare it to UTC logs.
## Independent investigation
Repeat the background example once. Record the two child IDs, both PPIDs and the shell PID. If the child is missing, make sure you sampled within 30 seconds in the same terminal. Do not copy the example numbers into your command.
## Worked answer
In one uninterrupted shell, each sleep is a separate instance. Both should point to the same shell while it is alive. Different child IDs are typical. The start and exit observations provide the stronger evidence of two separate runs. Parentage alone cannot establish what a human intended.`,
 String.raw`## Did the restart fix the application?
A service operator sees “running” and closes an incident. A customer still sees an error. Both observations can be accurate. This lesson separates process state, service history and what a user can actually do.
Use the interactive timeline above or events.csv. The optional Linux commands use systemd where available. Your own Ubuntu logs are separate from the fictional LAB01 records.
## Three layers of evidence
::Map
Service manager   Is the process running?
        ↓
Application log   Did initialization succeed?
        ↓
Health probe      Did this request succeed?
::
A service manager supervises programs. It can start a process before that process has loaded its configuration or connected to dependencies. A health probe sends a specific request and records the result. A 503 means the service was unavailable for that request. A 200 indicates success for the tested endpoint. Neither response tells you whether every feature worked.
## 01   Inspect your Linux environment
::Bash
ps -p 1 -o comm=
::
PID 1 is the initial process in this environment. If the result is systemd, try the next block. Otherwise skip to the CSV exercise. You do not need to change your machine's startup configuration.
::Bash
systemctl is-system-running
systemctl is-active systemd-journald.service
journalctl -b -u systemd-journald.service -n 5 --no-pager
::
The first command summarizes the system. The second asks whether the journal service is active now. The third requests up to five recent entries for that unit in this boot. -b restricts the boot, -u identifies the unit, and --no-pager prints directly to the terminal.
A degraded system can still have an active logging unit. A unit can also be active while no recent messages are visible. Permissions, retention and filters all affect what you can see. Record the observed result without trying to fix unrelated system services.
## 02   Reconstruct two restarts
::Bash
grep ',LAB01,' events.csv | sort | cut -d, -f1,4,5
::
::Output
09:02:00,Monitor,HTTP200
09:03:50,FileMonitor,Modified
09:04:10,Service,Restart
09:04:15,App,Error
09:04:18,Monitor,HTTP503
09:06:00,ChangeLog,Rollback
09:06:15,Service,Restart
09:06:20,Monitor,HTTP200
::
Start with the first restart. Five seconds later, the application reports an error. Three seconds after that, the probe fails. The restart happened, but the next check was unsuccessful. Compare the second restart. A rollback precedes it and a passing probe follows five seconds later.
## 03   Calculate what was observed
::Bash
grep ',Monitor,' events.csv | sort | cut -d, -f1,5
::
The first failed probe was at 09:04:18. From there to 09:06:18 is two minutes. Add two seconds to reach the next passing probe at 09:06:20. The measured gap is 122 seconds. Calling it exactly 122 seconds of downtime would assume the service changed state at the precise moments it was sampled.
Consider two possible recoveries. A service restored at 09:06:16 and one restored at 09:06:19 both pass the 09:06:20 probe. The evidence cannot distinguish those histories. Denser measurements or request logs would help narrow the uncertainty.
## Independent investigation
Use the timeline to hide everything except the probes. Write the strongest claim you can support. Then restore the other rows and propose a likely cause. Name one additional check needed before declaring a full recovery.
## Worked answer
One sampled request failed and a later one passed. A change followed by a parse error makes invalid configuration plausible. Review the exact version and test a harmless read of a known training record. A single green check cannot establish a full recovery across all application functions.`,
String.raw`## Match a Windows window to its process
A colleague has two Notepad windows open. Which process is displaying the training log? Use Windows PowerShell and Microsoft Process Explorer to compare a live process with a second view of the same machine.
Open 01 - Lab PowerShell in the practice folder. The 02 - Process Explorer shortcut starts the Microsoft utility. Review its first-run terms yourself. Use an ordinary account for this exercise. If you have only the browser, use the example matcher above.
## Know what each tool shows
PowerShell returns objects with named properties. You can choose fields, sort them and compare two observations. Process Explorer shows a continuously refreshed tree. A window is a user interface, a process is an operating-system object, and an executable is a file. These objects do not always map one-to-one.
::Map
demo.log  →  Notepad document or tab
                    ↓
              notepad.exe
              PID + start time
               /          \
        PowerShell    Process Explorer
::
A modern application can reuse an existing process for a new tab. A helper process can exist without an obvious window. Counting visible windows cannot reliably tell you how many processes exist.
## 01   Record a baseline
::PowerShell
Get-Location
Test-Path .\demo.log
Get-Process -Name notepad -ErrorAction SilentlyContinue |
  Select-Object Id,ProcessName,StartTime
::
Test-Path should report True. If it reports False, open PowerShell in Practice. An empty process list is normal if no matching process is visible. SilentlyContinue suppresses error messages in this initial check, so rerun without it if you need to diagnose unexpected behavior.
## 02   Open the sample and compare
::PowerShell
notepad.exe .\demo.log
Get-Process -Name notepad |
  Sort-Object StartTime |
  Select-Object Id,ProcessName,StartTime,MainWindowTitle
::
::Output
Id    ProcessName   StartTime   MainWindowTitle
3216  Notepad       09:01:04    Notes - Notepad
4820  Notepad       09:07:22    demo.log - Notepad
::
The example abbreviates the date. Record the actual date and time in your own test. The pipe sends process objects to Sort-Object and then to Select-Object. A title can be empty, change with the selected tab or be localized. Avoid recording unrelated private window titles.
## 03   Check the graphical view
Open Process Explorer. Find the Notepad entry by its PID column. Double-click the row and inspect the Image properties for its executable path and start information. Compare the PID, start time and image name to PowerShell. Write down any difference before refreshing.
::PowerShell
Get-Process -Name notepad |
  Select-Object Id,StartTime,@{Name='MemoryMiB';Expression={
    [math]::Round($_.WorkingSet64 / 1MB,1)
  }}
::
WorkingSet64 is the number of bytes of physical memory currently associated with the process working set. Dividing by 1MB in PowerShell converts to units of 1,048,576 bytes. Values can change between samples and include shared pages. A difference of a few MiB is not proof of a fault.
## 04   Repeat after closing the document
Close only the sample tab. Leave other documents untouched. Repeat the previous query. The process may exit or remain alive. An unchanged PID can simply mean the application kept its existing process. When access to a property is denied, use your own Notepad instance and record that the field was unavailable.
## Independent investigation
Suppose two observations have PID 4820 but different start times on the same host. Decide whether you would merge them into one record. What further evidence would show that this process read demo.log?
## Worked answer
Treat different start times as separate process instances after checking date and time zone. Matching identity supports correlation between the tools. A visible document title alone cannot demonstrate a successful file read. The next lesson examines a file operation directly.`,
String.raw`## Can you prove that a file was read?
The previous lesson matched a window to a process. Now you need to defend a narrower claim. Did a particular process obtain bytes from demo.log? Start with the interactive trace above. It is simulated and requires no installation.
For the optional live version use an authorized, disposable Windows training VM. The 03 - Process Monitor shortcut on the host identifies the downloaded tool. Copy its Tools/ProcessMonitor folder and the synthetic demo.log into the VM. Do not start a system-wide recording on a personal or shared desktop. Display filters can hide unrelated activity while the underlying capture still contains it.
## Read one event as a sentence
Each Process Monitor row describes an operation at a time. Process Name and PID identify the actor. Path identifies the object. Operation describes the request. Result describes what Windows returned. Detail supplies context such as requested access, offset and length.
::Map
notepad.exe (4820)
    ↓  CreateFile  → open a handle
    ↓  ReadFile    → request bytes from offset 0
    ↓  CloseFile   → release the handle
demo.log
::
A handle is a process-specific reference to an open object. Despite its name, CreateFile can open an existing file. Success on that row may mean the program only requested attributes. A successful ReadFile with a positive length is stronger evidence of a data read.
## 01   Predict the sample size
Run this in the training folder in the VM if available. The file contains two synthetic health records. File size depends on line endings, so measure it before comparing.
::PowerShell
Get-Content .\demo.log
(Get-Item .\demo.log).Length
::
::Output
LAB01 health=503
LAB02 health=200
::
With one LF after each 16-character line, this ASCII sample occupies 34 bytes. A CRLF copy takes 36 bytes. A reader can also request a larger buffer than the file size. Compare the returned details rather than assuming a specific length in every trace.
## 02   Collect a short trace in the VM
Open Process Monitor and review the Microsoft terms. Stop capture with Ctrl+E if it is active. Clear the current display with Ctrl+X. Open Filter with Ctrl+L. Choose Path, ends with, demo.log, Include. Add the rule and confirm. Start capture, open only the sample in Notepad, then immediately stop capture. Keep the trace inside the VM.
Find a row with the exact path and the expected process instance. Double-click the row to inspect event details. Compare the PID to the process identity seen in the previous lesson. The VM's actual IDs will differ from the examples.
## 03   Compare two possible explanations
::Output
PID   Operation              Result    Detail
3100  QueryBasicInformationFile SUCCESS Attributes
4820  CreateFile             SUCCESS   Read access
4820  ReadFile               SUCCESS   Offset 0, Length 34
4820  CloseFile              SUCCESS   Handle released
::
The first actor inspected file attributes. The second opened the file and obtained bytes in the illustration. Grouping by path alone would mistakenly combine their behavior. A successful close tells you a handle was released. It cannot tell you whether the bytes were understood or even displayed.
## When expected events are absent
Check the filter spelling, the full path, the observation interval and the process identity. A program can reuse cached content or memory-map a file. Starting capture after the document is open may miss the original read. If you cannot find a read, report “no matching read observed during this interval” and describe the limitation. Do not infer that a read never happened.
## Phase project
Write a brief evidence report. Include the sample path, process name, PID, observation time, operation, result and a relevant detail. Label simulated evidence clearly. Add an alternative explanation and one way to test it. Discard the VM capture after recording your sanitized summary.
## Worked answer
In the illustrated trace, PID 4820 obtained 34 bytes from demo.log at offset zero. PID 3100 queried metadata. The trace supports a data read by one process. It cannot establish who viewed the document or what they concluded. Comparing a second run with the file already open could help identify caching effects.`
]
const fieldRefs=["https://www.gnu.org/software/coreutils/manual/html_node/File-permissions.html","https://www.gnu.org/software/coreutils/manual/html_node/sort-invocation.html","https://man7.org/linux/man-pages/man1/ps.1.html","https://man7.org/linux/man-pages/man1/journalctl.1.html","https://learn.microsoft.com/en-us/sysinternals/downloads/process-explorer","https://learn.microsoft.com/en-us/sysinternals/downloads/procmon"]
const labFence=String.fromCharCode(96).repeat(3)
fieldRefs.push(...practiceRefs)
compilePractice()
compileCases()
compileFoundations()
function fieldText(i,legacy=false){
 const source=legacy?fieldGuides[i]:i===0?linuxIntro+fieldGuides[0]+'\n'+linuxOutro:
  systemChapters[i]+'\n'+fieldGuides[i].replace('timeline above','timeline below').replace('calculator above','calculator below').replace('matcher above','matcher below').replace('trace above','trace below')
 return source.replace(/^::(\w+)$/gm,'$1\n'+labFence).replace(/^::$/gm,labFence)+'\n## Further reading\n'+fieldRefs[i]
}
function upgradeGuides(data){
 for(const c of data.cards){
  if(c.t!==cyberId)continue
  const i=systemIndex(c)
  if(i<6||systemModules[i]?.foundation!==undefined)continue
  const unit=cyberUnits.find(u=>u.ids.includes(c.id))
  if(c.studyAnswer===stockCyberAnswer(cyberExercises[c.id],unit.goal))c.studyAnswer=systemModules[i].answer
 }
 for(const [j,id] of cyberUnits[0].ids.entries()){
  const c=data.cards.find(item=>item.id===id&&item.t===cyberId)
  if(!c)continue
  if(id===linuxCard){
   const current=fieldText(0)
   const previous=current.replace('open the terminal in Study.','open Practice.')
    .replace('Run this from the extracted folder. The simulator already provides work, so mkdir -p simply confirms that it exists.','In Ubuntu run this from the extracted folder. The browser simulator already provides work, so use cd work there without creating it first.')
    .replace('Try the next block in Ubuntu or in the simulated terminal.','The next block is for Ubuntu only.')
   if(c.studyAnswer===previous)c.studyAnswer=current
  }
  if(id===linuxCard&&c.name==='Phase 01 · 01 — Navigate Linux evidence')c.name='Phase 01 · 01 — '+linuxTitle
  if(c.studyAnswer!==stockCyberAnswer(cyberExercises[id],cyberUnits[0].goal)&&c.studyAnswer!==fieldText(j,true))continue
  c.studyAnswer=fieldText(j)
 }
}
const labEvents=[
 ['09:04:15','09:04:16','Error'],['09:03:50','09:05:10','Modified'],['09:04:10','09:04:11','Restart'],['09:04:18','09:04:20','HTTP503'],['09:06:00','09:06:03','Rollback'],['09:06:15','09:06:16','Restart'],['09:06:20','09:06:21','HTTP200'],['09:02:00','09:02:02','HTTP200']
]
function fieldTable(head,rows){
 return '<div class="fieldScroll"><table><thead><tr>'+head.map(v=>'<th>'+esc(v)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function fieldWidget(i,mode=0){
 if(i>=6)return '<div class="modes">'+practiceModes[i-6].map((v,n)=>'<button type="button" aria-pressed="'+(mode===n)+'" data-mode="'+n+'">'+esc(v)+'</button>').join('')+'</div>'+practiceTable(i,mode)
 const toggle=labels=>'<div class="modes">'+labels.map((v,n)=>'<button type="button" aria-pressed="'+(mode===n)+'" data-mode="'+n+'">'+esc(v)+'</button>').join('')+'</div>'
 if(i===0||i===3){
  const events=[...labEvents]
  if(mode||i===3)events.sort((a,b)=>a[i===3?0:mode-1].localeCompare(b[i===3?0:mode-1]))
  return i===0?toggle(['File order','Event time','Arrival time'])+fieldTable(['Event UTC','Received UTC','LAB01'],events):
   toggle(['All events','Health checks','Restarts'])+fieldTable(['Time UTC','LAB01'],events.filter(r=>!mode||(mode===1?r[2].startsWith('HTTP'):r[2]==='Restart')).map(r=>[r[0],r[2]]))
 }
 if(i===1){
  const digits=String(mode||'600').padStart(3,'0')
  return '<div class="perms">'+['Owner','Group','Others'].map((name,k)=>'<div><strong>'+name+'</strong>'+['Read','Write','Execute'].map((label,b)=>'<button type="button" data-perm="'+k+','+b+'" aria-pressed="'+!!(digits[k]&(4>>b))+'">'+label+'</button>').join('')+'</div>').join('')+'</div><output>'+digits+' · -'+[...digits].map(n=>[...'rwx'].map((v,b)=>n&(4>>b)?v:'-').join('')).join('')+'</output>'
 }
 if(i===2)return toggle(['Before launch','While running','After exit'])+fieldTable(['PID','PPID','Name'],[[420,400,'bash'],...(mode===1?[[517,420,'sleep']]:[])])+['Bash is ready. Predict the parent of the next command.','Follow 517 → 420. The child points back to Bash.','The shell persists. This view alone cannot tell you what ran earlier.'][mode]
 if(i===4)return toggle(['First sample','Later sample'])+fieldTable(['PID','Started','Document'],[[3216,'09:01:04','Notes'],[4820,mode?'14:59:03':'09:07:22',mode?'Draft':'demo.log']])+(mode?'The same PID has a different start time. Treat this as a new instance.':'Remember both the PID and start time for demo.log.')
 return toggle(['All operations','PID 3100','PID 4820'])+fieldTable(['PID','Operation','Detail'],[[3100,'Query attributes','Metadata'],[4820,'CreateFile','Read access'],[4820,'ReadFile','34 bytes'],[4820,'CloseFile','Released']].filter(r=>!mode||r[0]===(mode===1?3100:4820)))
}
function fieldPanel(c){
 const x=cyberExercises[c.id]
 if(!x)return ''
 const i=foundationOrder.includes(c.id)?systemIndex(c):-1
 const prompts=['Sort by both clocks. Does the modification move past the error?','Toggle permissions to give the group read access. Can you make 640?','Step through the life of a child process. Which number stays the same?','Compare the health checks with the restart times.','Compare process identities across two observations.','Filter by process. Who actually obtained bytes?']
 const setup=x.tools.map(k=>{
  const [name,url,guide]=cyberTools[k]
  return '<details><summary>'+esc(name)+' · setup</summary><p>'+esc(guide)+'</p>'+external(url,k==='desk'?'Open sample':'Official guide')+'</details>'
 }).join('')
 return '<section class="fieldPanel"><div class="fieldTop"><strong>LAB TOOLS</strong><a href="labs/practice.zip" download>Practice files ↓</a>'+ (i>=0?external(fieldRefs[i],'Reference'):'')+'</div>'+setup+
 (i>=0?'<details class="sim"><summary>Try in browser · '+(['Timeline','Permission calculator','Process tree','Event filter','Process comparison','File trace'][i]??'Training model')+'</summary><p>'+esc(prompts[i]||systemModules[i]?.prompt)+'</p><div data-widget="'+i+'">'+fieldWidget(i)+'</div><small>Simulated data · no commands run on your device</small></details>':'')+
 '<details><summary>Jump to a section</summary><div class="fieldNav">'+[...(c.studyAnswer||c.body||'').matchAll(/^## (.+)$/gm)].map((m,n)=>'<button data-section="'+n+'">'+esc(m[1])+'</button>').join('')+'</div></details></section>'
}
function fieldReader(c){
 const i=systemIndex(c)
 const text=c.studyAnswer||c.body||''
 const chunks=text.split(labFence)
 return '<div class="fieldText">'+chunks.map((s,n)=>{
  if(n%2){
   const label=chunks[n-1].trim().split('\n').at(-1)
   const kind=['Map','Output','Bash','PowerShell','Python','Filter','Model','CLI','Local'].includes(label)?label:'Example'
   const run=i>=0&&['Bash','PowerShell','Python','Filter','Model','CLI'].includes(kind)?'<button type="button" data-try>'+(i>=6&&systemModules[i]?.foundation===undefined?'Try in simulator':'Run in terminal')+'</button>':''
     return '<div class="fieldCode"><div>'+esc(kind)+run+'<button type="button" data-copy>Copy</button></div><pre>'+esc(s.trimEnd().replace(/^\n/,''))+'</pre></div>'
  }
  if(i>=0&&s.endsWith(fieldRefs[i]))return markdown(s.slice(0,-fieldRefs[i].length))+external(fieldRefs[i],'Read the original documentation')
  return markdown(s.replace(/(?:^|\n)(Bash|PowerShell|Output|Map|Python|Filter|Model|CLI|Local)\n$/,''))
 }).join('')+'</div>'
}
function fieldCheck(c){
 const x=cyberExercises[c.id]
 if(!x)return ''
 return '<section class="fieldPanel" data-question="'+c.id+'"><strong>QUICK CHECK</strong><p>'+esc(x.question)+'</p>'+shuffle([0,1,2]).map(k=>'<button data-choice="'+k+'">'+esc(x.choices[k])+'</button>').join('')+'<output aria-live="polite"></output></section>'
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button')
 if(!b)return
 const w=b.closest('[data-widget]')
 if(w&&b.hasAttribute('data-mode'))w.innerHTML=fieldWidget(+w.dataset.widget,+b.dataset.mode)
 if(w&&b.dataset.perm){
  const [row,col]=b.dataset.perm.split(',').map(Number)
  const digits=w.querySelector('output').textContent.slice(0,3).split('')
  digits[row]^=4>>col
  w.innerHTML=fieldWidget(1,digits.join(''))
  w.querySelectorAll('button')[row*3+col].focus({preventScroll:true})
 }
 if(b.hasAttribute('data-copy')){
  const pre=b.closest('.fieldCode').querySelector('pre')
  try{await navigator.clipboard.writeText(pre.textContent);b.textContent='Copied'}
  catch{const r=document.createRange();r.selectNodeContents(pre);const s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Selected · copy manually'}
  setTimeout(()=>b.textContent='Copy',2000)
 }
 if(b.dataset.section!==undefined){
  const h=all('.fieldText h3')[+b.dataset.section]
  b.closest('details').open=false
  if(h)modal.scrollTop+=h.getBoundingClientRect().top-$('.readingBar').getBoundingClientRect().bottom-14
 }
 if(b.dataset.choice!==undefined){
  const panel=b.closest('[data-question]'),x=cyberExercises[panel.dataset.question]
  panel.querySelector('output').textContent=b.dataset.choice==='0'?'Correct. '+x.result:'Try again. '+x.concept
 }
})
