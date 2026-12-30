// Vídeos dos desafios: guarda só a ligação; o vídeo toca a partir da rede de origem.
window.XiriLerVideo = u => { let m;
  if ((m = /(?:youtu\.be\/|youtube\.com\/(?:shorts\/|live\/|watch\?(?:[^#]*&)?v=))([\w-]{11})/.exec(u))) return { rede: 'YouTube', src: 'https://www.youtube.com/embed/' + m[1], capa: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg' };
  if ((m = /tiktok\.com\/.*video\/(\d+)/.exec(u))) return { rede: 'TikTok', src: 'https://www.tiktok.com/embed/v2/' + m[1] };
  if ((m = /instagram\.com\/(?:reel|p)\/([\w-]+)/.exec(u))) return { rede: 'Instagram', src: 'https://www.instagram.com/reel/' + m[1] + '/embed' };
};
// Miniatura própria: a imagem é reduzida no telemóvel antes de guardar.
window.XiriCapa = async file => {
  const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), e = Math.min(1, 480 / Math.max(b.width, b.height));
  const c = document.createElement('canvas'); c.width = Math.round(b.width * e); c.height = Math.round(b.height * e); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  for (const q of [.8, .65, .5, .35]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 120000) return d; }
  throw new Error('imagem');
};
// Capas guardadas dos vídeos pedidos. Sem o SQL fase-39 devolve vazio e tudo fica como estava.
window.XiriCapas = async ids => ids.length ? Object.fromEntries(((await window.XiriSB.from('perfis_videos').select('id,capa').in('id', ids)).data || []).filter(x => /^data:image\/jpeg;base64,[\w+/=]+$/.test(x.capa || '')).map(x => [x.id, x.capa])) : {};
// Todo o vídeo tem pré-visualização: a capa escolhida (se houver), a automática ou, em último caso, o leitor oficial.
window.XiriPrevias = async lista => {
  const capas = await window.XiriCapas(lista.map(x => x.v.id)).catch(() => ({}));
  lista.forEach(({ v, b, i }) => {
    const fundo = u => { b.style.backgroundImage = 'url("' + u + '")'; b.style.backgroundSize = 'cover'; };
    if (capas[v.id]) return fundo(capas[v.id]);
    if (i.capa) return;
    const url = '/api/capa?u=' + encodeURIComponent(v.url), teste = new Image();
    teste.onload = () => fundo(url);
    teste.onerror = () => { if (!b.isConnected) return; const f = document.createElement('iframe'); f.className = b.classList.contains('largo') ? 'largo' : ''; f.loading = 'lazy'; f.src = i.src; f.title = 'Vídeo'; f.allow = 'encrypted-media; fullscreen'; b.replaceWith(f); };
    teste.src = url;
  });
};
window.XiriVideos = (box, uid, meu, soForm, aoJuntar) => {
  const sb = window.XiriSB, el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const ler = window.XiriLerVideo;
  let quantos = 4, lista = [];
  const grelha = el('div', 'vd'), mais = el('button', 'action', 'Ver mais'), aviso = el('p'); mais.type = 'button';
  const desenhar = () => { grelha.textContent = ''; mais.hidden = lista.length <= quantos;
    const previas = [];
    lista.slice(0, quantos).forEach(v => { const i = ler(v.url); if (!i) return; const c = el('div', 'vd-um'), b = el('button', 'vd-play', i.capa ? '▶︎' : '▶︎ ' + i.rede); b.type = 'button'; if (i.capa) b.style.backgroundImage = 'url(' + i.capa + ')'; previas.push({ v, b, i });
      b.onclick = () => { const f = el('iframe'); f.src = i.src; f.allow = 'autoplay; encrypted-media; fullscreen'; f.title = 'Vídeo'; b.replaceWith(f); }; c.append(b);
      if (meu) { const x = el('button', 'vd-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Retirar vídeo'); x.onclick = async () => { if (!confirm('Retirar este vídeo do perfil?')) return; const r = await sb.from('perfis_videos').delete().eq('id', v.id); if (!r.error) carregar(); }; c.append(x);
        const m = el('label', 'vd-capa', 'Capa'), a = el('input'); a.type = 'file'; a.accept = 'image/*'; a.hidden = true; m.append(a); c.append(m);
        a.onchange = async () => { if (!a.files[0]) return; try { const r = await sb.from('perfis_videos').update({ capa: await window.XiriCapa(a.files[0]) }).eq('id', v.id); if (r.error) throw r.error; carregar(); } catch { aviso.textContent = 'Não foi possível guardar a capa.'; } }; }
      grelha.append(c); });
    window.XiriPrevias(previas);
  };
  mais.onclick = () => { quantos += 4; desenhar(); };
  async function carregar() { const r = await sb.from('perfis_videos').select('id,url').eq('user_id', uid).order('criado', { ascending: false }); if (r.error) return void (aviso.textContent = 'Vídeos indisponíveis de momento.'); lista = r.data; aviso.textContent = !lista.length && meu ? 'Ainda não tens vídeos.' : ''; desenhar(); }
  if (meu) { const f = el('form', 'vd-novo'), i = el('input'), o = el('button', 'action primary', 'Juntar'); i.type = 'url'; i.placeholder = 'Ligação do YouTube, TikTok ou Instagram'; i.required = true; const h = el('input'); h.placeholder = 'Hashtags (opcional)'; h.maxLength = 200;
    const m = el('details', 'vd-escolher'), a = el('input'); a.type = 'file'; a.accept = 'image/*'; m.append(el('summary', '', 'Escolher outra capa (não é preciso)'), a); f.append(i, h, m, o);
    f.onsubmit = async e => { e.preventDefault(); const url = i.value.trim(); if (!ler(url)) return void (aviso.textContent = 'Usa a ligação completa do vídeo.'); const novo = { url, legenda: h.value.trim() };
      if (a.files[0]) try { novo.capa = await window.XiriCapa(a.files[0]); } catch { return void (aviso.textContent = 'Essa imagem não abriu. Escolhe outra.'); }
      const r = await sb.from('perfis_videos').insert(novo); if (r.error) return void (aviso.textContent = 'Não foi possível juntar.'); i.value = h.value = a.value = ''; if (aoJuntar) return aoJuntar(); carregar(); };
    box.append(f); }
  if (soForm) return void box.append(aviso);
  box.append(aviso, grelha, mais); carregar();
};
