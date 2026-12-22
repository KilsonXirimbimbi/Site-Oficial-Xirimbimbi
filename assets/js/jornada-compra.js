(() => {
  const c = window.SITE_CONFIG || {};
  const modal = document.getElementById('purchase-modal');
  const openModal = () => { modal.classList.add('open'); document.body.classList.add('purchase-modal-open'); };
  const closeModal = () => { modal.classList.remove('open'); document.body.classList.remove('purchase-modal-open'); };
  document.querySelectorAll('[data-modal-open=\"purchase-modal\"]').forEach(button => button.addEventListener('click', event => { event.preventDefault(); openModal(); }));
  modal.querySelectorAll('[data-modal-close]').forEach(button => button.addEventListener('click', closeModal));
  modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
  const angola = document.getElementById('journey-buy-angola');
  const hotmart = document.getElementById('journey-buy-hotmart');
  const termsCheck=document.getElementById('journey-terms-check');
  const termsLink=document.getElementById('journey-terms-link');
  if(termsLink)termsLink.addEventListener('click',e=>{e.preventDefault();closeModal();const trigger=document.querySelector('[data-terms-open],#terms-open');if(trigger)trigger.click();else{const footerLink=document.querySelector('a[href*="termos"],button[data-terms]');if(footerLink)footerLink.click();else alert('Consulta os Termos de utilização e serviço no rodapé do site.');}});
  const updateTerms=()=>[angola,hotmart].forEach(a=>{const on=!!termsCheck.checked;a.style.opacity=on?'1':'.45';a.style.pointerEvents=on?'auto':'none';a.setAttribute('aria-disabled',String(!on));});
  termsCheck.addEventListener('change',updateTerms);updateTerms();
  if (c.WHATSAPP_NUMBER) {
    const number = String(c.WHATSAPP_NUMBER).replace(/\D/g, '');
    const message = c.WHATSAPP_MESSAGE_JORNADA || 'Olá! Quero comprar a Jornada do Criador em Angola.';
    angola.href = 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
    angola.target = '_blank';
    angola.rel = 'noopener noreferrer';
  } else {
    angola.addEventListener('click', e => { e.preventDefault(); alert('O contacto de WhatsApp ainda não está configurado.'); });
  }
  if (c.HOTMART_URL && /^https:\/\//i.test(c.HOTMART_URL)) {
    hotmart.href = c.HOTMART_URL;
    hotmart.target = '_blank';
    hotmart.rel = 'noopener noreferrer';
  } else {
    hotmart.addEventListener('click', e => { e.preventDefault(); alert('O checkout da Hotmart ainda não está configurado.'); });
  }
})();
