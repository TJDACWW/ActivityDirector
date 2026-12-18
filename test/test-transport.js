'use strict';
const assert=require('node:assert/strict'), crypto=require('node:crypto');
for(const f of ['crypto-browser','engine-browser','projection-browser','core-browser','authority'])require('../docs/'+f+'.js');
const {E}=ADEngine,{mutate}=ADAuthority;
for(const s of ['abc','','élève 🎄','x'.repeat(1000)])assert.equal(ADCrypto.hash(s),crypto.createHash('sha256').update(s).digest('hex'));
const teacher={uid:'teacher',teacher:true,anonymous:false},t=Date.now();let live;
function apply(route,body){let o=mutate(live,teacher,route,body,t);live=JSON.parse(JSON.stringify(o.live));assert.equal(o.result.status,200,JSON.stringify(o.result.body));return o.result.body;}
function req(uid,kind,secret,payload){const id=crypto.randomUUID();live.inbox||={};live.inbox[uid]={id,kind,secret,payload:JSON.stringify(payload),created:t};apply(null);const r=live.replies[uid];assert.equal(r.id,id);return{...JSON.parse(r.value),status:r.status};}
const room=apply('/api/admin/create',{capacity:3,teacherPlays:false,delegate:true}).room;
assert.equal(req('intruder','join','wrong',{name:'Intruder'}).status,403);
let rec=[];for(let i=0;i<3;i++){let r=req('p'+i,'join',room.code,{name:'Player '+i});assert.equal(r.status,200);rec.push(r.recoveryCode);assert.equal(JSON.parse(live.views['p'+i].value).status,'pending');}
for(const p of apply('/api/admin/room').room.memberStatus)apply('/api/admin/member',{id:p.id,action:'approve'});
assert.equal(req('display','display',room.displayCode,{}).status,200);
const a=E.byId.chameleon,c=E.cleanConfig({level:'B1',students:3,resources:{paper:true,screen:true,print:true,private:true,phones:true,dice:true,extra:true}}),e={id:a.id,key:'x',seed:1234,theme:'christmas',minutes:15};
const session={id:'s',entries:[e],index:0,config:c,stage:'play',status:'active',round:E.makeRound(a,e,c,0),lessonTimer:{deadline:t+3600000},activityTimer:{deadline:t+900000}};
apply('/api/admin/publish',{revision:apply('/api/admin/room').room.gameRevision,requestId:crypto.randomUUID(),session});
const pv=Object.values(live.views).map(x=>JSON.parse(x.value));
assert.equal(pv.filter(v=>v.game?.private?.title==='Chameleon').length,1);assert.equal(JSON.parse(live.views.display.value).game.private,null);
assert.ok(pv.every(v=>!Object.hasOwn(v,'session')));assert.ok(Object.values(live.replies).every(r=>!JSON.parse(r.value).game));
assert.equal(req('restored','recover',room.code,{recoveryCode:rec[0]}).status,200);assert.equal(live.views.p0,undefined);assert.ok(live.views.restored);
assert.equal(req('p0','action','',{act:'ready'}).status,401);
apply('/api/admin/close',{});assert.deepEqual(live.views,{});assert.equal(live.door,null);assert.equal(live.grants,null);
console.log('PASS browser engine, SHA-256, mailbox admission, private projections, display isolation, recovery, closure');

// Firebase can initially invoke a transaction with a null local cache even
// though the server already holds a workspace. A genuine conflict must not be
// confused with that first speculative callback.
(async()=>{
 const existing={revision:3,data:{version:1,config:{},plan:[],profiles:[],feedback:[],history:[]},lastId:'previous'};
 let committed;
 const db={ref(path){assert.equal(path,'ad/workspace');return {async transaction(fn){
   assert.equal(fn(null),null,'must not abort the speculative transaction');
   committed=JSON.parse(fn(JSON.stringify(existing)));
   return {committed:true};
 }};}};
 const wrapped={ref(path){return path==='ad/live'?{}:db.ref(path);}};
 const ctrl=ADAuthority.attach(wrapped,{uid:'teacher'},false,()=>0);
 const d=await ctrl.request('/api/admin/workspace',{revision:3,requestId:'new-request',data:existing.data});
 assert.equal(d.revision,4);assert.equal(committed.revision,4);
 console.log('PASS workspace transaction retries an empty speculative cache');
})().catch(e=>{console.error(e);process.exitCode=1;});
