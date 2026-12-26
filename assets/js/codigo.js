// Entrada com código de 6 dígitos enviado por e-mail. Resolve quando o código é aceite.
// Mudar para true só depois de configurar o e-mail no Supabase.
window.XIRI_CODIGO_ACTIVO = false;
window.XiriCodigo = function (sb, email, onde) {
  onde.innerHTML = `<div style="max-width:380px;margin:12vh auto;padding:24px;text-align:center">
    <h2>Confirma que és tu</h2><p>Escreve o código de 6 dígitos que enviámos para o teu e-mail.</p>
    <form><input name="c" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required aria-label="Código" style="font-size:1.8rem;letter-spacing:.4em;text-align:center;width:100%;box-sizing:border-box;padding:12px">
    <p><button type="submit" style="padding:12px 28px">Confirmar</button></p></form>
    <p><button type="button" data-re style="padding:8px 16px">Enviar outro código</button> <button type="button" data-x style="padding:8px 16px">Voltar</button></p><p role="status"></p></div>`;
  const q = s => onde.querySelector(s), diz = t => q('[role=status]').textContent = t;
  const enviar = async () => {
    const re = q('[data-re]'); re.disabled = true; setTimeout(() => { re.disabled = false; }, 60000);
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error && error.status === 429) diz('Demasiados pedidos. Espera um pouco e tenta outra vez.');
    else if (error && !/signups not allowed/i.test(error.message)) diz('Não foi possível enviar o código. Tenta daqui a um minuto.');
    else diz('Se o e-mail estiver registado, o código vai a caminho. Vê também o spam.');
  };
  q('[data-re]').onclick = enviar;
  q('[data-x]').onclick = () => location.reload();
  enviar();
  return new Promise(ok => {
    q('form').onsubmit = async e => {
      e.preventDefault();
      const { error } = await sb.auth.verifyOtp({ email, token: e.target.c.value.trim(), type: 'email' });
      if (error) return diz('Código errado ou expirado.');
      ok();
    };
  });
};
