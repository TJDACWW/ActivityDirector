/* Spark-only Firebase Auth & Realtime Database transport. */
(()=>{'use strict';
 const c=window.AD_FIREBASE_CONFIG.firebase,file=location.pathname.split('/').pop()||'index.html';
 const role=file==='player.html'?'player':file==='screen.html'?'display':'teacher';
 const bad=(message,status,code)=>Object.assign(new Error(message),status?{status}:{},code?{code}:{});
 const timeout=(promise,ms,message,code)=>new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(bad(message,undefined,code)),ms);Promise.resolve(promise).then(v=>{clearTimeout(t);resolve(v);},e=>{clearTimeout(t);reject(e);});});
 let app,auth,db,ready,connected=false,everConnected=false,offset=0,controller,signing,watchFn,viewRef,viewCb,viewUid,view=null,viewKnown=false,lastPing=0,sendQueue=Promise.resolve(),forcedPolling=false,connectAttempt=null,persistence='local';
 const observers=new Set();
 const report=(phase,message)=>{for(const fn of observers)try{fn({phase,message,connected,persistence});}catch{}};
 const connection=fn=>{observers.add(fn);fn({phase:connected?'connected':'connecting',connected,persistence});return()=>observers.delete(fn);};
 function forcePolling(){if(forcedPolling||!firebase.database.INTERNAL?.forceLongPolling)return false;firebase.database.INTERNAL.forceLongPolling();forcedPolling=true;return true;}
 const configured=!!(window.firebase&&c.databaseURL);
 const joinUrl=code=>new URL('player.html'+(code?'?code='+encodeURIComponent(code):''),location.href).href;
 const now=()=>Date.now()+offset;
 function init(){if(!configured)throw bad('Firebase could not load. Check your internet connection, then reload this page.',undefined,'sdk-unavailable');if(!app){
    if(new URLSearchParams(location.search).get('transport')==='poll')forcePolling();
    app=firebase.initializeApp(c,'activity-director-'+role);auth=app.auth();db=app.database();
    db.ref('.info/connected').on('value',s=>{connected=s.val()===true;if(connected)everConnected=true;report(connected?'connected':everConnected?'reconnecting':'connecting');watchFn?.();});
    db.ref('.info/serverTimeOffset').on('value',s=>{offset=s.val()||0;});
    ready=(async()=>{const P=firebase.auth.Auth.Persistence;try{await auth.setPersistence(P.LOCAL);}catch{try{await auth.setPersistence(P.SESSION);persistence='session';}catch{await auth.setPersistence(P.NONE);persistence='memory';}}return new Promise((resolve,reject)=>{let off=()=>{};off=auth.onAuthStateChanged(u=>{off();resolve(u);},reject);});})();
 }return ready;}
 function owner(u){return !!u&&!u.isAnonymous&&u.providerData.some(p=>p.providerId==='github.com'&&String(p.uid)===window.AD_FIREBASE_CONFIG.ownerGitHubId);}
 async function ensure(create=false){await timeout(init(),30000,'Could not initialise sign-in. Check your connection and retry.', 'auth-timeout');if(!auth.currentUser&&create&&role!=='teacher'){report('authenticating','Signing in anonymously…');signing=signing||auth.signInAnonymously().finally(()=>signing=null);await timeout(signing,35000,'Student sign-in is taking too long. Check your connection and retry.','auth-timeout');}const u=auth.currentUser;if(!u)throw bad(role==='teacher'?'Teacher sign-in required.':'Join the room first.',401);if(role==='teacher'?!owner(u):!u.isAnonymous)throw bad('This account is not permitted in this interface.',403);return u;}
 function pauseWatch(){if(viewRef&&viewCb)viewRef.off('value',viewCb);viewRef=null;viewCb=null;viewUid=null;view=null;viewKnown=false;}
 function watch(fn){watchFn=fn;}
 function listen(u){
   if(viewRef&&viewUid===u.uid)return;if(viewRef)pauseWatch();viewUid=u.uid;viewRef=db.ref('ad/live/views/'+u.uid);viewCb=s=>{view=s.val();viewKnown=true;watchFn?.();};
   viewRef.on('value',viewCb,()=>{view=null;viewKnown=true;watchFn?.();});
 }
 async function waitConnected(){
   if(connected)return;
   if(navigator.onLine===false)throw bad('You are offline. Reconnect to Wi-Fi or mobile data, then retry.',undefined,'connection-timeout');
   if(connectAttempt)return connectAttempt;
   report('connecting','Connecting to Firebase…');
   connectAttempt=new Promise((resolve,reject)=>{
     const r=db.ref('.info/connected');let deadline,fallback;
     const cleanup=()=>{clearTimeout(deadline);clearTimeout(fallback);r.off('value',cb);};
     const cb=s=>{if(s.val()){cleanup();resolve();}};
     // Give the SDK enough time for its initial WebSocket handshake. If the
     // network blocks it, try Firebase's HTTPS long-polling transport once.
     fallback=setTimeout(()=>{if(!connected&&!forcedPolling&&navigator.onLine!==false&&forcePolling()){report('connecting','Trying an alternative connection…');db.goOffline();db.goOnline();}},25000);
     deadline=setTimeout(()=>{cleanup();reject(bad(navigator.onLine===false?'You are offline. Reconnect to Wi-Fi or mobile data, then retry.':'Could not connect to Firebase after trying the available connection methods. Check your internet connection or try another network, then retry.',undefined,'connection-timeout'));},65000);
     r.on('value',cb);
   }).finally(()=>{connectAttempt=null;});
   return connectAttempt;
 }
 async function signOut(){pauseWatch();controller?.stop();controller=null;if(auth)await auth.signOut();}
 async function teacherLogin(){await init();await auth.signInWithPopup(new firebase.auth.GithubAuthProvider());if(!owner(auth.currentUser)){await signOut();throw bad('This GitHub account is not authorised.',403);}return{teacher:true};}
 async function current(u){listen(u);await waitConnected();if(!viewKnown){const s=await timeout(db.ref('ad/live/views/'+u.uid).once('value'),18000,'Waiting for the room to synchronise. Try again.','view-timeout');view=s.val();viewKnown=true;}if(!view)throw bad('Room access ended. Join or recover your seat.',401);if(now()-view.stamp>26000)throw bad('Teacher launcher is offline. Waiting for reconnection.');return JSON.parse(view.value);}
 const kinds={'/api/join':'join','/api/recover':'recover','/api/screen/login':'display','/api/player/action':'action','/api/player/leave':'leave','/api/player/state':'ping'};
 function submit(u,url,data){const task=sendQueue.then(()=>sendRequest(u,url,data));sendQueue=task.catch(()=>{});return task;}
 async function sendRequest(u,url,data){
   await waitConnected();listen(u);report('sending','Contacting the teacher’s room…');
   const kind=kinds[url],id=data?.requestId||crypto.randomUUID(),secret=kind==='display'?String(data.displayCode||'').trim():['join','recover'].includes(kind)?String(data.code||'').trim().toUpperCase():'';
   const inbox=db.ref('ad/live/inbox/'+u.uid),response=db.ref('ad/live/replies/'+u.uid);
   const old=(await timeout(response.once('value'),18000,'Could not check the room response. Retry shortly.','reply-timeout')).val();if(old?.id===id&&old.expires>now())return decode(old);
   const payload=JSON.stringify(data||{});if(payload.length>2500)throw bad('Request too large.',400);
   const result=new Promise((resolve,reject)=>{let timer;const cleanup=()=>{clearTimeout(timer);response.off('value',cb);};const cb=s=>{const v=s.val();if(v?.id===id){cleanup();try{resolve(decode(v));}catch(e){reject(e);}}};timer=setTimeout(()=>{cleanup();reject(bad('No reply from the teacher’s launcher yet. Ask the teacher to keep it open and connected, then retry.',undefined,'teacher-timeout'));},30000);response.on('value',cb,e=>{cleanup();reject(e);});
     inbox.set({id,kind,secret,payload,created:firebase.database.ServerValue.TIMESTAMP}).catch(e=>{cleanup();reject(/permission.denied/i.test(e.code||e.message||'')?bad('Request denied. Check the room code, admission status, or ask the teacher to retry.',403):bad('The connection was interrupted while sending. Retry shortly.',undefined,'send-failed'));});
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
 window.ADCloud={api:request,watch,connection,pauseWatch,signOut,teacherLogin,joinUrl,configured,role};
})();
