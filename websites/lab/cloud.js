// Only public project settings belong here. Leave empty for local-only builds.
const projectUrl='https://qiweuufbztgzeyhmteee.supabase.co', publishableKey='sb_publishable_p8ihRB9aPQU98WKaQaoguA_zOZTB31O';
if(projectUrl && publishableKey) connectLibrary().catch(()=>{
 $('#storage').textContent='Cloud unavailable · local library only';
});

async function connectLibrary(){
 const initial=JSON.stringify(db);
 const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm');
 const client=createClient(projectUrl,publishableKey,{auth:{flowType:'pkce'}});
 const status=text=>$('#storage').textContent=text;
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
 if(error)throw error;
 if(!session){
   button('Sign in with Google',async()=>{
     const {error}=await client.auth.signInWithOAuth({provider:'google',
       options:{redirectTo:location.origin+location.pathname}});
     if(error)throw error;
   });
   return;
 }
 const owner=session.user.id;
 const table=()=>client.from('research_libraries');
 let revision, pending, busy=false, conflict=false;
 const retry=button('Retry sync',flush);
 retry.hidden=true;
 button('Sign out',async()=>{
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
         conflict=true;
         status('Another device saved changes. Export this copy before reloading.');
         return;
       }
       revision=data.revision;
       if(pending===library)pending=null;
     }
     status('Cloud library · saved');
   }catch{
     status('Unsaved changes · retry or export before leaving');
     retry.hidden=false;
   }finally{busy=false}
 }
 window.addEventListener('beforeunload',event=>{
   if(pending){event.preventDefault();event.returnValue=true}
 });
 window.addEventListener('online',flush);
 function activate(row){
   revision=row.revision;
   db=row.library;
   persist=value=>{pending=structuredClone(value);flush()};
   modal.close();
   go('library');
   status('Cloud library · saved');
 }
 const {data,error:loadError}=await table().select('revision,library').eq('owner',owner).maybeSingle();
 if(loadError)throw loadError;
 if(data){
   if(modal.open||JSON.stringify(db)!==initial){
     status('Local edits detected · reload to open cloud library');
     return;
   }
   return activate(data);
 }
 status('Local library · signed in');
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
}
