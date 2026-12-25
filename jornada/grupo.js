/* Envio em grupo (só admin): texto, áudio, foto, vídeo, agendamento e e-mail. */
(()=>{
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('grupo.css?v=1',document.currentScript.src).href;document.head.append(css);
const el=(t,x='',c='')=>{const n=document.createElement(t);if(x)n.textContent=x;if(c)n.className=c;return n;};
const btn=(x,f,c='xbtn fraco')=>{const b=el('button',x,c);b.type='button';b.onclick=f;return b;};
const rot=(x,n)=>{const l=el('label',x,'gp-rot');l.append(n);return l;};
const NOMES={audio:'🎤 Áudio',image:'📷 Foto',video:'🎬 Vídeo'};

async function abrir(sb,aoFechar){
 const d=el('dialog','','foto-dlg gp');document.body.append(d);
 let ficheiro=null,gravador=null;
 const fechar=()=>{if(gravador?.state==='recording')gravador.stop();d.close();d.remove();aoFechar?.();};
 d.addEventListener('cancel',e=>{e.preventDefault();fechar();});
 const [m,g]=await Promise.all([sb.rpc('membros_admin'),sb.from('grupos').select('*').order('nome')]);
 if(m.error||g.error){d.append(el('p','Não foi possível abrir: '+(m.error||g.error).message),btn('Fechar',fechar));return d.showModal();}
 const lista=el('div','','gp-lista'),caixas=m.data.map(p=>{const l=el('label'),c=el('input');c.type='checkbox';c.value=p.id;l.append(c,el('span',p.nome));lista.append(l);return c;});
 const marcados=()=>caixas.filter(c=>c.checked).map(c=>c.value);
 const grupo=el('select');grupo.add(new Option('Escolher grupo',''));g.data.forEach(x=>grupo.add(new Option(x.nome,x.nome)));
 grupo.onchange=()=>{const x=g.data.find(y=>y.nome===grupo.value);if(x)caixas.forEach(c=>c.checked=x.membros.includes(c.value));};
 const todos=btn('Marcar todos',()=>{const v=!caixas.every(c=>c.checked);caixas.forEach(c=>c.checked=v);});
 const resumo=el('p');resumo.setAttribute('aria-live','polite');
 const contar=()=>{const n=m.data.filter((p,i)=>caixas[i].checked).map(p=>p.nome);resumo.textContent=n.length?`Vão receber (${n.length}): ${n.join(', ')}`:'Ninguém seleccionado.';};
 d.addEventListener('change',contar);d.addEventListener('click',()=>setTimeout(contar));contar();
 const nome=el('input');nome.placeholder='Nome do novo grupo';
 const guardar=btn('Guardar grupo',async()=>{const n=nome.value.trim(),ids=marcados();if(!n||!ids.length)return diz('Escreve um nome e marca membros.');
  const {error}=await sb.from('grupos').upsert({nome:n,membros:ids});if(error)return diz(error.message);
  const x=g.data.find(y=>y.nome===n);if(x)x.membros=ids;else{g.data.push({nome:n,membros:ids});grupo.add(new Option(n,n));}diz('Grupo guardado.');});
 const texto=el('textarea');texto.rows=3;texto.maxLength=2000;texto.placeholder='Mensagem';
 const previa=el('div','','gp-previa');
 const escolher=f=>{ficheiro=f;previa.textContent='';if(!f)return;const t=f.type.split('/')[0],n=el(t==='image'?'img':t);n.src=URL.createObjectURL(f);n.controls=true;previa.append(n,btn('Remover anexo',()=>escolher(null)));};
 const entrada=(x,tipo)=>{const i=el('input','','sr-file');i.type='file';i.accept=tipo;i.onchange=()=>{escolher(i.files[0]);i.value='';};const l=el('label',x,'xbtn fraco');l.append(i);return l;};
 const gravar=btn('Gravar áudio',async()=>{
  if(gravador?.state==='recording')return gravador.stop();
  try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),partes=[];
   const mime=['audio/mp4','audio/webm'].find(x=>MediaRecorder.isTypeSupported(x));
   gravador=new MediaRecorder(s,mime?{mimeType:mime}:{});gravador.ondataavailable=e=>partes.push(e.data);
   gravador.onstop=()=>{s.getTracks().forEach(t=>t.stop());gravar.textContent='Gravar áudio';const t=gravador.mimeType.split(';')[0];escolher(new File(partes,'audio.'+(t.includes('mp4')?'m4a':'webm'),{type:t}));};
   gravador.start();gravar.textContent='Parar gravação';}
  catch(e){diz('Sem acesso ao microfone: '+e.message);}});
 const quando=el('input');quando.type='datetime-local';
 const mail=el('input');mail.type='checkbox';const lm=el('label','','partilha-amigos');lm.append(mail,el('span','Avisar também por e-mail'));
 const aviso=el('p','','gp-aviso');aviso.setAttribute('role','status');const diz=x=>aviso.textContent=x;
 const agenda=el('div','','gp-agenda');
 const agendados=async()=>{const {data}=await sb.from('envios').select('*').neq('estado','enviado').order('quando');agenda.textContent='';
  if(data?.length)agenda.append(el('h4','Agendados e falhados'));
  (data||[]).forEach(x=>{const l=el('div');l.append(el('span',new Date(x.quando).toLocaleString('pt-PT')+' · '+x.texto.slice(0,40)+(x.erro?' · '+x.erro:'')),btn(x.estado==='erro'?'Remover':'Cancelar',async()=>{await sb.from('envios').delete().eq('id',x.id);agendados();}));agenda.append(l);});};
 const enviar=btn('Enviar',async()=>{const para=marcados(),f=ficheiro,t=texto.value.trim();
  if(!para.length)return diz('Marca pelo menos um membro.');
  if(!t&&!f)return diz('Escreve uma mensagem ou junta um anexo.');
  if(gravador?.state==='recording')return diz('Pára a gravação primeiro.');
  if(f&&f.size>52428800)return diz('O ficheiro passa dos 50 MB.');
  enviar.disabled=true;diz('A enviar…');
  try{let anexo=null,tipo=null;
   if(f){tipo=f.type.split('/')[0];anexo=crypto.randomUUID()+'.'+(f.name.split('.').pop()||'bin').toLowerCase();
    const r=await sb.storage.from('anexos').upload(anexo,f,{contentType:f.type});if(r.error)throw r.error;}
   const data=quando.value?new Date(quando.value):new Date(),depois=data>new Date();
   const r=await sb.from('envios').insert({texto:t||NOMES[tipo]||'Anexo',anexo,anexo_tipo:tipo,para,quando:data.toISOString(),email:mail.checked});if(r.error)throw r.error;
   if(!depois){const a=await sb.rpc('enviar_agora');if(a.error)throw a.error;}
   texto.value='';quando.value='';escolher(null);diz(depois?'Envio agendado.':'Mensagem enviada a '+para.length+' membro(s).');agendados();
  }catch(e){diz('Não foi enviado: '+e.message);}
  enviar.disabled=false;},'xbtn largo');
 const anexos=el('div','','gp-linha');anexos.append(gravar,entrada('Foto','image/*'),entrada('Vídeo','video/*'));
 const gl=el('div','','gp-linha');gl.append(grupo,todos);const gn=el('div','','gp-linha');gn.append(nome,guardar);
 d.append(el('h3','Enviar ao grupo'),gl,lista,gn,resumo,texto,anexos,previa,rot('Agendar para (vazio envia já)',quando),lm,enviar,aviso,agenda,btn('Fechar',fechar));
 d.showModal();agendados();
}

function anexos(sb,raiz){raiz.querySelectorAll('[data-anexo]').forEach(async s=>{const t=s.dataset.tipo,n=el(t==='image'?'img':t==='audio'?'audio':'video');n.controls=true;n.style.cssText='display:block;max-width:100%;max-height:260px';s.append(n);const {data}=await sb.storage.from('anexos').createSignedUrl(s.dataset.anexo,21600);if(data)n.src=data.signedUrl;});}
window.XiriGrupo={abrir,anexos};

let visto='',botao=null;
setInterval(async()=>{const sb=window.XiriSB;if(!sb)return;
 const id=(await sb.auth.getSession()).data.session?.user.id||'';if(id===visto)return;visto=id;botao?.remove();botao=null;if(!id)return;
 const {data}=await sb.rpc('eh_admin');if(data===true&&visto===id){botao=btn('Enviar ao grupo',()=>abrir(sb),'xbtn gp-abrir');document.body.append(botao);}},1500);
})();
