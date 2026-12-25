// Envia o cupão de Natal por e-mail a quem está na lista, com ou sem conta (só administradores).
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
  const mudar = (filtro, dados) => fetch(rest('natal_lista?' + filtro), { method: 'PATCH', headers: cab(env), body: JSON.stringify(dados) });
  if (repetirFalhas) await mudar('enviado_em=is.null', { falha: null });

  const r = await fetch(rest('natal_lista?enviado_em=is.null&falha=is.null&select=email&order=criado&limit=10'), { headers: cab(env) });
  if (!r.ok) return erro('Corre o ficheiro v12-natal-email.sql no Supabase.');
  const lista = await r.json();
  const data = k.ate ? `\nVálido até ${k.ate.split('-').reverse().join('/')}.` : '';
  const texto = assinar(`Feliz Natal. Como entraste cedo, tens ${k.percentagem}% de desconto na Jornada do Criador.\n\nCódigo: ${k.codigo}${k.link ? '\nComprar: ' + k.link : ''}${data}\n\nSe não quiseres receber mais mensagens, responde a este e-mail a dizer.`);
  let enviados = 0; const falhas = [];
  for (const { email: para } of lista) {
    const e = await email(env, para, `O teu presente de Natal: ${k.percentagem}% na Jornada do Criador`, texto);
    const filtro = 'email=eq.' + encodeURIComponent(para);
    if (e.ok) { enviados++; await mudar(filtro, { enviado_em: new Date().toISOString() }); await registar(env, { canal: 'email', destino: para, assunto: 'Cupão de Natal', texto }); }
    else { falhas.push({ email: para, motivo: e.motivo }); await mudar(filtro, { falha: e.motivo.slice(0, 300) }); break; }
    await new Promise(ok => setTimeout(ok, 600));
  }
  const c = await fetch(rest('natal_lista?enviado_em=is.null&falha=is.null&select=email'), { headers: { ...cab(env), Prefer: 'count=exact', Range: '0-0' } });
  const restantes = Number((c.headers.get('content-range') || '/0').split('/')[1]) || 0;
  return Response.json({ enviados, falhas, restantes });
}
