(()=>{const c=window.SITE_CONFIG||{},h=document.documentElement;
if(c.SUPABASE_URL){h.classList.add('cv-wait');const st=document.createElement('style');st.textContent='.cv-wait body main,.cv-wait body .hero{visibility:hidden}';h.appendChild(st);}
const mostrar=()=>h.classList.remove('cv-wait');setTimeout(mostrar,2500);
const pronto=new Promise(ok=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',ok):ok());
const q=new URLSearchParams(location.search),convite=q.get('convite'),r=/^[A-Za-z0-9]{4}$/.test(convite||'')?convite.toUpperCase():q.get('ref');
try{if(r&&/^([a-f0-9]{10}|[A-Z0-9]{4})$/.test(r))localStorage.setItem('ref',r)}catch{}
document.addEventListener('click',e=>{const a=e.target.closest('a[href*="hotmart"]');let k;try{k=localStorage.getItem('ref')}catch{}
if(a&&k){const u=new URL(a.href);u.searchParams.set('sck',k);a.href=u}},true);
if(!c.SUPABASE_URL)return;
const p=location.pathname.replace(/index\.html$/,'').replace(/^\/|\/$/g,'');
fetch(c.SUPABASE_URL+'/rest/v1/site_conteudo?pagina=eq.'+encodeURIComponent(p),{headers:{apikey:c.SUPABASE_ANON_KEY}}).then(x=>x.ok?x.json():[]).then(async rows=>{await pronto;await Promise.all(rows.filter(o=>o.tipo==='img').map(o=>{const i=new Image();i.src=o.novo;return i.decode().catch(()=>{})}));rows.forEach(o=>{
if(o.tipo==='img')document.querySelectorAll('img').forEach(i=>{if(i.getAttribute('src')===o.original){i.removeAttribute('srcset');i.src=o.novo}});
else document.querySelectorAll('h1,h2,h3,p').forEach(t=>{if(!t.children.length&&t.textContent.trim()===o.original)t.textContent=o.novo})});mostrar()}).catch(mostrar)})();
// Liga o convite ao e-mail escrito nos formulários (para compras em Angola).
document.addEventListener('submit',e=>{const c=window.SITE_CONFIG||{};let k;try{k=localStorage.getItem('ref')}catch{}
const m=e.target.querySelector('input[type=email],input[name=email]');if(!k||!m||!m.value||!c.SUPABASE_URL)return;
fetch(c.SUPABASE_URL+'/rest/v1/rpc/guardar_convite',{method:'POST',keepalive:true,headers:{apikey:c.SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_codigo:k,p_email:m.value})}).catch(()=>{})},true);
// Registo de visitas (comportamento), ligado ao e-mail só quando a pessoa o escreve num formulário.
(()=>{const c=window.SITE_CONFIG||{};if(!c.SUPABASE_URL)return;let v;try{v=localStorage.getItem('vid')||crypto.randomUUID();localStorage.setItem('vid',v)}catch{return}
const env=email=>fetch(c.SUPABASE_URL+'/rest/v1/rpc/registar_visita',{method:'POST',keepalive:true,headers:{apikey:c.SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_v:v,p_pagina:location.pathname,p_email:email||null})}).catch(()=>{});
env();document.addEventListener('submit',e=>{const m=e.target.querySelector('input[type=email]');if(m?.value)env(m.value)},true)})();
addEventListener('load',()=>{if(new URLSearchParams(location.search).get('contacto'))document.querySelector('[data-modal-open="contact-modal"]')?.click()});
// Menu lateral: fechar arrastando para a direita. Usa o botão de fechar já existente.
(()=>{let x=null,y=null;
addEventListener('touchstart',e=>{const t=e.touches[0];if(e.touches.length===1&&e.target.closest('#menu')){x=t.clientX;y=t.clientY}else x=null},{passive:true});
addEventListener('touchend',e=>{if(x===null)return;const t=e.changedTouches[0],dx=t.clientX-x,dy=t.clientY-y;x=null;
if(dx>60&&dx>Math.abs(dy)*1.5)document.querySelector('#menu .menu-close')?.click()},{passive:true})})();
