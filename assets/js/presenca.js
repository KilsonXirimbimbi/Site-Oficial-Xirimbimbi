// Enquanto a área está no ecrã, este aparelho não recebe notificações push dela.
(() => {
  const area = location.pathname.startsWith('/admin') ? '/admin/' : '/jornada/'; // o CLUBI usa o registo da Jornada
  const marcar = async segundos => {
    try {
      const sb = window.XiriPresencaSB || window.XiriSB;
      const reg = await navigator.serviceWorker?.getRegistration(area), sub = await reg?.pushManager?.getSubscription();
      if (sb && sub) await sb.rpc('push_presenca', { p_endpoint: sub.endpoint, p_segundos: segundos });
    } catch {}
  };
  const agora = () => marcar(document.visibilityState === 'visible' ? 70 : 0);
  document.addEventListener('visibilitychange', agora);
  addEventListener('pagehide', () => marcar(0));
  setTimeout(agora, 2000); setInterval(() => { if (document.visibilityState === 'visible') agora(); }, 30000);
})();
