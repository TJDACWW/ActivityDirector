/* Only the authenticated, allow-listed teacher runs this controller. All writes
 * are committed with RTDB transactions. Students cannot read the authority,
 * write projections, or choose their identity. */
(function(g){
 const {execute,emptyWorkspace}=g.ADCore,{project}=g.ADProjection;
 const parse=(v,f)=>v?JSON.parse(v):f, str=JSON.stringify;
 const roomTTL=86400000, replyTTL=60000, maxInbox=60;
 const routes={join:'/api/join',recover:'/api/recover',display:'/api/screen/login',action:'/api/player/action',leave:'/api/player/leave',ping:'/api/player/state'};
 const bad=(message,status)=>Object.assign(new Error(message),{status});
 function output(live,room,t){
   live.room=room?str(room):null;live.views={};
   if(!room||room.closed||t-room.created>=roomTTL){live.door=null;live.grants=null;return;}
   live.door={code:room.code,display:room.displayCode,open:!!room.joinOpen,expires:room.created+roomTTL};
   live.grants={};
   for(const p of room.members){
     if(!p.authUid||p.expires<=t||!['pending','approved'].includes(p.status))continue;
     live.grants[p.authUid]={role:p.status==='approved'?'player':'pending',expires:p.expires};
     live.views[p.authUid]={value:str(p.status==='pending'?{status:'pending',code:room.code,name:p.name}:{status:'approved',...project(room,p.seat)}),stamp:t};
   }
   for(const uid of room.displayUids||[]){
     if(live.grants[uid])continue;
     live.grants[uid]={role:'display',expires:room.created+roomTTL};
     live.views[uid]={value:str(project(room,null,true)),stamp:t};
   }
 }
 function mutate(live, teacher, route, body, t, process=true){
   live=live||{};let room=parse(live.room,null),result={status:200,body:{ok:true}};
   if(room&&t-room.created>=roomTTL)room=null;
   const call=(id,path,method,payload)=>{const res=execute({room,workspace:emptyWorkspace()},id,path,method,payload);if(res.status<400)room=res.db.room;return res;};
   if(route)result=call(teacher,route,body===undefined?'GET':'POST',body||{});
   else if(room)call(teacher,'/api/admin/room','GET',{});
   if(process){
     live.replies=live.replies||{};live.inbox=live.inbox||{};live.rate=live.rate||{};
     for(const [uid,v] of Object.entries(live.replies))if(v.expires<=t)delete live.replies[uid];
     for(const [uid,v] of Object.entries(live.rate))if(v.until<=t)delete live.rate[uid];
     for(const [uid,q] of Object.entries(live.inbox).slice(0,maxInbox)){
       delete live.inbox[uid];if(!q||!routes[q.kind]||typeof q.id!=='string')continue;
       if(live.replies[uid]?.id===q.id)continue;
       let res;
       try{
         const last=live.rate[uid];let count=last&&last.until>t?last.count:0;
         if(q.created<t-45000||q.created>t+10000)throw bad('Request expired. Try again.',409);
         if(count>=30)throw bad('Too many requests. Wait a minute.',429);
         live.rate[uid]={count:count+1,until:last?.until||t+60000};
         // UID and role come ONLY from the rule-protected mailbox key.
         const payload=JSON.parse(q.payload);if(!payload||Array.isArray(payload)||typeof payload!=='object')throw bad('Invalid request.',400);
         if(['join','recover'].includes(q.kind))payload.code=q.secret;
         if(q.kind==='display')payload.displayCode=q.secret;
         res=call({uid,teacher:false,anonymous:true},routes[q.kind],q.kind==='ping'?'GET':'POST',payload);
       }catch(e){res={status:e.status||400,body:{error:e.status?e.message:'Invalid request.'}};}
       const data=res.status>=400?{error:res.body.error}:{ok:true};
       if(res.status<400&&res.body.recoveryCode)data.recoveryCode=res.body.recoveryCode;
       live.replies[uid]={id:q.id,status:res.status,value:str(data),expires:t+replyTTL};
     }
   }
   output(live,room,t);live.stamp=t;
   return {live,result};
 }
 function attach(database,user,isController,clock){
   const ref=database.ref('ad/live'), workspace=database.ref('ad/workspace');
   const identity={uid:user.uid,teacher:true,anonymous:false};
   let busy=false,queued=false,stopped=false,off=null,timer=null;
   // Keep the teacher workspace subscribed so subsequent transactions start with
   // the acknowledged revision rather than a discarded speculative cache.
   const keepWorkspace=()=>{};if(isController)workspace.on('value',keepWorkspace);
   const now=()=>Date.now()+clock();
   async function transact(route,body,process=true){
     let final;
     const tx=await ref.transaction(current=>{const out=mutate(current,identity,route,body,now(),process);final=out.result;return out.live;},undefined,false);
     if(!tx.committed||!final)throw new Error('Room update not acknowledged.');
     if(final.status>=400){const e=bad(final.body.error,final.status);e.data=final.body;throw e;}return final.body;
   }
   async function pump(){if(stopped)return;if(busy){queued=true;return;}busy=true;try{await transact(null,undefined,true);}catch(e){console.warn('Room controller paused:',e.code||e.message);}finally{busy=false;if(queued&&!stopped){queued=false;setTimeout(pump,100);}}}
   if(isController){
     const inbox=ref.child('inbox');const cb=s=>{if(s.exists())pump();};inbox.on('value',cb);off=()=>inbox.off('value',cb);
     timer=setInterval(pump,8000);pump();
   }
   return {stop(){stopped=true;if(off)off();if(isController)workspace.off('value',keepWorkspace);clearInterval(timer);},async request(route,body){
     if(route==='/api/whoami')return{teacher:true,secure:true};
     if(route==='/api/admin/workspace'){
       if(body===undefined)return parse((await workspace.once('value')).val(),emptyWorkspace());
       let result;const tx=await workspace.transaction(v=>{const out=execute({room:null,workspace:parse(v,emptyWorkspace())},identity,route,'POST',body);result=out;// A transaction may first see null before its local cache is populated.
       // Return the unchanged value on conflict so Firebase verifies it against the server
       // and retries with the actual current revision rather than aborting prematurely.
       if(out.status>=400)return v;return str(out.db.workspace);},undefined,false);
       if(result?.status>=400){const e=bad(result.body.error,result.status);e.data=result.body;throw e;}if(!tx.committed)throw new Error('Workspace save was not acknowledged.');return result.body;
     }
     if(!route.startsWith('/api/admin/'))throw bad('Not permitted.',403);
     if(body===undefined&&['/api/admin/room','/api/admin/seat'].includes(route)){
       const room=parse((await ref.child('room').once('value')).val(),null);
       const out=execute({room,workspace:emptyWorkspace()},identity,route,'GET',{});
       if(out.status>=400)throw bad(out.body.error,out.status);
       return out.body;
     }
     return transact(route,body,true);
   }};
 }
 g.ADAuthority={attach,mutate};
})(globalThis);
