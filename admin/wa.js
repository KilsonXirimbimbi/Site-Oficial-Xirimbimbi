// WhatsApp sem API. Imagens e áudios ficam só neste navegador (IndexedDB).
(() => {
const bd = () => new Promise((ok, no) => { const r = indexedDB.open('xiri-wa', 1); r.onupgradeneeded = () => r.result.createObjectStore('m', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const op = async (modo, f) => { const d = await bd(); return new Promise((ok, no) => { const t = d.transaction('m', modo), r = f(t.objectStore('m')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); };
window.XiriTipoAudio = () => ['audio/mp4', 'audio/webm'].find(t => window.MediaRecorder?.isTypeSupported(t));
async function painel(el, fone = '', lista = [], nome = '') {
  el.innerHTML = `<b>Enviar no WhatsApp</b><label>Número<input data-n inputmode="tel" placeholder="9XX XXX XXX"></label><label>Mensagem pronta<select data-s><option value="">Escolher</option></select></label><label>Texto<textarea data-t rows="5"></textarea></label><label>Guardar imagem ou áudio neste navegador<input data-f type="file" accept="image/*,audio/*"></label><button type="button" class="btn ghost" data-g>Gravar áudio</button><div data-m></div><button type="button" class="btn" data-e>Abrir o WhatsApp</button><p class="muted small" data-i></p>`;
  const q = x => el.querySelector('[data-' + x + ']'); let sel = null;
  q('n').value = fone;
  lista.forEach((r, i) => q('s').add(new Option(r.title, i)));
  q('s').onchange = () => { const r = lista[q('s').value]; q('t').value = r ? r.body.replace(/ ?\{nome\}/gi, m => nome ? (m[0] === ' ' ? ' ' : '') + nome : '') : ''; };
  const guardar = async f => { await op('readwrite', s => s.add(f)); await ver(); };
  const ver = async () => {
    const [ks, vs] = [await op('readonly', s => s.getAllKeys()), await op('readonly', s => s.getAll())];
    q('m').replaceChildren(...vs.map((f, i) => {
      const d = document.createElement('div'); d.className = 'wa-m';
      const m = document.createElement(f.type.startsWith('image') ? 'img' : 'audio'); m.src = URL.createObjectURL(f); m.controls = true;
      const l = document.createElement('label'), c = document.createElement('input'); c.type = 'radio'; c.name = 'wa-a'; c.onclick = () => { sel = sel === f ? null : f; c.checked = !!sel; }; l.append(c, ' Anexar');
      const x = document.createElement('button'); x.type = 'button'; x.className = 'btn ghost'; x.textContent = 'Apagar'; x.onclick = async () => { await op('readwrite', s => s.delete(ks[i])); sel = null; ver(); };
      d.append(m, l, x); return d;
    }));
  };
  q('f').onchange = e => e.target.files[0] && guardar(e.target.files[0]);
  let mr; const g = q('g');
  g.onclick = async () => {
    if (mr?.state === 'recording') return mr.stop();
    const tipo = window.XiriTipoAudio(); if (!tipo) return q('i').textContent = 'Este navegador não grava áudio.';
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }), p = []; mr = new MediaRecorder(s, { mimeType: tipo }); mr.ondataavailable = e => p.push(e.data);
      mr.onstop = () => { s.getTracks().forEach(t => t.stop()); g.classList.remove('gravando'); g.textContent = 'Gravar áudio'; guardar(new File(p, 'audio.' + (tipo === 'audio/mp4' ? 'm4a' : 'webm'), { type: tipo })); };
      mr.start(); g.classList.add('gravando'); g.textContent = 'A gravar. Tocar para parar'; } catch { q('i').textContent = 'Permite o microfone para gravar.'; }
  };
  q('e').onclick = () => {
    const texto = q('t').value;
    if (sel) {
      if (!navigator.canShare?.({ files: [sel] })) return q('i').textContent = 'Este navegador não partilha ficheiros. Usa o telemóvel.';
      navigator.clipboard?.writeText(texto).catch(() => {});
      q('i').textContent = 'Escolhe o WhatsApp e o contacto. O texto ficou copiado, caso precises de o colar.';
      return navigator.share({ files: [sel], text: texto }).catch(() => {});
    }
    let n = q('n').value.replace(/\D/g, '').replace(/^00/, ''); if (/^9\d{8}$/.test(n)) n = '244' + n;
    window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
  };
  await ver().catch(() => q('i').textContent = 'O navegador não deixa guardar anexos.');
}
window.XiriWA = painel;
})();
