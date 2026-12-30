// The six saved cards remain the anchors for notes, PDFs and simulator state.
const investigation=[
 {
  topic:'Linux shell · files and pipelines',question:'Did the change really come after the failure?',
  lead:'At 09:04:18 the health check on LAB01 fails. A file alert reaches the collector almost a minute later. A colleague dismisses the change as too late to matter. Before agreeing, find out what each clock measures.',
  evidence:'Read the header of events.csv. EventUTC records when the source observed something. ReceivedUTC records when the collector received it. Filter to LAB01 so the successful backup on LAB02 cannot distort the story. Sort the same rows twice, changing only the clock.',
  finding:'The modification occurred at 09:03:50, 25 seconds before the parser error at 09:04:15. It took 80 seconds to arrive. The timing makes the change worth investigating, but it does not establish a cause.',
  next:'A reviewer needs the log. How can you share your findings without exposing the raw working copy?'
 },
 {
  topic:'Linux permissions · ownership and access',question:'Who could read the evidence?',
  lead:'The two clocks explain the late alert. Now the investigation itself creates a risk. Your working copy contains host names and operational details, and the reviewer only needs a timeline.',
  evidence:'Imagine a file with mode 604. The three digits describe the owner, group and other users. The final 4 grants read permission to others. A test as the owner will miss this problem because the operating system selects the owner permissions for that test.',
  finding:'A private directory and a working copy set to 600 restrict ordinary access under the basic mode model. A separate summary can go to the reviewer. These settings describe who could read the copy. They contain no history of who did.',
  next:'The original record names deploy-service. How do you connect a name to a particular running program?'
 },
 {
  topic:'Processes · identity and parentage',question:'What was actually running?',
  lead:'Permissions describe what an identity may do. A running program uses that identity to act. The name deploy-service in the log is a clue, but several instances could have used the same name.',
  evidence:'Use the shell as a controlled example. Start a short-lived child, record its process ID and parent, then watch it exit. Start the same program again. The executable stays the same while the running instance changes. Compare this with a service that restarts during an incident.',
  finding:'To distinguish two runs, collect host, process ID and start time together. Parentage can explain how a run began. It cannot tell you which file the program read or whether the restart fixed anything.',
  next:'LAB01 restarted twice. Which observations would let you distinguish the two outcomes?'
 },
 {
  topic:'Services · logs and recovery',question:'Did the restart restore service?',
  lead:'A newly started process can be alive while the application still fails. Return to the LAB01 timeline and pair each restart with the next health check on the same host.',
  evidence:'At 09:04:10 the service restarts. Five seconds later the parser reports an error. At 09:04:18 the monitor receives HTTP 503. After rollback at 09:06:00, a second restart at 09:06:15 is followed by HTTP 200 at 09:06:20.',
  finding:'The samples show failure and success 122 seconds apart. The precise duration of the interruption is unknown. To test the configuration hypothesis, you still need the deployed file and evidence that the relevant process actually read it.',
  next:'What would that missing evidence look like? Use a separate Windows example to learn how to recognize it.'
 },
 {
  topic:'Windows · PowerShell and Process Explorer',question:'Which process should you follow?',
  lead:'The LAB01 log has no file-read trace. In this separate Windows exercise you control the document and can observe the process before and after opening it. Keep these records separate from the incident timeline.',
  evidence:'Compare the PowerShell snapshot with Process Explorer. Match the host, process ID and start time. A document title can point you toward a candidate, but it can change when a different tab becomes active. An existing process may also open another document.',
  finding:'The practice snapshot points to Notepad PID 4820. It is a candidate for the next check. A visible title does not show whether any bytes were returned from demo.log.',
  next:'Which operation would distinguish reading the file contents from checking its properties?'
 },
 {
  topic:'Windows · Process Monitor and reporting',question:'How much can the evidence prove?',
  lead:'Follow the candidate process into the saved trace. Match the path and process instance first, then read the operation, result, offset and length together.',
  evidence:'PID 3100 queried metadata. PID 4820 opened demo.log and completed a successful ReadFile at offset zero for 34 bytes. Those bytes occupy positions 0 through 33. A successful open alone would have been weaker evidence.',
  finding:'The Windows trace establishes a read by a specific process. It cannot tell us what a person saw. Back on LAB01, the change preceded the failure and rollback preceded a healthy probe. The missing link is a matching read of the deployed configuration by that service instance.',
  next:'Write the handoff. Give the two LAB01 observations, one alternative explanation and the record you would request next. Keep the Windows demonstration out of the incident evidence.'
 }
]
function casePath(items){
 const steps=items.filter(c=>investigation[systemIndex(c)])
 const recent=steps.filter(c=>c.opened).sort((a,b)=>b.opened-a.opened)[0]
 const start=recent&&!recent.studied?recent:steps.find(c=>!c.studied)||steps[0]
 if(!start)return ''
 return '<section class="linuxLaunch"><div><small>LAB01 · INCIDENT INVESTIGATION</small><h2>The alert that arrived too late</h2><p>Why did the service fail, and what could prove it?</p></div>'+
   btn('followCase',recent?'Resume · '+investigation[systemIndex(start)].topic.split(' · ')[0]+' →':'Start investigating →',start.id)+'</section>'
}
function caseReading(items){
 const extra=items.filter(c=>!investigation[systemIndex(c)])
 return '<div class="caseReading">'+items.map(c=>{
  const step=investigation[systemIndex(c)]
  if(!step)return ''
  return '<section><small>'+esc(step.topic)+(c.studied?' · ✓ Studied':'')+'</small><h3>'+esc(step.question)+'</h3><p>'+esc(step.lead)+'</p><p>'+esc(step.evidence)+'</p>'+
   '<details class="caseDepth" id="reading-'+c.id+'"><summary>Read in depth · '+esc(lessonTitle(c))+'</summary>'+
   fieldReader(c,true)+'</details><p>'+esc(step.finding)+'</p><div class="row">'+btn('lesson','Open interactive lab →',c.id,'primary')+lessonTools(c)+'</div><strong>'+esc(step.next)+'</strong></section>'
 }).join('')+'</div>'+(extra.length?lessonList(extra,items):'')
}
function caseBridge(i){
 const step=investigation[i],next=investigation[i+1],id=cyberUnits[0].ids[i+1]
 if(!step)return ''
 return '<section class="caseBridge"><small>LAB01 · '+(next?'WHAT WE KNOW':'FINAL HANDOFF')+'</small><p>'+esc(step.finding)+'</p><p><strong>'+esc(step.next)+'</strong></p>'+
   (next&&by(id)?btn('lesson','Continue with '+next.topic.split(' · ')[0]+' →',id,'primary'):'<button data-start="5">Check your reasoning →</button>')+'</section>'
}
