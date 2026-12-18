'use strict';
// Local UI/transport regression tests. Firebase CDN is stubbed here; the real
// rules/engine are tested separately. No production data is written.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../docs');
const stub=(mode)=>`(()=>{
 const mode=${JSON.stringify(mode)}, values=new Map(), listeners=new Map();
 let user=null,forced=false;
 const publish=(p,v)=>{values.set(p,v);for(const cb of listeners.get(p)||[])cb({val:()=>v});};
 const get=p=>values.get(p)??null;
 const ref=p=>({on(event,cb){if(!listeners.has(p))listeners.set(p,new Set());listeners.get(p).add(cb);queueMicrotask(()=>cb({val:()=>get(p)}));},off(event,cb){listeners.get(p)?.delete(cb);},once(){return Promise.resolve({val:()=>get(p)});},set(q){
   if(mode==='deny')return Promise.reject({code:'PERMISSION_DENIED'});
   const uid=p.split('/').pop();setTimeout(()=>{publish('ad/live/replies/'+uid,{id:q.id,status:200,expires:Date.now()+60000,value:JSON.stringify({ok:true,recoveryCode:'TESTRECOVERYCODE0001'})});},100);
   setTimeout(()=>publish('ad/live/views/'+uid,{stamp:Date.now(),value:JSON.stringify({status:'pending',code:'ABC123',name:'Test Student'})}),250);
   return Promise.resolve();
 }});
 const auth={get currentUser(){return user;},setPersistence:()=>mode==='storage' ? Promise.reject(new Error('storage disabled')):Promise.resolve(),onAuthStateChanged(cb){queueMicrotask(()=>cb(user));return()=>{};},signInAnonymously:async()=>{user={uid:'test-student',isAnonymous:true};},signOut:async()=>{user=null;}};
 if(mode==='storage')auth.setPersistence=async p=>{if(p!=='none')throw new Error('storage disabled');};
 const db={ref,goOffline(){publish('.info/connected',false)},goOnline(){if(forced&&mode==='fallback')setTimeout(()=>publish('.info/connected',true),200);}};
 const firebase={initializeApp:()=>({auth:()=>auth,database:()=>db}),auth:{Auth:{Persistence:{LOCAL:'local',SESSION:'session',NONE:'none'}}},database:{INTERNAL:{forceLongPolling(){forced=true;window.__forced=true;}},ServerValue:{TIMESTAMP:{'.sv':'timestamp'}}}};
 window.firebase=firebase;publish('.info/serverTimeOffset',0);publish('.info/connected',false);
 if(['deny','normal','storage'].includes(mode))setTimeout(()=>publish('.info/connected',true),100);
 if(mode==='slow')setTimeout(()=>publish('.info/connected',true),12000);
})();`;
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.join(root,new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+'/')||!fs.existsSync(file)){res.writeHead(404);res.end();return;}const ext=path.extname(file);res.setHeader('content-type',ext==='.js'?'application/javascript':ext==='.css'?'text/css':'text/html');res.end(fs.readFileSync(file));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 let browser;try{browser=await chromium.launch({executablePath:process.env.CHROMIUM||chromium.executablePath(),headless:true,args:['--no-sandbox']});
 for(const mode of ['normal','slow','fallback','storage','deny','unreachable']){
   const ctx=await browser.newContext({viewport:{width:320,height:480},isMobile:true,hasTouch:true});
   const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://www.gstatic.com/firebasejs/**',r=>r.fulfill({contentType:'application/javascript',body:r.request().url().includes('firebase-app-compat')?stub(mode):''}));
   await page.clock.install();
   await page.goto(base+'/player.html?code=ABC123');await page.getByRole('textbox',{name:'Your nickname'}).fill('Test Student');
   await page.getByRole('button',{name:'Request to join'}).click();
   await page.clock.runFor(mode==='slow'?14000:mode==='fallback'?27000:mode==='unreachable'?67000:1500);
   if(mode==='deny'||mode==='unreachable'){
     const alert=page.getByRole('alert');await alert.waitFor({state:'visible'});const txt=await alert.innerText();assert.match(txt,mode==='deny'?/Request denied/:/Could not connect to Firebase/);
     // A student can scroll to recovery below the fold and still see the error.
     await page.locator('details summary').click();await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));const box=await alert.boundingBox();assert.ok(box.y>=0&&box.y+box.height<=480,'error outside viewport '+JSON.stringify(box));
     await page.getByRole('button',{name:'Dismiss error'}).click();assert.equal(await alert.isVisible(),false);
   }else{
     await page.getByRole('heading',{name:'Waiting for approval'}).waitFor();assert.equal(await page.getByRole('alert').isVisible(),false);if(mode==='fallback')assert.equal(await page.evaluate(()=>window.__forced),true);
   }
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS mobile UI and transport: '+mode);
 }
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
