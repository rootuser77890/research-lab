// Study tools share the library's existing card IDs. Reading offsets stay on this device.
function studyArt(t,color){
 const math=/mathematics/i.test(t.name);
 if(!math&&!/cybersecurity/i.test(t.name))return artwork(color);
 const lines=Array.from({length:21},(_,i)=>math?
 '<path d="M-20 '+(30+i*6)+' Q102 '+(-80+i*14)+' 170 73 T370 '+(26+i*5)+'"/>':
 '<path d="M0 '+i*8+' H'+(50+i*3)+' l30 -30 H230 l30 30 H350"/>').join('');
 return '<svg viewBox="0 0 340 145" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="340" height="145" fill="'+(math?'#352b72':'#103d48')+'"/><g stroke="'+(math?'#b8afff':'#65efce')+'" opacity=".48">'+lines+'</g><circle cx="170" cy="72" r="48" fill="'+(math?'#5742b1':'#13645d')+'" stroke="#ffffff70"/>'+(math?'<text x="170" y="84" font-family="Georgia" text-anchor="middle" fill="white" font-size="35">∫ x² dx</text>':'<path stroke="white" stroke-width="3" d="M170 40l26 11v17q0 23-26 36-26-13-26-36V51Z M159 71l8 8 15-17"/>')+'</svg>'
}
function courseCards(includeArchive=false){return db.cards.filter(c=>(c.lessonPhase||c.studyAnswer)&&(includeArchive||!cyberArchived(c.t)))}
function recentLessons(){return courseCards().filter(c=>c.opened).sort((a,b)=>b.opened-a.opened)}
function dashboard(fallback){
 const cards=courseCards(),recent=recentLessons(),c=recent[0]||cards.find(x=>!x.studied)||cards[0];
 if(!c)return fallback;
 const t=by(c.t);
 return '<div class="heading launch"><div><small>'+ (recent.length?'Continue learning':'Start learning')+' · '+esc(by(t.s).name)+'</small><h1>'+esc(lessonTitle(c))+'</h1><p>'+esc(c.name.split(' — ')[0].replace(' · ',' · Lesson '))+' · '+cards.filter(x=>x.studied).length+' of '+cards.length+' lessons studied</p></div><div class="row">'+btn('lesson',recent.length?'Resume lesson →':'Start lesson →',c.id,'primary')+btn('question','＋ New topic')+'</div></div>'+
 '<nav class="shelf">'+['Recent','Bookmarks','Notes','Review','Offline'].map(x=>btn('shelf',x,x)).join('')+'</nav>'
}
function shelf(kind){
 const items=kind==='Recent'?recentLessons().slice(0,20):courseCards(true).filter(c=>kind==='Bookmarks'?c.pinned:kind==='Notes'?c.journal||c.clips?.length:kind==='Review'?c.stage==='Review':true);
 if(kind==='Offline')return offlineShelf();
 show(kind,items.length?items.map(c=>'<div class="entry"><small>'+esc(by(c.t).name)+'</small>'+btn('lesson',esc(c.name),c.id)+(kind==='Notes'?'<p>'+esc([c.journal,...(c.clips||[])].filter(Boolean).join('\n'))+'</p>':'')+'</div>').join(''):'<p>No lessons here yet. Open a lesson to get started.</p>')
}
function offlineHTML(id){
 const t=by(id);
 const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+esc(t.name)+'</title><style>body{max-width:70ch;margin:auto;padding:20px;font:18px/1.6 system-ui;color:#173633;background:#f6faf8;overflow-wrap:anywhere}summary{cursor:pointer;padding:12px;border-bottom:1px solid #ccc}pre{white-space:pre-wrap}a{color:#166452}</style><h1>'+esc(t.name)+'</h1>'+t.phases.map((p,i)=>'<a href="#p'+i+'">'+(i+1)+'. '+esc(p.name)+'</a><br>').join('')+t.phases.map((p,i)=>'<h2 id="p'+i+'">'+esc(p.name)+'</h2>'+lessons(t,i).map(c=>'<details><summary>'+esc(lessonTitle(c))+'</summary><pre>'+esc(c.studyAnswer||c.body)+'</pre></details>').join('')+'<a href="#">Back to contents</a>').join('');
 return html
}
// Convert only unambiguous ASCII notation, leaving source text and code intact.
function typeset(text){
 return esc(text).replace(/log_([a-zA-Z0-9]+)\((\w+)\)\s*\/\s*log_\1\((\w+)\)/g,'<math><mfrac><mrow><msub><mi>log</mi><mi>$1</mi></msub><mo>(</mo><mi>$2</mi><mo>)</mo></mrow><mrow><msub><mi>log</mi><mi>$1</mi></msub><mo>(</mo><mi>$3</mi><mo>)</mo></mrow></mfrac></math>')
 .replace(/\blog_(\w+)/g,'log<sub>$1</sub>').replace(/\^(-?\d+(?:\.\d+)?|[a-zA-Z]\b|\([^()]+\))/g,'<sup>$1</sup>').replace(/sqrt\((\w+)\)/g,'√($1)')
}
function lessonContent(c){
 if(cyberExercises[c.id])return fieldReader(c)
 const math=/math/i.test(by(c.t).name);
 return (c.studyAnswer||c.body||'').split('```').map((part,i)=>{
 if(i%2)return '<pre>'+esc(part)+'</pre>';
 if(!math)return markdown(part);
 return part.split(/\n\s*\n/).map(block=>{
 if(/^(import |from \w+ import |def |print\(|>>> |\w+ = (?:math|np)\.)/m.test(block))return '<pre>'+esc(block)+'</pre>';
 return block.split('\n').map(l=>/^#+ /.test(l)?'<h3>'+esc(l.replace(/^#+ /,''))+'</h3>':'<div>'+typeset(l)+'</div>').join('')
 }).map(x=>'<section>'+x+'</section>').join('')
 }).join('')
}
function connections(c){
 const words=x=>unique(lessonTitle(x).toLowerCase().match(/[a-z]{5,}/g)||[]).filter(w=>!['using','their','study','introduction','advanced','basic','fundamentals'].includes(w));
 const keys=words(c);
 return courseCards().filter(x=>x.t!==c.t&&words(x).some(w=>keys.includes(w))).slice(0,3)
}
document.addEventListener('click',e=>{
 const menu=$('.readerMore[open]')
 if(menu&&!menu.contains(e.target))menu.open=false
})
function lessonReader(id){
 const c=by(id),t=by(c.t),phase=t.phases?.find((p,i)=>p.id===c.lessonPhase||lessons(t,i).includes(c));
 if(!phase)return toast('This lesson needs a phase.');
 const {i,items}=phaseInfo(phase.id),j=items.indexOf(c),related=connections(c);
 if(!c.opened||Date.now()-c.opened>60000||recentLessons()[0]!==c){
 c.opened=Date.now();if(!c.stage&&!c.studied)c.stage='Learning';save();render()
 }
 const step=investigation[systemIndex(c)];
 const action=(key,title)=>btn(key,title,id);
 const bar='<div class="readingBar" role="banner"><div class="readingInner">'+
   '<div class="readingTitle"></div><span>Phase '+padded(i+1)+' · '+(step?'LAB01':('Lesson '+(j+1)+' / '+items.length))+'</span></div></div>';
 const bottom='<nav class="lessonBottom" aria-label="Lesson controls"><div class="readingTools">'+
   (j?btn('lesson','← Prev',items[j-1].id):'')+
   '<details class="readerMore"><summary>More</summary><div>'+
   btn('openPhase',step?'Investigation':'All lessons',phase.id)+action('pin',c.pinned?'★ Bookmarked':'☆ Bookmark')+action('journal','Notes')+
   action('highlight','Highlight')+action('smaller','A−')+action('larger','A+')+action('width','Width')+
   lessonTools(c)+action('review',c.stage==='Review'?'Remove from review':'Review later')+
   action('studied',c.studied?'Studied · Undo':'Mark as studied')+'</div></details>'+
   (j+1<items.length?btn('lesson','Next →',items[j+1].id):btn('openPhase','Finish',phase.id))+'</div></nav>';
 show(step?step.question:lessonTitle(c),bar+'<div class="reader focus">'+
 '<div id="clipHint" role="status"></div>'+(c.summary?'<details><summary>TL;DR</summary>'+c.summary.map(x=>'<p>'+inline(x)+'</p>').join('')+'</details>':'')+
 fieldPanel(c)+'<div class="lessonBody">'+lessonContent(c)+'</div>'+fieldCheck(c)+cyberLab(c)+
 '<details class="annotations"><summary>My notes & highlights</summary><label>Personal notes<textarea id="journal">'+esc(c.journal)+'</textarea></label><div id="clips"></div></details>'+
 (related.length?'<div><small>Related in other courses</small><div class="wrap">'+related.map(x=>btn('lesson',esc(lessonTitle(x)),x.id)).join('')+'</div></div>':'')+
 '</div>'+bottom);
 const heading=$('#inside > .line');
 $('.readingTitle').append(heading.querySelector('h2'));
 $('.readingTools').prepend(heading.querySelector('button'));
 heading.remove();
 const tools=$('.readingTools');
 const more=tools.querySelector('details');
 more.onmousedown=e=>{if(e.target.closest('summary'))e.preventDefault()};
 more.onclick=e=>{if(e.target.closest('button,a')&&!e.target.closest('[data-do="smaller"],[data-do="larger"],[data-do="width"]'))more.open=false};
 for(const [key,label] of Object.entries({smaller:'Decrease text size',larger:'Increase text size',width:'Toggle reading width',highlight:'Highlight selected text'})){
   const control=tools.querySelector('[data-do="'+key+'"]');
   control.setAttribute('aria-label',label);control.title=label
 }
 const box=$('#journal');
 box.oninput=()=>{c.journal=box.value;queueStudySave()};
 drawClips(c);readerSize();
 if(systemIndex(c)>=0){mountLinux(c);modal.onscroll=null;modal.scrollTop=0;return}
 const key='offset-'+id;
 modal.scrollTop=Number(localStorage.getItem(key))||0;
 modal.onscroll=()=>{if(box.isConnected&&modal.open)localStorage.setItem(key,modal.scrollTop)};
}
let studyTimer;
function queueStudySave(){clearTimeout(studyTimer);studyTimer=setTimeout(save,650)}
function readerSize(delta=0){
 const size=Math.max(15,Math.min(28,(Number(localStorage.getItem('fontSize'))||19)+delta));
 localStorage.setItem('fontSize',size);$('.focus').style.setProperty('--reading',size+'px');$('.focus').classList.toggle('wide',localStorage.getItem('wide')==='yes')
}
function drawClips(c){
 const clips=c.clips||[];
 $('#clips').innerHTML=clips.map((x,i)=>'<blockquote>'+esc(x)+btn('unclip','Remove',c.id+':'+i)+'</blockquote>').join('');
 const body=$('.lessonBody');body.innerHTML=lessonContent(c);
 const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT),nodes=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 for(const n of nodes){
 let rest=n;
 while(rest.length){
 const clip=clips.filter(x=>x&&rest.data.includes(x)).sort((a,b)=>rest.data.indexOf(a)-rest.data.indexOf(b)||b.length-a.length)[0];
 if(!clip)break;
 const tail=rest.splitText(rest.data.indexOf(clip));rest=tail.splitText(clip.length);
 const mark=document.createElement('mark');tail.replaceWith(mark);mark.textContent=clip
 }
 }
}
function shuffle(list){
 const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a
}
function assess(id){
 const {p,items}=phaseInfo(id);
 if(items.some(c=>cyberExercises[c.id]))return cyberQuiz(p,items);
 const pool=items.map(c=>({c,text:(c.studyAnswer||c.body||'').split('\n').map(l=>l.trim()).find(l=>l.length>65&&!/^[#>|]/.test(l)&&l!==lessonTitle(c))})).filter(x=>x.text);
 if(pool.length<2)return manualScore(id);
 const numbers=logExercises(items);
 const questions=[...numbers,...shuffle(pool)].slice(0,5);
 show('Phase knowledge check','<p>'+esc(p.name)+' · '+(numbers.length?'Solve the exercises below.':'Match each excerpt to its lesson.')+' This practice score is separate from your recorded assessment.</p>'+btn('manualScore','Record an external score',id)+'<form id="quiz">'+questions.map(({c,text,answer},i)=>{
 if(answer!=null)return '<fieldset><legend>Question '+(i+1)+'</legend><label>'+esc(text)+'<input type="number" step="any" name="q'+i+'" required></label><div class="feedback"></div></fieldset>';
 const options=shuffle([c,...shuffle(pool.filter(x=>x.c!==c)).slice(0,3).map(x=>x.c)]);
 return '<fieldset><legend>Question '+(i+1)+'</legend><p>'+esc(text.replace(new RegExp(lessonTitle(c).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'ig'),'_____'))+'</p>'+options.map(x=>'<label><input required type="radio" name="q'+i+'" value="'+x.id+'"> '+esc(lessonTitle(x))+'</label>').join('')+'<div class="feedback"></div></fieldset>'
 }).join('')+'<button class="primary">Check answers</button><output></output></form>');
 const f=$('#quiz');
 f.onsubmit=e=>{
 e.preventDefault();const answers=new FormData(f);let n=0;
 questions.forEach(({c,answer},i)=>{
 const ok=answer==null?answers.get('q'+i)===c.id:+answers.get('q'+i)===answer;if(ok)n++;
 const why=questions[i].why||(c.studyAnswer||'').split('\n').find(l=>l.length>55&&l.trim()!==questions[i].text&&!l.startsWith('#'));
 all('#quiz .feedback')[i].innerHTML='<strong>'+(ok?'Correct':'Review')+' · '+esc(lessonTitle(c))+'</strong><p>'+esc(why)+'</p>'+btn('lesson','Read explanation',c.id);
 });
 p.practice=Math.round(100*n/questions.length);save();render();
 f.querySelector('output').textContent=n+' / '+questions.length+' correct · '+p.practice+'%';
 f.querySelectorAll('input,button.primary').forEach(el=>el.disabled=true)
 }
}
const studyActions={
 shelf,downloadCourse:id=>download(new Blob([offlineHTML(id)],{type:'text/html'}),by(id).name+'.html'),
 cacheCourse:id=>changeOffline(id,true),forgetCourse:id=>changeOffline(id,false),manualScore:id=>manualScore(id),
 pin:id=>{const c=by(id);c.pinned=!c.pinned;$('#inside [data-do="pin"]').textContent=c.pinned?'★ Bookmarked':'☆ Bookmark';save();render()},
 smaller:()=>readerSize(-1),larger:()=>readerSize(1),
 width:()=>{localStorage.setItem('wide',localStorage.getItem('wide')==='yes'?'no':'yes');readerSize()},
 journal:()=>{$('.annotations').open=true;$('#journal').focus()},
 highlight:id=>{
 const s=getSelection(),x=s.toString().trim(),c=by(id);
 if(!x||!$('.lessonBody').contains(s.anchorNode)||!$('.lessonBody').contains(s.focusNode))return $('#clipHint').textContent='Select a phrase in the lesson, then press Highlight selection.';
 $('#clipHint').textContent='Saved to My notes & highlights.';c.clips=unique([...(c.clips||[]),x]);drawClips(c);save();$('.annotations').open=true
 },
 unclip:key=>{const [id,i]=key.split(':'),c=by(id);c.clips.splice(+i,1);drawClips(c);save()},
 review:id=>{const c=by(id);c.stage=c.stage==='Review'?(c.studied?'Studied':'Learning'):'Review';$('#inside [data-do="review"]').textContent=c.stage==='Review'?'Remove from review':'Review later';save();render()}
}

// Short numerical exercises with exact integer answers.
function logExercises(items){
 const a=2+Math.floor(Math.random()*4),n=2+Math.floor(Math.random()*3);
 const exercises=[
 [/laws of indices/,'Find the exponent k if '+a+'² × '+a+'³ = '+a+'^k.',5,'Add the exponents because both factors have the same base. 2 + 3 = 5.'],
 [/rational and irrational/i,'Evaluate '+(a*a)+'^(1/2).',a,'The positive square root of '+(a*a)+' is '+a+'.'],
 [/definition and laws/i,'Evaluate log base '+a+' of '+a**n+'.',n,'Find the power of '+a+' that produces '+a**n+'. Here '+a+'^'+n+' = '+a**n+'.'],
 [/change of base/i,'Evaluate ln('+a**(n+1)+') / ln('+a+').',n+1,'Change of base gives the logarithm in base '+a+'. The numerator is '+(n+1)+' times the denominator.'],
 [/growth and decay/i,'A population starts at '+a+' and doubles three times. How many are there now?',8*a,'Multiply the starting value by 2 × 2 × 2.']
 ];
 return exercises.map(([pattern,text,answer,why])=>({c:items.find(x=>pattern.test(lessonTitle(x))),text,answer,why})).filter(x=>x.c)
}

const offlineKey='research-offline-v1';
const savedCourseURL=id=>new URL('saved/'+encodeURIComponent(id),location.href).href;
async function offlineShelf(){
 show('Offline reading','<p>Save a read-only copy of lesson text on this device. Anyone using this browser can read it, even after sign-out. Remove copies here on shared devices. Refresh saved courses after editing.</p><div id="offlineList"></div>');
 const box=$('#offlineList');
 let cache;
 try{if('serviceWorker' in navigator)cache=await caches.open(offlineKey)}catch{}
 const ids=db.topics.filter(t=>t.phases?.length).map(t=>t.id);
 const stored=cache?(await cache.keys()).map(k=>k.url.split('/').pop()).filter(id=>/^[\w-]+$/.test(id)):[];
 for(const id of unique([...ids,...stored])){
 const t=by(id),exists=stored.includes(id);
 box.innerHTML+='<div class="entry"><strong>'+esc(t?.name||'Previously saved course')+'</strong><div class="wrap">'+
 (t?btn('downloadCourse','Download HTML',id)+(cache?btn('cacheCourse',exists?'Refresh copy':'Save on device',id):''):'')+
 (exists?'<a href="'+esc(savedCourseURL(id))+'">Read copy</a>'+btn('forgetCourse','Remove copy',id):'')+'</div></div>'
 }
}
async function changeOffline(id,add){
 try{
 const cache=await caches.open(offlineKey),url=savedCourseURL(id);
 if(add){
 await navigator.serviceWorker.register('./offline.js');
 await navigator.serviceWorker.ready;
 const html=offlineHTML(id).replace('<h1>','<a href="../">← Research Lab</a><h1>');
 await cache.put(url,new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}}))
 }else await cache.delete(url);
 if($('#offlineList'))await offlineShelf()
 }catch{if($('#offlineList'))$('#offlineList').prepend('Storage unavailable. Try Download HTML.')}
}
