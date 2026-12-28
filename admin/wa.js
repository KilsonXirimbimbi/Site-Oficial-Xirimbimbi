// WhatsApp sem API: abre a conversa do contacto certo com o texto que está escrito.
// Imagens e áudios ficam só neste navegador (IndexedDB).
(() => {
const bd = () => new Promise((ok, no) => { const r = indexedDB.open('xiri-wa', 1); r.onupgradeneeded = () => r.result.createObjectStore('m', { autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const op = async (modo, f) => { const d = await bd(); return new Promise((ok, no) => { const t = d.transaction('m', modo), r = f(t.objectStore('m')); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); };
window.XiriTipoAudio = () => ['audio/mp4', 'audio/webm'].find(t => window.MediaRecorder?.isTypeSupported(t));

// Número no formato do wa.me. Nove dígitos começados por 9 são de Angola.
window.XiriNumero = tel => { let n = String(tel || '').replace(/\D/g, '').replace(/^00/, ''); if (/^9\d{8}$/.test(n)) n = '244' + n; return n.length >= 10 ? n : ''; };
window.XiriTexto = (texto, nome) => { const p = String(nome || '').trim().split(/\s+/)[0]; return String(texto || '').replace(p ? /\{nome\}/gi : /,? ?\{nome\}/gi, p); };
window.XiriLigacaoWA = (tel, texto) => { const n = window.XiriNumero(tel); return n ? 'https://wa.me/' + n + (texto ? '?text=' + encodeURIComponent(texto) : '') : ''; };

// Imagens e áudios guardados, para partilhar com o WhatsApp do telemóvel.
window.XiriAnexos = async (el, texto) => {
  el.innerHTML = '<label>Guardar imagem ou áudio neste navegador<input data-f type="file" accept="image/*,audio/*"></label><button type="button" class="btn ghost" data-g>Gravar áudio</button><div data-m></div><p class="muted small" data-i></p>';
  const q = x => el.querySelector('[data-' + x + ']');
  const guardar = async f => { await op('readwrite', s => s.add(f)); await ver(); };
  const ver = async () => {
    const ks = await op('readonly', s => s.getAllKeys()), vs = await op('readonly', s => s.getAll());
    q('m').replaceChildren(...vs.map((f, i) => {
      const d = document.createElement('div'); d.className = 'wa-m';
      const m = document.createElement(f.type.startsWith('image') ? 'img' : 'audio'); m.src = URL.createObjectURL(f); m.controls = true;
      const p = document.createElement('button'); p.type = 'button'; p.className = 'btn'; p.textContent = 'Partilhar';
      p.onclick = () => {
        if (!navigator.canShare?.({ files: [f] })) return q('i').textContent = 'Este navegador não partilha ficheiros. Usa o telemóvel.';
        navigator.clipboard?.writeText(texto()).catch(() => {});
        q('i').textContent = 'Escolhe o WhatsApp e o contacto. O texto ficou copiado.';
        navigator.share({ files: [f], text: texto() }).catch(() => {});
      };
      const x = document.createElement('button'); x.type = 'button'; x.className = 'btn ghost'; x.textContent = 'Apagar'; x.onclick = async () => { await op('readwrite', s => s.delete(ks[i])); ver(); };
      d.append(m, p, x); return d;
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
  await ver().catch(() => q('i').textContent = 'O navegador não deixa guardar anexos.');
};
})();
