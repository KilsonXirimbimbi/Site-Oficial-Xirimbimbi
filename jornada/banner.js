window.XiriBanner = async (nome, sb) => {
  const url = 'https://xirimbimbi.com/jornada-do-criador/', img = new Image();
  img.src = '/assets/images/jornada-lupa-vertical.jpg'; await img.decode(); 
  // Fase 89: o cartão carrega as fontes do site antes de desenhar, para nunca sair numa fonte do telemóvel.
  await Promise.all([['XiriBebas', 'bebas-neue-latin-400-normal'], ['XiriMont', 'montserrat-latin-600-normal']].map(async ([n, a]) =>
    document.fonts.add(await new FontFace(n, `url(/assets/fonts/${a}.woff2)`).load())));
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), x = c.getContext('2d');
  const k = Math.max(1080 / img.width, 1350 / img.height); x.drawImage(img, (1080 - img.width * k) / 2, (1350 - img.height * k) / 2, img.width * k, img.height * k);
  const g = x.createLinearGradient(0, 650, 0, 1350); g.addColorStop(0, '#26181400'); g.addColorStop(.5, '#261814ee'); g.addColorStop(1, '#261814'); x.fillStyle = g; x.fillRect(0, 650, 1080, 700);
  // Fase 86: a fotografia do perfil, em círculo. Sem fotografia, o cartão sai como antes.
  try {
    const u = (await sb.auth.getUser()).data.user, r = await sb.storage.from('avatars').download(u.id + '/foto.jpg');
    if (r.data) { const f = await createImageBitmap(r.data), m = Math.min(f.width, f.height);
      x.save(); x.beginPath(); x.arc(540, 850, 130, 0, 7); x.clip(); x.drawImage(f, (f.width - m) / 2, (f.height - m) / 2, m, m, 410, 720, 260, 260); x.restore();
      x.lineWidth = 8; x.strokeStyle = '#e7bd48'; x.beginPath(); x.arc(540, 850, 130, 0, 7); x.stroke(); }
  } catch {}
  x.textAlign = 'center'; x.fillStyle = '#f4eee5'; x.font = '90px XiriBebas, sans-serif'; x.fillText('SOU MESTRE DA', 540, 1060); x.fillStyle = '#e7bd48'; x.font = '110px XiriBebas, sans-serif'; x.fillText('JORNADA DO CRIADOR', 540, 1165, 1000);
  x.fillStyle = '#fff'; x.font = '48px XiriMont, sans-serif'; x.fillText(nome || '', 540, 1260, 1000);
  const f = new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'mestre.png', { type: 'image/png' }), dados = { files: [f], text: 'Sou Mestre da Jornada do Criador: ' + url };
  if (navigator.canShare?.(dados)) return navigator.share(dados).catch(() => {});
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name }); a.click();
};
