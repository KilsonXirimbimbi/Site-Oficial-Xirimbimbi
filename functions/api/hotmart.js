import { enviarPendentes } from './avisos-push.js';
// Webhook da Hotmart (versão 2.0.0). Concede/retira o acesso à Jornada.
// Segurança: valida o cabeçalho X-HOTMART-HOTTOK; idempotente (cada evento só é processado uma vez);
// um "aprovado" atrasado nunca desfaz um reembolso/chargeback que já tenha chegado.
import { json, rest, safeEqual } from '../_lib/supabase.js';
import { findUserId, generateLink, sendAccessEmail } from '../_lib/access.js';

const GRANT = new Set(['PURCHASE_APPROVED', 'PURCHASE_COMPLETE']);
const REVOKE = { PURCHASE_REFUNDED: 'refunded', PURCHASE_CHARGEBACK: 'revoked', PURCHASE_CANCELED: 'revoked', PURCHASE_CANCELLED: 'revoked' };

async function tratar({ request, env }) {
  const token = request.headers.get('x-hotmart-hottok') || '';
  if (!env.HOTMART_HOTTOK || !(await safeEqual(token, env.HOTMART_HOTTOK))) return json({ ok: false }, 401);

  let p;
  try { p = await request.json(); } catch (e) { return json({ ok: false }, 400); }

  const event = String(p.event || '');
  const data = p.data || {};
  const productId = String((data.product && data.product.id) || '');
  const buyer = data.buyer || {};
  const email = String(buyer.email || '').trim().toLowerCase();
  const transaction = String((data.purchase && (data.purchase.transaction || data.purchase.transaction_id)) || '');
  const eventId = String(p.id || (event + ':' + transaction));
  if (!event || !eventId) return json({ ok: true, ignored: 'sem evento' });

  try {
    // Idempotência recuperável: um evento que ficou em "recebido"/"erro"
    // após uma falha pode ser tentado novamente pela Hotmart.
    const mark = (status, detail) => rest(env, 'webhook_events', {
      method: 'PATCH',
      query: `?provider=eq.hotmart&event_id=eq.${encodeURIComponent(eventId)}`,
      body: { status, detail: String(detail || '').slice(0, 300) }
    });
    const ins = await rest(env, 'webhook_events', {
      method: 'POST', prefer: 'return=minimal',
      body: { provider: 'hotmart', event_id: eventId, event_type: event, external_reference: transaction ? 'hotmart-' + transaction : null, status: 'recebido' }
    });
    if (ins.status === 409) {
      const prior = await rest(env, 'webhook_events', {
        query: `?select=status&provider=eq.hotmart&event_id=eq.${encodeURIComponent(eventId)}&limit=1`
      });
      const state = prior.data && prior.data[0] && prior.data[0].status;
      if (['processado', 'ignorado', 'produto_sem_ligacao', 'dados_incompletos'].includes(state)) {
        return json({ ok: true, duplicate: true });
      }
      // "recebido" ou "erro": retoma o processamento.
    } else if (!ins.ok) {
      return json({ ok: false }, 500);
    }

    if (!GRANT.has(event) && !(event in REVOKE)) { await mark('ignorado', event); return json({ ok: true }); }

    // o produto tem de estar ligado no painel (Produtos > identificador Hotmart)
    await rest(env, 'rpc/lead_upsert', { method: 'POST', body: { p_email: email, p_name: String(buyer.name || ''), p_origin: 'hotmart-jornada' } }).catch(() => {});
    // Temporadas 2 em diante: o acesso fica ligado ao e-mail da compra.
    const temp = await rest(env, 'temporadas', { query: `?select=numero&hotmart_product_id=eq.${encodeURIComponent(productId)}&limit=1` });
    if (temp.ok && temp.data && temp.data.length) {
      if (!transaction || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { await mark('dados_incompletos', 'email/transacao'); return json({ ok: true }); }
      const anula = event in REVOKE;
      // Um reembolso prevalece: a aprovação nunca reactiva uma linha que já existe.
      const r = await rest(env, 'temporada_acessos', { method: 'POST', query: '?on_conflict=transacao,temporada',
        prefer: `resolution=${anula ? 'merge' : 'ignore'}-duplicates,return=minimal`,
        body: { temporada: temp.data[0].numero, email, transacao: transaction, status: anula ? REVOKE[event] : 'active' } });
      if (!r.ok) throw new Error('temporada_falhou');
      await mark('processado', event);
      return json({ ok: true });
    }
    const prod = await rest(env, 'products', { query: `?select=id,kind&hotmart_product_id=eq.${encodeURIComponent(productId)}&limit=1` });
    // Livro vendido na Hotmart: regista a venda; o reembolso retira-a.
    if (prod.ok && prod.data?.[0]?.kind === 'book' && transaction) {
      const ref = 'hotmart-' + transaction, price = (data.purchase && data.purchase.price) || {};
      const r = event in REVOKE
        ? await rest(env, 'financial_transactions', { method: 'DELETE', query: `?provider=eq.hotmart&external_reference=eq.${encodeURIComponent(ref)}` })
        : await rest(env, 'financial_transactions', { method: 'POST', prefer: 'resolution=ignore-duplicates,return=minimal', query: '?on_conflict=provider,external_reference,transaction_type',
          body: { provider: 'hotmart', external_reference: ref, product_id: prod.data[0].id, transaction_type: 'sale', amount: Number(price.value || 0), currency: String(price.currency_value || 'USD'), occurred_at: new Date().toISOString() } });
      if (!r.ok) throw new Error('venda_livro_falhou');
      await mark('processado', event);
      return json({ ok: true });
    }
    if (!prod.ok || !prod.data || !prod.data.length || prod.data[0].kind !== 'journey') {
      await mark('produto_sem_ligacao', productId);
      return json({ ok: true });
    }
    if (!transaction || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { await mark('dados_incompletos', 'email/transacao'); return json({ ok: true }); }

    const ref = 'hotmart-' + transaction;

    if (event in REVOKE) {
      const found = await rest(env, 'journey_entitlements', { query: `?select=id&source=eq.hotmart&external_reference=eq.${encodeURIComponent(ref)}` });
      if (!found.ok) throw new Error('consulta_acesso_falhou');
      if (found.data && found.data.length) {
        const revoked = await rest(env, 'journey_entitlements', {
          method: 'PATCH',
          query: `?source=eq.hotmart&external_reference=eq.${encodeURIComponent(ref)}`,
          body: { status: REVOKE[event] }
        });
        if (!revoked.ok) throw new Error('revogacao_falhou');
      } else {
        // Se o reembolso chegar primeiro, aguarda a conta existir para gravar a revogação.
        const uid = await rest(env, 'rpc/admin_find_user', { method: 'POST', body: { p_email: email } });
        if (!uid.ok) throw new Error('consulta_utilizador_falhou');
        // Mesmo sem conta criada, o evento fica guardado com a referência externa.
        // A aprovação posterior consulta este registo antes de conceder o acesso.
        if (uid.data) {
          const tombstone = await rest(env, 'journey_entitlements', {
            method: 'POST', prefer: 'resolution=ignore-duplicates,return=minimal',
            query: '?on_conflict=user_id,source,external_reference',
            body: { user_id: uid.data, source: 'hotmart', external_reference: ref, status: REVOKE[event] }
          });
          if (!tombstone.ok) throw new Error('registo_revogacao_falhou');
        }
      }
      // Se foi esta compra que fez a pessoa Mestre, o estatuto também sai. 404 = v69 por correr.
      const undone = await rest(env, 'rpc/mestre_anular', { method: 'POST', body: { p_transacao: ref } });
      if (!undone.ok && undone.status !== 404) throw new Error('anulacao_mestre_falhou');
      // A compra devolvida deixa de contar para quem a indicou.
      const fora = await rest(env, 'indicacoes', { method: 'PATCH', query: `?transacao=eq.${encodeURIComponent(transaction)}`, body: { valida: false } });
      if (!fora.ok && fora.status !== 404) throw new Error('anulacao_indicacao_falhou');
      await mark('processado', event);
      return json({ ok: true });
    }

    // Uma revogação/reembolso já recebido para esta transacção prevalece,
    // mesmo que tenha chegado antes da criação da conta do comprador.
    const priorRevocation = await rest(env, 'webhook_events', {
      query: `?select=event_type&provider=eq.hotmart&external_reference=eq.${encodeURIComponent(ref)}&event_type=in.(PURCHASE_REFUNDED,PURCHASE_CHARGEBACK,PURCHASE_CANCELED,PURCHASE_CANCELLED)&limit=1`
    });
    if (!priorRevocation.ok) throw new Error('consulta_eventos_anteriores_falhou');
    if (priorRevocation.data && priorRevocation.data.length) {
      await mark('ignorado', 'transaccao com revogacao anterior');
      return json({ ok: true });
    }

    // concessão
    // Conta: usa a existente ou cria uma nova. O link é gerado aqui e o e-mail sai SEMPRE pelo Resend
    // (o mesmo caminho do painel), em vez do SMTP do Supabase Auth.
    const buyerName = String(buyer.name || '').slice(0, 120);
    let userId = await findUserId(env, email);
    const invited = !userId;
    const link = await generateLink(env, { type: invited ? 'invite' : 'recovery', email, name: buyerName });
    if (!link.ok) { await mark('erro_convite', 'link_' + link.status); return json({ ok: false }, 500); } // 500: a Hotmart repete a tentativa
    userId = userId || (link.user && link.user.id);
    if (!userId) { await mark('erro_convite', 'sem_utilizador'); return json({ ok: false }, 500); }

    // nunca reactivar o que já foi reembolsado/revogado para esta transacção
    const prev = await rest(env, 'journey_entitlements', { query: `?select=status&user_id=eq.${userId}&source=eq.hotmart&external_reference=eq.${encodeURIComponent(ref)}` });
    if (prev.ok && prev.data && prev.data.length && ['refunded', 'revoked'].includes(prev.data[0].status)) {
      await mark('ignorado', 'transaccao ja ' + prev.data[0].status); return json({ ok: true });
    }
    const granted = await rest(env, 'journey_entitlements', {
      method: 'POST', prefer: 'resolution=merge-duplicates,return=minimal',
      query: '?on_conflict=user_id,source,external_reference',
      body: { user_id: userId, source: 'hotmart', external_reference: ref, status: 'active' }
    });
    if (!granted.ok) throw new Error('concessao_acesso_falhou');
    // Compra confirmada com o cupão dos Mestres: entra em Mestres e em Membros especiais.
    // O código certo está na base de dados (painel > Membros especiais > Cupões). 404 = v69 por correr.
    const coupon = String((data.purchase && data.purchase.offer && data.purchase.offer.coupon_code) || '').trim();
    let mestreFalhou = false;
    if (coupon) {
      const m = await rest(env, 'rpc/mestre_por_compra', { method: 'POST', body: { p_user: userId, p_email: email, p_name: buyerName, p_cupao: coupon, p_transacao: ref } });
      mestreFalhou = !m.ok && m.status !== 404;
    }
    // Contagem por indicação: o código de quem partilhou vem no «sck» da ligação.
    // Repetir o aviso não conta duas vezes (a transacção é única). 404 = função por instalar.
    const sck = String((data.purchase && data.purchase.origin && data.purchase.origin.sck) || '').trim();
    let contagemFalhou = false;
    if (sck) {
      const c = await rest(env, 'rpc/registar_indicacao', { method: 'POST', body: { p_codigo: sck, p_email: email, p_transacao: transaction, p_valida: true } });
      contagemFalhou = !c.ok && c.status !== 404;
    }
    // Cupão pessoal usado nesta compra: fica marcado como gasto.
    if (/^[A-Za-z0-9_-]{2,60}$/.test(coupon)) {
      const u = await rest(env, 'cupoes_pessoais', { method: 'PATCH', query: `?codigo=ilike.${encodeURIComponent(coupon.replace(/_/g, '\\_'))}`, body: { usado: true } });
      if (!u.ok && u.status !== 404) contagemFalhou = true;
    }
    // Envia o e-mail de acesso. Se falhar, o evento fica em "erro" e a Hotmart volta a tentar
    // (a concessão acima é idempotente, por isso repetir é seguro).
    await sendAccessEmail(env, { email, actionLink: link.link, name: buyerName, kind: invited ? 'invite' : 'existing' });
    // Registo financeiro (melhor esforço; nunca bloqueia o acesso). Os campos de preço vêm do payload da Hotmart.
    try {
      const price = (data.purchase && data.purchase.price) || {};
      const amount = Number(price.value);
      const cur = String(price.currency_value || price.currency || '').toUpperCase();
      if (isFinite(amount) && amount >= 0 && /^[A-Z]{3}$/.test(cur)) {
        await rest(env, 'financial_transactions', { method: 'POST', prefer: 'resolution=ignore-duplicates,return=minimal', query: '?on_conflict=provider,external_reference,transaction_type', body: { provider: 'hotmart', external_reference: ref, user_id: userId, product_id: prod.data[0].id, transaction_type: 'sale', amount, currency: cur, occurred_at: new Date().toISOString() } });
      }
    } catch (_) {}
    if (mestreFalhou) throw new Error('registo_mestre_falhou'); // o acesso já está dado; a Hotmart repete o aviso
    if (contagemFalhou) throw new Error('registo_contagem_falhou');
    await mark('processado', invited ? 'convidado' : 'acesso_concedido');
    return json({ ok: true });
  } catch (e) {
    // Não deixar o evento preso como recebido: uma notificação repetida poderá retomar.
    try {
      await rest(env, 'webhook_events', {
        method: 'PATCH',
        query: `?provider=eq.hotmart&event_id=eq.${encodeURIComponent(eventId)}`,
        body: { status: 'erro', detail: String(e && e.message || 'falha').slice(0, 300) }
      });
    } catch (_) {}
    return json({ ok: false }, 500); // a Hotmart pode voltar a tentar
  }
}

export async function onRequestPost(ctx) {
  const r = await tratar(ctx);
  ctx.waitUntil(enviarPendentes(ctx.env).catch(e => console.log('avisos:', e.message)));
  return r;
}
