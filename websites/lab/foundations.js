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
function foundationResult(i,n){
 if(i!==10)return foundations[i].results[n]
 const key=n===1?1:0
 return practiceCSV.filter(r=>r[2]==='LAB01'&&(n!==2||r[3]==='Monitor')).sort((a,b)=>a[key].localeCompare(b[key])).map(r=>r[key]+'  '+r[4]).join('\n')
}
function foundationPage(q,items){
 const topics=foundations.map((t,i)=>({t,i})).filter(({t})=>!q||JSON.stringify(t).toLowerCase().includes(q.toLowerCase()))
 const index=topics.map(({t,i})=>btn('jumpConcept',padded(i+1)+' · '+t.label,String(i))).join('')
 const content=topics.map(({t,i})=>`<section id="concept-${i}">
 <small>${padded(i+1)} / 11</small><h3>${esc(t.title)}</h3>
 <p>${esc(t.intro)}</p><p>${esc(t.body)}</p>
 <div class="conceptFlow">${t.flow.map(x=>'<span>'+esc(x)+'</span>').join('<b aria-hidden="true">→</b>')}</div>
 <p>${esc(t.example)}</p>
 <div class="conceptModel"><small>TRY IT · SIMULATION</small><p>${esc(t.prompt)}</p>
 <div class="row">${t.choices.map((choice,j)=>btn('tryConcept',esc(choice),i+':'+j)).join('')}</div>
 <output aria-live="polite">Choose an option to see the result.</output></div>
 ${i===10?'<details class="caseDepth"><summary>Compare your report with a worked answer</summary><p>The modification occurred at 09:03:50, 25 seconds before the parser error. The collector received it at 09:05:10, after an 80-second delay. Rollback preceded a successful check at 09:06:20. The 122 seconds between failed and healthy checks measure a sampling gap. Continuous downtime is unknown. Obtain the deployed configuration and a matching service read trace to test the cause.</p></details>':''}
 <details class="caseDepth"><summary>${esc(applications[i][0])}</summary><p>${esc(applications[i][1])}</p></details>
 <strong>${esc(t.link)}</strong>
 </section>`).join('')
 const labs=items.filter(c=>!q||matches(c,q))
 return (content?'<details class="conceptIndex"><summary>Jump to a topic · '+topics.length+'</summary><div class="row">'+index+'</div></details><div class="caseReading">'+content+'</div>':'')+
 (labs.length?'<h3>Practice labs and study PDFs</h3>'+lessonList(labs,items):'')+
 (!content&&!labs.length?'<p>No matching topics or labs.</p>':'')
}
function tryConcept(id){
 const [i,n]=id.split(':').map(Number)
 const root=document.getElementById('concept-'+i)
 root.querySelector('output').textContent=foundationResult(i,n)
 root.querySelectorAll('[data-do="tryConcept"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===id)))
}
function jumpConcept(id){
 const target=document.getElementById('concept-'+id)
 if(target){$('.conceptIndex').open=false;target.scrollIntoView({block:'start'})}
}
