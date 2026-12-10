const $=s=>document.querySelector(s);let D=null;const KEY='hub-answers';
const ans=()=>JSON.parse(localStorage.getItem(KEY)||'{}');const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function unlock(p){const r=await fetch('data.enc.json',{cache:'no-store'});const j=await r.json();
 const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveKey']);
 const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(j.salt),iterations:j.it,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
 return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(j.iv)},k,b64(j.ct))))}
$('#lf').onsubmit=async e=>{e.preventDefault();$('#err').textContent='';try{D=await unlock($('#pc').value);sessionStorage.setItem('hub-pc',$('#pc').value);start()}catch(x){$('#err').textContent='That passcode did not open it. Try again.'}};
$('#lockbtn').onclick=()=>{sessionStorage.clear();location.reload()};
const chip=s=>`<span class="chip ${s}">${{waiting:'Waiting on you',moving:'Moving',done:'Done',hold:'On hold'}[s]||s}</span>`;
const open=()=>D.approvals.filter(a=>!ans()[a.id]);
function start(){$('#lock').hidden=true;$('#app').hidden=false;$('#fresh').textContent='Last updated: '+D.updated+'. Close and reopen the app to see the newest.';render();addEventListener('hashchange',render)}
function render(){const r=(location.hash||'#/').slice(2)||'home';const n=open().length;
 $('#nav').innerHTML=[['home','Home'],['inbox','Inbox'+(n?`<span class=badge>${n}</span>`:'')],['projects','Projects'],['team','Team'],['message','Message']].map(([k,t])=>`<a href="#/${k==='home'?'':k}" class="${r===k?'on':''}">${t}</a>`).join('');
 $('#view').innerHTML=({home,inbox,projects,team,message}[r]||home)();bind();scrollTo(0,0)}
function dec(a){const x=ans()[a.id];return a.options.length?`<div class="opts">${a.options.map(o=>`<button data-a="${a.id}" data-v="${esc(o.value)}" class="${o.primary?'':'sec'} ${x&&x.v===o.value?'sel':''}">${esc(o.label)}</button>`).join('')}</div>${x?`<p class="sub">Saved: ${esc(x.l)}. Tap "Send my answers" in Inbox to pass it to Haj.</p>`:''}`:'<p class="sub">Reply to this in your chat with Haj.</p>'}
function home(){const c=s=>D.projects.filter(p=>p.status===s).length;const t=D.approvals.filter(a=>a.today&&!ans()[a.id]);
 return `<h1>Mr. Mourad's hub</h1><div class=stats><div class=stat><b>${open().length}</b><span>Waiting on you</span></div><div class=stat><b>${c('moving')}</b><span>Moving</span></div><div class=stat><b>${c('done')}</b><span>Done</span></div><div class=stat><b>${c('hold')}</b><span>On hold</span></div></div>
 <h2>Needs you today</h2>${t.map(a=>`<div class=card><div class=row><span class=name>${esc(a.title)}</span>${chip('waiting')}</div><p>${esc(a.detail)}</p>${dec(a)}</div>`).join('')||'<p>Nothing is waiting on you right now.</p>'}
 <h2>What just happened</h2><ul class=feed>${D.updates.map(u=>`<li><small>${esc(u.when)}</small>${esc(u.text)}</li>`).join('')}</ul>`}
function inbox(){return `<h2>Waiting on you (${open().length})</h2>${D.approvals.map(a=>{const x=ans()[a.id];return `<div class=card><div class=row><span class=name>${esc(a.title)}</span>${x?chip('done').replace('Done','Answered'):chip('waiting')}</div><div class=sub>${esc(a.project)}</div><p>${esc(a.detail)}</p>${dec(a)}</div>`}).join('')}
 <div class=note>Your taps are saved on this device. Tap below to send them to Haj in your chat.</div><button id=sendans>Send my answers</button>`}
let flt='all';
function projects(){const gs=[...new Set(D.projects.map(p=>p.group))];const L=D.projects.filter(p=>flt==='all'||p.status===flt);
 return `<div class=filters>${[['all','All'],['waiting','Waiting on you'],['moving','Moving'],['done','Done'],['hold','On hold']].map(([k,t])=>`<button data-f=${k} class="sec ${flt===k?'on':''}">${t}</button>`).join('')}</div>`+gs.map(g=>{const l=L.filter(p=>p.group===g);return l.length?`<h2>${esc(g)}</h2>`+l.map(p=>`<div class=card><div class=row><span class=name>${esc(p.title)}</span>${chip(p.status)}</div><p>${esc(p.summary)}</p>${p.latest?`<details><summary>Details</summary><p>${esc(p.latest)}</p></details>`:''}</div>`).join(''):''}).join('')}
function team(){return '<h2>Your team</h2>'+D.team.map(m=>`<div class=card><div class=row><span class=name>${esc(m.name)}</span>${chip(m.status)}</div><div class=sub>${esc(m.role)}</div><p>${esc(m.now)}</p><details><summary>Details</summary>${[['Working on',m.working],['Delivered',m.delivered],['Waiting for',m.pending]].map(([t,l])=>l.length?`<b>${t}</b><ul>${l.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`:'').join('')}</details></div>`).join('')}
function message(){return `<h2>Write to the team</h2><select id=to><option value="the whole team">The whole team</option>${D.team.map(m=>`<option>${esc(m.name.replace(/ .*$/,'').length>2?m.name:m.name)}</option>`).join('')}</select><textarea id=txt rows=5 placeholder="What do you want to say?"></textarea><button id=sendmsg>Send to Haj</button><div class=note>This opens your share sheet. Choose your chat with Haj and send. Replies come back in the chat, not here.</div>`}
async function share(text){try{if(navigator.share){await navigator.share({text});return}}catch(e){if(e.name==='AbortError')return}try{await navigator.clipboard.writeText(text);alert('Copied. Paste it in your chat with Haj.')}catch(e){prompt('Copy this and paste it in your chat:',text)}}
function bind(){document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=ans();a[b.dataset.a]={v:b.dataset.v,l:b.textContent};localStorage.setItem(KEY,JSON.stringify(a));render()});
 document.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{flt=b.dataset.f;render()});
 const s=$('#sendans');if(s)s.onclick=()=>{const a=ans();const t=D.approvals.filter(x=>a[x.id]).map(x=>`${x.title}: ${a[x.id].l}`);share(t.length?'My answers from the hub:\n'+t.join('\n'):'No answers yet.')};
 const m=$('#sendmsg');if(m)m.onclick=()=>{const t=$('#txt').value.trim();if(t)share(`Message for ${$('#to').value}: ${t}`)}}
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
const sp=sessionStorage.getItem('hub-pc');if(sp)unlock(sp).then(d=>{D=d;start()}).catch(()=>{});
