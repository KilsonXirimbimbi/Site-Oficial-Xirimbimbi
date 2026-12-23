/* Área reservada da Jornada do Criador. Conteúdos privados são sempre filtrados por RLS. */
(() => {
'use strict';
const cfg=window.SITE_CONFIG||{}, app=document.getElementById('app');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=v=>/^https?:\/\//i.test(String(v||''))?esc(v):'';
let previewMode=false,settings={},sb,user,displayName='',needsPassword=false,chapters=[],modules=[],elements=[],relations=[],library=[],favorites=[],section='inicio',activeChapter=null;
const para=t=>String(t||'').split(/\n{2,}/).map(x=>x.trim()).filter(Boolean).map(x=>`<p>${esc(x).replace(/\n/g,'<br>')}</p>`).join('');
const trunc=(t,n)=>{t=String(t||'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).trimEnd()+'…':t;};
const CATS={filmes:'Filmes',series:'Séries',reels:'Reels',livros:'Livros',musica:'Música',artes_plasticas:'Artes plásticas',outras:'Outras'};
const img=(u,alt,cls)=>safeUrl(u)?`<img class="${cls||''}" src="${safeUrl(u)}" alt="${esc(alt||'')}" loading="lazy">`:'';
const empty=(s)=>`<div class="empty">${esc(s)}</div>`;
const tile=(action,pill,title,text)=>`<article class="card clickable" data-action="${action}" role="button" tabindex="0"><span class="pill">${esc(pill)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></article>`;
const linkList=(arr)=>{const items=(Array.isArray(arr)?arr:[]).map(x=>typeof x==='string'?{title:x,url:x}:{title:x&&(x.title||x.label||x.name),url:x&&(x.url||x.href)}).filter(x=>safeUrl(x.url));return items.length?`<ul class="links">${items.map(x=>`<li><a class="link" href="${safeUrl(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title||x.url)}</a></li>`).join('')}</ul>`:'';};
const skeleton=()=>{app.innerHTML=`<div class="shell skeleton" aria-busy="true"><span class="sk-label" role="status">A abrir a tua área</span><header class="top"><div class="brand">XIRIMBIMBI</div><i class="sk sk-pill"></i></header><div class="layout"><main class="content"><i class="sk sk-title"></i>${'<i class="sk sk-season"></i>'.repeat(2)}<i class="sk sk-lib"></i></main></div></div>`;};
const btn=(label,action,cls='')=>`<button class="action ${cls}" data-action="${action}">${esc(label)}</button>`;
function authView(message=''){
 const angola=cfg.WHATSAPP_NUMBER?'https://wa.me/'+String(cfg.WHATSAPP_NUMBER).replace(/\D/g,'')+'?text='+encodeURIComponent(cfg.WHATSAPP_MESSAGE_JORNADA||'Olá! Quero comprar a Jornada do Criador em Angola.'):'#';
 const hotmart=cfg.HOTMART_URL||'#';
 app.innerHTML=`<main class="auth"><div class="auth-box"><h1>A Jornada do Criador</h1>${message?`<div class="notice">${esc(message)}</div>`:''}<div class="escolhas"><details class="e3" name="ac"><summary>Comprar acesso</summary><label class="field" style="display:flex;gap:.6rem;align-items:flex-start"><input id="portal-terms" type="checkbox" style="width:auto;margin-top:.3rem"><span>Li e concordo com os <button type="button" class="link" data-terms-open>termos de utilização e serviço</button>.</span></label><div class="grid" style="margin:1.2rem 0"><a id="portal-buy-angola" class="action primary" href="${esc(angola)}" aria-disabled="true" style="opacity:.45;pointer-events:none" target="_blank" rel="noopener">Comprar em Angola</a><a id="portal-buy-hotmart" class="action" href="${esc(hotmart)}" aria-disabled="true" style="opacity:.45;pointer-events:none" target="_blank" rel="noopener">Comprar na Hotmart</a></div></details><details class="e1" name="ac"><summary>Entrar na minha conta</summary><form id="login" style="margin-top:1rem"><label class="field"><span>E-mail</span><input name="email" type="email" required autocomplete="username"></label><label class="field"><span>Palavra-passe</span><input name="password" type="password" required autocomplete="current-password"></label><button class="action primary" type="submit">Entrar</button></form><p><a class="link" href="#" id="recover">Esqueci-me da palavra-passe</a></p></details></div></div></main>`;
 const termsBtn=app.querySelector('[data-terms-open]');if(termsBtn)termsBtn.onclick=()=>document.querySelector('body > button[data-terms-open]')?.click();
 const tc=document.getElementById('portal-terms');if(tc)tc.onchange=()=>['portal-buy-angola','portal-buy-hotmart'].forEach(id=>{const a=document.getElementById(id);a.style.opacity=tc.checked?'1':'.45';a.style.pointerEvents=tc.checked?'auto':'none';a.setAttribute('aria-disabled',String(!tc.checked));});
 if(message){const d=app.querySelector('.e1');if(d)d.open=true;}
 const login=document.getElementById('login');if(login)login.onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const {error}=await sb.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});if(error)authView('Não foi possível iniciar sessão. Confirma o email e a palavra-passe.');else{skeleton();await bootSession();}};
 const recover=document.getElementById('recover');if(recover)recover.onclick=async e=>{e.preventDefault();const email=document.querySelector('#login [name=email]').value.trim();if(!email){authView('Introduz o teu email no formulário de entrada e volta a seleccionar «Esqueci-me da palavra-passe».');return;}const r=await fetch('/api/auth/recover',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});const j=await r.json().catch(()=>({}));authView(r.ok&&j.ok?'Se existir uma conta associada a este email, receberás instruções de recuperação.':(j.error==='email_nao_configurado'?'O envio de emails ainda não está configurado. Contacta o apoio.':'Não foi possível enviar o email neste momento. Tenta novamente dentro de instantes.'));};
}
async function sessaoUnica(){try{const {data,error}=await sb.rpc('registar_sessao');if(error||data!==false)return true;}catch{return true;}await sb.auth.signOut({scope:'local'});user=null;authView('A tua conta foi aberta noutro dispositivo. Entra de novo para continuar aqui.');return false;}
setInterval(()=>{if(user&&!document.hidden)sessaoUnica();},30000);
function setPasswordView(message=''){
 app.innerHTML=`<main class="auth"><div class="eyebrow">A Jornada do Criador</div><h1>Define a tua palavra-passe</h1><p>Escolhe uma palavra-passe para entrares sempre que quiseres.</p>${message?`<div class="notice">${esc(message)}</div>`:''}<form id="setpw"><label class="field"><span>Nova palavra-passe (mínimo 8 caracteres)</span><input name="password" type="password" minlength="8" required autocomplete="new-password"></label><label class="field"><span>Repete a palavra-passe</span><input name="again" type="password" minlength="8" required autocomplete="new-password"></label><button class="action primary" type="submit">Guardar e entrar</button></form></main>`;
 document.getElementById('setpw').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),pw=String(f.get('password')||''),again=String(f.get('again')||'');
  if(pw.length<8)return setPasswordView('A palavra-passe precisa de pelo menos 8 caracteres.');
  if(pw!==again)return setPasswordView('As duas palavras-passe não coincidem.');
  const {error}=await sb.auth.updateUser({password:pw});
  if(error)return setPasswordView('Não foi possível guardar a palavra-passe. Pede um novo link e tenta outra vez.');
  needsPassword=false;await bootSession();};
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
 if(!await sessaoUnica())return;
 const {data:access,error}=await sb.from('journey_entitlements').select('id').eq('user_id',user.id).eq('status','active').limit(1);
 if(error)throw error;
 if(!access?.length){
  // Administradores podem pré-visualizar a área exactamente como o participante a vê.
  try{const {data:adm}=await sb.from('admins').select('user_id').eq('user_id',user.id).limit(1);previewMode=!!(adm&&adm.length);}catch(e){previewMode=false;}
 }
 if(!access?.length&&!previewMode){authView('A tua conta existe, mas ainda não tem acesso activo. Podes comprar através de uma das opções acima ou contactar o apoio se já pagaste.');return;}
 try{const {data:pf}=await sb.from('profiles').select('display_name').eq('id',user.id).maybeSingle();displayName=(pf&&pf.display_name)||'';}catch(e){displayName='';}
 await loadData();const m=new URLSearchParams(location.search).get('mapa');if(m&&chapters.some(x=>String(x.id)===m)){section='mapa';activeChapter=chapters.find(x=>String(x.id)===m).id;}render();
}
const NAV_ICONS={inicio:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',temporadas:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>',biblioteca:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 1 16-4 .5z"/>',favoritos:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',conta:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',ajuda:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-1.1 1.1-1.9 1.5-1.9 3.3M12 17.5v.1"/>'};
const navIcon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${NAV_ICONS[k]}</svg>`;
let menuOpen=false;
function setMenu(open){menuOpen=open;const m=document.getElementById('member-menu'),t=document.getElementById('member-toggle');if(!m||!t)return;m.hidden=!open;t.setAttribute('aria-expanded',String(open));}
function render(){
 menuOpen=false;
 const items=[['temporadas','Temporadas'],['biblioteca','Biblioteca'],['favoritos','Favoritos'],['conta','Minha conta'],['ajuda','Ajuda']];
 const current=section==='inicio'?'temporadas':section;
 app.innerHTML=`<div class="shell"><header class="top"><div class="brand">XIRIMBIMBI</div><nav class="top-nav" aria-label="Navegação"><button class="icon-btn${section==='inicio'?' active':''}" data-section="inicio" aria-label="Início">${navIcon('inicio')}</button><button class="icon-btn" id="member-toggle" aria-label="Menu" aria-expanded="false" aria-controls="member-menu"><span class="burger" aria-hidden="true"></span></button></nav><div class="member-menu" id="member-menu" hidden>${items.map(([k,t])=>`<button data-section="${k}" class="${current===k?'active':''}">${navIcon(k)}<span>${t}</span></button>`).join('')}<small>${esc(user.email||'')}</small>${btn('Sair','logout')}</div></header>${previewMode?'<div class="preview-bar" role="status">Pré-visualização do administrador: vês o que o participante vê (só o conteúdo publicado). <a href="../admin/">Voltar ao painel</a></div>':''}<div class="layout"><main class="content" id="content"></main></div><footer style="display:flex;flex-wrap:wrap;gap:1.5rem;justify-content:center;padding:2rem 1rem"><button class="link" id="foot-terms">Termos e serviços</button><button class="link" data-section="ajuda">Reclamações</button><a class="link" href="../">Início do site</a></footer></div>`;
 document.getElementById('foot-terms').onclick=e=>{e.stopPropagation();document.querySelector('body > button[data-terms-open]')?.click();};
 document.getElementById('member-toggle').onclick=()=>setMenu(!menuOpen);
 document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{section=b.dataset.section==='temporadas'?'inicio':b.dataset.section;activeChapter=null;libCat=null;render();window.scrollTo(0,0);});
 const c=document.getElementById('content');
 if(section==='inicio')home(c);
 else if(section==='mapa')mapView(c);
 else if(section==='biblioteca'||section==='favoritos')libraryView(c,section==='favoritos');
 else if(section==='conta')account(c);
 else if(section==='ajuda')supportView(c);
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false);});
document.addEventListener('click',e=>{if(menuOpen&&!e.target.closest('#member-menu,#member-toggle'))setMenu(false);});

function supportView(c){
 c.innerHTML=`<div class="eyebrow">Apoio e acompanhamento</div><h1>Precisas de reportar alguma coisa?</h1><p>Conta-me o que aconteceu. Podes anexar uma imagem para ajudar a explicar o problema. A mensagem chega directamente à equipa e fica registada nesta área.</p><form id="support-form" class="card" style="max-width:760px"><label class="field"><span>Assunto</span><input name="subject" maxlength="140" required placeholder="Ex.: Não consigo abrir um módulo"></label><label class="field"><span>Mensagem</span><textarea name="message" minlength="10" maxlength="5000" rows="6" required placeholder="Explica o que aconteceu…"></textarea></label><label class="field"><span>Imagem (opcional, JPG, PNG ou WebP até 5 MB)</span><input name="attachment" type="file" accept="image/jpeg,image/png,image/webp"></label><button class="action primary" type="submit">Enviar pedido</button><p class="notice" id="support-status" role="status" hidden></p></form><h2 style="margin-top:2rem">Os teus pedidos</h2><div id="support-history">A carregar…</div>`;
 const form=c.querySelector('#support-form'),status=c.querySelector('#support-status'),history=c.querySelector('#support-history');
 sb.from('journey_support_requests').select('id,subject,status,created_at').order('created_at',{ascending:false}).then(({data,error})=>{history.innerHTML=error?empty('Não foi possível carregar os pedidos.'):data?.length?data.map(x=>`<article class="card"><div class="row"><b>${esc(x.subject)}</b><span class="pill">${esc(x.status.replace('_',' '))}</span></div><small>${new Date(x.created_at).toLocaleString('pt-PT')}</small></article>`).join(''):empty('Ainda não enviaste nenhum pedido.');});
 form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button[type=submit]');b.disabled=true;status.hidden=false;status.textContent='A enviar…';try{let path=null;const file=form.elements.namedItem('attachment').files[0];if(file){if(file.size>5242880)throw new Error('A imagem ultrapassa 5 MB.');if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Formato de imagem não permitido.');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';path=user.id+'/'+crypto.randomUUID()+'.'+ext;const up=await sb.storage.from('support-attachments').upload(path,file,{contentType:file.type,upsert:false});if(up.error)throw up.error;}
 const ins=await sb.from('journey_support_requests').insert({user_id:user.id,email:user.email,subject:form.elements.namedItem('subject').value.trim(),message:form.elements.namedItem('message').value.trim(),attachment_path:path});if(ins.error)throw ins.error;form.reset();status.textContent='Pedido enviado. A equipa vai recebê-lo na área administrativa.';const fresh=await sb.from('journey_support_requests').select('id,subject,status,created_at').order('created_at',{ascending:false});history.innerHTML=(fresh.data||[]).map(x=>`<article class="card"><div class="row"><b>${esc(x.subject)}</b><span class="pill">${esc(x.status.replace('_',' '))}</span></div><small>${new Date(x.created_at).toLocaleString('pt-PT')}</small></article>`).join('')||empty('Ainda não enviaste nenhum pedido.');
 }catch(err){console.error(err);status.textContent='Não foi possível enviar. Confirma a migração v18 e tenta novamente.';}finally{b.disabled=false;}};
}

function seriesCard(){
 const t=settings.series_title||'A Série',txt=settings.series_text||'Acompanha o percurso e regressa aos capítulos sempre que precisares.',im=settings.series_image,link=settings.series_link;
 return `<article class="series-card">${im?img(im,t,'series-img'):''}<div class="series-body"><h2>${esc(t)}</h2><p>${esc(txt)}</p>${safeUrl(link)?`<div><a class="action primary" href="${safeUrl(link)}" target="_blank" rel="noopener noreferrer">Ver a série</a></div>`:''}</div></article>`;
}
let openSeason=null;
function seasons(){return [...new Set(chapters.map(x=>x.season||1))].sort((x,y)=>x-y);}
function chapterCard(ch,i){
 const h=safeUrl(ch.hotmart_url||'');
 return `<article class="card chapter-card">${ch.cover_url?img(ch.cover_url,ch.title,'chapter-img'):''}<b class="num">${String(i+1).padStart(2,'0')}</b><h3>${esc(ch.title)}</h3>${ch.summary?`<p>${esc(trunc(ch.summary,160))}</p>`:''}${safeUrl(ch.map_image_url)?`<button class="map-thumb" data-action="mapchapter:${ch.id}" aria-label="Abrir o mapa de ${esc(ch.title)}">${img(ch.map_image_url,'Mapa de '+ch.title)}</button>`:''}<div class="chapter-actions">${btn('Abrir capítulo','chapter:'+ch.id,'primary')}<button class="action faixa-mapa" data-action="mapchapter:${ch.id}">Mapa do Criador</button>${h?`<a class="action" href="${h}" target="_blank" rel="noopener noreferrer">Ver na Hotmart</a>`:''}</div></article>`;
}
function home(c){
 const list=seasons();
 const blocks=list.map(n=>{const open=openSeason===n,cs=chapters.filter(x=>(x.season||1)===n);
  return `<section class="season${open?' open':''}"><button class="season-head" data-action="temporada:${n}" aria-expanded="${open}"><span>Temporada ${n}</span><i class="chev" aria-hidden="true"></i></button>${open?`<div class="season-body">${n===list[0]&&(settings.series_title||settings.series_image||settings.series_link)?seriesCard():''}<div class="chapter-grid">${cs.map((ch,i)=>chapterCard(ch,i)).join('')}</div></div>`:''}</section>`;}).join('');
 c.innerHTML=`<h1>Olá${displayName?', '+esc(displayName):''}.</h1>${list.length?blocks:empty('Ainda não há capítulos publicados.')}<button class="home-library" data-action="biblioteca"><span><strong>Biblioteca Criativa</strong><small>Referências organizadas por tipo</small></span><i class="chev" aria-hidden="true"></i></button>`;
}

function chapterView(id){
 const ch=chapters.find(x=>x.id===id);if(!ch)return;openSeason=ch.season||1;const ms=modules.filter(x=>x.chapter_id===id);
 const hot=safeUrl(ch.hotmart_url||settings.series_link),mapa='./?mapa='+encodeURIComponent(ch.id);
 const foto=img(ch.cover_url,ch.title,'cover')||'<span class="action primary">Ver capítulo</span>';
 document.getElementById('content').innerHTML=`<p><a class="link" href="#" id="backfilm">Voltar</a></p><div class="eyebrow">Capítulo ${chapters.indexOf(ch)+1}</div><h1>${esc(ch.title)}</h1>${hot?`<a href="${hot}" target="_blank" rel="noopener" aria-label="Ver o capítulo">${foto}</a>`:img(ch.cover_url,ch.title,'cover')}<section class="chapter-map-preview">${ch.map_image_url?`<img src="${safeUrl(ch.map_image_url)}" alt="Mapa de ${esc(ch.title)}">`:''}<a class="action primary" href="${mapa}" target="_blank" rel="noopener">Abrir mapa</a></section>${ch.summary?`<p class="lead">${esc(ch.summary)}</p>`:''}<div class="prose">${para(ch.body)}</div>${linkList(ch.materials)?`<h3>Materiais</h3>${linkList(ch.materials)}`:''}${linkList(ch.links)?`<h3>Ligações</h3>${linkList(ch.links)}`:''}${ms.map(m=>`<article class="card module">${img(m.image_url,m.title,'module-img')}<h3>${esc(m.title)}</h3><div class="prose">${para(m.body)}</div></article>`).join('')}`;
 document.getElementById('backfilm').onclick=e=>{e.preventDefault();section='inicio';render();};
}
function mapView(c){
 if(activeChapter){mapChapter(c,activeChapter);return;}
 c.innerHTML=`<div class="eyebrow">Mapa do Criador</div><h1>Escolhe um capítulo</h1>${chapters.length?`<div class="grid">${chapters.map(ch=>`${tile('mapchapter:'+ch.id,'Mapa',ch.title,elements.filter(e=>e.chapter_id===ch.id).length+' elementos no mapa')}`).join('')}</div>`:empty('Ainda não existem mapas publicados.')}`;
}
function mapChapter(c,id){
 const ch=chapters.find(x=>x.id===id);const nodes=elements.filter(e=>e.chapter_id===id);const ids=new Set(nodes.map(n=>n.id));const rels=relations.filter(r=>ids.has(r.from_element_id)&&ids.has(r.to_element_id));
 const at=chapters.indexOf(ch),n=chapters.length;
 queueMicrotask(()=>{const u=safeUrl(ch.hotmart_url||settings.series_link);if(u)c.insertAdjacentHTML('beforeend',`<p><a class="action primary" href="${u}" target="_blank" rel="noopener">Ver o capítulo</a></p>`);});
 const ir=d=>{activeChapter=chapters[(at+d+n)%n].id;mapChapter(c,activeChapter);};
 c.onkeydown=null;document.onkeydown=e=>{if(section==='mapa'&&activeChapter&&n>1){if(e.key==='ArrowLeft')ir(-1);if(e.key==='ArrowRight')ir(1);}};
 let x0=null,y0=0;c.ontouchstart=e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY;};
 c.ontouchend=e=>{if(x0===null||section!=='mapa'||!activeChapter||n<2)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)ir(dx<0?1:-1);};
 setTimeout(()=>{const a=c.querySelector('#mprev'),z=c.querySelector('#mnext');if(a)a.onclick=()=>ir(-1);if(z)z.onclick=()=>ir(1);});
 c.innerHTML=`<p><a class="link" href="#" id="backmaps">Todos os mapas</a></p>${n>1?`<nav class="map-nav" aria-label="Mudar de mapa"><button id="mprev" aria-label="Mapa anterior"><i class="chev left" aria-hidden="true"></i></button><span>${at+1} de ${n}</span><button id="mnext" aria-label="Mapa seguinte"><i class="chev" aria-hidden="true"></i></button></nav>`:''}<div class="eyebrow">Mapa do capítulo</div><h1>${esc(ch?.title||'Mapa')}</h1>${ch?.roadmap_url?`<p><a class="link" href="${safeUrl(ch.roadmap_url)}" target="_blank" rel="noopener">Abrir roadmap</a></p>`:''}${ch?.map_image_url?`<figure class="map-full-image"><img src="${safeUrl(ch.map_image_url)}" alt="Mapa do capítulo ${esc(ch.title)}"></figure>`:''}${nodes.length?`<div class="map">${nodes.map(n=>{const outgoing=rels.filter(r=>r.from_element_id===n.id);return `<article class="map-node">${img(n.image_url,n.title,'node-img')}<small>${esc(n.element_type||'IDEIA')}</small><h3>${esc(n.title)}</h3><p>${esc(n.body||'')}</p>${outgoing.map(r=>{const target=nodes.find(x=>x.id===r.to_element_id);return `<div class="relation">${esc(r.label||'Relaciona-se com')}: ${esc(target?.title||'')}</div>`;}).join('')}</article>`;}).join('')}</div>`:empty('Este mapa ainda não tem elementos publicados.')}`;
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
function account(c){
 const created=user.created_at?new Date(user.created_at).toLocaleDateString('pt-PT'):'—';
 const last=user.last_sign_in_at?new Date(user.last_sign_in_at).toLocaleDateString('pt-PT'):'—';
 c.innerHTML=`<div class="eyebrow">A tua conta</div><h1>Minha conta</h1><div class="account-details card"><div><span>Nome</span><strong>${esc(displayName||user.user_metadata?.full_name||'Não indicado')}</strong></div><div><span>E-mail</span><strong>${esc(user.email||'—')}</strong></div><div><span>Conta criada</span><strong>${created}</strong></div><div><span>Último acesso</span><strong>${last}</strong></div></div><section class="card account-security"><h2>Segurança</h2><form id="password"><label class="field"><span>Palavra-passe actual</span><input name="current" type="password" required autocomplete="current-password"></label><label class="field"><span>Nova palavra-passe</span><input name="password" type="password" minlength="8" required autocomplete="new-password"></label><label class="field"><span>Repete a nova</span><input name="again" type="password" minlength="8" required autocomplete="new-password"></label><button class="action primary">Alterar palavra-passe</button></form><p><button class="link" id="out-all">Terminar sessão em todos os dispositivos</button></p></section>`;
 document.getElementById('password').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),password=f.get('password');if(password!==f.get('again'))return alert('As palavras-passe novas não coincidem.');const check=await sb.auth.signInWithPassword({email:user.email,password:f.get('current')});if(check.error)return alert('A palavra-passe actual está errada.');const {error}=await sb.auth.updateUser({password});if(!error)e.target.reset();alert(error?'Não foi possível alterar a palavra-passe.':'Palavra-passe actualizada.');};
 document.getElementById('out-all').onclick=async()=>{await sb.auth.signOut({scope:'global'});authView();};
}

async function action(a){
 if(a==='logout'){await sb.auth.signOut();authView();return;}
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
 if(linkErr){history.replaceState(null,'',location.pathname);return authView('Este link expirou ou já foi utilizado. Usa «Esqueci-me da palavra-passe» para receberes um novo.');}
 try{const {data:{session}}=await sb.auth.getSession();if(session&&!needsPassword)skeleton();if(session&&needsPassword){history.replaceState(null,'',location.pathname);setPasswordView();}else if(session)await bootSession();else authView();}catch(e){console.error(e);authView('Não foi possível carregar a área reservada. Verifica a configuração e as permissões da base de dados.');}
}
init();
})();