/* Área reservada da Jornada do Criador. Conteúdos privados são sempre filtrados por RLS. */
(() => {
'use strict';
// FOTOGRAFIAS DE FUNDO: troca aqui no código, ou no painel (A Série > Fotografias), que tem prioridade.
const FOTOS={foto_entrada:'../assets/images/jornada-lupa-horizontal.jpg',foto_entrada_tel:'../assets/images/jornada-lupa-vertical.jpg',foto_despedida:'../assets/images/xirimbimbi-retrato.jpg'};
const cfg=window.SITE_CONFIG||{}, app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=v=>/^https?:\/\//i.test(String(v||''))?esc(v):'';
let previewMode=false,settings={},sb,user,displayName='',needsPassword=false,chapters=[],modules=[],elements=[],relations=[],library=[],favorites=[],section='inicio',activeChapter=null,entitlement=null,supportSubject='';
const para=t=>String(t||'').split(/\n{2,}/).map(x=>x.trim()).filter(Boolean).map(x=>`<p>${esc(x).replace(/\n/g,'<br>')}</p>`).join('');
const trunc=(t,n)=>{t=String(t||'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).trimEnd()+'…':t;};
const foto=k=>`url(&quot;${esc(new URL(/^https:\/\//i.test(settings[k]||'')?settings[k]:FOTOS[k],location.href).href)}&quot;)`;
// Foto de perfil: armazenamento privado, só o próprio a lê. Chega como ficheiro, sem endereço público.
let avatar='',avatarDe='';
async function loadAvatar(){if(avatar)URL.revokeObjectURL(avatar);avatar='';avatarDe=user.id;try{const {data}=await sb.storage.from('avatars').download(user.id+'/foto.jpg');if(data)avatar=URL.createObjectURL(data);}catch{}}
async function ajustar(file){const bmp=await createImageBitmap(file,{imageOrientation:'from-image'});return new Promise((ok,nao)=>{const d=document.createElement('dialog');d.className='cortar';
 const r=(n,t,min,max,v)=>`<label>${t}<input type="range" name="${n}" min="${min}" max="${max}" step="0.01" value="${v}"></label>`;
 d.innerHTML='<h3>Ajusta a fotografia</h3><p>Arrasta a foto. Junta ou afasta dois dedos para ampliar.</p><canvas width="512" height="512"></canvas>'+r('z','Zoom',1,3,1)+r('x','Horizontal',0,1,.5)+r('y','Vertical',0,1,.5)+'<button type="button" value="ok">Usar foto</button><button type="button" class="sec">Cancelar</button>';
 document.body.append(d);const cv=d.querySelector('canvas'),g=cv.getContext('2d'),el=n=>d.querySelector('[name='+n+']'),v=n=>+el(n).value,lado=()=>Math.min(bmp.width,bmp.height)/v('z');
 const draw=()=>{const l=lado();g.drawImage(bmp,(bmp.width-l)*v('x'),(bmp.height-l)*v('y'),l,l,0,0,512,512);};d.oninput=draw;draw();
 const P=new Map();cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,e);};cv.onpointerup=cv.onpointercancel=e=>P.delete(e.pointerId);
 cv.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;const outro=[...P.values()].find(q=>q.pointerId!==e.pointerId);
  if(outro){const h=q=>Math.hypot(q.clientX-outro.clientX,q.clientY-outro.clientY);el('z').value=v('z')*h(e)/(h(o)||1);}
  else{const l=lado(),k=l/cv.clientWidth,mx=bmp.width-l,my=bmp.height-l;if(mx)el('x').value=v('x')-(e.clientX-o.clientX)*k/mx;if(my)el('y').value=v('y')-(e.clientY-o.clientY)*k/my;}
  P.set(e.pointerId,e);draw();};
 cv.onwheel=e=>{e.preventDefault();el('z').value=v('z')-e.deltaY/500;draw();};
 const fim=sim=>{d.close();d.remove();if(sim)cv.toBlob(ok,'image/jpeg',.9);else nao(new Error('cancelado'));};
 d.oncancel=e=>{e.preventDefault();fim(false);};d.querySelectorAll('button').forEach(b=>b.onclick=()=>fim(b.value==='ok'));d.showModal();});}
async function quadrada(file){const bmp=await createImageBitmap(file,{imageOrientation:'from-image'}),m=Math.min(bmp.width,bmp.height),c=document.createElement('canvas');c.width=c.height=512;c.getContext('2d').drawImage(bmp,(bmp.width-m)/2,(bmp.height-m)/2,m,m,0,0,512,512);return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('imagem')),'image/jpeg',0.85));}
const CATS={filmes:'Filmes',series:'Séries',reels:'Reels',livros:'Livros',musica:'Música',artes_plasticas:'Artes plásticas',outras:'Outras'};
const img=(u,alt,cls)=>safeUrl(u)?`<img class="${cls||''}" src="${safeUrl(u)}" alt="${esc(alt||'')}" loading="lazy">`:'';
const empty=(s)=>`<div class="empty">${esc(s)}</div>`;
const tile=(action,pill,title,text)=>`<article class="card clickable" data-action="${action}" role="button" tabindex="0"><span class="pill">${esc(pill)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`;
const linkList=(arr)=>{const items=(Array.isArray(arr)?arr:[]).map(x=>typeof x==='string'?{title:x,url:x}:{title:x&&(x.title||x.label||x.name),url:x&&(x.url||x.href)}).filter(x=>safeUrl(x.url));return items.length?`<ul class="links">${items.map(x=>`<li><a class="link" href="${safeUrl(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title||x.url)}</a></li>`).join('')}</ul>`:'';};
const loading=msg=>{app.innerHTML=`<main class="wait" aria-busy="true"><div class="wait-mark" aria-hidden="true"><i></i><i></i><i></i></div><p role="status">${esc(msg)}</p></main>`;};
const btn=(label,action,cls='')=>`<button class="action ${cls}" data-action="${action}">${esc(label)}</button>`;
function authView(message=''){
 const angola=cfg.WHATSAPP_NUMBER?'https://wa.me/'+String(cfg.WHATSAPP_NUMBER).replace(/\D/g,'')+'?text='+encodeURIComponent(cfg.WHATSAPP_MESSAGE_JORNADA||'Olá! Quero comprar a Jornada do Criador em Angola.'):'#';
 const hotmart=cfg.HOTMART_URL||'#';
 app.innerHTML=`<main class="auth"><div class="auth-box"><h1>A Jornada do Criador</h1>${message?`<div class="notice">${esc(message)}</div>`:''}<div class="escolhas"><details class="e3" name="ac"><summary>Comprar acesso</summary><label class="field" style="display:flex;gap:.6rem;align-items:flex-start"><input id="portal-terms" type="checkbox" style="width:auto;margin-top:.3rem"><span>Li e concordo com os <button type="button" class="link" data-terms-open>termos de utilização e serviço</button>.</span></label><div class="grid" style="margin:1.2rem 0"><a id="portal-buy-angola" class="action primary" href="${esc(angola)}" aria-disabled="true" style="opacity:.45;pointer-events:none" target="_blank" rel="noopener">Comprar em Angola</a><a id="portal-buy-hotmart" class="action" href="${esc(hotmart)}" aria-disabled="true" style="opacity:.45;pointer-events:none" target="_blank" rel="noopener">Comprar na Hotmart</a></div></details><details class="e1" name="ac"><summary>Entrar na minha conta</summary><form id="login" style="margin-top:1rem"><label class="field"><span>E-mail</span><input name="email" type="email" required autocomplete="username"></label><label class="field"><span>Palavra-passe</span><input name="password" type="password" required autocomplete="current-password"></label><button class="action primary" type="submit">Entrar</button></form><p><a class="link" href="#" id="recover">Pedir novo acesso</a></p></details></div></div></main>`;
 const termsBtn=app.querySelector('[data-terms-open]');if(termsBtn)termsBtn.onclick=()=>document.querySelector('body > button[data-terms-open]')?.click();
 const tc=document.getElementById('portal-terms');if(tc)tc.onchange=()=>['portal-buy-angola','portal-buy-hotmart'].forEach(id=>{const a=document.getElementById(id);a.style.opacity=tc.checked?'1':'.45';a.style.pointerEvents=tc.checked?'auto':'none';a.setAttribute('aria-disabled',String(!tc.checked));});
 if(message){const d=app.querySelector('.e1');if(d)d.open=true;}
 const login=document.getElementById('login');if(login)login.onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);loading('A entrar na tua conta…');const {error}=await sb.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});if(error)authView('Não foi possível iniciar sessão. Confirma o email e a palavra-passe.');else await bootSession();};
 const recover=document.getElementById('recover');if(recover)recover.onclick=async e=>{e.preventDefault();const email=document.querySelector('#login [name=email]').value.trim();if(!email){authView('Introduz o teu email no formulário de entrada e volta a seleccionar «Pedir novo acesso».');return;}const r=await fetch('/api/auth/recover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});const j=await r.json().catch(()=>({}));authView(r.ok&&j.ok?'Se este e-mail estiver registado, vai receber um novo link. Veja também o spam.':(j.error==='email_nao_configurado'?'O envio de emails ainda não está configurado. Contacta o apoio.':'Não foi possível enviar o email neste momento. Tenta novamente dentro de instantes.'));};
}
// LINK: 1 hora (igual a LINK_VALIDADE e ao Supabase), uso único, máximo de 3 pedidos por hora.
function expiredView(message=''){
 app.innerHTML=`<main class="auth"><div class="auth-box"><h1>O link expirou</h1><div class="panel-box"><p>Sem stress, cria. Escreve o teu e-mail e mandamos um novo.</p>${message?`<div class="notice" role="status">${esc(message)}</div>`:''}<form id="again"><label class="field"><span>E-mail</span><input name="email" type="email" required autocomplete="username"></label><button class="action primary" type="submit">Enviar novo link</button></form><ul class="rules"><li>Cada link dura 1 hora e só funciona uma vez.</li><li>O link novo apaga o anterior.</li><li>Podes pedir até 3 por hora.</li></ul><p><button class="link" type="button" id="to-login">Já tenho palavra-passe</button></p></div></div></main>`;
 document.getElementById('to-login').onclick=()=>authView();
 document.getElementById('again').onsubmit=async e=>{e.preventDefault();const email=String(new FormData(e.target).get('email')||'').trim(),b=e.target.querySelector('button');b.disabled=true;b.textContent='A enviar o teu novo link…';
  let msg='Não foi possível enviar agora. Tenta dentro de instantes.';
  try{const r=await fetch('/api/auth/recover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});const j=await r.json().catch(()=>({}));if(r.ok&&j.ok)msg='Se este e-mail estiver registado, o link vai a caminho. Vê também o spam.';else if(j.error==='demasiados_pedidos')msg='Fizeste muitos pedidos seguidos. Espera 15 minutos.';}catch(err){console.error(err);}
  expiredView(msg);};
}
// Um só dispositivo: enquanto a conta estiver aberta num, os outros não entram (ver SQL sessao-unica.sql).
const OCUPADA='A tua conta está aberta noutro dispositivo. Sai lá primeiro (botão Sair), ou fecha a página e espera 2 minutos.';
async function sessaoUnica(){try{const u=await sb.auth.getUser();if(!(u.error&&(u.error.code==='session_not_found'||u.error.status===403))){const {data,error}=await sb.rpc('ocupar_sessao');if(error){console.error('ocupar_sessao',error.message);return true;}if(data!==false)return true;}}catch{return true;}await sb.auth.signOut({scope:'local'});user=null;authView(OCUPADA);return false;}
setInterval(()=>{if(user)sessaoUnica();},20000);
document.addEventListener('visibilitychange',()=>{if(user&&!document.hidden)sessaoUnica();});
// Verificação humana (Cloudflare Turnstile): só nesta página, só ao activar a conta.
// Sem cfg.TURNSTILE_SITE_KEY no config.js, o passo é ignorado (não bloqueia ninguém).
let turnstileCarregado=false;
function carregarTurnstile(pronto){
 if(window.turnstile)return pronto();
 if(turnstileCarregado)return setTimeout(()=>carregarTurnstile(pronto),200);
 turnstileCarregado=true;const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js';s.async=true;s.defer=true;s.onload=pronto;document.head.append(s);
}
function setPasswordView(message=''){
 app.innerHTML=`<main class="auth"><div class="eyebrow">A Jornada do Criador</div><h1>${user?.user_metadata?.password_set===false?'Bem-vindo, cria':'Cria a tua palavra-passe'}</h1><p>Escolhe uma palavra-passe para entrares sempre que quiseres.</p>${message?`<div class="notice">${esc(message)}</div>`:''}<form id="setpw"><label class="field"><span>Nova palavra-passe (mínimo 8 caracteres)</span><input name="password" type="password" minlength="8" required autocomplete="new-password"></label><label class="field"><span>Repete a palavra-passe</span><input name="again" type="password" minlength="8" required autocomplete="new-password"></label><label>Código de quem te convidou (opcional)<input name="pin" maxlength="4" pattern="[A-Za-z0-9]{4}" autocapitalize="characters" autocomplete="off"></label><p>Se um amigo te deu um código de 4 letras e números, escreve-o aqui. Com a tua compra paga, ele ganha 10% de desconto.</p>${cfg.TURNSTILE_SITE_KEY?`<div id="humano" class="cf-turnstile" data-sitekey="${esc(cfg.TURNSTILE_SITE_KEY)}" data-theme="dark"></div>`:''}<button class="action primary" type="submit">Guardar e entrar</button></form></main>`;
 if(cfg.TURNSTILE_SITE_KEY)carregarTurnstile(()=>window.turnstile.render('#humano'));
 document.getElementById('setpw').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),pw=String(f.get('password')||''),again=String(f.get('again')||'');
  if(pw.length<8)return setPasswordView('A palavra-passe precisa de pelo menos 8 caracteres.');
  if(pw!==again)return setPasswordView('As duas palavras-passe não coincidem.');
  const pin=String(f.get('pin')||'').trim();
  if(cfg.TURNSTILE_SITE_KEY){
   const token=window.turnstile?.getResponse?.();
   if(!token)return setPasswordView('Confirma que não és um robô antes de continuares.');
   loading('A confirmar que não és um robô…');
   let humanoOk=false;try{const r=await fetch('/api/verificar-humano',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});humanoOk=r.ok&&(await r.json()).ok;}catch(err){console.error(err);}
   if(!humanoOk)return setPasswordView('Não foi possível confirmar que não és um robô. Tenta outra vez.');
  }
   loading('A guardar a tua palavra-passe…');
  const {error}=await sb.auth.updateUser({password:pw,data:{password_set:true}});
   if(!error&&/^[A-Za-z0-9]{4}$/.test(pin)){const {data:v,error:ev}=await sb.rpc('usar_pin',{p_pin:pin});if(ev||!v)alert('A palavra-passe foi guardada, mas o código de convite não foi aceite. Envia-o à equipa pelo Apoio.');}
  if(error)return setPasswordView('Não foi possível guardar a palavra-passe. Pede um novo link e tenta outra vez.');
  needsPassword=false;await sb.rpc('libertar_sessao',{p_todas:true});await sb.auth.signOut({scope:'others'});await bootSession();};
}
async function loadData(){
 const [c,m,e,r,l,f,st]=await Promise.all([
  sb.from('journey_chapters').select('*').eq('published',true).order('sort'),
  sb.from('journey_modules').select('*').eq('published',true).order('sort'),
  sb.from('journey_map_elements').select('*').eq('published',true).order('sort'),
  sb.from('journey_map_relations').select('*').eq('published',true).order('sort'),
  sb.from('library_items').select('*').eq('published',true).order('created_at',{ascending:false}),
  sb.from('library_favorites').select('library_item_id'),
  sb.from('journey_settings').select('key,value')
 ]);
 for(const x of [c,m,e,r,l,f])if(x.error)throw x.error;
 settings={};((st&&!st.error&&st.data)||[]).forEach(x=>{settings[x.key]=x.value;});chapters=c.data||[];modules=m.data||[];elements=e.data||[];relations=r.data||[];library=l.data||[];favorites=(f.data||[]).map(x=>x.library_item_id);
}
async function bootSession(){
 const {data:{user:u}}=await sb.auth.getUser();user=u;if(!user)return authView();
 if(user.user_metadata?.password_set===false){needsPassword=true;return setPasswordView();}
 loading('A abrir a tua Jornada, cria…');
 if(!await sessaoUnica())return;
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
 await loadData();await loadAvatar();const m=new URLSearchParams(location.search).get('mapa');if(m&&chapters.some(x=>String(x.id)===m)){section='mapa';activeChapter=chapters.find(x=>String(x.id)===m).id;}render();
}
const NAV_ICONS={mensagens:'<path d="M4 5h16v11H10l-6 4z"/>',inicio:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',temporadas:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',biblioteca:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 1 16-4 .5z"/>',favoritos:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',conta:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',ajuda:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-1.1 1.1-1.9 1.5-1.9 3.3M12 17.5v.1"/>'};
const navIcon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${NAV_ICONS[k]}</svg>`;
let menuOpen=false;
function setMenu(open){menuOpen=open;const m=document.getElementById('member-menu'),t=document.getElementById('member-toggle');if(!m||!t)return;m.hidden=!open;t.setAttribute('aria-expanded',String(open));}
function render(){
 menuOpen=false;
 const items=[['temporadas','Temporadas'],['biblioteca','Biblioteca'],['favoritos','Favoritos'],['mensagens','Mensagens'],['conta','Minha conta'],['ajuda','Ajuda']];
 const current=section==='inicio'?'temporadas':section;
 app.innerHTML=`<div class="shell"><header class="top"><div class="brand">XIRIMBIMBI</div><nav class="top-nav" aria-label="Navegação"><button class="icon-btn${section==='inicio'?' active':''}" data-section="inicio" aria-label="Início">${navIcon('inicio')}</button><button class="icon-btn" id="member-toggle" aria-label="Menu" aria-expanded="false" aria-controls="member-menu"><span class="burger" aria-hidden="true"></span></button></nav><div class="member-menu" id="member-menu" hidden>${items.map(([k,t])=>`<button data-section="${k}" class="${current===k?'active':''}">${navIcon(k)}<span>${t}</span></button>`).join('')}<small>${esc(user.email||'')}</small>${btn('Sair','logout')}</div></header>${previewMode?'<div class="preview-bar" role="status">Pré-visualização do administrador: vês o que o participante vê (só o conteúdo publicado). <a href="../admin/">Voltar ao painel</a></div>':''}<div class="layout"><main class="content" id="content"></main></div><footer class="m-foot"><nav><a href="../"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 11 8-7 8 7v9h-5v-6H9v6H4z"/></svg>Página inicial</a><button id="foot-terms"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7"/></svg>Termos e serviços</button><button data-section="ajuda"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>Reclamações</button></nav><small>© Xirimbimbi. Todos os direitos reservados.<br>NIF 006855723LA043</small></footer></div>`;
 document.getElementById('foot-terms').onclick=e=>{e.stopPropagation();document.querySelector('body > button[data-terms-open]')?.click();};
 document.getElementById('member-toggle').onclick=()=>setMenu(!menuOpen);
 document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{section=b.dataset.section==='temporadas'?'inicio':b.dataset.section;activeChapter=null;libCat=null;render();window.scrollTo(0,0);});
 const c=document.getElementById('content');
 if(section==='inicio')home(c);
 else if(section==='mapa')mapView(c);
 else if(section==='biblioteca'||section==='favoritos')libraryView(c,section==='favoritos');
 else if(section==='conta')account(c);
 else if(section==='ajuda')supportView(c);
 else if(section==='mensagens')c.innerHTML='<div id="chat">A carregar…</div>';
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false);});
document.addEventListener('click',e=>{if(menuOpen&&!e.target.closest('#member-menu,#member-toggle'))setMenu(false);});

function supportView(c){
 c.innerHTML=`<div class="eyebrow">Apoio e acompanhamento</div><h1>Precisas de reportar alguma coisa?</h1><p>Conta-me o que aconteceu. Podes anexar uma imagem para ajudar a explicar o problema. A mensagem chega directamente à equipa e fica registada nesta área.</p><form id="support-form" class="card" style="max-width:760px"><label class="field"><span>Assunto</span><input name="subject" maxlength="140" required placeholder="Ex.: Não consigo abrir um módulo"></label><label class="field"><span>Mensagem</span><textarea name="message" minlength="10" maxlength="5000" rows="6" required placeholder="Explica o que aconteceu…"></textarea></label><label class="field"><span>Imagem (opcional, JPG, PNG ou WebP até 5 MB)</span><input name="attachment" type="file" accept="image/jpeg,image/png,image/webp"></label><button class="action primary" type="submit">Enviar pedido</button><p class="notice" id="support-status" role="status" hidden></p></form><h2 style="margin-top:2rem">Os teus pedidos</h2><div id="support-history">A carregar…</div>`;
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
 return `<article class="chapter-card tile-card"><button class="tile-open" data-action="chapter:${ch.id}">${ch.cover_url?img(ch.cover_url,'','tile-img'):''}<span class="tile-text"><small>Capítulo ${String(i+1).padStart(2,'0')}</small><strong>${esc(ch.title)}</strong><em>Abrir capítulo</em></span></button><button class="tile-map" data-action="mapchapter:${ch.id}" aria-label="Abrir o mapa de ${esc(ch.title)}">${svg(MAPA)}Mapa</button></article>`;
}
function home(c){
 const list=seasons();if(openSeason===undefined)openSeason=list[0];
 const blocks=list.map(n=>{const open=openSeason===n,cs=chapters.filter(x=>(x.season||1)===n);
  return `<section class="season${open?' open':''}"><button class="season-head" data-action="temporada:${n}" aria-expanded="${open}"><span>Temporada ${n}</span><i class="chev" aria-hidden="true"></i></button>${open?`<div class="season-body">${n===list[0]&&(settings.series_title||settings.series_image||settings.series_link)?seriesCard():''}<div class="chapter-grid">${cs.map((ch,i)=>chapterCard(ch,i)).join('')}</div></div>`:''}</section>`;}).join('');
 c.innerHTML=`<section class="hello" style="--foto:${foto('foto_entrada')};--foto-tel:${foto('foto_entrada_tel')}"><h1>Olá${displayName?', '+esc(displayName.split(' ')[0]):', cria'}.</h1><p>Que bom ter-te aqui. Puxa uma cadeira: por onde queres pegar hoje?</p></section>${list.length?blocks:empty('Ainda não há capítulos publicados.')}`;
}

function previa(u,t){u=safeUrl(u||'');if(!u)return '';const y=u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&(?:amp;)?)?v=|shorts\/|embed\/))([\w-]{11})/),v=u.match(/vimeo\.com\/(\d+)/),src=y?'https://www.youtube-nocookie.com/embed/'+y[1]:v?'https://player.vimeo.com/video/'+v[1]:'';if(src)return `<div class="previa"><iframe src="${src}" title="Prévia de ${esc(t)}" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>`;return /\.(mp4|webm)(\?|$)/i.test(u)?`<div class="previa"><video src="${u}" controls playsinline preload="metadata"></video></div>`:`<p><a class="link" href="${u}" target="_blank" rel="noopener">Ver a prévia</a></p>`;}
function chapterView(id){
 const ch=chapters.find(x=>String(x.id)===String(id));if(!ch)return;openSeason=ch.season||1;const ms=modules.filter(x=>x.chapter_id===ch.id);
 const hot=safeUrl(ch.hotmart_url||settings.series_link),mapa='./?mapa='+encodeURIComponent(ch.id);
 const capa=img(ch.cover_url,ch.title,'tile-img'),video=previa(ch.preview_url,ch.title);
 const ver=`${svg(PLAY)}Assistir capítulo na íntegra`;
 const foto=hot?`<a class="media-card" href="${hot}" target="_blank" rel="noopener">${capa}<span class="over top">${ver}</span></a>`:capa?`<div class="media-card">${capa}</div>`:'';
 const topo=video?`<div class="media-video">${hot?`<a class="over-link" href="${hot}" target="_blank" rel="noopener">${ver}</a>`:''}${video}</div>${capa?foto.replace(/<span class="over top">.*?<\/span>/s,''):''}`:foto;
 const carta=`<a class="media-card" href="${mapa}" target="_blank" rel="noopener">${img(ch.map_image_url,'Mapa de '+ch.title,'tile-img')}<span class="over">${svg(MAPA)}Abrir mapa</span></a>`;
 document.getElementById('content').innerHTML=`<p><a class="link" href="#" id="backfilm">Voltar</a></p><div class="eyebrow">Capítulo ${chapters.indexOf(ch)+1}</div><h1>${esc(ch.title)}</h1><div class="media-stack">${topo}${carta}</div>${ch.summary?`<p class="lead">${esc(ch.summary)}</p>`:''}<div class="prose">${para(ch.body)}</div>${linkList(ch.materials)?`<h3>Materiais</h3>${linkList(ch.materials)}`:''}${linkList(ch.links)?`<h3>Ligações</h3>${linkList(ch.links)}`:''}${ms.map(m=>`<article class="card module">${img(m.image_url,m.title,'module-img')}<h3>${esc(m.title)}</h3><div class="prose">${para(m.body)}</div></article>`).join('')}`;
 document.getElementById('backfilm').onclick=e=>{e.preventDefault();section='inicio';render();};
}
function mapView(c){
 if(activeChapter){mapChapter(c,activeChapter);return;}
 c.innerHTML=`<div class="eyebrow">Mapa do Criador</div><h1>Escolhe um capítulo</h1>${chapters.length?`<div class="grid">${chapters.map(ch=>`${tile('mapchapter:'+ch.id,'Mapa',ch.title,elements.filter(e=>e.chapter_id===ch.id).length+' elementos no mapa')}`).join('')}</div>`:empty('Ainda não existem mapas publicados.')}`;
}
function mapChapter(c,id){
 const ch=chapters.find(x=>String(x.id)===String(id));const nodes=elements.filter(e=>String(e.chapter_id)===String(id));const ids=new Set(nodes.map(n=>n.id));const rels=relations.filter(r=>ids.has(r.from_element_id)&&ids.has(r.to_element_id));
 const at=chapters.indexOf(ch),n=chapters.length;
 const ir=d=>{activeChapter=chapters[(at+d+n)%n].id;mapChapter(c,activeChapter);};
 c.onkeydown=null;document.onkeydown=e=>{if(section==='mapa'&&activeChapter&&n>1){if(e.key==='ArrowLeft')ir(-1);if(e.key==='ArrowRight')ir(1);}};
 let x0=null,y0=0;c.ontouchstart=e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY;};
 c.ontouchend=e=>{if(x0===null||section!=='mapa'||!activeChapter||n<2)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)ir(dx<0?1:-1);};
 setTimeout(()=>{const a=c.querySelector('#mprev'),z=c.querySelector('#mnext');if(a)a.onclick=()=>ir(-1);if(z)z.onclick=()=>ir(1);});
 c.innerHTML=`<p><a class="link" href="#" id="backmaps">Todos os mapas</a></p>${n>1?`<nav class="map-nav" aria-label="Mudar de mapa"><button id="mprev" aria-label="Mapa anterior"><i class="chev left" aria-hidden="true"></i></button><span>${at+1} de ${n}</span><button id="mnext" aria-label="Mapa seguinte"><i class="chev" aria-hidden="true"></i></button></nav>`:''}<div class="eyebrow">Mapa do capítulo</div><h1>${esc(ch?.title||'Mapa')}</h1>${ch?.roadmap_url?`<p><a class="link" href="${safeUrl(ch.roadmap_url)}" target="_blank" rel="noopener">Abrir roadmap</a></p>`:''}${(()=>{const h=safeUrl(ch?.hotmart_url||settings.series_link),m=ch?.map_image_url?`<figure class="map-full-image"><img src="${safeUrl(ch.map_image_url)}" alt="Mapa do capítulo ${esc(ch.title)}"></figure>`:'';return (h?`<p><a class="action primary watch" href="${h}" target="_blank" rel="noopener">${svg(PLAY)}Assistir capítulo na íntegra</a></p>`:'')+m;})()}${nodes.length?`<div class="map">${nodes.map(n=>{const outgoing=rels.filter(r=>r.from_element_id===n.id);return `<article class="map-node">${img(n.image_url,n.title,'node-img')}<small>${esc(n.element_type||'IDEIA')}</small><h3>${esc(n.title)}</h3><p>${esc(n.body||'')}</p>${outgoing.map(r=>{const target=nodes.find(x=>x.id===r.to_element_id);return `<div class="relation">${esc(r.label||'Relaciona-se com')}: ${esc(target?.title||'')}</div>`;}).join('')}</article>`;}).join('')}</div>`:empty('Este mapa ainda não tem elementos publicados.')}`;
 document.getElementById('backmaps').onclick=e=>{e.preventDefault();activeChapter=null;render();};
}
const ICONS={filmes:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 12h4M17 12h4"/>',series:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="m8 3 4 4 4-4"/>',reels:'<rect x="6" y="3" width="12" height="18" rx="3"/><path d="m10 9 5 3-5 3z"/>',livros:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>',musica:'<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',artes_plasticas:'<path d="M12 3a9 9 0 1 0 0 18c2 0 2-1.5 1.3-2.5-.8-1.3 0-2.5 1.700-2.5H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.500" r="1"/>',outras:'<circle cx="6" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18" cy="12" r="1.5"/>'};
const svg=(d,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const STAR='<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>';
let libCat=null;
function libraryView(c,onlyFav){
 const items=library.filter(x=>!onlyFav||favorites.includes(x.id));
 const cat=x=>x.category||'outras';
 const keys=[...new Set([...Object.keys(CATS),...items.map(cat)])].filter(k=>!onlyFav||items.some(x=>cat(x)===k));
 if(libCat&&!keys.includes(libCat))libCat=null;
 const name=k=>CATS[k]||k;
 const title=`<h1>${onlyFav?'Os teus favoritos':'Biblioteca Criativa'}</h1>`;
 if(!libCat){
  c.innerHTML=`${title}${keys.length?`<p>Escolhe o tipo de referência.</p><nav class="cat-menu" aria-label="Tipos de referência">${keys.map(k=>{const n=items.filter(x=>cat(x)===k).length;return `<button data-action="cat:${esc(k)}">${svg(ICONS[k]||ICONS.outras)}<strong>${esc(name(k))}</strong><small>${n===1?'1 referência':n+' referências'}</small></button>`;}).join('')}</nav>`:empty('Ainda não guardaste favoritos.')}`;
  return;
 }
 c.innerHTML=`${title}<nav class="cat-bar" aria-label="Tipos de referência"><button data-action="cat:">Todos os tipos</button>${keys.map(k=>`<button data-action="cat:${esc(k)}" class="${k===libCat?'active':''}" aria-pressed="${k===libCat}">${esc(name(k))}</button>`).join('')}</nav><div class="toolbar"><input id="search" type="search" placeholder="Pesquisar em ${esc(name(libCat))}" aria-label="Pesquisar em ${esc(name(libCat))}"></div><div class="grid" id="library-grid"></div>`;
 const draw=()=>{const term=document.getElementById('search').value.toLowerCase();const found=items.filter(x=>cat(x)===libCat&&[x.title,x.author,x.description,x.analysis,(x.tags||[]).join(' ')].join(' ').toLowerCase().includes(term));document.getElementById('library-grid').innerHTML=found.length?found.map(x=>{const fav=favorites.includes(x.id);return `<article class="card">${x.image_url?`<img class="lib-img" src="${safeUrl(x.image_url)}" alt="${esc(x.image_alt||x.title)}">`:''}<h3>${esc(x.title)}</h3>${x.author?`<p class="muted">${esc(x.author)}</p>`:''}<p>${esc(x.description||'')}</p>${x.analysis?`<details><summary>Ver análise</summary><p>${esc(x.analysis)}</p></details>`:''}<div class="row"><button class="action fav${fav?' on':''}" data-action="favorite:${x.id}" aria-pressed="${fav}">${svg(STAR)}${fav?'Guardado':'Guardar'}</button>${x.link_url?`<a class="link" href="${safeUrl(x.link_url)}" target="_blank" rel="noopener">Abrir referência</a>`:''}</div></article>`;}).join(''):empty(term?'Nada encontrado com essa pesquisa.':'Ainda não há referências neste tipo.');};
 document.getElementById('search').oninput=draw;draw();
}
const ORIGEM={hotmart:'Hotmart',angola_order:'Compra em Angola',manual:'Acesso dado pela equipa'};
const fold=(title,hint,body)=>`<details class="opt" name="conta"><summary><span><strong>${title}</strong><small>${hint}</small></span><i class="chev" aria-hidden="true"></i></summary><div class="opt-body">${body}</div></details>`;
function account(c){
 const nome=displayName||user.user_metadata?.full_name||'';
 const desde=new Date(entitlement?.created_at||user.created_at||Date.now()).toLocaleDateString('pt-PT');
 c.innerHTML=`<header class="me">${avatar&&avatarDe===user.id?`<img class="avatar" src="${avatar}" alt="A tua foto">`:`<span class="avatar" aria-hidden="true">${esc((nome||user.email||'C').trim().charAt(0).toUpperCase())}</span>`}<div><h1>${esc(nome||'Cria')}</h1><p>${esc(user.email||'')}</p><small>Na Jornada desde ${desde}</small></div></header>
 <h2 class="group">Perfil</h2>
 ${fold('Foto de perfil','Só tu a vês',`<form id="photo"><label class="field"><span>Escolhe uma fotografia</span><input name="foto" type="file" accept="image/*" required></label><button class="action primary">Guardar foto</button>${avatar?' <button class="action" type="button" id="nophoto">Remover foto</button>':''}<p class="notice" role="status" hidden></p></form>`)}
 ${fold('Mudar o nome','Como queres que te chamemos',`<form id="rename"><label class="field"><span>Nome</span><input name="nome" required minlength="2" maxlength="40" value="${esc(nome)}" autocomplete="nickname"></label><button class="action primary">Guardar nome</button><p class="notice" role="status" hidden></p></form>`)}
 ${fold('Mudar o e-mail','Pedido feito à equipa',`<p>O teu e-mail está ligado à compra, por isso a mudança é feita por nós.</p><button class="action" type="button" data-help="Mudar o e-mail da minha conta">Pedir mudança</button>`)}
 <div id="respostas"></div>
 <h2 class="group">Convites e descontos</h2>
 <div class="convite" id="partilha"><p>A carregar…</p></div>
 <h2 class="group">Segurança</h2>
 ${fold('Mudar a palavra-passe','Pede a palavra-passe actual',`<form id="password"><label class="field"><span>Palavra-passe actual</span><input name="current" type="password" required autocomplete="current-password"></label><label class="field"><span>Nova palavra-passe (mínimo 8)</span><input name="password" type="password" minlength="8" required autocomplete="new-password"></label><label class="field"><span>Repete a nova</span><input name="again" type="password" minlength="8" required autocomplete="new-password"></label><button class="action primary">Guardar</button><p class="notice" role="status" hidden></p></form>`)}
 ${fold('Sessões','Sair em todos os dispositivos',`<p>Usa isto se entraste num telefone ou computador que não é teu.</p><button class="action" type="button" id="out-all">Terminar todas as sessões</button>`)}
 <h2 class="group">O meu acesso</h2>
 ${fold('Detalhes do acesso','Estado e origem',`<div class="account-details"><div><span>Estado</span><strong>${entitlement?'Activo':'Pré-visualização'}</strong></div><div><span>Origem</span><strong>${esc(ORIGEM[entitlement?.source]||'—')}</strong></div></div>`)}
 ${fold('Ajuda e privacidade','Reclamações, termos e os teus dados',`<div class="opt-actions"><button class="action" type="button" data-help="">Falar com a equipa</button><button class="action" type="button" id="terms">Termos e serviços</button><button class="action" type="button" data-help="Apagar a minha conta e os meus dados">Pedir para apagar os meus dados</button></div>`)}
 <p class="cancel-line"><button class="link" type="button" id="cancel">Cancelar assinatura</button></p>`;
 const say=(form,text)=>{const n=form.querySelector('.notice');n.hidden=false;n.textContent=text;};
 c.querySelectorAll('[data-help]').forEach(b=>b.onclick=()=>{supportSubject=b.dataset.help;section='ajuda';render();window.scrollTo(0,0);});
 c.querySelector('#terms').onclick=e=>{e.stopPropagation();document.querySelector('body > button[data-terms-open]')?.click();};
 c.querySelector('#cancel').onclick=farewellView;
 c.querySelector('#photo').onsubmit=async e=>{e.preventDefault();const form=e.target,file=form.elements.foto.files[0],b=form.querySelector('button');if(!file)return;b.disabled=true;say(form,'A preparar a tua fotografia…');
  try{const blob=await ajustar(file);const {error}=await sb.storage.from('avatars').upload(user.id+'/foto.jpg',blob,{contentType:'image/jpeg',upsert:true});if(error)throw error;await loadAvatar();render();}
  catch(err){console.error(err);b.disabled=false;say(form,'Não foi possível guardar a foto. Experimenta uma imagem JPG ou PNG.');}};
 const semFoto=c.querySelector('#nophoto');if(semFoto)semFoto.onclick=async()=>{const {error}=await sb.storage.from('avatars').remove([user.id+'/foto.jpg']);if(error)return say(c.querySelector('#photo'),'Não foi possível remover a foto.');URL.revokeObjectURL(avatar);avatar='';render();};
 c.querySelector('#rename').onsubmit=async e=>{e.preventDefault();const form=e.target,b=form.querySelector('button');b.disabled=true;say(form,'A guardar o teu nome…');
  const {data,error}=await sb.rpc('mudar_nome',{p_nome:form.elements.nome.value});b.disabled=false;
  if(error){const m=error.message||'';return say(form,/nome_ofensivo/.test(m)?'Esse nome não pode ser usado. Escolhe outro.':/nome_caracteres/.test(m)?'Usa só letras, espaços, hífen ou apóstrofo.':/nome_tamanho/.test(m)?'O nome precisa de 2 a 40 letras.':'Não foi possível mudar o nome agora. Fala com a equipa.');}
  displayName=data;render();};
 c.querySelector('#password').onsubmit=async e=>{e.preventDefault();const form=e.target,f=new FormData(form),password=f.get('password'),b=form.querySelector('button');
  if(password!==f.get('again'))return say(form,'As palavras-passe novas não coincidem.');
  b.disabled=true;say(form,'A confirmar e a guardar…');await sb.rpc('libertar_sessao');
  const check=await sb.auth.signInWithPassword({email:user.email,password:f.get('current')});
  if(check.error){b.disabled=false;await sessaoUnica();return say(form,'A palavra-passe actual está errada.');}
  const {error}=await sb.auth.updateUser({password,data:{password_set:true}});b.disabled=false;if(!error)form.reset();await sessaoUnica();say(form,error?'Não foi possível alterar a palavra-passe.':'Palavra-passe actualizada.');};
 sb.rpc('sou_cria').then(({data:k})=>{const el=c.querySelector('#partilha');if(!k||!el)return;const h=document.createElement('h3');h.textContent='Mestre da Jornada';el.before(h);if(k.cupao){const t=document.createElement('p');t.textContent='Cupão de Mestre ('+k.cupao.percentagem+'%): '+k.cupao.codigo;h.after(t);}});
sb.from('journey_support_requests').select('id,subject,resposta,respondido_em').not('resposta','is',null).order('respondido_em',{ascending:false}).limit(10).then(({data:l})=>{const el=c.querySelector('#respostas');if(!el||!l||!l.length)return;let visto='';try{visto=localStorage.getItem('resp-visto')||'';}catch{}
el.innerHTML='<h2 class="group">Mensagens da equipa</h2>';l.forEach(x=>{const d=document.createElement('div');d.className='convite';d.style.marginBottom='10px';const i=document.createElement('img');i.src='../assets/images/xirimbimbi-retrato.jpg';i.alt='Xirimbimbi';i.style.cssText='width:44px;height:44px;border-radius:50%;object-fit:cover;float:left;margin-right:12px';const t=document.createElement('strong');t.textContent=(x.respondido_em>visto?'Nova resposta: ':'')+x.subject;const p=document.createElement('p');p.textContent=x.resposta;d.append(i,t,p);el.append(d);});
try{localStorage.setItem('resp-visto',l[0].respondido_em||'');}catch{}});
sb.rpc('meu_desconto').then(({data:d,error})=>{const el=c.querySelector('#partilha');if(!el)return;if(error||!d||!d.pin){el.textContent='Os convites ainda não estão disponíveis.';return;}
el.textContent='';const add=(tag,text,cls)=>{const x=document.createElement(tag);x.textContent=text;if(cls)x.className=cls;el.append(x);return x;};
const n=d.compras,pct=Math.min(50,n*10);
add('h3','O teu código de convite');
add('p','O teu amigo compra a Jornada e escreve este código ao criar a palavra-passe. Tu sobes um degrau.');
const linha=add('div','','cv-codigo');const cod=document.createElement('strong');cod.textContent=d.pin;linha.append(cod);
const icone=(simbolo,nome,f)=>{const b=document.createElement('button');b.type='button';b.className='cv-icone';b.innerHTML=simbolo;b.setAttribute('aria-label',nome);b.title=nome;b.onclick=()=>f(b);linha.append(b);};
const copiar=async b=>{try{await navigator.clipboard.writeText(d.pin);b.textContent='OK';}catch{}};
icone('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 9h11v11H9z M5 15H4V4h11v1"/></svg>','Copiar código',copiar);
icone('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7 M8 7h9v9"/></svg>','Partilhar código',b=>{if(navigator.share)navigator.share({text:'O meu código para A Jornada do Criador é '+d.pin+'. Escreve-o ao criares a tua senha.'}).catch(()=>{});else copiar(b);});
const niveis=add('div','','cv-voo');[['Ninho','🪺',0],['Chocou','🐣',10],['Pequeno','🐥',20],['Médio','🐦',30],['Grande','🦅',40],['Voa','🪽',50]].forEach(([t,ic,v],i)=>{const x=document.createElement('span');x.innerHTML='<i>'+ic+'</i><b>'+t+'</b><small>'+(i?i+(i>1?' amigos':' amigo')+' · '+v+'%':'começo')+'</small>';if(Math.min(n,5)>=i)x.className='on';niveis.append(x);});
add('p',pct?'Tens '+pct+'% de desconto para usar.':'Ainda não tens desconto. O primeiro amigo dá-te 10%.');
const out=add('p','','cv-cupao');const mostra=k=>out.textContent='O teu cupão: '+k.codigo+' ('+k.percentagem+'%), válido até '+new Date(k.expira).toLocaleString('pt-PT')+'. Cola-o na Hotmart.';
if(d.cupao_activo)mostra(d.cupao_activo);
if(pct){const g=add('button','Gerar o meu cupão de '+pct+'%','btn');g.type='button';add('p','Ao gerar, a barra volta a zero. O cupão vale 48 horas; se não o usares, o desconto perde-se.');
g.onclick=async()=>{if(!confirm('Gerar o cupão agora? A barra volta a zero e o cupão vale 48 horas.'))return;g.disabled=true;const {data:x}=await sb.auth.getSession();const r=await fetch('/api/meu-cupao',{method:'POST',headers:{Authorization:'Bearer '+x.session.access_token}});const j=await r.json().catch(()=>({}));if(!r.ok){g.disabled=false;out.textContent=j.erro||'Não foi possível gerar o cupão.';return;}mostra(j);g.remove();niveis.querySelectorAll('span').forEach((s,i)=>s.className=i?'':'on');};}
add('h3','Onde podes usar o desconto');const onde=add('div','','cv-onde');['Começo do Cria','Jornada para oferecer','Próximo capítulo'].forEach(t=>{const x=document.createElement('span');x.textContent=t;onde.append(x);});
sb.rpc('meu_natal').then(({data:k})=>{if(k)add('p','O teu cupão de Natal ('+k.percentagem+'%): '+k.codigo);});});
c.querySelector('#out-all').onclick=async()=>{loading('A fechar as tuas sessões…');await sb.rpc('libertar_sessao',{p_todas:true});await sb.auth.signOut({scope:'global'});authView();};
}
// Despedida antes de cancelar. Cada origem segue o seu caminho:
// Angola: o site retira o acesso e abre o WhatsApp. Hotmart: cancela-se lá e o webhook retira o acesso.
function farewellView(){
 const src=entitlement?.source,num=String(cfg.WHATSAPP_NUMBER||'').replace(/\D/g,'');
 const como={angola_order:'Ao confirmares, o teu acesso termina já. Depois abre o WhatsApp para avisares a equipa.',hotmart:'A tua compra foi pela Hotmart, por isso cancelas lá, em «Minhas compras». O acesso é retirado quando a Hotmart confirmar.'}[src]||'O teu acesso foi dado pela equipa. Envia o pedido e tratamos dele.';
 const botao=src==='hotmart'?'<a class="action" href="https://consumer.hotmart.com" target="_blank" rel="noopener">Continuar para a Hotmart</a>':src==='angola_order'?'<button class="action" type="button" id="stop">Cancelar a minha assinatura</button>':'<button class="action" type="button" id="ask">Pedir cancelamento à equipa</button>';
 document.getElementById('content').innerHTML=`<section class="farewell" style="--foto:${foto('foto_despedida')}"><div><h1>Foi bom estar contigo durante a Jornada, meu cria.</h1><p>${como}</p><button class="action primary" type="button" id="stay">Quero ficar</button>${botao}<p class="notice" role="status" hidden></p></div></section>`;
 window.scrollTo(0,0);
 document.getElementById('stay').onclick=()=>{section='inicio';render();};
 const ask=document.getElementById('ask');if(ask)ask.onclick=()=>{supportSubject='Cancelar a minha assinatura';section='ajuda';render();};
 const stop=document.getElementById('stop');if(stop)stop.onclick=async()=>{stop.disabled=true;const n=document.querySelector('.farewell .notice');n.hidden=false;n.textContent='A cancelar a tua assinatura…';
  const {error}=await sb.rpc('cancelar_acesso_angola');
  if(error){stop.disabled=false;n.textContent='Não foi possível cancelar agora. Fala com a equipa em Reclamações.';return;}
  const wa=num?'https://wa.me/'+num+'?text='+encodeURIComponent('Olá! Cancelei a minha assinatura da Jornada do Criador. E-mail da conta: '+user.email):'';
  chapters=[];modules=[];elements=[];relations=[];library=[];
  app.innerHTML=`<main class="wait"><p>Assinatura cancelada. Até à próxima, cria.</p>${wa?`<a class="action primary" href="${wa}">Avisar no WhatsApp</a>`:''}<a class="link" href="../">Voltar à página inicial</a></main>`;
  if(wa)location.href=wa;};
}

async function action(a){
 if(a==='logout'){loading('A fechar a tua sessão. Até já, cria.');await sb.rpc('libertar_sessao');await sb.auth.signOut({scope:'local'});authView();return;}
 if(a.startsWith('temporada:')){const n=Number(a.slice(10));openSeason=openSeason===n?null:n;render();return;}
 if(a.startsWith('cat:')){libCat=a.slice(4)||null;render();window.scrollTo(0,0);return;}
 if(a==='biblioteca')libCat=null;
 if(a==='mapa'||a==='biblioteca'){section=a;activeChapter=null;render();return;}
 if(a.startsWith('chapter:')){chapterView(a.slice(8));return;}
 if(a.startsWith('mapchapter:')){activeChapter=a.slice(11);section='mapa';render();return;}
 if(a.startsWith('favorite:')){const id=a.slice(9);if(favorites.includes(id)){const {error}=await sb.from('library_favorites').delete().eq('library_item_id',id).eq('user_id',user.id);if(error)alert('Não foi possível actualizar os favoritos.');else favorites=favorites.filter(x=>x!==id);}else{const {error}=await sb.from('library_favorites').insert({library_item_id:id,user_id:user.id});if(error)alert('Não foi possível guardar o favorito.');else favorites.push(id);}render();}
}
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[role=button][data-action]')){e.preventDefault();e.target.click();}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b){e.preventDefault();action(b.dataset.action).catch(err=>{console.error(err);alert('Não foi possível concluir esta operação.');});}});
async function init(){
 if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||!window.supabase){app.innerHTML='<main class="center"><div><h1>Área reservada</h1><p>O Supabase ainda não está configurado em assets/js/config.js.</p></div></main>';return;}
 const hp=new URLSearchParams(location.hash.replace(/^#/,'')),flow=hp.get('type'),linkErr=hp.get('error_description')||hp.get('error');
 needsPassword=flow==='invite'||flow==='recovery';
 sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
 sb.auth.onAuthStateChange((event,session)=>{if(!session){user=null;authView();return;}if(event==='PASSWORD_RECOVERY'){needsPassword=true;setPasswordView();}});
 if(linkErr){history.replaceState(null,'',location.pathname);expiredView();return;}
 try{const {data:{session}}=await sb.auth.getSession();if(session&&!needsPassword)loading('A abrir a tua Jornada, cria…');if(session&&needsPassword){history.replaceState(null,'',location.pathname);setPasswordView();}else if(session)await bootSession();else authView();}catch(e){console.error(e);authView('Não foi possível carregar a área reservada. Verifica a configuração e as permissões da base de dados.');}
}
init();
})();