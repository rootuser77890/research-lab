(() => {
 const toggle=$('#taskToggle'),panel=$('#taskPanel'),entry=$('#taskText'),rows=$('#taskRows');
 const active=$('#activeTasks'),records=$('#taskRecords'),message=$('#taskMessage');
 let archive=false,lastDB,interacted=false;
 function draw(){
   lastDB=db;
   const tasks=db.tasks||[],done=tasks.filter(t=>t.completed).sort((a,b)=>b.completed-a.completed);
   const open=tasks.filter(t=>!t.completed).reverse();
   if(!interacted&&$('#ideaPanel').inert){
     panel.inert=!open.length;
     toggle.setAttribute('aria-expanded',String(!panel.inert))
   }
   toggle.querySelector('span').textContent=open.length;
   active.textContent='To-do ('+open.length+')';
   records.textContent='Records ('+done.length+')';
   active.setAttribute('aria-pressed',String(!archive));
   records.setAttribute('aria-pressed',String(archive));
   $('#taskEntry').hidden=archive;
   rows.replaceChildren();
   for(const task of archive?done:open){
     const row=document.createElement('div');
     row.className='taskRow';
     const title=document.createElement('span');
     title.textContent=task.title;
     const control=document.createElement(archive?'button':'input');
     if(archive){
       const date=document.createElement('time');
       date.dateTime=new Date(task.completed).toISOString();
       date.textContent='Completed '+new Date(task.completed).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
       title.append(date);
       control.textContent='Restore';
       control.setAttribute('aria-label','Restore '+task.title);
       row.append(title,control)
     }else{
       control.type='checkbox';
       control.setAttribute('aria-label','Complete '+task.title);
       row.append(control,title)
     }
     control.addEventListener(archive?'click':'change',()=>{
       const pos=[...rows.children].indexOf(row);
       task.completed=archive?null:Date.now();
       save();draw();
       message.textContent=archive?'Restored to To-do.':'Completed and moved to Records.';
       const next=rows.children[pos]||rows.lastElementChild;
       if(archive){tab(false);message.textContent='Restored to To-do.';return}
       (next?.querySelector('input')||entry).focus({preventScroll:true})
     });
     rows.append(row)
   }
   if(!rows.childElementCount)rows.textContent=archive?'Completed tasks will appear here.':'No open tasks. Add one above.'
 }
 function tab(showRecords){
   archive=showRecords;message.textContent='';draw();rows.scrollTop=0
 }
 function expand(open){
   interacted=true;
   toggle.setAttribute('aria-expanded',String(open));panel.inert=!open;
   if(open){tab(false);entry.focus({preventScroll:true})}else toggle.focus()
 }
 function add(){
   const title=entry.value.trim();
   if(!title){entry.focus();message.textContent='Enter a task first.';return}
   (db.tasks??=[]).push({id:uid(),title,completed:null});
   save();entry.value='';draw();entry.focus();rows.scrollTop=0;
   message.textContent='Task added.'
 }
 toggle.onclick=()=>expand(panel.inert);
 $('#ideaToggle').addEventListener('click',()=>{interacted=true});
 $('#foldTasks').onclick=()=>expand(false);
 active.onclick=()=>tab(false);records.onclick=()=>tab(true);
 $('#addTask').onclick=add;
 panel.onkeydown=e=>{
   e.stopPropagation();
   if(e.key==='Escape')expand(false);
   if(e.target===entry&&e.key==='Enter'&&!e.isComposing){e.preventDefault();add()}
 };
 new MutationObserver(()=>{if(lastDB!==db)draw()}).observe($('#page'),{childList:true});
 draw()
})();
