// Envia o cupão de Natal por e-mail aos Membros especiais com e-mail (só administradores).
// Envia 10 de cada vez para não passar os limites do Cloudflare e do Resend.
import { erro, cab, admin, email, registar, assinar } from '../_lib/envio.js';

export async function onRequestPost({ request, env }) {
  if (!await admin(request, env)) return erro('Sessão inválida ou sem permissão', 403);
  const { repetirFalhas } = await request.json().catch(() => ({}));
  const rest = c => `${env.SUPABASE_URL}/rest/v1/${c}`;
  const [k] = await (await fetch(rest('cupoes?slot=eq.natal&select=*'), { headers: cab(env) })).json().catch(() => []);
  if (!k?.activo || !k.codigo) return erro('Activa o cupão "natal" em Cupões e preenche o código.');
  const hoje = new Date(Date.now() + 3600e3).toISOString().slice(0, 10); // hora de Angola
  if (k.ate && k.ate < hoje) return erro(`O cupão de Natal terminou em ${k.ate}. Muda a data em Cupões.`);
  const mudar = (filtro, dados) => fetch(rest('membros_especiais?' + filtro), { method: 'PATCH', headers: cab(env), body: JSON.stringify(dados) });
  if (repetirFalhas) await mudar('natal_enviado_em=is.null', { natal_falha: null });

  const r = await fetch(rest('membros_especiais?select=contact_id,contacts(email)&natal_enviado_em=is.null&natal_falha=is.null&order=desde&limit=1000'), { headers: cab(env) });
  if (!r.ok) return erro('Corre o ficheiro database/v70.sql no Supabase.');
  const b = await fetch(rest('comunicacao_bloqueios?canal=eq.email&select=destino'), { headers: cab(env) });
  if (!b.ok && b.status !== 404) return erro('Não consegui confirmar quem pediu para não receber. Nada foi enviado.', 502);
  const fora = new Set((b.ok ? await b.json() : []).map(x => String(x.destino).toLowerCase()));
  const porEnviar = (await r.json()).map(x => ({ id: x.contact_id, email: String(x.contacts?.email || '').trim().toLowerCase() })).filter(x => x.email && !fora.has(x.email));
  const data = k.ate ? `\nVálido até ${k.ate.split('-').reverse().join('/')}.` : '';
  const texto = assinar(`Feliz Natal. Como és membro especial, tens ${k.percentagem}% de desconto na Jornada do Criador.\n\nCódigo: ${k.codigo}${k.link ? '\nComprar: ' + k.link : ''}${data}\n\nSe não quiseres receber mais mensagens, responde a este e-mail a dizer.`);
  let enviados = 0; const falhas = [];
  for (const { id, email: para } of porEnviar.slice(0, 10)) {
    const e = await email(env, para, `O teu presente de Natal: ${k.percentagem}% na Jornada do Criador`, texto);
    const filtro = 'contact_id=eq.' + id;
    if (e.ok) { enviados++; await mudar(filtro, { natal_enviado_em: new Date().toISOString() }); await registar(env, { canal: 'email', destino: para, assunto: 'Cupão de Natal', texto }); }
    else { falhas.push({ email: para, motivo: e.motivo }); await mudar(filtro, { natal_falha: e.motivo.slice(0, 300) }); break; }
    await new Promise(ok => setTimeout(ok, 600));
  }
  return Response.json({ enviados, falhas, restantes: porEnviar.length - enviados - falhas.length });
}
