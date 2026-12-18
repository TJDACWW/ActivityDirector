'use strict';
// Run the production browser controller/engine with separate, synthetic UIDs.
// No live Firebase writes, no secrets, and no paid services.
const assert=require('node:assert/strict'), crypto=require('node:crypto'),{performance}=require('node:perf_hooks');
for(const f of ['crypto-browser','engine-browser','projection-browser','core-browser','authority'])require('../docs/'+f+'.js');
// Advance a simulated classroom clock between games while retaining production rate limits.
const systemNow=Date.now;let elapsed=0;Date.now=()=>systemNow()+elapsed;
const {E}=ADEngine,{mutate}=ADAuthority,{execute,emptyWorkspace}=ADCore;
const teacher={uid:'teacher-test',teacher:true,anonymous:false};let live,peakBytes=0,peakMs=0,processed=0,roomCode;
const id=()=>crypto.randomUUID();
function tx(route,body,expected=200){const t=performance.now();const batch=Object.keys(live?.inbox||{}).length;const out=mutate(live,teacher,route,body,Date.now());peakMs=Math.max(peakMs,performance.now()-t);live=JSON.parse(JSON.stringify(out.live));peakBytes=Math.max(peakBytes,Buffer.byteLength(JSON.stringify(live)));processed+=batch;assert.equal(out.result.status,expected,JSON.stringify(out.result.body).slice(0,200));return out.result.body;}
function batch(requests){live.inbox||={};const expected=[];for(const {uid,kind,secret='',payload={},requestId=id(),status=200,created=Date.now()} of requests){live.inbox[uid]={id:requestId,kind,secret,payload:JSON.stringify(payload),created};expected.push({uid,requestId,status});}tx();return expected.map(x=>{const r=live.replies[x.uid];assert.equal(r?.id,x.requestId);assert.equal(r.status,x.status,JSON.stringify(r));return JSON.parse(r.value);});}
function state(uid){assert.ok(live.views[uid],uid+' has no view');return JSON.parse(live.views[uid].value);}
function game(game,n,round=0,level='B2',stage='play',theme='christmas'){const a=E.byId[game],c=E.cleanConfig({level,theme,students:n,resources:{paper:true,screen:true,print:true,private:true,phones:true,dice:true,extra:true}}),e={id:game,key:'key-'+game,seed:1234,theme,minutes:Math.max(a.minTime,Math.min(30,a.maxTime))};return{id:'test-'+game,entries:[e],index:0,config:c,stage,status:'active',round:stage==='play'?E.makeRound(a,e,c,round):null,lessonTimer:{deadline:Date.now()+3600000},activityTimer:{deadline:Date.now()+1800000}}}
function publish(s){const r=tx('/api/admin/room').room;return tx('/api/admin/publish',{revision:r.gameRevision,requestId:id(),session:s}).room;}
const actor=(uid,act,value='',extra={},v=state(uid),status=200)=>({uid,kind:'action',status,payload:{act,value,revision:v.revision,nonce:v.nonce,requestId:id(),...extra}});
const unprivileged=uid=>({uid,teacher:false,anonymous:true});
const expectDenied=(uid,route,body,expected=401)=>{let o=execute({room:JSON.parse(live.room),workspace:emptyWorkspace()},unprivileged(uid),route,body===undefined?'GET':'POST',body||{});assert.equal(o.status,expected);};
let combos=0, projections=0;
for(const n of [2,5,8,12]){
 live=null;const room=tx('/api/admin/create',{capacity:n,teacherPlays:false,delegate:true}).room;roomCode=room.code;
 const students=Array.from({length:n},(_,i)=>'student-'+i);const joins=batch(students.map((uid,i)=>({uid,kind:'join',secret:roomCode,payload:{name:'Student '+(i+1)}})));assert.equal(joins.length,n);
 assert.equal(new Set(joins.map(x=>x.recoveryCode)).size,n);assert.ok(students.every(uid=>state(uid).status==='pending'));
 for(const m of tx('/api/admin/room').room.memberStatus)tx('/api/admin/member',{id:m.id,action:'approve'});
 const admin=tx('/api/admin/room').room;assert.equal(admin.teacherPlays,false);assert.equal(admin.teacherSeat,null);assert.equal(admin.memberStatus.filter(m=>m.status==='approved').length,n);
 assert.equal(new Set(students.map(uid=>state(uid).me.seat)).size,n);
 // Overflow requests may be queued, but admission cannot allocate an extra seat.
 batch([{uid:'overflow',kind:'join',secret:roomCode,payload:{name:'Overflow'}}]);const over=tx('/api/admin/room').room.memberStatus.find(m=>m.status==='pending');
 tx('/api/admin/member',{id:over.id,action:'approve'},409);tx('/api/admin/member',{id:over.id,action:'revoke'});assert.equal(live.views.overflow,undefined);
 assert.ok(!live.views['teacher-test']);tx('/api/admin/seat',undefined,403);
 batch([{uid:'display',kind:'display',secret:room.displayCode}]);expectDenied(students[0],'/api/admin/workspace');expectDenied(students[0],'/api/admin/room');expectDenied(students[0],'/api/admin/publish',{});
 // Every declared compatible game/level must construct every student view and public projector.
 for(const a of E.catalog.filter(a=>a.status!=='idea'&&n>=a.minPlayers&&n<=a.maxPlayers))for(const level of a.levels)for(const theme of ['general','christmas','newyear']){
   publish(game(a.id,n,0,level,'play',theme));for(const uid of students){const s=state(uid);assert.equal(s.status,'approved');assert.ok(!Object.hasOwn(s,'session'));assert.ok(!Object.hasOwn(s,'workspace'));JSON.stringify(s);projections++;}
   const d=state('display');assert.equal(d.game.private,null);assert.equal(d.game.actions.length,0);assert.equal(d.game.form,null);assert.equal(d.game.clueForm,null);combos++;
 }
 for(const theme of ['general','christmas','newyear'])for(const gameId of Object.keys(E.editions.formats)){
   elapsed+=65000;
   const current=game(gameId,n,0,'A2','play',theme);
   publish(current);
   const twist=current.round.steps[1],driver=students.find(uid=>state(uid).game.actions.some(a=>a.act==='edition-reveal'));
   assert(driver);assert(!JSON.stringify(state('display')).includes(twist),gameId+' '+twist+' '+JSON.stringify(state('display')));
   const other=students.find(uid=>uid!==driver);
   batch([actor(other,'edition-reveal','',{},state(other),403)]);
   batch([actor(driver,'edition-reveal')]);
   assert(state('display').game.lines.includes(twist));
   batch([actor(driver,'new-round')]);assert.equal(state('display').game.round,2);
   assert(state(other).game.actions.some(a=>a.act==='edition-reveal')||students.some(x=>x!==driver&&state(x).game.actions.some(a=>a.act==='edition-reveal')));
 }
 if(n>=4){
   publish(game('chameleon',n,0,'B2','intro'));
   let checks=students.map(uid=>actor(uid,'check',E.byId.chameleon.check[3]));batch(checks);
   batch(students.map(uid=>actor(uid,'ready')));assert.equal(tx('/api/admin/room').room.readyCount,n);
   publish(game('chameleon',n));
   const roles=students.map(uid=>state(uid));const chameleon=roles.findIndex(s=>s.game.private.title==='Chameleon');assert.ok(chameleon>=0);assert.equal(roles.filter(s=>s.game.private.title==='Chameleon').length,1);assert.equal(state('display').game.private,null);
   // All requests share one pre-action revision and arrive within one mailbox transaction.
   const votes=students.map((uid,i)=>actor(uid,'vote',i===0?1:0,{},roles[i]));batch(votes);
   assert.ok(state(students[0]).game.lines.some(x=>x.includes('was the Chameleon')));
   // Replaying the same mailbox id must not apply the vote a second time.
   const rev=tx('/api/admin/room').room.revision;batch([votes[0]]);assert.equal(tx('/api/admin/room').room.revision,rev);
 }
 // A two-activity plan advances without re-admission, retaining every UID and seat.
 const first=game('wave',n,0,'B2'),second=game('rule',n,0,'B2');
 if(n>=5){
   const plan={...first,entries:[first.entries[0],second.entries[0]],index:0};publish(plan);
   const seats=students.map(uid=>state(uid).me.seat);
   publish({...plan,index:1,stage:'intro',round:null});
   assert.ok(students.every((uid,i)=>state(uid).me.seat===seats[i]&&state(uid).lesson.stage==='intro'&&state(uid).lesson.step===2));
   publish({...plan,index:1,stage:'play',round:second.round});assert.ok(students.every(uid=>state(uid).lesson.stage==='play'));
 }
 // A stale request queued while a controller was unavailable expires rather than applying late.
 batch([{uid:students[0],kind:'ping',created:Date.now()-46000,status:409}]);
 batch([{uid:students[0],kind:'ping'}]);
 // Recovery replaces the original identity but keeps its seat (and active private view).
 const before=state(students[0]);const restored='restored';batch([{uid:restored,kind:'recover',secret:roomCode,payload:{recoveryCode:joins[0].recoveryCode}}]);
 assert.equal(state(restored).me.seat,before.me.seat);assert.deepEqual(state(restored).game?.private,before.game?.private);assert.equal(live.views[students[0]],undefined);expectDenied(students[0],'/api/player/state');
 // Restart from serialised room; active identities remain valid.
 live=JSON.parse(JSON.stringify(live));tx();assert.equal(state(restored).me.seat,before.me.seat);
 batch([{uid:students[0],kind:'action',payload:{act:'ready'},status:401}]);
 tx('/api/admin/close',{});assert.equal(live.door,null);assert.equal(live.grants,null);assert.deepEqual(live.views,{});
 console.log('PASS '+n+' simultaneous joins; '+n+' independent admitted seats; overflow denied; teacher separate; recovery/revocation'+(n>=4?'; concurrent checks/readiness/votes':''));
}
console.log(JSON.stringify({compatibleGameLevelCases:combos,individualProjections:projections,mailboxesProcessed:processed,largestSerialisedLiveStateBytes:peakBytes,slowestLocalTransactionMs:Math.round(peakMs*100)/100}));
