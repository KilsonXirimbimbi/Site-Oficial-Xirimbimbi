(()=>{const cfg=window.SITE_CONFIG;if(!cfg||!window.supabase)return;const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
const el=(t,x='',cls='')=>{const n=document.createElement(t);n.textContent=x;n.className=cls;return n;};
const btn=(x,f)=>{const b=el('button',x,'cv-seta');b.type='button';b.onclick=f;return b;};
async function montar(box){const {data:{user}}=await sb.auth.getUser();if(!user)return;
const [am,eu,feitos,caps,cria]=await Promise.all([sb.rpc('amigos'),sb.from('social').select('*').eq('user_id',user.id).maybeSingle(),sb.from('progresso').select('capitulo').eq('user_id',user.id),sb.from('journey_chapters').select('*'),sb.rpc('sou_cria')]);
if(am.error){box.textContent='A área de amigos ainda não está disponível.';return;}box.textContent='';const re=()=>montar(box);
if(cria.data){const c=Object.assign(el('div','','coroa'),{innerHTML:'<svg viewBox="0 0 48 32" width="72" fill="#e7bd48" aria-label="Coroa"><path d="M4 28 2 6l12 9L24 2l10 13 12-9-2 22z"/></svg>'});box.append(c,el('h3','Mestre da Jornada'),btn('Partilhar título',()=>navigator.share?.({text:'Sou Mestre da Jornada em A Jornada do Criador'}).catch(()=>{})));}
const feito=new Set((feitos.data||[]).map(x=>x.capitulo)),lista=caps.data||[];
box.append(el('h3','O meu progresso: '+feito.size+' de '+lista.length));const barra=el('progress');barra.max=lista.length||1;barra.value=feito.size;barra.style.width='100%';box.append(barra);
const grelha=el('div','','caps');lista.forEach((k,i)=>{const id=String(k.id),ok=feito.has(id),c=btn('',async()=>{await(ok?sb.from('progresso').delete().match({user_id:user.id,capitulo:id}):sb.from('progresso').insert({user_id:user.id,capitulo:id}));re();});c.className='cap'+(ok?' ok':'');c.append(el('b',ok?'✓':String(i+1)),el('span',k.title||k.name||'Capítulo '+(i+1)));grelha.append(c);});box.append(el('p','Toca num capítulo para o marcar como concluído.'),grelha);
const nome=el('input');nome.placeholder='O teu nome';nome.value=eu.data?.nome||'';const ver=el('input');ver.type='checkbox';ver.checked=!!eu.data?.partilha;const lv=el('label');lv.append(ver,' Os meus amigos podem ver a minha foto e o meu progresso');
box.append(nome,lv,btn('Guardar',async()=>{await sb.from('social').upsert({user_id:user.id,nome:nome.value.trim(),partilha:ver.checked});re();}));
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
async function chat(box){const {data:{user}}=await sb.auth.getUser();if(!user)return;
const [am,ms,eq]=await Promise.all([sb.rpc('amigos'),sb.from('mensagens').select('*').order('criada'),sb.rpc('equipa')]);
if(am.error||ms.error){box.textContent='As mensagens ainda não estão disponíveis.';return;}
let msgs=ms.data;const pessoas=[...(am.data||[])];const equipa=eq.data||msgs.find(m=>m.de!==user.id&&!pessoas.some(a=>a.id===m.de))?.de;if(equipa&&equipa!==user.id)pessoas.unshift({id:equipa,nome:'Equipa Xirimbimbi'});
box.textContent='';box.className='chat';const lado=el('div','','chat-lista'),vista=el('div','','chat-vista');box.append(lado,vista);vista.append(el('p',pessoas.length?'Escolhe uma conversa.':'Quando um amigo usar o teu código, aparece aqui.'));
const novas=id=>msgs.filter(m=>m.de===id&&m.para===user.id&&!m.lida).length;
pessoas.forEach(p=>{const b=btn('',async()=>{box.classList.add('aberta');vista.textContent='';const corpo=el('div','','chat-corpo'),t=el('input'),f=el('form','','chat-enviar'),env=el('button','Enviar','cv-seta'),erro=el('p');t.placeholder='Escreve uma mensagem';t.maxLength=2000;f.append(t,env);
 vista.append(btn('← Conversas',()=>box.classList.remove('aberta')),el('h3',p.nome),corpo,f,erro);
 const pintar=()=>{corpo.textContent='';msgs.filter(m=>m.de===p.id||m.para===p.id).forEach(m=>corpo.append(el('p',m.texto,m.de===user.id?'eu':'')));corpo.scrollTop=corpo.scrollHeight;};pintar();
 f.onsubmit=async e=>{e.preventDefault();const texto=t.value.trim();if(!texto)return;env.disabled=true;const {data,error}=await sb.from('mensagens').insert({para:p.id,texto}).select().single();env.disabled=false;if(error){erro.textContent='Não foi enviada: '+error.message;return;}msgs.push(data);t.value='';erro.textContent='';pintar();};
 if(novas(p.id)){await sb.from('mensagens').update({lida:true}).eq('de',p.id).eq('para',user.id);msgs.forEach(m=>{if(m.de===p.id)m.lida=true;});b.querySelector('em')?.remove();contar();}});
 b.className='chat-pessoa';b.append(el('span',p.nome));if(novas(p.id))b.append(el('em',String(novas(p.id))));lado.append(b);});}
async function contar(){const b=document.querySelector('[data-section="mensagens"]');if(!b)return;const {data:{user}}=await sb.auth.getUser();if(!user)return;const {count}=await sb.from('mensagens').select('id',{count:'exact',head:true}).eq('para',user.id).eq('lida',false);b.querySelector('em')?.remove();if(count)b.append(el('em',String(count)));document.getElementById('member-toggle')?.classList.toggle('tem-novas',!!count);}
setInterval(()=>{if(!document.hidden)contar();},20000);
let ultimo;new MutationObserver(()=>{const t=document.getElementById('member-toggle');if(t&&t!==ultimo){ultimo=t;contar();}const c=document.getElementById('chat');if(c&&!c.dataset.on){c.dataset.on=1;chat(c);}const p=document.getElementById('partilha');if(p&&!document.getElementById('amigos')){const box=el('div','A carregar…','convite');box.id='amigos';p.after(box);montar(box);}}).observe(document.body,{childList:true,subtree:true});})();
