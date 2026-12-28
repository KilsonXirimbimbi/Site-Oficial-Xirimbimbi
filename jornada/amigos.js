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
 const amigos=am.data||[],todas=(msgs.data||[]).filter(m=>m.de===user.id||m.para===user.id);
 const lista=amigos.map(a=>({id:a.id,nome:a.nome,foto:a.partilha,sub:a.partilha?a.capitulos+' capítulos concluídos':'Amigo',amigo:true}));
 const outros=[...new Set(todas.map(m=>m.de===user.id?m.para:m.de))].filter(id=>id!==user.id&&!amigos.some(a=>a.id===id));
 if(eq.data&&eq.data!==user.id&&!amigos.some(a=>a.id===eq.data)&&!outros.includes(eq.data))outros.push(eq.data);
 if(adm.data===true)outros.forEach(id=>lista.push({id,nome:'Membro',sub:'Conversa de apoio'}));
 else if(eq.data)lista.push({id:eq.data,ids:outros,equipa:true,nome:'Equipa Xirimbimbi',sub:'Apoio e novidades'});
 lista.forEach(p=>{p.ids||=[p.id];p.msgs=todas.filter(m=>p.ids.includes(m.de)||p.ids.includes(m.para));p.novas=p.msgs.filter(m=>m.para===user.id&&!m.lida).length;p.ultima=p.msgs.at(-1);});
 return lista.sort((a,b)=>String(b.ultima?.criada||'').localeCompare(String(a.ultima?.criada||'')));
}
function avatar(sb,p){const a=el('span',p.nome.charAt(0).toUpperCase(),'ch-av');
 if(p.foto){fotos[p.id]||=sb.storage.from('avatars').download(p.id+'/foto.jpg').then(r=>r.data&&URL.createObjectURL(r.data));fotos[p.id].then(u=>{if(u){a.textContent='';a.style.backgroundImage=`url(${u})`;}});}
 return a;}

function midia(sb,m,area){const n=document.createElement(m.anexo_tipo==='image'?'img':m.anexo_tipo==='audio'?'audio':'video');n.controls=true;n.preload='metadata';if(n.tagName==='IMG')n.alt='Foto';
 n.onload=n.onloadedmetadata=()=>{area.scrollTop=area.scrollHeight;};sb.storage.from('anexos').createSignedUrl(m.anexo,21600).then(r=>{if(r.data)n.src=r.data.signedUrl;});return n;}

async function chat(box,{sb,user,aoLer}){
 clearInterval(timer);box.textContent='';
 const raiz=el('div','','chat'),col=el('div','','ch-lista'),vista=el('div','','ch-vista');raiz.append(col,vista);box.append(raiz);
 vista.append(el('p','Escolhe um amigo para abrir a conversa.','ch-vazio'));
 let aberto=null,area=null,assinatura='',ultimas=[];
 const codigo=()=>{const f=el('form','','ch-codigo'),i=el('input'),o=el('button','Ligar','xbtn'),m=el('small');i.placeholder='Código de um amigo';i.required=true;o.type='submit';f.append(i,o,m);f.onsubmit=async e=>{e.preventDefault();const {data,error}=await sb.rpc('usar_codigo_amigo',{p_codigo:i.value});if(error||data!=='ok'){m.textContent=error?'Não foi possível ligar.':data;return;}chat(box,{sb,user,aoLer});};col.append(f);};
 const avisos=async()=>{const {data}=await sb.from('xiri_notificacoes').select('*').eq('lida',false).order('criada',{ascending:false}).limit(5);(data||[]).forEach(n=>{const b=btn(n.texto,async()=>{await sb.from('xiri_notificacoes').update({lida:true}).eq('id',n.id);b.remove();},'ch-aviso');raiz.before(b);});};
 const lista=()=>{col.textContent='';if(!ultimas.length)col.append(el('p','Ainda não tens amigos aqui. Quando alguém usar o teu código, aparece nesta lista.','ch-vazio'));
  let sec='';[...ultimas].sort((a,b)=>!!a.amigo-!!b.amigo).forEach(p=>{const g=p.amigo?'Amigos':'Equipa';if(g!==sec)col.append(el('h4',sec=g,'ch-sec'));const b=btn('',()=>abrir(p),'ch-pessoa'+(aberto===p.id?' on':''));const t=el('span','','ch-txt');t.append(el('b',p.nome),el('small',p.ultima?p.ultima.texto:p.sub));b.append(avatar(sb,p),t);if(p.novas)b.append(el('em',String(p.novas),'bola'));col.append(b);});codigo();};
 const baloes=p=>{const s=p.id+':'+p.msgs.map(m=>m.id+m.texto).join('|');if(s===assinatura)return;assinatura=s;area.textContent='';
  if(!p.msgs.length)area.append(el('p','Ainda não há mensagens. Diz olá.','ch-vazio'));
  p.msgs.forEach(m=>{const d=el('div','','balao'+(m.de===user.id?' meu':''));d.append(el('p',m.texto),el('small',hora(m.criada)+(m.editada?' · editada':'')));if(m.anexo)d.prepend(midia(sb,m,area));
   if(m.de===user.id){const o=el('span','','balao-op');o.append(btn('Editar',async()=>{const t=prompt('Editar mensagem',m.texto)?.trim();if(!t||t===m.texto)return;const {error}=await sb.rpc('editar_mensagem',{p_id:m.id,p_texto:t});if(error)return alert('Não foi possível editar: '+error.message);m.texto=t;m.editada=new Date().toISOString();baloes(p);lista();},'ch-op'),
    btn('Apagar',async()=>{if(!confirm('Apagar esta mensagem para os dois?'))return;const {error}=await sb.rpc('apagar_mensagem',{p_id:m.id});if(error)return alert('Não foi possível apagar: '+error.message);p.msgs.splice(p.msgs.indexOf(m),1);p.ultima=p.msgs.at(-1);baloes(p);lista();},'ch-op'));d.append(o);}area.append(d);});area.scrollTop=area.scrollHeight;};
 const ler=async p=>{if(!p.novas)return;await sb.from('mensagens').update({lida:true}).in('de',p.ids).eq('para',user.id);p.msgs.forEach(m=>{if(m.para===user.id)m.lida=true;});p.novas=0;aoLer?.();};
 function abrir(p){aberto=p.id;assinatura='';raiz.classList.add('em-conversa');vista.textContent='';
  const topo=el('header','','ch-topo');topo.append(btn('Voltar',()=>{raiz.classList.remove('em-conversa');aberto=null;lista();},'ch-voltar'),avatar(sb,p),el('b',p.nome));
  if(p.amigo){const v=btn('Vibrar',async()=>{v.disabled=true;const {error}=await sb.from('vibracoes').insert({para:p.id});v.textContent=error?'Não foi possível':'Vibração enviada';setTimeout(()=>{v.disabled=false;v.textContent='Vibrar';},30000);},'ch-vibrar');topo.append(v);}
  if(p.amigo){const ficha=el('div','','ch-perfil');ficha.hidden=true;
   topo.append(btn('Ver perfil',()=>{ficha.hidden=!ficha.hidden;},'ch-vibrar'));
   ficha.append(avatar(sb,p),el('h3',p.nome),el('p',p.foto?p.sub:'Este membro não partilha mais informações.'),btn('Desfazer amizade',async()=>{if(!confirm('Remover '+p.nome+' dos teus amigos?'))return;const {error}=await sb.rpc('desfazer_amizade',{p_outro:p.id});if(error)return alert('Não foi possível remover: '+error.message);chat(box,{sb,user,aoLer});}));vista.dataset.p=p.id;p.ficha=ficha;}
  area=el('div','','ch-msgs');const form=el('form','','ch-form'),t=el('input'),ok=el('button','Enviar','xbtn'),aviso=el('p','','ch-erro');t.placeholder='Escreve uma mensagem';t.maxLength=2000;t.autocomplete='off';t.setAttribute('aria-label','Mensagem');ok.type='submit';aviso.hidden=true;form.append(t,ok);
  const barra=el('div','','ch-midia');
  const enviarFicheiro=async(file,tipo)=>{aviso.hidden=false;if(file.size>10485760){aviso.textContent='O ficheiro passa de 10 MB.';return;}aviso.textContent='A enviar o ficheiro';
   const caminho='membros/'+user.id+'/'+crypto.randomUUID()+'.'+(file.type.split('/')[1]||'bin').split(';')[0];
   const u=await sb.storage.from('anexos').upload(caminho,file,{contentType:file.type});
   const r=u.error?u:await sb.from('mensagens').insert({para:p.id,texto:tipo==='image'?'Foto':'Áudio',anexo:caminho,anexo_tipo:tipo}).select().single();
   if(r.error){aviso.textContent='Não foi enviado: '+r.error.message;return;}aviso.hidden=true;fetch('/api/avisos-push',{method:'POST'}).catch(()=>{});p.msgs.push(r.data);p.ultima=r.data;baloes(p);lista();};
  [['Câmara',true],['Imagem',false]].forEach(([nome,camara])=>{const l=el('label',nome,'ch-acao'),i=el('input','','sr-file');i.type='file';i.accept='image/*';if(camara)i.capture='environment';i.onchange=()=>{if(i.files[0])enviarFicheiro(i.files[0],'image');i.value='';};l.append(i);barra.append(l);});
  let mr;const mic=btn('Gravar áudio',async()=>{if(mr?.state==='recording')return mr.stop();
   const tipo=['audio/mp4','audio/webm'].find(x=>window.MediaRecorder?.isTypeSupported(x));
   try{if(!tipo)throw 0;const s=await navigator.mediaDevices.getUserMedia({audio:true}),partes=[];mr=new MediaRecorder(s,{mimeType:tipo});mr.ondataavailable=e=>partes.push(e.data);
    mr.onstop=()=>{clearTimeout(fim);s.getTracks().forEach(x=>x.stop());mic.classList.remove('gravando');mic.textContent='Gravar áudio';if(area.isConnected)enviarFicheiro(new File(partes,'audio',{type:tipo}),'audio');};
    mr.start();mic.classList.add('gravando');mic.textContent='A gravar, toca para enviar';const fim=setTimeout(()=>mr.state==='recording'&&mr.stop(),180000);
   }catch{aviso.hidden=false;aviso.textContent='Não foi possível gravar. Permite o microfone.';}},'ch-acao');
  barra.append(mic);
  form.onsubmit=async e=>{e.preventDefault();const texto=t.value.trim();if(!texto)return;ok.disabled=true;ok.textContent='A enviar';aviso.hidden=true;
   const {data,error}=await sb.from('mensagens').insert({para:p.id,texto}).select().single();ok.disabled=false;ok.textContent='Enviar';
   if(error){console.error(error);aviso.hidden=false;aviso.textContent='A mensagem não foi enviada: '+error.message;return;}
   fetch('/api/avisos-push',{method:'POST'}).catch(()=>{});t.value='';p.msgs.push(data);p.ultima=data;baloes(p);lista();t.focus();};
  vista.append(topo,...(p.ficha?[p.ficha]:[]),area,aviso,barra,form);baloes(p);ler(p).then(lista);lista();}
 const actualizar=async()=>{if(!document.body.contains(raiz))return clearInterval(timer);
  try{ultimas=await contactos(sb,user);}catch(e){console.error(e);col.textContent='';col.append(el('p','Não foi possível carregar as mensagens: '+e.message,'ch-erro'));return;}
  const p=ultimas.find(x=>x.id===aberto);if(p){baloes(p);await ler(p);}lista();};
 await actualizar();avisos();timer=setInterval(()=>{if(!document.hidden)actualizar();},6000);
}

async function progresso(box,{sb,user,capitulos}){
 const {data,error}=await sb.from('progresso').select('capitulo').eq('user_id',user.id);
 box.textContent='';if(error){box.append(el('p','O progresso ainda não está disponível.'));return;}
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
