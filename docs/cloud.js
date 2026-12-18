/* Spark-only Firebase Auth & Realtime Database transport. */
(()=>{'use strict';
 const c=window.AD_FIREBASE_CONFIG.firebase,file=location.pathname.split('/').pop()||'index.html';
 const role=file==='player.html'?'player':file==='screen.html'?'display':'teacher';
 const bad=(message,status)=>Object.assign(new Error(message),status?{status}:{});
 let app,auth,db,ready,connected=false,offset=0,controller,signing,watchFn,viewRef,viewCb,view=null,viewKnown=false,lastPing=0,sendQueue=Promise.resolve();
 const configured=!!(window.firebase&&c.databaseURL);
 const joinUrl=code=>new URL('player.html'+(code?'?code='+encodeURIComponent(code):''),location.href).href;
 const now=()=>Date.now()+offset;
 function init(){if(!configured)throw bad('Firebase configuration missing.');if(!app){
    app=firebase.initializeApp(c,'activity-director-'+role);auth=app.auth();db=app.database();
    db.ref('.info/connected').on('value',s=>{connected=s.val()===true;if(connected)watchFn?.();});
    db.ref('.info/serverTimeOffset').on('value',s=>{offset=s.val()||0;});
    ready=auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).then(()=>new Promise((resolve,reject)=>{let off=auth.onAuthStateChanged(u=>{off();resolve(u);},reject);}));
 }return ready;}
 function owner(u){return !!u&&!u.isAnonymous&&u.providerData.some(p=>p.providerId==='github.com'&&String(p.uid)===window.AD_FIREBASE_CONFIG.ownerGitHubId);}
 async function ensure(create=false){await init();if(!auth.currentUser&&create&&role!=='teacher'){signing=signing||auth.signInAnonymously().finally(()=>signing=null);await signing;}const u=auth.currentUser;if(!u)throw bad(role==='teacher'?'Teacher sign-in required.':'Join the room first.',401);if(role==='teacher'?!owner(u):!u.isAnonymous)throw bad('This account is not permitted in this interface.',403);return u;}
 function pauseWatch(){if(viewRef&&viewCb)viewRef.off('value',viewCb);viewRef=null;viewCb=null;view=null;viewKnown=false;}
 function watch(fn){watchFn=fn;}
 function listen(u){
   if(viewRef)return;viewRef=db.ref('ad/live/views/'+u.uid);viewCb=s=>{view=s.val();viewKnown=true;watchFn?.();};
   viewRef.on('value',viewCb,()=>{view=null;viewKnown=true;watchFn?.();});
 }
 async function waitConnected(){if(connected)return;await new Promise((resolve,reject)=>{const r=db.ref('.info/connected');let t;const cb=s=>{if(s.val()){clearTimeout(t);r.off('value',cb);resolve();}};t=setTimeout(()=>{r.off('value',cb);reject(bad('Not connected to Firebase.'));},6000);r.on('value',cb);});}
 async function signOut(){pauseWatch();controller?.stop();controller=null;if(auth)await auth.signOut();}
 async function teacherLogin(){await init();await auth.signInWithPopup(new firebase.auth.GithubAuthProvider());if(!owner(auth.currentUser)){await signOut();throw bad('This GitHub account is not authorised.',403);}return{teacher:true};}
 async function current(u){listen(u);await waitConnected();if(!viewKnown){const s=await db.ref('ad/live/views/'+u.uid).once('value');view=s.val();viewKnown=true;}if(!view)throw bad('Room access ended. Join or recover your seat.',401);if(now()-view.stamp>26000)throw bad('Teacher launcher is offline. Waiting for reconnection.');return JSON.parse(view.value);}
 const kinds={'/api/join':'join','/api/recover':'recover','/api/screen/login':'display','/api/player/action':'action','/api/player/leave':'leave','/api/player/state':'ping'};
 function submit(u,url,data){const task=sendQueue.then(()=>sendRequest(u,url,data));sendQueue=task.catch(()=>{});return task;}
 async function sendRequest(u,url,data){
   await waitConnected();listen(u);
   const kind=kinds[url],id=data?.requestId||crypto.randomUUID(),secret=kind==='display'?String(data.displayCode||'').trim():['join','recover'].includes(kind)?String(data.code||'').trim().toUpperCase():'';
   const inbox=db.ref('ad/live/inbox/'+u.uid),response=db.ref('ad/live/replies/'+u.uid);
   const old=(await response.once('value')).val();if(old?.id===id&&old.expires>now())return decode(old);
   const payload=JSON.stringify(data||{});if(payload.length>2500)throw bad('Request too large.',400);
   const result=new Promise((resolve,reject)=>{let timer;const cleanup=()=>{clearTimeout(timer);response.off('value',cb);};const cb=s=>{const v=s.val();if(v?.id===id){cleanup();try{resolve(decode(v));}catch(e){reject(e);}}};timer=setTimeout(()=>{cleanup();reject(bad('Teacher launcher is not responding. Try again.'));},16000);response.on('value',cb,e=>{cleanup();reject(e);});
     inbox.set({id,kind,secret,payload,created:firebase.database.ServerValue.TIMESTAMP}).catch(e=>{cleanup();reject(bad('Request denied. Check the room code or wait for the teacher.',403));});
   });return result;
 }
 function decode(v){const d=JSON.parse(v.value);if(v.status>=400)throw bad(d.error,v.status);return d;}
 async function request(url,data){
   if(url==='/api/logout'){await signOut();return{ok:true};}
   const create=['/api/join','/api/recover','/api/screen/login'].includes(url),u=await ensure(create);
   if(role==='teacher'){
     if(url==='/api/whoami')return{teacher:true,secure:true};
     await waitConnected();if(!window.ADAuthority)throw bad('Open the teacher launcher.');
     controller=controller||ADAuthority.attach(db,u,file==='teacher.html',()=>offset);return controller.request(url,data);
   }
   if(url==='/api/player/state'||url==='/api/screen/state'){
     const v=await current(u);
     if(role==='player'&&now()-lastPing>25000){lastPing=now();submit(u,'/api/player/state',{}).catch(()=>{});}
     return v;
   }
   if(!kinds[url])throw bad('Not permitted.',403);
   const ack=await submit(u,url,data||{});
   if(url==='/api/player/leave'){await signOut();return ack;}
   if(url==='/api/screen/login')return ack;
   // Read only the assigned, current projection, never a private state snapshot from a response.
   // Replies and views are committed together, but separate RTDB listeners may
   // receive the reply first. Wait for the authoritative non-empty view rather
   // than treating a cached null snapshot as a revoked seat.
   if(!view||now()-view.stamp>26000){
     await new Promise((resolve,reject)=>{
       const r=db.ref('ad/live/views/'+u.uid);let timer;
       const cleanup=()=>{clearTimeout(timer);r.off('value',cb);};
       const cb=s=>{const v=s.val();if(v&&now()-v.stamp<=26000){view=v;viewKnown=true;cleanup();resolve();}};
       timer=setTimeout(()=>{cleanup();reject(bad('Your request was accepted. Waiting for the room to synchronise; retry shortly.'));},12000);
       r.on('value',cb,e=>{cleanup();reject(e);});
     });
   }
   return {...await current(u),...(ack.recoveryCode?{recoveryCode:ack.recoveryCode}:{})};
 }
 window.ADCloud={api:request,watch,pauseWatch,signOut,teacherLogin,joinUrl,configured,role};
})();
