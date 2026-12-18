'use strict';const login=document.querySelector('#login'),err=document.querySelector('#error');
login.addEventListener('submit',async e=>{e.preventDefault();const button=login.querySelector('button');button.disabled=true;err.hidden=true;try{await ADCloud.teacherLogin();location.replace('teacher.html');}catch(e){err.textContent=e.message;err.hidden=false;}finally{button.disabled=false;}});
ADCloud.api('/api/whoami').then(d=>{if(d.teacher){const a=document.createElement('a');a.textContent='Return to your teacher launcher';a.href='teacher.html';login.prepend(a);}}).catch(()=>{});
document.querySelector('#transport').textContent='Teacher sign-in uses GitHub; students join without an account.';
