// Only public project settings belong here. Leave empty for local-only builds.
const projectUrl='https://qiweuufbztgzeyhmteee.supabase.co', publishableKey='sb_publishable_p8ihRB9aPQU98WKaQaoguA_zOZTB31O';
const params=new URLSearchParams(location.search);
const authFailed=params.has('error')||params.has('error_code')||/^#error=/.test(location.hash);
const callback=authFailed||params.has('code');
if(authFailed)history.replaceState(null,'',location.pathname);
function banner(text,label,action){
 $('#storage').textContent=text;
 if(label?.startsWith('Retry'))toast(text+' Open ☰ to retry.');
 const b=$('#syncAction');
 b.hidden=!label;
 b.textContent=label||'';
 b.onclick=action||null;
}
function refreshLibrary(){
 if(modal.open)return toast('Finish editing before refreshing.');
 location.reload();
}
if(projectUrl && publishableKey){
 banner('Checking your cloud library…');
 const local=$('#useLocal');
 local.onclick=()=>{
   banner('Local library only','Refresh library',refreshLibrary);
   history.replaceState(null,'',location.pathname);
   openLibrary();
 };
 setTimeout(()=>{if(libraryLoading)local.hidden=false},10000);
 connectLibrary().catch(()=>{
   if(!libraryLoading)return;
   $('#loadMessage').textContent='Couldn’t load your cloud library. Check your connection and retry, or work locally without sync.';
   $('#reloadLibrary').hidden=local.hidden=false;
 });
}else openLibrary();

async function connectLibrary(){
 const initial=JSON.stringify(db);
 const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm');
 if(!libraryLoading)return;
 const client=createClient(projectUrl,publishableKey,{auth:{flowType:'pkce'}});
 const status=text=>{
   if(/^(Close the reader|Another device|Local edits detected|Snapshot copied)/.test(text))toast(text);
   if(text==='Cloud library · saved')banner(text,'Refresh library',refreshLibrary);
   else banner(text);
 };
 function button(label,fn){
   const b=document.createElement('button');
   b.textContent=label;
   b.onclick=async()=>{
     b.disabled=true;
     try{await fn()}catch{toast('Connection failed. Please try again.')}
     finally{b.disabled=false}
   };
   $('#account').append(b);
   return b;
 }
 const {data:{session},error}=await client.auth.getSession();
 if(callback){
   const route=sessionStorage.getItem('lab-return')||'';
   sessionStorage.removeItem('lab-return');
   history.replaceState(null,'',location.pathname+((route==='#python'||/^#(phase|topic)\/[\w-]+$/.test(route))?route:''));
 }
 if(!libraryLoading)return;
 if(error&&!callback)throw error;
 if(!session){
   const signIn=button('Sign in with Google',async()=>{
     if(location.hash==='#python'||/^#(phase|topic)\/[\w-]+$/.test(location.hash))sessionStorage.setItem('lab-return',location.hash);
     else sessionStorage.removeItem('lab-return');
     const {error}=await client.auth.signInWithOAuth({provider:'google',
       options:{redirectTo:location.origin+location.pathname}});
     if(error)throw error;
   });
   banner(callback?'Sign-in did not finish. Try again in this browser using your original Google account.':'Local library only. Sign in with the same Google account to see your saved topics.');
   return openLibrary(signIn);
 }
 const owner=session.user.id;
 const table=()=>client.from('research_libraries');
 const {data,error:loadError}=await table().select('revision,library').eq('owner',owner).maybeSingle();
 if(!libraryLoading)return;
 if(loadError)throw loadError;
 let baseline, revision, pending, busy=false, conflict=false;
 const retry=button('Retry sync',flush);
 retry.hidden=true;
 const signOut=button('Sign out',async()=>{
   if(pending||busy)return toast('Export any unsynced changes before leaving. Reload to discard them.');
   const {error}=await client.auth.signOut({scope:'local'});
   if(error)throw error;
   location.reload();
 });
 client.auth.onAuthStateChange((event,current)=>{
   if(event==='SIGNED_OUT'||(current&&current.user.id!==owner))location.reload();
 });
 async function flush(){
   if(!pending||busy||conflict)return;
   busy=true;
   retry.hidden=true;
   try{
     while(pending){
       status('Saving to cloud…');
       const library=pending;
       const {data,error}=await table().update({library,revision:uid()})
         .eq('owner',owner).eq('revision',revision).select('revision').maybeSingle();
       if(error)throw error;
       if(!data){
         const latest=await table().select('revision,library').eq('owner',owner).single();
         if(latest.error)throw latest.error;
         hydrateCyber(latest.data.library);
         const merged=mergeReading(baseline,pending,latest.data.library);
         if(merged&&!modal.open){
           baseline=latest.data.library;
           revision=latest.data.revision;
           db=merged;
           pending=structuredClone(db);
           if(currentPhase&&!db.topics.some(t=>t.phases?.some(p=>p.id===currentPhase)))go('library');
           else render();
           continue;
         }
         if(merged&&modal.open){
           status('Close the reader to sync changes from another device.');
           modal.addEventListener('close',flush,{once:true});
           return;
         }
         conflict=true;
         status('Another device saved changes. Export this copy before reloading.');
         return;
       }
       baseline=library;revision=data.revision;
       if(pending===library)pending=null;
     }
     status('Cloud library · saved');
   }catch{
     status('Unsaved changes · retry or export before leaving');
     banner('Changes not saved. Retry before leaving.','Retry sync',flush);
     retry.hidden=false;
   }finally{busy=false}
 }
 window.addEventListener('beforeunload',event=>{
   if(pending){event.preventDefault();event.returnValue=true}
 });
 window.addEventListener('online',flush);
 function activate(row){
   hydrateCyber(row.library);
   baseline=structuredClone(row.library);revision=row.revision;
   db=row.library;
   persist=value=>{pending=structuredClone(value);flush()};
   persist.hasUnsavedChanges=()=>!!pending;
   modal.close();
   openLibrary();
   status('Cloud library · saved');
 }
 if(data){
   if(modal.open||JSON.stringify(db)!==initial){
     status('Local edits detected · reload to open cloud library');
     openLibrary();
     return;
   }
   return activate(data);
 }
 status('Local library · signed in');
 openLibrary();
 const upload=button('Copy library to my cloud',async()=>{
   if(!confirm('Copy this browser’s notes, source links and PDF names to your signed-in account? PDF files stay on this device.'))return;
   const snapshot=structuredClone(db);
   const current=await client.auth.getSession();
   if(current.data.session?.user.id!==owner)throw Error('Account changed');
   const {data,error}=await table().insert({library:snapshot}).select('revision,library').single();
   if(error)throw error;
   upload.remove();
   if(JSON.stringify(snapshot)!==JSON.stringify(db)||modal.open){
     status('Snapshot copied · newer changes are local. Reload to open cloud.');
   }else activate(data);
 });
 banner('No cloud library found for this account. Check your Google account before copying local examples.');
}

// Rebase only independent reading edits. Preserve concurrent changes to the same
// field for manual resolution instead of guessing which copy should win.
function mergeReading(base,local,remote){
 const result=structuredClone(remote), allowed=['opened','stage','pinned','studied','journal','clips'];
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const stripped=library=>({...library,tasks:undefined,ideas:undefined,cards:library.cards.map(c=>{
 const item={...c};for(const k of allowed)delete item[k];return item
 })});
 if(!same(stripped(base),stripped(local)))return null;
 for(const key of ['tasks','ideas']){
 const original=new Map((base[key]||[]).map(t=>[t.id,t]));
 for(const item of local[key]||[]){
   const before=original.get(item.id);
   if(same(item,before))continue;
   const items=result[key]??=[];
   const index=items.findIndex(t=>t.id===item.id);
   if(index<0&&!before)items.push(structuredClone(item));
   else if(index<0)return null;
   else if(same(items[index],before))items[index]=structuredClone(item);
   else if(!same(items[index],item))return null;
 }
 }
 const dest=new Map(result.cards.map(c=>[c.id,c]));
 for(const [i,c] of local.cards.entries()){
 const before=base.cards[i],target=dest.get(c.id);
 for(const key of allowed){
 if(same(c[key],before[key]))continue;
 if(!target||target.t!==c.t)return null;
 if(key==='opened'){target.opened=Math.max(c.opened||0,target.opened||0);continue}
 if(!same(target[key],before[key])&&!same(target[key],c[key])){
 if(key==='stage'&&c[key]==='Learning')continue;
 return null
 }
 target[key]=c[key]
 }
 }
 return result
}
