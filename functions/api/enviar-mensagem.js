// Envia um e-mail ou um WhatsApp a um contacto, directamente do painel (só administradores).
import { erro, cab, admin, email, registar, assinar } from '../_lib/envio.js';

export async function onRequestPost({ request, env }) {
  if (!await admin(request, env)) return erro('Sessão inválida ou sem permissão', 403);
  let dados = {}, ficheiro = null;
  if ((request.headers.get('Content-Type') || '').startsWith('multipart/')) {
    const f = await request.formData();
    dados = Object.fromEntries(['canal', 'contacto', 'assunto', 'texto', 'modelo', 'assinado'].map(n => [n, String(f.get(n) || '')]));
    const x = f.get('ficheiro'); if (x && x.size) ficheiro = x;
  } else dados = await request.json().catch(() => ({}));
  const { canal, contacto, assunto, texto, modelo } = dados;
  if (!['email', 'whatsapp'].includes(canal) || !contacto) return erro('Pedido incompleto');
  if (!texto?.trim() && !modelo && !ficheiro) return erro('Escreve a mensagem ou escolhe um ficheiro');
  let tipo = null;
  if (ficheiro) {
    if (canal === 'email' && ficheiro.size > 18 * 1048576) return erro('Anexo acima de 18 MB (limite para e-mail).');
    tipo = tipoDeMedia(ficheiro.type);
    if (canal === 'whatsapp' && !tipo) return erro(`Tipo de ficheiro não aceite pelo WhatsApp: ${ficheiro.type || 'desconhecido'}`);
    const max = tipo === 'image' ? 5 : 16;
    if (canal === 'whatsapp' && ficheiro.size > max * 1048576) return erro(`Ficheiro demasiado grande. Máximo ${max} MB para este tipo.`);
  }
  const [c] = await (await fetch(`${env.SUPABASE_URL}/rest/v1/contacts?id=eq.${encodeURIComponent(contacto)}&select=id,email,phone`, { headers: cab(env) })).json().catch(() => []);
  if (!c) return erro('Contacto não encontrado', 404);
  let destino;
  if (canal === 'email') {
    if (!c.email) return erro('Este contacto não tem e-mail');
    destino = c.email;
    const bl = await fetch(`${env.SUPABASE_URL}/rest/v1/comunicacao_bloqueios?select=destino&canal=eq.email&destino=eq.${encodeURIComponent(destino.toLowerCase())}`, { headers: cab(env) });
    if (bl.ok && (await bl.json()).length) return erro('Esta pessoa pediu para não receber mensagens.', 403);
    const e = await email(env, destino, assunto?.trim() || 'Mensagem de Xirimbimbi', dados.assinado ? texto.trim() : assinar(String(texto || '').trim()), ficheiro && { filename: ficheiro.name, content: await base64(ficheiro) });
    if (!e.ok) return erro(e.motivo, 502);
  } else {
    destino = String(c.phone || '').replace(/\D/g, '');
    if (!destino) return erro('Este contacto não tem telefone');
    if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) return erro('Faltam WHATSAPP_TOKEN e WHATSAPP_PHONE_ID no Cloudflare', 501);
    const base = `https://graph.facebook.com/${env.WHATSAPP_API_VERSION || 'v25.0'}/${env.WHATSAPP_PHONE_ID}`;
    const auth = { Authorization: `Bearer ${env.WHATSAPP_TOKEN}` };
    const enviar = async corpo => {
      const r = await fetch(`${base}/messages`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to: destino, ...corpo }) });
      return r.ok ? null : (await r.json().catch(() => ({}))).error?.message || String(r.status);
    };
    if (ficheiro) {
      const f = new FormData();
      f.append('messaging_product', 'whatsapp'); f.append('type', ficheiro.type); f.append('file', ficheiro, ficheiro.name);
      const u = await fetch(`${base}/media`, { method: 'POST', headers: auth, body: f });
      const m = await u.json().catch(() => ({}));
      if (!u.ok || !m.id) return erro(`WhatsApp (envio do ficheiro): ${m.error?.message || u.status}`, 502);
      const legenda = texto?.trim();
      const falha = await enviar({ type: tipo, [tipo]: { id: m.id, ...(legenda && tipo !== 'audio' ? { caption: legenda } : {}), ...(tipo === 'document' ? { filename: ficheiro.name } : {}) } });
      if (falha) return erro(`WhatsApp: ${falha}`, 502);
      // O áudio não aceita legenda: o texto segue numa segunda mensagem.
      if (legenda && tipo === 'audio') { const f2 = await enviar({ type: 'text', text: { body: legenda } }); if (f2) return erro(`O áudio seguiu, mas o texto não: ${f2}`, 502); }
    } else {
    const corpo = modelo ? { type: 'template', template: { name: modelo, language: { code: env.WHATSAPP_TEMPLATE_LANG || 'pt_PT' } } } : { type: 'text', text: { body: texto.trim() } };
    const falha = await enviar(corpo);
    if (falha) return erro(`WhatsApp: ${falha}`, 502);
    }
  }
  await registar(env, { canal, destino, assunto: assunto || null, texto: [ficheiro && `Ficheiro: ${ficheiro.name}`, texto?.trim() || (modelo && `Modelo: ${modelo}`)].filter(Boolean).join('\n'), contacto: c.id });
  return Response.json({ ok: true });
}

function tipoDeMedia(m) {
  if (['image/jpeg', 'image/png'].includes(m)) return 'image';
  if (['video/mp4', 'video/3gpp'].includes(m)) return 'video';
  if (['audio/aac', 'audio/mp4', 'audio/mpeg', 'audio/amr', 'audio/ogg'].includes(m)) return 'audio';
  if (['application/pdf', 'text/plain', 'application/msword', 'application/vnd.ms-excel', 'application/vnd.ms-powerpoint'].includes(m) || m?.startsWith('application/vnd.openxmlformats-officedocument.')) return 'document';
  return null;
}

async function base64(f) { const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }
