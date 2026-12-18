'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const f of ['crypto-browser','engine-browser','projection-browser','core-browser','authority'])require('../docs/'+f+'.js');
const {E,action}=ADEngine,{project,initialise}=ADProjection;
const local=require('./engine').E,ed=E.editions;
const html=fs.readFileSync(path.join(__dirname,'../docs/teacher.html'),'utf8');
const teacher=html.split('const ED=')[1].split('render();\nwindow.AD_TEST=')[0];
const noop=()=>{},sandbox={window:{ADEditions:ed,scrollTo:noop},document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop},setInterval:noop,clearTimeout:noop,setTimeout:noop,console};
vm.createContext(sandbox);vm.runInContext('const ED='+teacher+'\nthis.getRound=makeRound;this.catalogue=BY_ID;this.draw=renderRound;this.printCards=privatePrint;this.plan=generatePlan;this.check=compatible;',sandbox);
const playable=E.catalog.filter(a=>a.status!=='idea'),themes=['general','christmas','newyear'];
assert.equal(E.byId.loop.minTime,5,'Keep existing five-minute Time Loop slots valid');
let projections=0,rounds=0,solutions=0,stages=0;
const json=JSON.stringify;
const config=(level,n,theme,challenge='normal')=>E.cleanConfig({level,students:n,theme,challenge,duration:60,reading:'any',resources:{paper:true,screen:true,print:true,private:true,phones:true,dice:true,extra:true}});
function session(a,c,seed,round=0){
 const e={id:a.id,key:'key-'+a.id,theme:c.theme,seed,minutes:a.typical};
 const s={id:'s',entries:[e],config:c,stage:'play',status:'active',index:0,round:E.makeRound(a,e,c,round)};
 return s;
}
function makeRoom(s){
 const room={session:s,capacity:s.config.students,delegate:true,teacherPlays:false,code:'TEST',members:Array.from({length:s.config.students},(_,i)=>({name:'Student '+i,status:'approved',seat:i}))};
 initialise(room,null);return room;
}
for(const theme of themes)for(const a of playable)for(const level of a.levels){
 const n=Math.max(a.minPlayers,Math.min(5,a.maxPlayers)),c=config(level,n,theme);
 const s=session(a,c,713),r=s.round,e=s.entries[0],room=makeRoom(structuredClone(s));
 const msg=[theme,a.id,level].join(' ');
 assert.equal(json(r),json(local.makeRound(local.byId[a.id],e,c)),msg);
 assert.equal(json(r),json(sandbox.getRound(sandbox.catalogue[a.id],e,c)),msg);
 assert(a.rules.length&&a.example&&a.check.length===4&&a.support.length,msg);
 assert.notEqual(r.prompt,null,msg);
 const view=sandbox.draw(sandbox.catalogue[a.id],e,c,r);assert(view.length>25&&!view.includes('[object Object]'),msg);
 const screen=project(room,null,true);assert.equal(screen.game.private,null,msg);assert.equal(screen.game.actions.length,0,msg);
 assert.equal(screen.lesson.name,ed.title(a,theme),msg);
 for(let i=0;i<n;i++){const p=project(room,i);assert.equal(p.me.seat,i);projections++;}
 if(theme==='general')assert(!/Christmas|New Year|midnight|festive|santa\b|reindeer|snowman/i.test(json([screen.lesson,screen.game])),msg);
 if(r.steps){
   assert.equal(r.steps.length,2,msg);assert(!json(screen).includes(r.steps[1]),msg);assert(!view.includes(r.steps[1]),msg);
   assert(sandbox.printCards(a,r,c).includes('Keep hidden'));
   assert(project(room,0).game.actions.some(v=>v.act==='edition-reveal'));
   assert(!project(room,1).game.actions.some(v=>v.act==='edition-reveal'));
   room.session=action(s,'edition-reveal','');assert(project(room,null,true).game.lines.includes(r.steps[1]));
   assert(project(room,0).game.actions.some(v=>v.act==='new-round'));stages++;
 }
 rounds++;
}
for(const theme of themes)for(const challenge of ['easy','normal','hard'])for(let seed=1;seed<=12;seed++){
 const c=config('B2',5,theme,challenge);
 let s=session(E.byId.route,c,seed);
 for(const d of s.round.solution)s=action(s,'x-route-move',String(d));
 assert(s.round.won);solutions++;
 s=session(E.byId.seating,c,seed);assert(s.round.clues.every(cl=>E.seatValid(s.round.solution,cl)));solutions++;
 s=session(E.byId.connections,c,seed,seed%6);assert.equal(new Set(s.round.words).size,16);
 for(const [,group] of s.round.groups){for(const word of group)s=action(s,'x-connection-pick',word);s=action(s,'x-connection-submit','');}
 assert(s.round.finished&&s.round.solved.length===4);solutions++;
 for(const n of [2,3,5,8,10,12]){
   s=session(E.byId.mystery,config('B1',n,theme,challenge),seed);
   const clues=s.round.cards.flatMap(c=>c.clues);assert.equal(new Set(clues).size,clues.length);assert(s.round.cards.every(c=>c.clues.length));
   for(const [i,group] of s.round.groups.entries()){
     const fits=group.filter(v=>!clues.some(cl=>cl.endsWith(' '+v+'.')));assert.deepEqual(fits,[s.round.answer[i]]);
     s=action(s,'x-mystery-pick',i+','+group.indexOf(fits[0]));
   }
   s=action(s,'x-mystery-check','');assert(s.round.finished);solutions++;
 }
 s=session(E.byId.crisis,c,seed);
 for(const event of s.round.events){
   const scores=[2,4,6].map(k=>Math.min(...s.round.resources.map((v,i)=>v+event[k][i])));
   s=action(s,'x-crisis',String(scores.indexOf(Math.max(...scores))));
 }
 assert(s.round.finished&&s.round.resources.every(x=>x>=0));solutions++;
}
for(const theme of themes)for(const level of ['A2','B1','B2','C1'])for(const n of [2,5,8,12]){
 const ctx=config(level,n,theme),plan=sandbox.plan({ctx,locked:[],budget:60});assert(plan.entries.length);
 assert(plan.entries.reduce((v,e)=>v+e.minutes,0)<=60);
 for(const e of plan.entries){assert.equal(e.theme,theme);assert.equal(sandbox.check(sandbox.catalogue[e.id],ctx).length,0);}
}
console.log({playable:playable.length,rounds,projections,stages,solutions,plans:48});
