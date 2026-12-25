import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
const env = (k: string) => Deno.env.get(k)!;
const cors = { 'Access-Control-Allow-Origin': 'https://xirimbimbi.com', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info' };
const res = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: admin } = await user.rpc('xiri_e_admin');
  if (admin !== true) return res({ erro: 'Sem permissão' }, 403);
  const { contactos, modelo, lingua = 'pt_PT' } = await req.json();
  if (!Array.isArray(contactos) || !contactos.length || contactos.length > 50 || !modelo) return res({ erro: 'Pedido inválido (máximo 50)' }, 400);
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'));
  const out = [];
  for (const id of contactos.map(String)) {
    let estado = 'falhou', erro: string | null = null, wa_id: string | null = null;
    try {
      const { data: ok } = await db.from('wa_consentimentos').select('contacto').eq('contacto', id).maybeSingle();
      const { data: c } = await db.from('contacts').select('phone').eq('id', id).maybeSingle();
      const to = (c?.phone ?? '').replace(/\D/g, '');
      if (!ok) erro = 'Sem consentimento';
      else if (!to) erro = 'Sem número';
      else {
        const r = await fetch(`https://graph.facebook.com/${env('WHATSAPP_API_VERSION')}/${env('WHATSAPP_PHONE_ID')}/messages`, {
          method: 'POST', headers: { Authorization: `Bearer ${env('WHATSAPP_TOKEN')}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name: modelo, language: { code: lingua } } }) });
        const j = await r.json();
        if (r.ok) { estado = 'aceite'; wa_id = j.messages?.[0]?.id ?? null; } else erro = j.error?.message ?? String(r.status);
      }
    } catch (e) { erro = String(e); }
    await db.from('wa_envios').insert({ contacto: id, modelo, estado, erro, wa_id });
    out.push({ id, estado, erro });
  }
  return res({ resultados: out });
});
