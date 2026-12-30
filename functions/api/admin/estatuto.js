// O administrador define gavião, Mestre e CLUBI; a pessoa é avisada na comunidade e por e-mail.
import { erro, cab, admin, email, registar, assinar } from '../../_lib/envio.js';
const FASES = ['No ninho', 'A chocar', 'Pequeno', 'Médio', 'Grande', 'A voar'];

export async function onRequestPost({ request, env }) {
  if (!await admin(request, env)) return erro('Sessão inválida ou sem permissão', 403);
  const b = await request.json().catch(() => ({}));
  const mail = String(b.email || '').trim().toLowerCase(), msg = String(b.mensagem || '').trim().slice(0, 1000);
  const g = Number.isInteger(b.gaviao) && b.gaviao >= 0 && b.gaviao <= 5 ? b.gaviao : null;
  if (!mail) return erro('Falta o e-mail');
  if (!b.ver && g === null && typeof b.mestre !== 'boolean' && typeof b.clubi !== 'boolean' && !msg) return erro('Escolhe pelo menos uma coisa');
  const api = (c, o = {}) => fetch(`${env.SUPABASE_URL}/rest/v1/${c}`, { ...o, headers: { ...cab(env), ...(o.prefer ? { Prefer: o.prefer } : {}) } });
  const ler = async c => { const r = await api(c); if (!r.ok) throw new Error(c.split('?')[0]); return r.json(); };
  const gravar = async (c, method, body, prefer) => { const r = await api(c, { method, body: body && JSON.stringify(body), prefer }); if (!r.ok) throw new Error(c.split('?')[0]); };
  const feito = []; let p;
  try {
    [p] = await ler(`profiles?email=ilike.${encodeURIComponent(mail.replace(/[\\%_*]/g, '\\$&'))}&select=*&limit=1`);
    if (!p) return erro('Não há conta com esse e-mail', 404);
    const compras = async () => new Set((await ler(`indicacoes?referrer=eq.${p.id}&valida=is.true&transacao=not.like.manual-*&select=email`)).map(x => String(x.email).toLowerCase())).size;
    if (b.ver) {
      const [reais, todas, k, c] = await Promise.all([compras(), ler(`indicacoes?referrer=eq.${p.id}&valida=is.true&select=email`), ler(`crias?user_id=eq.${p.id}&select=user_id`), ler(`clubi_membros?user_id=eq.${p.id}&select=estado`)]);
      return Response.json({ reais: Math.min(5, reais), fase: Math.min(5, new Set(todas.map(x => String(x.email).toLowerCase())).size), mestre: !!k.length, clubi: c[0]?.estado === 'activo' });
    }
    if (g !== null) {
      // As linhas "manual-" completam as compras reais até à fase escolhida.
      await gravar(`indicacoes?referrer=eq.${p.id}&transacao=like.manual-*`, 'DELETE');
      const reais = await compras();
      const linhas = Array.from({ length: Math.max(0, g - reais) }, (_, i) => ({ transacao: `manual-${p.id}-${i}`, referrer: p.id, email: `manual-${i}@estatuto.local`, valida: true }));
      if (linhas.length) await gravar('indicacoes', 'POST', linhas);
      feito.push(`O teu gavião está agora na fase "${FASES[Math.min(5, Math.max(g, reais))]}".`);
    }
    if (b.mestre) { await gravar('crias?on_conflict=user_id', 'POST', { user_id: p.id }, 'resolution=ignore-duplicates'); feito.push('És Mestre da Jornada.'); }
    if (b.mestre === false) { await gravar(`crias?user_id=eq.${p.id}`, 'DELETE'); feito.push('O teu estatuto de Mestre da Jornada foi retirado.'); }
    if (b.clubi === false) { await gravar(`clubi_membros?user_id=eq.${p.id}`, 'PATCH', { estado: 'removido' }); feito.push('O teu acesso ao CLUBI foi retirado.'); }
    if (b.clubi) {
      const [m] = await ler(`clubi_membros?user_id=eq.${p.id}&select=user_id`);
      if (m) await gravar(`clubi_membros?user_id=eq.${p.id}`, 'PATCH', { estado: 'activo' });
      else await gravar('clubi_membros', 'POST', { user_id: p.id, email: mail, nome: p.full_name || p.nome || p.name || mail.split('@')[0], entrada_gratuita: true });
      feito.push('Já fazes parte do CLUBI: xirimbimbi.com/clubi/membros');
    }
  } catch (e) { return erro(`Não gravou em "${e.message}". ${feito.length ? 'Ficou feito: ' + feito.join(' ') : 'Nada foi avisado.'}`, 500); }
  const texto = [...feito, msg].filter(Boolean).join('\n');
  const n = await api('xiri_notificacoes', { method: 'POST', body: JSON.stringify({ user_id: p.id, texto }) });
  const e = await email(env, mail, 'Novidade na tua conta', assinar(texto));
  if (e.ok) await registar(env, { canal: 'email', destino: mail, assunto: 'Novidade na tua conta', texto });
  return Response.json({ comunidade: n.ok, email: e.ok, motivo: e.motivo });
}
