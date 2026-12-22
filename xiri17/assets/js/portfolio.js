(() => {
 'use strict';
 const host=document.getElementById('portfolio-dynamic'),cfg=window.SITE_CONFIG||{};
 if(!host||!window.supabase||!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY)return;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
 const gallery=document.getElementById('portfolio-gallery');
 const open=(item)=>{if(!gallery)return;document.getElementById('gallery-title').textContent=item.title||'Projecto';document.getElementById('gallery-description').textContent=item.description||'';const urls=[item.image_url,...(Array.isArray(item.gallery_images)?item.gallery_images:[])].filter((v,i,a)=>/^https:\/\//i.test(v||'')&&a.indexOf(v)===i);document.getElementById('gallery-images').innerHTML=urls.map((u,i)=>`<img src="${esc(u)}" alt="${esc(item.image_alt||item.title||'Imagem do projecto')} — ${i+1}" loading="lazy">`).join('')||'<p>Este projecto ainda não tem imagens.</p>';gallery.classList.add('open');document.body.classList.add('lock');};
 if(gallery){gallery.addEventListener('click',e=>{if(e.target===gallery||e.target.closest('[data-gallery-close]')){gallery.classList.remove('open');document.body.classList.remove('lock');}});document.addEventListener('keydown',e=>{if(e.key==='Escape'){gallery.classList.remove('open');document.body.classList.remove('lock');}});}
 sb.from('portfolio_items').select('*').eq('published',true).order('sort').order('created_at',{ascending:false}).then(({data,error})=>{if(error||!data?.length)return;host.innerHTML=data.map((x,i)=>`<button type="button" class="portfolio-card" data-portfolio-index="${i}"><div class="media-slot">${x.image_url?`<img src="${esc(x.image_url)}" alt="${esc(x.image_alt||x.title)}" loading="lazy">`:''}</div><h3>${esc(x.title)}</h3>${x.description?`<p>${esc(x.description)}</p>`:''}<span class="portfolio-open">Ver projecto</span></button>`).join('');host.querySelectorAll('[data-portfolio-index]').forEach(b=>b.addEventListener('click',()=>open(data[Number(b.dataset.portfolioIndex)])));});
})();
