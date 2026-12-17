"use strict";
const $=(s)=>document.querySelector(s);
const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
const API=(window.SKILLSPRINT_API_BASE||'').replace(/\/$/,'');
const tokenKey='skillsprint_jwt';
let token=sessionStorage.getItem(tokenKey), user=null;
function clearSession(){sessionStorage.removeItem(tokenKey);token=null;user=null;}
async function api(path,{method='GET',body,auth=false}={}){
 if(!API&&location.hostname.endsWith('github.io'))throw Error('The backend URL is not configured for this GitHub Pages preview.');
 const options={method,headers:{}};
 if(body!==undefined){options.headers['Content-Type']='application/json';options.body=JSON.stringify(body);}
 if(auth&&token)options.headers.Authorization='Bearer '+token;
 let r;
 try{r=await fetch(API+'/api'+path,options);}catch{throw Error('Cannot reach the backend. Check its deployment or connection.');}
 if(r.status===204)return null;
 let data;try{data=await r.json();}catch{throw Error('Backend returned an unexpected response.');}
 if(!r.ok){if(r.status===401&&auth)clearSession();throw Error(data.error||'Request failed');}return data;
}
function status(node,message,error=false){if(!node)return;node.textContent=message;node.hidden=false;node.classList.toggle('error-state',error);node.classList.toggle('success-state',!error);}
function busy(button,on){button.disabled=on;}
async function verify(){if(!token)return null;try{const data=await api('/auth/me',{auth:true});user=data.user;return user;}catch{clearSession();return null;}}
function navUser(){const account=$('#account-nav'), dash=$('#dashboard-nav');if(account){account.textContent=user?'Account':'Sign in';account.href=user?'dashboard.html':'login.html';}if(dash)dash.hidden=!user;}
const toggle=$('.menu-toggle'),nav=$('#nav');
function setMenu(open){nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');}
toggle.addEventListener('click',()=>setMenu(!nav.classList.contains('open')));
nav.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);toggle.focus();}});
matchMedia('(min-width: 651px)').addEventListener('change',e=>{if(e.matches)setMenu(false);});
$('#year').textContent=new Date().getFullYear();

const icons={Frontend:['<>','blue'],Backend:['API','purple'],Database:['DB','green'],Deployment:['↗','orange']};
function makeCard(course,featured=false){
 const card=el('article',undefined,'card'), [icon,color]=icons[course.category]||['#','blue'];
 card.append(el('span',icon,'course-icon '+color),el('h3',course.title),el('p',course.description),el('div',course.level+' · '+course.lessons+' lessons','meta'));
 if(featured){const a=el('a','Explore courses →','text-link');a.href='courses.html';card.append(a);}
 else{const b=el('button','View course →','text-link');b.type='button';b.addEventListener('click',()=>showDetails(course));card.append(b);}
 return card;
}
function showDetails(course){
 const dialog=$('#course-details'),target=$('#detail-content');target.replaceChildren(el('span',course.category+' · '+course.level,'eyebrow'),el('h2',course.title),el('p',course.description),el('h3','What you’ll learn'));
 const ul=el('ul');for(const topic of course.topics||[])ul.append(el('li',topic));target.append(ul);
 const button=el('button',user?'Enroll in course':'Sign in to enroll','btn');button.addEventListener('click',async()=>{
  if(!user){location.href='login.html';return;}
  busy(button,true);try{await api('/enrollments/'+encodeURIComponent(course.id),{method:'POST',auth:true});button.textContent='Enrolled ✓';}catch(e){status(msg,e.message,true);busy(button,false);}
 });
 const msg=el('p',undefined,'form-status');msg.hidden=true;msg.setAttribute('role','status');target.append(button,msg);dialog.showModal();
}
let category='All', sequence=0;
async function renderCourses(){
 const id=++sequence,grid=$('#course-grid'),result=$('#result-count'),note=$('#catalog-status');
 const params=new URLSearchParams({q:$('#course-search').value.trim(),sort:$('#course-sort').value});
 if(category!=='All')params.set('category',category);
 try{const data=await api('/courses?'+params);if(id!==sequence)return;grid.replaceChildren(...data.courses.map(c=>makeCard(c)));result.textContent=data.courses.length+' course'+(data.courses.length===1?'':'s')+' available';$('#empty-state').hidden=!!data.courses.length;note.textContent='';}
 catch(e){if(id!==sequence)return;grid.replaceChildren();result.textContent='';$('#empty-state').hidden=true;note.textContent=e.message;}
}
if($('#course-grid')){
 document.querySelectorAll('.filter[data-category]').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;document.querySelectorAll('.filter[data-category]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});renderCourses();}));
 let timer;$('#course-search').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(renderCourses,180);});
 $('#course-sort').addEventListener('change',renderCourses);
 $('.dialog-close').addEventListener('click',()=>$('#course-details').close());
 renderCourses();
}
if($('#featured-courses'))(async()=>{try{const {courses}=await api('/courses?sort=title');$('#featured-courses').replaceChildren(...courses.slice(0,3).map(c=>makeCard(c,true)));const stats=await api('/courses/stats');$('#home-course-count').textContent=stats.total;}catch(e){$('#catalog-status').textContent=e.message;$('#home-course-count').textContent='—';}})();

const form=$('#contact-form');
if(form){
 const checks={name:v=>v.length>=2&&v.length<=80?'':'Enter 2–80 characters.',email:v=>v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)?'':'Enter a valid email.',subject:v=>v.length>=3&&v.length<=120?'':'Enter 3–120 characters.',message:v=>v.length>=10&&v.length<=3000?'':'Enter 10–3000 characters.'};
 function validate(field){const error=checks[field.name](field.value.trim());field.setAttribute('aria-invalid',String(!!error));$('#'+field.name+'-error').textContent=error;return !error;}
 for(const name of Object.keys(checks)){const f=form.elements[name];f.addEventListener('blur',()=>validate(f));f.addEventListener('input',()=>{if(f.getAttribute('aria-invalid')==='true')validate(f);});}
 form.addEventListener('submit',async e=>{e.preventDefault();const invalid=Object.keys(checks).map(n=>form.elements[n]).filter(f=>!validate(f));if(invalid.length){invalid[0].focus();return;}const b=form.querySelector('button[type=submit]');busy(b,true);try{await api('/contact',{method:'POST',body:Object.fromEntries(new FormData(form))});status($('#form-status'),'Message saved successfully.');form.reset();}catch(e){status($('#form-status'),e.message,true);}finally{busy(b,false);}});
}

let registering=false;
function setAuthMode(mode){registering=mode;$('#auth-title').textContent=mode?'Create an account':'Welcome back';$('#auth-name').hidden=!mode;$('#auth-fullname').required=mode;$('#password-hint').hidden=!mode;$('#auth-password').autocomplete=mode?'new-password':'current-password';$('#auth-submit').textContent=mode?'Register →':'Sign in →';$('#login-tab').classList.toggle('active',!mode);$('#register-tab').classList.toggle('active',mode);$('#auth-status').hidden=true;}
if($('#auth-form')){
 $('#login-tab').addEventListener('click',()=>setAuthMode(false));$('#register-tab').addEventListener('click',()=>setAuthMode(true));
 $('#auth-form').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;const payload=Object.fromEntries(new FormData(f));if(registering&&payload.password.length<12){status($('#auth-status'),'Use a password of at least 12 characters.',true);return;}busy($('#auth-submit'),true);
 try{if(registering){await api('/auth/register',{method:'POST',body:payload});setAuthMode(false);$('#auth-password').value='';status($('#auth-status'),'Account created. Sign in to continue.');}else{const data=await api('/auth/login',{method:'POST',body:payload});token=data.token;sessionStorage.setItem(tokenKey,token);location.href='dashboard.html';}}catch(e){status($('#auth-status'),e.message,true);}finally{busy($('#auth-submit'),false);}});
}
let editId=null;
function editor(course){editId=course?.id||null;$('#editor-title').textContent=course?'Edit course':'Add course';$('#edit-title').value=course?.title||'';$('#edit-category').value=course?.category||'Frontend';$('#edit-level').value=course?.level||'Beginner';$('#edit-lessons').value=course?.lessons||1;$('#edit-description').value=course?.description||'';$('#edit-topics').value=(course?.topics||[]).join(', ');$('#editor-status').hidden=true;$('#edit-dialog').showModal();}
async function dashboard(){
 const note=$('#dash-status');if(!user){status(note,'Please sign in to access your dashboard.',true);const a=el('a',' Sign in →');a.href='login.html';note.append(a);$('#welcome').textContent='Sign in required';return;}
 $('#welcome').textContent='Welcome, '+user.name+' · '+(user.role==='admin'?'Admin':'User');$('#logout').hidden=false;$('#dash-content').hidden=false;
 try{
  const [stats,enroll]=await Promise.all([api('/courses/stats'),api('/enrollments',{auth:true})]);
  $('#dash-stats').replaceChildren(...[['Available courses',stats.total],['Total lessons',stats.total_lessons],['My enrollments',enroll.courses.length],['Average lessons / course',stats.average_lessons]].map(([label,value])=>{const m=el('div',undefined,'metric');m.append(el('strong',String(value)),el('span',label));return m;}));
  $('#enrolled-list').replaceChildren(...enroll.courses.map(c=>{const card=el('article',undefined,'card');card.append(el('h3',c.title),el('p',c.category+' · '+c.lessons+' lessons'));const b=el('button','Remove enrollment','small-action danger');b.addEventListener('click',async()=>{try{await api('/enrollments/'+c.id,{method:'DELETE',auth:true});await dashboard();}catch(e){status(note,e.message,true);}});card.append(b);return card;}));
  if(!enroll.courses.length)$('#enrolled-list').append(el('p','No courses enrolled yet.'));
  if(user.role==='admin'){
   $('#admin-panel').hidden=false;const [catalog,contacts]=await Promise.all([api('/courses?sort=newest'),api('/contact',{auth:true})]);
   $('#admin-courses').replaceChildren(...catalog.courses.map(c=>{const tr=el('tr');for(const v of [c.title,c.category,c.level,c.lessons])tr.append(el('td',String(v)));const td=el('td'),edit=el('button','Edit','small-action'),del=el('button','Delete','small-action danger');edit.addEventListener('click',()=>editor(c));del.addEventListener('click',async()=>{if(!confirm('Delete '+c.title+'? Related enrollments will also be removed.'))return;try{await api('/courses/'+c.id,{method:'DELETE',auth:true});status(note,'Course deleted.');await dashboard();}catch(e){status(note,e.message,true);}});td.append(edit,del);tr.append(td);return tr;}));
   $('#contact-messages').replaceChildren(...contacts.messages.map(c=>{const item=el('article',undefined,'message-item');item.append(el('h3',c.subject),el('div',c.name+' · '+c.email,'meta'),el('p',c.message));return item;}));if(!contacts.messages.length)$('#contact-messages').append(el('p','No messages yet.'));
  }
 }catch(e){status(note,e.message,true);}
}
if($('#dash-content')){
 $('#logout').addEventListener('click',async()=>{try{await api('/auth/logout',{method:'POST',auth:true});clearSession();location.href='login.html';}catch(e){clearSession();$('#dash-content').hidden=true;$('#logout').hidden=true;$('#welcome').textContent='Signed out locally';status($('#dash-status'),'Local token cleared. Server revocation was not confirmed: '+e.message,true);}});
 $('#new-course').addEventListener('click',()=>editor(null));$('#cancel-edit').addEventListener('click',()=>$('#edit-dialog').close());
 $('#course-form').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button[type=submit]');busy(b,true);const body={title:$('#edit-title').value,category:$('#edit-category').value,level:$('#edit-level').value,lessons:Number($('#edit-lessons').value),description:$('#edit-description').value,topics:$('#edit-topics').value.split(',').map(x=>x.trim()).filter(Boolean)};
 try{await api('/courses'+(editId?'/'+editId:''),{method:editId?'PUT':'POST',body,auth:true});$('#edit-dialog').close();status($('#dash-status'),'Course saved.');await dashboard();}catch(e){status($('#editor-status'),e.message,true);}finally{busy(b,false);}});
}
(async()=>{await verify();navUser();if($('#dash-content'))dashboard();if($('#auth-form')&&user)location.href='dashboard.html';})();
