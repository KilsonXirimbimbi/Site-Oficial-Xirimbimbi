/* Fase 83: mais países dentro do selector de indicativo que o site já tem. Sem campos novos. */
(() => {
  const P = 'AO244 PT351 BR55 MZ258 CV238 ST239 GW245 TL670 GQ240 ZA27 NA264 CD243 CG242 ZM260 ZW263 BW267 NG234 GH233 KE254 TZ255 SN221 CI225 CM237 GA241 MA212 EG20 US1 CA1 MX52 AR54 CL56 CO57 PE51 UY598 VE58 GB44 IE353 FR33 ES34 DE49 IT39 NL31 BE32 LU352 CH41 AT43 SE46 NO47 DK45 PL48 RU7 TR90 AE971 SA966 IN91 CN86 JP81 KR82 AU61 NZ64'.split(' ');
  const nomes = new Intl.DisplayNames(['pt-PT'], { type: 'region' });
  // Fase 84: "falar comigo no" passa a "por".
  const textos = () => document.querySelectorAll('form label, form legend, form label span').forEach(n => n.childNodes.forEach(t => {
    if (t.nodeType !== 3) return;
    const v = t.data.replace(/(falar comigo) no\b/i, '$1 por').replace(/^(\s*)ou no(?= e-?mail)/i, '$1Ou por');
    if (v !== t.data) t.data = v;
  }));
  const ver = () => document.querySelectorAll('select[name=ddi]:not([data-pais])').forEach(s => {
    s.dataset.pais = '1';
    const ha = new Set([...s.options].map(o => o.value)), usados = new Set([...s.options].map(o => o.textContent.split(/[ /]/)[0]));
    const g = document.createElement('optgroup'); g.label = 'Outros países';
    P.map(x => [x.slice(0, 2), '+' + x.slice(2), nomes.of(x.slice(0, 2))])
      .filter(([c, n]) => !usados.has(c) && !(c === 'GB' && ha.has('+44')) && !(c === 'CA' && ha.has('+1')))
      .sort((a, b) => a[2].localeCompare(b[2], 'pt'))
      .forEach(([c, n, pais]) => g.append(new Option(`${c} ${n} · ${pais}`, n)));
    if (g.children.length) s.append(g);
  });
  const comecar = () => { textos(); ver(); new MutationObserver(() => { textos(); ver(); }).observe(document.body, { childList: true, subtree: true }); };
  document.body ? comecar() : addEventListener('DOMContentLoaded', comecar);
})();
