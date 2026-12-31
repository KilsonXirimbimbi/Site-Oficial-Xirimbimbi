/* Retorno em todo o site: botão verde quando o envio corre bem; campo e cartão a vermelho, a vibrar, quando falta algo ou falha. */
(() => {
  'use strict';
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/assets/css/retorno.css?v=780';
  (document.head || document.documentElement).append(l);
  const CARTAO = 'dialog,.c-cartao,.c-login-caixa,.panel,.card,form';
  const anima = (n, cls, ms) => { n.classList.remove(cls); void n.offsetWidth; n.classList.add(cls); clearTimeout(n['_' + cls]); n['_' + cls] = setTimeout(() => n.classList.remove(cls), ms); };
  let vibrou = 0;
  const falhar = alvo => {
    const c = alvo.closest(CARTAO) || alvo;
    anima(c, 'xi-erro', 2600);
    if (Date.now() - vibrou > 500) { vibrou = Date.now(); try { navigator.vibrate?.([70, 50, 70]); } catch {} }
  };
  // Falta informação obrigatória (validação do próprio formulário).
  document.addEventListener('invalid', e => {
    const campo = e.target;
    campo.classList.add('xi-falta'); falhar(campo);
    const limpa = () => { if (campo.checkValidity()) { campo.classList.remove('xi-falta'); campo.removeEventListener('input', limpa); campo.removeEventListener('change', limpa); } };
    campo.addEventListener('input', limpa); campo.addEventListener('change', limpa);
  }, true);
  // O envio: o que a página pede ao servidor logo a seguir a carregar em "Enviar".
  const ENVIA = /^\s*(enviar|guardar|entrar|publicar|confirmar|responder|avançar|pedir|registar|criar|marcar|adicionar)/i;
  let actual = null;
  const comecar = botao => { actual = { botao, ate: Date.now() + 1500, falta: 0, falhou: false, feito: false }; };
  document.addEventListener('submit', e => { const b = e.submitter || e.target.querySelector('button:not([type=button]),[type=submit]'); if (b) comecar(b); }, true);
  document.addEventListener('click', e => { const b = e.target.closest?.('button,[role=button],input[type=submit]'); if (b && !b.form && ENVIA.test(b.textContent || b.value || '')) comecar(b); }, true);
  // Fase 84: no "Falar comigo", o botão fica verde e diz o prazo de resposta.
  const prazo = botao => {
    const f = botao.closest('form,dialog');
    if (!f || !f.querySelector('textarea') || !f.querySelector('select[name=ddi]') || botao.dataset.prazo) return;
    const antes = botao.innerHTML, estilo = botao.getAttribute('style');
    botao.dataset.prazo = '1'; botao.textContent = 'Respondo em 3 dias úteis';
    botao.style.setProperty('background', '#1f7a45', 'important'); botao.style.setProperty('color', '#fff', 'important');
    setTimeout(() => { delete botao.dataset.prazo; botao.innerHTML = antes; estilo === null ? botao.removeAttribute('style') : botao.setAttribute('style', estilo); }, 6000);
  };
  const fechar = p => {
    if (p.feito || p.falta) return;
    setTimeout(() => {
      if (p.feito || p.falta) return; p.feito = true;
      if (p.falhou) return falhar(p.botao);
      anima(p.botao, 'xi-ok', 2400);
      prazo(p.botao);
    }, 250);
  };
  const original = window.fetch.bind(window);
  window.fetch = (pedido, op) => {
    const metodo = String(op?.method || pedido?.method || 'GET').toUpperCase(), p = actual;
    const r = original(pedido, op);
    if (!p || p.feito || Date.now() > p.ate || metodo === 'GET' || metodo === 'HEAD') return r;
    p.falta++;
    return r.then(async res => {
      let mau = !res.ok;
      if (!mau && /\/api\//.test(res.url)) { try { const j = await res.clone().json(); mau = !!(j && (j.erro || j.error || j.ok === false)); } catch {} }
      p.falhou ||= mau; p.falta--; p.ate = Date.now() + 1500; fechar(p); return res;
    }, erro => { p.falhou = true; p.falta--; fechar(p); throw erro; });
  };
})();

document.head.append(Object.assign(document.createElement('script'), { src: '/assets/js/telefone.js?v=840' }));
