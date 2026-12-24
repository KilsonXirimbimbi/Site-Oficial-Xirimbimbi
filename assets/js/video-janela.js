// Abre os vídeos numa janela na própria página, no telefone e no PC.
(()=>{const m=document.getElementById('video-modal');if(!m)return;
const v=m.querySelector('video'),f=m.querySelector('iframe');
const fechar=()=>{m.classList.remove('open');v.pause();v.removeAttribute('src');v.load();f.src='about:blank';document.body.style.overflow='';};
document.addEventListener('click',e=>{
 if(m.classList.contains('open')&&(e.target===m||e.target.closest('#video-modal [data-modal-close]'))){e.preventDefault();e.stopImmediatePropagation();fechar();return;}
 const b=e.target.closest('.vid');if(!b)return;
 const src=b.dataset.src,ig=(b.dataset.ig||'').match(/instagram\.com\/(reel|p|tv)\/([\w-]+)/);
 if(!src&&!ig)return;
 e.preventDefault();e.stopImmediatePropagation();
 v.hidden=!src;f.hidden=!!src;
 if(src){v.src=src;v.play().catch(()=>{});}else f.src='https://www.instagram.com/'+ig[1]+'/'+ig[2]+'/embed/';
 let l=m.querySelector('.ig-abrir');if(!l){l=document.createElement('a');l.className='btn ig-abrir';l.target='_blank';l.rel='noopener';l.textContent='Abrir no Instagram';m.querySelector('.dialog').append(l);}l.hidden=!!src;if(!src)l.href=b.dataset.ig;
 m.classList.add('open');document.body.style.overflow='hidden';
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.classList.contains('open'))fechar();});})();
