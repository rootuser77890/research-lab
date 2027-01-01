const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const uid=()=>crypto.randomUUID();
const unique=a=>[...new Set(a)];
const icons={
 infra:'M3 3H21V10H3ZM3 14H21V21H3ZM6 6H9M6 17H9',
 security:'M12 2L21 6V12Q21 18 12 22Q3 18 3 12V6ZM8 12L11 15L16 9',
 data:'M3 4H21V20H3ZM3 10H21M3 15H21M10 4V20',
 python:'M8 6L2 12l6 6M16 6l6 6-6 6M14 3l-4 18',
 library:'M3 4v16M8 4v16m5-15 4-1 4 15-4 1z', source:'M9 15l6-6M7 11l-2 2a4 4 0 0 0 6 6l2-2m4-4 2-2a4 4 0 0 0-6-6l-2 2',
 note:'M4 3h16v13l-5 5H4zM15 21v-5h5M8 8h8M8 12h5', overlap:'M15 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M21 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 canvas:'M2 3h6v6H2zM16 15h6v6h-6zM8 6q6 0 4 6t4 6',right:'M4 12h16m-6-6 6 6-6 6'
};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const palette=['#6caa91','#cd8d64','#8890c4','#d4b366','#af83ac','#669db6'];
function example(){
 const subjects=['Ecology','Astronomy','Neuroscience'].map((name,i)=>({id:'s'+i,name,color:i,sample:true}));
 const topics=[
 ['How do forests share resources?',['networks','symbiosis']],
 ['How does gravity shape galaxies?',['structure','gravity']],
 ['How do neurons exchange signals?',['networks','signals']]
 ].map(([name,tags],i)=>({id:'t'+i,s:'s'+i,name,tags,sample:true}));
 const cards=[
 {id:'a',t:'t0',kind:'source',name:'Mycorrhiza',url:'https://en.wikipedia.org/wiki/Mycorrhiza',take:'Mycorrhizae are associations between fungi and plant roots.',tags:['symbiosis']},
 {id:'b',t:'t1',kind:'source',name:'Galaxies · NASA Science',url:'https://science.nasa.gov/universe/galaxies/',take:'Gravity binds stars, gas and dust together in galaxies.',tags:['gravity']},
 {id:'c',t:'t2',kind:'source',name:'Synapse',url:'https://en.wikipedia.org/wiki/Synapse',take:'Synapses allow neurons to pass signals to other cells.',tags:['signals']},
 {id:'d',t:'t0',kind:'note',name:'Connections below ground',body:'A **fungal network** can link the roots of multiple plants. Which resources move along those links? [source:a]',summary:['Roots associate with fungi.','A network can connect different plants.','A connection alone does not establish a benefit.'],tags:['networks']},
 {id:'e',t:'t2',kind:'note',name:'A network of signals',body:'At a **synapse**, a cell can pass a signal to another cell. [source:c]\n\nCompare this with [note:d].',tags:['networks']}
 ].map(c=>({...c,sample:true}));
 const old=JSON.parse(localStorage.getItem('lab')||'{}');
 if(old.notes?.trim()){
 subjects.push({id:'old',name:'Earlier notes',color:3});
 topics.push({id:'legacy',s:'old',name:'What was I exploring?',tags:[]});
 cards.push({id:uid(),t:'legacy',kind:'note',name:'Quick notes',body:old.notes,tags:[]});
 }
 return {subjects,topics,cards,edges:[['d','e']],positions:{}};
}
let db=JSON.parse(localStorage.getItem('research-v1')||'null')||example();
hydrateCyber(db);
const by=id=>[...db.subjects,...db.topics,...db.cards].find(x=>x.id===id);
let persist=data=>localStorage.setItem('research-v1',JSON.stringify(data));
const save=()=>{clearTimeout(studyTimer);studyTimer=null;persist(db)};
const libraryCards=()=>db.cards.filter(c=>!c.phase);
const ofTopic=id=>db.cards.filter(c=>!c.phase&&c.t===id);
const tagsFor=t=>unique([...t.tags,...ofTopic(t.id).flatMap(c=>c.tags)]);
const tagsAll=()=>unique(db.topics.flatMap(tagsFor)).sort();
const shared=tag=>unique(db.topics.filter(t=>tagsFor(t).includes(tag)).map(t=>t.s)).length>1;
const readTags=s=>unique(s.toLowerCase().split(/[\s,#]+/).filter(Boolean));
const tags=a=>a.map(t=>`<button class="tag ${filter===t?'active':''}" data-tag="${esc(t)}">#${esc(t)}</button>`).join('');
const dot=s=>`<i class="dot" style="--color:${palette[s.color]}"></i>`;
const btn=(action,text,id='',cls='')=>`<button class="${cls}" data-do="${action}" data-id="${id}">${text}</button>`;
let view='library',scope='',filter='',canvas=false,selected='',timer;
function toast(text){$('#notice').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',3500)}
let currentPhase='';
function restoreRoute(){
 if(location.hash==='#infra'){go('infra','',true);return true}
 if(location.hash==='#security'){go('security','',true);return true}
 if(location.hash==='#data'){go('data','',true);return true}
 if(location.hash==='#python'){go('python','',true);return true}
 const match=/^#(phase|topic)\/([\w-]+)$/.exec(location.hash);
 if(!match)return false;
 const [,kind,id]=match;
 if(!db.topics.some(t=>kind==='topic'?t.id===id:t.phases?.some(p=>p.id===id)))return false;
 go(kind,id,true);
 return true;
}
window.addEventListener('popstate',()=>{
 if(libraryLoading)return;
 modal.close();
 if(!restoreLesson()&&!restoreRoute())go('library','',true);
});
function go(v,id='',restoring=false){
 const hash=['python','data','security','infra'].includes(v)?'#'+v:['phase','topic'].includes(v)?'#'+v+'/'+id:'';
 if(!restoring&&hash!==location.hash)history.pushState(null,'',location.pathname+location.search+hash);
 currentPhase=v==='phase'?id:'';
 if(currentPhase){id=phaseInfo(currentPhase).t.id;v='topic'}
 view=v;scope=id;filter='';canvas=false;selected='';$('#query').value='';render();window.scrollTo(0,0);
}
function artwork(i){
 const [bg,ink,sun]=[['#dceae0','#296858','#ecaa64'],['#f5e2ce','#8b4930','#e3814b'],['#e3e3f5','#535492','#9995dc']][i%3];
 let paths='';
 const line=d=>`<path d="${d}" stroke="${ink}" stroke-width=".9" fill="none"/>`;
 if(i%3===0){
 for(let j=0;j<25;j++)paths+=line(`M-5 ${105+j*3} Q85 ${15+j*6} 167 ${95+j*2} T365 ${67+j*4}`);
 for(const [x,y,size] of [[225,18,1],[259,50,.8],[203,53,.65],[54,59,.6],[279,40,.9],[310,58,.65]]){
 paths+=`<g transform="translate(${x} ${y}) scale(${size})" fill="${ink}"><path d="M0 0L-14 40-7 36-22 66-12 62-30 90-2 83-2 122H2V83L27 90 12 62 22 66 8 36 14 40Z"/></g>`;
 }
 }else if(i%3===1){
 for(let n=0;n<10;n++)paths+=`<ellipse cx="178" cy="72" rx="${54+n*15}" ry="${12+n*4}" transform="rotate(-18 178 72)" fill="none" stroke="${ink}" stroke-width=".7"/>`;
 for(let j=0;j<35;j++)paths+=`<circle cx="${(j*97)%340}" cy="${j*j*17%139}" r="${j%5?1:3}" fill="${ink}"/>`;
 paths+=`<circle cx="251" cy="30" r="13" fill="${ink}"/>`;
 }else{
 const nodes=Array.from({length:51},(_,j)=>[j*97%346,j*j*13%141]);
 for(const [x,y] of nodes){
 for(const [u,v] of nodes)if(x<u&&Math.hypot(u-x,v-y)<62)paths+=line(`M${x} ${y}L${u} ${v}`);
 paths+=`<circle cx="${x}" cy="${y}" r="${2+x%5}" fill="${ink}"/>`;
 }
 }
 return `<svg viewBox="0 0 340 145" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="340" height="145" fill="${bg}"/><circle cx="${i%3===0?117:178}" cy="${i%3===0?47:72}" r="${i%3===0?26:39}" fill="${sun}"/>${paths}</svg>`;
}
const matches=(x,q)=>[x.name,x.body,x.journal,x.clips?.join(" "),x.studyAnswer,x.take,x.url,x.file,x.channel,x.summary?.join(' '),x.tags?.join(' '),x.phases?.map(p=>p.name+' '+p.body).join(' ')].join(' ').toLowerCase().includes(q);
function chatURL(raw){
 const u=http(raw);
 if(!u||u.origin!=='https://chatgpt.com'||!/^\/(?:g\/[\w-]+\/)?c\/[\w-]+\/?$/.test(u.pathname))return '';
 return u.href;
}
function jumpURL(t,p){
 const url=chatURL(p.link||t.chat);
 if(!url||p.link)return url;
 const target=encodeURIComponent(p.anchor||p.name).replaceAll('-','%2D');
 return url.split('#')[0]+'#research-phase='+target+':~:text='+target;
}
function videoID(raw){
 const u=http(raw);
 if(!u||u.protocol!=='https:')return '';
 const host=u.hostname.replace(/^(www|m|music)\./,'');
 const id=host==='youtu.be'?u.pathname.slice(1):host==='youtube.com'?
 (u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/)?.[1]):'';
 return /^[\w-]{11}$/.test(id||'')?id:'';
}
const external=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const padded=n=>String(n).padStart(2,'0');
const lessonTitle=c=>c.name.replace(/^phase\s*\d+\s*·\s*\d+\s*—\s*/i,'');
function lessons(t,i){
 const tag='phase'+padded(i+1);
 const order=c=>foundationOrder.includes(c.id)?foundationOrder.indexOf(c.id):Number(c.tags.find(x=>/^lesson\d+$/.test(x))?.slice(6)||99999);
 return ofTopic(t.id).filter(c=>c.kind==='note'&&(c.lessonPhase?c.lessonPhase===t.phases[i].id:c.tags.includes(tag)||new RegExp('^phase 0?'+(i+1)+' ·','i').test(c.name)))
 .sort((a,b)=>order(a)-order(b)||a.name.localeCompare(b.name,undefined,{numeric:true}));
}
function phaseInfo(id){
 const t=db.topics.find(t=>t.phases?.some(p=>p.id===id));
 const i=t.phases.findIndex(p=>p.id===id);
 return {t,i,p:t.phases[i],items:lessons(t,i)};
}
function lessonChat(c){
 const url=chatURL(c.chat);
 return url?`<a href="${esc(url)}" target="_self" data-return="${c.id}" rel="noreferrer">Ask in ChatGPT</a>`:btn('attachChat','Link lesson chat',c.id);
}
function lessonTools(c,reader=false){
 return `<div class="lessonTools">${reader?btn('lesson',c.studyAnswer?'Lesson':'Reader',c.id):''}${btn('lessonPDF','Study PDF',c.id)}${lessonChat(c)}</div>`;
}
function attachChat(id){
 const c=by(id),t=by(c.t);
 const phase=t.phases.find((p,i)=>lessons(t,i).includes(c));
 form(lessonTitle(c),field('ChatGPT conversation URL','chat','',true,'url'),v=>{
   const url=chatURL(v.chat);
   if(!url)throw Error('Use the private ChatGPT conversation link for this lesson.');
   c.chat=url;
   return ()=>reopenPhase(phase.id);
 });
}
function lessonList(items,allItems=items){
 return items.length?'<div class="lessonLinks">'+items.map(c=>{
  const number=padded(allItems.indexOf(c)+1),name=lessonTitle(c);
  const status=c.stage==='Review'?'Review':c.studied?'✓ Studied':c.opened?'Learning':'Not started';
  const title=`<span class="lessonMeta">${phaseSymbol(name)} Lesson ${number}<em>${status}</em></span><b>${esc(name)}</b>`;
  return '<article class="lessonItem">'+btn('lesson',title,c.id,'lessonName')+lessonTools(c,true)+'</article>';
 }).join('')+'</div>':'<p class="hint">No lessons yet.</p>';
}
function linkLessons(id){
 const {items}=phaseInfo(id);
 form('Lesson chats',items.map(c=>field(esc(lessonTitle(c)),'chat'+c.id,c.chat,false,'url')).join(''),v=>{
   const urls=items.map(c=>v['chat'+c.id]);
   if(urls.some(u=>u&&!chatURL(u)))throw Error('Use private ChatGPT conversation links.');
   items.forEach((c,i)=>c.chat=urls[i]);
   return ()=>reopenPhase(id);
 });
}
function restoreLesson(){
 const id=history.state?.returnLesson,c=by(id);
 if(!id||!c)return false;
 const t=by(c.t),p=t?.phases?.find((x,i)=>lessons(t,i).includes(c));
 if(!p)return false;
 const reading=history.state?.reading;history.replaceState(null,"",location.pathname+location.search+"#phase/"+p.id);
 go('phase',p.id,true);
 if(reading){lessonReader(id);return true}
 const row=all('a[data-return]').find(a=>a.dataset.return===id);
 row?.scrollIntoView({block:'center'});
 row?.focus({preventScroll:true});
 return true;
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-return]');
 if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey)history.replaceState({returnLesson:a.dataset.return,reading:!!$('#inside .lessonBody')},'');
});
window.addEventListener('pageshow',e=>{if(e.persisted&&history.state?.returnLesson)history.replaceState(null,'')});
function importLessons(id){
 const {t,i,p}=phaseInfo(id);
 form('Import lessons',area('JSON array of lessons with title, answer and optional chat URL','lessons','',true),v=>{
   const list=JSON.parse(v.lessons);
   if(lessons(t,i).length)throw Error('This phase already contains lessons. Choose an empty phase to import.');
   if(!Array.isArray(list)||!list.length||list.length>99)throw Error('Provide 1 to 99 lessons.');
   const names=new Set();
   const cards=list.map((item,k)=>{
     const {title,answer,chat}=item||{};
     if(typeof title!=='string'||!title.trim()||names.has(title.trim())||typeof answer!=='string'||!answer.trim()||(chat&&!chatURL(chat)))throw Error('Check lesson '+(k+1));
     names.add(title.trim());
     const label='Phase '+padded(i+1)+' · '+padded(k+1)+' — ';
     return {id:uid(),kind:'note',t:t.id,lessonPhase:p.id,name:label+title.trim(),body:title.trim(),studyAnswer:answer.trim(),chat:chat||'',tags:['phase'+padded(i+1),'lesson'+padded(k+1)]};
   });
   db.cards.push(...cards);
   return ()=>reopenPhase(id);
 });
}
function editAnswers(id){
 const {items}=phaseInfo(id);
 form('Lesson answers',items.map(c=>area(esc(lessonTitle(c)),'answer'+c.id,c.studyAnswer)).join(''),values=>{
   const updates=items.map(c=>{
     const studyAnswer=values['answer'+c.id];
     if(studyAnswer===(c.studyAnswer||''))return {};
     return {studyAnswer,studyFile:studyAnswer?makeStudyPDF(c,studyAnswer).output('datauristring').split(',')[1]:''};
   });
   items.forEach((c,i)=>Object.assign(c,updates[i]));
   return ()=>reopenPhase(id);
 });
}
function makeStudyPDF(c,answer){
   const id=c.id;
   const t=by(c.t),i=t.phases.findIndex((p,k)=>lessons(t,k).includes(c));
   const number=lessons(t,i).indexOf(c)+1;
   const label='Phase '+padded(i+1)+' - Lesson '+padded(number);
   const {jsPDF}=window.jspdf;
   const doc=new jsPDF({unit:'pt',format:'a4',compress:true});
   const clean=s=>s.replace(/→/g,'->').replace(/[–—]/g,'-').replace(/[’‘]/g,"'").replace(/[“”]/g,'"');
   let y;
   function page(){
     doc.setFillColor('#14574e').rect(0,0,596,8,'F');
     doc.setFont('helvetica','bold').setFontSize(11).setTextColor('#14574e');
     doc.text('RESEARCH LAB     /     '+label.toUpperCase(),48,48);
     doc.text(String(doc.getNumberOfPages()),545,805,{align:'right'});
     y=90;
   }
   function write(str,size,bold=false){
     doc.setFont('helvetica',bold?'bold':'normal').setFontSize(size);
     const lines=doc.splitTextToSize(clean(str),495);
     for(const line of lines){
       if(y>765-(bold?36:0)){doc.addPage();page()}
       doc.setFont('helvetica',bold?'bold':'normal').setFontSize(size).setTextColor(bold?'#14574e':'#20363b');
       doc.text(line,48,y);y+=size*1.48;
     }
     y+=9;
   }
   doc.setProperties({title:clean(label+' - '+lessonTitle(c))});
   page();write(lessonTitle(c),22,true);
   const summary=answer?[]:(c.summary||[]).filter(s=>s.trim());
   if(summary.length){
     write('Key points',16,true);
     summary.forEach(s=>write('- '+s,13));
   }

   function diagram(block){
     const rows=block.replace(/^\n|\n$/g,'').replace(/\t/g,'    ').split('\n');
     const size=Math.min(11,470/(.6*Math.max(...rows.map(r=>r.length))),640/(1.22*rows.length));
     const height=rows.length*size*1.22+20;
     if(y+height>770){doc.addPage();page()}
     doc.setFillColor('#edf5f2').roundedRect(48,y-8,498,height,6,6,'F');
     doc.setFont('courier','normal').setFontSize(size).setTextColor('#143d38');
     rows.forEach((row,n)=>doc.text(clean(row),60,y+size+2+n*size*1.22));
     y+=height+16;
   }
   for(const [index,part] of (answer||c.body||'').split('```').entries()){
     if(index%2){diagram(part);continue}
     for(const line of part.split('\n')){
       if(!line.trim())continue;
       const heading=/^#{1,4} |^(Core idea|Worked example|Common misconception|Self-check)$/.test(line);
       write(line.replace(/^#{1,4} /,''),heading?15:12,heading);
     }
   }
   return doc;
}
function lessonPDF(id){
 const c=by(id);
 try{
   const blob=c.studyFile?new Blob([Uint8Array.from(atob(c.studyFile),s=>s.charCodeAt(0))],{type:'application/pdf'}):makeStudyPDF(c,c.studyAnswer).output('blob');
   history.replaceState({returnLesson:id,reading:!!$('#inside .lessonBody')},'');
   location.assign(URL.createObjectURL(blob));
 }catch{toast('Could not create the PDF. Check your connection and retry.')}
}
function assessmentLabel(p){
 return Number.isFinite(p.practice)?'Practice '+p.practice+'%'+(Number.isFinite(p.score)?' · External '+p.score+'%':''):Number.isFinite(p.score)?p.score+'%':p.assessing?'In progress':'No score yet';
}
function studyProgress(t){
 const groups=t.phases.map((p,i)=>lessons(t,i));
 const items=groups.flat(),done=items.filter(c=>c.studied).length;
 const scores=t.phases.filter(p=>Number.isFinite(p.score)||Number.isFinite(p.practice));
 const index=groups.findIndex(group=>group.some(c=>!c.studied));
 const i=index<0?Math.max(0,groups.findLastIndex(group=>group.length)):index;
 const p=t.phases[i];
 return `<div class="studyProgress">
 <div><strong>Lessons studied</strong><span>${done} / ${items.length}</span></div>
 <progress aria-label="Saved lessons studied" value="${done}" max="${items.length||1}"></progress>
 <div><span>Phases assessed</span><strong>${scores.length} / ${t.phases.length}</strong></div>
 <div><span>Phase ${padded(i+1)} assessment</span>${btn('assess',assessmentLabel(p)+' '+icon('right'),p.id)}</div>
 </div>`;
}
function manualScore(id){
 const {p,i}=phaseInfo(id);
 const f=form('Phase '+padded(i+1)+' assessment',`<strong>${esc(p.name)}</strong>
 <label>Status<select name="state"><option value="none">No score yet</option><option value="started">In progress</option><option value="scored">Scored</option></select></label>
 <label>Score (%)<input type="number" min="0" max="100" step="any" name="score" value="${esc(p.score??'')}"></label>
 <div class="hint">Enter your result from the phase Q&A. Selecting an unscored status clears the recorded score.</div>`,v=>{
   if(v.state==='scored'&&(!v.score||!Number.isFinite(+v.score)||+v.score<0||+v.score>100))throw Error('Enter a score from 0 to 100.');
   p.score=v.state==='scored'?+v.score:null;
   p.assessing=v.state==='started';
   if(view==='topic')return ()=>reopenPhase(id);
 });
 const {state,score}=f.elements;
 state.value=Number.isFinite(p.score)?'scored':p.assessing?'started':'none';
 state.onchange=()=>{score.disabled=state.value!=='scored';score.required=!score.disabled};
 state.onchange();
}
function phaseReader(id){
 const {p,i,items}=phaseInfo(id);
 show(p.name,`<div class="reader"><small>Phase ${padded(i+1)} · Overview</small><div>${markdown(p.body||'')}</div>${lessonList(items)}</div>`);
}
function phaseSymbol(name){
 const choices=[
  [/network|agent/i,'M9 5h6M5 9v6m14-6v6M9 19h6 M2 2h7v7H2zM15 2h7v7h-7zM2 15h7v7H2zM15 15h7v7h-7z'],
  [/linux|scripting|programming/i,'M2 4h20v16H2zM6 9l3 3-3 3m6 0h5'],
  [/crypto/i,'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2'],
  [/cloud/i,'M6 19a5 5 0 0 1 0-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8Z'],
  [/security|defense/i,'M12 2l9 4v5q0 7-9 11Q3 18 3 11V6zM8 12l3 3 5-6'],
  [/web/i,'M2 4h20v16H2zM2 9h20M6 6.5h1M9 6.5h1M7 13h10M7 16h6'],
  [/math|machine/i,'M3 3v18h18M6 15l5-6 4 3 6-8'],
  [/learning|language/i,'M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5'],
  [/computer/i,'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3']
 ];
 const path=choices.find(([pattern])=>pattern.test(name))?.[1]||'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14';
 return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
}
function study(t){
 const phases=t.phases||[];
 const rows=phases.map((p,i)=>{
   const items=lessons(t,i);
   const done=items.filter(c=>c.studied).length;
   return `<article class="card phaseCard"><a class="phaseEntry" href="#phase/${p.id}">
    <small>${phaseSymbol(p.name)} Phase ${padded(i+1)}</small>
    <strong>${esc(p.name)}</strong>
    ${items.length?`<div class="phaseMeter">${done} of ${items.length} ${items.length===1?'lesson':'lessons'} studied<progress aria-label="Lessons studied" value="${done}" max="${items.length}"></progress></div>`:'<div class="phaseMeter">Overview</div>'}
    <span>${items.length?'View lessons':'Open phase'} ${icon('right')}</span></a>
    <div class="phaseActions">${btn('assess','Assessment <b>'+assessmentLabel(p)+'</b>',p.id)}</div></article>`;
 }).join('');
 return `<section class="study"><h2>Study phases</h2><div class="phaseList">${rows}</div>${btn('phase','＋ Add phase',t.id)}${btn('outline','Import outline',t.id)}</section>`;
}
function phasePage(id,q){
 const {t,i,p,items}=phaseInfo(id);
 const videos=db.cards.filter(c=>c.t===t.id&&c.phase===id);
 const shown=q?items.filter(c=>matches(c,q)):items;

 const step=(index,label)=>t.phases[index]?btn('openPhase',label,t.phases[index].id):'';
 return `<section class="study phasePage">
    <nav>${btn('topic','← All phases',t.id)}<div>${step(i-1,'← Previous')}${step(i+1,'Next →')}</div></nav>
    <small>${esc(t.name)} · Phase ${padded(i+1)} of ${padded(t.phases.length)}</small>
    <h1>${esc(p.name)}</h1>
    ${cyberPanel(t,p)}
    <article class="card phasePanel">
    <nav><h2>${'Lessons · '+shown.length}</h2>${btn('addLesson','＋ Add lesson',p.id,'primary')}</nav>
    ${q&&!shown.length?'<p>No matching lessons.</p>':lessonList(shown,items)}
    <div class="row">
    ${items.length?btn('editAnswers','Edit lesson answers',p.id)+btn('linkLessons','Edit lesson chats',p.id):btn('importLessons','Import lessons',p.id)}
    ${btn('assess','Assessment · '+assessmentLabel(p),p.id)}
    ${btn('phase','Edit phase',p.id)}
    </div></article>
    <article class="card phasePanel"><nav><h2>YouTube videos · ${videos.length}</h2>${btn('video','＋ YouTube',p.id,'primary')}</nav>
    ${videos.map(c=>`<div class="lesson">${external(c.url,c.name)}<div class="hint">${esc(c.channel)}</div>${esc(c.take)}<p>${esc(c.body)}</p>${btn('video', 'Edit video',c.id)}</div>`).join('')}
    </article>${cyberProject(t,p)}</section>`;
}
function outline(id){
 const t=by(id);
 form('Import study phases',field('Private ChatGPT conversation URL','chat',t.chat,true,'url')+
 area('One phase per line · Title | Study notes | Exact heading in chat','list','',true),v=>{
   if(!chatURL(v.chat))throw Error('Use the private ChatGPT conversation URL.');
   const phases=v.list.split(/\r?\n/).filter(s=>s.trim()).map(line=>{
     const [name,body='',anchor='']=line.split('|').map(s=>s.trim());
     if(!name)throw Error('Each phase needs a title.');
     return {id:uid(),name,body,anchor};
   });
   const all=[...(t.phases||[]),...phases];
   if(new Set(all.map(p=>p.name.toLowerCase())).size!==all.length)throw Error('Duplicate phase title.');
   Object.assign(t,{phases:all,chat:v.chat,sample:false});
 });
}
function phaseForm(id){
 const t=db.topics.find(x=>x.id===id||x.phases?.some(p=>p.id===id));
 const p=t.phases?.find(x=>x.id===id);
 form(p?'Edit phase':'Add phase',field('Phase title','name',p?.name,true)+area('Key concepts and study questions','body',p?.body)+
 field('ChatGPT conversation URL for this topic','chat',t.chat,false,'url')+
 field('Exact phrase to find in the conversation','anchor',p?.anchor)+
 field('Optional direct ChatGPT message URL','link',p?.link,false,'url'),v=>{
   if([v.chat,v.link].some(url=>url&&!chatURL(url)))throw Error('Use a private https://chatgpt.com/c/ conversation link.');
   t.chat=v.chat;
   const x=p||{id:uid()};
   Object.assign(x,{name:v.name,body:v.body,anchor:v.anchor,link:v.link});
   if(!p)(t.phases??=[]).push(x);
   t.sample=false;
   return ()=>reopenPhase(x.id);
 });
}
function reopenPhase(id){
 go('phase',id);
}
function videoForm(id){
 const c=by(id),phase=c?.phase||id;
 const t=db.topics.find(x=>x.phases?.some(p=>p.id===phase));
 const f=form((c?'Edit video':'Add YouTube video')+' · '+t.phases.find(p=>p.id===phase).name,field('YouTube URL','url',c?.url,true,'url')+
 '<div class="hint" id="videoHint">Paste a video link to look up its title and channel, or enter them below.</div>'+
 field('Video title','name',c?.name,true)+field('Channel','channel',c?.channel)+field('One-Sentence Takeaway','take',c?.take,true)+area('Notes and timestamps','body',c?.body),v=>{
   if(!videoID(v.url))throw Error('Paste a YouTube video, Shorts or youtu.be link.');
   const x=c||{id:uid(),kind:'source',t:t.id,tags:['youtube'],phase};
   Object.assign(x,v);
   if(!c)db.cards.push(x);
   return ()=>reopenPhase(phase);
 });
 const u=f.elements.url,hint=$('#videoHint');
 let timer;
 u.oninput=()=>{
   clearTimeout(timer);
   const id=videoID(u.value.trim());
   if(!id){hint.textContent='Enter a complete YouTube video URL.';return}
   hint.textContent='Looking up video…';
   timer=setTimeout(async()=>{
     try{
       const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id),{credentials:'omit',signal:AbortSignal.timeout(6000)});
       if(!r.ok)throw Error();
       const data=await r.json();
       if(id!==videoID(u.value.trim()))return;
       for(const [key,value] of [['name',data.title],['channel',data.author_name]]){
         const input=f.elements.namedItem(key);
         if(!input.value||input.value===input.dataset.auto)input.value=input.dataset.auto=value||'';
       }
       hint.textContent='Check the title and channel before saving.';
     }catch{if(id===videoID(u.value.trim()))hint.textContent='Lookup unavailable. Enter the video details below.'}
   },350);
 };
}
function topicCard(t){
 const s=by(t.s),cards=ofTopic(t.id),n=cards.filter(c=>c.kind==='note').length;
 return `<article class="card"><button class="art" data-do="topic" data-id="${t.id}" aria-label="Open ${esc(t.name)}">${studyArt(t,s.color)}</button><div class="pad">
 <div class="meta">${dot(s)}${esc(s.name)}${t.sample?' · Example':''}</div>
 <h2>${btn('topic',esc(t.name),t.id,'plain')}</h2>
 ${t.phases?.length?studyProgress(t):'<div class="wrap">'+tags(tagsFor(t))+'</div>'}
 <div class="line">${cards.length-n} source${cards.length-n===1?'':'s'} · ${n} note${n===1?'':'s'}${btn('topic',(t.phases?.length?'View phases ':'Open ')+icon('right'),t.id)}</div></div></article>`;
}
function driveLink(value){
 const url=http(value);
 return !!url && ['drive.google.com','docs.google.com'].includes(url.hostname.toLowerCase().replace(/\.$/,''));
}
function driveFile(value){
 const url=http(value);
 if(!driveLink(value)||url.protocol!=='https:'||url.port)return false;
 return /^\/(?:file|document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/[a-zA-Z0-9_-]+(?:\/|$)/.test(url.pathname)||
   (url.pathname==='/open' && !!url.searchParams.get('id'));
}
const driveHelp='Open the file in Drive, choose Share → Copy link and keep General access set to Restricted. Enter the title yourself. This saves a link in this browser without copying the file or changing permissions.';
function fav(c){
 if(driveLink(c.url))return icon('source');
 if(!c.url||c.sample)return icon(c.kind);
 return `<img alt="" src="${esc(c.favicon||new URL(c.url).origin+'/favicon.ico')}">`;
}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.replaceWith('↗')},true);
function card(c){
 return `<article class="card"><div class="pad"><div class="meta">${fav(c)}${driveLink(c.url)?'Google Drive':c.file?'PDF':c.url?esc(new URL(c.url).hostname):c.kind==='note'?'Note':'Text source'}${btn('edit','Edit',c.id)}</div>
 <h2>${btn('read',esc(c.name),c.id,'plain')}</h2><p>${esc(c.take||c.summary?.[0]||c.body.slice(0,128).replace(/\[(note|source):.*?\]/g,''))}</p>
 <div class="wrap">${tags(c.tags)}</div><div class="line">${btn('topic',esc(by(c.t).name),c.t,'plain')}</div></div></article>`;
}
function render(){
 const q=$('#query').value.toLowerCase().trim().replace(/^#/,'');
 const active=by(scope),topic=view==='topic'?active:null,sub=topic?by(topic.s):view==='subject'?active:null;
 const nav={library:'Library',python:'Python Lab',data:'Data Lab',infra:'Infrastructure Lab',security:'Cybersecurity Lab',source:'Sources',note:'Notes',overlap:'Shared tags'};
 $('#menu').innerHTML=Object.entries(nav).map(([v,name])=>btn('go',icon(v)+name,v,view===v?'active':'')).join('');
 $('#subjects').innerHTML=db.subjects.map(s=>btn('subjectView',dot(s)+esc(s.name)+`<span>${db.topics.filter(t=>t.s===s.id&&!cyberArchived(t.id)).length}</span>`,s.id,s===sub?'active':'')).join('');
 const phase=topic?.phases?.find(p=>p.id===currentPhase);
 document.title=(phase?.name||topic?.name||'Library')+' · Research Lab';
 if(view!=='data'&&$('#dlRoot')?.id)dataLab.close()
 if(view==='python'){document.title='Python Lab · Research Lab';pythonLab.open();return}
 if($('#pythonLab')?.id)pythonLab.close()
 if(view==='infra'){document.title='Infrastructure Lab · Research Lab';infraLab.open();return}
 if(view==='security'){document.title='Cybersecurity Lab · Research Lab';securityLab.open();return}
 if(view==='data'){document.title='Data Lab · Research Lab';dataLab.open();return}
 if(phase){
  $('#page').innerHTML=phasePage(phase.id,q)
  return
 }
 let topics=db.topics.filter(t=>(topic||q||!cyberArchived(t.id))&&(!sub||sub.id===t.s)&&(!topic||topic===t)&&(!filter||tagsFor(t).includes(filter))&&(view!=='overlap'||tagsFor(t).some(shared)));
 let cards=libraryCards().filter(c=>topics.some(t=>t.id===c.t)&&(view!=='source'&&view!=='note'||c.kind===view)&&(!filter||c.tags.includes(filter)||by(c.t).tags.includes(filter))&&(!q||matches(c,q)||matches(by(c.t),q)||matches(by(by(c.t).s),q)));
 topics=topics.filter(t=>!q||matches(t,q)||matches(by(t.s),q)||cards.some(c=>c.t===t.id));
 const isTopics=!topic&&!['source','note'].includes(view);
 let title=active?.name||({library:'Research library',source:'Source cards',note:'Atomic notes',overlap:'Shared tags'})[view];
 let out=`<div class="heading"><div>${active?btn(topic?'subjectView':'go','← '+esc(topic?sub.name:'Library'),topic?sub.id:'library'):'<small>Research Lab &nbsp; / &nbsp; Workspace</small>'}<h1>${esc(title)}</h1><p>${view==='overlap'?'Explore questions connected by tags across subjects.':topic?'Collect evidence and connect your ideas.':isTopics?'Explore questions across your subjects.':view==='source'?'Links, PDFs and text with a takeaway for each.':'One idea per note, linked to its evidence.'}</p></div>
 <div class="row">${active?btn(topic?'question':'subject','Edit',active.id):''}${isTopics?btn('question','＋ New topic','','primary'):btn('new','＋ '+(view==='source'?'Source':'Note'),view==='source'?'source':'note','primary')}${topic?btn('new','＋ Source','source'):''}</div></div>`;
 if(view==='library'&&!canvas&&!filter&&!q)out=btn('go',icon('python')+' Python Lab →','python','pyEntry')+' '+btn('go',icon('data')+' Data Lab →','data','pyEntry')+' ' +btn('go',icon('infra')+' Infrastructure Lab →','infra','pyEntry')+' '+btn('go',icon('security')+' Cybersecurity Lab →','security','pyEntry')+dashboard(out);
 if(q)cards.sort((a,b)=>Number(b.name.toLowerCase().includes(q))-Number(a.name.toLowerCase().includes(q)));
 if(topic&&!canvas){
   out+=cyberPanel(topic)+study(topic);
   if(!q&&topic.phases?.length){
     const grouped=new Set(topic.phases.flatMap((p,i)=>lessons(topic,i)));
     cards=cards.filter(c=>!grouped.has(c));
   }
 }
 if(view==='overlap')out+='<div class="wrap">'+(tags(tagsAll().filter(shared))||'Use the same tag in two subjects to see connections.')+'</div>';
 if(filter)out+=btn('clear','#'+esc(filter)+' ×','','tag active');
 out+=`<div class="toolbar"><h2>${canvas?'Connected cards':isTopics?'Research topics':'Cards'} · ${canvas||!isTopics?cards.length:topics.length}</h2><div class="group">${btn('grid',icon('grid')+'Grid','',canvas?'':'active')}${btn('canvas',icon('canvas')+'Canvas','',canvas?'active':'')}</div></div>`;
 if(canvas&&cards.length)out+=board(cards);
 else if((canvas||!isTopics?cards:topics).length)out+='<div class="grid">'+(isTopics?topics.map(topicCard):cards.map(card)).join('')+'</div>';
 else if(topic?.phases?.length&&!canvas&&!q&&!filter)out+='<div class="empty">Lessons are inside each phase. Other notes and sources appear here.</div>';
 else out+='<div class="empty">No matches here. '+(q||filter?btn('clear','Clear filters'):btn('add','Add to library'))+'</div>';
 if(isTopics&&!canvas&&cards.length)out+=`<div class="toolbar"><h2>${q?'Matching cards':'From the archive'}</h2></div><div class="strip">${(q?cards:cards.slice().reverse()).slice(0,q?cards.length:6).map(c=>`<div class="row"><div class="tile ${c.kind}">${icon(c.kind)}</div>${btn('read',esc(c.name),c.id,'plain')}<span class="muted">${esc(by(by(c.t).s).name)}</span>${btn('read','View',c.id)}</div>`).join('')}</div>`;
 if(view==='library'&&db.subjects.some(s=>s.sample))out+=`<p class="hint">Starter examples are included in this library. ${btn('samples','Remove examples')}</p>`;
 if(topic?.id===cyberId&&!canvas)out+=fieldLabs();
 $('#page').innerHTML=out;
 if(canvas&&cards.length)wire(cards);
}

const modal=$('#modal');
function show(title,html){
 $('#inside').innerHTML=`<div class="line"><h2>${esc(title)}</h2>${btn('close','Close')}</div>${html}`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
const field=(label,key,value='',req=false,type='text')=>`<label>${label}<input name="${key}" type="${type}" value="${esc(value)}" ${req?'required pattern=".*\\S.*"':''}></label>`;
const area=(label,key,value='',req=false)=>`<label>${label}<textarea name="${key}" ${req?'required':''}>${esc(value)}</textarea></label>`;
const options=(items,id)=>items.map(x=>`<option value="${x.id}" ${x.id===id?'selected':''}>${esc(x.name)}</option>`).join('');
function form(title,html,submit){
 show(title,`<form>${html}<div role="alert" id="error"></div><div class="actions"><button type="button" data-do="close">Cancel</button><button class="primary">Save</button></div></form>`);
 const f=$('form');
 f.onsubmit=async e=>{
 e.preventDefault();
 const b=f.querySelector('.primary');b.disabled=true;
 try{
 const values=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,typeof v==='string'?v.trim():v]));
 if([...f.querySelectorAll('[required]')].some(i=>!i.value.trim()))throw Error('Fill in the required fields.');
 const after=await submit(values);
 save();modal.close();if(after)after();else render();
 }catch(err){$('#error').textContent=err.message;b.disabled=false}
 };
 return f;
}
function subject(id){
 const s=by(id);
 form(s?'Edit subject':'New subject',field('Subject name','name',s?.name,true),({name})=>{
 const x=s||{id:uid(),color:db.subjects.length%palette.length};
 Object.assign(x,{name,sample:false});if(!s)db.subjects.push(x);
 return ()=>go('subject',x.id);
 });
}
function question(id){
 if(!db.subjects.length)return subject();
 const t=by(id);
 form(t?'Edit topic':'New research topic',`<label>Subject<select name="s">${options(db.subjects,t?.s||scope)}</select></label>`+field('Guiding question','name',t?.name,true)+field('Tags · separate with spaces','tags',t?.tags.join(' ')),v=>{
 const x=t||{id:uid()};
 Object.assign(x,{name:v.name,s:v.s,tags:readTags(v.tags),sample:false});
 if(!t)db.topics.unshift(x);
 return ()=>go('topic',x.id);
 });
}
function pdfStore(key,file){
 return new Promise((resolve,reject)=>{
 const request=indexedDB.open('research-pdfs',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('files');
 request.onerror=()=>reject(request.error);
 request.onsuccess=()=>{
 const conn=request.result, tx=conn.transaction('files',file?'readwrite':'readonly');
 const store=tx.objectStore('files'),op=file?store.put(file,key):store.get(key);
 tx.oncomplete=()=>{resolve(op.result);conn.close()};
 tx.onabort=()=>reject(tx.error);
 };
 });
}
function http(value){
 try{const u=new URL(value);if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password)return u}catch{}
}
async function metadata(url){
 const local=location.hostname==='localhost';
 const r=await fetch(local?'/metadata?url='+encodeURIComponent(url.href):url.href,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)});
 if(!r.ok)throw Error();
 if(local)return r.json();
 const match=(await r.text()).match(/<title[^>]*>([^<]*)/i);
 return {title:match?.[1]};
}
function edit(kind,id,driveOnly=false,lessonPhase=''){
 if(!db.topics.length)return question();
 const c=by(id)||{},note=kind==='note';
 const sources=libraryCards().filter(x=>x.kind==='source'),notes=db.cards.filter(x=>x.kind==='note'&&x!==c);
 const topicId=c.t||(view==='topic'?scope:db.topics.find(t=>t.s===scope)?.id);
 const picker=`<label>Research topic<select name="t">${db.subjects.map(s=>`<optgroup label="${esc(s.name)}">${options(db.topics.filter(t=>t.s===s.id),topicId)}</optgroup>`).join('')}</select></label>`;
 const title=field('Title','name',c.name,true);
 const f=form(driveOnly?'Link a Google Drive file':(id?'Edit ':'New ')+(note?'atomic note':'source'),picker+(note?title+
 `<details ${c.summary?'open':''}><summary>TL;DR · three bullets</summary>${[0,1,2].map(i=>field('Point '+(i+1),'p'+i,c.summary?.[i])).join('')}</details>`+
 area('Markdown note','body',c.body,true)+
 `<div class="hint">Use **bold**, *italic*, ## headings, - lists and &gt; quotes. Insert a reference at the cursor.</div>
 <div class="row"><label>Quote source<select id="cite"><option value="">Choose source</option>${options(sources)}</select></label>
 <label>Link note<select id="link"><option value="">Choose note</option>${options(notes)}</select></label></div>
 <label>Quoted words (optional)<input id="quote"></label><div class="wrap"><button type="button" id="insert">Insert citation</button><button type="button" id="reference">Insert note link</button></div>`:
 (driveOnly?'<a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener noreferrer">Open My Drive ↗</a>':'')+
 field(driveOnly?'Google Drive file link':'Source URL or Google Drive link','url',c.url,driveOnly,'url')+
 `<div class="hint" id="lookup">${driveOnly||driveLink(c.url)?driveHelp:'Paste a public URL for a title lookup, a Google Drive file link, or add text or a PDF.'}</div>`+title+
 (driveOnly?'':`<label>Attach local PDF ${esc(c.file)}<input name="pdf" type="file" accept=".pdf,application/pdf"></label>`)+
 area('Source text','body',c.body)+field('One-Sentence Takeaway *','take',c.take,true))+
 field('Tags · #concept #method','tags',c.tags?.join(' ')),async v=>{
 const x={id:c.id||uid(),kind,t:v.t,name:v.name,tags:readTags(v.tags),body:v.body};
 if(lessonPhase){
   if(!by(v.t).phases?.some(p=>p.id===lessonPhase))throw Error('Choose the original topic for this lesson.');
   x.lessonPhase=lessonPhase;
 }
 if(note){
 const points=[v.p0,v.p1,v.p2].filter(Boolean);
 if(points.length&&points.length!==3){f.querySelector('details').open=true;throw Error('Complete all three summary points or leave them all blank.')}
 if(points.length)x.summary=points;
 }else{
 if((driveOnly||driveLink(v.url))&&!driveFile(v.url))throw Error('Use an HTTPS Google Drive file link from Share → Copy link, not a folder.');
 if(videoID(v.url)&&by(v.t)?.phases?.length){
   const phase=by(v.t).phases.find(p=>p.id===currentPhase);
   if(!phase)throw Error('Open the relevant phase and use + YouTube to save this video there.');
   x.phase=phase.id;
 }
 if(v.url&&!http(v.url))throw Error('Use an HTTP or HTTPS link.');
 if(!v.url&&!v.body&&!v.pdf?.size&&!c.file)throw Error('Add a link, text or PDF.');
 if(!v.take)throw Error('Write a one-sentence takeaway first.');
 Object.assign(x,{url:v.url,take:v.take,file:c.file,favicon:f.dataset.url===v.url?f.dataset.icon:c.url===v.url?c.favicon:undefined});
 if(v.pdf?.size){
 if(!(await v.pdf.slice(0,5).text()).startsWith('%PDF-'))throw Error('Choose a valid PDF.');
 await pdfStore(x.id,v.pdf);x.file=v.pdf.name;
 }
 }
 if(id)Object.assign(c,{summary:undefined,sample:false},x);else db.cards.push(x);
 return ()=>{if(x.phase)return reopenPhase(x.phase);if(lessonPhase)return reopenPhase(lessonPhase);go('topic',x.t);read(x.id)};
 });
 if(note){
 const insert=(select,type)=>{
 const target=$(select).value;
 if(!target){$('#error').textContent='Select a saved '+type+' first.';return}
 const q=type==='source'?$('#quote').value.trim():'';
 const input=f.elements.body;
 input.setRangeText((q?'“'+q+'” ':'')+'['+type+':'+target+']',input.selectionStart,input.selectionEnd,'end');
 input.focus();$('#quote').value='';$('#error').textContent='';
 };
 $('#insert').onclick=()=>insert('#cite','source');
 $('#reference').onclick=()=>insert('#link','note');
 }else{
 const u=f.elements.url,n=f.elements.namedItem('name'),hint=$('#lookup');
 let last='',delay;
 u.oninput=()=>{
 clearTimeout(delay);
 const raw=u.value.trim(),url=http(raw);
 if(!url){hint.textContent=driveOnly?driveHelp:"Enter a full URL or leave blank for text or a local PDF.";return;}
 if(driveOnly||driveLink(raw)){
   if(n.value===last)n.value=last="";
   hint.textContent=driveFile(raw)?driveHelp:"Choose a Google Drive file and paste its HTTPS sharing link.";
   return;
 }
 const auto=value=>{if(!n.value||n.value===last)n.value=last=value};
 auto(url.hostname);
 f.dataset.icon=url.origin+'/favicon.ico';f.dataset.url=raw;
 hint.textContent='Looking up title…';
 delay=setTimeout(async()=>{
 let data={};try{data=await metadata(url)}catch{}
 if(u.value.trim()!==raw||!f.isConnected)return;
 if(data.title)auto(data.title);
 const ico=http(data.icon);
 if(ico&&ico.hostname===url.hostname)f.dataset.icon=ico.href;
 hint.innerHTML=`<img width="16" height="16" alt="" src="${esc(f.dataset.icon)}"> ${data.title?'Title found. Edit it if needed.':'Title unavailable. You can edit the suggested title.'}`;
 },450);
 };
 if(f.elements.pdf)f.elements.pdf.onchange=()=>{if(!n.value)n.value=f.elements.pdf.files[0]?.name||''};
 }
}
function inline(text){
 return esc(text).replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\[(note|source):([\w-]+)\]/g,(_,type,id)=>by(id)?.phase?btn('openPhase','View phase',by(id).phase):by(id)?.kind===type?btn('read',(type==='source'?'[↗ ':'↪ ')+esc(by(id).name)+(type==='source'?']':''),id):'[missing reference]');
}
function markdown(text){
 return text.split('\n').map(l=>l.startsWith('> ')?'<blockquote>'+inline(l.slice(2))+'</blockquote>':/^#{1,4} /.test(l)?'<h3>'+inline(l.replace(/^#+ /,''))+'</h3>':l.startsWith('- ')?'<li>'+inline(l.slice(2))+'</li>':l?'<p>'+inline(l)+'</p>':'<br>').join('');
}
function read(id){
 const c=by(id);
 if((c.lessonPhase||c.studyAnswer)&&by(c.t)?.phases?.length)return lessonReader(id);
 if(c.phase){modal.close();return reopenPhase(c.phase)}
 const related=libraryCards().filter(x=>x!==c&&(x.body?.includes(':'+id+']')||db.edges.some(e=>e.includes(x.id)&&e.includes(id))));
 show(c.name,`<div class="reader">
 ${c.summary?'<details open><summary>TL;DR</summary><ul>'+c.summary.map(p=>'<li>'+inline(p)+'</li>').join('')+'</ul></details>':''}
 <div class="meta">${btn('topic',esc(by(c.t).name),c.t)}</div>
 ${c.take?'<div><small>One-Sentence Takeaway</small><p>'+esc(c.take)+'</p></div>':''}
 ${c.url?`<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${driveLink(c.url)?"Open in Google Drive":"Open "+esc(new URL(c.url).hostname)} ↗</a>`:''}
 ${c.file?btn('pdf','Download PDF · '+esc(c.file),id):''}
 <div>${markdown(c.body||'')}</div><div class="wrap">${tags(c.tags)}</div>
 ${related.length?'<small>Linked cards</small>'+related.map(x=>btn('read',esc(x.name),x.id)).join(''):''}
 <div class="actions">${btn('edit','Edit card',id)}${btn('close','Done')}</div></div>`);
}

function position(c){
 const i=db.cards.indexOf(c);
 return db.positions[c.id]||[24+i%3*264,24+Math.floor(i/3)*180];
}
function board(cards){
 const coords=cards.map(position);
 return `<p id="guide">Drag a card by its handle. Choose Connect on two cards to add or remove a line.</p>
 <div class="board"><div id="surface" style="width:${Math.max(800,...coords.map(p=>p[0]+260))}px;height:${Math.max(510,...coords.map(p=>p[1]+180))}px"><svg></svg>${cards.map(c=>{
 const [x,y]=position(c);
 return `<div class="node ${selected===c.id?'selected':''}" data-node="${c.id}" style="left:${x}px;top:${y}px"><div class="handle">⠿ ${c.kind} ${dot(by(by(c.t).s))}</div>${btn('read',esc(c.name),c.id,'plain')}${btn('connect',selected===c.id?'Cancel':'Connect',c.id,'connect')}</div>`;
 }).join('')}</div></div>`;
}
function lines(){
 const nodes=all('.node'),ids=nodes.map(n=>n.dataset.node);
 const edges=db.edges.concat(db.cards.flatMap(c=>Array.from((c.body||'').matchAll(/\[(?:source|note):([\w-]+)\]/g),m=>[c.id,m[1],true])));
 $('#surface svg').innerHTML=edges.filter(([a,b])=>ids.includes(a)&&ids.includes(b)).map(([a,b,ref])=>{
 const [u,v]=[a,b].map(id=>nodes[ids.indexOf(id)]);
 return `<line x1="${u.offsetLeft+108}" y1="${u.offsetTop+63}" x2="${v.offsetLeft+108}" y2="${v.offsetTop+63}" ${ref?'stroke-dasharray="5 6"':''}/>`;
 }).join('');
}
function wire(){
 lines();
 all('.handle').forEach(h=>{
 const n=h.parentNode;
 h.onpointerdown=e=>{
 h.setPointerCapture(e.pointerId);
 const dx=e.clientX-n.offsetLeft,dy=e.clientY-n.offsetTop;
 h.onpointermove=p=>{
 const x=Math.min(Math.max(0,p.clientX-dx),n.parentNode.clientWidth-n.offsetWidth);
 const y=Math.min(Math.max(0,p.clientY-dy),n.parentNode.clientHeight-n.offsetHeight);
 db.positions[n.dataset.node]=[x,y];n.style.left=x+'px';n.style.top=y+'px';lines();
 };
 h.onlostpointercapture=()=>{h.onpointermove=null;save()};
 };
 });
}
function connect(id){
 if(selected&&selected!==id){
 const index=db.edges.findIndex(e=>e.includes(id)&&e.includes(selected));
 if(index<0)db.edges.push([selected,id]);else db.edges.splice(index,1);
 save();lines();selected='';
 }else selected=selected?'':id;
 all('.node').forEach(n=>{
 const on=n.dataset.node===selected;n.classList.toggle('selected',on);
 n.querySelector('.connect').textContent=on?'Cancel':'Connect';
 });
 $('#guide').textContent=selected?'Choose Connect on another card.':'Solid lines are connections. Dashed lines are inline references.';
}
function download(file,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(file);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
function syncThemeButton(){
 const dark=document.documentElement.dataset.theme==='dark';
 $('#theme').setAttribute('aria-pressed',String(dark));
 $('#theme').title=dark?'Switch to light mode':'Switch to dark mode';
}
syncThemeButton();
const actions={...studyActions,cyberKit,
 theme:()=>{
   const root=document.documentElement;
   root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
   localStorage.setItem('research-theme',root.dataset.theme);
   syncThemeButton();
 },
 menu:()=>setNavigation(true),
 closeNav:()=>setNavigation(false),
 close:()=>modal.close(),go:v=>go(v),subjectView:id=>go('subject',id),topic:id=>go('topic',id),
 subject,question,read,connect,
 drive:()=>edit('source',null,true),
 openPhase:id=>{modal.close();reopenPhase(id)},phase:phaseForm,video:videoForm,outline,
 linkLessons,lessonPDF,attachChat,editAnswers,importLessons,
 assess,studied:id=>{
   const c=by(id);
   c.studied=!c.studied; c.stage=c.studied?"Studied":"Learning";
   save();
   $('#inside [data-do="review"]').textContent='Review later';
   $('#inside [data-do="studied"]').textContent=c.studied?'Studied · Undo':'Mark as studied';
   render();
 },

 lesson:lessonReader,phaseReader,addLesson:id=>edit('note',null,false,id),
 new:kind=>edit(kind),edit:id=>by(id).phase?videoForm(id):edit(by(id).kind,id),
 grid:()=>{canvas=false;selected='';render()},canvas:()=>{canvas=true;render()},
 clear:()=>{filter='';$('#query').value='';render()},
 dive:()=>{const cards=libraryCards().filter(c=>c.kind==='note'||c.url);if(cards.length)read(cards[Math.floor(Math.random()*cards.length)].id);else toast('Save a note or link first.')},
 add:()=>show('Add to library',`<div class="choices">${btn('subject','＋ Subject')}${btn('question','＋ Research topic')}${btn('drive','＋ Google Drive file')}${btn('new','＋ Source · link, text or PDF','source')}${btn('new','＋ Atomic note','note')}</div>`),
 pdf:async id=>{const file=await pdfStore(id);if(file)download(file,by(id).file);else $('#inside').append('PDF unavailable in this browser.')},
 backup:()=>{download(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}),'research-library.json');toast('Export includes Drive links. Store it privately. Local PDF files are separate.')},
 samples:()=>show('Remove starter examples?',`<p>Edited cards and their parent topics will stay. References from your notes will be preserved.</p><div class="actions">${btn('close','Cancel')}${btn('remove','Remove examples','','primary')}</div>`),
 remove:()=>{
 const keep=new Set(db.cards.filter(c=>!c.sample).map(c=>c.id));
 for(const id of keep)for(const edge of db.edges)if(edge.includes(id))edge.forEach(other=>keep.add(other));
 for(const id of keep)for(const m of (by(id).body||'').matchAll(/\[(?:source|note):([\w-]+)\]/g))if(by(m[1]))keep.add(m[1]);
 db.cards=db.cards.filter(c=>keep.has(c.id));
 db.edges=db.edges.filter(e=>e.every(id=>keep.has(id)));
 db.topics=db.topics.filter(t=>!t.sample||ofTopic(t.id).length);
 db.subjects=db.subjects.filter(s=>!s.sample||db.topics.some(t=>t.s===s.id));
 for(const item of [...db.subjects,...db.topics,...db.cards])item.sample=false;
 save();modal.close();go('library');
 }
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(document.body.classList.contains('open')&&!e.target.closest('aside')){setNavigation(false);return}
 if(!b)return;
 if(b.closest('aside'))setNavigation(false);
 if(b.dataset.tag!==undefined){
 modal.close();const tag=b.dataset.tag;
 if(view!=='overlap'){const previous=filter;go('library');filter=previous}
 filter=filter===tag?'':tag;render();window.scrollTo(0,0);return;
 }
 if(b.dataset.do){
 if(['topic','subjectView','go'].includes(b.dataset.do))modal.close();
 actions[b.dataset.do](b.dataset.id||'');
 }
});
$('#query').oninput=()=>{selected='';render()};
function setNavigation(open){
 document.body.classList.toggle('open',open);
 $('#mobile').setAttribute('aria-expanded',String(open));
 $('main').inert=open;
 $(open?'#navClose':'#mobile').focus({preventScroll:true});
}
document.addEventListener('keydown',e=>{
 if(document.body.classList.contains('open')){
   if(e.key==='Escape')setNavigation(false);
   return;
 }
 if(e.key==='Escape')document.body.classList.remove('open');
 if(e.key==='/'&&!['python','data','security','infra'].includes(view)&&!modal.open&&e.target!==$('#query')){e.preventDefault();$('#query').focus()}
});
modal.addEventListener('close',()=>{if(studyTimer){save();render()}});
window.addEventListener('pagehide',()=>{if(studyTimer)save()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&studyTimer)save()});
document.addEventListener('mousedown',e=>{if(e.target.closest('[data-do="highlight"]'))e.preventDefault()});
let libraryLoading=true;
function openLibrary(signIn){
 libraryLoading=false;
 $('header').inert=false;
 if(restoreLesson()||restoreRoute())return;
 go('library','',true);
 if(/^#(phase|topic)\/[\w-]+$/.test(location.hash)){
   $('#page').innerHTML='<section class="card"><p role="status">'+
     (signIn?'Sign in to open this page from your cloud library.':'This page isn’t in the current library.')+
     '</p><button id="openHome">Open library</button></section>';
   $('#openHome').onclick=()=>go('library');
   if(signIn){
     const login=document.createElement('button');
     login.className='primary';
     login.textContent=signIn.textContent;
     login.onclick=()=>signIn.click();
     $('#openHome').before(login);
   }
 }
}
