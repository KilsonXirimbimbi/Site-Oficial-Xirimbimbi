if (/(^#|&)(type=(recovery|invite)|error_code=)/.test(location.hash)) location.replace('/jornada/' + location.hash);
(() => {
 const menu=document.querySelector('.menu'), toggle=document.querySelector('.menu-toggle'), close=document.querySelector('.menu-close');
 if(toggle&&menu)toggle.addEventListener('click',()=>menu.classList.add('open'));
 if(close&&menu)close.addEventListener('click',()=>menu.classList.remove('open'));
 if(menu)menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>menu.classList.remove('open')));
 document.querySelectorAll('[data-modal-open]').forEach(b=>b.addEventListener('click',()=>{const m=document.getElementById(b.dataset.modalOpen);if(m)m.classList.add('open')}));
 document.querySelectorAll('[data-modal-close]').forEach(b=>b.addEventListener('click',()=>b.closest('.modal')?.classList.remove('open')));
 document.querySelectorAll('.modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open')}));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.modal.open').forEach(m=>m.classList.remove('open'))});
 document.querySelectorAll('[data-year]').forEach(x=>x.textContent=new Date().getFullYear());
 const cfg=window.SITE_CONFIG||{};
 // Botão flutuante: só aparece quando existe um número real configurado.
 document.querySelectorAll('.contact-float').forEach(a=>{const n=String(cfg.WHATSAPP_NUMBER||'').replace(/[^0-9]/g,'');if(n){a.href='https://wa.me/'+n+'?text='+encodeURIComponent(cfg.WHATSAPP_MESSAGE||'Olá! Vim pelo teu site.');a.hidden=false;}else{a.hidden=true;}});
 document.querySelectorAll('[data-modal-open]').forEach(b=>b.addEventListener('click',e=>{const m=document.getElementById(b.dataset.modalOpen);if(m){e.preventDefault();m.classList.add('open');document.body.classList.add('lock');}}));

 const getCk=n=>{const m=document.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?decodeURIComponent(m[1]):''};
 const consentAll=()=>{try{return localStorage.getItem('site-cookie-choice')==='all'}catch(e){return false}};
 const keepCountry=c=>{try{sessionStorage.setItem('visitor-country',c)}catch(e){} if(consentAll())document.cookie='visitor-country='+c+'; max-age=2592000; path=/; SameSite=Lax';};
 async function countryRemote(){
   let stored=''; try{stored=sessionStorage.getItem('visitor-country')||''}catch(e){} if(!stored&&consentAll())stored=getCk('visitor-country'); if(stored)return stored;
   if(!cfg.COUNTRY_ENDPOINT)return '';
   try{const r=await fetch(cfg.COUNTRY_ENDPOINT,{headers:{'Accept':'application/json'}});if(!r.ok)throw new Error('country lookup');const d=await r.json();const c=String(d.country||d.country_code||'').toUpperCase();if(c.length===2)keepCountry(c);return c.length===2?c:'';}catch(e){return '';}
 }
 document.querySelectorAll('[data-country-route]').forEach(async el=>{
   const c=await country(); if(!c)return;
   el.dataset.detectedCountry=c;
   const status=document.querySelector(el.dataset.countryStatus||'[data-country-status]');
   if(status)status.textContent=c==='AO'?'Detectámos que estás em Angola.':'País identificado: '+c+'.';
   const ao=el.querySelector('[data-route="AO"]'), intl=el.querySelector('[data-route="INTL"]');
   if(c==='AO'&&ao){ao.hidden=false;ao.classList.add('recommended');} else if(intl){intl.hidden=false;intl.classList.add('recommended');}
   el.dataset.routeReady='true';
 });

 async function country(){const r=await countryRemote();if(r)return r;try{const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'',lang=navigator.language||'';if(tz==='Africa/Luanda'||/-AO$/i.test(lang)){keepCountry('AO');return 'AO';}if(tz){keepCountry('ZZ');return 'ZZ';}}catch(e){}return '';}
 const lockBody=()=>document.body.classList.toggle('lock',!!document.querySelector('.modal.open'));
 const mk=(id,html,cls)=>{const m=document.createElement('div');m.className='modal';m.id=id;m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.innerHTML='<div class="dialog '+(cls||'')+'"><button class="dialog-close" data-modal-close aria-label="Fechar">×</button>'+html+'</div>';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-modal-close]')){m.classList.remove('open');lockBody();}});return m;};
 if(window.SITE_TERMS){const tm=mk('terms-modal','<h3>Termos</h3>'+window.SITE_TERMS,'terms-dialog');document.querySelectorAll('[data-terms-open]').forEach(b=>b.addEventListener('click',()=>{tm.classList.add('open');lockBody();}));}
  if(document.querySelector('[data-book-open]')){const syn=(cfg.JUDAS_SYNOPSIS||[]).map(p=>'<p>'+p+'</p>').join('');const bm=mk('book-modal','<div class="book-grid">'+(cfg.JUDAS_COVER_URL?'<div class="media-slot product-img cover"><img src="'+cfg.JUDAS_COVER_URL+'" alt="Capa de Judas Tem Depressão"></div>':'<div class="media-slot product-img cover">Capa do livro</div>')+'<div class="book-text"><span class="eyebrow">Sinopse</span>'+syn+'<div class="buy-options" style="display:grid;gap:.8rem;margin-top:1.2rem"><a class="btn btn-red" id="book-buy-angola" href="#" target="_blank" rel="noopener noreferrer">Comprar em Angola</a><a class="btn" id="book-buy-amazon" href="#" target="_blank" rel="noopener noreferrer">Comprar na Amazon</a></div></div></div>','book-dialog');const ctaAo=bm.querySelector('#book-buy-angola'),ctaAz=bm.querySelector('#book-buy-amazon');
  // Angola: gateway (se activo) ou WhatsApp. Fora de Angola (ou país não detectado): Amazon.
  const wa=cfg.WHATSAPP_NUMBER?'https://wa.me/'+cfg.WHATSAPP_NUMBER+'?text='+encodeURIComponent(cfg.WHATSAPP_MESSAGE||''):'';
  const route=()=>{const dest=cfg.JUDAS_ANGOLA_URL||wa;
    if(dest){ctaAo.href=dest;}else{ctaAo.addEventListener('click',e=>{e.preventDefault();alert('O contacto de encomendas em Angola ainda não está configurado.');});}
    if(cfg.JUDAS_AMAZON_URL&&/^https:\/\//i.test(cfg.JUDAS_AMAZON_URL)){ctaAz.href=cfg.JUDAS_AMAZON_URL;}else{ctaAz.addEventListener('click',e=>{e.preventDefault();alert('A ligação da Amazon ainda não está configurada.');});}};
  route();
  document.querySelectorAll('[data-book-open]').forEach(b=>b.addEventListener('click',async()=>{bm.classList.add('open');lockBody();}));}
 const vm=document.getElementById('video-modal');
 if(vm){const vv=vm.querySelector('video'),fr=vm.querySelector('iframe');
  const stop=()=>{if(vv)vv.pause();if(fr){fr.src='about:blank';fr.hidden=true;}};
  new MutationObserver(()=>{if(!vm.classList.contains('open'))stop();}).observe(vm,{attributes:true,attributeFilter:['class']});
  document.querySelectorAll('.vid').forEach(v=>{
   const src=v.dataset.src,slot=v.querySelector('.vid-slot');
   if(slot&&src){const pv=document.createElement('video');pv.muted=true;pv.playsInline=true;pv.preload='metadata';pv.src=src+'#t=0.1';if(v.dataset.poster)pv.poster=v.dataset.poster;pv.setAttribute('aria-hidden','true');slot.insertBefore(pv,slot.firstChild);}
   else if(slot&&v.dataset.poster){const im=document.createElement('img');im.src=v.dataset.poster;im.alt='';slot.insertBefore(im,slot.firstChild);}
   v.addEventListener('click',()=>{
    if(src){if(fr){fr.hidden=true;fr.src='about:blank';}vv.hidden=false;vv.src=src;vm.classList.add('open');lockBody();vv.play().catch(()=>{});}
    else if(v.dataset.ig&&fr){vv.pause();vv.hidden=true;fr.hidden=false;fr.src=v.dataset.ig.replace(/\/?$/,'/')+'embed/';vm.classList.add('open');lockBody();}
    else if(v.dataset.ig){window.open(v.dataset.ig,'_blank','noopener');}
   });});}
 const scrub=document.querySelector('[data-scrub]');
 if(scrub){const ws0=scrub.textContent.trim().split(/\s+/);scrub.innerHTML=ws0.map(w=>'<span class="w">'+w+'</span>').join(' ');const ws=scrub.querySelectorAll('.w');const up=()=>{const r=scrub.getBoundingClientRect(),vh=innerHeight;const p=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.3)));const n=Math.round(p*ws.length*1.1);ws.forEach((w,i)=>w.classList.toggle('on',i<n));};up();addEventListener('scroll',up,{passive:true});addEventListener('resize',up);}
 const steps=document.querySelector('.steps');
 if(steps){const fill=steps.querySelector('.steps-track i'),items=steps.querySelectorAll('.step');const up2=()=>{const r=steps.getBoundingClientRect(),vh=innerHeight;fill.style.transform='scaleY('+Math.min(1,Math.max(0,(vh*.65-r.top)/r.height))+')';items.forEach(it=>it.classList.toggle('on',it.getBoundingClientRect().top<vh*.65));};up2();addEventListener('scroll',up2,{passive:true});addEventListener('resize',up2);}
 const sendForm=async(ep,data)=>{if(String(ep).charAt(0)==='/'){const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let out={};try{out=await r.json();}catch(e){}if(!r.ok||out.ok===false)throw new Error(out.error||'Não foi possível guardar a mensagem.');return out;}throw new Error('O endpoint de contacto tem de ser uma rota segura do próprio site.');};const form=document.querySelector('#contact-form');
 if(form)form.addEventListener('submit',async e=>{e.preventDefault();const status=form.querySelector('.notice');const endpoint=cfg.CONTACT_ENDPOINT;if(!endpoint){status.textContent='O envio ainda não está activo.';return;}const data=Object.fromEntries(new FormData(form).entries());try{await sendForm(endpoint,data);status.textContent=`Obrigado${data.name||data.nome?', '+String(data.name||data.nome).trim().split(' ')[0]:''}. A tua mensagem chegou ao Xirimbimbi e a resposta segue para o contacto que deixaste.`;status.classList.add('enviada');form.reset();}catch(err){status.textContent=(err&&err.message)||'O serviço está temporariamente indisponível. Tenta novamente mais tarde.';}});
 const amazonButton=document.querySelector('#amazon-button');
 if(amazonButton){amazonButton.addEventListener('click',e=>{const url=cfg.JUDAS_AMAZON_URL||'';if(!url){e.preventDefault();const note=document.querySelector('[data-amazon-status]');if(note)note.textContent='A ligação oficial da edição na Amazon ainda não foi adicionada.';else alert('A ligação oficial da edição na Amazon ainda não foi adicionada.');}else{e.preventDefault();window.open(url,'_blank','noopener');}});}

 const openModal=id=>{const m=document.getElementById(id);if(m){m.classList.add('open');document.body.classList.add('lock');}};
 const bookForm=document.querySelector('#book-order-form');
 if(bookForm)bookForm.addEventListener('submit',async e=>{e.preventDefault();const status=bookForm.querySelector('.notice');const endpoint=cfg.BOOK_ORDER_ENDPOINT;if(!endpoint){status.textContent='O formulário está preparado. Falta ligar a base de dados de encomendas para activar os pedidos.';return;}const data=Object.fromEntries(new FormData(bookForm).entries());data.produto='Judas Tem Depressão';try{await fetch(endpoint,{method:'POST',mode:'no-cors',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});status.textContent='Pedido submetido. Entraremos em contacto para confirmar os detalhes.';bookForm.reset();}catch(err){status.textContent='Não foi possível submeter o pedido. Tenta novamente.';}});
 const lead=document.querySelector('#lead-form');
 if(lead)lead.addEventListener('submit',async e=>{e.preventDefault();const st=lead.querySelector('.notice');const ep=cfg.JORNADA_LEADS_ENDPOINT;if(!ep){st.textContent='O registo ainda não está activo. Volta em breve.';return;}const d=Object.fromEntries(new FormData(lead).entries());const sel=lead.querySelector('[name="ddi"]');if(sel){d.pais=(sel.selectedOptions[0].textContent||'').split(' ')[0];d.telefone=(d.ddi||'')+' '+String(d.telefone||'').replace(/[^0-9]/g,'');delete d.ddi;}d.origem='Jornada do Criador';try{await sendForm(ep,d);lead.hidden=true;document.querySelector('#lead-done').hidden=false;}catch(err){st.textContent='Não foi possível enviar. Tenta novamente.';}});
 let cookie=document.querySelector('[data-cookie-banner]');
 if(!cookie){cookie=document.createElement('aside');cookie.className='cookie-banner';cookie.dataset.cookieBanner='';cookie.hidden=true;cookie.innerHTML='<p>Este site utiliza apenas recursos essenciais. Cookies opcionais só são activados com o teu consentimento.</p><div class="cookie-actions"><button type="button" data-cookie-choice="essential">Apenas essenciais</button><button type="button" data-cookie-choice="all">Aceitar opcionais</button></div>';document.body.appendChild(cookie);}
 let ck='';try{ck=localStorage.getItem('site-cookie-choice')||''}catch(e){} if(cookie&&!ck)cookie.hidden=false;
 document.querySelectorAll('[data-cookie-choice]').forEach(b=>b.addEventListener('click',()=>{try{localStorage.setItem('site-cookie-choice',b.dataset.cookieChoice)}catch(e){}if(cookie)cookie.hidden=true;}));
 const hdr=document.querySelector('.site-header');
 const onScroll=()=>{if(hdr)hdr.classList.toggle('scrolled',window.scrollY>40)};onScroll();window.addEventListener('scroll',onScroll,{passive:true});
 const setMenu=o=>{if(!menu)return;menu.classList.toggle('open',o);menu.setAttribute('aria-hidden',String(!o));if(toggle)toggle.setAttribute('aria-expanded',String(o));document.body.classList.toggle('lock',o)};
 if(toggle)toggle.addEventListener('click',()=>setMenu(true));
 if(close)close.addEventListener('click',()=>setMenu(false));
 if(menu)menu.querySelectorAll('a,[data-book-open]').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
 const sync=()=>document.body.classList.toggle('lock',!!document.querySelector('.modal.open')||(menu&&menu.classList.contains('open')));
 document.addEventListener('click',()=>setTimeout(sync,0));document.addEventListener('keydown',()=>setTimeout(sync,0));
 const here=location.pathname.replace(/index\.html$/,'');
 document.querySelectorAll('.menu nav a:not([target])').forEach(a=>{if(new URL(a.href,location.href).pathname.replace(/index\.html$/,'')===here)a.setAttribute('aria-current','page')});
 document.documentElement.classList.add('js');
 const rv=document.querySelectorAll('.section-head,.card,.work-card,.component-card,.service-card,.area,.split>*,.book-row,.hero-copy>*');
 if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}}),{threshold:.12});rv.forEach(el=>{el.classList.add('reveal');io.observe(el)});}
 if(menu)menu.addEventListener('click',e=>{if(e.target===menu)setMenu(false)});
})();

/* v10.4: botões de compra da Jornada (Hotmart e WhatsApp Angola) e envio protegido */
(function(){const c=window.SITE_CONFIG||{};
document.querySelectorAll('[data-hotmart]').forEach(a=>{a.href=c.HOTMART_URL||'#';a.target='_blank';a.rel='noopener';});
document.querySelectorAll('[data-jornada-wa]').forEach(a=>{if(c.WHATSAPP_NUMBER){a.href='https://wa.me/'+c.WHATSAPP_NUMBER+'?text='+encodeURIComponent(c.WHATSAPP_MESSAGE_JORNADA||'');a.target='_blank';a.rel='noopener';}});
/* anti-duplicados e anti-spam: bloqueia o botão durante o envio e ignora formulários com o campo-armadilha preenchido */
document.querySelectorAll('form').forEach(f=>{
  if(!f.querySelector('[name="website"]')){const h=document.createElement('input');h.type='text';h.name='website';h.tabIndex=-1;h.autocomplete='off';h.setAttribute('aria-hidden','true');h.style.cssText='position:absolute;left:-9999px;opacity:0;height:0;width:0';f.appendChild(h);}
  f.addEventListener('submit',e=>{const h=f.querySelector('[name="website"]');if(h&&h.value){e.stopImmediatePropagation();e.preventDefault();return;}const b=f.querySelector('button[type=submit]');if(b){if(b.dataset.busy){e.stopImmediatePropagation();e.preventDefault();return;}b.dataset.busy='1';setTimeout(()=>{delete b.dataset.busy},4000);}},true);
});})();

/* v29: balão de mensagem (não é WhatsApp): abre o formulário do site. */
document.querySelectorAll('.contact-float').forEach(a=>{const m=document.getElementById('contact-modal');if(!m){a.hidden=true;return;}a.hidden=false;a.href='#';a.removeAttribute('target');a.setAttribute('aria-label','Enviar mensagem');a.style.setProperty('background','#b3261e','important');a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="#fff"><path d="M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-5 4V5a1 1 0 0 1 1-1z"/></svg>';a.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();m.classList.add('open');document.body.classList.add('lock');},true);});

/* v30: design abre por baixo; animação do botão de envio. */
['brand-modal','editorial-modal'].forEach(id=>{const m=document.getElementById(id);document.querySelectorAll('[data-modal-open="'+id+'"]').forEach(b=>{if(!m)return;window.addEventListener('click',e=>{if(!b.contains(e.target))return;e.preventDefault();e.stopImmediatePropagation();m.classList.add('inline');(b.closest('article')||b).after(m);m.classList.toggle('open');},true);});if(m)m.addEventListener('click',e=>{if(m.classList.contains('inline')&&e.target.closest('[data-modal-close],.dialog-close')){e.stopImmediatePropagation();m.classList.remove('open');}},true);});
document.querySelectorAll('#contact-form').forEach(f=>f.addEventListener('submit',()=>{const b=f.querySelector('[type=submit]'),n=f.querySelector('.notice');if(!b||!n)return;n.textContent='';b.classList.add('sending');const o=new MutationObserver(()=>{if(n.textContent){b.classList.remove('sending');o.disconnect();}});o.observe(n,{childList:true,characterData:true,subtree:true});},true));

(function () { // arrastar para abrir e fechar o menu
  let x, y;
  addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const m = document.querySelector('.menu'), t = document.querySelector('.menu-toggle'), c = document.querySelector('.menu-close');
    if (!m) return;
    if (m.classList.contains('open')) { if (dx > 0 && c) c.click(); } else if (dx < 0 && x > innerWidth - 40 && t) t.click();
  }, { passive: true });
})();
