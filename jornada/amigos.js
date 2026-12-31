/* Mensagens e amigos, progresso e vibração. Usado por portal.js. */
(()=>{
const el=(t,x='',cls='')=>{const n=document.createElement(t);if(x)n.textContent=x;if(cls)n.className=cls;return n;};
const btn=(x,f,cls='xbtn')=>{const b=el('button',x,cls);b.type='button';b.onclick=f;return b;};
const hora=s=>new Date(s).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
let timer=0;const fotos={};

async function naoLidas(sb,user){const {count,error}=await sb.from('mensagens').select('id',{count:'exact',head:true}).eq('para',user.id).eq('lida',false);return error?0:count||0;}

async function contactos(sb,user){
 const [am,msgs,eq,adm]=await Promise.all([sb.rpc('amigos'),sb.from('mensagens').select('*').order('criada'),sb.rpc('equipa_id'),sb.rpc('xiri_e_admin')]);
 if(msgs.error||am.error)throw (msgs.error||am.error);
 const amigos=am.data||[],ocultas=new Set(((await sb.from('mensagens_ocultas').select('mensagem')).data||[]).map(x=>x.mensagem)),reac=(await sb.from('mensagem_reaccoes').select('*')).data||[],todas=(msgs.data||[]).filter(m=>(m.de===user.id||m.para===user.id)&&!ocultas.has(String(m.id)));
 todas.forEach(m=>m.reac=reac.filter(r=>r.mensagem===String(m.id)));
 const lista=amigos.map(a=>({id:a.id,nome:a.nome,foto:a.partilha,sub:a.partilha?a.capitulos+' capítulos concluídos':'Amigo',amigo:true}));
 const outros=[...new Set(todas.map(m=>m.de===user.id?m.para:m.de))].filter(id=>id!==user.id&&!amigos.some(a=>a.id===id));
 if(eq.data&&eq.data!==user.id&&!amigos.some(a=>a.id===eq.data)&&!outros.includes(eq.data))outros.push(eq.data);
 if(adm.data===true)outros.forEach(id=>lista.push({id,nome:'Membro',sub:'Conversa de apoio'}));
 else if(eq.data)lista.push({id:eq.data,ids:outros,equipa:true,nome:'Equipa Xirimbimbi',sub:'Apoio e novidades'});
 if(adm.data===true&&outros.length){const r=await sb.rpc('nomes_chat',{p_ids:outros});(r.data||[]).forEach(x=>{const p=lista.find(y=>y.id===x.id);if(p)p.nome=x.nome;});}
 lista.forEach(p=>{p.ids||=[p.id];p.msgs=todas.filter(m=>p.ids.includes(m.de)||p.ids.includes(m.para));p.novas=p.msgs.filter(m=>m.para===user.id&&!m.lida).length;p.ultima=p.msgs.at(-1);});
 return lista.sort((a,b)=>String(b.ultima?.criada||'').localeCompare(String(a.ultima?.criada||'')));
}
function avatar(sb,p){const a=el('span',p.nome.charAt(0).toUpperCase(),'ch-av');
 if(p.foto){fotos[p.id]||=sb.storage.from('avatars').download(p.id+'/foto.jpg').then(r=>r.data&&URL.createObjectURL(r.data));fotos[p.id].then(u=>{if(u){a.textContent='';a.style.backgroundImage=`url(${u})`;}});}
 return a;}

const partes=t=>{const x=/^> (.*)\n([\s\S]*)$/.exec(t||'');return x?{cit:x[1],txt:x[2]}:{cit:'',txt:t||''};};
function midia(sb,m,area){const n=document.createElement(m.anexo_tipo==='image'?'img':m.anexo_tipo==='audio'?'audio':m.anexo_tipo==='file'?'a':'video');if(n.tagName==='A'){n.textContent='Abrir documento';n.target='_blank';n.rel='noopener';}n.controls=true;n.preload='metadata';if(n.tagName==='IMG')n.alt='Foto';
 n.onload=n.onloadedmetadata=()=>{area.scrollTop=area.scrollHeight;};sb.storage.from('anexos').createSignedUrl(m.anexo,21600).then(r=>{if(r.data)n[n.tagName==='A'?'href':'src']=r.data.signedUrl;});return n;}

async function chat(box,{sb,user,aoLer}){
 const IC={gosto:'<svg viewBox="0 0 24 24"><path d="M7 11v9H4v-9zm0 0 4-8c2 0 3 1 2.5 3L13 9h6c1.5 0 2 1 1.7 2.5l-1.5 7c-.3 1-1 1.5-2 1.5H7"/></svg>',amor:'<svg viewBox="0 0 24 24"><path d="M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 12 19 15 12 20z"/></svg>',riso:'<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M7 13c1 5 9 5 10 0zM8.500 9h.01m7 0h.01"/></svg>',forca:'<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',cam:'<svg viewBox="0 0 24 24"><path d="M4 8h4l2-3h4l2 3h4v11H4zm8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6"/></svg>',img:'<svg viewBox="0 0 24 24"><path d="M4 4h16v16H4zm0 12 5-5 5 5 3-3 3 3"/></svg>',mic:'<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'};
 clearInterval(timer);box.textContent='';
 const raiz=el('div','','chat'),col=el('div','','ch-lista'),vista=el('div','','ch-vista');raiz.append(col,vista);box.append(raiz);
 vista.append(el('p','Escolhe um amigo para abrir a conversa.','ch-vazio'));
 let aberto=null,area=null,assinatura='',ultimas=[],aba=window.XiriAba||'amigos';window.XiriAba=null;
 const avisos=async()=>{const {data}=await sb.from('xiri_notificacoes').select('*').eq('lida',false).order('criada',{ascending:false}).limit(5);(data||[]).forEach(n=>{const b=btn(n.texto,async()=>{await sb.from('xiri_notificacoes').update({lida:true}).eq('id',n.id);b.remove();},'ch-aviso');raiz.before(b);});};
 const lista=()=>{col.textContent='';
  const abas=el('div','','ch-abas'),n=ultimas.filter(p=>!p.amigo).reduce((t,p)=>t+(p.novas||0),0);
  [['amigos','Conversas com amigos','M4 5h16v11H9l-5 4z'],['avisos','Notificações','M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4']].forEach(([k,nome,d])=>{const b=btn('',()=>{aba=k;lista();},'ch-aba'+(aba===k?' on':''));b.setAttribute('aria-label',nome);b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'+(k==='avisos'&&n?'<em class="bola">'+n+'</em>':'');abas.append(b);});col.append(abas);
  if(aba==='avisos'){const cx=el('div');col.append(cx);sb.from('xiri_notificacoes').select('*').order('criada',{ascending:false}).limit(20).then(({data})=>(data||[]).forEach(x=>{const b=btn(x.texto,async()=>{await sb.from('xiri_notificacoes').update({lida:true}).eq('id',x.id);b.classList.remove('nova');},'ch-nota'+(x.lida?'':' nova'));cx.append(b);}));}
  const vis=ultimas.filter(p=>aba==='amigos'?p.amigo:!p.amigo);if(aba==='amigos'&&!vis.length)col.append(el('p','Ainda não tens amigos aqui. Quando alguém usar o teu código, aparece nesta lista.','ch-vazio'));
  let sec='';vis.forEach(p=>{const g=p.amigo?'Amigos':'Equipa';if(g!==sec)col.append(el('h4',sec=g,'ch-sec'));const b=btn('',()=>abrir(p),'ch-pessoa'+(aberto===p.id?' on':''));const t=el('span','','ch-txt');t.append(el('b',p.nome),el('small',p.ultima?partes(p.ultima.texto).txt:p.sub));b.append(avatar(sb,p),t);if(p.novas)b.append(el('em',String(p.novas),'bola'));col.append(b);if(window.XiriSimbolos)sb.rpc('perfil_membro',{p_user:p.id}).then(r=>window.XiriSimbolos(r.data?.[0],b));});};
 let responder;
 const menu=(p,m,x,resp)=>{if(document.querySelector('.ch-menu'))return;const d=el('dialog','','ch-menu'),linha=el('div','','ch-reagir');d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close();};
  const feito=()=>{d.close();assinatura='';baloes(p);lista();},falhou=()=>alert('Não foi possível. Tenta de novo.'),id=String(m.id),minha=(m.reac||[]).find(r=>r.user_id===user.id);
  [['gosto','Gosto'],['amor','Adoro'],['riso','Riso'],['forca','Força']].forEach(([tipo,nome])=>{const b=btn('',async()=>{const q=sb.from('mensagem_reaccoes'),tira=minha?.tipo===tipo;const {error}=await(tira?q.delete().eq('mensagem',id).eq('user_id',user.id):q.upsert({mensagem:id,user_id:user.id,tipo}));if(error)return falhou();m.reac=(m.reac||[]).filter(r=>r.user_id!==user.id);if(!tira)m.reac.push({user_id:user.id,tipo});feito();},minha?.tipo===tipo?'on':'');b.innerHTML=IC[tipo];b.setAttribute('aria-label',nome);linha.append(b);});
  const op=(t,f)=>d.append(btn(t,f,'ch-item')),tira=()=>{p.msgs.splice(p.msgs.indexOf(m),1);p.ultima=p.msgs.at(-1);feito();};
  d.append(linha);op('Responder',()=>{d.close();resp();});op('Copiar',()=>{navigator.clipboard?.writeText(x.txt);d.close();});
  if(m.de===user.id)op('Editar',async()=>{const novo=prompt('Editar mensagem',x.txt)?.trim();if(!novo||novo===x.txt)return;const t=(x.cit?'> '+x.cit+'\n':'')+novo;const {error}=await sb.rpc('editar_mensagem',{p_id:m.id,p_texto:t});if(error)return falhou();m.texto=t;m.editada=new Date().toISOString();feito();});
  op('Apagar para mim',async()=>{const {error}=await sb.from('mensagens_ocultas').insert({mensagem:id});if(error)return falhou();tira();});
  if(m.de===user.id)op('Apagar para todos',async()=>{if(!confirm('Apagar para todos?'))return;const {error}=await sb.rpc('apagar_mensagem',{p_id:m.id});if(error)return falhou();tira();});
  document.body.append(d);d.showModal();};
 const baloes=p=>{const s=p.id+':'+p.msgs.map(m=>m.id+m.texto+m.lida+(m.reac||[]).map(r=>r.tipo).join()).join('|');if(s===assinatura)return;assinatura=s;area.textContent='';
  if(!p.msgs.length)area.append(el('p','Ainda não há mensagens. Diz olá.','ch-vazio'));
  let dia='';
  p.msgs.forEach(m=>{const quando=new Date(m.criada).toLocaleDateString('pt-PT',{day:'numeric',month:'long'});if(quando!==dia){dia=quando;area.append(el('div',quando,'ch-dia'));}const d=el('div','','balao'+(m.de===user.id?' meu':''));const x=partes(m.texto);if(x.cit)d.append(el('blockquote',x.cit,'balao-cit'));d.append(el('p',x.txt),el('small',new Date(m.criada).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})));if(m.de===user.id){const v=el('span','','ch-certo'+(m.lida?' lida':''));v.innerHTML='<svg viewBox="0 0 18 12" aria-hidden="true"><path d="M1 6l3.5 4L12 2M7 9l1 1 8-8"/></svg>';v.title=m.lida?'Visto':'Não visto';d.querySelector('small').append(v);}if(m.anexo)d.prepend(midia(sb,m,area));
   if(m.reac?.length){const r=el('span','','balao-reac');m.reac.forEach(x=>r.innerHTML+=IC[x.tipo]||'');d.append(r);}
   const resp=()=>responder?.(x.txt);let ini,espera;const solta=()=>clearTimeout(espera);
   d.addEventListener('pointerdown',e=>{ini=[e.clientX,e.clientY];espera=setTimeout(()=>menu(p,m,x,resp),450);});
   d.addEventListener('pointermove',e=>{if(ini&&Math.hypot(e.clientX-ini[0],e.clientY-ini[1])>10)solta();});
   ['pointerup','pointercancel'].forEach(n=>d.addEventListener(n,solta));
   d.addEventListener('contextmenu',e=>{e.preventDefault();solta();menu(p,m,x,resp);});
   d.addEventListener('touchstart',e=>{ini=[e.touches[0].clientX,e.touches[0].clientY];},{passive:true});
   d.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-ini[0],dy=e.changedTouches[0].clientY-ini[1];if(dx>60&&Math.abs(dy)<40)resp();});area.append(d);});area.scrollTop=area.scrollHeight;};
 const ler=async p=>{if(!p.novas)return;await sb.from('mensagens').update({lida:true}).in('de',p.ids).eq('para',user.id);p.msgs.forEach(m=>{if(m.para===user.id)m.lida=true;});p.novas=0;aoLer?.();};
 function abrir(p){aberto=p.id;assinatura='';raiz.classList.add('em-conversa');vista.textContent='';
  const sair=()=>{raiz.classList.remove('em-conversa');aberto=null;lista();};
  const topo=el('header','','ch-topo'),volta=btn('‹',sair,'ch-voltar'),quem=el('div','','ch-quem');volta.setAttribute('aria-label','Voltar');quem.append(avatar(sb,p),el('b',p.nome));sb.rpc('perfil_membro',{p_user:p.id}).then(r=>window.XiriSimbolos?.(r.data?.[0],quem.lastChild));
  if(p.amigo){quem.setAttribute('role','button');quem.tabIndex=0;quem.onclick=()=>window.XiriPerfil?.(p.id);quem.onkeydown=e=>{if(e.key==='Enter')quem.onclick();};}topo.append(volta,quem);
  // Deslizar para a direita (fora dos balões, que respondem) volta à lista.
  let x0=null,y0=0;vista.ontouchstart=e=>{x0=e.target.closest('.balao,textarea,input')?null:e.touches[0].clientX;y0=e.touches[0].clientY;};
  vista.ontouchend=e=>{if(x0!==null&&e.changedTouches[0].clientX-x0>70&&Math.abs(e.changedTouches[0].clientY-y0)<50)sair();};
  if(p.amigo){const v=btn('',async()=>{v.disabled=true;const {error}=await sb.from('vibracoes').insert({para:p.id});if(error){v.disabled=false;return alert('Não foi possível vibrar.');}v.classList.add('foi');setTimeout(()=>{v.disabled=false;v.classList.remove('foi');},30000);},'ch-icone');v.setAttribute('aria-label','Vibrar');v.innerHTML='<svg viewBox="0 0 24 24"><path d="M8 4h8v16H8zM4 8v8M1 10v4M20 8v8M23 10v4"/></svg>';topo.append(v);}
  if(p.amigo){const ficha=el('div','','ch-perfil');ficha.hidden=true;
   const mais=btn('⋮',()=>{ficha.hidden=!ficha.hidden;},'ch-icone');mais.setAttribute('aria-label','Mais opções');topo.append(mais);
   ficha.append(avatar(sb,p),el('h3',p.nome),el('p',p.foto?p.sub:'Este membro não partilha mais informações.'),btn('Desfazer amizade',async()=>{if(!confirm('Remover '+p.nome+' dos teus amigos?'))return;const {error}=await sb.rpc('desfazer_amizade',{p_outro:p.id});if(error)return alert('Não foi possível remover: '+error.message);chat(box,{sb,user,aoLer});}));vista.dataset.p=p.id;p.ficha=ficha;}
  area=el('div','','ch-msgs');
  const procura=el('input','','ch-procura');procura.type='search';procura.placeholder='Procurar na conversa';procura.setAttribute('aria-label',procura.placeholder);
  const filtrar=()=>{const q=procura.value.trim().toLowerCase();area.querySelectorAll('.balao').forEach(b=>{b.style.display=!q||b.textContent.toLowerCase().includes(q)?'':'none';});};
  procura.oninput=filtrar;new MutationObserver(filtrar).observe(area,{childList:true});
  if(p.amigo){
   topo.append(btn('Bloquear',async()=>{if(!confirm('Bloquear '+p.nome+'? Deixam de poder trocar mensagens.'))return;const {error}=await sb.from('bloqueios_membros').upsert({bloqueado:p.id});alert(error?'Não foi possível bloquear.':'Bloqueado.');},'ch-vibrar'),
    btn('Desbloquear',async()=>{const {error}=await sb.from('bloqueios_membros').delete().eq('bloqueado',p.id);alert(error?'Não foi possível.':'Desbloqueado.');},'ch-vibrar'),
    btn('Denunciar',async()=>{const motivo=prompt('O que aconteceu?')?.trim();if(!motivo)return;const {error}=await sb.from('journey_support_requests').insert({user_id:user.id,email:user.email,subject:'Denúncia de membro',message:motivo+'\nMembro: '+p.nome+' ('+p.id+')'});alert(error?'Não foi possível enviar.':'Denúncia enviada à equipa.');},'ch-vibrar'));}const form=el('form','','ch-form'),t=el('input'),ok=el('button','Enviar','xbtn'),aviso=el('p','','ch-erro');t.placeholder='Escreve uma mensagem';t.maxLength=2000;t.autocomplete='off';t.setAttribute('aria-label','Mensagem');ok.type='submit';aviso.hidden=true;form.append(t,ok);
  let citado='';const faixa=el('div','','ch-faixa'),ft=el('span','');faixa.hidden=true;const limpa=()=>{citado='';faixa.hidden=true;};faixa.append(ft,btn('×',limpa,'ch-op'));
  responder=q=>{citado=q.replace(/\s+/g,' ').slice(0,80);ft.textContent=citado;faixa.hidden=false;t.focus();};
  const barra=el('div','','ch-midia');
  const enviarFicheiro=async(file,tipo)=>{aviso.hidden=false;if(file.size>10485760){aviso.textContent='O ficheiro passa de 10 MB.';return;}aviso.textContent='A enviar o ficheiro';
   const caminho='membros/'+user.id+'/'+crypto.randomUUID()+'.'+(file.type.split('/')[1]||'bin').split(';')[0];
   const u=await sb.storage.from('anexos').upload(caminho,file,{contentType:file.type});
   const r=u.error?u:await sb.from('mensagens').insert({para:p.id,texto:{image:'Foto',audio:'Áudio',video:'Vídeo',file:'Documento'}[tipo],anexo:caminho,anexo_tipo:tipo}).select().single();
   if(r.error){aviso.textContent='Não foi enviado: '+r.error.message;return;}aviso.hidden=true;fetch('/api/avisos-push',{method:'POST'}).catch(()=>{});p.msgs.push(r.data);p.ultima=r.data;baloes(p);lista();};
  [['Câmara',true],['Imagem',false]].forEach(([nome,camara])=>{const l=el('label','','ch-acao'),i=el('input','','sr-file');i.type='file';i.accept='image/*,video/*';if(camara)i.capture='environment';i.onchange=()=>{const f=i.files[0];if(f)enviarFicheiro(f,f.type.startsWith('video')?'video':'image');i.value='';};l.innerHTML=camara?IC.cam:IC.img;l.title=nome;l.setAttribute('aria-label',nome);l.append(i);barra.append(l);});
  [['Vídeo','video/mp4,video/quicktime,video/webm','video'],['Documento','.pdf,.docx,.xlsx,.pptx,.txt','file']].forEach(([nome,aceita,tipo])=>{const l=el('label',nome,'ch-acao'),i=el('input','','sr-file');i.type='file';i.accept=aceita;i.onchange=()=>{if(i.files[0])enviarFicheiro(i.files[0],tipo);i.value='';};l.append(i);barra.append(l);});
  let mr,preso=false,cancela=false,quando=0;const mic=btn('',()=>{},'ch-acao ch-mic');
  const parar=c=>{preso=false;cancela=c;if(mr?.state==='recording')mr.stop();};
  mic.onpointerdown=async e=>{e.preventDefault();if(mr?.state==='recording')return;preso=true;cancela=false;mic.setPointerCapture?.(e.pointerId);
   const tipo=['audio/mp4','audio/webm'].find(x=>window.MediaRecorder?.isTypeSupported(x));
   try{if(!tipo)throw 0;const s=await navigator.mediaDevices.getUserMedia({audio:true}),partes=[],solto=()=>s.getTracks().forEach(x=>x.stop());if(!preso)return solto();
    mr=new MediaRecorder(s,{mimeType:tipo});mr.ondataavailable=e=>partes.push(e.data);
    mr.onstop=()=>{clearTimeout(fim);solto();mic.classList.remove('gravando');if(cancela||Date.now()-quando<700)return;if(area.isConnected)enviarFicheiro(new File(partes,'audio',{type:tipo}),'audio');};
    mr.start();quando=Date.now();mic.classList.add('gravando');navigator.vibrate?.(30);const fim=setTimeout(()=>parar(false),180000);
   }catch{preso=false;aviso.hidden=false;aviso.textContent='Não foi possível gravar. Permite o microfone.';}};
  mic.onpointerup=e=>{const r=mic.getBoundingClientRect();parar(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)>90);};
  mic.onpointercancel=()=>parar(true);mic.oncontextmenu=e=>e.preventDefault();
  mic.innerHTML=IC.mic;mic.setAttribute('aria-label','Premir para gravar áudio');barra.append(mic);
  if(document.querySelector('.pv-abrir'))barra.append(btn(document.querySelector('.pv-abrir').textContent.replace('Conversas','Privado'),()=>document.querySelector('.pv-abrir').click(),'ch-acao ch-priv'));
  form.onsubmit=async e=>{e.preventDefault();const texto=t.value.trim();if(!texto)return;ok.disabled=true;ok.textContent='A enviar';aviso.hidden=true;
   const {data,error}=await sb.from('mensagens').insert({para:p.id,texto:citado?('> '+citado+'\n'+texto).slice(0,2000):texto}).select().single();ok.disabled=false;ok.textContent='Enviar';
   if(error){console.error(error);aviso.hidden=false;aviso.textContent='A mensagem não foi enviada: '+error.message;return;}
   fetch('/api/avisos-push',{method:'POST'}).catch(()=>{});t.value='';limpa();p.msgs.push(data);p.ultima=data;baloes(p);lista();t.focus();};
  // Cabeçalho só com voltar, pessoa, vibrar e mais; o resto vive em "mais opções".
  if(p.ficha){[...topo.children].filter(n=>n!==volta&&n!==quem&&!n.classList.contains('ch-icone')).forEach(n=>p.ficha.append(n));p.ficha.prepend(procura);}
  const DES={'Vídeo':'M3 6h12v12H3zM15 10l6-3v10l-6-3','Documento':'M6 3h8l5 5v13H6zM14 3v5h5'};
  [...barra.children].filter(n=>n.textContent.trim()==='Vídeo').forEach(n=>n.remove());
  [...barra.children].forEach(n=>{const nome=n.textContent.trim();if(!DES[nome])return;const alvo=[...n.childNodes].find(x=>x.nodeType===3&&x.textContent.trim());if(!alvo)return;const i=el('span','','ch-desenho');i.innerHTML='<svg viewBox="0 0 24 24"><path d="'+DES[nome]+'"/></svg>';alvo.replaceWith(i);n.title=nome;n.setAttribute('aria-label',nome);});
  vista.append(topo,...(p.ficha?[p.ficha]:[procura]),area,aviso,faixa,barra,form);baloes(p);ler(p).then(lista);lista();}
 const actualizar=async()=>{if(!document.body.contains(raiz))return clearInterval(timer);
  try{ultimas=await contactos(sb,user);}catch(e){console.error(e);col.textContent='';col.append(el('p','Não foi possível carregar as mensagens: '+e.message,'ch-erro'));return;}
  const p=ultimas.find(x=>x.id===aberto);if(p){baloes(p);await ler(p);}lista();};
 await actualizar();timer=setInterval(()=>{if(!document.hidden)actualizar();},6000);
}

async function progresso(box,{sb,user,capitulos}){
 const {data,error}=await sb.from('progresso').select('capitulo').eq('user_id',user.id);
 box.textContent='';if(error){box.append(el('p','O progresso ainda não está disponível.'));return;}
 // Amigos que escolheram partilhar; vem dos capítulos marcados, nunca é estimado.
 const amigos=el('div');sb.rpc('amigos_progresso').then(r=>{if(r.error||!r.data?.length)return;const t=capitulos.length;amigos.append(el('h3','Progresso dos amigos'));r.data.forEach(a=>amigos.append(el('p',a.nome+': '+a.capitulos+(t?' de '+t+' capítulos ('+Math.min(100,Math.round(a.capitulos/t*100))+'%)':' capítulos')+(a.ultima?' · última actividade '+new Date(a.ultima).toLocaleDateString('pt-PT'):''))));});setTimeout(()=>box.append(amigos));
 const feito=new Set((data||[]).map(x=>x.capitulo)),total=capitulos.length;
 const cab=el('div','','pr-cab'),n=el('strong'),t=el('span'),barra=el('div','','pr-barra'),cheio=el('i');barra.append(cheio);cab.append(n,t);
 const pintar=()=>{const k=capitulos.filter(c=>feito.has(String(c.id))).length,pc=total?Math.round(k/total*100):0;n.textContent=pc+'%';t.textContent=k+' de '+total+' capítulos concluídos';cheio.style.width=pc+'%';};
 const lista=el('div','','pr-lista');
 capitulos.forEach((c,i)=>{const id=String(c.id),b=btn('',async()=>{const marcar=!feito.has(id);b.disabled=true;const r=await(marcar?sb.from('progresso').insert({user_id:user.id,capitulo:id}):sb.from('progresso').delete().match({user_id:user.id,capitulo:id}));b.disabled=false;if(r.error)return;marcar?feito.add(id):feito.delete(id);b.setAttribute('aria-pressed',marcar);estado.textContent=marcar?'Concluído':'Marcar';pintar();},'pr-item');
  const texto=el('span','','pr-nome');texto.append(el('small','Capítulo '+(i+1)),el('b',c.title||'Capítulo '+(i+1)));const estado=el('em',feito.has(id)?'Concluído':'Marcar');b.setAttribute('aria-pressed',feito.has(id));b.append(el('span','','pr-visto'),texto,estado);lista.append(b);});
 pintar();box.append(cab,barra,lista);
}
window.XiriSocial={chat,progresso,naoLidas,parar:()=>clearInterval(timer)};

async function vibracao(){const cfg=window.SITE_CONFIG,sb=window.XiriSB;if(!cfg||!sb||document.getElementById('vib'))return;const {data:{user}}=await sb.auth.getUser();if(!user)return;
 const {data}=await sb.from('vibracoes').select('*').eq('para',user.id).eq('vista',false).order('criada',{ascending:false}).limit(1);const v=data&&data[0];if(!v)return;
 const nome=((await sb.rpc('amigos')).data||[]).find(x=>x.id===v.de)?.nome||'Equipa Xirimbimbi';await sb.from('vibracoes').update({vista:true}).eq('para',user.id);
 const f=el('div','','vib-fundo');f.id='vib';const c=el('div','','convite vib-caixa');c.append(el('h3','Recebeste uma vibração de '+nome));
 const fechar=()=>f.remove();f.onclick=e=>{if(e.target===f)fechar();};
 c.append(btn('Conversar com '+nome+' agora',()=>{fechar();window.XiriAbrirMensagens?.();}),btn('Fechar',fechar,'vib-x'));f.append(c);document.body.append(f);
 navigator.vibrate?.([400,200,400,200,400,200,600]);document.body.classList.add('a-vibrar');setTimeout(()=>document.body.classList.remove('a-vibrar'),3000);}
setTimeout(vibracao,1500);setInterval(()=>{if(!document.hidden)vibracao();},20000);
})();
