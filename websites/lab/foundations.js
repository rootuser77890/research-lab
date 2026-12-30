// Phase 1 is a single reading path. Existing card IDs still own the optional labs.
const foundations=[
{
 title:'How computers work', label:'Hardware',
 intro:'Open a text editor, type “first draft” and leave the document unsaved. Where are those words? The answer explains why a program can disappear while a file survives, and why having more storage does not necessarily make a busy computer faster.',
 body:'A bit has two possible values. Eight bits make a byte. A character such as A occupies one byte in UTF-8, while a character such as € occupies three. A processor (CPU) fetches instructions, decodes them and performs operations on data. It uses tiny, fast registers while it works. RAM holds the active code and data that programs need. An SSD retains stored bytes when power is removed.',
 flow:['SSD · editor code','RAM · working copy','CPU · edit','SSD · saved file'],
 example:'Assume the editor has no autosave or recovery feature. Start with a file containing “first draft”. Add “ reviewed” and leave the edit in memory. Saving writes the updated contents through the operating system. For this model, a completed save has reached persistent storage.',
 prompt:'After the computer loses power, which version can you reopen?',
 choices:['Edit only','Edit and save','Save, then edit again'],
 results:['first draft — the edit existed only in volatile memory.','first draft reviewed — the edited bytes reached the SSD.','first draft reviewed — the later change was still in RAM.'],
 link:'A program should not have to know how every SSD works. How can an editor save a file through one consistent interface?'
},
{
 title:'Operating systems',label:'Kernel',
 intro:'The operating system gives applications a common way to use hardware. Its kernel manages processor time, memory, access to devices and the rules for using files. The editor runs in user space, where it has fewer privileges than the kernel.',
 body:'A system call requests an operation from the kernel. On Linux, an application can open a path, receive a small integer called a file descriptor, then use that descriptor to read or write bytes. The kernel resolves the path, checks authority and passes work to the filesystem and device drivers. Control returns to the application with a result or an error.',
 flow:['Editor','System call','Kernel checks','Filesystem','Device'],
 example:'Suppose the editor opens an existing file for writing. The parent directories are accessible and the disk has space. The program can still fail if the file is read-only for this user. A successful write can also be buffered before reaching storage. Applications that require durability must account for that distinction.',
 prompt:'Change the conditions of this open operation. Assume the editor cannot create a missing file.',
 choices:['Existing and writable','Existing, read only','Missing file'],
 results:['Open succeeds. The editor gets a descriptor it can use to request a write.','Permission denied. The open fails before any file bytes are changed.','No such file. Check the path before changing access settings.'],
 link:'Linux is one implementation of this kernel layer. To ask it for a file by name, you first need to understand how Linux organizes names.'
},
{
 title:'Linux architecture',label:'Linux',
 intro:'A Linux distribution such as Ubuntu combines a kernel with programs, libraries, configuration and a package manager. A terminal provides a place to type and read output. A shell such as Bash interprets what you type and starts programs. You can change shells without changing the kernel.',
 body:'Linux arranges paths in a tree rooted at /. The directory /home usually contains users’ personal directories. /etc holds system configuration, /var/log commonly holds logs and /usr/bin contains many installed commands. A mounted device becomes part of the tree at a directory. The root directory / and the administrator account named root are separate concepts.',
 flow:['/','home','ari','notes','draft.txt'],
 example:'Assume the shell is in /home/ari/notes. An absolute path begins at /. A relative path begins at the working directory. A single dot means this directory and two dots refer to its parent. In Bash, an unquoted ~ at the beginning of a path expands to your home directory.',
 prompt:'Which path reaches the draft from /home/ari/notes? Assume ordinary directories without symbolic links.',
 choices:['./draft.txt','../draft.txt','/home/ari/notes/draft.txt'],
 results:['/home/ari/notes/draft.txt — the current directory supplies the prefix.','/home/ari/draft.txt — moving up first selects a different location.','/home/ari/notes/draft.txt — the absolute path works from any directory you can access.'],
 link:'Now you can identify the file. The next step is to describe what you want the shell to do with it.'
},
{
 title:'The command line',label:'Shell',
 intro:'Read a command from left to right. In head -n 2 draft.txt, head is the program, -n selects a line count, 2 supplies that count and draft.txt names the input. Quotes keep a name containing spaces together as one argument.',
 body:'Programs commonly read from standard input and write results to standard output. Diagnostics usually go to standard error. A pipe connects the standard output of the left program to the standard input of the right one. The shell sets up that connection. Each program only needs to understand its own input.',
 flow:['draft.txt','grep blue','wc -l','2 matching lines'],
 example:'Imagine three newline-terminated lines containing “blue sky”, “red clay” and “blue sea”. grep selects lines containing the pattern. wc -l counts newline characters in its input. A redirect with > writes output to a file and can truncate an existing destination. Use a separate output name. The >> operator appends.',
 prompt:'Predict the result before changing the pipeline. This example runs on the three lines above.',
 choices:['grep blue draft.txt','grep blue draft.txt | wc -l','head -n 2 draft.txt | grep blue'],
 results:['blue sky\nblue sea','2 — both matching lines end with a newline.','blue sky — head removed the third line before grep saw it.'],
 link:'A pipeline leaves the original file alone unless you redirect back to it. How can you prepare a workspace that keeps the original safe?'
},
{
 title:'File management',label:'Files',
 intro:'Keep source files and working copies in separate directories. Begin with pwd to confirm the current directory. Use ls -la to include hidden names and show details. Inspect a text file with head before transforming it. On Linux, Draft.txt and draft.txt are usually distinct names.',
 body:'A directory maps names to filesystem objects. A regular copy creates an independent destination. A rename within the same filesystem changes where you find the original. A symbolic link stores a path to another object, so editing through the link can change the original. This matters when you want to test a change without touching your input.',
 flow:['notes/draft.txt','copy','work/draft.txt','edit the copy'],
 example:'In a fresh practice directory containing only draft.txt, mkdir work creates the destination directory. cp draft.txt work/draft.txt makes your working copy. Compare with diff -u draft.txt work/draft.txt. With readable files, no differences normally produce no output and exit status 0. Check the status immediately with echo $?.',
 prompt:'Start each trial with only draft.txt and an empty work directory. Where is the original afterward?',
 choices:['cp draft.txt work/','mv draft.txt work/','ln -s ../draft.txt work/link'],
 results:['Both names exist. Editing the regular copy leaves the original unchanged.','The file is now work/draft.txt. The old name is gone.','work/link points back to draft.txt. Opening it for editing reaches the same file.'],
 link:'Separate copies protect you from accidental edits. They do not determine which other accounts can read them.'
},
{
 title:'Users, groups and permissions',label:'Access',
 intro:'Linux associates a file with an owner and an owning group. A process acts with credentials that include a user identity and group memberships. For basic permission bits, the system selects the owner class first, then the matching group class, otherwise the other class. It does not combine all three.',
 body:'Read, write and execute have values 4, 2 and 1. Add them within each class. Mode 640 means the owner can read and write, the group can read and everyone else gets no permissions. On a directory, read lets you list names, execute lets you traverse it, and write together with traversal usually permits changing entries. File deletion therefore depends heavily on the parent directory.',
 flow:['Identity','Select class','Check operation','Allow or deny'],
 example:'The draft belongs to Ari and the study group. chmod 640 work/draft.txt sets the ordinary mode bits. ls -l should begin with -rw-r-----. For this example assume accessible parent directories, regular accounts, no extra access lists and no special privileges.',
 prompt:'Who can edit the contents of the existing file directly?',
 choices:['Ari · owner','Bo · study group','Cy · outside group'],
 results:['Read and write. The owner class is 6, or 4 + 2.','Read only. The group class is 4.','Neither read nor write. The other class is 0.'],
 link:'The editor makes the actual request under a user identity. What is the operating system tracking while that editor is running?'
},
{
 title:'Processes and memory',label:'Processes',
 intro:'The editor stored on disk is a program. A running instance is a process. It has a process ID (PID), credentials, open file descriptors and a virtual address space. A thread is a path of execution inside that process. Threads in the same process typically share its data.',
 body:'Virtual addresses let each process work with its own view of memory. The operating system maps pages of that view to physical memory as needed. Two editors can use the same program code while keeping separate unsaved drafts. The scheduler decides which runnable threads receive CPU time. A thread waiting for disk input can sleep while another runs.',
 flow:['Start','Runnable','Running','Waiting','Runnable again'],
 example:'In Bash, echo $$ prints the shell PID. Run sleep 30 & in a training shell to start a short background job. Immediately store its PID with child=$! and inspect it with ps -p "$child" -o pid,ppid,stat,comm. The PPID identifies its parent. After the job exits, wait "$child" collects its status.',
 prompt:'A process appears in one snapshot and vanishes later. Choose the observation you have.',
 choices:['State S in ps','Missing after wait','Same PID tomorrow'],
 results:['Sleeping. The process is waiting for an event and still exists.','Expected for a completed and collected child. Its program file can still exist on disk.','The number may have been reused. Compare host, start time and executable before linking records.'],
 link:'A background child is useful for a short job. A service that must survive logouts or restart on failure needs supervision.'
},
{
 title:'Services and systemd',label:'Services',
 intro:'Suppose you add a program that indexes saved drafts for search. It should start when the machine boots and recover after an unexpected exit. A service manager can start the program under a designated account, track its lifecycle and apply a restart policy.',
 body:'On many Linux distributions, systemd manages units. A service unit describes how a program starts and runs. An enabled unit has startup links configured for activation through other units. Active describes its current state. Application health asks a separate question, whether the program can actually perform the task users need.',
 flow:['Service unit','Process starts','Reads index','Search succeeds?'],
 example:'In an environment running systemd, systemctl status systemd-journald shows recent state for the journal service. systemctl is-active systemd-journald asks a narrower question. These are inspection commands. Some containers and WSL environments use a different manager, so a connection error may describe the environment itself.',
 prompt:'Our imaginary indexer is expected to find a saved draft. What can you conclude?',
 choices:['Enabled, inactive','Active, search fails','Active, search succeeds'],
 results:['Startup is configured, but the service is currently inactive. Inspect the last exit and logs.','A process exists. Check whether its account can read the draft and whether indexing finished.','The tested search works now. Repeat with another known record before claiming complete coverage.'],
 link:'A snapshot tells you what is happening now. To explain a failed search five minutes ago, you need a record of earlier events.'
},
{
 title:'Logs and troubleshooting',label:'Logs',
 intro:'A log records an observation from the perspective of a particular component. The service manager may report a clean start while the indexer reports a permission error. Both messages can be accurate. Start by identifying the host, source, timestamp, operation and outcome of each record.',
 body:'Time of occurrence and time of collection answer different questions. Collectors can buffer data. Clocks can disagree. Normalize dates and time zones before sorting and preserve the original fields. A missing event can mean it never happened, the source was disabled, the record expired or your account cannot see it.',
 flow:['Event occurs','Source logs it','Collector receives it','You query it'],
 example:'On a systemd training machine, journalctl -u systemd-journald -b --no-pager shows available entries associated with that unit in the current boot. For our fictional indexer, compare the three events below. Both clocks are UTC on the same day. The last column is receipt time.',
 prompt:'Choose an ordering. Which order explains what the operator knew, and which describes the source sequence?',
 choices:['Event time','Receipt time','Delivery delay'],
 results:['10:00:00 start\n10:00:02 read denied\n10:00:05 search empty','10:00:01 start\n10:00:06 search empty\n10:00:12 read denied','Start 1 s · denial 10 s · empty result 1 s. The denial occurred first but reached the operator after the empty result.'],
 link:'The same ideas apply outside Linux. On Windows, use a different interface to answer the same questions about identity, state and file access.'
},
{
 title:'Windows internals and PowerShell',label:'Windows',
 intro:'Windows also separates user-mode applications from kernel-mode services and drivers. A process has an identity described by an access token. A file can have an access control list with entries for individual users and groups. Linux mode digits do not translate directly into Windows access rules.',
 body:'PowerShell passes objects between commands. Get-Process returns objects with properties such as Id and ProcessName. Where-Object filters those objects and Select-Object chooses properties. This differs from a typical Bash text pipeline, where a command often has to parse columns from lines of text.',
 flow:['Get-Process','Filter objects','Select properties','Compare with trace'],
 example:'Open a sample in Notepad. Get-Process -Name notepad | Select-Object Id,ProcessName,StartTime lists matching instances when available. Compare the PID and start time with Process Explorer. A Process Monitor trace can then distinguish querying file properties, opening a handle and actually reading data.',
 prompt:'Choose a record from a separate Windows training trace. What does it establish?',
 choices:['QueryBasicInformationFile','CreateFile · SUCCESS','ReadFile · SUCCESS · 34 bytes'],
 results:['File properties were requested. The record does not show content being returned.','An open or create operation succeeded. Check the disposition and subsequent operations.','The trace reports a successful 34-byte read. It cannot establish that a person read or understood the text.'],
 link:'You can now separate permission from action, a running process from a healthy service, and an event from its arrival. Apply all three distinctions to one incident.'
},
{
 title:'Practical investigation',label:'Apply it',
 intro:'LAB01 returned an error. A colleague says a configuration change happened too late to matter because the alert arrived after the failure. Test that explanation using the supplied events.csv. Keep the Windows demonstration separate from this dataset.',
 body:'Work on a copy. Inspect the header, select LAB01 and order by EventUTC. Repeat using ReceivedUTC. Identify the modification, both restarts, the parser error, rollback and health checks. Before reading the analysis below, write down the strongest conclusion you can defend and one piece of missing evidence.',
 flow:['Preserve input','Compare clocks','Test recovery','Report limits'],
 example:'In the Bash simulator, follow the guided examples for the supplied file. In a local training shell, grep ",LAB01," events.csv | sort -t, -k1,1 orders these simple rows by occurrence. Replace -k1,1 with -k2,2 for receipt order. This shortcut relies on the fixture’s simple fields and fixed-width times.',
 prompt:'Compare the original rows. Which observation changes the interpretation?',
 choices:['Event time','Receipt time','Health checks only'],
 results:[],
 link:'Your final report should name the affected host, distinguish observed failure from estimated downtime and specify what would test the configuration hypothesis.'
}
]
const applications=[
 ['A laptop has 500 GB free on its SSD, but its 8 GB of RAM is almost full. Why might switching apps feel slow?','Inactive memory pages may have to move between RAM and slower storage. Free disk capacity and available working memory measure different resources.'],
 ['The editor opens a draft for reading but cannot save changes. What would you check first?','Check the requested operation and the error. Reading and writing require different rights. An editor that saves by replacing a file may also need permission to create entries in its parent directory.'],
 ['From /home/ari/notes, reach /home/ari/work without typing an absolute path.','cd ../work goes up to /home/ari first. Run pwd to check the destination.'],
 ['How would you keep just the first matching blue line, even when it occurs near the end of the file?','grep blue draft.txt | head -n 1 filters first. Reversing the commands tests only the first line of the whole file.'],
 ['A colleague wants to experiment with a draft. Should you give them a copy or a symbolic link?','Provide a separate regular copy. Compare it with the original after the experiment. A symbolic link can direct edits back to the original.'],
 ['The study group should read the file, but nobody outside it should have access. Which is closer, 640 or 604?','640 selects group read. In 604, the middle digit denies group access and the final digit gives other users read access. Verify group membership and directory traversal as well.'],
 ['The editor stopped responding. Is high CPU usage the only plausible reason?','It might be waiting on storage or another thread. Compare several observations of state and CPU time before drawing a conclusion.'],
 ['An indexer starts after a reboot but finds no drafts. Which checks distinguish a service issue from a data issue?','Check the running identity, resolve the configured directory and test a known saved document. Compare these with the application log. A running process alone cannot verify indexing.'],
 ['How long did the operator see an empty result before learning about the denial?','Six seconds separate receipt at 10:00:06 and 10:00:12. That interval describes the order of information reaching the operator.'],
 ['Two Notepad processes are visible. Which one actually read the sample?','Match the path, time and PID of a successful ReadFile to the process instance. A window title alone is insufficient.'],
 ['What result would weaken the idea that the edited configuration caused the failure?','Evidence that the failing service instance read a different, unchanged configuration would weaken that explanation. Check the exact file identity and deployed version before assigning cause.']
]

// Preserve existing IDs so annotations and linked chats follow their topics.
const foundationOrder=['cpu','os','paths','01','files','02','03','04','logs','05','06'].map(k=>'cyber-01-'+k)
const foundationLabs={
 0:`lscpu|Architecture: x86_64 · CPU(s): 4|Identify the processor|Four logical CPUs describe scheduling capacity. This number alone tells you neither the clock speed nor how many physical cores are present.
free -m|Mem: total 8192 · available 5100 MiB|Measure working memory|Available memory is an estimate of what new applications can use without swapping. Some memory used for caching is reclaimable.
df -h .|Filesystem /dev/vda1 · Size 64G · Avail 40G|Check persistent space|The dot selects the filesystem containing the current directory. Forty gigabytes of free storage cannot substitute directly for the working memory measured above.
printf A | wc -c|1|Count one byte|printf supplies one letter without a trailing newline. The byte count describes the encoded data rather than the memory overhead of a running editor.
printf € | wc -c|3|Measure UTF-8 bytes|The euro sign occupies three bytes in this UTF-8 environment. A character count and a byte count can disagree even for a single visible symbol.
printf € | wc -m|1|Count characters|A UTF-8 locale lets wc interpret those bytes as one character. Compare this with the previous output before reasoning about a file size.`,
 1:`uname -s|Linux|Name the kernel|The kernel name identifies the interface used by applications. Many distributions share this name while supplying different user environments.
whoami|ari|Identify the caller|The effective user is one part of an access decision. Group membership and the requested operation also matter.
ls -l draft.txt|-r--r--r-- 1 ari study 12 Jan 12 10:00 draft.txt|Inspect file metadata|The first r indicates that the owner can read. The missing w means that an ordinary owner cannot directly write under the current mode.
cat draft.txt|first draft|Read the contents|The shell starts cat. The program opens the file and transfers the bytes it reads to standard output. The resulting text is visible in the terminal.
test -w draft.txt|(no output)|Ask whether writing is permitted|The test command communicates through an exit status. It checks access without attempting to modify your draft.
echo $?|1|Read the previous status|Immediately after a false test the status is one. A successful command in between would replace that status, so capture it before doing other work.`,
 2:`pwd|/home/ari/notes|Locate the shell|A working directory gives relative names their starting point. The current directory belongs to this shell session.
ls|draft.txt|List the directory|The name is relative to the location just reported. A listing tells you what is named here without opening the file.
cd ..|(no output)|Move to the parent|The shell updates its own working directory. Successful directory changes are normally silent. Verify the destination before doing anything else.
pwd -P|/home/ari|Verify the physical path|The physical path resolves symbolic links. There are none in this small training tree, so the parent is exactly what the diagram predicts.
ls notes|draft.txt|Resolve a relative path|The same draft is now one level below the working directory. Notice that listing another folder does not change your current location.
cat /home/ari/notes/draft.txt|first draft|Use an absolute path|Starting at the filesystem root makes this reference independent of your current directory. It still requires permission to traverse the path.`,
 4:`ls|draft.txt|Inspect the starting folder|This training folder begins with a single saved file. Verify the source before preparing a destination so that similar names cannot be confused.
mkdir work|(no output)|Create a working directory|The new directory is a separate place for derived material. Its existence alone tells you nothing about whether any files were copied.
cp draft.txt work/draft.txt|(no output)|Make an independent copy|Two regular files now contain identical bytes. Future edits to the copy do not automatically change the original.
diff -u draft.txt work/draft.txt|(no output)|Compare the files|With two readable inputs, an empty comparison and exit status zero indicate equal content. Metadata such as ownership may still differ.
echo reviewed >> work/draft.txt|(no output)|Append to the copy|The shell directs the new line into the working copy. A double greater-than sign keeps the existing line and appends the new one.
cat work/draft.txt|first draft / reviewed|Verify the result|Read the working copy and then run cat draft.txt to check the original independently. You should see the extra line only in the working version.`,
 8:`head -n 1 events.csv|header|Identify the clocks|Start with the names of the columns. EventUTC and ReceivedUTC have different meanings even though both use the same time format.
grep Modified events.csv|Modified|Locate the change|The first timestamp belongs to the source. Compare it with the second to determine when the collector could have shown this event.
grep Error events.csv|Error|Locate the parser error|Read the source and host before relating messages. Two events close together in time can still belong to separate systems.
grep LAB01 events.csv | sort -t, -k1,1|event|Order by occurrence|The first column orders the source observations. The change appears before the parser error. These fixed-width times all refer to the same day.
grep LAB01 events.csv | sort -t, -k2,2|receipt|Order by collection|Changing just the sort field moves the modification after the error. Preserve both clocks when explaining why an operator could see them in reverse.
grep Monitor events.csv|Monitor|Separate health samples|A monitor observes the service at particular instants. Even a failed check followed by a successful one cannot establish the exact duration of a continuous interruption.`
}
const foundationQuestions={
 0:['Which resource holds active working data?','RAM','SSD capacity','File extension'],
 1:['Which component mediates file access?','Kernel','Terminal font','Document title'],
 2:['Which path starts at the filesystem root?','/home/ari','./home/ari','../home/ari'],
 4:['Which operation creates an independent regular copy?','cp','mv','ln -s'],
 8:['Which field tells when the collector received a record?','ReceivedUTC','EventUTC','Source']
}
function foundationRun(m,cmd,s){
 const n=m.foundation
 if(cmd==='help')return m.tasks.map(t=>t[2]).join('\n')
 const previous=s.status||0
 s.status=0
 if(cmd==='echo $?')return String(previous)
 if(n===2){
  if(cmd==='cd ..'||cmd==='cd notes'||cmd==='cd /home/ari/notes'){
   if(cmd==='cd ..'&&s.parent||cmd==='cd notes'&&!s.parent)throw Error('Stay within the practice tree.')
   s.parent=cmd==='cd ..'
   return ''
  }
  if(cmd==='pwd'||cmd==='pwd -P')return s.parent?'/home/ari':'/home/ari/notes'
  if(cmd==='ls')return s.parent?'notes  work':'draft.txt'
  if(cmd==='ls notes'&&!s.parent)throw Error('Move to /home/ari first.')
 }
 if(n===4){
  if(cmd==='ls')return s.folder?'draft.txt  work':'draft.txt'
  if(cmd==='cat draft.txt')return 'first draft'
  if(cmd==='mkdir work'){s.folder=true;return ''}
  if(cmd==='cp draft.txt work/draft.txt'){
   if(!s.folder)throw Error('Create work first.')
   s.copy=['first draft'];return ''
  }
  if(!s.copy)throw Error('Make a working copy first.')
  if(cmd==='echo reviewed >> work/draft.txt'){s.copy.push('reviewed');return ''}
  if(cmd==='cat work/draft.txt')return s.copy.join('\n')
  if(cmd==='diff -u draft.txt work/draft.txt'){
   s.status=Number(s.copy.length>1)
   return s.copy.slice(1).map(v=>'+'+v).join('\n')
  }
 }
 const k=m.tasks.findIndex(t=>t[2]===cmd)
 if(k<0)throw Error('Use help for the supported commands.')
 if(n===1&&k===4)s.status=1
 if(n===8)return linuxRun(cmd,s)
 return m.outputs[k]==='(no output)'?'':m.outputs[k]
}
function compileFoundations(){
 for(const [key,source] of Object.entries(foundationLabs)){
  const n=Number(key),topic=foundations[n],id=foundationOrder[n],i=workbookIds.length
  workbookIds.push(id)
  const [question,...choices]=foundationQuestions[n]
  const [project,report]=applications[n]
  const m=systemModules[i]={foundation:n,phase:1,title:topic.title,goal:topic.intro,flow:topic.flow,shell:'Bash',tasks:[],outputs:[],exam:[],demo:topic.label,prompt:topic.prompt,reason:topic.body,project,report,files:n===8?['events.csv']:[]}
  const text=['## '+topic.title,topic.intro,topic.body,topic.flow.join(' → '),topic.example,'## Guided practice','The terminal models a training computer. Run these six commands in order. Type help to see the supported examples. Reset restores the starting state. Your device and files stay unchanged.']
  for(const line of source.split('\n')){
   const [cmd,result,title,why]=line.replaceAll(' | ',' ¦ ').split('|')
   const command=cmd.replaceAll('¦','|')
   m.tasks.push([title,'Use the terminal to '+title.toLowerCase()+'.',command,why])
   m.outputs.push(result)
   text.push('## '+title,'Bash',labFence,command,labFence,why)
  }
  const sim={}
  text.push('## Check your terminal results', 'Compare your session with this ordered run. Parentheses indicate a command that succeeded without printing a result. Reset the simulation before repeating the entire sequence.')
  for(const task of m.tasks)text.push('Output',labFence,'$ '+task[2],foundationRun(m,task[2],sim)||'(no output)',labFence)
  text.push('## Change the conditions',topic.prompt,...topic.choices.map((choice,j)=>choice+' — '+topic.results[j]))
  m.exam.push([question,choices,0,topic.body])
  for(let k=0;k<4;k++){
   const indices=[k,k+1,k+2],pos=(n+k)%3
   indices.unshift(...indices.splice(3-pos))
   m.exam.push(['Which command would you use to '+m.tasks[k][0].toLowerCase()+'?',indices.map(j=>m.tasks[j][2]),pos,m.tasks[k][3]])
  }
  fieldRefs[i]=n===1?'https://man7.org/linux/man-pages/man2/open.2.html':'https://www.gnu.org/software/coreutils/manual/coreutils.html'
  practiceModes[i-6]=topic.choices
  text.push('## Apply what you learned',project,'## Worked answer',report,'## Next question',topic.link,'## Further reading',fieldRefs[i])
  m.answer=text.join('\n')
  cyberExercises[id]={title:topic.title,concept:topic.intro,tools:['linux'],demo:m.tasks[0][2],challenge:project,result:report,question,choices}
 }
}
function addFoundations(data){
 for(const [n,id] of foundationOrder.entries()){
  const m=systemModules[workbookIds.indexOf(id)]
  const code=cyberPad(n+1)
  const existing=data.cards.find(c=>c.id===id)
  if(existing){
   const oldTitle=id===linuxCard?linuxTitle:cyberExercises[id].title
   if(existing.t===cyberId&&existing.name==='Phase 01 · '+id.slice(-2)+' — '+oldTitle){
    existing.name='Phase 01 · '+code+' — '+(id===linuxCard?linuxTitle:foundations[n].title)
   }
   continue
  }
  if(m?.foundation===undefined)continue
  data.cards.push({id,t:cyberId,lessonPhase:'cyber-01',kind:'note',name:'Phase 01 · '+code+' — '+m.title,body:m.goal,studyAnswer:m.answer,tags:['phase01','lesson'+code]})
 }
}
function foundationIntro(c){
 const n=foundationOrder.indexOf(c.id)
 if(n<0||foundationLabs[n])return ''
 const t=foundations[n]
 if(n===10)return '<section><h3>From logs to file operations</h3><p>In the previous exercise you identified a Windows process. Now test whether it actually read a file. Compare the saved trace with the LAB01 timeline from the logging exercise. Keep the two datasets separate.</p></section>'
 return '<section class="foundationIntro"><small>'+esc(t.label)+'</small><h3>'+esc(t.title)+'</h3><p>'+esc(t.intro)+'</p><p>'+esc(t.body)+'</p><div class="labFlow">'+t.flow.map(x=>'<span>'+esc(x)+'</span>').join(' → ')+'</div><p>'+esc(t.example)+'</p></section>'
}

function foundationNext(c){
 const n=foundationOrder.indexOf(c.id)
 if(n<0||foundationLabs[n])return ''
 return '<p><strong>'+esc(foundations[n].link)+'</strong></p>'
}
