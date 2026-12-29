// Encomenda feita no site antes de abrir o WhatsApp. Fica a aguardar pagamento no painel.
import { json, rest } from '../_lib/supabase.js';
import { sameOrigin, clientKey, rateLimit } from '../_lib/security.js';
const limpa = (v, n) => String(v ?? '').replace(/[\u0000-\u001F]/g, ' ').trim().slice(0, n);
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request, env)) return json({ ok: false }, 403);
  let d; try { const t = await request.text(); if (t.length > 8000) throw 0; d = JSON.parse(t); } catch { return json({ ok: false }, 400); }
  if (!(await rateLimit(env, await clientKey(request, 'encomenda'), 5, 600)).ok) return json({ ok: false, error: 'Muitos pedidos seguidos. Tenta daqui a alguns minutos.' }, 429);
  const tipo = d.tipo === 'journey' ? 'journey' : 'book', q = Number(d.quantidade);
  if (!Number.isInteger(q) || q < 1 || q > 10) return json({ ok: false, error: 'Escolhe entre 1 e 10.' }, 400);
  const pessoas = Array.from({ length: q }, (_, i) => ({ nome: limpa(d.pessoas?.[i]?.nome, 120), email: limpa(d.pessoas?.[i]?.email, 160).toLowerCase() }));
  if (tipo === 'journey' && pessoas.some(p => !p.nome || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email))) return json({ ok: false, error: 'Falta o nome ou o e-mail de alguém.' }, 400);
  const temporada = tipo === 'journey' && Number.isInteger(Number(d.temporada)) && Number(d.temporada) > 1 ? Number(d.temporada) : null;
  const telefone = limpa(d.telefone, 30).replace(/[^+0-9]/g, '') || null;
  const p = await rest(env, 'products', { query: `?kind=eq.${tipo}&active=eq.true&order=created_at.asc&limit=1` });
  const produto = p.ok && p.data?.[0];
  if (!produto) return json({ ok: false, error: 'Produto indisponível de momento.' }, 503);
  // Um contacto novo por pedido: quem não está identificado não pode alterar a ficha de outra pessoa.
  const c = await rest(env, 'contacts', { method: 'POST', query: '?select=id', prefer: 'return=representation', body: { name: pessoas[0].nome || 'Sem nome (site)', email: tipo === 'journey' ? pessoas[0].email : null, phone: telefone, phone_norm: telefone?.replace(/\D/g, '') || null, origin: 'site-contacto', status: 'novo_lead' } });
  if (!c.ok) return json({ ok: false, error: 'Não foi possível guardar. Tenta outra vez.' }, 500);
  const ref = 'XB-' + [...crypto.getRandomValues(new Uint8Array(6))].map(b => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[b % 32]).join('');
  // Referência para pagar no banco ou ATM: só as que o dono carregou no painel. Nunca se inventa um número.
  const pg = await rest(env, 'pagamento_dados', { query: `?tipo=eq.${temporada ? 'season' : tipo}&limit=1` });
  const dados = (pg.ok && pg.data?.[0]) || {}, refs = String(dados.referencias || '').split('\n').map(x => x.trim()).filter(Boolean);
  const pagamento = refs.length ? refs[crypto.getRandomValues(new Uint32Array(1))[0] % refs.length] : null;
  const lista = pessoas.map((x, i) => `${i + 1}. ${x.nome || 'sem nome'}${x.email ? ' <' + x.email + '>' : ''}`).join('\n');
  // O preço de uma temporada nova não é o da Jornada: não se mostra um valor errado.
  const valor = !temporada && produto.price_kz ? produto.price_kz * q : null, nomeProduto = temporada ? `${produto.name}, Temporada ${temporada}` : produto.name;
  const o = await rest(env, 'orders', { method: 'POST', query: '?select=id', prefer: 'return=representation', body: { ref, contact_id: c.data[0].id, product_id: produto.id, quantity: q, amount_kz: valor, status: 'a_aguardar_pagamento', payment_status: 'pendente', payment_reference: pagamento, delivery_details: temporada ? `Temporada ${temporada}\n${lista}` : lista } });
  if (!o.ok) return json({ ok: false, error: 'Não foi possível guardar. Tenta outra vez.' }, 500);
  await rest(env, 'dedications', { method: 'POST', prefer: 'return=minimal', body: pessoas.map((x, i) => ({ order_id: o.data[0].id, position: i + 1, recipient_name: x.nome || null, no_dedication: !x.nome })) });
  return json({ ok: true, produto: nomeProduto, lista, entidade: dados.entidade || null, pagamento, valor });
}
