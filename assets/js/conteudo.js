(()=>{const c=window.SITE_CONFIG||{};
const r=new URLSearchParams(location.search).get('ref');
try{if(r&&/^[a-f0-9]{10}$/.test(r))localStorage.setItem('ref',r)}catch{}
document.addEventListener('click',e=>{const a=e.target.closest('a[href*="hotmart"]');let k;try{k=localStorage.getItem('ref')}catch{}
if(a&&k){const u=new URL(a.href);u.searchParams.set('sck',k);a.href=u}},true);
if(!c.SUPABASE_URL)return;
const p=location.pathname.replace(/index\.html$/,'').replace(/^\/|\/$/g,'');
fetch(c.SUPABASE_URL+'/rest/v1/site_conteudo?pagina=eq.'+encodeURIComponent(p),{headers:{apikey:c.SUPABASE_ANON_KEY}}).then(x=>x.ok?x.json():[]).then(rows=>rows.forEach(o=>{
if(o.tipo==='img')document.querySelectorAll('img').forEach(i=>{if(i.getAttribute('src')===o.original){i.removeAttribute('srcset');i.src=o.novo}});
else document.querySelectorAll('h1,h2,h3,p').forEach(t=>{if(!t.children.length&&t.textContent.trim()===o.original)t.textContent=o.novo})})).catch(()=>{})})();
// Liga o convite ao e-mail escrito nos formulários (para compras em Angola).
document.addEventListener('submit',e=>{const c=window.SITE_CONFIG||{};let k;try{k=localStorage.getItem('ref')}catch{}
const m=e.target.querySelector('input[type=email],input[name=email]');if(!k||!m||!m.value||!c.SUPABASE_URL)return;
fetch(c.SUPABASE_URL+'/rest/v1/rpc/guardar_convite',{method:'POST',keepalive:true,headers:{apikey:c.SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_codigo:k,p_email:m.value})}).catch(()=>{})},true);
