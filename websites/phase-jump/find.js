// Only act on explicit Research Lab fragments. No network or storage access.
(()=>{
 const hash=location.hash.match(/^#research-phase=([^:]+)/);
 if(!hash)return;
 let heading;
 try{heading=decodeURIComponent(hash[1]).trim()}catch{return}
 if(!heading||heading.length>350)return;
 const page=location.href;
 const norm=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
 let tick=0,stable=0;
 const stop=()=>clearInterval(timer);
 const timer=setInterval(()=>{
   if(location.href!==page||++tick>90)return stop();
   const titles=[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')];
   const target=titles.find(el=>norm(el.innerText)===norm(heading));
   if(target){
     const top=target.getBoundingClientRect().top;
     if(top<65||top>innerHeight*.65){
       target.scrollIntoView({block:'center',behavior:'instant'});
       stable=0;
     }else if(++stable>=3){
       target.animate([{backgroundColor:'#dbab4277'},{backgroundColor:'transparent'}],3000);
       stop();
     }
     return;
   }
   if(tick<5)return;
   stable=0;
   for(const title of titles.slice().reverse()){
     let container=title.parentElement;
     while(container){
       if(container.clientHeight>innerHeight*.4&&container.scrollHeight>container.clientHeight+100&&
           /auto|scroll/.test(getComputedStyle(container).overflowY)){
         container.scrollBy({top:-innerHeight*3,behavior:'instant'});
         return;
       }
       container=container.parentElement;
     }
   }
 },400);
 for(const event of ['wheel','touchstart','keydown','pointerdown'])window.addEventListener(event,stop,{once:true,passive:true});
})();
