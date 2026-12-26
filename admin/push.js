window.PushUI = function (onde, chamar) {
  const p = document.createElement('div'); p.className = 'panel';
  p.innerHTML = '<h3 style="margin-top:0">Notificações neste aparelho</h3><button class="btn" type="button">Activar</button> <button class="btn" type="button">Enviar teste</button> <p role="status" class="muted small">No iPhone, primeiro usa Partilhar, "Adicionar ao ecrã principal", e abre o painel por esse ícone.</p>';
  onde.prepend(p);
  const [activar, testar] = p.querySelectorAll('button'), diz = t => p.querySelector('[role=status]').textContent = t;
  const pede = async corpo => { const r = await chamar('/api/push', corpo); if (!r.ok) throw new Error(r.j.erro || 'Falhou.'); return r.j; };
  activar.onclick = async () => { try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return diz('Este navegador não suporta notificações. No iPhone, abre pelo ícone do ecrã principal.');
    if (await Notification.requestPermission() !== 'granted') return diz('Permissão recusada. Activa-a nas definições do navegador.');
    const reg = await navigator.serviceWorker.register('/admin/sw-push.js');
    for (let i = 0; !reg.active && i < 50; i++) await new Promise(ok => setTimeout(ok, 100));
    const { chave } = await pede({ accao: 'chave' });
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)) });
    await pede({ accao: 'guardar', sub: sub.toJSON() });
    diz('Notificações activas neste aparelho.');
  } catch (e) { diz(e.message); } };
  testar.onclick = async () => { try { const j = await pede({ accao: 'testar' }); diz(`Teste aceite por ${j.enviados} aparelho(s).`); } catch (e) { diz(e.message); } };
};
