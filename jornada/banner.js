window.XiriBanner = async nome => {
  const url = 'https://xirimbimbi.com/jornada-do-criador/', img = new Image();
  img.src = '/assets/images/jornada-lupa-vertical.jpg'; await img.decode(); await document.fonts.load('90px "Bebas Neue"');
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1350 }), x = c.getContext('2d');
  const k = Math.max(1080 / img.width, 1350 / img.height); x.drawImage(img, (1080 - img.width * k) / 2, (1350 - img.height * k) / 2, img.width * k, img.height * k);
  const g = x.createLinearGradient(0, 650, 0, 1350); g.addColorStop(0, '#26181400'); g.addColorStop(.5, '#261814ee'); g.addColorStop(1, '#261814'); x.fillStyle = g; x.fillRect(0, 650, 1080, 700);
  x.textAlign = 'center'; x.fillStyle = '#f4eee5'; x.font = '90px "Bebas Neue"'; x.fillText('SOU MESTRE DA', 540, 1060); x.fillStyle = '#e7bd48'; x.font = '110px "Bebas Neue"'; x.fillText('JORNADA DO CRIADOR', 540, 1165, 1000);
  x.fillStyle = '#fff'; x.font = '600 48px Montserrat'; x.fillText(nome || '', 540, 1260, 1000);
  const f = new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'mestre.png', { type: 'image/png' }), dados = { files: [f], text: 'Sou Mestre da Jornada do Criador: ' + url };
  if (navigator.canShare?.(dados)) return navigator.share(dados).catch(() => {});
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: f.name }); a.click();
};
