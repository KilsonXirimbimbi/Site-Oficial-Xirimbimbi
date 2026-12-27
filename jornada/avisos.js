// Festa quando alguém usa o teu código: animação e som próprios de cada fase.
(() => {
const SONS = { 1: [392, 523], 2: [523, 659, 784], 3: [440, 554, 659, 880], 4: [392, 494, 587, 784, 988], 5: [523, 659, 784, 1047, 784, 1319], mestre: [262, 392, 523, 659, 784, 1047, 1047] };
const tocar = k => { try { const c = new AudioContext(); c.resume(); SONS[k].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .16; o.type = k === 'mestre' ? 'sawtooth' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .5); }); setTimeout(() => c.close(), 3000); } catch {} };
const festa = (k, titulo, texto) => new Promise(fim => {
  const d = document.createElement('div'); d.className = 'festa f' + k; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  const fase = window.XiriConta?.FASES[k];
  d.innerHTML = `<div class="festa-ave">${k === 'mestre' ? window.XiriLupa?.('') || '' : `<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${fase?.[1] || ''}</svg>`}</div><h2></h2><p></p><button type="button" class="festa-som">Ouvir</button><button type="button">Continuar</button>`;
  d.querySelector('h2').textContent = titulo || fase?.[0] || ''; d.querySelector('p').textContent = texto;
  const [som, ok] = d.querySelectorAll('button'); som.onclick = () => tocar(k); ok.onclick = () => { d.remove(); fim(); };
  document.body.append(d); ok.focus(); tocar(k);
});
let ocupado = false;
async function ver() {
  const sb = window.XiriSB; if (!sb || ocupado || document.hidden) return;
  const u = (await sb.auth.getSession()).data.session?.user; if (!u) return;
  ocupado = true;
  try {
    const { data } = await sb.from('avisos_convite').select('id,fase,texto').eq('visto', false).order('id');
    for (const a of data || []) { await festa(Math.max(1, a.fase), '', a.texto); await sb.from('avisos_convite').update({ visto: true }).eq('id', a.id); }
    const chave = 'festa-mestre:' + u.id;
    if (!localStorage.getItem(chave) && (await sb.rpc('sou_cria')).data) { await festa('mestre', 'Mestre da Jornada', 'És um dos Mestres da Jornada.'); localStorage.setItem(chave, '1'); }
  } catch (e) { console.log('avisos:', e.message); } finally { ocupado = false; }
}
fetch('/api/avisos-push', { method: 'POST' }).catch(() => {});
setTimeout(ver, 4000); setInterval(ver, 20000); document.addEventListener('visibilitychange', ver);
// Histórico na Minha conta.
window.XiriHistorico = async el => { const { data } = await window.XiriSB.from('avisos_convite').select('texto,criado').order('id', { ascending: false }).limit(10); if (!data?.length) return; const h = document.createElement('h4'); h.textContent = 'Quem usou o teu código'; el.append(h, ...data.map(a => { const p = document.createElement('p'); p.textContent = a.texto + ' ' + new Date(a.criado).toLocaleDateString('pt-PT'); return p; })); };
})();
