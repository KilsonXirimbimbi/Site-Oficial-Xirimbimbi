// Utilitários comuns das páginas do CLUBI.
window.Clubi = (() => {
  const cfg = window.SITE_CONFIG || {};
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const url = v => (/^https?:\/\//i.test(String(v || '')) || /^\/[^/]/.test(String(v || '')) ? esc(v) : '');
  const paras = t => String(t || '').split(/\n{2,}/).map(x => x.trim()).filter(Boolean).map(x => '<p>' + esc(x).replace(/\n/g, '<br>').replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`) + '</p>').join('');
  const linhas = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean);
  // Leitor de áudio dentro do site.
  function ouvir(u) {
    if (!url(u)) return '';
    const quadro = (src, h) => `<iframe class="c-leitor" src="${esc(src)}" height="${h}" loading="lazy" allow="autoplay; encrypted-media" title="Ouvir"></iframe>`;
    let m;
    if ((m = u.match(/open\.spotify\.com\/(?:intl-\w+\/)?(episode|show)\/(\w+)/))) return quadro(`https://open.spotify.com/embed/${m[1]}/${m[2]}`, 152);
    if ((m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/))([\w-]{11})/))) return quadro('https://www.youtube-nocookie.com/embed/' + m[1], 200);
    if (/^https:\/\/soundcloud\.com\//.test(u)) return quadro('https://w.soundcloud.com/player/?url=' + encodeURIComponent(u), 120);
    if (/\.(mp3|m4a|aac|ogg|wav)(\?|$)/i.test(u)) return `<audio class="c-leitor" controls preload="none" src="${url(u)}"></audio>`;
    return `<a href="${url(u)}" target="_blank" rel="noopener">Ouvir</a>`;
  }
  // Leitura pública (sem sessão): a base de dados decide o que um visitante pode ver.
  async function publico(caminho, corpo) {
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) return null;
    try {
      const r = await fetch(`${cfg.SUPABASE_URL}/rest/v1/${caminho}`, { method: corpo ? 'POST' : 'GET', headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + cfg.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' }, body: corpo && JSON.stringify(corpo) });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  }
  // Mesmo armazenamento da área da Jornada: quem já entrou não volta a escrever a palavra-passe.
  const cliente = () => window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  return { cfg, esc, url, paras, linhas, publico, cliente, ouvir };
})();
