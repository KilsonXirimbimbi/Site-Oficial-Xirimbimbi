// Vídeos dos desafios: guarda só a ligação; o vídeo toca a partir da rede de origem.
window.XiriLerVideo = u => { let m;
  if ((m = /(?:youtu\.be\/|youtube\.com\/(?:shorts\/|live\/|watch\?(?:[^#]*&)?v=))([\w-]{11})/.exec(u))) return { rede: 'YouTube', src: 'https://www.youtube.com/embed/' + m[1], capa: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg' };
  if ((m = /tiktok\.com\/.*video\/(\d+)/.exec(u))) return { rede: 'TikTok', src: 'https://www.tiktok.com/embed/v2/' + m[1] };
  if ((m = /instagram\.com\/(?:reel|p)\/([\w-]+)/.exec(u))) return { rede: 'Instagram', src: 'https://www.instagram.com/reel/' + m[1] + '/embed' };
};
window.XiriVideos = (box, uid, meu, soForm, aoJuntar) => {
  const sb = window.XiriSB, el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const ler = window.XiriLerVideo;
  let quantos = 4, lista = [];
  const grelha = el('div', 'vd'), mais = el('button', 'action', 'Ver mais'), aviso = el('p'); mais.type = 'button';
  const desenhar = () => { grelha.textContent = ''; mais.hidden = lista.length <= quantos;
    lista.slice(0, quantos).forEach(v => { const i = ler(v.url); if (!i) return; const c = el('div', 'vd-um'), b = el('button', 'vd-play', i.capa ? '▶︎' : '▶︎ ' + i.rede); b.type = 'button'; if (i.capa) b.style.backgroundImage = 'url(' + i.capa + ')';
      b.onclick = () => { const f = el('iframe'); f.src = i.src; f.allow = 'autoplay; encrypted-media; fullscreen'; f.title = 'Vídeo'; b.replaceWith(f); }; c.append(b);
      if (meu) { const x = el('button', 'vd-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Retirar vídeo'); x.onclick = async () => { if (!confirm('Retirar este vídeo do perfil?')) return; const r = await sb.from('perfis_videos').delete().eq('id', v.id); if (!r.error) carregar(); }; c.append(x); }
      grelha.append(c); });
  };
  mais.onclick = () => { quantos += 4; desenhar(); };
  async function carregar() { const r = await sb.from('perfis_videos').select('id,url').eq('user_id', uid).order('criado', { ascending: false }); if (r.error) return void (aviso.textContent = 'Vídeos indisponíveis de momento.'); lista = r.data; aviso.textContent = !lista.length && meu ? 'Ainda não tens vídeos.' : ''; desenhar(); }
  if (meu) { const f = el('form', 'vd-novo'), i = el('input'), o = el('button', 'action primary', 'Juntar'); i.type = 'url'; i.placeholder = 'Ligação do YouTube, TikTok ou Instagram'; i.required = true; const h = el('input'); h.placeholder = 'Hashtags (opcional)'; h.maxLength = 200; f.append(i, h, o);
    f.onsubmit = async e => { e.preventDefault(); const url = i.value.trim(); if (!ler(url)) return void (aviso.textContent = 'Usa a ligação completa do vídeo.'); const r = await sb.from('perfis_videos').insert({ url, legenda: h.value.trim() }); if (r.error) return void (aviso.textContent = 'Não foi possível juntar.'); i.value = h.value = ''; if (aoJuntar) return aoJuntar(); carregar(); };
    box.append(f); }
  if (soForm) return void box.append(aviso);
  box.append(aviso, grelha, mais); carregar();
};
