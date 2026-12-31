(async () => {
  const { esc, url, linhas, publico, ouvir } = window.Clubi, $ = id => document.getElementById(id);
  // Letras: uma chama a atenção; cada toque passa a vez à seguinte. Capas: viram ao toque.
  const letras = [...document.querySelectorAll('[data-letra]')], vistas = new Set();
  // Som gerado no próprio aparelho: uma nota por letra e um acorde quando todas foram tocadas.
  let audio;
  function soar(i, fim) {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
      const notas = [523, 587, 659, 784, 880];
      (fim ? [523, 659, 784, 1047] : [notas[i], notas[i] * 2]).forEach((hz, k) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + (fim ? k * .09 : 0);
        o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(k && !fim ? .06 : .18, t); g.gain.exponentialRampToValueAtTime(.001, t + .6);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .6);
      });
    } catch {}
  }
  document.addEventListener('click', e => {
    const capa = e.target.closest('.p-capa');
    if (capa) capa.setAttribute('aria-pressed', capa.getAttribute('aria-pressed') !== 'true');
    const l = e.target.closest('[data-letra]');
    if (!l) return;
    vistas.add(l); soar(letras.indexOf(l), vistas.size === letras.length);
    const seguinte = letras.find(x => !vistas.has(x));
    letras.forEach(b => { b.setAttribute('aria-pressed', b === l); b.classList.toggle('vez', b === seguinte); });
    let d = $('cartao-letra');
    if (!d) { d = document.createElement('dialog'); d.id = 'cartao-letra'; d.className = 'p-cartao-letra'; document.body.append(d); d.onclick = () => d.close(); }
    d.innerHTML = `<div class="p-nasce"><strong>${esc(l.dataset.letra)}</strong><span>${esc(l.dataset.diz)}</span></div><button type="button" class="c-btn mini">Fechar</button>`;
    if (!d.open) d.showModal();
    document.querySelectorAll('.p-pontos i').forEach((p, i) => p.classList.toggle('on', i < vistas.size));
    $('quero').classList.toggle('pronto', !seguinte);
  });
  if ('IntersectionObserver' in window) {
    const ver = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); } }), { threshold: .08 });
    document.querySelectorAll('.c-revela').forEach(n => ver.observe(n));
  } else document.querySelectorAll('.c-revela').forEach(n => n.classList.add('visto'));

  const [c, eps, lanc] = await Promise.all([publico('rpc/clubi_publico', {}), publico('clubi_episodios?select=numero,titulo,duracao,audio_url&acesso=eq.publico&order=data.desc&limit=5'), publico('clubi_lancamentos?select=titulo,autor,capa_url&acesso=eq.publico&order=data.desc&limit=6')]);
  if (c) {
    if (url(c.logo)) { $('logo').src = c.logo; $('logo').hidden = false; }
    if (url(c.fundo)) document.querySelector('.p-hero').style.setProperty('--textura', `url("${encodeURI(c.fundo)}")`);
    for (const [k, v] of Object.entries(c.capas || {})) if (url(v)) { const n = document.querySelector('.p-capa.' + k + ' .p-face'); n.classList.add('foto'); n.style.backgroundImage = `url("${encodeURI(v)}")`; }
    if (c.newsletter) $('news-nome').textContent = c.newsletter;
    if (url(c.card)) { $('montra').src = c.card; $('montra').hidden = false; }
    if (c.vagas) { $('vagas').textContent = `Inscrições abertas: restam ${c.vagas.restam} vagas.`; $('vagas').hidden = false; }
    if (c.vagas?.limite) { $('medidor').hidden = false; $('medidor').firstChild.style.width = Math.round(100 * (c.vagas.limite - c.vagas.restam) / c.vagas.limite) + '%'; }
    if (linhas(c.regras).length) $('regras-lista').innerHTML = linhas(c.regras).map(r => `<li>${esc(r)}</li>`).join('');
    if (url(c.yt_link)) $('yt').href = c.yt_link;
    if (c.podcast) $('podcast-nome').textContent = c.podcast;
  }
  $('pub-eps').innerHTML = (eps || []).map(e => `<li>${e.numero != null ? esc(e.numero) + '. ' : ''}${esc(e.titulo)} <span class="c-muted">${esc(e.duracao || '')}</span> ${ouvir(e.audio_url)}</li>`).join('');
  $('pub-lanc').innerHTML = (lanc || []).map(l => `<article>${url(l.capa_url) ? `<img class="c-capa" src="${url(l.capa_url)}" alt="">` : ''}<strong>${esc(l.titulo)}</strong><br><span>${esc(l.autor || '')}</span></article>`).join('');
})();
