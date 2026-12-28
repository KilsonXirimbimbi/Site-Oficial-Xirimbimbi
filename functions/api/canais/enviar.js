// Envia UMA mensagem a UM destinatário por UM canal e regista o resultado.
import { json, config, db, exigirAdmin, tokenGoogle, numeroWa } from './_comum.js';
import { email } from '../../_lib/envio.js';
import { emailHtml } from '../../_lib/marca.js';

const LIMITES = { 'image/jpeg': 5, 'image/png': 5, 'video/mp4': 16, 'video/3gpp': 16, 'audio/aac': 16, 'audio/mp4': 16, 'audio/mpeg': 16, 'audio/amr': 16, 'audio/ogg': 16, 'application/pdf': 100 };
const MB = 1048576, LIMITE_EMAIL = 18 * MB;
const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const utf = t => new TextEncoder().encode(t);
const linhas = s => s.replace(/.{76}/g, '$&\r\n');
const cab = s => String(s).replace(/[\r\n"]/g, ' ');

export function mime({ de, para, assunto, texto, ficheiro }) {
  const topo = `${de ? 'From: ' + cab(de) + '\r\n' : ''}To: ${cab(para)}\r\nSubject: =?UTF-8?B?${b64(utf(cab(assunto)))}?=\r\nMIME-Version: 1.0\r\n`;
  // Texto simples e versão com a identidade visual.
  const alt = 'alt' + crypto.randomUUID().replace(/-/g, '');
  const parte = (tipo, t) => `--${alt}\r\nContent-Type: ${tipo}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${linhas(b64(utf(t)))}\r\n`;
  const corpo = `Content-Type: multipart/alternative; boundary="${alt}"\r\n\r\n${parte('text/plain', texto || '')}${parte('text/html', emailHtml(texto || '', undefined, assunto))}--${alt}--`;
  if (!ficheiro) return topo + corpo;
  const l = 'xiri' + crypto.randomUUID().replace(/-/g, '');
  return `${topo}Content-Type: multipart/mixed; boundary="${l}"\r\n\r\n--${l}\r\n${corpo}\r\n--${l}\r\nContent-Type: ${cab(ficheiro.tipo)}\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; filename*=UTF-8''${encodeURIComponent(ficheiro.nome)}\r\n\r\n${linhas(b64(ficheiro.bytes))}\r\n--${l}--`;
}

async function destinatario(env, tipo, id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  if (tipo === 'membro') { const r = await db(env, '/auth/v1/admin/users/' + id); return r.ok && r.j ? { email: r.j.email, telefone: null, marketing: null } : null; }
  const r = await db(env, '/rest/v1/contacts?select=email,phone,consent_marketing&id=eq.' + id);
  const c = r.j && r.j[0];
  return c ? { email: c.email, telefone: c.phone, marketing: c.consent_marketing } : null;
}

async function porEmail(env, d) {
  if (env.RESEND_API_KEY) {
    const r = await email(env, d.para, d.assunto || 'Mensagem de Xirimbimbi', d.texto || '', d.ficheiro && { filename: d.ficheiro.nome, content: b64(d.ficheiro.bytes) });
    if (!r.ok) throw new Error(r.motivo);
    return {};
  }
  const token = await tokenGoogle(env);
  const msg = mime({ de: config(env).gDe, para: d.para, assunto: d.assunto || 'Mensagem de Xirimbimbi', texto: d.texto, ficheiro: d.ficheiro });
  const r = await fetch('https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=media', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'message/rfc822' }, body: msg });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Gmail: ' + (j.error?.message || r.status));
  return { externo: j.id };
}

async function porWhatsApp(env, d) {
  const c = config(env), base = `https://graph.facebook.com/${c.waVersao}/${c.waPhone}`, auth = { Authorization: 'Bearer ' + c.waToken };
  let mediaId = d.mediaId, tipoMedia = d.mediaTipo;
  if (d.ficheiro && !mediaId) {
    const f = new FormData(); f.append('messaging_product', 'whatsapp'); f.append('type', d.ficheiro.tipo);
    f.append('file', new Blob([d.ficheiro.bytes], { type: d.ficheiro.tipo }), d.ficheiro.nome);
    const u = await fetch(base + '/media', { method: 'POST', headers: auth, body: f }); const uj = await u.json().catch(() => ({}));
    if (!u.ok) throw new Error('WhatsApp (ficheiro): ' + (uj.error?.message || u.status));
    mediaId = uj.id;
    const t = d.ficheiro.tipo.split('/')[0]; tipoMedia = ['image', 'video', 'audio'].includes(t) ? t : 'document';
  }
  let corpo;
  if (d.modelo) {
    corpo = { type: 'template', template: { name: d.modelo, language: { code: d.lingua || 'pt_PT' } } };
    if (mediaId) corpo.template.components = [{ type: 'header', parameters: [{ type: tipoMedia, [tipoMedia]: { id: mediaId } }] }];
  } else if (mediaId) {
    corpo = { type: tipoMedia, [tipoMedia]: { id: mediaId, ...(tipoMedia !== 'audio' && d.texto ? { caption: d.texto.slice(0, 1024) } : {}) } };
  } else corpo = { type: 'text', text: { body: d.texto } };
  const enviar = async b => { const r = await fetch(base + '/messages', { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to: d.para, ...b }) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error('WhatsApp: ' + (j.error?.message || r.status)); return j.messages?.[0]?.id; };
  const externo = await enviar(corpo);
  // O áudio não aceita legenda: o texto segue numa segunda mensagem.
  if (!d.modelo && tipoMedia === 'audio' && d.texto) await enviar({ type: 'text', text: { body: d.texto } });
  return { externo, mediaId, mediaTipo: tipoMedia };
}

export async function onRequestPost({ request, env }) {
  const a = await exigirAdmin(request, env); if (a.erro) return a.erro;
  const f = await request.formData().catch(() => null); if (!f) return json({ erro: 'Pedido inválido.' }, 400);
  const v = n => String(f.get(n) || '').trim();
  const canal = v('canal'), tipo = v('tipo'), id = v('id'), chave = v('chave'), texto = v('texto'), modelo = v('modelo'), campanha = v('campanha') === '1';
  if (!['email', 'whatsapp'].includes(canal) || !['contacto', 'membro'].includes(tipo) || !/^[\w-]{8,64}$/.test(chave)) return json({ erro: 'Pedido inválido.' }, 400);
  const fic = f.get('ficheiro');
  const ficheiro = fic && typeof fic !== 'string' && fic.size ? { nome: fic.name || 'anexo', tipo: fic.type.split(';')[0] || 'application/octet-stream', bytes: new Uint8Array(await fic.arrayBuffer()) } : null;
  const mediaId = v('media_id') || null;
  if (!texto && !ficheiro && !modelo && !mediaId) return json({ erro: 'Escreve uma mensagem ou junta um ficheiro.' }, 400);
  if (texto.length > 4000) return json({ erro: 'A mensagem passa dos 4000 caracteres.' }, 400);

  const c = config(env);
  if (canal === 'whatsapp') {
    const falta = [!c.waToken && 'WHATSAPP_ACCESS_TOKEN', !c.waPhone && 'WHATSAPP_PHONE_NUMBER_ID', !c.waVersao && 'WHATSAPP_API_VERSION'].filter(Boolean);
    if (falta.length) return json({ estado: 'falhou', erro: 'WhatsApp não configurado. Falta no Cloudflare: ' + falta.join(', ') + '.' });
    if (ficheiro) { const max = LIMITES[ficheiro.tipo]; if (!max) return json({ estado: 'falhou', erro: 'O WhatsApp não aceita este formato: ' + ficheiro.tipo + '.' }); if (ficheiro.bytes.length > max * MB) return json({ estado: 'falhou', erro: 'Ficheiro acima de ' + max + ' MB (limite do WhatsApp).' }); }
  } else if (ficheiro && ficheiro.bytes.length > LIMITE_EMAIL) return json({ estado: 'falhou', erro: 'Anexo acima de 18 MB (limite para e-mail).' });

  const p = await destinatario(env, tipo, id); if (!p) return json({ estado: 'falhou', erro: 'Destinatário não encontrado.' });
  const para = canal === 'email' ? String(p.email || '').toLowerCase() : numeroWa(p.telefone);
  if (!para || (canal === 'whatsapp' && (para.length < 8 || para.length > 15))) return json({ estado: 'falhou', erro: canal === 'email' ? 'Sem e-mail.' : 'Sem número válido.' });

  const bloq = await db(env, `/rest/v1/comunicacao_bloqueios?select=destino&canal=eq.${canal}&destino=eq.${encodeURIComponent(para)}`);
  if (!bloq.ok) return json({ erro: 'Falta correr database/v51-canais.sql no Supabase.' }, 500);
  if (bloq.j.length) return json({ estado: 'falhou', erro: 'Esta pessoa pediu para não receber mensagens.' });
  if (canal === 'email' && campanha && p.marketing === false) return json({ estado: 'falhou', erro: 'Sem consentimento para campanhas.' });
  if (canal === 'whatsapp') {
    if (modelo) {
      const ok = await db(env, '/rest/v1/wa_consentimentos?select=contacto&contacto=eq.' + id);
      if (!ok.j || !ok.j.length) return json({ estado: 'falhou', erro: 'Sem consentimento registado para WhatsApp.' });
    } else {
      const desde = new Date(Date.now() - 864e5).toISOString();
      const jan = await db(env, `/rest/v1/comunicacoes?select=id&direcao=eq.entrada&canal=eq.whatsapp&destino=eq.${para}&criado=gte.${desde}&limit=1`);
      if (!jan.j || !jan.j.length) return json({ estado: 'falhou', erro: 'Fora da janela de 24 horas: usa um modelo aprovado pela Meta.' });
    }
  }

  // Protecção contra envios repetidos: uma chave só envia uma vez por canal e destinatário.
  const linha = { chave, canal, destino_tipo: tipo, destino_id: id, destino: para, assunto: v('assunto') || null, texto: texto || null, modelo: modelo || null, anexo_nome: ficheiro?.nome || v('anexo_nome') || null, estado: 'em_processamento', autor: a.user.id };
  let reg = await db(env, '/rest/v1/comunicacoes', { method: 'POST', body: linha, prefer: 'return=representation' });
  if (reg.status === 409) reg = await db(env, `/rest/v1/comunicacoes?chave=eq.${chave}&canal=eq.${canal}&destino_id=eq.${id}&estado=eq.falhou`, { method: 'PATCH', body: { ...linha, erro: null }, prefer: 'return=representation' });
  if (!reg.ok) return json({ erro: 'Não foi possível registar o envio. Falta correr database/v51-canais.sql?' }, 500);
  if (!reg.j.length) return json({ estado: 'repetido', erro: 'Este envio já foi feito.' });
  const rid = reg.j[0].id;

  let res;
  try {
    const r = canal === 'email' ? await porEmail(env, { para, assunto: v('assunto'), texto, ficheiro })
      : await porWhatsApp(env, { para, texto, ficheiro, mediaId, mediaTipo: v('media_tipo'), modelo, lingua: v('lingua') });
    res = { estado: 'enviado', media_id: r.mediaId, media_tipo: r.mediaTipo };
    await db(env, '/rest/v1/comunicacoes?id=eq.' + rid, { method: 'PATCH', body: { estado: 'enviado', externo_id: r.externo || null } });
  } catch (e) {
    res = { estado: 'falhou', erro: String(e.message || e) };
    await db(env, '/rest/v1/comunicacoes?id=eq.' + rid, { method: 'PATCH', body: { estado: 'falhou', erro: res.erro.slice(0, 500) } });
  }
  return json(res);
}
