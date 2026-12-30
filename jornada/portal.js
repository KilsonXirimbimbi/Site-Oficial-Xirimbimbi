/* Área reservada da Jornada do Criador. Conteúdos privados são sempre filtrados por RLS. */
(() => {
'use strict';
// FOTOGRAFIAS DE FUNDO: troca aqui no código, ou no painel (A Série > Fotografias), que tem prioridade.
const FOTOS={foto_entrada:'../assets/images/jornada-lupa-horizontal.jpg',foto_entrada_tel:'../assets/images/jornada-lupa-vertical.jpg',foto_despedida:'../assets/images/xirimbimbi-retrato.jpg'};
const cfg=window.SITE_CONFIG||{}, app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=v=>/^https?:\/\//i.test(String(v||''))?esc(v):'';
let previewMode=false,settings={},sb,user,displayName='',needsPassword=false,chapters=[],modules=[],library=[],favorites=[],section='inicio',activeChapter=null,entitlement=null,supportSubject='';
const para=t=>String(t||'').split(/\n{2,}/).map(x=>x.trim()).filter(Boolean).map(x=>`<p>${esc(x).replace(/\n/g,'<br>')}</p>`).join('');
const trunc=(t,n)=>{t=String(t||'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).trimEnd()+'…':t;};
const foto=k=>`url(&quot;${esc(new URL(/^https:\/\//i.test(settings[k]||'')?settings[k]:FOTOS[k],location.href).href)}&quot;)`;
// Foto de perfil: armazenamento privado, só o próprio a lê. Chega como ficheiro, sem endereço público.
let avatar='',avatarDe='';
async function loadAvatar(){if(avatar)URL.revokeObjectURL(avatar);avatar='';avatarDe=user.id;try{const {data}=await sb.storage.from('avatars').download(user.id+'/foto.jpg');if(data)avatar=URL.createObjectURL(data);}catch{}}
async function quadrada(file){const bmp=await createImageBitmap(file,{imageOrientation:'from-image'}),m=Math.min(bmp.width,bmp.height),c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(bmp,(bmp.width-m)/2,(bmp.height-m)/2,m,m,0,0,512,512);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('imagem')),'image/jpeg',0.85));}
const CATS={filmes:'Filmes',series:'Séries',reels:'Reels',livros:'Livros',musica:'Música',artes_plasticas:'Artes plásticas',outras:'Outras'};
const img=(u,alt,cls)=>safeUrl(u)?`<img class="${cls||''}" src="${safeUrl(u)}" alt="${esc(alt||'')}" loading="lazy">`:'';
const empty=(s)=>`<div class="empty">${esc(s)}</div>`;
const tile=(action,pill,title,text)=>`<article class="card clickable" data-action="${action}" role="button" tabindex="0"><span class="pill">${esc(pill)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`;
const linkList=(arr)=>{const items=(Array.isArray(arr)?arr:[]).map(x=>typeof x==='string'?{title:x,url:x}:{title:x&&(x.title||x.label||x.name),url:x&&(x.url||x.href)}).filter(x=>safeUrl(x.url));return items.length?`<ul class="links">${items.map(x=>`<li><a class="link" href="${safeUrl(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title||x.url)}</a></li>`).join('')}</ul>`:'';};
const loading=msg=>{const forma=/fechar|guardar|proteger/i.test(msg)?'form':'inicio';app.innerHTML=`<main class="wait" data-forma="${forma}" aria-busy="true"><p role="status">${esc(msg)}</p><div class="molde" aria-hidden="true"><i></i><i></i><i></i><i></i></div></main>`;};
const btn=(label,action,cls='')=>`<button class="action ${cls}" data-action="${action}">${esc(label)}</button>`;
function authView(message=''){
 const angola=cfg.WHATSAPP_NUMBER?'https://wa.me/'+String(cfg.WHATSAPP_NUMBER).replace(/\D/g,'')+'?text='+encodeURIComponent(cfg.WHATSAPP_MESSAGE_JORNADA||'Olá! Quero comprar a Jornada do Criador em Angola.'):'#';
 const hotmart=cfg.HOTMART_URL||'#';
 app.innerHTML=`<main class="auth"><div class="auth-box"><h1>A Jornada do Criador</h1>${message?`<div class="notice">${esc(message)}</div>`:''}<div class="escolhas"><details class="e3" name="ac"><summary>Comprar acesso</summary><label class="field" style="display:flex;gap:.6rem;align-items:flex-start"><input id="portal-terms" type="checkbox" style="width:auto;margin-top:.3rem"><span>Li e concordo com os <button type="button" class="link" data-terms-open>termos de utilização e serviço</button>.</span></label><div class="grid" style="margin:1.2rem 0"><a id="portal-buy-angola" class="action primary" href="${esc(angola)}" aria-disabled="true" style="opacity:.45;pointer-events:none" target="_blank" rel="noopener">Comprar em Angola</a><a id="portal-buy-hotmart" class="action" href="${esc(hotmart)}" aria-disabled="true" style="opacity:.45;pointer-events:none" target="_blank" rel="noopener">Comprar na Hotmart</a></div></details><details class="e1" name="ac"><summary>Entrar na minha conta</summary><form id="login" style="margin-top:1rem"><label class="field"><span>E-mail</span><input name="email" type="email" required autocomplete="username"></label><label class="field"><span>Palavra-passe</span><input name="password" type="password" required autocomplete="current-password"></label><button class="action primary" type="submit">Entrar</button></form><p><a class="link" href="#" id="recover">Pedir novo acesso</a></p></details></div></div></main>`;
 const termsBtn=app.querySelector('[data-terms-open]');if(termsBtn)termsBtn.onclick=()=>document.querySelector('body > button[data-terms-open]')?.click();
 const tc=document.getElementById('portal-terms');if(tc)tc.onchange=()=>['portal-buy-angola','portal-buy-hotmart'].forEach(id=>{const a=document.getElementById(id);a.style.opacity=tc.checked?'1':'.45';a.style.pointerEvents=tc.checked?'auto':'none';a.setAttribute('aria-disabled',String(!tc.checked));});
 if(message){const d=app.querySelector('.e1');if(d)d.open=true;}
 const login=document.getElementById('login');if(login)login.onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);loading('A entrar na tua conta…');const {error}=await sb.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});if(error)return authView('Não foi possível iniciar sessão. Confirma o email e a palavra-passe.');if(window.XIRI_CODIGO_ACTIVO){emCodigo=true;await sb.auth.signOut({scope:'local'});await entrarComCodigo(String(f.get('email')));}else await sb.rpc('libertar_sessao',{p_todas:true});await bootSession();};
 const recover=document.getElementById('recover');if(recover)recover.onclick=async e=>{e.preventDefault();const email=document.querySelector('#login [name=email]').value.trim();if(!email){authView('Introduz o teu email no formulário de entrada e volta a seleccionar «Pedir novo acesso».');return;}if(window.XIRI_CODIGO_ACTIVO){emCodigo=true;await entrarComCodigo(email);needsPassword=true;const {data:{user:u}}=await sb.auth.getUser();user=u;setPasswordView();return;}await pedirCodigo(email);};
}
// LINK: 1 hora (igual a LINK_VALIDADE e ao Supabase), uso único, máximo de 3 pedidos por hora.
function expiredView(message=''){
 app.innerHTML=`<main class="auth"><div class="auth-box"><h1>O link expirou</h1><div class="panel-box"><p>Sem stress, cria. Escreve o teu e-mail e mandamos um novo.</p>${message?`<div class="notice" role="status">${esc(message)}</div>`:''}<form id="again"><label class="field"><span>E-mail</span><input name="email" type="email" required autocomplete="username"></label><button class="action primary" type="submit">Enviar novo link</button></form><ul class="rules"><li>Cada link dura 1 hora e só funciona uma vez.</li><li>O link novo apaga o anterior.</li><li>Podes pedir até 3 por hora.</li></ul><p><button class="link" type="button" id="to-login">Já tenho palavra-passe</button></p></div></div></main>`;
 document.getElementById('to-login').onclick=()=>authView();
 document.getElementById('again').onsubmit=async e=>{e.preventDefault();const email=String(new FormData(e.target).get('email')||'').trim(),b=e.target.querySelector('button');b.disabled=true;b.textContent='A enviar o código…';await pedirCodigo(email);};
}
// Recuperação com código de utilização única (o Supabase guarda-o e valida-o).
// Travão a robôs: antes de pedir o código, o aparelho resolve uma pequena conta (cerca de um segundo).
async function prova(email){const t=Date.now(),enc=new TextEncoder();for(let n=0;;n++){const h=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(`${email.toLowerCase()}|${t}|${n}`)));if(!h[0]&&h[1]<4)return `${t}.${n}`;}}
async function pedirCodigo(email,aviso=''){
 let r,j={};try{r=await fetch('/api/auth/recover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,prova:await prova(email)})});j=await r.json();}catch(e){console.error(e);}
 if(!r?.ok||!j.ok)return authView(j.error==='demasiados_pedidos'?'Fizeste muitos pedidos seguidos. Espera 15 minutos.':'Não foi possível enviar o código. Tenta dentro de instantes.');
 codigoView(email,aviso);
}
function codigoView(email,aviso='',tentativas=0){
 app.innerHTML=`<main class="auth"><div class="auth-box"><h1>Escreve o código</h1><div class="panel-box"><p>Se o e-mail estiver registado, o código vai a caminho. Vê também o spam.</p>${aviso?`<div class="notice" role="status">${esc(aviso)}</div>`:''}<form id="codigo"><label class="field"><span>Código</span><input name="c" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" maxlength="10" required></label><button class="action primary" type="submit">Confirmar</button></form><p><button class="link" type="button" id="outro">Enviar outro código</button> <button class="link" type="button" id="voltar">Voltar</button></p></div></div></main>`;
 app.querySelector('#voltar').onclick=()=>authView();
 app.querySelector('#outro').onclick=()=>pedirCodigo(email,'Pedimos um código novo. O anterior deixa de funcionar.');
 app.querySelector('#codigo').onsubmit=async e=>{e.preventDefault();const token=e.target.c.value.trim();e.target.querySelector('button').disabled=true;
  emCodigo=true;const {data,error}=await sb.auth.verifyOtp({email,token,type:'recovery'});emCodigo=false;
  if(error)return tentativas>=4?authView('Demasiadas tentativas. Pede um código novo.'):codigoView(email,'Código errado ou expirado.',tentativas+1);
  needsPassword=true;await sb.rpc('libertar_sessao',{p_todas:true});user=data.user;setPasswordView();};
}
// Dispositivos: regista este e avisa por e-mail se for novo. Uma falha aqui nunca impede a entrada.
let dispositivoFeito='',registo=Promise.resolve();
const idAparelho=()=>{let d=localStorage.getItem('xiri-dispositivo');if(!d){d=crypto.randomUUID();localStorage.setItem('xiri-dispositivo',d);}return d;};
async function esteHash(){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.id+idAparelho()));return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('');}
function registarDispositivo(){
 if(dispositivoFeito===user.id)return registo;dispositivoFeito=user.id;
 return registo=(async()=>{try{const {data:{session}}=await sb.auth.getSession();
  const resp=await fetch('/api/auth/device',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({device:idAparelho()})});const j=await resp.json().catch(()=>({}));if(j.device)localStorage.setItem('xiri-dispositivo',j.device);}catch(e){console.error(e);}})();
}
async function aparelhos(){const {data,error}=await sb.from('security_devices').select('device_hash,label,city,country,first_seen,last_seen').order('last_seen',{ascending:false}).limit(10);if(error)throw error;return data||[];}
const onde=x=>[x.city,x.country].filter(Boolean).join(', ')||'local desconhecido';
const quando=v=>new Date(v).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const vistos=()=>{try{return JSON.parse(localStorage.getItem('xiri-vistos')||'[]');}catch{return [];}};
const marcarVisto=h=>{try{localStorage.setItem('xiri-vistos',JSON.stringify([...vistos(),h].slice(-30)));}catch{}};
async function protegerConta(){const email=user.email;loading('A proteger a tua conta…');await sb.rpc('libertar_sessao',{p_todas:true});await sb.auth.signOut({scope:'global'});await pedirCodigo(email,'Escreve o código para criares outra palavra-passe.');}
async function avisarEquipa(hash){try{const {data:{session}}=await sb.auth.getSession();const r=await fetch('/api/auth/alerta',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({device_hash:hash})});return r.ok;}catch{return false;}}
function naoFuiEu(x){
 const d=document.createElement('dialog');d.className='seg-dlg';
 d.innerHTML=`<h3>Não foste tu?</h3><p>${esc(x.label)}, ${esc(onde(x))}, ${esc(quando(x.last_seen))}</p><button type="button" class="action primary" data-m>Mudar a palavra-passe</button><button type="button" class="action" data-a>Avisar a equipa</button><button type="button" class="link" data-f>Fechar</button><p class="notice" role="status" hidden></p>`;
 const n=d.querySelector('.notice'),diz=t=>{n.hidden=false;n.textContent=t;};
 d.querySelector('[data-f]').onclick=()=>d.close();d.onclose=()=>d.remove();
 d.querySelector('[data-a]').onclick=async e=>{e.target.disabled=true;diz('A avisar…');const ok=await avisarEquipa(x.device_hash);e.target.disabled=ok;diz(ok?'A equipa foi avisada. Muda também a palavra-passe.':'Não foi possível avisar. Escreve-nos em Ajuda.');};
 d.querySelector('[data-m]').onclick=async e=>{e.target.disabled=true;diz('A avisar a equipa…');await avisarEquipa(x.device_hash);d.close();await protegerConta();};
 document.body.append(d);d.showModal();
}
// Onde e em que aparelho a conta foi aberta. O sistema não sabe quem era a pessoa.
async function actividade(box){
 let lista,meu;try{await registo;meu=await esteHash();lista=await aparelhos();}catch{lista=null;}
 if(!box.isConnected)return;
 if(!lista){box.innerHTML='<div class="seg"><h3>Onde a tua conta foi aberta</h3><p>Ainda não está disponível.</p></div>';return;}
 box.innerHTML=`<div class="seg"><h3>Onde a tua conta foi aberta</h3><ul>${lista.map((x,i)=>`<li><span><b>${esc(x.label)}</b><small>${esc(onde(x))} · ${esc(quando(x.last_seen))}</small></span>${x.device_hash===meu?'<em>Este aparelho</em>':`<button type="button" class="xbtn" data-i="${i}">Não fui eu</button>`}</li>`).join('')||'<li>Sem registos.</li>'}</ul></div>`;
 box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>naoFuiEu(lista[+b.dataset.i]));
}
// Na página inicial: entradas em aparelhos que apareceram depois deste.
async function alertaEntrada(c){
 try{await registo;const meu=await esteHash(),lista=await aparelhos(),eu=lista.find(x=>x.device_hash===meu);if(!eu)return;
  const limite=Date.now()-14*864e5,x=lista.find(y=>y.device_hash!==meu&&y.first_seen>eu.first_seen&&Date.parse(y.first_seen)>limite&&!vistos().includes(y.device_hash));
  if(!x||!c.isConnected||c.querySelector('.seg-aviso'))return;
  const d=document.createElement('div');d.className='seg-aviso';d.setAttribute('role','alert');
  d.innerHTML=`<span><b>Entrada num aparelho novo</b><small>${esc(x.label)} · ${esc(onde(x))} · ${esc(quando(x.first_seen))}</small></span><button type="button" class="xbtn" data-s>Fui eu</button><button type="button" class="action primary" data-n>Não fui eu</button>`;
  marcarVisto(x.device_hash);
  d.querySelector('[data-s]').onclick=()=>{marcarVisto(x.device_hash);d.remove();};
  d.querySelector('[data-n]').onclick=()=>naoFuiEu(x);
  c.prepend(d);
 }catch(e){console.error(e);}
}
// Um só dispositivo: enquanto a conta estiver aberta num, os outros não entram (ver SQL sessao-unica.sql).
const OCUPADA='Esta sessão foi fechada porque a tua conta está aberta noutro dispositivo. Se não foste tu, usa «Pedir novo acesso» e muda a palavra-passe.';
async function sessaoUnica(){try{const u=await sb.auth.getUser();if(!(u.error&&(u.error.code==='session_not_found'||u.error.status===403))){const {data,error}=await sb.rpc('ocupar_sessao');if(error){console.error('ocupar_sessao',error.message);return true;}if(data!==false)return true;}}catch{return true;}avisarEFechar();return false;}
let emCodigo=false,aFechar=false;
async function entrarComCodigo(email){await window.XiriCodigo(sb,email,app);emCodigo=false;await sb.rpc('libertar_sessao',{p_todas:true});}
function avisarEFechar(){if(aFechar)return;aFechar=true;let s=15;const d=document.createElement('div');d.setAttribute('role','alert');d.style.cssText='position:fixed;inset:0;z-index:99999;background:#2a1800;color:#fff;display:grid;place-content:center;text-align:center;padding:24px';document.body.append(d);const pinta=()=>d.textContent='A tua conta foi aberta noutro dispositivo. Esta sessão fecha em '+s+' segundos.';pinta();const t=setInterval(async()=>{if(--s>0)return pinta();clearInterval(t);await sb.auth.signOut({scope:'local'});user=null;d.remove();aFechar=false;authView(OCUPADA);},1000);}
setInterval(()=>{if(user)sessaoUnica();},20000);
document.addEventListener('visibilitychange',()=>{if(user&&!document.hidden)sessaoUnica();});
const conviteGuardado=()=>{try{const r=localStorage.getItem('ref')||'';return /^[A-Z0-9]{4}$/.test(r)?r:'';}catch{return '';}};
function setPasswordView(message=''){
 app.innerHTML=`<main class="auth"><div class="eyebrow">A Jornada do Criador</div><h1>${user?.user_metadata?.password_set===false?'Bem-vindo, cria':'Cria a tua palavra-passe'}</h1><p>Escolhe uma palavra-passe para entrares sempre que quiseres.</p>${message?`<div class="notice">${esc(message)}</div>`:''}<form id="setpw"><label class="field"><span>Nova palavra-passe (mínimo 8 caracteres)</span><input name="password" type="password" minlength="8" required autocomplete="new-password"></label><label class="field"><span>Repete a palavra-passe</span><input name="again" type="password" minlength="8" required autocomplete="new-password"></label>${user?.user_metadata?.password_set?'':`<label>Código de quem te convidou (opcional)<input name="pin" value="${esc(conviteGuardado())}" maxlength="4" pattern="[A-Za-z0-9]{4}" autocapitalize="characters" autocomplete="off"></label><p>Se um amigo te deu um código de 4 letras e números, escreve-o aqui. Com a tua compra paga, ele ganha 10% de desconto.</p>`}<button class="action primary" type="submit">Guardar e entrar</button></form></main>`;
 document.getElementById('setpw').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),pw=String(f.get('password')||''),again=String(f.get('again')||'');
  if(pw.length<8)return setPasswordView('A palavra-passe precisa de pelo menos 8 caracteres.');
  if(pw!==again)return setPasswordView('As duas palavras-passe não coincidem.');
  const pin=String(f.get('pin')||'').trim();
   loading('A guardar a tua palavra-passe…');
  const {error}=await sb.auth.updateUser({password:pw,data:{password_set:true}});
   if(!error&&/^[A-Za-z0-9]{4}$/.test(pin)){const {data:v,error:ev}=await sb.rpc('usar_pin',{p_pin:pin});if(ev||!v)alert('A palavra-passe foi guardada, mas o código de convite não foi aceite. Confirma-o em Minha conta, nos convites.');}
  if(error)return setPasswordView({same_password:'Essa já era a tua palavra-passe. Escolhe outra.',weak_password:'Palavra-passe demasiado fraca. Junta letras e números.',session_not_found:'A sessão terminou. Volta a pedir o código.',reauthentication_needed:'Por segurança, volta a pedir o código e tenta outra vez.'}[error.code]||'Não foi possível guardar. Motivo: '+(error.message||'desconhecido'));
  needsPassword=false;await sb.rpc('libertar_sessao',{p_todas:true});await sb.auth.signOut({scope:'others'});await bootSession();};
}
async function loadData(){
 const [c,m,l,f,st]=await Promise.all([
  sb.from('journey_chapters').select('*').eq('published',true).order('sort'),
  sb.from('journey_modules').select('*').eq('published',true).order('sort'),
  sb.from('library_items').select('*').eq('published',true).order('created_at',{ascending:false}),
  sb.from('library_favorites').select('library_item_id'),
  sb.from('journey_settings').select('key,value')
 ]);
 for(const x of [c,m,l,f])if(x.error)throw x.error;
 settings={};((st&&!st.error&&st.data)||[]).forEach(x=>{settings[x.key]=x.value;});chapters=c.data||[];modules=m.data||[];library=l.data||[];favorites=(f.data||[]).map(x=>x.library_item_id);
 await window.XiriNotas?.carregar(sb,user);
}
async function bootSession(){
 const {data:{user:u}}=await sb.auth.getUser();user=u;if(!user)return authView();
 if(user.user_metadata?.password_set===false){needsPassword=true;return setPasswordView();}
 loading('A abrir a tua Jornada, cria…');
 if(!await sessaoUnica())return;
 registarDispositivo();
 const {data:access,error}=await sb.from('journey_entitlements').select('id,source,created_at').eq('user_id',user.id).eq('status','active');
 if(error)throw error;
 entitlement=access?.find(x=>x.source==='angola_order')||access?.find(x=>x.source==='hotmart')||access?.[0]||null;
 if(!access?.length){
  // Administradores podem pré-visualizar a área exactamente como o participante a vê.
  try{const {data:adm}=await sb.from('admins').select('user_id').eq('user_id',user.id).limit(1);previewMode=!!(adm&&adm.length);}catch(e){previewMode=false;}
 }
 if(!access?.length&&!previewMode){authView('A tua conta existe, mas ainda não tem acesso activo. Podes comprar através de uma das opções acima ou contactar o apoio se já pagaste.');return;}
 try{const {data:pf}=await sb.from('profiles').select('display_name').eq('id',user.id).maybeSingle();displayName=(pf&&pf.display_name)||'';}catch(e){displayName='';}
 if(displayName&&user.email&&displayName.toLowerCase()===user.email.split('@')[0].toLowerCase())displayName='';
 await loadData();await loadAvatar();const m=new URLSearchParams(location.search).get('mapa');if(m&&chapters.some(x=>String(x.id)===m)){section='episodio';activeChapter=m;abrirMapaLogo=true;}const ir=new URLSearchParams(location.search).get('ir');if(['biblioteca','mensagens','ajuda'].includes(ir))section=ir;render();
}
const NAV_ICONS={feed:'<rect x="4" y="3" width="16" height="7" rx="2"/><rect x="4" y="14" width="16" height="7" rx="2"/>',notas:'<path d="M5 3h10l4 4v14H5z"/><path d="M9 10h6M9 14h6M9 18h3"/>',mensagens:'<path d="M4 5h16v11H10l-6 4z"/><path d="M8 9h8M8 12.5h5"/>',inicio:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',sino:'<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',rever:'<path d="M5 12a7 7 0 1 0 2-5M5 4v4h4"/>',site:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 3 3 13 0 16M12 4c-3 3-3 13 0 16"/>',proximas:'<path d="M5 6l7 6-7 6zM13 6l7 6-7 6z"/>',temporadas:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',biblioteca:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 1 16-4 .5z"/>',favoritos:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',conta:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',ajuda:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-1.1 1.1-1.9 1.5-1.9 3.3M12 17.5v.1"/>'};
const navIcon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${NAV_ICONS[k]}</svg>`;
let menuOpen=false;
function setMenu(open){menuOpen=open;const m=document.getElementById('member-menu'),t=document.getElementById('member-toggle');if(!m||!t)return;m.hidden=!open;t.setAttribute('aria-expanded',String(open));}
// O gesto de voltar do telemóvel regressa à secção anterior, sem sair da área.
let marca=null;
addEventListener('popstate',e=>{if(window.XiriEpisodio?.voltouAtras())return;const v=e.state;if(!v?.s||!user||!document.getElementById('content'))return;section=v.s;libCat=v.l;activeChapter=v.c||null;marca=v.s+'|'+(v.l||'')+'|'+(v.c||'');render();window.scrollTo(0,0);});
function render(){
 menuOpen=false;
 const chaveNav=section+'|'+(libCat||'')+'|'+(activeChapter||'');if(chaveNav!==marca){history[marca===null?'replaceState':'pushState']({s:section,l:libCat,c:activeChapter},'');marca=chaveNav;}
 const items=[['conta','Minha conta'],['biblioteca','Biblioteca'],['avisos','Notificações e alertas'],['proximas','Aceder a novas temporadas'],['favoritos','Favoritos'],['ajuda','Ajuda'],['rever','Rever a visita']];
 const current=section==='inicio'||section==='episodio'?'temporadas':section;
 app.innerHTML=`<div class="shell"><header class="top"><div class="brand">XIRIMBIMBI</div><nav class="top-nav" aria-label="Navegação"><button class="icon-btn" id="member-toggle" aria-label="Menu" aria-expanded="false" aria-controls="member-menu"><span class="burger" aria-hidden="true"></span><em class="sino-bola" hidden></em></button></nav><div class="member-menu" id="member-menu" hidden>${items.map(([k,t])=>`<button data-section="${k}" class="${current===k?'active':''}">${k==='conta'&&avatar&&avatarDe===user.id?`<img class="topo-foto" src="${avatar}" alt="">`:navIcon(k==='avisos'?'sino':k)}<span>${t}</span>${k==='mensagens'?'<em class="bola" hidden></em>':''}</button>`).join('')}<a href="../">${navIcon('site')}<span>Site</span></a><small>${esc(user.email||'')}</small>${btn('Sair','logout')}</div></header><nav class="barra-baixo" aria-label="Atalhos">${[['inicio','Casa'],['feed','Feed'],['mais','Adicionar'],['mensagens','Mensagens'],['notas','Notas']].map(([k,t])=>k==='mais'?`<button type="button" id="mais" aria-label="Adicionar">+</button>`:`<button data-section="${k}" aria-label="${t}" class="${current===k||(k==='inicio'&&current==='temporadas')?'active':''}">${navIcon(k)}<span>${t}</span>${k==='mensagens'?'<em class="bola" hidden></em>':''}</button>`).join('')}</nav>${previewMode?'<div class="preview-bar" role="status">Pré-visualização do administrador: vês o que o participante vê (só o conteúdo publicado).</div>':''}<div class="layout"><main class="content" id="content"></main></div><footer class="m-foot"></footer></div>`;
 
  document.getElementById('member-toggle').onclick=()=>setMenu(!menuOpen);
 document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{if(b.dataset.section==='rever'){section='inicio';activeChapter=null;render();window.scrollTo(0,0);window.XiriRever();return;}if(b.dataset.section==='avisos')window.XiriAba='avisos';section=b.dataset.section==='avisos'?'mensagens':b.dataset.section==='temporadas'?'inicio':b.dataset.section;activeChapter=null;libCat=null;render();window.scrollTo(0,0);});
 const c=document.getElementById('content');
 // A entrada suave só acontece quando se muda de página, não a cada actualização.
 const vista=section+'|'+(activeChapter||'')+'|'+(libCat||'');if(vista!==vistaAnterior){vistaAnterior=vista;c.classList.add('entra');}
 if(section!=='inicio')window.XiriEpisodio.previas(document.createElement('div'));
 if(section!=='episodio')document.body.classList.remove('mapa-cheio');
 if(section==='episodio')episodeView(c);
 else if(section==='inicio'){home(c);window.XiriEpisodio.previas(c);alertaEntrada(c);window.XiriGuia?.(c,s=>{section=s;activeChapter=null;render();window.scrollTo(0,0);});setTimeout(()=>window.XiriNovidades?.(s=>{section=s;render();window.scrollTo(0,0);}),1500);}
 else if(section==='mapa')mapView(c);
 else if(section==='notas')window.XiriNotas.area(c,{aoAbrirOrigem:abrirOrigem});
 else if(section==='biblioteca'||section==='favoritos')libraryView(c,section==='favoritos');
 else if(section==='proximas')proximas(c);
  else if(section==='conta')account(c);
 else if(section==='feed')window.XiriFeed(c);
 else if(section==='ajuda')supportView(c);
 else if(section==='mensagens')messagesView(c);
 if(section!=='mensagens')window.XiriSocial?.parar();
 contador();
}
// Pergunta por onde aceder: Angola (WhatsApp) ou Hotmart.
 function escolher(n,link){
  const num=String(cfg.WHATSAPP_NUMBER||'').replace(/\D/g,''),d=document.createElement('dialog');d.className='aceder';
  d.innerHTML=`<h2>Temporada ${Number(n)}</h2><p>Onde queres aceder?</p><button type="button" class="xbtn" data-angola="${Number(n)}">Aceder em Angola</button><a class="xbtn" target="_blank" rel="noopener" href="${safeUrl(link)}">Aceder na Hotmart</a>`;
  d.onclick=e=>{if(e.target===d||e.target.closest('a,button'))d.close();};d.onclose=()=>d.remove();document.body.append(d);d.showModal();
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-aceder]');if(b)escolher(b.dataset.aceder,b.dataset.link);});
 // Sem ecrã próprio: há temporada nova, pergunta onde comprar; não há, avisa e fica onde está.
 function aviso(txt){
  document.querySelector('.aviso-topo')?.remove();
  const d=document.createElement('div');d.className='aviso-topo';d.setAttribute('role','status');d.textContent=txt;document.body.append(d);
  setTimeout(()=>d.remove(),4000);
 }
 async function novas(){
  const {data,error}=await sb.rpc('temporadas_loja');
  const t=(data||[]).find(x=>safeUrl(x.link));
  if(t)escolher(t.numero,t.link);
  else aviso(error?'Não foi possível ver as temporadas agora. Tenta mais tarde.':'Já tens todas as temporadas disponíveis.');
 }
 document.addEventListener('click',e=>{if(!e.target.closest('[data-section="proximas"]'))return;e.stopPropagation();setMenu(false);novas();},true);
 // "+": criar a partir de qualquer ecrã.
 function adicionar(){
  const d=document.createElement('dialog');d.className='leque';d.setAttribute('aria-label','Adicionar');
  d.innerHTML='<button type="button" data-novo="nota">Nota</button><button type="button" data-novo="video">Vídeo no Feed</button>';
  const fechar=()=>{d.classList.add('sai');setTimeout(()=>d.close(),160);};d.oncancel=e=>{e.preventDefault();fechar();};
  d.onclick=e=>{const b=e.target.closest('button');if(!b&&e.target!==d)return;if(!b)return fechar();d.close();const n=b?.dataset.novo;if(n==='nota')window.XiriNotas.abrir({});else if(n){document.querySelector(`.barra-baixo [data-section="${n==='video'?'feed':n}"]`).click();if(n==='video')setTimeout(()=>document.querySelector('.fd-publicar, #content .action.primary')?.click(),100);}};
  d.onclose=()=>d.remove();document.body.append(d);d.showModal();
 }
 if(!window.__barra)window.__barra=true,document.addEventListener('click',e=>{if(e.target.closest('#mais'))adicionar();else if(e.target.closest('#sino')){window.XiriAba='avisos';section='mensagens';activeChapter=null;render();window.scrollTo(0,0);}});
 async function sino(){if(!user)return;const {data}=await sb.from('xiri_notificacoes').select('id').eq('lida',false).limit(10);const n=(data||[]).length;document.querySelectorAll('.sino-bola').forEach(b=>{b.hidden=!n;b.textContent=n>9?'9+':n;});}
 async function contador(){sino();if(!user||!window.XiriSocial)return;const n=await window.XiriSocial.naoLidas(sb,user);document.querySelectorAll('.shell .bola').forEach(b=>{b.hidden=!n;b.textContent=n>9?'9+':n;});}
setInterval(()=>{if(user&&!document.hidden)contador();},20000);
window.XiriAbrirMensagens=()=>{section='mensagens';activeChapter=null;render();window.scrollTo(0,0);};
// Da nota para o sítio onde foi escrita.
function abrirOrigem(n){
 if(n.tipo==='mapa'){const ch=chapters.find(x=>String(x.id)===n.ref_id);if(!ch)return alert('Esse mapa já não está disponível. A nota continua guardada.');irEpisodio(ch.id);return;}
 const item=library.find(x=>String(x.id)===n.ref_id);if(!item)return alert('Essa referência já não está disponível. A nota continua guardada.');
 section='biblioteca';libCat=item.category||'outras';render();document.querySelector(`[data-ref="${CSS.escape(n.ref_id)}"]`)?.scrollIntoView({block:'center'});
}
const verNotas=()=>{section='notas';activeChapter=null;render();window.scrollTo(0,0);};
function messagesView(c){c.innerHTML=`<h1>${window.XiriAba==='avisos'?'Notificações':'Mensagens e amigos'}</h1><div id="chat-box"><span class="xspin" role="status" aria-label="A carregar"></span></div>`;window.XiriSocial.chat(c.querySelector('#chat-box'),{sb,user,aoLer:contador});}
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false);});
document.addEventListener('click',e=>{if(menuOpen&&!e.target.closest('#member-menu,#member-toggle'))setMenu(false);});

document.addEventListener('click',e=>{if(!e.target.closest('#ver-termos'))return;e.stopPropagation();document.querySelector('body > button[data-terms-open]')?.click();},true);
 function supportView(c){
 c.innerHTML=`<div class="eyebrow">Apoio e acompanhamento</div><h1>Precisas de reportar alguma coisa?</h1><button type="button" id="ver-termos" class="liga">Termos e serviços</button><p>Conta-me o que aconteceu. Podes anexar uma imagem para ajudar a explicar o problema.</p><form id="support-form" class="card" style="max-width:760px"><label class="field"><span>Assunto</span><input name="subject" maxlength="140" required placeholder="Ex.: Não consigo abrir um módulo"></label><label class="field"><span>Mensagem</span><textarea name="message" minlength="10" maxlength="5000" rows="6" required placeholder="Explica o que aconteceu…"></textarea></label><label class="field"><span>Imagem (opcional, JPG, PNG ou WebP até 5 MB)</span><input name="attachment" type="file" accept="image/jpeg,image/png,image/webp"></label><button class="action primary" type="submit">Enviar pedido</button><p class="notice" id="support-status" role="status" hidden></p></form><h2 style="margin-top:2rem">Os teus pedidos</h2><div id="support-history"><span class="xspin" role="status" aria-label="A carregar"></span></div>`;
 if(supportSubject){c.querySelector('#support-form [name=subject]').value=supportSubject;supportSubject='';}
 const form=c.querySelector('#support-form'),status=c.querySelector('#support-status'),history=c.querySelector('#support-history');
 sb.from('journey_support_requests').select('id,subject,status,created_at,resposta').order('created_at',{ascending:false}).then(({data,error})=>{history.innerHTML=error?empty('Não foi possível carregar os pedidos.'):data?.length?data.map(x=>`<article class="card"><div class="row"><b>${esc(x.subject)}</b><span class="pill">${esc(x.status.replace('_',' '))}</span></div>${x.resposta?`<p>${esc(x.resposta)}</p>`:''}<small>${new Date(x.created_at).toLocaleString('pt-PT')}</small></article>`).join(''):empty('Ainda não enviaste nenhum pedido.');});
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button[type=submit]');b.disabled=true;status.hidden=false;status.textContent='A enviar o teu pedido à equipa…';try{let path=null;const file=form.elements.namedItem('attachment').files[0];if(file){if(file.size>5242880)throw new Error('A imagem ultrapassa 5 MB.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Formato de imagem não permitido.');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';path=user.id+'/'+crypto.randomUUID()+'.'+ext;const up=await sb.storage.from('support-attachments').upload(path,file,{contentType:file.type,upsert:false});if(up.error)throw up.error;}
 const ins=await sb.from('journey_support_requests').insert({user_id:user.id,email:user.email,subject:form.elements.namedItem('subject').value.trim(),message:form.elements.namedItem('message').value.trim(),attachment_path:path});if(ins.error)throw ins.error;form.reset();status.textContent='Recebemos a sua reclamação, meu cria.';const fresh=await sb.from('journey_support_requests').select('id,subject,status,created_at,resposta').order('created_at',{ascending:false});history.innerHTML=(fresh.data||[]).map(x=>`<article class="card"><div class="row"><b>${esc(x.subject)}</b><span class="pill">${esc(x.status.replace('_',' '))}</span></div>${x.resposta?`<p>${esc(x.resposta)}</p>`:''}<small>${new Date(x.created_at).toLocaleString('pt-PT')}</small></article>`).join('')||empty('Ainda não enviaste nenhum pedido.');
 }catch(err){console.error(err);status.textContent='Não foi possível enviar. Confirma a migração v18 e tenta novamente.';}finally{b.disabled=false;}};
}

function seriesCard(){
 const t=settings.series_title||'A Série',txt=settings.series_text||'Acompanha o percurso e regressa aos capítulos sempre que precisares.',im=settings.series_image,link=settings.series_link;
 return `<article class="series-card">${im?img(im,t,'series-img'):''}<div class="series-body"><h2>${esc(t)}</h2><p>${esc(txt)}</p>${safeUrl(link)?`<div><a class="action primary" href="${safeUrl(link)}" target="_blank" rel="noopener noreferrer">Ver a série</a></div>`:''}</div></article>`;
}
let openSeason;
function seasons(){return [...new Set(chapters.map(x=>x.season||1))].sort((x,y)=>x-y);}
const MAPA='<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',PLAY='<path d="m8 5 11 7-11 7z"/>';
function chapterCard(ch,i){
 return `<article class="chapter-card tile-card" data-previa="${safeUrl(ch.preview_url||'')}"><button class="tile-open" data-action="chapter:${ch.id}">${ch.cover_url?img(ch.cover_url,'','tile-img'):''}<span class="tile-text"><small>Episódio ${String(i+1).padStart(2,'0')}</small><strong>${esc(ch.title)}</strong><em>Abrir episódio</em></span></button><button class="tile-map" data-action="mapchapter:${ch.id}" aria-label="Abrir o mapa de ${esc(ch.title)}">${svg(MAPA)}Mapa</button></article>`;
}
function home(c){
 const list=seasons();if(openSeason===undefined)openSeason=list[0];
 const blocks=list.map(n=>{const open=openSeason===n,cs=chapters.filter(x=>(x.season||1)===n);
  return `<section class="season${open?' open':''}"><button class="season-head" data-action="temporada:${n}" aria-expanded="${open}"><span>Temporada ${n}</span><i class="chev" aria-hidden="true"></i></button>${open?`<div class="season-body">${n===list[0]&&(settings.series_title||settings.series_image||settings.series_link)?seriesCard():''}<div class="chapter-grid">${cs.map(ch=>chapterCard(ch,chapters.indexOf(ch))).join('')}</div></div>`:''}</section>`;}).join('');
 c.innerHTML=`<section class="hello" style="--foto:${foto('foto_entrada')};--foto-tel:${foto('foto_entrada_tel')}"><h1>Olá${displayName?', '+esc(displayName.split(' ')[0]):', cria'}.</h1><p>Que bom ter-te aqui. Puxa uma cadeira: por onde queres pegar hoje?</p></section>${list.length?blocks:empty('Ainda não há capítulos publicados.')}`;
}

let abrirMapaLogo=false;
function irEpisodio(id,comMapa){const ch=chapters.find(x=>String(x.id)===String(id));if(!ch)return;openSeason=ch.season||1;section='episodio';activeChapter=String(ch.id);abrirMapaLogo=!!comMapa;render();window.scrollTo(0,0);}
function episodeView(c){
 window.XiriEpisodio.ver(c,{sb,chapters,id:activeChapter,abrirLogo:abrirMapaLogo,
  hot:(()=>{const ch=chapters.find(x=>String(x.id)===activeChapter);const u=ch&&(ch.hotmart_url||settings.series_link);return /^https?:\/\//i.test(u||'')?u:'';})(),
  texto:ch=>(ch.summary?`<p class="lead">${esc(ch.summary)}</p>`:'')+(ch.body?`<div class="prose">${para(ch.body)}</div>`:''),
  extras:ch=>(linkList(ch.materials)?'<h3>Materiais</h3>'+linkList(ch.materials):'')+(linkList(ch.links)?'<h3>Ligações</h3>'+linkList(ch.links):'')+modules.filter(m=>m.chapter_id===ch.id).map(m=>`<article class="card module">${img(m.image_url,m.title,'module-img')}<h3>${esc(m.title)}</h3><div class="prose">${para(m.body)}</div></article>`).join(''),
  voltar:()=>{section='inicio';activeChapter=null;render();window.scrollTo(0,0);},irPara:id=>irEpisodio(id),verNotas});
 abrirMapaLogo=false;
}
function mapView(c){
 c.innerHTML=`<div class="eyebrow">Mapa do Criador</div><h1>Escolhe um capítulo</h1>${chapters.length?`<div class="grid">${chapters.map(ch=>`${tile('mapchapter:'+ch.id,'Mapa',ch.title,'Ver o quadro')}`).join('')}</div>`:empty('Ainda não existem mapas publicados.')}`;
}
const ICONS={filmes:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 12h4M17 12h4"/>',series:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="m8 3 4 4 4-4"/>',reels:'<rect x="6" y="3" width="12" height="18" rx="3"/><path d="m10 9 5 3-5 3z"/>',livros:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>',musica:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',artes_plasticas:'<path d="M12 3a9 9 0 1 0 0 18c2 0 2-1.5 1.3-2.5-.8-1.3 0-2.5 1.700-2.5H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.500" r="1"/>',outras:'<circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/>'};
const svg=(d,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
// Formatação simples e segura das análises: o texto é escapado antes de ganhar estrutura.
const editorial=t=>String(t||'').split(/\n{2,}/).map(b=>{const out=[];let lista=[],par=[];
 const fecha=()=>{if(lista.length){out.push('<ul>'+lista.map(x=>'<li>'+x+'</li>').join('')+'</ul>');lista=[];}if(par.length){out.push('<p>'+par.join('<br>')+'</p>');par=[];}};
 for(const l of b.split('\n').map(x=>x.trim()).filter(Boolean)){const s=esc(l).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');let m;
  if((m=/^(#{2,3}) (.+)/.exec(s))){fecha();const n=m[1].length+2;out.push(`<h${n}>${m[2]}</h${n}>`);}
  else if(/^- /.test(l)){if(par.length)fecha();lista.push(s.slice(2));}
  else if(/^> /.test(l)){fecha();out.push('<blockquote>'+s.replace(/^&gt; /,'')+'</blockquote>');}
  else{if(lista.length)fecha();par.push(s);}}
 fecha();return out.join('');}).join('');
const STAR='<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>';
let libCat=null,vistaAnterior='';
function libraryView(c,onlyFav){
 const items=library.filter(x=>!onlyFav||favorites.includes(x.id));
 const cat=x=>x.category||'outras';
 const keys=[...new Set([...Object.keys(CATS),...items.map(cat)])].filter(k=>!onlyFav||items.some(x=>cat(x)===k));
 const name=k=>CATS[k]||k;
 const title=`<h1>${onlyFav?'Os teus favoritos':'Biblioteca Criativa'}</h1>`;
 if(!keys.length){c.innerHTML=title+empty('Ainda não guardaste favoritos.');return;}
 // Sem tela de entrada: abre logo o primeiro tipo que tem referências.
 if(!keys.includes(libCat))libCat=keys.find(k=>items.some(x=>cat(x)===k))||keys[0];
 c.innerHTML=`${title}<nav class="cat-bar" aria-label="Tipos de referência">${keys.map(k=>`<button data-action="cat:${esc(k)}" class="${k===libCat?'active':''}" aria-pressed="${k===libCat}">${svg(ICONS[k]||ICONS.outras)}<span>${esc(name(k))}</span></button>`).join('')}</nav><div class="toolbar"><input id="search" type="search" placeholder="Pesquisar em ${esc(name(libCat))}" aria-label="Pesquisar em ${esc(name(libCat))}"></div><div class="grid" id="library-grid"></div>`;
 const draw=()=>{const term=document.getElementById('search').value.toLowerCase();const found=items.filter(x=>cat(x)===libCat&&[x.title,x.author,x.subcategory,x.description,x.main_idea,x.analysis,(x.tags||[]).join(' ')].join(' ').toLowerCase().includes(term));document.getElementById('library-grid').innerHTML=found.length?found.map(x=>{const fav=favorites.includes(x.id);return `<article class="card" data-ref="${esc(x.id)}">${x.image_url?`<img class="lib-img" src="${safeUrl(x.image_url)}" alt="${esc(x.image_alt||x.title)}">`:''}<h3>${esc(x.title)}</h3>${x.author?`<p class="muted">${safeUrl(x.author_url)?`<a class="link" href="${safeUrl(x.author_url)}" target="_blank" rel="noopener">${esc(x.author)}</a>`:esc(x.author)}</p>`:''}<p>${esc(x.description||'')}</p>${[['Contexto',x.context],['Ideia principal',x.main_idea],['Análise',x.analysis],['Aprendizagem criativa',x.learning],['Aplicação prática',x.application]].some(p=>p[1])?`<details class="editorial"><summary>Ver análise</summary>${[['Contexto',x.context],['Ideia principal',x.main_idea],['Análise',x.analysis],['Aprendizagem criativa',x.learning],['Aplicação prática',x.application]].filter(p=>p[1]).map(p=>`<section><h3>${p[0]}</h3>${editorial(p[1])}</section>`).join('')}</details>`:''}<div class="row"><button class="action fav${fav?' on':''}" data-action="favorite:${x.id}" aria-pressed="${fav}">${svg(STAR)}${fav?'Guardado':'Guardar'}</button>${x.link_url?`<a class="link" href="${safeUrl(x.link_url)}" target="_blank" rel="noopener">Abrir referência</a>`:''}</div></article>`;}).join(''):empty(term?'Nada encontrado com essa pesquisa.':'Ainda não há referências neste tipo.');};
 const comNotas=()=>{draw();if(window.XiriPartilhar)document.querySelectorAll('#library-grid [data-ref]').forEach(el=>{const x=library.find(i=>String(i.id)===el.dataset.ref),linha=el.querySelector('.row');if(!x||!linha)return;const b=document.createElement('button');b.type='button';b.className='action partilha-ico';b.setAttribute('aria-label','Partilhar');b.title='Partilhar';b.innerHTML=svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>');b.onclick=()=>window.XiriPartilharJa('Biblioteca',x.title,[x.author,x.description].filter(Boolean).join('. '));linha.append(b);});if(window.XiriComentariosCaixa)document.querySelectorAll('#library-grid [data-ref]').forEach(el=>{const x=library.find(i=>String(i.id)===el.dataset.ref);if(x)el.append(window.XiriComentariosCaixa('bib:'+x.id,x.title));});if(!window.XiriNotas)return;document.querySelectorAll('#library-grid [data-ref]').forEach(a=>{const x=library.find(i=>String(i.id)===a.dataset.ref);if(x)a.append(window.XiriNotas.barra('biblioteca',x.id,x.title,comNotas,verNotas));});};
 document.getElementById('search').oninput=comNotas;comNotas();
}
const ORIGEM={hotmart:'Hotmart',angola_order:'Compra em Angola',manual:'Acesso dado pela equipa'};
const fold=(title,hint,body)=>`<details class="opt" name="conta"><summary><span><strong>${title}</strong></span><i class="chev" aria-hidden="true"></i></summary><div class="opt-body">${body}</div></details>`;
let contaTab=0,aEditar=false;
window.XiriEditarPerfil=()=>{document.querySelectorAll('dialog.com-perfil').forEach(d=>d.close());section='conta';contaTab=0;aEditar=true;render();window.scrollTo(0,0);};
// Um só sítio para ver, partilhar e editar o perfil.
function umPerfil(c){
  const barra=document.createElement('div');barra.className='eu-acoes';
 const bt=(rot,d,f)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',rot);b.title=rot;b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>';b.onclick=()=>f(b);barra.append(b);};
 bt('Ver o meu perfil','M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6',()=>{if(!window.XiriPerfil)window.XiriComentarios('0','');window.XiriPerfil(user.id);});
 bt('Partilhar o meu distintivo','M14 5l7 7-7 7v-4C8 15 5 17 3 20c1-7 5-10 11-11z',async()=>{const {data}=await sb.rpc('meu_desconto');if(!data?.pin)return alert('Ainda não é possível partilhar.');const url=location.origin+'/distintivo/?c='+encodeURIComponent(data.pin),text='Estou arrasando na Jornada do Criador. O meu código é '+data.pin+'. Copia-o e usa-o quando comprares.';if(navigator.share)navigator.share({text,url}).catch(()=>{});else{await navigator.clipboard?.writeText(url);alert('Ligação copiada.');}});
 bt('Editar o perfil','M4 20h4L19 9l-4-4L4 16zM13 7l4 4',editarPerfil);
 c.querySelector('header.me').after(barra);
 if(aEditar){aEditar=false;editarPerfil();}
}
const reduzir=async(file,max)=>{const i=await createImageBitmap(file,{imageOrientation:'from-image'}),t=document.createElement('canvas'),k=Math.min(1,max/i.width);t.width=i.width*k;t.height=i.height*k;t.getContext('2d').drawImage(i,0,0,t.width,t.height);return new Promise((ok,no)=>t.toBlob(b=>b?ok(b):no(new Error('imagem')),'image/jpeg',.82));};
// Folha única: foto, capa, nome e redes, com pré-visualização e um só botão Guardar.
function editarPerfil(){
 document.querySelector('dialog.ep-perfil')?.remove();
 const nome=displayName||user.user_metadata?.full_name||'';
 const d=document.createElement('dialog');d.className='ep-perfil';
 const cam='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"/></svg>';
 d.innerHTML=`<form><header><h3>Editar perfil</h3><button type="button" data-x aria-label="Fechar">×</button></header>
  <div class="ep-capa"><label class="ep-muda" title="Trocar capa">${cam}<span>Capa</span><input type="file" accept="image/*" name="capa" class="sr-file"></label>
   <label class="ep-foto" title="Trocar fotografia">${avatar&&avatarDe===user.id?`<img src="${avatar}" alt="">`:`<b>${esc((nome||user.email||'C').charAt(0).toUpperCase())}</b>`}<i>${cam}</i><input type="file" accept="image/*" name="foto" class="sr-file"></label></div>
  <strong class="ep-nome">${esc(nome||'Cria')}</strong>
  <label class="field"><span>Nome</span><input name="nome" maxlength="40" value="${esc(nome)}" autocomplete="nickname"></label>
  <label class="field"><span>Rede social 1</span><input name="a" type="url" placeholder="https://" disabled></label>
  <label class="field"><span>Rede social 2</span><input name="b" type="url" placeholder="https://" disabled></label>
  <label class="partilha-amigos"><input type="checkbox" name="amigos" disabled><span>Os meus amigos podem ver a minha foto e o meu progresso</span></label>
  <button class="action primary" type="submit">Guardar</button><p class="notice" role="status" hidden></p>
  <details class="ep-mais"><summary>Os meus vídeos</summary><div data-videos></div></details>
  ${avatar?'<button type="button" class="link" data-semfoto>Remover a fotografia</button>':''}<button type="button" class="link" data-email>Mudar o e-mail</button></form>`;
 document.body.append(d);
 const f=d.querySelector('form'),el=f.elements,n=f.querySelector('.notice'),diz=t=>{n.hidden=false;n.textContent=t;};
 let foto=null,capa=null,redes=null,amigosAntes=null;const urls=[];
 const prever=b=>{const u=URL.createObjectURL(b);urls.push(u);return u;};
 const fechar=()=>d.close();d.onclose=()=>{urls.forEach(URL.revokeObjectURL);d.remove();};
 d.querySelector('[data-x]').onclick=fechar;
 const sem=d.querySelector('[data-semfoto]');if(sem)sem.onclick=async()=>{if(!confirm('Remover a tua fotografia?'))return;const {error}=await sb.storage.from('avatars').remove([user.id+'/foto.jpg']);if(error)return diz('Não foi possível remover a foto.');URL.revokeObjectURL(avatar);avatar='';fechar();render();};
 d.querySelector('[data-email]').onclick=()=>{fechar();supportSubject='Mudar o e-mail da minha conta';section='ajuda';render();window.scrollTo(0,0);};
 d.querySelector('.ep-mais').ontoggle=e=>{const v=d.querySelector('[data-videos]');if(e.target.open&&!v.firstChild)window.XiriVideos(v,user.id,true);};
 el.nome.oninput=()=>{d.querySelector('.ep-nome').textContent=el.nome.value.trim()||'Cria';};
 sb.storage.from('avatars').download(user.id+'/capa.jpg').then(({data})=>{if(data&&!capa&&d.isConnected)d.querySelector('.ep-capa').style.backgroundImage=`url(${prever(data)})`;}).catch(()=>{});
 sb.from('perfis_redes').select('ligacoes').eq('user_id',user.id).maybeSingle().then(({data,error})=>{if(error)return;redes=data?.ligacoes||[];el.a.value=redes[0]||'';el.b.value=redes[1]||'';el.a.disabled=el.b.disabled=false;});
 sb.from('social').select('partilha').eq('user_id',user.id).maybeSingle().then(({data,error})=>{if(error)return;amigosAntes=!!data?.partilha;el.amigos.checked=amigosAntes;el.amigos.disabled=false;});
 el.capa.onchange=async()=>{try{capa=await reduzir(el.capa.files[0],1200);d.querySelector('.ep-capa').style.backgroundImage=`url(${prever(capa)})`;}catch{diz('Não foi possível abrir a imagem.');}};
 el.foto.onchange=async()=>{const file=el.foto.files[0];if(!file)return;try{foto=await window.XiriConta.ajustar(file);const l=d.querySelector('.ep-foto');l.querySelector('img,b').outerHTML=`<img src="${prever(foto)}" alt="">`;}catch(e){if(e.message!=='cancelado')diz('Não foi possível abrir a imagem.');}el.foto.value='';};
 f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('[type=submit]');
  const ligacoes=[el.a.value,el.b.value].map(x=>x.trim()).filter(Boolean);
  if(ligacoes.some(x=>!/^https:\/\//i.test(x)))return diz('A ligação tem de começar por https://');
  const novoNome=el.nome.value.trim();if(novoNome!==nome&&novoNome.length<2)return diz('O nome precisa de 2 a 40 letras.');
  b.disabled=true;diz('A guardar…');const falhou=[];
  const passo=async(rotulo,fn)=>{try{const r=await fn();if(r?.error)throw r.error;return r;}catch(err){console.error(err);falhou.push(rotulo+(/nome_ofensivo/.test(err.message)?' (esse nome não pode ser usado)':''));}};
  const imagem=(caminho,blob)=>sb.storage.from('avatars').upload(user.id+caminho,blob,{contentType:'image/jpeg',upsert:true});
  if(foto&&await passo('a fotografia',()=>imagem('/foto.jpg',foto))){foto=null;await loadAvatar();}
  if(capa&&await passo('a capa',()=>imagem('/capa.jpg',capa)))capa=null;
  if(novoNome&&novoNome!==nome){const r=await passo('o nome',()=>sb.rpc('mudar_nome',{p_nome:novoNome}));if(r)displayName=r.data;}
  if(redes&&ligacoes.join()!==redes.slice(0,2).join())await passo('as redes',()=>sb.from('perfis_redes').upsert({user_id:user.id,ligacoes:[...ligacoes,...redes.slice(2)]}));
  if(amigosAntes!==null&&(el.amigos.checked!==amigosAntes||novoNome!==nome))await passo('a partilha com amigos',()=>sb.from('social').upsert({user_id:user.id,nome:(displayName||'').split(' ')[0],partilha:el.amigos.checked}));
  b.disabled=false;
  if(falhou.length)return diz('Não ficou guardado: '+falhou.join(', ')+'.');
  fechar();render();};
 d.showModal();
}
function arrumarConta(c){
 const nav=document.createElement('div');nav.className='mc-nav';
 const paineis=['Perfil','Convites','Definições'].map(t=>{const d=document.createElement('div'),b=document.createElement('button');b.type='button';b.textContent=t;nav.append(b);return{d,b};});
 const mostrar=i=>{contaTab=i;paineis.forEach((p,n)=>{p.d.hidden=n!==i;p.b.classList.toggle('on',n===i);});};paineis.forEach((p,i)=>p.b.onclick=()=>mostrar(i));
 const inicio=c.querySelector('#photo');let onde=0;
 let n=inicio.nextElementSibling;const resto=[];while(n){resto.push(n);n=n.nextElementSibling;}
 resto.forEach(x=>{if(x.matches('h2.group')){const t=x.textContent;onde=/Convites/.test(t)?1:/Segurança|Informações|acesso/.test(t)?2:0;x.remove();return;}paineis[onde].d.append(x);});
 inicio.after(nav,...paineis.map(p=>p.d));mostrar(contaTab);
}
function account(c){
 const nome=displayName||user.user_metadata?.full_name||'';
 const desde=new Date(entitlement?.created_at||user.created_at||Date.now()).toLocaleDateString('pt-PT');
 c.innerHTML=`<header class="me">${avatar&&avatarDe===user.id?`<img class="avatar" src="${avatar}" alt="A tua foto">`:`<span class="avatar" aria-hidden="true">${esc((nome||user.email||'C').trim().charAt(0).toUpperCase())}</span>`}<div><h1>${esc(nome||'Cria')}</h1><span id="titulo-mestre"></span><p>${esc(user.email||'')}</p><small>Na Jornada desde ${desde}</small></div></header>
 <div id="photo" hidden></div>
 <h2 class="group">O meu progresso</h2>
 <div class="convite" id="progresso"><p><span class="xspin" role="status" aria-label="A carregar"></span></p></div>
 <div id="respostas"></div>
 <h2 class="group">Convites e descontos</h2>
 <div class="convite" id="partilha"><p><span class="xspin" role="status" aria-label="A carregar"></span></p></div>
 <h2 class="group">Segurança</h2><div id="seg-aparelhos"></div>
 <h2 class="group">Informações adicionais: conversas</h2><button type="button" class="action conversas-abrir" aria-label="Conversas privadas: abrir, importar e exportar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4zM9 9v4M9 13l-2-2m2 2 2-2M15 13V9m0 0-2 2m2-2 2 2"/></svg> Conversas</button>
 <h2 class="group">Segurança</h2>
 ${fold('Mudar a palavra-passe','Pede a palavra-passe actual',`<form id="password"><label class="field"><span>Palavra-passe actual</span><input name="current" type="password" required autocomplete="current-password"></label><label class="field"><span>Nova palavra-passe (mínimo 8)</span><input name="password" type="password" minlength="8" required autocomplete="new-password"></label><label class="field"><span>Repete a nova</span><input name="again" type="password" minlength="8" required autocomplete="new-password"></label><button class="action primary">Guardar</button><p class="notice" role="status" hidden></p></form>`)}
 ${fold('Sessões','Sair em todos os dispositivos',`<p>Usa isto se entraste num telefone ou computador que não é teu.</p><button class="action" type="button" id="out-all">Terminar todas as sessões</button>`)}
 <h2 class="group">Informações adicionais</h2>
 ${fold('Notificações','O que queres receber e onde','<div id="avisos-conta"><span class="xspin" role="status" aria-label="A carregar"></span></div>')}
 <h2 class="group">O meu acesso</h2>
 ${fold('Detalhes do acesso','Estado e origem',`<div class="account-details"><div><span>Estado</span><strong>${entitlement?'Activo':'Pré-visualização'}</strong></div><div><span>Origem</span><strong>${esc(ORIGEM[entitlement?.source]||'—')}</strong></div></div>`)}
 ${fold('Ajuda e privacidade','Reclamações, termos e os teus dados',`<div class="opt-actions"><button class="action" type="button" data-help="">Falar com a equipa</button><button class="action" type="button" id="terms">Termos e serviços</button><button class="action" type="button" data-help="Apagar a minha conta e os meus dados">Pedir para apagar os meus dados</button></div>`)}
 <p class="cancel-line"><button class="link" type="button" id="cancel">Cancelar assinatura</button></p>`;
 arrumarConta(c);umPerfil(c);
 const say=(form,text)=>{const n=form.querySelector('.notice');n.hidden=false;n.textContent=text;};
 c.querySelectorAll('[data-help]').forEach(b=>b.onclick=()=>{if(b.dataset.help.startsWith('Apagar'))return farewellView(true);supportSubject=b.dataset.help;section='ajuda';render();window.scrollTo(0,0);});
 c.querySelector('#terms').onclick=e=>{e.stopPropagation();document.querySelector('body > button[data-terms-open]')?.click();};
 c.querySelector('#cancel').onclick=farewellView;
 const eu=c.querySelector('header.me .avatar');if(eu){eu.style.cursor='pointer';eu.title='Editar o perfil';eu.onclick=editarPerfil;}
 window.XiriSocial.progresso(c.querySelector('#progresso'),{sb,user,capitulos:chapters});
 c.querySelector('#password').onsubmit=async e=>{e.preventDefault();const form=e.target,f=new FormData(form),password=f.get('password'),b=form.querySelector('button');
  if(password!==f.get('again'))return say(form,'As palavras-passe novas não coincidem.');
  b.disabled=true;say(form,'A confirmar e a guardar…');await sb.rpc('libertar_sessao');
  const check=await sb.auth.signInWithPassword({email:user.email,password:f.get('current')});
  if(check.error){b.disabled=false;await sessaoUnica();return say(form,'A palavra-passe actual está errada.');}
  const {error}=await sb.auth.updateUser({password,data:{password_set:true}});b.disabled=false;if(!error)form.reset();await sessaoUnica();say(form,error?'Não foi possível alterar a palavra-passe.':'Palavra-passe actualizada.');};
 sb.rpc('sou_cria').then(({data:k})=>{const el=c.querySelector('#partilha'),tm=c.querySelector('#titulo-mestre');if(!k||!el)return;const h=document.createElement('div');h.className='mestre';h.innerHTML=''+window.XiriLupa('')+'<strong>Mestre da Jornada</strong>';tm.append(h);if(k.cupao){const t=document.createElement('p');t.textContent='Cupão de Mestre ('+k.cupao.percentagem+'%): '+k.cupao.codigo;h.after(t);}});
sb.from('journey_support_requests').select('id,subject,resposta,respondido_em').not('resposta','is',null).order('respondido_em',{ascending:false}).limit(10).then(({data:l})=>{const el=c.querySelector('#respostas');if(!el||!l||!l.length)return;let visto='';try{visto=localStorage.getItem('resp-visto')||'';}catch{}
el.innerHTML='<h2 class="group">Mensagens da equipa</h2>';l.forEach(x=>{const d=document.createElement('div');d.className='convite';d.style.marginBottom='10px';const i=document.createElement('img');i.src='../assets/images/xirimbimbi-retrato.jpg';i.alt='Xirimbimbi';i.style.cssText='width:44px;height:44px;border-radius:50%;object-fit:cover;float:left;margin-right:12px';const t=document.createElement('strong');t.textContent=(x.respondido_em>visto?'Nova resposta: ':'')+x.subject;const p=document.createElement('p');p.textContent=x.resposta;d.append(i,t,p);el.append(d);});
try{localStorage.setItem('resp-visto',l[0].respondido_em||'');}catch{}});
Promise.all([sb.rpc('meu_desconto'),sb.rpc('ja_usei_codigo')]).then(([{data:d,error},usado])=>{const el=c.querySelector('#partilha');if(!el)return;if(error||!d||!d.pin){el.textContent='Os convites ainda não estão disponíveis.';return;}
window.XiriConta.convites(el,{...d,user_id:user.id},{sb,aoMudar:()=>{},temCodigo:usado.error?undefined:usado.data});
sb.rpc('meu_natal').then(({data:k})=>{if(k){const p=document.createElement('p');p.textContent='O teu cupão de Natal ('+k.percentagem+'%): '+k.codigo;el.append(p);}});});
actividade(c.querySelector('#seg-aparelhos'));
window.XiriConta.notificacoes(c.querySelector('#avisos-conta'),{sb,user}).catch(e=>console.error(e));
c.querySelector('#out-all').onclick=async()=>{loading('A fechar as tuas sessões…');await sb.rpc('libertar_sessao',{p_todas:true});await sb.auth.signOut({scope:'global'});authView();};
}
// Despedida antes de cancelar. Cada origem segue o seu caminho:
// Angola: o site retira o acesso e abre o WhatsApp. Hotmart: cancela-se lá e o webhook retira o acesso.
function farewellView(apagar){apagar=apagar===true;
 const src=entitlement?.source,num=String(cfg.WHATSAPP_NUMBER||'').replace(/\D/g,'');
 const como={angola_order:'Ao confirmares, o teu acesso termina já. Depois abre o WhatsApp para avisares a equipa.',hotmart:'A tua compra foi pela Hotmart, por isso cancelas lá, em «Minhas compras». O acesso é retirado quando a Hotmart confirmar.'}[src]||'O teu acesso foi dado pela equipa. Envia o pedido e tratamos dele.';
 const botao=apagar?'<button class="action" type="button" id="ask">Continuar o pedido para apagar</button>':src==='hotmart'?'<a class="action" href="https://consumer.hotmart.com" target="_blank" rel="noopener">Continuar para a Hotmart</a>':src==='angola_order'?'<button class="action" type="button" id="stop">Cancelar a minha assinatura</button>':'<button class="action" type="button" id="ask">Pedir cancelamento à equipa</button>';
 document.getElementById('content').innerHTML=`<section class="farewell" style="--foto:${foto('foto_despedida')}"><div><h1>Foi bom estar contigo durante a Jornada, meu cria.</h1><p>${apagar?'A equipa trata do pedido para apagar a tua conta e os teus dados.':como}</p><fieldset><legend>Queres contar-nos porquê?</legend>${['Falta de tempo','Já não me identifico','Esperava outra coisa','Avisos a mais','Outro motivo'].map(x=>`<label style="display:block"><input type="radio" name="motivo" value="${x}"> ${x}</label>`).join('')}<textarea id="porque" rows="3" maxlength="1000" aria-label="O teu motivo" placeholder="Se quiseres, escreve aqui"></textarea></fieldset><button class="action primary" type="button" id="stay">Quero ficar</button>${botao}<p class="notice" role="status" hidden></p></div></section>`;
 window.scrollTo(0,0);
 document.getElementById('stay').onclick=()=>{section='inicio';render();};
 // O motivo chega ao painel como pedido da equipa. Se falhar, não impede a saída.
 const contar=async()=>{const m=document.querySelector('.farewell [name=motivo]:checked')?.value||'',t=document.getElementById('porque')?.value.trim()||'';if(!m&&!t)return;await sb.from('journey_support_requests').insert({user_id:user.id,email:user.email,subject:'Motivo de saída',message:('Motivo: '+(m||'não indicado')+'. '+t).slice(0,5000)});};
 document.querySelector('.farewell a[href*=hotmart]')?.addEventListener('click',()=>{contar();});
 const ask=document.getElementById('ask');if(ask)ask.onclick=async()=>{await contar();supportSubject=apagar?'Apagar a minha conta e os meus dados':'Cancelar a minha assinatura';section='ajuda';render();};
 const stop=document.getElementById('stop');if(stop)stop.onclick=async()=>{stop.disabled=true;await contar();const n=document.querySelector('.farewell .notice');n.hidden=false;n.textContent='A cancelar a tua assinatura…';
  const {error}=await sb.rpc('cancelar_acesso_angola');
  if(error){stop.disabled=false;n.textContent='Não foi possível cancelar agora. Fala com a equipa em Reclamações.';return;}
  const wa=num?'https://wa.me/'+num+'?text='+encodeURIComponent('Olá! Cancelei a minha assinatura da Jornada do Criador. E-mail da conta: '+user.email):'';
  chapters=[];modules=[];library=[];
  app.innerHTML=`<main class="wait"><p>Assinatura cancelada. Até à próxima, cria.</p>${wa?`<a class="action primary" href="${wa}">Avisar no WhatsApp</a>`:''}<a class="link" href="../">Voltar à página inicial</a></main>`;
  if(wa)location.href=wa;};
}

// Muda só o botão, sem redesenhar a página. O erro mostra o motivo dado pelo Supabase.
const aGuardar=new Set();
async function favoritar(id){
 if(aGuardar.has(id))return;aGuardar.add(id);
 const tinha=favorites.some(x=>String(x)===id);
 const {error}=tinha?await sb.from('library_favorites').delete().eq('library_item_id',id).eq('user_id',user.id):await sb.from('library_favorites').insert({library_item_id:id,user_id:user.id});
 aGuardar.delete(id);
 if(error&&error.code!=='23505'){alert((tinha?'Não foi possível retirar o favorito. ':'Não foi possível guardar o favorito. ')+'Motivo: '+(error.message||error.code||'desconhecido'));return;}
 favorites=favorites.filter(x=>String(x)!==id);if(!tinha)favorites.push(id);
 if(section==='favoritos'){render();return;}
 const b=document.querySelector(`[data-action="favorite:${CSS.escape(id)}"]`);if(!b)return;
 b.classList.toggle('on',!tinha);b.setAttribute('aria-pressed',String(!tinha));b.innerHTML=svg(STAR)+(tinha?'Guardar':'Guardado');
}
async function action(a){
 if(a==='logout'){loading('A fechar a tua sessão. Até já, cria.');await sb.rpc('libertar_sessao');await sb.auth.signOut({scope:'local'});authView();return;}
 if(a.startsWith('temporada:')){const n=Number(a.slice(10));openSeason=openSeason===n?null:n;render();return;}
 if(a.startsWith('cat:')){libCat=a.slice(4)||null;render();return;}
 if(a==='biblioteca')libCat=null;
 if(a==='mapa'||a==='biblioteca'){section=a;activeChapter=null;render();return;}
 if(a.startsWith('chapter:')){irEpisodio(a.slice(8));return;}
 if(a.startsWith('mapchapter:')){irEpisodio(a.slice(11),true);return;}
 if(a.startsWith('favorite:'))await favoritar(a.slice(9));
}
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[role=button][data-action]')){e.preventDefault();e.target.click();}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b){e.preventDefault();action(b.dataset.action).catch(err=>{console.error(err);alert('Não foi possível concluir esta operação.');});}});
async function init(){
 if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||!window.supabase){app.innerHTML='<main class="center"><div><h1>Área reservada</h1><p>O Supabase ainda não está configurado em assets/js/config.js.</p></div></main>';return;}
 const hp=new URLSearchParams(location.hash.replace(/^#/,'')),flow=hp.get('type'),linkErr=hp.get('error_description')||hp.get('error');
 needsPassword=flow==='invite'||flow==='recovery';
 sb=window.XiriSB=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
 sb.auth.onAuthStateChange((event,session)=>{if(!session){const tinha=!!user;user=null;if(!emCodigo)authView(tinha?'A tua sessão terminou. Entra outra vez para continuar.':'');return;}if(event==='PASSWORD_RECOVERY'&&!emCodigo){needsPassword=true;setPasswordView();}});
 if(linkErr){history.replaceState(null,'',location.pathname);expiredView();return;}
 try{const {data:{session}}=await sb.auth.getSession();if(session&&!needsPassword)loading('A abrir a tua Jornada, cria…');if(session&&needsPassword){history.replaceState(null,'',location.pathname);setPasswordView();}else if(session)await bootSession();else authView();}catch(e){console.error(e);authView('Não foi possível carregar a área reservada. Verifica a configuração e as permissões da base de dados.');}
}
init();
})();
// Deslizar (dedo ou rato) e setas do teclado mudam de secção na ordem da barra.
(()=>{const ordem=['inicio','feed','mensagens','notas'];let p=null;
 const mudar=v=>{const i=ordem.indexOf(document.querySelector('.barra-baixo .active')?.dataset.section),n=ordem[i+v],b=n&&document.querySelector('.barra-baixo [data-section="'+n+'"]');if(i>=0&&b&&b.offsetParent)b.click();};
 const livre=t=>!t.closest('input,textarea,select,video,iframe,canvas,dialog,.fd-filtros,[contenteditable]');
 document.addEventListener('pointerdown',e=>{p=(e.target.closest('#content,.barra-baixo')&&livre(e.target))?[e.clientX,e.clientY]:null;});
 document.addEventListener('pointerup',e=>{if(!p)return;const x=e.clientX-p[0],y=e.clientY-p[1];p=null;if(Math.abs(x)>80&&Math.abs(x)>Math.abs(y)*2)mudar(x<0?1:-1);});
 document.addEventListener('keydown',e=>{if(livre(e.target)&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))mudar(e.key==='ArrowRight'?1:-1);});})();

document.addEventListener('click',e=>{const b=e.target.closest('[data-angola]');if(b)window.XiriEncomenda('journey',Number(b.dataset.angola));});
