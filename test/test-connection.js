'use strict';
// Deterministic transport tests with a simulated Firebase SDK and clock.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../docs/cloud.js'),'utf8');
async function scenario(mode){
 let clock=1700000000000,serial=0,forced=false,online=true,user=null;const timers=new Map(),values=new Map(),subs=new Map(),phases=[];
 function setTimeout(fn,ms){const id=++serial;timers.set(id,{fn,at:clock+ms});return id;}
 function clearTimeout(id){timers.delete(id);}
 const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
 async function advance(ms){const end=clock+ms;await flush();for(;;){const next=[...timers].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;clock=next[1].at;timers.delete(next[0]);next[1].fn();await flush();}clock=end;await flush();}
 const get=p=>values.get(p)??null;
 const publish=(p,v)=>{values.set(p,v);for(const cb of subs.get(p)||[])cb({val:()=>v});};
 const ref=p=>({on(e,cb){if(!subs.has(p))subs.set(p,new Set());subs.get(p).add(cb);queueMicrotask(()=>cb({val:()=>get(p)}));},off(e,cb){subs.get(p)?.delete(cb);},once:async()=>({val:()=>get(p)}),set(q){
   if(mode==='denied')return Promise.reject({code:'PERMISSION_DENIED'});
   const uid=p.split('/').pop();setTimeout(()=>publish('ad/live/replies/'+uid,{id:q.id,status:200,expires:clock+60000,value:JSON.stringify({ok:true,recoveryCode:'demo'})}),100);
   setTimeout(()=>publish('ad/live/views/'+uid,{stamp:clock,value:JSON.stringify({status:'pending',code:'ABC123',name:'Test'})}),250);
   return Promise.resolve();
 }});
 const auth={get currentUser(){return user;},setPersistence:async p=>{if(mode==='storage'&&p!=='none')throw Error('Storage disabled');},onAuthStateChanged(cb){queueMicrotask(()=>cb(user));return()=>{};},signInAnonymously:async()=>{user={uid:'student',isAnonymous:true};},signOut:async()=>{user=null;}};
 const db={ref,goOffline(){publish('.info/connected',false)},goOnline(){if(forced&&mode==='fallback')setTimeout(()=>publish('.info/connected',true),200);}};
 const firebase={initializeApp:()=>({auth:()=>auth,database:()=>db}),auth:{Auth:{Persistence:{LOCAL:'local',SESSION:'session',NONE:'none'}}},database:{INTERNAL:{forceLongPolling(){forced=true;}},ServerValue:{TIMESTAMP:{'.sv':'timestamp'}}}};
 const window={firebase,AD_FIREBASE_CONFIG:{firebase:{databaseURL:'https://mock.invalid'},ownerGitHubId:'123'}};
 const ctx={window,firebase,location:{pathname:'/player.html',href:'https://example.test/player.html',search:''},navigator:{get onLine(){return online;}},
   URL,URLSearchParams,crypto:{randomUUID:()=>String(++serial).padStart(16,'0')},setTimeout,clearTimeout,Date:class extends Date{static now(){return clock;}}};
 vm.runInNewContext(source,ctx);window.ADCloud.connection(e=>phases.push(e));
 if(mode==='offline')online=false;
 if(['normal','denied','storage'].includes(mode))setTimeout(()=>publish('.info/connected',true),100);
 if(mode==='slow')setTimeout(()=>publish('.info/connected',true),12000);
 let outcome;window.ADCloud.api('/api/join',{code:'ABC123',name:'Test'}).then(v=>outcome=v,e=>outcome=e);
 await advance(mode==='slow'?14000:mode==='fallback'?27000:mode==='unreachable'?67000:1500);
 if(mode==='denied')assert.equal(outcome.status,403);
 else if(mode==='unreachable'||mode==='offline')assert.equal(outcome.code,'connection-timeout');
 else {assert.equal(outcome.status,'pending');assert.equal(outcome.recoveryCode,'demo');}
 if(mode==='fallback')assert.equal(forced,true);
 if(mode==='storage')assert.ok(phases.some(p=>p.persistence==='memory'));
 assert.ok(outcome,'promise settled');
 console.log('PASS '+mode+' connection / admission');
}
(async()=>{for(const m of ['normal','slow','fallback','storage','denied','unreachable','offline'])await scenario(m);})().catch(e=>{console.error(e);process.exitCode=1;});
