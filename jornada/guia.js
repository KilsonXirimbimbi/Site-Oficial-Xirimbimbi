window.XiriGuia = function (c, ir) {
  let visto = false; try { visto = !!localStorage.getItem('guia:visto'); } catch {}
  const d = document.createElement('details'); d.className = 'guia'; d.open = !visto;
  d.innerHTML = '<summary>Como usar a tua área</summary><div></div>';
  [['biblioteca', 'Biblioteca Criativa', 'Referências para criar'], ['favoritos', 'Favoritos', 'O que guardaste'], ['notas', 'Minhas notas', 'Escreve e revê'], ['mensagens', 'Amigos e mensagens', 'Fala com outros criadores'], ['conta', 'A tua conta', 'Perfil, convites e cupões'], ['ajuda', 'Ajuda', 'Pede apoio']].forEach(([s, t, x]) => {
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<b>${t}</b><small>${x}</small>`; b.onclick = () => ir(s); d.lastChild.append(b);
  });
  d.ontoggle = () => { if (!d.open) try { localStorage.setItem('guia:visto', '1'); } catch {} };
  c.prepend(d);
};
