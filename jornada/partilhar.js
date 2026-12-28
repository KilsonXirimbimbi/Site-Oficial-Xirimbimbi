// Partilhar para fora da Jornada: mostra a prévia e só publica quando a pessoa confirma.
window.XiriPartilhar = (tipo, titulo, texto) => {
  const d = document.createElement('dialog'); d.style.cssText = 'max-width:min(420px,90vw);border:1px solid #e7bd48;border-radius:22px;background:#38251f;color:#fff;padding:22px';
  d.innerHTML = '<small style="color:#e7bd48">Quem abrir a ligação vê isto</small><h2></h2><p style="white-space:pre-wrap"></p><p role="status"></p><button type="button" class="action primary">Partilhar</button> <button type="button" class="action">Fechar</button>';
  const t = String(titulo || '').trim().slice(0, 160) || String(texto || '').trim().slice(0, 60) || tipo, x = String(texto || '').trim().slice(0, 600);
  d.querySelector('h2').textContent = t; d.querySelector('p').textContent = x;
  const [ok, nao] = d.querySelectorAll('button'), estado = d.querySelector('[role=status]'); let url;
  nao.onclick = () => d.close(); d.onclose = () => d.remove();
  ok.onclick = async () => {
    try {
      if (!url) {
        const { data, error } = await window.XiriSB.from('partilhas').insert({ tipo, titulo: t, texto: x }).select('id').single();
        if (error) throw error; url = location.origin + '/p/' + data.id;
      }
      if (navigator.share) await navigator.share({ title: t, url }); else { await navigator.clipboard.writeText(url); estado.textContent = 'Ligação copiada.'; }
    } catch (e) { if (e.name !== 'AbortError') estado.textContent = url ? 'Toca outra vez em Partilhar.' : 'Não foi possível partilhar. Tenta de novo.'; }
  };
  document.body.append(d); d.showModal();
};
