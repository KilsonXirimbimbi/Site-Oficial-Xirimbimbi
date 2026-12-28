/* Episódios: prévia nos cartões e ecrã do episódio (vídeo, mapa com ecrã inteiro, notas). Usado por portal.js. */
(() => {
'use strict';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const botao = (t, c, f) => { const b = el('button', c, t); b.type = 'button'; b.onclick = f; return b; };
const yt = u => String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)?.[1] || '';
const vimeo = u => String(u || '').match(/vimeo\.com\/(\d+)/)?.[1] || '';
const ficheiro = u => /^https:\/\/[^\s"']+\.(mp4|webm)(\?|$)/i.test(String(u || ''));
const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches || !!navigator.connection?.saveData;
function quadro(src, titulo) { const f = el('iframe'); f.src = src; f.title = titulo; f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; return f; }
// Leitor do vídeo. Devolve null quando o capítulo não tem vídeo.
function leitor(url, titulo, capa) {
  const y = yt(url), v = vimeo(url);
  if (y) return quadro(`https://www.youtube-nocookie.com/embed/${y}?autoplay=1&mute=1&playsinline=1&rel=0`, titulo);
  if (v) return quadro(`https://player.vimeo.com/video/${v}?autoplay=1&muted=1&playsinline=1`, titulo);
  if (!ficheiro(url)) return null;
  const n = el('video'); n.src = url; n.controls = true; n.muted = true; n.autoplay = !calmo(); n.playsInline = true; if (capa) n.poster = capa; return n;
}

/* ---------- Prévia nos cartões: toca sozinha, sem som, um cartão de cada vez ---------- */
let olho, relogio, activo, vistos = new Map();
function parar() { activo?.querySelector('.tile-previa')?.remove(); activo = null; }
function tocar(cartao) {
  clearTimeout(relogio);
  if (cartao === activo) return;
  relogio = setTimeout(() => {
    parar(); if (!cartao?.isConnected || document.hidden) return;
    const u = cartao.dataset.previa, y = yt(u); let n;
    if (y) n = quadro(`https://www.youtube-nocookie.com/embed/${y}?autoplay=1&mute=1&controls=0&loop=1&playlist=${y}&playsinline=1&rel=0&disablekb=1`, 'Prévia');
    else if (ficheiro(u)) { n = el('video'); n.src = u; n.muted = n.loop = n.autoplay = n.playsInline = true; }
    else return;
    const d = el('div', 'tile-previa'); d.setAttribute('aria-hidden', 'true'); n.tabIndex = -1; d.append(n); cartao.querySelector('.tile-open').prepend(d); activo = cartao;
  }, 600);
}
function previas(raiz) {
  olho?.disconnect(); clearTimeout(relogio); parar(); vistos = new Map();
  if (calmo()) return;
  const cartoes = [...raiz.querySelectorAll('[data-previa]')].filter(c => yt(c.dataset.previa) || ficheiro(c.dataset.previa));
  if (!cartoes.length) return;
  olho = new IntersectionObserver(l => {
    l.forEach(x => vistos.set(x.target, x.intersectionRatio));
    const melhor = cartoes.find(c => vistos.get(c) > .55);
    if (melhor) tocar(melhor); else { clearTimeout(relogio); parar(); }
  }, { threshold: [0, .3, .56, .8, 1] });
  cartoes.forEach(c => { olho.observe(c); c.onpointerenter = e => { if (e.pointerType === 'mouse') tocar(c); }; });
}

/* ---------- Mapa: a prévia é o próprio quadro; ao tocar, enche o ecrã ---------- */
let caixaMapa = null;
function classeMapa(aberto) {
  const f = caixaMapa?.querySelector('iframe'); try { f?.contentDocument?.body.classList.toggle('previa', !aberto); f?.contentWindow?.dispatchEvent(new Event('resize')); } catch {}
}
function abrirMapa() {
  if (!caixaMapa?.isConnected || caixaMapa.classList.contains('cheio')) return;
  // A animação de entrada da página prenderia a janela fixa ao conteúdo.
  document.getElementById('content')?.classList.remove('entra');
  caixaMapa.classList.add('cheio'); document.body.classList.add('mapa-cheio'); classeMapa(true);
  history.pushState({ ...history.state, mapaCheio: 1 }, '');
}
function fecharAgora() { if (!caixaMapa?.classList.contains('cheio')) return false; caixaMapa.classList.remove('cheio'); document.body.classList.remove('mapa-cheio'); classeMapa(false); return true; }
// Botão fechar: recua no histórico, para o gesto de voltar e o botão fazerem o mesmo.
function fechar() { if (history.state?.mapaCheio) history.back(); else fecharAgora(); }
async function caixaDoMapa(sb, ch, abrirLogo) {
  const caixa = el('div', 'ep-mapa'); caixa.append(el('p', 'ep-vazio', 'A abrir o quadro…'));
  const { data, error } = await sb.from('journey_map_published').select('data').eq('chapter_id', ch.id).maybeSingle();
  caixa.textContent = '';
  if (error || !data?.data?.pecas?.length) {
    caixa.classList.add('sem'); caixa.append(el('p', 'ep-vazio', error ? 'Não foi possível abrir o mapa. Recarrega a página.' : 'O mapa deste episódio ainda está a ser montado.'));
    return caixa;
  }
  const f = quadro('/mapa/?ep=1&c=' + encodeURIComponent(ch.id), 'Mapa do Criador: ' + ch.title);
  const abre = botao('', 'ep-abrir', abrirMapa); abre.setAttribute('aria-label', 'Abrir o mapa em ecrã inteiro'); abre.append(el('span', '', 'Abrir o mapa'));
  caixa.append(f, abre, botao('Fechar', 'ep-fechar', fechar));
  if (abrirLogo) f.addEventListener('load', abrirMapa, { once: true });
  return caixa;
}

/* ---------- Ecrã do episódio ---------- */
function ver(c, { sb, chapters, id, abrirLogo, hot, texto, extras, voltar, irPara, verNotas }) {
  const i = chapters.findIndex(x => String(x.id) === String(id)), ch = chapters[i];
  fecharAgora(); caixaMapa = null; previas(el('div'));
  c.textContent = '';
  if (!ch) { c.append(el('div', 'empty', 'Este episódio já não está disponível.'), botao('Voltar', 'action', voltar)); return; }
  const cab = el('header', 'ep-cab'), t = el('div');
  t.append(el('small', '', 'Episódio ' + String(i + 1).padStart(2, '0')), el('h1', '', ch.title));
  cab.append(botao('‹ Episódios', 'ep-voltar', voltar), t, botao('Partilhar', 'ep-voltar', () => window.XiriPartilhar('Episódio', ch.title, '')));
  const grelha = el('div', 'ep-grelha'), col = el('div', 'ep-col'), lado = el('aside', 'ep-lado');

  const video = el('div', 'ep-video'), n = leitor(ch.preview_url, ch.title, ch.cover_url);
  if (n) video.append(n);
  else { video.classList.add('sem'); if (/^https:\/\//.test(ch.cover_url || '')) video.style.backgroundImage = `url("${ch.cover_url.replace(/"/g, '%22')}")`; video.append(el('p', 'ep-vazio', 'O vídeo deste episódio ainda não foi colocado.')); }
  col.append(video);
  if (hot) { const a = el('a', 'action primary ep-integra', 'Ver o episódio na íntegra'); a.href = hot; a.target = '_blank'; a.rel = 'noopener noreferrer'; col.append(a); }

  if (window.XiriComentarios) col.append(window.XiriComentarios(String(ch.id), ch.title));
  // Edição no próprio sítio, só para a administração (a base de dados volta a confirmar).
  sb.auth.getSession().then(async ({ data }) => {
    const uid = data.session?.user.id; if (!uid || !(await sb.from('admins').select('user_id').eq('user_id', uid).limit(1)).data?.length) return;
    const editar = botao('Editar capítulo', 'ep-voltar', () => {
      editar.disabled = true; const f = el('div', 'ep-editar'), campo = (rotulo, valor, linhas) => { const l = el('label', '', rotulo), t = el('textarea'); t.rows = linhas; t.value = valor || ''; l.append(t); f.append(l); return t; };
      const t = campo('Título', ch.title, 1), r = campo('Resumo', ch.summary, 2), b = campo('Texto', ch.body, 10);
      const guardar = botao('Guardar', 'action primary', async () => { if (!t.value.trim()) return; guardar.disabled = true;
        const x = await sb.from('journey_chapters').update({ title: t.value.trim(), summary: r.value.trim() || null, body: b.value.trim() || null }).eq('id', ch.id).select('id');
        if (x.error || !x.data.length) { guardar.disabled = false; return void (guardar.textContent = 'Falhou. Tentar de novo'); } location.reload(); });
      f.append(guardar, botao('Cancelar', 'ep-voltar', () => { f.remove(); editar.disabled = false; })); cab.after(f); t.focus();
    });
    cab.append(editar);
  });
  col.append(el('h2', 'ep-titulo', 'Mapa do Criador'));
  const lugar = el('div', 'ep-mapa sem'); col.append(lugar);
  caixaDoMapa(sb, ch, abrirLogo).then(k => { if (!lugar.isConnected) return; lugar.replaceWith(k); caixaMapa = k; });

  const sobre = el('div', 'ep-sobre'); sobre.innerHTML = texto(ch) + extras(ch); 
  if (window.XiriNotas) lado.append(window.XiriNotas.painel('mapa', ch.id, ch.title, verNotas));
  grelha.append(col, lado);
  if (sobre.textContent.trim() || sobre.querySelector('img')) grelha.append(sobre);
  const passos = el('nav', 'ep-passos'); passos.setAttribute('aria-label', 'Outros episódios');
  const seta = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M19 12H5M11 6l-6 6 6 6' : 'M5 12h14M13 6l6 6-6 6'}"/></svg>`;
  const mudar = d => { const x = chapters[i + d]; if (!x) return; irPara(x.id); requestAnimationFrame(() => c.querySelector('.ep-grelha')?.classList.add(d > 0 ? 'entra-direita' : 'entra-esquerda')); };
  [[-1, 'Capítulo anterior'], [1, 'Próximo capítulo']].forEach(([d, rotulo]) => { const x = chapters[i + d]; if (!x) return passos.append(el('span'));
    const b = botao('', 'ep-passo ' + (d < 0 ? 'ant' : 'seg'), () => mudar(d)), disco = el('i', 'ep-seta'), txt = el('span');
    disco.innerHTML = seta(d); txt.append(el('small', '', rotulo), el('b', '', x.title)); b.append(disco, txt);
    if (/^https:\/\//.test(x.cover_url || '')) b.style.setProperty('--capa', `url("${x.cover_url.replace(/"/g, '%22')}")`);
    passos.append(b); });
  // Deslizar no ecrã muda de capítulo (fora do vídeo, do mapa e das notas).
  let ini = null;
  [cab, grelha].forEach(z => {
    z.addEventListener('touchstart', e => { ini = e.touches.length === 1 && !e.target.closest('textarea,input,.ep-mapa,.ep-video,.ep-lado,.com') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    z.addEventListener('touchend', e => { if (!ini) return; const dx = e.changedTouches[0].clientX - ini[0], dy = e.changedTouches[0].clientY - ini[1]; ini = null; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) mudar(dx < 0 ? 1 : -1); }, { passive: true });
  });
  c.append(cab, grelha, passos);
}
addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) parar(); });
window.XiriEpisodio = { ver, previas, fechar, voltouAtras: () => fecharAgora() };
})();
