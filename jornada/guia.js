window.XiriGuia = function (c, ir) {
  let visto = false; try { visto = !!localStorage.getItem('guia:visto'); } catch {}
  const d = document.createElement('details'); d.className = 'guia'; d.open = !visto;
  d.innerHTML = '<summary>Como usar a tua área</summary><div></div>';
  [['biblioteca', 'Biblioteca Criativa', 'Referências para criar'], ['favoritos', 'Favoritos', 'O que guardaste'], ['notas', 'Minhas notas', 'Escreve e revê'], ['mensagens', 'Amigos e mensagens', 'Fala com outros criadores'], ['conta', 'A tua conta', 'Perfil, convites e cupões'], ['ajuda', 'Ajuda', 'Pede apoio']].forEach(([s, t, x]) => {
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<b>${t}</b><small>${x}</small>`; b.onclick = () => ir(s); d.lastChild.append(b);
  });
  const av = document.createElement('button'); av.type = 'button';
  const diz = (t, x) => av.innerHTML = `<b>${t}</b><small>${x}</small>`;
  diz('Activar avisos', 'Capítulos, referências, amigos e respostas');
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
  d.lastChild.prepend(av);
  d.ontoggle = () => { if (!d.open) try { localStorage.setItem('guia:visto', '1'); } catch {} };
  c.prepend(d);
};
