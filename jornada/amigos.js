(()=>{const cfg=window.SITE_CONFIG;if(!cfg||!window.supabase)return;const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const el=(t,x='',cls='')=>{const n=document.createElement(t);n.textContent=x;n.className=cls;return n;};
const btn=(x,f)=>{const b=el('button',x,'cv-seta');b.type='button';b.onclick=f;return b;};
async function montar(box){const {data:{user}}=await sb.auth.getUser();if(!user)return;
const [am,eu,feitos,caps,msgs,cria]=await Promise.all([sb.rpc('amigos'),sb.from('social').select('*').eq('user_id',user.id).maybeSingle(),sb.from('progresso').select('capitulo').eq('user_id',user.id),sb.from('journey_chapters').select('*'),sb.from('mensagens').select('*').order('criada'),sb.rpc('sou_cria')]);
if(am.error){box.textContent='A área de amigos ainda não está disponível.';return;}box.textContent='';const re=()=>montar(box);
if(cria.data){const c=Object.assign(el('div','','coroa'),{innerHTML:'<svg viewBox="0 0 48 32" width="72" fill="#e7bd48" aria-label="Coroa"><path d="M4 28 2 6l12 9L24 2l10 13 12-9-2 22z"/></svg>'});box.append(c,el('h3','Mestre da Jornada'),btn('Partilhar título',()=>navigator.share?.({text:'Sou Mestre da Jornada em A Jornada do Criador'}).catch(()=>{})));}
const feito=new Set((feitos.data||[]).map(x=>x.capitulo)),lista=caps.data||[];
box.append(el('h3','O meu progresso: '+feito.size+' de '+lista.length));const barra=el('progress');barra.max=lista.length||1;barra.value=feito.size;barra.style.width='100%';box.append(barra);
const det=el('details');det.append(el('summary','Marcar capítulos concluídos'));lista.forEach((k,i)=>{const l=el('label'),x=el('input');x.type='checkbox';const id=String(k.id);x.checked=feito.has(id);x.onchange=async()=>{await(x.checked?sb.from('progresso').insert({user_id:user.id,capitulo:id}):sb.from('progresso').delete().match({user_id:user.id,capitulo:id}));re();};l.append(x,' '+(k.title||k.name||'Capítulo '+(i+1)));l.style.display='block';det.append(l);});box.append(det);
const nome=el('input');nome.placeholder='O teu nome';nome.value=eu.data?.nome||'';const ver=el('input');ver.type='checkbox';ver.checked=!!eu.data?.partilha;const lv=el('label');lv.append(ver,' Os meus amigos podem ver a minha foto e o meu progresso');
box.append(nome,lv,btn('Guardar',async()=>{await sb.from('social').upsert({user_id:user.id,nome:nome.value.trim(),partilha:ver.checked});re();}));
const conversa=(titulo,id,foto)=>{const d=el('details','','conversa'),mm=(msgs.data||[]).filter(m=>m.de===id||m.para===id),nv=mm.filter(m=>m.para===user.id&&!m.lida).length;const s=el('summary',titulo+(nv?' ('+nv+' nova)':''));if(foto){const i=el('img');i.alt='';i.width=36;i.height=36;i.style.cssText='border-radius:50%;margin-right:8px;vertical-align:middle';foto.then(u=>{if(u)i.src=u;else i.remove();});s.prepend(i);}d.append(s);
mm.forEach(m=>d.append(el('p',(m.de===user.id?'Tu: ':'')+m.texto)));const t=el('input');t.placeholder='Escreve uma mensagem';t.maxLength=2000;d.append(t,btn('Enviar',async()=>{if(!t.value.trim())return;const {error}=await sb.from('mensagens').insert({para:id,texto:t.value.trim()});if(error)return alert('Não foi possível enviar.');re();}));
if((am.data||[]).some(x=>x.id===id)){const vb=btn('Vibrar',async()=>{vb.disabled=true;const {error}=await sb.from('vibracoes').insert({para:id});vb.textContent=error?'Não foi possível':'Vibração enviada';setTimeout(()=>{vb.disabled=false;vb.textContent='Vibrar';},30000);});d.append(vb);}
d.ontoggle=()=>{if(d.open&&nv){sb.from('mensagens').update({lida:true}).eq('de',id).eq('para',user.id).then(()=>{});s.lastChild.textContent=titulo;}};box.append(d);};
box.append(el('h3','Amigos e mensagens'));
(msgs.data||[]).map(m=>m.de).filter((v,i,a)=>v!==user.id&&a.indexOf(v)===i&&!(am.data||[]).some(x=>x.id===v)).forEach(id=>conversa('Equipa Xirimbimbi',id));
(am.data||[]).forEach(a=>conversa(a.nome+(a.partilha?' · '+a.capitulos+' de '+lista.length+' capítulos':''),a.id,a.partilha?sb.storage.from('avatars').download(a.id+'/foto.jpg').then(r=>r.data&&URL.createObjectURL(r.data)):null));
if(!am.data?.length)box.append(el('p','Quando um amigo usar o teu código, aparece aqui.'));
const w=btn('Pedir acesso ao Começo do Cria',async()=>{await sb.from('espera_cria').upsert({user_id:user.id});w.textContent='Estás na lista de espera';});box.append(w);}
async function vibracao(){if(document.getElementById('vib'))return;const {data:{user}}=await sb.auth.getUser();if(!user)return;
const {data}=await sb.from('vibracoes').select('*').eq('para',user.id).eq('vista',false).order('criada',{ascending:false}).limit(1);const v=data&&data[0];if(!v)return;
const am=(await sb.rpc('amigos')).data||[],nome=am.find(x=>x.id===v.de)?.nome||'Equipa Xirimbimbi';await sb.from('vibracoes').update({vista:true}).eq('para',user.id);
const f=el('div','','vib-fundo');f.id='vib';const c=el('div','','convite vib-caixa');c.append(el('h3','Recebeste uma vibração de '+nome));
const fechar=()=>f.remove();f.onclick=e=>{if(e.target===f)fechar();};
const conv=btn('Conversar com '+nome+' agora',()=>{conv.remove();const t=el('input');t.placeholder='Escreve uma mensagem';c.insertBefore(t,x);c.insertBefore(btn('Enviar',async()=>{if(!t.value.trim())return;const {error}=await sb.from('mensagens').insert({para:v.de,texto:t.value.trim()});if(error)return alert('Não foi possível enviar.');fechar();}),x);t.focus();});
const x=el('button','✕','vib-x');x.type='button';x.setAttribute('aria-label','Fechar');x.onclick=fechar;c.append(conv,x);f.append(c);document.body.append(f);
navigator.vibrate?.([400,200,400,200,400,200,600]);document.body.classList.add('a-vibrar');setTimeout(()=>document.body.classList.remove('a-vibrar'),3000);}
setTimeout(vibracao,1500);setInterval(()=>{if(!document.hidden)vibracao();},20000);
new MutationObserver(()=>{const p=document.getElementById('partilha');if(!p||document.getElementById('amigos'))return;const box=el('div','A carregar…','convite');box.id='amigos';p.after(box);montar(box);}).observe(document.body,{childList:true,subtree:true});})();
