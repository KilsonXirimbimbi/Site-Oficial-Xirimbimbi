'use strict';
const cfg=window.SITE_CONFIG||{},NOTAS={},URLS={},GUARDADO={};let sb,eu,souAdmin=false;
function validar(q){if(!q||!Array.isArray(q.pecas)||!Array.isArray(q.fios))return'faltam "pecas" ou "fios".';if(q.pecas.length>300||q.fios.length>600)return'mapa demasiado grande.';
 const ids=new Set(),n=Number.isFinite,txt=v=>v===undefined||typeof v=='string';
 for(const p of q.pecas){if(!p||!/^[\w-]{1,40}$/.test(p.id)||ids.has(p.id))return'"id" em falta, inválido ou repetido.';ids.add(p.id);
  if(!['foto','cartao','documento','video','segredo'].includes(p.tipo))return'tipo desconhecido em '+p.id+'.';
  if(![p.x,p.y,p.w,p.r??0].every(n))return'posição ou tamanho inválido em '+p.id+'.';
  if(typeof p.t!='string'||![p.p,p.d,p.fonte].every(txt))return'texto inválido em '+p.id+'.';
  if(p.url!==undefined&&!/^https:\/\//.test(p.url))return'a ligação de '+p.id+' tem de começar por https://';
  if(p.img!==undefined&&!/^sb:[\w/.-]+$/.test(p.img))return'imagem inválida em '+p.id+' (envia-a pela Oficina).'}
 for(const f of q.fios)if(!f||!ids.has(f.de)||!ids.has(f.para)||typeof f.tipo!='string'||!txt(f.explicacao)||(f.cor!==undefined&&!/^#[0-9a-f]{6}$/i.test(f.cor)))return'há um fio inválido.';
 return''}
/* Dados: na integração, vêm do adaptador da Jornada */
let MAPA={id:'',titulo:'',num:1,pecas:[],fios:[]};
const $=s=>document.querySelector(s),Q=$('#quadro'),M=$('#mundo'),S=$('.fios'),A=$('aside'),els={},por={};
const boneco='<svg viewBox="0 0 100 80" role="img" aria-label="Figura desenhada"><rect width="100" height="80" fill="#8a6a50"/><circle cx="50" cy="32" r="15" fill="#38251f"/><path d="M20 80c2-22 16-30 30-30s28 8 30 30z" fill="#38251f"/></svg>';
let z=1,px=0,py=0,sel;
const ver=()=>M.style.transform=`translate(${px}px,${py}px) scale(${z})`;
function zoom(f,cx=Q.clientWidth/2,cy=Q.clientHeight/2){const n=Math.min(2.5,Math.max(.2,z*f));px=cx-(cx-px)*n/z;py=cy-(cy-py)*n/z;z=n;ver()}
function centrar(){z=Math.max(.3,Math.min(1.2,Q.clientWidth/1440,Q.clientHeight/1000));px=(Q.clientWidth-1400*z)/2;py=(Q.clientHeight-900*z)/2;ver()}
function fios(){S.innerHTML='';MAPA.fios.forEach((f,i)=>{const a=por[f.de],b=por[f.para],x1=a.x+a.w/2,y1=a.y,x2=b.x+b.w/2,y2=b.y,d=`M${x1} ${y1}Q${(x1+x2)/2} ${(y1+y2)/2+Math.hypot(x2-x1,y2-y1)*.12} ${x2} ${y2}`;
 for(const c of ['fio','alvo']){const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);p.setAttribute('class',c);p.dataset.f=i;if(c=='fio')p.style.stroke=sel==chave(f)||sel==f.de||sel==f.para?'#e7bd48':f.cor||'#c83b32';S.append(p)}})}
function marcar(k){sel=k;for(const id in els)els[id].classList.toggle('sel',id==k);fios()}
function abrir(chave,titulo,corpo){marcar(chave);A.hidden=false;const D=$('#detalhe');D.innerHTML='<h2></h2><p></p><label>A tua nota privada<textarea></textarea></label><p><small></small></p>';
 D.querySelector('h2').textContent=titulo;D.querySelector('p').textContent=corpo;const t=D.querySelector('textarea'),e=D.querySelector('small'),cap=MAPA.id,k=cap+' '+chave;let espera_;
 t.maxLength=4000;t.value=NOTAS[k]||'';
 t.oninput=()=>{NOTAS[k]=t.value;e.textContent='A guardar…';clearTimeout(espera_);espera_=setTimeout(async()=>{const{error}=await sb.from('journey_map_notes').upsert({user_id:eu.id,chapter_id:cap,item_key:chave,body:t.value});e.textContent=error?'Não foi possível guardar.':'Guardada na tua conta.'},600)}}
function extra(o){const D=$('#detalhe'),ref=D.querySelector('label'),novo=(tag,txt)=>{const n=document.createElement(tag);if(txt)n.textContent=txt;D.insertBefore(n,ref);return n};
 const link=(u,t)=>{const a=novo('a',t);a.href=u;a.target='_blank';a.rel='noopener';a.style.cssText='color:#e7bd48;display:block;margin:8px 0'};
 if(o.tipo=='foto'){const f=novo('div');f.innerHTML=boneco;if(o.img)f.firstChild.replaceWith(imagem(o));f.firstChild.style.width='100%'}
 if(o.fonte)novo('p','Fonte: '+o.fonte);
 if(o.url){const id=video(o.url);if(o.tipo=='video'&&id){if(!/claude/.test(location.hostname)){const q=novo('iframe');q.src=id;q.title=o.t;q.allowFullscreen=true;q.style.cssText='width:100%;aspect-ratio:16/9;border:0'}link(o.url,'Abrir o vídeo')}else link(o.url,'Consultar a referência')}
 const l=MAPA.fios.filter(f=>f.de==o.id||f.para==o.id);if(l.length)novo('h3','Ligado a');
 for(const f of l){const n=por[f.de==o.id?f.para:f.de],b=novo('button',n.t+': '+f.tipo);b.style.cssText='display:block;width:100%;height:auto;padding:8px;margin-bottom:6px;text-align:left';b.onclick=()=>{ir(n);abrirPeca(n)}}}
function video(u){try{const x=new URL(u),h=x.hostname.replace('www.','');if(x.protocol!='https:')return;let id;
 if(h=='youtu.be')id=x.pathname.slice(1);if(h=='youtube.com')id=x.searchParams.get('v');if(/^[\w-]{11}$/.test(id))return'https://www.youtube-nocookie.com/embed/'+id;
 id=x.pathname.slice(1);if(h=='vimeo.com'&&/^\d+$/.test(id))return'https://player.vimeo.com/video/'+id}catch{}}
function imagem(o){const i=new Image();i.src=URLS[o.img]||'';i.alt=o.t;i.draggable=false;i.style.cssText='display:block;width:100%;margin-bottom:8px';return i}
function ir(o){px=Q.clientWidth/2-(o.x+o.w/2)*z;py=Q.clientHeight/3-(o.y+60)*z;ver()}
const chave=f=>'l:'+f.de+'>'+f.para;
let abrirPeca=o=>{abrir(o.id,o.t,[o.p,o.d].filter(Boolean).join(' '));extra(o)};
let abrirFio=i=>{const f=MAPA.fios[i];abrir(chave(f),f.tipo,`${por[f.de].t} e ${por[f.para].t}. ${f.explicacao||''}`)};
function montar(){for(const id in els){els[id].remove();delete els[id];delete por[id]}sel=null;
for(const p of MAPA.pecas){por[p.id]={...p};const e=els[p.id]=document.createElement('article'),o=por[p.id];e.className='peca '+p.tipo;e.tabIndex=0;e.dataset.id=p.id;
 e.innerHTML=(p.tipo=='foto'?(p.img?'':boneco):p.tipo=='video'?'<div class="ecra"></div>':'')+'<h2></h2><p></p>';e.querySelector('h2').textContent=p.t;e.querySelector('p').textContent=p.p||'';if(p.tipo=='foto'&&p.img)e.prepend(imagem(p));
 e.style.cssText=`left:${p.x}px;top:${p.y}px;width:${p.w}px;rotate:${p.r||0}deg`;M.append(e);
 e.onkeydown=ev=>{const v={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[ev.key];if(ev.key=='Enter')abrirPeca(o);else if(v){mover(o,o.x+v[0],o.y+v[1])}else return;ev.preventDefault();ev.stopPropagation()}}
}
function mover(o,x,y){o.x=Math.max(0,Math.min(1400-o.w,x));o.y=Math.max(10,Math.min(780,y));els[o.id].style.left=o.x+'px';els[o.id].style.top=o.y+'px';fios()}
const dedos=new Map();let g,espera;
Q.onpointerdown=e=>{if(e.target.closest('nav'))return;Q.setPointerCapture(e.pointerId);dedos.set(e.pointerId,e);clearTimeout(espera);
 if(dedos.size>1){if(g?.id)els[g.id].classList.remove('elevada');g={pinca:1};return}
 const el=e.target.closest('.peca'),o=el&&por[el.dataset.id];
 g={id:o?.id,f:e.target.dataset?.f,x:e.clientX,y:e.clientY,ox:o?.x,oy:o?.y,px,py,mexeu:false,arrasta:o&&e.pointerType=='mouse'};
 if(o&&!g.arrasta)espera=setTimeout(()=>{g.arrasta=true;el.classList.add('elevada')},350)};
Q.onpointermove=e=>{const a=dedos.get(e.pointerId);if(!a)return;
 if(dedos.size==2){const antes=[...dedos.values()];dedos.set(e.pointerId,e);const d=[...dedos.values()],dist=v=>Math.hypot(v[0].clientX-v[1].clientX,v[0].clientY-v[1].clientY);
  px+=(e.clientX-a.clientX)/2;py+=(e.clientY-a.clientY)/2;const r=Q.getBoundingClientRect();zoom(dist(d)/(dist(antes)||1),(d[0].clientX+d[1].clientX)/2-r.left,(d[0].clientY+d[1].clientY)/2-r.top);return}
 dedos.set(e.pointerId,e);if(g.pinca)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.mexeu&&Math.hypot(dx,dy)<6)return;g.mexeu=true;
 if(g.arrasta){els[g.id].classList.add('elevada');mover(por[g.id],g.ox+dx/z,g.oy+dy/z)}else{clearTimeout(espera);px=g.px+dx;py=g.py+dy;ver()}};
Q.onpointerup=Q.onpointercancel=e=>{if(!dedos.delete(e.pointerId))return;clearTimeout(espera);if(g.id)els[g.id].classList.remove('elevada');
 if(e.type=='pointerup'&&!g.mexeu&&!g.pinca){if(g.id){if(!(g.arrasta&&e.pointerType!='mouse'))abrirPeca(por[g.id])}else if(g.f!=null)abrirFio(+g.f)}};
Q.addEventListener('wheel',e=>{e.preventDefault();const r=Q.getBoundingClientRect();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),e.clientX-r.left,e.clientY-r.top)},{passive:false});
Q.onkeydown=e=>{const v={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[e.key];if(v){px+=v[0];py+=v[1];ver()}else if(e.key=='+')zoom(1.2);else if(e.key=='-')zoom(1/1.2)};
onkeydown=e=>{if(e.key=='Escape')$('#fechar').click()};
$('#mais').onclick=()=>zoom(1.25);$('#menos').onclick=()=>zoom(.8);$('#centrar').onclick=centrar;
$('#repor').onclick=()=>{for(const p of MAPA.pecas)mover(por[p.id],p.x,p.y);centrar()};
$('#fechar').onclick=()=>{A.hidden=true;marcar()};
$('#lista').onclick=()=>{A.hidden=false;const D=$('#detalhe');D.innerHTML='<h2>Elementos e ligações</h2><ul></ul>';
 const item=(t,fn)=>{const li=document.createElement('li'),b=document.createElement('button');b.textContent=t;b.onclick=fn;li.append(b);D.lastChild.append(li)};
 MAPA.pecas.filter(p=>p.tipo!='segredo').forEach(p=>item(p.t,()=>abrirPeca(por[p.id])));MAPA.fios.forEach((f,i)=>item(`${por[f.de].t} e ${por[f.para].t}: ${f.tipo}`,()=>abrirFio(i)))};
const $n=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!==undefined)n.textContent=x;return n};
let DOC={versao:2,quadros:[]};
let at=0,adm=false,lupa,copia,hist=[];
const rot=$n('div','rotulo');M.append(rot);
const parede=$n('section');parede.id='parede';document.body.append(parede);
let fila=Promise.resolve();
function guardar(){for(const q of DOC.quadros){const s=JSON.stringify({pecas:q.pecas,fios:q.fios});if(GUARDADO[q.id]===s)continue;GUARDADO[q.id]=s;
 fila=fila.then(async()=>{const{error}=await sb.from('journey_map_drafts').upsert({chapter_id:q.id,data:JSON.parse(s)});if(error){delete GUARDADO[q.id];alerta('O rascunho não foi guardado. Verifica a ligação e volta a alterar.')}})}}
async function publicar(){guardar();await fila;const q=MAPA;if(GUARDADO[q.id]===undefined)return;if(!confirm('Publicar o mapa deste capítulo para os membros?'))return;
 const{error}=await sb.from('journey_map_published').upsert({chapter_id:q.id,data:{pecas:q.pecas,fios:q.fios}});alerta(error?'Não foi possível publicar.':'Publicado.')}
function alerta(t){A.hidden=false;$('#detalhe').prepend($n('p','aviso',t))}
function semLupa(){lupa?.remove();lupa=null;$('#lupa').setAttribute('aria-pressed',false)}
function abrirQuadro(i,manter){at=i;MAPA=DOC.quadros[i];semLupa();montar();fios();if(!manter)centrar();parede.hidden=true;
 $('header span').textContent=`Capítulo ${MAPA.num}: ${MAPA.titulo}`;rot.innerHTML='';rot.append($n('b','',MAPA.num),$n('span','',MAPA.titulo))}
function mostrarParede(){semLupa();A.hidden=true;parede.hidden=false;parede.innerHTML='';parede.append($n('h1','','O Mapa do Criador'),$n('p','','Escolhe um quadro e procura o que não está à vista.'));
 const g=$n('div','grelha');DOC.quadros.forEach((q,i)=>{const b=$n('button','mini');b.append($n('b','',q.num),$n('span','',q.titulo));b.onclick=()=>!souAdmin&&!q.pecas.length?location.href='/jornada/?mapa='+encodeURIComponent(q.id):abrirQuadro(i);g.append(b)});parede.append(g);
 const x=$n('button','','Voltar à Jornada');x.onclick=()=>location.href='/jornada/';parede.append(x)}
function muda(fn,ir_=at){hist.push(JSON.stringify(DOC));if(hist.length>20)hist.shift();fn();guardar();abrirQuadro(Math.min(ir_,DOC.quadros.length-1),ir_==at)}
function form(titulo){A.hidden=false;const D=$('#detalhe');D.innerHTML='';D.append($n('h2','',titulo));
 const bt=(t,fn)=>{const b=$n('button','',t);b.onclick=fn;D.append(b,' ');return b};
 const campo=(t,v,fn,tipo='input')=>{const l=$n('label','',t),i=document.createElement(tipo);if(tipo=='input')i.type=typeof v=='number'?'number':'text';i.value=v??'';i.onchange=()=>fn(i.type=='number'?+i.value:i.value);l.append(i);D.append(l);return i};
 return{D,bt,campo}}
function foto(fn){const i=$n('input');i.type='file';i.accept='image/jpeg,image/png,image/webp';i.onchange=()=>{const f=i.files[0];if(!f||f.size>8e6)return alerta('Escolhe uma imagem até 8 MB.');const m=new Image();m.onload=()=>{const k=Math.min(1,700/Math.max(m.width,m.height)),c=$n('canvas');c.width=m.width*k;c.height=m.height*k;c.getContext('2d').drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(m.src);c.toBlob(async b=>{const path=MAPA.id+'/'+crypto.randomUUID()+'.jpg',{error}=await sb.storage.from('mapa').upload(path,b,{contentType:'image/jpeg'});if(error)return alerta('Não foi possível enviar a imagem.');await assinar(['sb:'+path]);fn('sb:'+path)},'image/jpeg',.8)};m.src=URL.createObjectURL(f)};i.click()}
function nova(tipo,extra={}){const p={id:'p'+Date.now().toString(36),tipo,x:Math.round(Math.max(0,Math.min(1150,(Q.clientWidth/2-px)/z-110))),y:Math.round(Math.max(120,Math.min(700,(Q.clientHeight/2-py)/z-60))),w:220,r:Math.round(Math.random()*4-2),t:tipo=='segredo'?'Segredo':'Sem título',p:'',...extra};muda(()=>MAPA.pecas.push(p));editar(p.id)}
function painel(){if(!souAdmin)return;adm=true;document.body.classList.add('adm');const{D,bt,campo}=form('Oficina');
 bt('Cartão',()=>nova('cartao'));bt('Fotografia',()=>foto(img=>nova('foto',{img})));bt('Documento',()=>nova('documento'));bt('Vídeo',()=>nova('video'));bt('Segredo da lupa',()=>nova('segredo'));
 bt('Publicar',publicar);
 bt('Desfazer',()=>{if(!hist.length)return;DOC=JSON.parse(hist.pop());guardar();abrirQuadro(Math.min(at,DOC.quadros.length-1),true);painel()});bt('Código',codigo);
 bt('Ver como membro',()=>{adm=false;document.body.classList.remove('adm');A.hidden=true;marcar()})}
function editar(id){const p=MAPA.pecas.find(x=>x.id==id);if(!p)return;marcar(id);const{bt,campo}=form('Editar');const s=(k,v)=>{muda(()=>p[k]=v);editar(id)};
 campo('Título',p.t,v=>s('t',v));campo('Texto',p.p,v=>s('p',v),'textarea');
 if(p.tipo!='segredo'){campo('Detalhes',p.d,v=>s('d',v),'textarea');campo('Fonte',p.fonte,v=>s('fonte',v));campo('Ligação (https)',p.url,v=>{if(v&&!v.startsWith('https://'))return alerta('A ligação tem de começar por https://');muda(()=>{v?p.url=v:delete p.url});editar(id)});campo('Largura',p.w,v=>s('w',Math.max(100,Math.min(500,v||220))));
  if(p.tipo=='foto')bt('Substituir imagem',()=>foto(v=>s('img',v)));
  const sel_=campo('Ligar com um fio a',' ',v=>{if(v){muda(()=>MAPA.fios.push({de:id,para:v,tipo:'Ligação',explicacao:''}));editarFio(MAPA.fios.length-1)}},'select');
  sel_.append(new Option('Escolhe…',''),...MAPA.pecas.filter(x=>x.id!=id&&x.tipo!='segredo').map(x=>new Option(x.t,x.id)));sel_.value=''}
 bt('Eliminar',()=>{muda(()=>{MAPA.pecas=MAPA.pecas.filter(x=>x!=p);MAPA.fios=MAPA.fios.filter(f=>f.de!=id&&f.para!=id)});painel()});bt('Oficina',painel)}
function editarFio(i){const f=MAPA.fios[i],{bt,campo}=form('Fio'),s=(k,v)=>{muda(()=>f[k]=v);editarFio(i)};
 campo('Relação',f.tipo,v=>s('tipo',v));campo('Explicação',f.explicacao,v=>s('explicacao',v),'textarea');campo('Cor',f.cor||'#c83b32',v=>s('cor',v)).type='color';
 bt('Eliminar fio',()=>{muda(()=>MAPA.fios.splice(i,1));painel()});bt('Oficina',painel)}
const verP=abrirPeca,verF=abrirFio;abrirPeca=o=>adm?editar(o.id):verP(o);abrirFio=i=>adm?editarFio(i):verF(i);
function codigo(){const{D,bt}=form('Código do mapa'),t=$n('textarea');t.value=JSON.stringify(DOC,null,1);t.style.minHeight='300px';D.append(t);
 bt('Validar e aplicar',()=>{let m;try{m=JSON.parse(t.value)}catch(e){return alerta('JSON inválido: '+e.message)}
  const qs=m?.quadros;if(!Array.isArray(qs)||qs.length!=DOC.quadros.length||qs.some((q,i)=>q?.id!=DOC.quadros[i].id))return alerta('Mantém os mesmos capítulos, pela mesma ordem e com os mesmos "id".');
  for(const q of qs){const erro=validar(q);if(erro)return alerta(`Capítulo ${q.num}: ${erro}`);const c=DOC.quadros.find(x=>x.id==q.id);q.num=c.num;q.titulo=c.titulo}
  const n=qs.reduce((s,q)=>s+q.pecas.length,0);muda(()=>DOC={versao:2,quadros:qs});codigo();alerta(`Aplicado: ${qs.length} capítulos, ${n} peças.`)});bt('Oficina',painel)}
const down=Q.onpointerdown,move=Q.onpointermove,up=Q.onpointerup;
function foco(e){const r=Q.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top-(e.pointerType=='touch'?120:0),R=110,k=Math.max(1.3,z*2.2);
 lupa.style.left=r.left+x-R+'px';lupa.style.top=r.top+y-R+'px';copia.style.transform=`translate(${R-(x-px)/z*k}px,${R-(y-py)/z*k}px) scale(${k})`}
$('#lupa').onclick=()=>{if(lupa)return semLupa();A.hidden=true;lupa=$n('div','lupa');copia=M.cloneNode(true);copia.removeAttribute('id');lupa.append(copia);document.body.append(lupa);$('#lupa').setAttribute('aria-pressed',true);const r=Q.getBoundingClientRect();foco({clientX:r.width/2,clientY:r.height/2})};
Q.onpointerdown=e=>{if(lupa&&!e.target.closest('nav')){Q.setPointerCapture(e.pointerId);return foco(e)}down(e)};
Q.onpointermove=e=>{if(lupa){if(e.pointerType=='mouse'||e.buttons)foco(e);return}move(e)};
Q.onpointerup=Q.onpointercancel=e=>{up(e);if(adm){const mud=MAPA.pecas.filter(p=>por[p.id]&&(p.x!=por[p.id].x||p.y!=por[p.id].y));if(mud.length){hist.push(JSON.stringify(DOC));mud.forEach(p=>{p.x=Math.round(por[p.id].x);p.y=Math.round(por[p.id].y)});guardar()}}};
$('#caps').onclick=mostrarParede;$('#admin').onclick=painel;
addEventListener('resize',()=>{semLupa();centrar()});

async function assinar(refs){const p=refs.filter(x=>x?.startsWith('sb:')&&!URLS[x]).map(x=>x.slice(3));if(!p.length)return;const{data}=await sb.storage.from('mapa').createSignedUrls(p,21600);(data||[]).forEach(d=>{if(d.signedUrl)URLS['sb:'+d.path]=d.signedUrl})}
async function comentarios(){const cap=MAPA.id;marcar();A.hidden=false;const D=$('#detalhe');D.innerHTML='';D.append($n('h2','','Comentários'));
 const{data,error}=await sb.from('journey_map_comments').select('id,user_id,author_name,body,hidden').eq('chapter_id',cap).order('created_at').limit(200);
 if(cap!==MAPA.id)return;if(error)return alerta('Não foi possível carregar os comentários.');
 for(const c of data){const d=$n('div');d.append($n('b','',c.author_name+(c.hidden?' (oculto)':'')),$n('p','',c.body));
  const bt=(t,fn)=>{const b=$n('button','',t);b.onclick=async()=>{const{error}=await fn();error?alerta('Não foi possível.'):comentarios()};d.append(b,' ')};
  if(souAdmin)bt(c.hidden?'Mostrar':'Ocultar',()=>sb.from('journey_map_comments').update({hidden:!c.hidden}).eq('id',c.id));
  if(c.user_id==eu.id)bt('Apagar',()=>sb.from('journey_map_comments').delete().eq('id',c.id));D.append(d)}
 if(!data.length)D.append($n('p','','Ainda não há comentários.'));
 const l=$n('label','','O teu comentário'),t=$n('textarea'),b=$n('button','','Publicar comentário');t.maxLength=2000;l.append(t);
 b.onclick=async()=>{if(!t.value.trim())return;b.disabled=true;const{error}=await sb.from('journey_map_comments').insert({chapter_id:cap,body:t.value.trim()});if(error){b.disabled=false;return alerta('Não foi possível publicar.')}comentarios()};D.append(l,b)}
$('#comentar').onclick=comentarios;
function parar(t){document.body.innerHTML='';const s=document.createElement('p');s.style.cssText='padding:40px;text-align:center';s.textContent=t+' ';const a=document.createElement('a');a.href='/jornada/';a.textContent='Ir para a Jornada';a.style.color='#e7bd48';s.append(a);document.body.append(s)}
(async()=>{try{
 sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{storage:window.sessionStorage}});
 const{data:{session}}=await sb.auth.getSession();if(!session)return parar('Entra primeiro na tua conta.');eu=session.user;
 souAdmin=(await sb.rpc('is_admin')).data===true;$('#admin').hidden=!souAdmin;
 const ler=async q=>{const{data,error}=await q;if(error)throw error;return data};
 const[caps,mapas,notas]=await Promise.all([
  ler(sb.from('journey_chapters').select('id,title,published').order('season').order('sort')),
  ler(sb.from(souAdmin?'journey_map_drafts':'journey_map_published').select('chapter_id,data')),
  ler(sb.from('journey_map_notes').select('chapter_id,item_key,body').eq('user_id',eu.id))]);
 notas.forEach(n=>NOTAS[n.chapter_id+' '+n.item_key]=n.body);
 DOC.quadros=caps.filter(c=>souAdmin||c.published).map((c,i)=>{const m=mapas.find(x=>x.chapter_id===c.id)?.data;return{id:c.id,num:i+1,titulo:c.title,pecas:m?.pecas||[],fios:m?.fios||[]}});
 DOC.quadros.forEach(q=>GUARDADO[q.id]=JSON.stringify({pecas:q.pecas,fios:q.fios}));
 const pedido=new URLSearchParams(location.search).get('c'),i=DOC.quadros.findIndex(q=>q.id===pedido);
 // sem quadro publicado, o membro continua a ver o mapa antigo do capítulo
 if(!souAdmin&&i>=0&&!DOC.quadros[i].pecas.length)return location.replace('/jornada/?mapa='+encodeURIComponent(pedido));
 if(!DOC.quadros.length)return parar('Ainda não há capítulos disponíveis para esta conta.');
 await assinar(DOC.quadros.flatMap(q=>q.pecas.map(p=>p.img)));
 abrirQuadro(Math.max(0,i));if(i<0)mostrarParede();
}catch(e){console.error(e);parar('Não foi possível abrir o mapa.')}})();
