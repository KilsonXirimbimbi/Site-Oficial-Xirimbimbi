'use strict';
/* Editor visual do Mapa (só administrador). Carrega depois de mapa.js e partilha o mesmo estado. */
let alvoSel=null,ligarDe=null;
const PUB={},TEXTOS={},CORES=['#c83b32','#e7bd48','#f7f4ef','#38251f'];
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x=='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);
const limita=(v,a,b)=>Math.max(a,Math.min(b,v)),novoId=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const barra=$n('div','barra'),flut=$n('div','flut'),dica=$n('div','dica'),vazio=$n('p','vazio');
barra.hidden=flut.hidden=dica.hidden=true;document.body.append(barra,flut,dica);$('#quadro').append(vazio);
const botao=(pai,t,fn,c)=>{const b=$n('button',c,t);b.type='button';b.onclick=fn;pai.append(b);return b};
const embebido=new URLSearchParams(location.search).has('painel');document.body.classList.toggle('embebido',embebido);
const estado=$n('span','estado'),doca=$n('div','doca'),zooms=$n('div','zooms');doca.hidden=zooms.hidden=true;document.body.append(doca,zooms);
if(!embebido)botao(barra,'Capítulos',()=>mostrarParede());
botao(barra,'Desfazer',()=>desfazer());const bVer=botao(barra,'Ver como membro',()=>modo(!adm));barra.append(estado);
const bGuardar=botao(barra,'Guardar',()=>gravar()),bPub=botao(barra,'Publicar',()=>publicar(),'forte');
botao(doca,'Texto',()=>novo('cartao'),'forte');botao(doca,'Imagem',()=>escolheFicheiro(img=>novo('foto',null,null,img)));
botao(doca,'Documento',()=>novo('documento'));botao(doca,'Vídeo',()=>novo('video'));botao(doca,'Ligar',()=>{limpa();A.hidden=true;modoLigar()});
botao(doca,'Segredo',()=>novo('segredo'));botao(doca,'Colar texto',()=>importar());
botao(zooms,'+',()=>zoom(1.25)).setAttribute('aria-label','Aproximar');botao(zooms,'−',()=>zoom(.8)).setAttribute('aria-label','Afastar');botao(zooms,'Ver tudo',()=>centrar());
async function gravar(){document.activeElement?.blur?.();bGuardar.disabled=true;estado.textContent='A guardar…';
 guardar();await fila;bGuardar.disabled=false;actual();
 if(GUARDADO[MAPA.id]!==undefined)estado.textContent='Rascunho guardado · '+estado.textContent}
function painel(){modo(true)}
function modo(on){adm=on;document.body.classList.toggle('adm',on);limpa();A.hidden=true;bVer.textContent=on?'Ver como membro':'Voltar a editar';for(const b of barra.children)if(b!==bVer)b.hidden=!on;actual();centrar()}
function actual(){
 barra.hidden=!souAdmin||!parede.hidden;doca.hidden=zooms.hidden=barra.hidden||!adm;
 vazio.hidden=!parede.hidden||MAPA.pecas.length>0;
 vazio.textContent=adm?'Toca no quadro, onde quiseres, ou usa os botões em baixo.':'Este mapa está a ser preparado.';
 if(!souAdmin)return;const d=canon({pecas:MAPA.pecas,fios:MAPA.fios});
 estado.textContent=PUB[MAPA.id]===d?'Publicado':'Por publicar';bPub.disabled=!MAPA.pecas.length}
window.aoAbrir=()=>{if(souAdmin&&!barra.dataset.ini){barra.dataset.ini=1;modo(true)}else{limpa();actual()}};

function muda(fn){hist.push(JSON.stringify(DOC));if(hist.length>40)hist.shift();fn();const s=alvoSel;guardar();abrirQuadro(at,true);if(s)escolher(s,false)}
function desfazer(){if(!hist.length)return;DOC=JSON.parse(hist.pop());limpa();A.hidden=true;guardar();abrirQuadro(at,true)}
async function publicar(){document.activeElement?.blur?.();guardar();await fila;const q=MAPA,d={pecas:q.pecas,fios:q.fios},erro=validar(d);if(erro)return alerta(erro);
 if(GUARDADO[q.id]===undefined)return;if(!confirm('Publicar o mapa deste capítulo para os membros?'))return;
 const{error}=await sb.from('journey_map_published').upsert({chapter_id:q.id,data:d});if(error)return alerta('Não foi possível publicar. '+(error.message||''));PUB[q.id]=canon(d);actual();alerta(q.publicado===false?'Mapa publicado. Atenção: o capítulo ainda está escondido. Publica-o em «Capítulos e módulos» para os membros o verem.':'Publicado. Os membros já vêem este mapa.')}

/* ---------- selecção, puxadores e opções ---------- */
function limpa(){alvoSel=null;ligarDe=null;flut.hidden=dica.hidden=true;M.querySelectorAll('.puxador').forEach(n=>n.remove());marcar()}
const topo=p=>({x:p.x+p.w/2,y:p.y});
const curva=f=>{const a=topo(por[f.de]),b=topo(por[f.para]),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2},s=Math.hypot(b.x-a.x,b.y-a.y)*.12;return{a,b,m,s,c:{x:m.x+(f.dx||0),y:m.y+s+(f.dy||0)}}};
const noMundo=e=>{const r=Q.getBoundingClientRect();return{x:(e.clientX-r.left-px)/z,y:(e.clientY-r.top-py)/z}};
const pecaEm=e=>document.elementsFromPoint(e.clientX,e.clientY).find(n=>n.closest?.('#mundo .peca'))?.closest('.peca').dataset.id;
function puxador(cls,titulo,p,mover_,largar){const h=$n('button','puxador '+cls);h.type='button';h.title=titulo;h.setAttribute('aria-label',titulo);
 h.style.left=p.x+'px';h.style.top=p.y+'px';M.append(h);
 h.onpointerdown=e=>{e.stopPropagation();e.preventDefault();h.setPointerCapture(e.pointerId);flut.hidden=true;let andou=false;
  h.onpointermove=m=>{andou=true;const w=noMundo(m);h.style.left=w.x+'px';h.style.top=w.y+'px';mover_(w,m)};
  h.onpointerup=h.onpointercancel=m=>{h.onpointermove=h.onpointerup=h.onpointercancel=null;if(andou&&m.type=='pointerup')largar(noMundo(m),m);else escolher(alvoSel,false)}};
 return h}
let elastico;
function estica(a,b){if(!elastico){elastico=document.createElementNS('http://www.w3.org/2000/svg','path');elastico.setAttribute('class','fio elastico')}S.append(elastico);elastico.setAttribute('d',`M${a.x} ${a.y}L${b.x} ${b.y}`)}
function escolher(s,abrirPainel){limpa();if(!s)return;
 if(s.p){const o=por[s.p];if(!o)return;alvoSel=s;marcar(s.p);const h=els[s.p].offsetHeight;
  puxador('ligar','Puxar um fio até outra peça',{x:o.x+o.w/2,y:o.y+h+16},w=>estica(topo(o),w),(w,e)=>{elastico?.remove();const d=pecaEm(e);
   if(d&&d!==s.p)ligar(s.p,d);else if(!d)menuNovo(e.clientX,e.clientY,w,s.p);else escolher(s,false)});
  puxador('medir','Puxar para mudar o tamanho',{x:o.x+o.w,y:o.y+h},w=>{els[s.p].style.width=limita(w.x-o.x,120,520)+'px'},w=>muda(()=>MAPA.pecas.find(p=>p.id==s.p).w=Math.round(limita(w.x-o.x,120,520))))}
 else{const f=MAPA.fios[s.f];if(!f)return;alvoSel=s;marcar(chave(f));const k=curva(f);
  S.querySelectorAll(`.fio[data-f="${s.f}"]`).forEach(n=>n.classList.add('escolhido'));
  puxador('meio','Puxar para curvar o fio',{x:(k.a.x+2*k.c.x+k.b.x)/4,y:(k.a.y+2*k.c.y+k.b.y)/4},w=>{f.dx=Math.round(2*w.x-(k.a.x+k.b.x)/2-k.m.x);f.dy=Math.round(2*w.y-(k.a.y+k.b.y)/2-k.m.y-k.s);fios()},
   ()=>{const{dx,dy}=f;delete f.dx;delete f.dy;muda(()=>Object.assign(MAPA.fios[s.f],{dx,dy}))});
  for(const[ponta,outra]of[['de','para'],['para','de']])puxador('ponta','Puxar esta ponta para outra peça',topo(por[f[ponta]]),w=>estica(topo(por[f[outra]]),w),(w,e)=>{elastico?.remove();const d=pecaEm(e);if(d&&d!==f[outra])muda(()=>MAPA.fios[s.f][ponta]=d);else escolher(s,false)})}
 opcoes();if(abrirPainel)editarSel()}
function opcoes(){flut.innerHTML='';flut.hidden=false;const s=alvoSel;
 if(s.p){const p=MAPA.pecas.find(x=>x.id==s.p);botao(flut,'Escrever',()=>escreve(s.p,'H2'),'forte');botao(flut,'Detalhes',editarSel);
  if(p.tipo!='segredo')botao(flut,p.img?'Trocar imagem':'Pôr imagem',()=>pedirImagem(s.p));
  botao(flut,'Ligar',()=>modoLigar(s.p));botao(flut,'Duplicar',duplicar);botao(flut,'Eliminar',eliminar,'perigo')}
 else{botao(flut,'Editar fio',editarSel);for(const c of CORES){const b=botao(flut,'',()=>muda(()=>MAPA.fios[s.f].cor=c),'cor');b.style.background=c;b.setAttribute('aria-label','Cor '+c)}botao(flut,'Eliminar',eliminar,'perigo')}}
(function segue(){requestAnimationFrame(segue);if(flut.hidden||!alvoSel)return;
 const n=alvoSel.p?els[alvoSel.p]:M.querySelector('.puxador.meio');if(!n)return;const r=n.getBoundingClientRect(),w=flut.offsetWidth,h=flut.offsetHeight;
 flut.style.left=limita(r.left+r.width/2-w/2,8,Math.max(8,innerWidth-w-8))+'px';const y=r.top-h-14;flut.style.top=limita(y<64?r.bottom+44:y,8,innerHeight-h-8)+'px'})();
function ligar(de,para){if(MAPA.fios.some(f=>f.de==de&&f.para==para))return escolher({p:de},false);muda(()=>{MAPA.fios.push({de,para,tipo:'Ligação',explicacao:''});alvoSel={f:MAPA.fios.length-1}})}
function modoLigar(de){flut.hidden=true;A.hidden=true;ligarDe=de||'';dica.hidden=false;dica.textContent=de?'Toca na peça a que queres ligar. Esc cancela.':'Toca na primeira peça. Esc cancela.'}
function duplicar(){const p=MAPA.pecas.find(x=>x.id==alvoSel?.p);if(!p)return;const n={...p,id:novoId(),x:limita(p.x+30,0,1150),y:limita(p.y+30,10,780)};muda(()=>{MAPA.pecas.push(n);alvoSel={p:n.id}})}
function eliminar(){const s=alvoSel;if(!s)return;A.hidden=true;muda(()=>{if(s.p){MAPA.pecas=MAPA.pecas.filter(x=>x.id!=s.p);MAPA.fios=MAPA.fios.filter(f=>f.de!=s.p&&f.para!=s.p)}else MAPA.fios.splice(s.f,1);alvoSel=null})}
function editarSel(){const s=alvoSel;if(!s)return;A.hidden=false;const D=$('#detalhe');D.innerHTML='';D.append($n('h2','',s.p?'Editar peça':'Editar fio'));
 const item=()=>s.p?MAPA.pecas.find(x=>x.id==s.p):MAPA.fios[s.f];
 const campo=(t,k,tag='input')=>{const l=$n('label','',t),i=$n(tag);i.value=item()[k]??'';l.append(i);D.append(l);
  if(s.p&&(k=='t'||k=='p'))i.oninput=()=>els[s.p].querySelector(k=='t'?'h2':'p').textContent=i.value;
  i.onchange=()=>{const v=i.value.trim();if(k=='url'&&v&&!v.startsWith('https://'))return alerta('A ligação tem de começar por https://');muda(()=>{const o=item();if(k=='url'&&!v)delete o.url;else o[k]=v})}};
 if(s.p){campo('Título','t');campo('Texto no quadro','p','textarea');if(item().tipo!='segredo'){campo('Detalhes (ao abrir)','d','textarea');campo('Fonte','fonte');campo('Ligação ou vídeo (https)','url')}}
 else{campo('Relação','tipo');campo('Explicação','explicacao','textarea')}}

/* ---------- criar e imagens ---------- */
const centro=()=>{const r=Q.getBoundingClientRect();return noMundo({clientX:r.left+r.width/2,clientY:r.top+r.height/2})};
function novo(tipo,w,ligadoA,img){limpa();A.hidden=true;
 if(!w){w=centro();let n=0;while(n++<12&&MAPA.pecas.some(p=>Math.abs(p.x-(w.x-110))<30&&Math.abs(p.y-(w.y-20))<30))w={x:w.x+45,y:w.y+45}}
 const p={id:novoId(),tipo,x:Math.round(limita(w.x-110,0,1180)),y:Math.round(limita(w.y-20,10,780)),w:220,r:Math.round(Math.random()*4-2),t:tipo=='segredo'?'Segredo':'Sem título',p:''};if(img)p.img=img;
 muda(()=>{MAPA.pecas.push(p);if(ligadoA)MAPA.fios.push({de:ligadoA,para:p.id,tipo:'Ligação',explicacao:''});alvoSel={p:p.id}});
 if(tipo=='video'){editarSel();$('#detalhe').querySelectorAll('input')[2]?.focus()}else if(!img)escreve(p.id,'H2')}
/* escrever directamente na peça */
function escreve(id,tag){const o=por[id],n=els[id]?.querySelector(tag);if(!n)return;A.hidden=true;limpa();alvoSel={p:id};marcar(id);
 if(z<.9){z=1;ver()}ir(o);els[id].classList.add('a-escrever');
 n.contentEditable='true';n.spellcheck=true;n.focus({preventScroll:true});
 const r=document.createRange();r.selectNodeContents(n);const s=getSelection();s.removeAllRanges();s.addRange(r);
 n.onkeydown=e=>{e.stopPropagation();if(e.key=='Escape'||(e.key=='Enter'&&tag=='H2')){e.preventDefault();n.blur()}};
 n.onpaste=e=>{e.preventDefault();e.stopPropagation();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))};
 n.onblur=()=>{n.onblur=null;n.removeAttribute('contenteditable');els[id]?.classList.remove('a-escrever');
  const k=tag=='H2'?'t':'p',v=n.innerText.trim().slice(0,k=='t'?120:600)||(k=='t'?'Sem título':''),p=MAPA.pecas.find(x=>x.id==id);
  if(p&&p[k]!==v)muda(()=>p[k]=v);else if(p){n.textContent=p[k]||'';if(alvoSel?.p===id)escolher(alvoSel,false)}}}
function menuNovo(cx,cy,w,ligadoA){limpa();A.hidden=true;flut.innerHTML='';flut.hidden=false;w=w||centro();
 botao(flut,'Texto',()=>novo('cartao',w,ligadoA),'forte');botao(flut,'Imagem',()=>escolheFicheiro(img=>novo('foto',w,ligadoA,img)));
 botao(flut,'Documento',()=>novo('documento',w,ligadoA));botao(flut,'Vídeo',()=>novo('video',w,ligadoA));
 if(!ligadoA){botao(flut,'Linha',()=>{flut.hidden=true;modoLigar()});botao(flut,'Segredo da lupa',()=>novo('segredo',w))}
 flut.style.left=limita(cx-90,8,Math.max(8,innerWidth-flut.offsetWidth-8))+'px';flut.style.top=limita(cy,8,innerHeight-flut.offsetHeight-8)+'px'}
function envia(f,fn){if(!f||!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>8e6)return alerta('Escolhe uma imagem JPG, PNG ou WebP até 8 MB.');
 const cap=MAPA.id,m=new Image();m.onerror=()=>alerta('Não foi possível ler a imagem.');m.onload=()=>{const k=Math.min(1,900/Math.max(m.width,m.height)),c=$n('canvas');c.width=m.width*k;c.height=m.height*k;const x=c.getContext('2d');x.fillStyle='#f7f4ef';x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(m.src);
  c.toBlob(async b=>{const path=cap+'/'+crypto.randomUUID()+'.jpg',{error}=await sb.storage.from('mapa').upload(path,b,{contentType:'image/jpeg'});if(error)return alerta('Não foi possível enviar a imagem.');await assinar(['sb:'+path]);if(cap===MAPA.id)fn('sb:'+path)},'image/jpeg',.82)};m.src=URL.createObjectURL(f)}
function escolheFicheiro(fn){flut.hidden=true;const i=$n('input');i.type='file';i.accept='image/jpeg,image/png,image/webp';i.onchange=()=>envia(i.files[0],fn);i.click()}
const porImagem=id=>img=>muda(()=>{MAPA.pecas.find(x=>x.id==id).img=img;alvoSel={p:id}});
function pedirImagem(id){escolheFicheiro(porImagem(id))}
function largaImagem(f,e){const id=e&&pecaEm(e)||alvoSel?.p;if(id)return envia(f,porImagem(id));
 const r=Q.getBoundingClientRect(),w=noMundo(e||{clientX:r.left+r.width/2,clientY:r.top+r.height/2});
 envia(f,img=>muda(()=>MAPA.pecas.push({id:novoId(),tipo:'foto',x:Math.round(limita(w.x-110,0,1180)),y:Math.round(limita(w.y-60,10,700)),w:220,r:1,t:'Sem título',p:'',img})))}
Q.addEventListener('dragover',e=>{if(adm)e.preventDefault()});
Q.addEventListener('drop',e=>{if(!adm)return;e.preventDefault();const f=e.dataTransfer.files[0];if(f)largaImagem(f,e)});
addEventListener('paste',e=>{if(!adm||!parede.hidden||e.target.isContentEditable||e.target.matches('input,textarea'))return;const f=[...e.clipboardData.files][0];if(f)largaImagem(f)});

/* ---------- ponteiro e teclado ---------- */
const baixo=Q.onpointerdown,anda=Q.onpointermove,sobe=Q.onpointerup;
Q.onpointerdown=e=>{if(e.target.closest('nav,.puxador')||e.target.closest('[contenteditable]'))return;if(document.activeElement?.isContentEditable)document.activeElement.blur();baixo(e);if(adm&&!lupa&&g?.id){clearTimeout(espera);g.arrasta=true}};
Q.onpointermove=e=>{anda(e);if(adm&&g?.mexeu&&dedos.size){flut.hidden=true;M.querySelectorAll('.puxador').forEach(n=>n.remove())}};
Q.onpointerup=Q.onpointercancel=e=>{const meu=dedos.has(e.pointerId),tinha=alvoSel,menu=!flut.hidden,semFoto=adm&&e.target&&g?.id&&document.elementFromPoint(e.clientX,e.clientY)?.closest('#mundo .peca.foto svg'),noTexto=adm&&g?.id&&document.elementFromPoint(e.clientX,e.clientY)?.closest('#mundo .peca h2,#mundo .peca p');
 sobe(e);if(!adm||!meu||lupa||!g||g.pinca)return;
 if(g.mexeu){if(!g.id)return tinha&&escolher(tinha,false);const o=por[g.id],p=MAPA.pecas.find(x=>x.id==g.id);if(o&&p&&(p.x!==Math.round(o.x)||p.y!==Math.round(o.y))){alvoSel={p:g.id};muda(()=>{p.x=Math.round(o.x);p.y=Math.round(o.y)})}return}
 if(e.type!='pointerup')return;
 if(semFoto)return pedirImagem(g.id);
 if(noTexto&&ligarDe===null&&tinha?.p===g.id)return escreve(g.id,noTexto.tagName);
 if(!g.id&&g.f==null){if(tinha||menu||ligarDe!==null){limpa();A.hidden=true}else menuNovo(e.clientX,e.clientY,noMundo(e))}};
const verPeca=abrirPeca,verFio=abrirFio;
abrirPeca=o=>{if(!adm)return verPeca(o);
 if(ligarDe!==null){if(ligarDe===''){modoLigar(o.id);return marcar(o.id)}if(ligarDe!==o.id)return ligar(ligarDe,o.id);return}
 escolher({p:o.id},!A.hidden)};
abrirFio=i=>adm?escolher({f:i},!A.hidden):verFio(i);
addEventListener('keydown',e=>{if(!adm||e.target.isContentEditable||e.target.matches('input,textarea'))return;const c=e.ctrlKey||e.metaKey;
 if(e.key=='Escape')limpa();else if(e.key=='Delete'||e.key=='Backspace')eliminar();else if(c&&e.key=='z')desfazer();else if(c&&e.key=='d')duplicar();else return;e.preventDefault()});

/* ---------- texto em JSON ---------- */
const MODELO={pecas:[{ref:'a',tipo:'foto',titulo:'Nome curto',texto:'Frase que aparece no quadro',detalhes:'Texto que abre ao tocar',fonte:'',ligacao:''},{ref:'b',tipo:'cartao',titulo:'Pergunta',texto:'...'}],fios:[{de:'a',para:'b',relacao:'Levanta',explicacao:'...'}]};
function importar(){limpa();A.hidden=false;const D=$('#detalhe');D.innerHTML='';D.append($n('h2','','Colar texto'),$n('p','','Cola o JSON do capítulo. As peças são criadas e arrumadas; depois só pões as imagens.'));
 const t=$n('textarea');t.style.minHeight='220px';t.placeholder=JSON.stringify(MODELO,null,1);D.append(t);
 const l=$n('label','marca'),c=$n('input');c.type='checkbox';l.append(c,' Apagar do quadro o que não está no JSON');D.append(l);
 botao(D,'Criar no quadro',()=>aplicar(t.value,c.checked),'forte');
 botao(D,'Copiar pedido para a IA',async()=>{const pedido=`Transforma o texto do capítulo «${MAPA.titulo}» num mapa de investigação. Responde apenas com JSON neste formato (tipos: foto, cartao, documento, video, segredo; no máximo 14 peças; português de Portugal; não inventes factos nem fontes):\n${JSON.stringify(MODELO)}\n\nTexto do capítulo:\n${TEXTOS[MAPA.id]||'(cola aqui o texto)'}`;
  try{await navigator.clipboard.writeText(pedido);alerta('Pedido copiado. Cola-o na IA e traz o JSON para aqui.')}catch{t.value=pedido;t.select()}});
 botao(D,'Código completo (avançado)',codigo)}
function lugar(ocupados){for(const y of[190,430,630])for(let i=0;i<5;i++){const x=60+i*265;if(!ocupados.some(p=>Math.abs(p.x-x)<200&&Math.abs(p.y-y)<180))return{x,y}}const n=ocupados.length;return{x:80+(n*97)%1050,y:200+(n*71)%500}}
function aplicar(txt,apagar){let j;try{j=JSON.parse(txt.trim().replace(/^```\w*|```$/g,''))}catch(e){return alerta('JSON inválido: '+e.message)}
 const lista=j?.pecas;if(!Array.isArray(lista)||!lista.length)return alerta('Falta a lista "pecas".');
 const pecas=apagar?[]:MAPA.pecas.map(p=>({...p})),refs={},norm=v=>String(v??'').trim().toLowerCase(),txt_=(v,n)=>String(v??'').slice(0,n);let ignoradas=0;
 for(const x of lista){const titulo=txt_(x.titulo??x.t,120)||'Sem título',ref=x.ref??x.id;
  let p=MAPA.pecas.find(o=>(ref&&(o.ref==ref||o.id==ref))||norm(o.t)==norm(titulo));
  p=p&&(pecas.find(o=>o.id==p.id)||{...p});
  const tipo=['foto','cartao','documento','video','segredo'].includes(x.tipo)?x.tipo:p?.tipo||'cartao';
  if(!p)p={id:novoId(),w:220,r:Math.round(Math.random()*4-2),...lugar(pecas)};
  if(!pecas.some(o=>o.id==p.id))pecas.push(p);
  Object.assign(p,{tipo,t:titulo});if(ref)p.ref=String(ref).slice(0,40);
  for(const[k,v,n]of[['p',x.texto??x.p,600],['d',x.detalhes??x.d,4000],['fonte',x.fonte,300]])if(v!==undefined)p[k]=txt_(v,n);
  const u=x.ligacao??x.url;if(u){if(/^https:\/\//.test(u))p.url=u;else ignoradas++}
  for(const k of[ref,titulo])if(k)refs[norm(k)]=p.id}
 const fios_=apagar?[]:MAPA.fios.map(f=>({...f}));
 for(const f of j.fios||[]){const de=refs[norm(f.de)],para=refs[norm(f.para)];if(!de||!para||de==para){ignoradas++;continue}
  let o=fios_.find(x=>x.de==de&&x.para==para);if(!o)fios_.push(o={de,para});o.tipo=txt_(f.relacao??f.tipo,80)||'Ligação';o.explicacao=txt_(f.explicacao,600)}
 const erro=validar({pecas,fios:fios_});if(erro)return alerta(erro);
 muda(()=>{MAPA.pecas=pecas;MAPA.fios=fios_});A.hidden=true;if(ignoradas)alerta(`Aplicado. ${ignoradas} ligações ou fios ficaram de fora (referência desconhecida ou endereço sem https).`)}
function codigo(){limpa();A.hidden=false;const D=$('#detalhe');D.innerHTML='';D.append($n('h2','','Código do mapa'));const t=$n('textarea');t.value=JSON.stringify(DOC,null,1);t.style.minHeight='300px';D.append(t);
 botao(D,'Validar e aplicar',()=>{let m;try{m=JSON.parse(t.value)}catch(e){return alerta('JSON inválido: '+e.message)}
  const qs=m?.quadros;if(!Array.isArray(qs)||qs.length!=DOC.quadros.length||qs.some((q,i)=>q?.id!=DOC.quadros[i].id))return alerta('Mantém os mesmos capítulos, pela mesma ordem e com os mesmos "id".');
  for(const q of qs){const erro=validar(q);if(erro)return alerta(`Capítulo ${q.num}: ${erro}`);const c=DOC.quadros.find(x=>x.id==q.id);q.num=c.num;q.titulo=c.titulo}
  muda(()=>DOC={versao:2,quadros:qs});alerta('Aplicado.')})}
