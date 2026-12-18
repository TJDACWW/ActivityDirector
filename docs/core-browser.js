(function(){
'use strict';
// Request-local pure game service. Firebase verifies identity before calling this module.
const {token,hash,randomInt}=globalThis.ADCrypto;
const {E,action,clone}=globalThis.ADEngine;
const {project,context,initialise,roundKey,seats,name}=globalThis.ADProjection;
const now=()=>Date.now();
const roomTTL=24*60*60*1000,CODE_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomCode=()=>Array.from({length:6},()=>CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
const recoveryCode=()=>Array.from({length:20},()=>CODE_CHARS[randomInt(CODE_CHARS.length)]).join('');
const cleanName=v=>String(v||'').trim().replace(/\s+/g,' ').slice(0,40);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const fail=(status,message)=>{let e=new Error(message);e.status=status;throw e;};
const emptyWorkspace=()=>({revision:0,data:null,lastId:null});
function execute(input,identity,route,method,b={}){
 const db=clone(input),req={},res={};let result,dirty=false;
 const persist=()=>{dirty=true;};
 const isAdmin=()=>identity.teacher===true;
 const admin=()=>{if(!isAdmin())fail(401,'Teacher sign-in required.');};
 const limited=()=>{}; // shared, durable rate limiter is applied before this service runs
 const secure=true;
 const touch=p=>{if(now()-(p.lastSeen||0)>20000){p.lastSeen=now();persist();}};
 const json=(res,obj,status=200)=>{result={status,body:obj};return result;};
 function activeRoom(){if(db.room&&!db.room.closed&&now()-db.room.created>=roomTTL){db.room=null;persist();}return db.room&&!db.room.closed?db.room:null;}
 function roomRequired(){const r=activeRoom();if(!r)fail(404,'No open room.');return r;}
 function getPlayer(req,allowPending=false){const room=roomRequired(),t=identity.uid;if(!t||!identity.anonymous)fail(401,'Join the room first.');const p=room.members.find(p=>p.tokenHash===hash(t)&&p.expires>now()&&(p.status==='approved'||allowPending&&p.status==='pending'));if(!p)fail(401,'Your room access is no longer valid. Rejoin or recover your seat.');touch(p);return{room,p};}
function adminState(room){if(!room)return{room:null};return{room:{code:room.code,capacity:room.capacity,teacherPlays:room.teacherPlays,delegate:room.delegate,driver:room.driver,revision:room.revision,gameRevision:room.gameRevision||0,session:room.session,displayCode:room.displayCode,joinOpen:room.joinOpen,created:room.created,teacherSeat:room.teacherPlays?project(room,room.capacity):null,readyCount:Object.values(room.introReady||{}).filter(Boolean).length,checkCount:Object.values(room.introChecks||{}).filter(Boolean).length,voteCount:Object.keys(room.extra?.votes||{}).length,memberStatus:room.members.map(p=>({id:p.id,name:p.name,seat:p.seat,status:p.status,online:now()-(p.lastSeen||0)<45000})),lastAction:room.lastAction||'',reservedSeats:room.members.filter(p=>p.status==='revoked'&&p.revokedInRound&&p.revokedInRound===roundKey(room.session)).map(p=>p.seat),extraSummary:{clues:Object.keys(room.extra?.clues||{}).length,market:room.extra?.market?{pending:room.extra.market.offers.filter(o=>o.status==='pending').length}:null}}};}
function bump(room,label,gameChanged=false){room.revision++;if(gameChanged)room.gameRevision=(room.gameRevision||0)+1;room.lastAction=label;room.updated=now();persist();}
function validSession(s,room){if(s===null)return null;if(!s||typeof s!=='object'||!Array.isArray(s.entries)||s.entries.length<1||s.entries.length>20||!s.config||!int(s.index,0,s.entries.length-1)||typeof s.id!=='string'||!['intro','play','feedback','handover','summary'].includes(s.stage)||!['active','summary','done'].includes(s.status))fail(400,'Invalid lesson state.');if(s.config.students!==room.capacity||(s.config.host==='player')!==room.teacherPlays)fail(409,'Class size / teacher-player setting must match the room. Close the room to change them.');for(const e of s.entries){const a=E.byId[e.id];if(!a||typeof e.key!=='string'||!int(e.seed,0,4294967295)||!int(e.minutes,1,60)||!['general','christmas','newyear'].includes(e.theme))fail(400,'Invalid plan entry.');}if(s.stage==='play'&&!s.round)fail(400,'Round missing.');return clone(s);}
function applySession(room,s,label){const old=room.session;const oldEntry=old?.entries?.[old.index]?.key;room.session=validSession(s,room);try{initialise(room,old);if(oldEntry!==room.session?.entries?.[room.session.index]?.key)room.introReady={};if(room.session?.stage==='play')project(room,null,true); // validate projection before commit
}catch(e){room.session=old;throw e;}bump(room,label,true);}
function advanceTimer(room){const {a,r,s}=context(room);if(a?.mode==='xconveyor'&&s?.stage==='play'&&r?.phase==='look'&&r.timer.deadline&&now()>=r.timer.deadline){r.phase='recall';r.timer.remaining=0;r.timer.deadline=null;bump(room,'Memory timer completed',true);}}
function seatAuth(room,p,seat){if(!int(seat,0,room.capacity+(room.teacherPlays?1:0)-1))fail(403,'Invalid seat.');if(p&&p.seat!==seat)fail(403,'Not your seat.');}
function eligibleSeats(room){return [...room.members.filter(p=>p.status==='approved').map(p=>p.seat),...(room.teacherPlays?[room.capacity]:[])];}
function checkRevision(room,b){if(!int(b.revision,0,Number.MAX_SAFE_INTEGER)||b.revision!==room.revision)fail(409,'The game changed. Refresh and try again.');}
function doStudent(room,seat,b,actor){seatAuth(room,null,seat);advanceTimer(room);const {s,a,r,e}=context(room);if(!s)fail(409,'The teacher has not started yet.');
 // Unique request IDs prevent replaying a successfully applied move after a lost response.
 if(typeof b.requestId!=='string'||!/^[A-Za-z0-9_-]{12,90}$/.test(b.requestId))fail(400,'A request ID is required.');
 room.receipts=room.receipts||[];if(room.receipts.some(x=>x.actor===actor&&x.id===b.requestId))return;
 const priorGame=JSON.stringify(room.session);const p=project(room,seat),act=String(b.act||''),value=String(b.value??'');
 if(typeof b.nonce!=='string'||b.nonce!==p.nonce)fail(409,'This round has changed. Refresh and try again.');
 if(!['ready','check','vote','clue','just-clue','trade-offer','trade-accept','trade-decline','trade-cancel'].includes(act))checkRevision(room,b);
 if(act==='check'&&s.stage==='intro'){if(!p.lesson.check||!int(Number(value),0,1))fail(400,'Invalid answer.');if(Number(value)!==a.check[3])fail(422,'Not quite. Review the rules and try again.');room.introChecks=room.introChecks||{};room.introChecks[seat]=true;}
 else if(act==='ready'&&s.stage==='intro'){if(p.lesson.check&&!p.lesson.checkPassed)fail(409,'Complete the quick rule check first.');room.introReady[seat]=true;}
 else{if(p.lesson?.stage!=='play'||!r)fail(409,'No live game round.');const g=p.game;const allowed=g.actions.find(x=>x.act===act&&x.value===value);
  if(act==='clue'||act==='just-clue'){if(g.clueForm?.act!==act)fail(403,'This clue is not your role.');const t=String(b.text||'').trim();if(!t||t.length>120||act==='just-clue'&&!/^\S+$/.test(t))fail(400,'Enter a valid clue.');if(act==='just-clue')room.extra.clues[seat]=t;else room.extra.turnClue=t;}
  else if(act==='wave-set'){if(g.form?.type!=='wave'||!int(b.number,0,100))fail(403,'Only the designated guesser can move the dial.');r.guess=b.number;}
  else if(act==='rule-accept'){if(g.form?.type!=='rule')fail(403,'Not your turn.');const t=String(b.text||'').trim();if(t.length>120)fail(400,'Rule too long.');room.session=action(s,'rule-accept','',{ruleText:t});}
  else if(act==='gift-send'){if(g.form?.type!=='gift'||!int(b.index,0,room.extra.given.gifts[seat].length-1)||!eligibleSeats(room).includes(b.to)||b.to===seat)fail(403,'Invalid gift transfer.');const v=room.extra.given.gifts[seat].splice(b.index,1)[0];room.extra.given.received[b.to]+=v;}
  else if(act==='trade-offer'){if(g.form?.type!=='market')fail(403,'Market not available.');const m=room.extra.market,k=r.resources.length;if(!eligibleSeats(room).includes(b.to)||b.to===seat||!int(b.give,0,k-1)||!int(b.want,0,k-1)||b.give===b.want||!int(b.giveQty,1,9)||!int(b.wantQty,1,9)||m.inventories[seat][b.give]<b.giveQty)fail(400,'Invalid trade offer.');if(m.offers.filter(o=>o.from===seat&&o.status==='pending').length>=5)fail(400,'Cancel or resolve an existing offer first.');m.offers=m.offers.filter(o=>o.status==='pending').concat(m.offers.filter(o=>o.status!=='pending').slice(-80));m.offers.push({id:token(12),from:seat,to:b.to,give:b.give,want:b.want,giveQty:b.giveQty,wantQty:b.wantQty,status:'pending'});}
  else if(['trade-accept','trade-decline','trade-cancel'].includes(act)){if(!allowed)fail(403,'Not your offer.');const m=room.extra.market,o=m.offers.find(x=>x.id===value&&x.status==='pending');if(!o)fail(409,'Offer no longer available.');if(act==='trade-accept'){const from=m.inventories[o.from],to=m.inventories[o.to];if(from[o.give]<o.giveQty||to[o.want]<o.wantQty){o.status='expired';bump(room,'Trade expired');fail(409,'Inventory changed; offer expired.');}from[o.give]-=o.giveQty;to[o.give]+=o.giveQty;to[o.want]-=o.wantQty;from[o.want]+=o.wantQty;o.status='accepted';}else o.status=act==='trade-decline'?'declined':'cancelled';}
  else if(act==='vote'){if(!allowed)fail(403,'Invalid private vote.');room.extra.votes[seat]=Number(value);const active=eligibleSeats(room);if(active.length>1&&active.every(i=>room.extra.votes[i]!==undefined)){const counts={};for(const i of active){const v=room.extra.votes[i];counts[v]=(counts[v]||0)+1;}const ranked=Object.entries(counts).sort((a,b)=>b[1]-a[1]);r.vote=ranked.length===1||ranked[0][1]>ranked[1][1]?Number(ranked[0][0]):null;if(r.vote!==null&&room.delegate)r.phase='revealed';}}
  else{if(!allowed)fail(403,'That action is not available to your role.');if(act==='new-round'){const old=s.round;s.round=E.makeRound(a,e,s.config,(r.round||0)+1,old);initialise(room,s);}
   else{const old=clone(s);room.session=action(s,act,value);initialise(room,old);}}
 }
 room.receipts.push({actor,id:b.requestId});room.receipts=room.receipts.slice(-1800);bump(room,act==='vote'?'Private vote received':act==='just-clue'?'Clue received':act.startsWith('trade-')||act==='gift-send'?'Private transaction':act==='ready'?'Player ready':act==='check'?'Rule check passed':'Game action',priorGame!==JSON.stringify(room.session));
}
function makeMember(room,n){const t=identity.uid,rc=recoveryCode();const p={id:token(12),name:n,seat:null,status:'pending',tokenHash:hash(t),authUid:t,recoveryHash:hash(rc),expires:now()+roomTTL,created:now()};room.members.push(p);return{p,t,rc};}
function playerResponse(room,p){if(p.status==='pending')return{status:'pending',code:room.code,name:p.name};return{status:'approved',...project(room,p.seat)};}
function normalizeRecovery(v){return String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');}
function safeRoundState(room){return clone(room);}

 function run(){
 if(!identity.uid)fail(401,'Authentication required.');
 if(!identity.teacher&&!identity.anonymous)fail(403,'This account is not authorised.');
 if((route.startsWith('/api/player/')||['/api/join','/api/recover','/api/screen/login'].includes(route))&&!identity.anonymous)fail(403,'Use the separate player or display sign-in.');
 if(method==='GET'&&route==='/api/admin/workspace'){admin(req);return json(res,db.workspace);}
 if(method==='GET'&&route==='/api/admin/seat'){admin(req);const room=roomRequired();if(!room.teacherPlays)fail(403,'No teacher player seat.');advanceTimer(room);return json(res,{status:'approved',...project(room,room.capacity)});}
 if(method==='GET'&&route==='/api/admin/room'){admin(req);const room=activeRoom();if(room)advanceTimer(room);return json(res,adminState(room));}
 if(method==='GET'&&route==='/api/player/state'){const {room,p}=getPlayer(req,true);advanceTimer(room);return json(res,playerResponse(room,p));}
 if(method==='GET'&&route==='/api/screen/state'){const room=roomRequired(),t=identity.uid;if(!isAdmin(req)&&(!t||!(room.displayTokenHashes||[]).includes(hash(t))))fail(401,'Display access required.');advanceTimer(room);return json(res,project(room,null,true));}
 if(method==='GET'&&route==='/api/whoami')return json(res,{teacher:isAdmin(req),secure:!!secure});

 if(method!=='POST')fail(404,'Not found.');
 if(route==='/api/join'){limited(req,'join',80,60000);const room=roomRequired();if(!room.joinOpen||String(b.code||'').toUpperCase().trim()!==room.code)fail(403,'Room code not accepted or admissions closed.');const n=cleanName(b.name);if(!n)fail(400,'Enter a nickname.');const old=identity.uid;const existing=old&&room.members.find(p=>p.tokenHash===hash(old)&&p.expires>now()&&['pending','approved'].includes(p.status));if(existing)return json(res,playerResponse(room,existing));if(room.members.length>=180)fail(429,'Room admission limit reached. Start another room.');if(room.members.filter(p=>p.status==='pending').length>=60)fail(429,'Too many pending requests. Ask the teacher.');if(room.members.some(p=>['pending','approved'].includes(p.status)&&p.name.toLowerCase()===n.toLowerCase()))fail(409,'Nickname already in use. Recover your seat or choose another nickname.');const {p,t,rc}=makeMember(room,n);touch(p);persist();return json(res,{...playerResponse(room,p),recoveryCode:rc});}
 if(route==='/api/recover'){limited(req,'recover',20,60000);const room=roomRequired();if(String(b.code||'').toUpperCase().trim()!==room.code)fail(403,'Recovery failed.');const rc=normalizeRecovery(b.recoveryCode),p=room.members.find(p=>['approved','pending'].includes(p.status)&&p.recoveryHash===hash(rc)&&p.expires>now());if(!p)fail(403,'Recovery failed. Ask the teacher.');if(room.members.some(q=>q!==p&&q.authUid===identity.uid&&['pending','approved'].includes(q.status)))fail(409,'This device already has another seat. Disconnect it first.');const t=identity.uid,next=recoveryCode();p.tokenHash=hash(t);p.authUid=t;p.recoveryHash=hash(next);touch(p);persist();return json(res,{...playerResponse(room,p),recoveryCode:next});}
 if(route==='/api/player/leave'){const {room,p}=getPlayer(req,true);p.tokenHash=null;p.authUid=null;p.lastSeen=0;bump(room,'Player disconnected');return json(res,{ok:true});}
 if(route==='/api/player/action'){limited(req,'action',450,60000);getPlayer(req);const {room,p}=getPlayer(req);const before=safeRoundState(room);try{doStudent(room,p.seat,b,p.id);}catch(e){if(room.revision===before.revision)db.room=before;throw e;}return json(res,playerResponse(room,p));}
 if(route==='/api/screen/login'){limited(req,'screen',25,60000);roomRequired();const room=roomRequired();if(String(b.displayCode||'').trim()!==room.displayCode)fail(403,'Invalid display code.');const t=identity.uid;room.displayTokenHashes=[...new Set([...(room.displayTokenHashes||[]),hash(t)])].slice(-8);room.displayUids=[...new Set([...(room.displayUids||[]),t])].slice(-8);persist();return json(res,{ok:true});}
 if(route.startsWith('/api/admin/')){admin(req);admin(req);
  if(route==='/api/admin/workspace'){if(typeof b.requestId!=='string'||b.requestId.length>100)fail(400,'Request ID required.');if(db.workspace.lastId===b.requestId)return json(res,{revision:db.workspace.revision});if(b.revision!==db.workspace.revision)return json(res,{error:'Another teacher device changed the workspace. Export your unsaved changes or reload.',revision:db.workspace.revision},409);const d=b.data;if(!d||d.version!==1||!d.config||!Array.isArray(d.plan)||!Array.isArray(d.profiles)||!Array.isArray(d.feedback)||!Array.isArray(d.history)||d.profiles.length>500||d.feedback.length>20000||d.history.length>5000)fail(400,'Invalid workspace.');const clean={version:1,config:d.config,profiles:d.profiles,feedback:d.feedback,history:d.history,plan:d.plan,prefs:d.prefs||{},favourites:d.favourites||[],lastExport:d.lastExport||null,session:activeRoom()?null:d.session||null};db.workspace={revision:db.workspace.revision+1,data:clean,lastId:b.requestId};persist();return json(res,{revision:db.workspace.revision});}
  if(route==='/api/admin/create'){if(activeRoom())fail(409,'A room is already open.');if(!int(b.capacity,1,30)||typeof b.teacherPlays!=='boolean')fail(400,'Invalid class size.');const room={id:token(16),code:roomCode(),capacity:b.capacity,teacherPlays:b.teacherPlays,delegate:b.delegate!==false,driver:null,revision:0,gameRevision:0,joinOpen:true,created:now(),updated:now(),closed:false,displayCode:token(12),displayTokenHashes:[],displayUids:[],members:[],session:null,extra:null,introReady:{},introChecks:{},introNonce:token(16),receipts:[]};if(b.session){room.session=validSession(b.session,room);initialise(room,null);}db.room=room;persist();return json(res,adminState(room));}
  const room=roomRequired();advanceTimer(room);
  if(route==='/api/admin/publish'){if(typeof b.requestId!=='string'||b.requestId.length>100)fail(400,'Request ID required.');if(room.lastPublish===b.requestId)return json(res,adminState(room));if(b.revision!==(room.gameRevision||0))return json(res,{error:'Revision conflict. The room has changed.',...adminState(room)},409);const before=safeRoundState(room);try{applySession(room,b.session,'Teacher updated the lesson');room.lastPublish=b.requestId;persist();}catch(e){db.room=before;throw e;}return json(res,adminState(room));}
  if(route==='/api/admin/member'){const p=room.members.find(x=>x.id===b.id);if(!p)fail(404,'Player not found.');if(b.action==='approve'){if(p.status!=='pending')fail(409,'This request is not pending.');const used=room.members.filter(x=>x.status==='approved').map(x=>x.seat),reserved=room.members.filter(x=>x.status==='revoked'&&x.revokedInRound&&x.revokedInRound===roundKey(room.session)).map(x=>x.seat),seat=b.seat===undefined?Array.from({length:room.capacity},(_,i)=>i).find(i=>!used.includes(i)&&(!reserved.includes(i)||b.replace===true)):b.seat;if(!int(seat,0,room.capacity-1)||used.includes(seat))fail(409,'No available seat. Start a new round to release former private seats.');if(reserved.includes(seat)&&b.replace!==true)fail(409,'This seat held private information this round. Explicitly approve replacement or start another round.');p.seat=seat;p.status='approved';}else if(b.action==='revoke'){p.revokedInRound=room.session?.stage==='play'&&p.status==='approved'?roundKey(room.session):null;p.status='revoked';p.tokenHash=null;p.authUid=null;p.recoveryHash=null;delete room.introReady[p.seat];if(room.introChecks)delete room.introChecks[p.seat];if(room.extra?.votes)delete room.extra.votes[p.seat];if(room.extra?.clues)delete room.extra.clues[p.seat];if(room.extra?.market)room.extra.market.offers.forEach(o=>{if(o.status==='pending'&&(o.from===p.seat||o.to===p.seat))o.status='cancelled';});}else fail(400,'Unknown member action.');bump(room,'Teacher updated room membership');return json(res,adminState(room));}
  if(route==='/api/admin/settings'){if(typeof b.delegate==='boolean')room.delegate=b.delegate;if(typeof b.joinOpen==='boolean')room.joinOpen=b.joinOpen;if(Object.hasOwn(b,'driver')){if(b.driver!==null&&!eligibleSeats(room).includes(b.driver))fail(400,'Driver must be an approved player.');room.driver=b.driver;}bump(room,'Teacher updated room permissions');return json(res,adminState(room));}
  if(route==='/api/admin/rotate-code'){room.code=roomCode();persist();return json(res,adminState(room));}
  if(route==='/api/admin/rotate-display'){room.displayCode=token(12);room.displayTokenHashes=[];room.displayUids=[];persist();return json(res,adminState(room));}
  if(route==='/api/admin/player-action'){if(!room.teacherPlays)fail(403,'No teacher player seat.');const before=safeRoundState(room);try{doStudent(room,room.capacity,b,'teacher-player');}catch(e){if(room.revision===before.revision)db.room=before;throw e;}return json(res,{status:'approved',...project(room,room.capacity)});}
  if(route==='/api/admin/close'){db.room=null;persist();return json(res,{room:null});}
 }
 fail(404,'Not found.');
 }
 try{run();}catch(e){if(!e.status)throw e;result={status:e.status,body:{error:e.message}};}
 return {...result,db,dirty};
}
globalThis.ADCore={execute,emptyWorkspace};

})();
