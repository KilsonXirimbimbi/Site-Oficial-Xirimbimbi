// Conversas privadas cifradas ponta a ponta. As mensagens passam em tempo real e não ficam na base de dados.
(() => {
  const AUTO = 'xirimbimbi-conversas.json', ST = ['Bora!', 'Grande!', 'Estou contigo', 'Acção!', 'Corta!', 'Obrigado', 'Que história', 'Até já'];
  const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const bt = (x, f, c) => { const b = el('button', c || '', x); b.type = 'button'; b.onclick = f; return b; };
  const b64 = a => { let s = ''; new Uint8Array(a).forEach(c => s += String.fromCharCode(c)); return btoa(s); }, bin = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const C = crypto.subtle, curva = { name: 'ECDH', namedCurve: 'P-256' };
  let sb, eu, E, pessoas = [], com = null, raiz, token = null, espera;

  const db = () => new Promise((ok, no) => { const r = indexedDB.open('xiri-conversas', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const kv = async v => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('kv', v === undefined ? 'readonly' : 'readwrite'), s = t.objectStore('kv'), r = v === undefined ? s.get(eu) : s.put(v, eu); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); };
  const gravar = async () => { await kv(E); clearTimeout(espera); if (token) espera = setTimeout(() => drive().catch(() => { token = null; }), 4000); };

  async function segredo(outro) {
    const { data } = await sb.from('chaves_publicas').select('chave').eq('user_id', outro).single(); if (!data) throw 0;
    return C.deriveKey({ name: 'ECDH', public: await C.importKey('jwk', data.chave, curva, false, []) }, await C.importKey('jwk', E.priv, curva, false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function enviarPara(para, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await C.encrypt({ name: 'AES-GCM', iv }, await segredo(para), new TextEncoder().encode(JSON.stringify(obj)));
    const canal = sb.channel('caixa:' + para);
    // Sem subscrição, o send segue por HTTP.
    await canal.send({ type: 'broadcast', event: 'm', payload: { de: eu, iv: b64(iv), ct: b64(ct) } }); sb.removeChannel(canal);
  }
  async function receber({ payload: p }) {
    try {
      const o = JSON.parse(new TextDecoder().decode(await C.decrypt({ name: 'AES-GCM', iv: bin(p.iv) }, await segredo(p.de), bin(p.ct))));
      if (o.ack) { const m = E.msgs.find(x => x.id === o.ack && x.com === p.de); if (m) m.estado = 'entregue'; }
      else { if (!E.msgs.some(x => x.id === o.id)) E.msgs.push({ id: o.id, com: p.de, meu: false, tipo: o.tipo, txt: o.txt, data: o.data, novo: com !== p.de }); await enviarPara(p.de, { ack: o.id }); }
      await gravar(); if (raiz?.open) desenhar(); else { const n = E.msgs.filter(m => m.novo).length, b = document.querySelector('.pv-abrir'); if (b && n) b.textContent = 'Conversas (' + n + ')'; }
    } catch {} // o que não decifra é ignorado
  }
  const pendentes = () => E && E.msgs.filter(m => m.meu && m.estado !== 'entregue').forEach(m => enviarPara(m.com, { id: m.id, tipo: m.tipo, txt: m.txt, data: m.data }).catch(() => {}));
  async function enviar(tipo, txt) { if (!txt || !com) return; const m = { id: crypto.randomUUID(), com, meu: true, tipo, txt, data: Date.now(), estado: 'à espera' }; E.msgs.push(m); await gravar(); desenhar(); pendentes(); }

  // Backup: o ficheiro vai cifrado com uma palavra-passe que só o membro conhece.
  async function chavePasse(passe, sal) { return C.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 250000, hash: 'SHA-256' }, await C.importKey('raw', new TextEncoder().encode(passe), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function pacote() {
    if (!E.cofre) { const p = prompt('Cria a palavra-passe do backup (mínimo 8). Sem ela não há recuperação.'); if (!p || p.length < 8) throw new Error('Palavra-passe curta.'); const sal = crypto.getRandomValues(new Uint8Array(16)); E.cofre = { sal: b64(sal), k: await chavePasse(p, sal) }; await kv(E); }
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await C.encrypt({ name: 'AES-GCM', iv }, E.cofre.k, new TextEncoder().encode(JSON.stringify({ eu, priv: E.priv, pub: E.pub, msgs: E.msgs })));
    return JSON.stringify({ sal: E.cofre.sal, iv: b64(iv), ct: b64(ct) });
  }
  async function repor(texto) {
    const f = JSON.parse(texto), p = prompt('Palavra-passe do backup'); if (!p) return;
    const k = await chavePasse(p, bin(f.sal)), d = JSON.parse(new TextDecoder().decode(await C.decrypt({ name: 'AES-GCM', iv: bin(f.iv) }, k, bin(f.ct))));
    if (d.eu !== eu) throw new Error('Este backup é de outra conta.');
    const ids = new Set(d.msgs.map(m => m.id)); E = { priv: d.priv, pub: d.pub, msgs: d.msgs.concat((E?.msgs || []).filter(m => !ids.has(m.id))), cofre: { sal: f.sal, k } };
    await publicar(); await gravar(); desenhar();
  }
  async function ligarGoogle() {
    const id = (await sb.from('journey_settings').select('value').eq('key', 'google_client_id').maybeSingle()).data?.value;
    if (!id) throw new Error('A ligação ao Google ainda não foi configurada.');
    if (!window.google?.accounts) await new Promise((ok, no) => { const s = el('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = no; document.head.append(s); });
    token = await new Promise((ok, no) => google.accounts.oauth2.initTokenClient({ client_id: id, scope: 'https://www.googleapis.com/auth/drive.appdata', callback: r => r.access_token ? ok(r.access_token) : no(new Error('Sem autorização.')), error_callback: () => no(new Error('Janela do Google fechada. Toca outra vez.')) }).requestAccessToken());
  }
  const api = async (url, o = {}) => { const r = await fetch('https://www.googleapis.com/' + url, { ...o, headers: { Authorization: 'Bearer ' + token, ...o.headers } }); if (!r.ok) throw new Error('O Google recusou o pedido.'); return r; };
  const procurar = async () => (await (await api(`drive/v3/files?spaces=appDataFolder&q=${encodeURIComponent(`name='${eu}-${AUTO}'`)}&fields=files(id)`)).json()).files[0];
  async function drive() {
    const corpo = await pacote(); let f = await procurar();
    if (!f) f = await (await api('drive/v3/files', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: eu + '-' + AUTO, parents: ['appDataFolder'] }) })).json();
    await api('upload/drive/v3/files/' + f.id + '?uploadType=media', { method: 'PATCH', body: corpo });
  }
  const tentar = fn => async () => { try { await fn(); } catch (e) { alert(e.message || 'Não foi possível. Confirma a palavra-passe.'); } };
  const publicar = async () => { const u = (await sb.auth.getUser()).data.user; const r = await sb.from('chaves_publicas').upsert({ user_id: eu, chave: E.pub, nome: u.user_metadata?.full_name || u.user_metadata?.display_name || 'Membro' }); if (r.error) throw new Error('Não foi possível activar.'); };
  async function novaChave() { const k = await C.generateKey(curva, true, ['deriveKey']); E = { priv: await C.exportKey('jwk', k.privateKey), pub: await C.exportKey('jwk', k.publicKey), msgs: [] }; await publicar(); await kv(E); desenhar(); }
  const ficheiro = (aceita, fn) => { const i = el('input'); i.type = 'file'; i.accept = aceita; i.onchange = () => tentar(() => fn(i.files[0]))(); i.click(); };
  async function stickerDeFoto(f) { const i = await createImageBitmap(f), c = el('canvas'), k = Math.min(1, 240 / Math.max(i.width, i.height)); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); await enviar('imagem', c.toDataURL('image/webp', .8)); }

  function desenhar() {
    const rascunho = raiz.querySelector('textarea')?.value || ''; raiz.textContent = '';
    const topo = el('header'); raiz.append(topo);
    topo.append(bt(com ? '‹' : 'Fechar', () => { if (com) { com = null; desenhar(); } else raiz.close(); }), el('b', '', com ? pessoas.find(p => p.user_id === com)?.nome : 'Conversas'));
    if (!E) return void raiz.append(el('p', '', 'Este aparelho ainda não tem as tuas conversas. Se tens backup, importa-o primeiro.'), bt('Importar ficheiro', () => ficheiro('.json', async f => repor(await f.text()))), bt('Importar do Google', tentar(async () => { await ligarGoogle(); const f = await procurar(); if (!f) throw new Error('Não há backup nesta conta Google.'); await repor(await (await api('drive/v3/files/' + f.id + '?alt=media')).text()); })), bt('Começar de novo', tentar(novaChave)));
    if (!com) {
      const l = el('div', 'pv-lista'); raiz.append(l);
      pessoas.forEach(p => { const ms = E.msgs.filter(m => m.com === p.user_id), u = ms.at(-1), n = ms.filter(m => m.novo).length; l.append(bt(p.nome + (n ? ' (' + n + ')' : '') + (u ? ' · ' + (u.tipo === 'texto' ? u.txt.slice(0, 40) : 'Sticker') : ''), () => { com = p.user_id; ms.forEach(m => m.novo = false); gravar(); desenhar(); })); });
      if (!pessoas.length) l.append(el('p', '', 'Ainda não há outros membros com as conversas activas.'));
      return void raiz.append(bt('Guardar no Google', tentar(async () => { await ligarGoogle(); await drive(); alert('Backup guardado. Fica automático enquanto esta sessão estiver ligada ao Google.'); })), bt('Exportar ficheiro', tentar(async () => { const a = el('a'); a.href = URL.createObjectURL(new Blob([await pacote()])); a.download = AUTO; a.click(); })), bt('Importar ficheiro', () => ficheiro('.json', async f => repor(await f.text()))));
    }
    const fio = el('div', 'pv-fio'); raiz.append(fio);
    E.msgs.filter(m => m.com === com).forEach(m => { const b = el('div', 'pv-m' + (m.meu ? ' meu' : '') + (m.tipo === 'texto' ? '' : ' st'));
      if (m.tipo === 'imagem' && m.txt.startsWith('data:image/')) { const i = el('img'); i.src = m.txt; i.alt = 'Sticker'; b.append(i); } else b.append(el('span', '', m.txt));
      b.append(el('small', '', new Date(m.data).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) + (m.meu ? ' · ' + (m.estado === 'entregue' ? 'Entregue' : 'À espera') : ''))); fio.append(b); });
    const gaveta = el('div', 'pv-gaveta'); gaveta.hidden = true; ST.forEach(s => gaveta.append(bt(s, () => enviar('sticker', s)))); gaveta.append(bt('De uma foto', () => ficheiro('image/*', stickerDeFoto)));
    const barra = el('footer'), t = el('textarea'); t.rows = 1; t.maxLength = 4000; t.placeholder = 'Mensagem'; t.value = rascunho;
    barra.append(bt('Stickers', () => { gaveta.hidden = !gaveta.hidden; }), t, bt('Enviar', () => { const x = t.value.trim(); t.value = ''; enviar('texto', x); }));
    raiz.append(gaveta, barra); fio.scrollTop = fio.scrollHeight;
  }
  async function iniciar() {
    sb = window.XiriSB; const u = sb && (await sb.auth.getSession()).data.session?.user; if (!u) return void setTimeout(iniciar, 2000);
    eu = u.id; const r = await sb.from('chaves_publicas').select('user_id,nome'); if (r.error) return;
    pessoas = r.data.filter(p => p.user_id !== eu); E = await kv();
    sb.channel('caixa:' + eu).on('broadcast', { event: 'm' }, receber).subscribe(); setInterval(pendentes, 20000); pendentes();
    raiz = el('dialog', 'pv'); const abrir = bt('Conversas', async () => { pessoas = ((await sb.from('chaves_publicas').select('user_id,nome')).data || []).filter(p => p.user_id !== eu); com = null; abrir.textContent = 'Conversas'; desenhar(); raiz.showModal(); }, 'pv-abrir');
    document.body.append(raiz);
    window.XiriConversas = abrir.onclick; // abre-se a partir de Minha conta
  }
  iniciar();
})();
document.addEventListener('click', e => { if (e.target.closest('.conversas-abrir')) window.XiriConversas?.(); });
