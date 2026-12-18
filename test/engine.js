'use strict';
// Trusted, bundled teacher game logic. The VM isolates state, not untrusted code.
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'engine-source.js'),'utf8');
const script = new vm.Script(source,{filename:'teacher-game-engine.js'});
const noop=()=>{};
const sandbox={document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop},window:{scrollTo:noop,ADEditions:require('../docs/editions.js')},localStorage:{getItem:()=>null,setItem:noop},setInterval:noop,setTimeout:noop,clearTimeout:noop,console:{log:noop,warn:noop,error:noop}};
vm.createContext(sandbox);script.runInContext(sandbox,{timeout:2000});
// All game mutations reuse the original implementation, but never render private HTML.
vm.runInContext('save=()=>{};render=()=>{};notify=()=>{};updateGame=()=>{};',sandbox);
const E=sandbox.Engine;
const clone=x=>JSON.parse(JSON.stringify(x));
function action(session,act,value,inputs={}){E.putSession(session);sandbox.command={act,value,inputs};vm.runInContext(`{const r=db.session.round;for(const [k,v] of Object.entries(command.inputs))r[k]=v; if(!gameAction(command.act,command.value))throw Error('Unsupported game action');}`,sandbox,{timeout:1000});delete sandbox.command;return clone(E.session());}
module.exports={E,action,clone};
