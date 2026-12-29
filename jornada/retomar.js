// Guarda a posição dos vídeos próprios (não os de fundo, sem som e em ciclo) e retoma ao voltar.
(() => {
  const chave = v => 'video:' + v.currentSrc.split('?')[0];
  const guardar = v => { if (v.tagName !== 'VIDEO' || v.loop || !v.currentSrc || v.currentTime < 5) return; try { v.ended ? localStorage.removeItem(chave(v)) : localStorage.setItem(chave(v), v.currentTime); } catch {} };
  ['timeupdate', 'pause', 'ended'].forEach(n => document.addEventListener(n, e => guardar(e.target), true));
  document.addEventListener('loadedmetadata', e => { const v = e.target; if (v.tagName !== 'VIDEO' || v.loop) return; try { const t = +localStorage.getItem(chave(v)); if (t && t < v.duration - 5) v.currentTime = t; } catch {} }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) document.querySelectorAll('video').forEach(guardar); });
})();
