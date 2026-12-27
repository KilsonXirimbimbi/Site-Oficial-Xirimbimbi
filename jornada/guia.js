/* Visita guiada da primeira entrada e botão dos avisos. */
(() => {
'use strict';
function botaoAvisos() {
  const av = document.createElement('button'); av.type = 'button'; av.className = 'action';
  const diz = (t, x) => av.textContent = t + '. ' + x;
  av.textContent = 'Activar avisos';
  av.onclick = async () => {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return diz('Instala primeiro', 'No iPhone: Partilhar, Adicionar ao ecrã principal, e abre pelo ícone.');
      if (await Notification.requestPermission() !== 'granted') return diz('Avisos recusados', 'Activa-os nas definições do navegador.');
      const token = (await window.XiriSB.auth.getSession()).data.session?.access_token;
      const pede = async corpo => { const r = await fetch('/api/push/membro', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(corpo) }); const j = await r.json(); if (!r.ok) throw new Error(j.erro); return j; };
      const reg = await navigator.serviceWorker.register('/jornada/sw-push.js');
      for (let i = 0; !reg.active && i < 50; i++) await new Promise(ok => setTimeout(ok, 100));
      const { chave } = await pede({});
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) });
      await pede({ sub: sub.toJSON() });
      diz('Avisos ligados, meu cria', 'Neste aparelho.');
    } catch (e) { diz('Não ficou ligado', e.message); }
  };
  return av;
}
// [alvo, texto, avança ao tocar no alvo]
const PASSOS = [
  ['.chapter-card .tile-open', 'Começa aqui. Toca no capítulo para o abrir.', true],
  ['.jan-mapa', 'Este é o mapa do capítulo. Toca nele para o ver em ecrã inteiro.', true],
  ['.ecra-x', 'Explora o mapa com calma. Quando acabares, toca em Fechar.', true],
  ['.jan .nota-barra', 'Aproveita: escreve aqui o que o capítulo te fez pensar. As notas são privadas.', false],
  ['.jan [data-x]', 'Fecha o capítulo para continuar.', true],
  ['#member-toggle', 'Agora abre o menu.', true],
  ['#member-menu [data-section="notas"]', 'Em Minhas notas encontras o que escreveste, separado por episódios e Biblioteca. A Biblioteca e a Ajuda também estão neste menu.', false],
  ['#member-toggle', 'Abre o menu outra vez.', true],
  ['#member-menu [data-section="mensagens"]', 'Aqui falas com a equipa e com os teus amigos.', true],
  ['#member-toggle', 'Abre o menu outra vez.', true],
  ['#member-menu [data-section="biblioteca"]', 'Na Biblioteca estão os materiais.', true],
  ['#member-toggle', 'Abre o menu outra vez.', true],
  ['#member-menu [data-section="favoritos"]', 'Em Favoritos fica o que guardaste.', true],
  ['#member-toggle', 'Abre o menu outra vez.', true],
  ['#member-menu [data-section="conta"]', 'Na Minha conta estão o código e o distintivo.', true],
  ['#member-toggle', 'Abre o menu outra vez.', true],
  ['#member-menu [data-section="ajuda"]', 'Se precisares, a Ajuda está aqui.', true]
];
let activo = false;
function visita(marcar) {
  if (activo) return; activo = true;
  let i = 0, desenhado = -1;
  const anel = document.createElement('div'); anel.className = 'tour-anel';
  const nota = document.createElement('div'); nota.className = 'tour-nota'; nota.setAttribute('role', 'status');
  document.body.append(anel, nota);
  const acabar = () => { clearInterval(t); document.removeEventListener('click', toque, true); anel.remove(); nota.remove(); activo = false; marcar(); };
  const seguir = () => { if (++i >= PASSOS.length) acabar(); };
  const toque = e => { if (PASSOS[i]?.[2] && e.target.closest(PASSOS[i][0])) seguir(); };
  const passo = () => {
    // Se a pessoa sair do caminho, a visita acompanha.
    if (i >= 1 && i <= 4 && !document.querySelector('.jan')) i = i === 4 ? 5 : 0;
    if (i === 1 && !document.querySelector('.jan-mapa')) i = 3;
    if (i === 2 && !document.querySelector('.ecra')) i = 3;
    if (i === 3 && !document.querySelector('.jan .nota-barra')) i = 4;
    if (i === 6 && document.getElementById('member-menu')?.hidden !== false) i = 5;
    // Nos passos do capítulo, escolhe o elemento do capítulo que está à vista.
    const el = [...document.querySelectorAll(PASSOS[i][0])].find(x => { const r = x.getBoundingClientRect(); return r.width && r.left >= -5 && r.left < innerWidth - 20; });
    const esconder = !el || document.querySelector('.nota-fundo');
    anel.hidden = nota.hidden = !!esconder; if (esconder) return;
    if (desenhado !== i) {
      desenhado = i; el.scrollIntoView({ block: 'nearest' });
      nota.innerHTML = `<p></p><div><button type="button" class="saltar">Saltar visita</button></div>`;
      nota.querySelector('p').textContent = PASSOS[i][1];
      nota.querySelector('.saltar').onclick = e => { e.stopPropagation(); acabar(); };
      if (!PASSOS[i][2]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = i === PASSOS.length - 1 ? 'Terminar' : 'Seguinte'; b.onclick = e => { e.stopPropagation(); seguir(); }; nota.lastChild.append(b); }
    }
    const r = el.getBoundingClientRect(), p = 6;
    Object.assign(anel.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + p * 2 + 'px', height: r.height + p * 2 + 'px' });
    const h = nota.offsetHeight, baixo = r.bottom + 16;
    const topo = baixo + h < innerHeight ? baixo : r.top - h - 16 > 0 ? r.top - h - 16 : innerHeight - h - 12;
    Object.assign(nota.style, { top: topo + 'px', left: Math.max(12, Math.min(r.left, innerWidth - nota.offsetWidth - 12)) + 'px' });
  };
  document.addEventListener('click', toque, true);
  const t = setInterval(passo, 200); passo();
}
let visto = false;
window.XiriGuia = async function (c) {
  if ('Notification' in window ? Notification.permission !== 'granted' : true) { const d = document.createElement('div'); d.className = 'avisos'; d.append(botaoAvisos()); c.append(d); }
  const sb = window.XiriSB;
  await window.XiriMestre?.(sb, c);
  if (visto || activo) return;
  const  u = (await sb.auth.getSession()).data.session?.user; if (!u) return;
  const chave = 'tour:' + u.id;
  try { visto = !!localStorage.getItem(chave); } catch {}
  const marcar = () => { visto = true; try { localStorage.setItem(chave, '1'); } catch {} sb.auth.updateUser({ data: { tutorial_visto: true } }); };
  if (!visto && !u.user_metadata?.tutorial_visto) visita(marcar);
};
window.XiriRever = () => { visto = false; visita(() => { visto = true; }); };
})();
