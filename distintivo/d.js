(async () => {
const ave=(s,abertas)=>`<g transform="translate(24 26) scale(${s})">${abertas?'<path d="M0 0c-4-9-13-13-22-10 4 2 5 4 6 6-3 0-4 1-5 2 4 1 6 3 8 5l10 3 3 10 3-10 10-3c2-2 4-4 8-5-1-1-2-2-5-2 1-2 2-4 6-6-9-3-18 1-22 10z"/>':'<path d="M-9 4c0-9 5-15 11-15 5 0 8 3 8 7l6 3-7 2c0 8-5 13-11 13-4 0-7-2-9-5l-6 1z"/>'}</g>`;
const ninho='<path d="M6 32h36c-2 8-9 12-18 12S8 40 6 32z"/><path d="M5 31l13 5M14 30l16 7M26 30l17 4M34 30L22 37" stroke="#2a1800" stroke-width="1.6"/>';
const FASES=[
 ['No ninho',ninho+'<ellipse cx="24" cy="25" rx="7" ry="8" opacity=".55"/>'],
 ['A chocar','<path d="M24 8c-8 0-13 12-13 19 0 8 6 13 13 13s13-5 13-13c0-7-5-19-13-19z"/><path d="M11 25l7 4 5-6 6 7 8-5" fill="none" stroke="#2a1800" stroke-width="2.4"/>'],
  ['Pequeno','<circle cx="24" cy="29" r="10"/><circle cx="24" cy="17" r="8"/><path d="M22 9l2-5 2 5M31 16l6 3-6 2M19 38v6M29 38v6" stroke="currentColor" stroke-width="2"/><circle cx="27" cy="15" r="1.8" fill="#2a1800"/>'],
 ['Médio','<path d="M29 7c6 0 9 4 9 8l6 2-7 3c0 11-6 17-13 18L8 47l7-15c-2-9 3-15 9-16 0-5 1-9 5-9z"/><path d="M19 24c8 0 11 5 8 11-5 0-9-4-8-11z" fill="#2a1800" opacity=".55"/><path d="M22 38v7M29 36v8M5 45h38" stroke="currentColor" stroke-width="2"/><circle cx="32" cy="13" r="1.6" fill="#2a1800"/>'],
 ['Grande','<path d="M24 3c5 0 7 4 7 8l-2 4c9 1 16 9 17 22l-6-5 1 9-6-6-2 8-3-6-2 9h-8l-2-9-3 6-2-8-6 6 1-9-6 5C3 24 10 16 19 15c-3-6-1-12 5-12z"/><path d="M24 9l5 1c0 4-2 6-4 6z" fill="#2a1800"/><circle cx="21" cy="9" r="1.6" fill="#2a1800"/><path d="M20 46h-4M28 46h4" stroke="currentColor" stroke-width="2"/>'],
 ['A voar',ave(1,true)]];
  const $ = id => document.getElementById(id), codigo = new URLSearchParams(location.search).get('c') || '';
  let d = null;
  try { const r = await fetch('/api/distintivo?c=' + encodeURIComponent(codigo)); if (r.ok) d = await r.json(); } catch {}
  // Sem dados, mostra só o convite: nunca uma mensagem de erro a quem visita.
  if (!d?.nome && !codigo) return location.replace('/jornada-do-criador/');
  if (d?.nome) {
    const [fase, desenho] = FASES[d.fase] || FASES[0];
    $('nome').textContent = d.nome; $('titulo').innerHTML = d.mestre ? '<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>Mestre da Jornada' : 'Criador em voo';
    $('fase').textContent = 'O meu gavião: ' + fase;
    $('trilho').innerHTML = FASES.map(([n, s], i) => `<li class="${i < d.fase ? 'feito' : i === d.fase ? 'agora' : ''}"><svg viewBox="0 0 48 48" fill="currentColor">${s}</svg><br>${n}</li>`).join('');
    if (d.foto) $('foto').style.backgroundImage = 'url(' + d.foto + ')'; else $('foto').textContent = d.nome.charAt(0);
    $('desc').innerHTML = '<b>' + (Number(d.desconto) || 0) + '%</b><span>de desconto</span><span>Tocar para ver</span>';
    $('pessoa').hidden = false;
  }
  if (/^[A-Z0-9]{4,8}$/i.test(codigo)) { $('cod').textContent = codigo.toUpperCase(); $('convite').hidden = false; $('copiar').onclick = async e => { try { await navigator.clipboard.writeText(codigo.toUpperCase()); e.target.textContent = 'Copiado'; } catch { e.target.textContent = 'Copia à mão: ' + codigo.toUpperCase(); } }; }
  if (/^[A-Z0-9]{4,8}$/i.test(codigo)) $('mais').href += '?convite=' + encodeURIComponent(codigo.toUpperCase());
  $('desc').href = $('mais').getAttribute('href');
})();
