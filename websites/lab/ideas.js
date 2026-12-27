(() => {
 const panel=$('#ideaPanel'),toggle=$('#ideaToggle'),input=$('#ideaText'),rows=$('#ideaRows');
 const submit=$('#saveIdea'),cancel=$('#cancelIdea'),notice=$('#ideaMessage');
 let editing=null,lastDB;
 function editor(idea=null){
   editing=idea;
   input.value=idea?.text||'';
   $('#ideaHeading').textContent=idea?'Edit idea':'New idea';
   submit.textContent=idea?'Save changes':'Save idea';
   cancel.hidden=!idea;
   notice.textContent='';
   input.focus({preventScroll:true})
 }
 function draw(){
   lastDB=db;
   const ideas=[...(db.ideas||[])].sort((a,b)=>b.updated-a.updated);
   $('#ideaCount').textContent='Saved ideas · '+ideas.length;
   rows.replaceChildren();
   for(const idea of ideas){
     const row=document.createElement('article'),body=document.createElement('div');
     const time=document.createElement('time'),text=document.createElement('p'),edit=document.createElement('button');
     time.dateTime=new Date(idea.updated).toISOString();
     time.textContent=new Date(idea.updated).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
     text.textContent=idea.text;
     edit.textContent='Edit';
     edit.onclick=()=>{
       if(input.value.trim()&&input.value!==editing?.text){
         notice.textContent='Save your current idea first.';input.focus();return
       }
       editor(idea);input.scrollIntoView({block:'nearest'})
     };
     body.append(time,text);row.append(body,edit);rows.append(row)
   }
   if(!ideas.length)rows.textContent='Your saved ideas will appear here.'
 }
 function expand(open){
   if(open&&!$('#taskPanel').inert)$('#taskToggle').click();
   panel.inert=!open;toggle.setAttribute('aria-expanded',String(open));
   if(open){draw();input.focus({preventScroll:true})}else toggle.focus()
 }
 toggle.onclick=()=>expand(panel.inert);
 $('#foldIdeas').onclick=()=>expand(false);
 $('#taskToggle').addEventListener('click',()=>{
   if(!panel.inert){panel.inert=true;toggle.setAttribute('aria-expanded','false')}
 });
 cancel.onclick=()=>editor();
 submit.onclick=()=>{
   const text=input.value.trim();
   if(!text){notice.textContent='Write an idea first.';input.focus();return}
   const ideas=db.ideas??=[];
   const existing=editing&&ideas.find(x=>x.id===editing.id);
   const update=existing&&existing.text===editing.text;
   const changed=editing&&!update;
   if(update)Object.assign(existing,{text,updated:Date.now()});
   else ideas.push({id:uid(),text,updated:Date.now()});
   save();editor();draw();rows.scrollTop=0;
   notice.textContent=changed?'Original changed. Added as a separate idea.':update?'Idea updated.':'Idea added.'
 };
 panel.onkeydown=e=>{
   e.stopPropagation();
   if(e.key==='Escape')expand(false);
   if(e.target===input&&(e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();submit.click()}
 };
 new MutationObserver(()=>{if(lastDB!==db)draw()}).observe($('#page'),{childList:true});
 draw()
})();
