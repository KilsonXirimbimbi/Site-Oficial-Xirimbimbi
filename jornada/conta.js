/* Ajuste da fotografia e cartão de convites (gavião). Usado por portal.js. */
(()=>{
const el=(t,x='',cls='')=>{const n=document.createElement(t);if(x)n.textContent=x;if(cls)n.className=cls;return n;};

async function ajustar(file){
 const bmp=await createImageBitmap(file,{imageOrientation:'from-image'});
 return new Promise((ok,nao)=>{
  const d=document.createElement('dialog');d.className='foto-dlg';
  d.innerHTML='<h3>Ajusta a fotografia</h3><p>Arrasta a foto com o dedo ou com o rato. Para aproximar, usa dois dedos, a roda do rato ou os botões.</p><canvas width="640" height="640" tabindex="0" aria-label="Arrasta para posicionar a fotografia"></canvas><div class="foto-zoom"><button type="button" data-z="-0.2" aria-label="Afastar">&minus;</button><input type="range" name="z" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><button type="button" data-z="0.2" aria-label="Aproximar">+</button></div><label>Esquerda e direita<input type="range" name="x" min="0" max="1" step="0.005" value="0.5"></label><label>Cima e baixo<input type="range" name="y" min="0" max="1" step="0.005" value="0.5"></label><div class="foto-acoes"><button type="button" class="nao">Cancelar</button><button type="button" class="sim">Usar esta foto</button></div>';
  document.body.append(d);
  const cv=d.querySelector('canvas'),g=cv.getContext('2d'),r=n=>d.querySelector('[name='+n+']');let z=1,x=.5,y=.5;
  const lim=(v,a,b)=>Math.min(b,Math.max(a,v));
  const lado=()=>Math.min(bmp.width,bmp.height)/z;
  const pintar=()=>{const l=lado();g.clearRect(0,0,640,640);g.drawImage(bmp,(bmp.width-l)*x,(bmp.height-l)*y,l,l,0,0,640,640);r('z').value=z;r('x').value=x;r('y').value=y;d.querySelectorAll('input[type=range]').forEach(i=>i.style.setProperty('--p',(i.value-i.min)/(i.max-i.min)*100+'%'));};
  const zoom=v=>{z=lim(v,1,4);pintar();};
  const mover=(dx,dy)=>{const l=lado(),w=cv.clientWidth;if(bmp.width>l)x=lim(x-dx*l/w/(bmp.width-l),0,1);if(bmp.height>l)y=lim(y-dy*l/w/(bmp.height-l),0,1);pintar();};
  const dedos=new Map();let dist=0;
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);dedos.set(e.pointerId,[e.clientX,e.clientY]);dist=0;};
  cv.onpointermove=e=>{const a=dedos.get(e.pointerId);if(!a)return;dedos.set(e.pointerId,[e.clientX,e.clientY]);
   if(dedos.size===2){const [p,q]=[...dedos.values()],n=Math.hypot(p[0]-q[0],p[1]-q[1]);if(dist)zoom(z*n/dist);dist=n;}else mover(e.clientX-a[0],e.clientY-a[1]);};
  cv.onpointerup=cv.onpointercancel=e=>{dedos.delete(e.pointerId);dist=0;};
  cv.onwheel=e=>{e.preventDefault();zoom(z*(e.deltaY<0?1.08:1/1.08));};
  cv.onkeydown=e=>{const m={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(m){e.preventDefault();mover(...m);}};
  d.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>zoom(z+Number(b.dataset.z)));
  r('z').oninput=e=>zoom(+e.target.value);r('x').oninput=e=>{x=+e.target.value;pintar();};r('y').oninput=e=>{y=+e.target.value;pintar();};
  const fim=usar=>{d.close();d.remove();if(!usar)return nao(new Error('cancelado'));const o=document.createElement('canvas');o.width=o.height=512;o.getContext('2d').drawImage(cv,0,0,512,512);o.toBlob(b=>b?ok(b):nao(new Error('imagem')),'image/jpeg',.9);};
  d.querySelector('.sim').onclick=()=>fim(true);d.querySelector('.nao').onclick=()=>fim(false);d.oncancel=e=>{e.preventDefault();fim(false);};
  pintar();d.showModal();});
}

const ave=(s,abertas)=>`<g transform="translate(24 26) scale(${s})">${abertas?'<path d="M0 0c-4-9-13-13-22-10 4 2 5 4 6 6-3 0-4 1-5 2 4 1 6 3 8 5l10 3 3 10 3-10 10-3c2-2 4-4 8-5-1-1-2-2-5-2 1-2 2-4 6-6-9-3-18 1-22 10z"/>':'<path d="M-9 4c0-9 5-15 11-15 5 0 8 3 8 7l6 3-7 2c0 8-5 13-11 13-4 0-7-2-9-5l-6 1z"/>'}</g>`;
const ninho='<path d="M6 32h36c-2 8-9 12-18 12S8 40 6 32z"/><path d="M5 31l13 5M14 30l16 7M26 30l17 4M34 30L22 37" stroke="#2a1800" stroke-width="1.6"/>';
const FASES=[
 ['No ninho',ninho+'<ellipse cx="24" cy="25" rx="7" ry="8" opacity=".55"/>'],
 ['A chocar','<path d="M24 8c-8 0-13 12-13 19 0 8 6 13 13 13s13-5 13-13c0-7-5-19-13-19z"/><path d="M11 25l7 4 5-6 6 7 8-5" fill="none" stroke="#2a1800" stroke-width="2.4"/>'],
  ['Pequeno','<circle cx="24" cy="29" r="10"/><circle cx="24" cy="17" r="8"/><path d="M22 9l2-5 2 5M31 16l6 3-6 2M19 38v6M29 38v6" stroke="currentColor" stroke-width="2"/><circle cx="27" cy="15" r="1.8" fill="#2a1800"/>'],
 ['Médio','<path d="M29 7c6 0 9 4 9 8l6 2-7 3c0 11-6 17-13 18L8 47l7-15c-2-9 3-15 9-16 0-5 1-9 5-9z"/><path d="M19 24c8 0 11 5 8 11-5 0-9-4-8-11z" fill="#2a1800" opacity=".55"/><path d="M22 38v7M29 36v8M5 45h38" stroke="currentColor" stroke-width="2"/><circle cx="32" cy="13" r="1.6" fill="#2a1800"/>'],
 ['Grande','<path d="M24 3c5 0 7 4 7 8l-2 4c9 1 16 9 17 22l-6-5 1 9-6-6-2 8-3-6-2 9h-8l-2-9-3 6-2-8-6 6 1-9-6 5C3 24 10 16 19 15c-3-6-1-12 5-12z"/><path d="M24 9l5 1c0 4-2 6-4 6z" fill="#2a1800"/><circle cx="21" cy="9" r="1.6" fill="#2a1800"/><path d="M20 46h-4M28 46h4" stroke="currentColor" stroke-width="2"/>'],
 ['A voar',ave(1,true)]];

function convites(box,d,{sb,aoMudar,temCodigo}){
 box.textContent='';const n=Math.min(5,d.compras||0),pct=n*10;
 const add=(pai,t,x,c)=>{const e=el(t,x,c);pai.append(e);return e;};
 const topo=add(box,'div','','gv-topo');add(topo,'small','O teu desconto');add(topo,'strong',pct+'%');add(topo,'span','O teu gavião: '+FASES[n][0].toLowerCase());
 const trilho=add(box,'ol','','gv-trilho');
 FASES.forEach(([nome,svg],i)=>{const li=add(trilho,'li','',i<n?'feito':i===n?'agora':'');li.innerHTML=`<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${svg}</svg>`;add(li,'b',nome);add(li,'span',i?i+(i>1?' amigos':' amigo'):'início');add(li,'em',i*10+'%');});
 add(box,'p',n<5?'Falta 1 amigo para passares a "'+FASES[n+1][0]+'" e teres '+(pct+10)+'% de desconto.':'Chegaste ao topo: 50% de desconto.','gv-prox');
 const linha=add(box,'div','','cv-codigo');add(linha,'strong',d.pin);
 const ligacao=location.origin+'/jornada-do-criador/?convite='+encodeURIComponent(d.pin),texto='Vem fazer A Jornada do Criador comigo. O meu código é '+d.pin+': '+ligacao;
 const copiar=async b=>{try{await navigator.clipboard.writeText(d.pin);b.textContent='Copiado';}catch{}};
 const c=add(linha,'button','Copiar','xbtn');c.type='button';c.onclick=()=>copiar(c);
 const p=add(linha,'button','Partilhar','xbtn');p.type='button';p.onclick=()=>navigator.share?navigator.share({text:texto}).catch(()=>{}):copiar(p);
 const comoD=add(box,'details','','gv-info');add(comoD,'summary','Como funciona');const como=add(comoD,'ol','','gv-como');['Envia o teu código (4 letras e números) a um amigo','O amigo compra a Jornada e escreve o teu código','Recebes um aviso, sobes uma fase e ganhas mais 10% (máximo 50%)','Quando quiseres usar o desconto, geras o teu cupão: vale 48 horas e voltas ao ninho'].forEach(t=>add(como,'li',t));
 add(box,'p','O código é para os amigos. O cupão é o teu desconto.','gv-nota');window.XiriHistorico?.(add(box,'div'));
 const sd=add(box,'button','Partilhar o meu distintivo','xbtn');sd.type='button';sd.onclick=()=>{const u=location.origin+'/distintivo/?c='+encodeURIComponent(d.pin),t='Ganhei um distintivo na Jornada do Criador. O meu código é '+d.pin+'. Copia-o e usa-o quando comprares.';navigator.share?navigator.share({text:t,url:u}).catch(()=>{}):navigator.clipboard.writeText(t+' '+u).then(()=>{sd.textContent='Copiado';});};
 revisao(add(box,'details','','gv-info'),sb,d.user_id);
 add(box,'h4','Onde usas o desconto');const onde=add(box,'div','','gv-onde');[['Começo do Cria','A plataforma para definires a tua comunicação e a tua oferta'],['Jornada para oferecer','Um acesso para dares a alguém'],['Próximo capítulo','Quando sair a continuação']].forEach(([t,s])=>{const k=add(onde,'div');add(k,'b',t);add(k,'span',s);});
 const out=add(box,'p','','cv-cupao');const mostra=k=>out.textContent='O teu cupão: '+k.codigo+' ('+k.percentagem+'%), válido até '+new Date(k.expira).toLocaleString('pt-PT')+'. Cola-o na Hotmart.';
 if(d.cupao_activo)mostra(d.cupao_activo);
 if(pct){const g=add(box,'button','Gerar o meu cupão de '+pct+'%','xbtn largo');g.type='button';const av=add(box,'small','Ao gerar, voltas ao ninho. O cupão vale 48 horas e não é reposto.','gv-nota');
  g.onclick=async()=>{if(!confirm('Gerar o cupão agora? Voltas ao ninho e o cupão vale 48 horas.'))return;g.disabled=true;const {data:s}=await sb.auth.getSession();const r=await fetch('/api/meu-cupao',{method:'POST',headers:{Authorization:'Bearer '+s.session.access_token}});const j=await r.json().catch(()=>({}));if(!r.ok){g.disabled=false;out.textContent=j.erro||'Não foi possível gerar o cupão.';return;}mostra(j);g.remove();av.remove();};}
 if(false){const f=add(box,'form','','gv-amigo');add(f,'label','Foi um amigo que te convidou? Escreve aqui o código dele');const i=add(f,'input');i.maxLength=4;i.pattern='[A-Za-z0-9]{4}';i.required=true;i.autocapitalize='characters';i.placeholder='AB12';const b=add(f,'button','Aplicar','xbtn');const m=add(f,'p','','gv-nota');
  f.onsubmit=async e=>{e.preventDefault();b.disabled=true;const {data,error}=await sb.rpc('usar_pin',{p_pin:i.value.trim()});b.disabled=false;if(error||!data){m.textContent='Código não encontrado. Confirma as 4 letras e números (não pode ser o teu).';return;}m.textContent='Código aplicado. O teu amigo já subiu de fase.';i.disabled=b.disabled=true;aoMudar?.();};}
 const info=add(box,'details','','gv-info');add(info,'summary','O que é o Começo do Cria?');add(info,'p','Mapeia os teus interesses, o que sabes, o que já fazes, concorrentes e clientes, para definir como comunicar e o que vender. Serve para quem começa e para quem já tem negócio.');
 const w=add(info,'button','Pedir acesso ao Começo do Cria','xbtn');w.type='button';w.onclick=async()=>{const {error}=await sb.from('espera_cria').upsert({user_id:d.user_id});w.textContent=error?'Não foi possível. Tenta de novo.':'Estás na lista de espera';};
}
// Pedido de revisão de um código de amigo que não entrou: decide o administrador.
const ERROS_REV={codigo:'Esse código não existe.',proprio:'Não podes usar o teu próprio código.',data:'A data tem de ser anterior à tua compra.',ja_atribuido:'A tua compra já está atribuída a um convite.',repetido:'Esse comprovativo já foi enviado.',pendente:'Já tens um pedido em análise.',sem_acesso:'Só quem já tem acesso pode pedir.'};
async function revisao(box,sb,uid){
 box.append(el('summary','Não puseste o código do teu amigo? Pede aqui'));
 const r=await sb.from('pedidos_codigo').select('estado,nota').order('criado',{ascending:false}).limit(1);
 if(r.error)return box.append(el('p','Os pedidos ainda não estão disponíveis.'));
 const u=r.data[0];
 if(u)box.append(el('p','Último pedido: '+({pendente:'em análise',aprovado:'aprovado',rejeitado:'rejeitado'})[u.estado]+(u.nota?'. '+u.nota:'')));
 if(u&&u.estado!=='rejeitado')return;
 const f=el('form','','rev'),campo=(t,i)=>{const l=el('label',t);l.append(i);f.append(l);return i;};
 const c=campo('Código do amigo',el('input')),dt=campo('Quando partilhou contigo (ou tu o partilhaste)',el('input')),ft=campo('Captura que o comprove',el('input')),ok=el('button','Pedir revisão','xbtn'),m=el('p');
 c.required=dt.required=ft.required=true;dt.type='date';dt.max=new Date().toISOString().slice(0,10);ft.type='file';ft.accept='image/jpeg,image/png,image/webp';f.append(ok,m);box.append(f);
 f.onsubmit=async e=>{e.preventDefault();const x=ft.files[0];if(x.size>5e6)return void(m.textContent='A imagem passa de 5 MB.');ok.disabled=true;m.textContent='A enviar…';
  const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await x.arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const caminho=uid+'/'+crypto.randomUUID()+'.'+x.type.split('/')[1];
  const up=await sb.storage.from('comprovativos').upload(caminho,x);if(up.error){ok.disabled=false;return void(m.textContent='Não foi possível enviar a imagem.');}
  const g=await sb.rpc('pedir_codigo',{p_codigo:c.value,p_data:dt.value,p_caminho:caminho,p_hash:hash});
  if(g.error||g.data!=='ok'){ok.disabled=false;return void(m.textContent=ERROS_REV[g.data]||'Não foi possível enviar o pedido.');}
  f.replaceWith(el('p','Pedido enviado. A equipa vai analisar.'));};
}
// Avisos: o estado mostrado é o real deste aparelho; a permissão só é pedida quando a pessoa toca no botão.
async function notificacoes(box,{sb,user}){
 box.textContent='';
 const linha=(titulo,nota)=>{const l=el('label','','av-linha'),t=el('span'),i=el('input','','av-chave');t.append(el('b',titulo),el('small',nota));i.type='checkbox';i.setAttribute('role','switch');l.append(t,i);box.append(l);return i;};
 const estado=el('p','','av-estado');estado.setAttribute('role','status');
 const aparelho=linha('Avisos neste aparelho','Chegam mesmo com o site fechado.');box.append(estado);
 const suporta='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 const registo=async()=>navigator.serviceWorker.getRegistration('/jornada/sw-push.js');
 const pede=async corpo=>{const token=(await sb.auth.getSession()).data.session?.access_token;const r=await fetch('/api/push/membro',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(corpo)});const j=await r.json();if(!r.ok||j.erro)throw new Error(j.erro||'Sem resposta do servidor.');return j;};
 const ver=async()=>{
  if(!suporta){aparelho.disabled=true;aparelho.checked=false;estado.textContent=/iPhone|iPad/.test(navigator.userAgent)?'No iPhone, primeiro adiciona o site ao ecrã principal (Partilhar, Adicionar ao ecrã principal) e abre pelo ícone.':'Este navegador não suporta avisos.';return;}
  if(Notification.permission==='denied'){aparelho.disabled=true;aparelho.checked=false;estado.textContent='Os avisos estão bloqueados. Permite-os nas definições do navegador e volta aqui.';return;}
  const reg=await registo(),s=reg&&await reg.pushManager.getSubscription();aparelho.disabled=false;aparelho.checked=Notification.permission==='granted'&&!!s;estado.textContent=aparelho.checked?'Ligados neste aparelho.':'Desligados neste aparelho.';};
 aparelho.onchange=async()=>{const ligar=aparelho.checked;aparelho.disabled=true;estado.textContent=ligar?'A ligar…':'A desligar…';
  try{
   if(ligar){
    if(await Notification.requestPermission()!=='granted')return await ver();
    const reg=await navigator.serviceWorker.register('/jornada/sw-push.js');for(let i=0;!reg.active&&i<50;i++)await new Promise(ok=>setTimeout(ok,100));
    const {chave}=await pede({});
    const s=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(chave.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))});
    await pede({sub:s.toJSON()});
   }else{const reg=await registo(),s=reg&&await reg.pushManager.getSubscription();if(s){await pede({sair:s.endpoint});await s.unsubscribe();}}
   await ver();
  }catch(e){console.error(e);await ver();estado.textContent='Não foi possível: '+e.message;}};
 await ver().catch(()=>{estado.textContent='Não foi possível ler o estado dos avisos.';});
 const {data,error}=await sb.from('notificacao_prefs').select('mensagens,convites,comentarios,gostos').eq('user_id',user.id).maybeSingle();
 if(error){box.append(el('p','A escolha por tipo de aviso ainda não está disponível.','av-estado'));return;}
 const prefs={mensagens:data?.mensagens!==false,convites:data?.convites!==false,comentarios:data?.comentarios!==false,gostos:data?.gostos!==false};
 [['mensagens','Mensagens e actividade','Mensagens, amigos e novidades da comunidade.'],['convites','Convites e recompensas','Quando alguém compra com o teu código.'],['comentarios','Comentários e respostas','Respostas aos teus comentários.'],['gostos','Gostos','Quando gostam do que escreveste.']].forEach(([k,t,n])=>{const i=linha(t,n);i.checked=prefs[k];
  i.onchange=async()=>{prefs[k]=i.checked;i.disabled=true;const r=await sb.from('notificacao_prefs').upsert({user_id:user.id,...prefs,actualizado:new Date().toISOString()});i.disabled=false;if(r.error){i.checked=prefs[k]=!i.checked;estado.textContent='A escolha não foi guardada.';}};});
 box.append(el('p','Os alertas de segurança (entrada num aparelho novo) seguem sempre por e-mail.','av-estado'));
}
window.XiriConta={ajustar,convites,notificacoes,FASES};
})();
