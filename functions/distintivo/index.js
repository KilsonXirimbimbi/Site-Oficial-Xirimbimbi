// Miniatura (WhatsApp e redes) com o nome e o código de quem partilhou.
import { onRequestGet as dados } from '../api/distintivo.js';
export async function onRequestGet(ctx) {
  const pagina = await ctx.next(), pin = (new URL(ctx.request.url).searchParams.get('c') || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4,8}$/.test(pin)) return pagina;
  let d = null; try { const r = await dados(ctx); if (r.ok) d = await r.json(); } catch {}
  const titulo = d ? `${d.nome}: queres fazer parte também?` : 'Queres fazer parte da Jornada do Criador?';
  const texto = `${d?.mestre ? 'Mestre da Jornada. ' : ''}Copia o código ${pin} e usa-o quando comprares.`;
  const por = v => ({ element: e => { e.setAttribute('content', v); } });
  return new HTMLRewriter().on('meta[property="og:title"]', por(titulo)).on('meta[property="og:description"]', por(texto)).transform(pagina);
}
