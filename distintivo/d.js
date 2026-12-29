(async () => {
const ave=(s,abertas)=>`<g transform="translate(24 26) scale(${s})">${abertas?'<path d="M0 0c-4-9-13-13-22-10 4 2 5 4 6 6-3 0-4 1-5 2 4 1 6 3 8 5l10 3 3 10 3-10 10-3c2-2 4-4 8-5-1-1-2-2-5-2 1-2 2-4 6-6-9-3-18 1-22 10z"/>':'<path d="M-9 4c0-9 5-15 11-15 5 0 8 3 8 7l6 3-7 2c0 8-5 13-11 13-4 0-7-2-9-5l-6 1z"/>'}</g>`;
const ninho='<path d="M6 32h36c-2 8-9 12-18 12S8 40 6 32z"/><path d="M5 31l13 5M14 30l16 7M26 30l17 4M34 30L22 37" stroke="#2a1800" stroke-width="1.6"/>';
const FASES=[
 ['No ninho',ninho+'<ellipse cx="24" cy="25" rx="7" ry="8" opacity=".55"/>'],
 ['A chocar','<path d="M24 8c-8 0-13 12-13 19 0 8 6 13 13 13s13-5 13-13c0-7-5-19-13-19z"/><path d="M11 25l7 4 5-6 6 7 8-5" fill="none" stroke="#2a1800" stroke-width="2.4"/>'],
 ['Pequeno',ave(.75)+'<path d="M18 36v7M28 36v7" stroke="currentColor" stroke-width="2"/>'],
 ['Médio',ave(1.05)],
 ['Grande',ave(1.35)],
 ['A voar',ave(1,true)]];
  const $ = id => document.getElementById(id), codigo = new URLSearchParams(location.search).get('c') || '';
  let d = null;
  try { const r = await fetch('/api/distintivo?c=' + encodeURIComponent(codigo)); if (r.ok) d = await r.json(); } catch {}
  // Sem dados, mostra só o convite: nunca uma mensagem de erro a quem visita.
  if (d) {
    const [fase, desenho] = FASES[d.fase] || FASES[0];
    $('nome').textContent = d.nome; $('fase').textContent = fase;
    $('ave').innerHTML = '<svg viewBox="0 0 48 48" fill="currentColor">' + desenho + '</svg>';
    if (d.foto) $('foto').style.backgroundImage = 'url(' + d.foto + ')'; else $('foto').textContent = d.nome.charAt(0);
    if (d.mestre) { $('mestre').innerHTML = '<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>Mestre da Jornada'; $('mestre').hidden = false; }
    $('pessoa').hidden = false;
  }
  if (/^[A-Z0-9]{4,8}$/i.test(codigo)) $('mais').href += '?convite=' + encodeURIComponent(codigo.toUpperCase());
})();
