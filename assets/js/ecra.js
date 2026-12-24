/* Imagens e mapa em ecrã inteiro: deslizar, ampliar (dois dedos, duplo toque, roda) e fechar puxando para baixo. */
(()=>{
const FORA='a,button,summary,label,header,nav,.hero,.footer,.portfolio-card,.brand,.me,dialog';
const serve=i=>i.tagName==='IMG'&&(!!i.closest('.map-full-image')||(!i.closest(FORA)&&i.naturalWidth>=300&&i.clientWidth>=120));
const css=document.createElement('style');css.textContent=`
.map-full-image img{cursor:zoom-in}
.ecra{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#0d0704f7;overflow:hidden}
.ecra::backdrop{background:#000c;backdrop-filter:blur(12px)}
.ecra-fita{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior:contain}
.ecra-fita>div{flex:0 0 100%;height:100%;display:grid;grid-template:100%/100%;place-items:center;scroll-snap-align:center;scroll-snap-stop:always;overflow:hidden;touch-action:pan-x}
.ecra-fita img{max-width:100%;max-height:100%;min-width:0;min-height:0;user-select:none;-webkit-user-drag:none}
.ecra button{position:absolute;width:44px;height:44px;border:0;border-radius:50%;background:#ffffff2b;color:#fff;font-size:1.5rem;cursor:pointer;backdrop-filter:blur(8px)}
.ecra .x{top:calc(12px + env(safe-area-inset-top,0px));right:14px}.ecra .ant,.ecra .seg{top:calc(50% - 22px)}.ecra .ant{left:14px}.ecra .seg{right:14px}
@media(hover:none){.ecra .ant,.ecra .seg{display:none}}`;
document.head.append(css);
function abrir(alvo){
 const zona=alvo.closest('main,#content')||document.body,lista=[...zona.querySelectorAll('img')].filter(serve);
 const d=document.createElement('dialog');d.className='ecra';const fita=document.createElement('div');fita.className='ecra-fita';d.append(fita);
 let s=1,x=0,y=0,toque=0;const P=new Map();let ini=null;
 const n=()=>Math.round(fita.scrollLeft/fita.clientWidth);
 const ir=k=>fita.scrollTo({left:k*fita.clientWidth,behavior:'smooth'});
 const pinta=img=>{if(s<=1){s=1;x=y=0;}img.style.transform=`translate(${x}px,${y}px) scale(${s})`;img.parentNode.style.touchAction=s>1?'none':'pan-x';};
 lista.forEach(o=>{const c=document.createElement('div'),i=new Image();i.src=o.currentSrc||o.src;i.alt=o.alt;i.draggable=false;c.append(i);fita.append(c);
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,e);ini=e;
   if(Date.now()-toque<300&&P.size===1){s=s>1?1:2.5;pinta(i);}toque=Date.now();};
  c.onpointermove=e=>{const a=P.get(e.pointerId);if(!a)return;const b=[...P.values()].find(q=>q.pointerId!==e.pointerId);
   if(b){const h=q=>Math.hypot(q.clientX-b.clientX,q.clientY-b.clientY);s=Math.min(5,s*h(e)/(h(a)||1));pinta(i);}
   else if(s>1){x+=e.clientX-a.clientX;y+=e.clientY-a.clientY;pinta(i);}P.set(e.pointerId,e);};
  c.onpointerup=e=>{P.delete(e.pointerId);if(!ini||s>1||P.size)return;const dx=e.clientX-ini.clientX,dy=e.clientY-ini.clientY;
   if(dy>90&&dy>Math.abs(dx))fechar();else if(e.pointerType==='mouse'&&Math.abs(dx)>60)ir(n()+(dx<0?1:-1));};
  c.onpointercancel=e=>P.delete(e.pointerId);
  c.onwheel=e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return;e.preventDefault();s=Math.min(5,s-e.deltaY/300);pinta(i);};
 });
 const botao=(cls,t,nome,f)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=t;b.setAttribute('aria-label',nome);b.onclick=f;d.append(b);};
 const fechar=()=>{d.close();d.remove();document.documentElement.style.overflow='';};
 botao('x','×','Fechar',fechar);
 if(lista.length>1){botao('ant','‹','Anterior',()=>ir(n()-1));botao('seg','›','Seguinte',()=>ir(n()+1));}
 d.oncancel=e=>{e.preventDefault();fechar();};
 d.onkeydown=e=>{e.stopPropagation();if(e.key==='ArrowLeft')ir(n()-1);if(e.key==='ArrowRight')ir(n()+1);};
 document.body.append(d);document.documentElement.style.overflow='hidden';d.showModal();
 fita.scrollLeft=lista.indexOf(alvo)*fita.clientWidth;
}
document.addEventListener('click',e=>{if(serve(e.target)){e.preventDefault();abrir(e.target);}});
})();
