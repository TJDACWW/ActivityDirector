'use strict';
// Pure, offline checks: never connect to the live classroom or Firebase.
const assert=require('node:assert/strict');
for(const f of ['crypto-browser','engine-browser','projection-browser','core-browser','authority'])require('../docs/'+f+'.js');
const {E,action}=ADEngine,{project,initialise}=ADProjection,ed=E.editions;
const themes=['general','christmas','newyear'],levels=['A2','B1','B2','C1'],challenges=['easy','normal','hard'];
const config=(level,n,theme,challenge='normal')=>E.cleanConfig({level,students:n,theme,challenge,resources:{paper:true,screen:true,print:true,private:true,phones:true,dice:true,extra:true}});
function session(id,c,seed,round=0){
 const a=E.byId[id],e={id,key:'key-'+id,seed,theme:c.theme,minutes:a.typical};
 return {id:'test',entries:[e],index:0,config:c,stage:'play',status:'active',round:E.makeRound(a,e,c,round)};
}
function room(s){
 const r={session:s,capacity:s.config.students,delegate:true,teacherPlays:false,code:'TEST',members:Array.from({length:s.config.students},(_,i)=>({name:'Student '+i,status:'approved',seat:i}))};
 initialise(r,null);return r;
}
let boards=0,stages=0,dice=0,taskDecks=0,feud=0;
for(const theme of themes)for(const level of levels)for(const challenge of challenges){
 const c=config(level,12,theme,challenge),pool=ed.connectionPool(theme,c),seen=new Set();
 for(let round=0;round<pool.length;round++){
  let s=session('connections',c,741,round),r=s.round;
  assert.equal(r.groups.length,4);assert(r.groups.every(g=>g[1].length===4));assert.equal(new Set(r.words).size,16);
  seen.add(JSON.stringify(r.groups));
  for(const [,words] of r.groups){for(const w of words)s=action(s,'x-connection-pick',w);s=action(s,'x-connection-submit','');}
  assert(s.round.finished&&s.round.solved.length===4&&s.round.miss===0);boards++;
 }
 assert.equal(seen.size,pool.length,'No duplicate boards within a cycle');
 for(const id of Object.keys(ed.formats)){
  const prompts=E.promptPool(id,theme,c),seen=new Set();
  for(let round=0;round<prompts.length;round++){
   let s=session(id,c,91,round);assert.equal(s.round.steps.length,2);assert(s.round.steps.every(Boolean));
   seen.add(s.round.steps.join('~'));
   const r=room(s),twist=s.round.steps[1],before=project(r,null,true);
   assert.equal(s.round.part,0);assert(!JSON.stringify(before).includes(twist),'Early reveal');
   assert.equal(before.game.private,null);assert.equal(before.game.actions.length,0);
   s=action(s,'edition-reveal','');r.session=s;
   assert.equal(s.round.part,1);assert(project(r,null,true).game.lines.includes(twist),'Missing reveal');stages++;
  }
  assert.equal(seen.size,prompts.length,'No repeated scenario within cycle');
 }
 let s=session('dice',c,91);
 s.round.phase='challenge';s.round.roll=4;s.round.bank=0;
 s=action(s,'x-dice-fail','');assert(s.round.turn===1&&s.round.phase==='roll'&&s.round.bank===0);
 s.round.phase='challenge';s.round.roll=3;s.round.bank=5;
 s=action(s,'x-dice-fail','');assert(s.round.turn===1&&s.round.phase==='decision'&&s.round.bank===5);
 s=action(s,'x-dice-bank','');assert(s.round.positions[1]===5&&s.round.turn===2);dice++;
 for(const n of [2,3,5,8,12])for(const paper of [true,false]){
  const t=config(level,n,theme,challenge);t.resources.paper=paper;t.host='independent';
  const r=session('task',t,741).round;
  assert(r.deck.length>5&&new Set(r.deck).size===r.deck.length);
  assert(r.deck.every(id=>{const task=E.tasks.find(t=>t.id===id);return task&&(!task.theme||task.theme===theme)&&task.materials.every(k=>t.resources[k])&&task.judge==='objective';}));
  assert(r.deck[0].startsWith(theme+'-'));taskDecks++;
 }
}
for(const theme of themes){
 const c=config('B1',5,theme),questions=ed.polls[theme],seen=new Set();
 assert.equal(questions.length,8);
 for(let round=0;round<questions.length;round++){
  let s=session('feud',c,781,round);const [question,answers]=s.round.question;
  assert.equal(new Set(answers).size,6);seen.add(question);
  for(let i=0;i<6;i++)s=action(s,'x-feud-answer',String(i));
  assert(s.round.finished&&s.round.shown.length===6);
  assert.equal(s.round.teams.reduce((a,b)=>a+b,0),100);feud++;
 }
 assert.equal(seen.size,questions.length);
}
assert.equal(E.byId.task.maxPlayers,12);
assert.equal(E.byId.loop.minTime,5);
for(const id of ['tower','sign','number','rules','clock','general-Logic','christmas-Logic','newyear-Logic'])assert(E.tasks.some(t=>t.id===id),'Saved task ID missing: '+id);
console.log({boards,stages,dice,taskDecks,feud});
