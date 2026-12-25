/* Descarrega os ficheiros PÚBLICOS do site publicado num zip. Não altera nada no site.
   Como usar (no computador): abrir https://xirimbimbi.com, carregar em F12, separador Consola,
   colar este ficheiro inteiro e carregar em Enter. No fim descarrega "site-publicado.zip".
   Não recolhe a pasta functions/ (o servidor nunca a mostra). */
(async () => {
  const fila = ['/', '/design/', '/direccao-criativa/', '/literatura/', '/sobre/', '/livros/judas-tem-depressao/', '/jornada-do-criador/', '/jornada/', '/admin/',
    '/assets/js/config.js', '/assets/js/site.js', '/assets/js/xiri.js', '/assets/css/xiri.css', '/jornada/portal.js', '/jornada/conta.js', '/jornada/portal.css', '/admin/admin.js', '/admin/admin.css',
    '/site.webmanifest', '/robots.txt', '/sitemap.xml', '/404.html', '/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png', '/og-image.png'];
  const vistos = new Set(), ficheiros = [], faltaram = [];
  const exts = /\.(html|css|js|mjs|json|webmanifest|svg|png|jpe?g|webp|gif|avif|ico|woff2?|ttf|otf|mp3|mp4|webm|pdf|txt|xml)$/i;
  const juntar = (ref, base) => { try { const u = new URL(ref.replace(/&amp;/g, '&'), base); if (u.origin === location.origin && (exts.test(u.pathname) || u.pathname.endsWith('/'))) fila.push(u.pathname); } catch {} };
  while (fila.length) {
    const p = fila.shift(); if (vistos.has(p)) continue; vistos.add(p);
    let r; try { r = await fetch(p, { cache: 'no-store' }); } catch { faltaram.push(p); continue; }
    const tipo = r.headers.get('content-type') || '';
    // O Cloudflare responde com uma página HTML a ficheiros que não existem.
    if (!r.ok || (/text\/html/.test(tipo) && !/(\/|\.html)$/.test(p))) { faltaram.push(p); continue; }
    const bytes = new Uint8Array(await r.arrayBuffer());
    ficheiros.push([decodeURIComponent(p.slice(1) + (p.endsWith('/') ? 'index.html' : '')), bytes]);
    if (!/text|javascript|json|xml|manifest|svg/.test(tipo)) continue;
    const t = new TextDecoder().decode(bytes), base = location.origin + p;
    for (const m of t.matchAll(/(?:src|href|poster|content)\s*=\s*["']([^"'#]+)/gi)) juntar(m[1], base);
    for (const m of t.matchAll(/srcset\s*=\s*["']([^"']+)/gi)) m[1].split(',').forEach(x => juntar(x.trim().split(' ')[0], base));
    for (const m of t.matchAll(/url\(\s*["']?([^"')]+)/gi)) juntar(m[1], base);
    for (const m of t.matchAll(/["'`]((?:\.{0,2}\/)?[\w\-./]+\.(?:js|css|html|json|svg|png|jpe?g|webp|avif|woff2?|mp3|mp4)(?:\?[^"'`]*)?)["'`]/gi)) { juntar(m[1], base); if (!/^[./]/.test(m[1])) juntar('/' + m[1], base); }
  }
  const TAB = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = TAB[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const le = (...v) => new Uint8Array(v.flatMap(([n, t]) => Array.from({ length: t }, (_, i) => (n >>> (8 * i)) & 255)));
  const partes = [], indice = []; let pos = 0, unicos = new Map(ficheiros);
  for (const [nome, b] of unicos) {
    const n = new TextEncoder().encode(nome), c = crc(b);
    const h = le([0x04034b50, 4], [20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [c, 4], [b.length, 4], [b.length, 4], [n.length, 2], [0, 2]);
    indice.push(le([0x02014b50, 4], [20, 2], [20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [c, 4], [b.length, 4], [b.length, 4], [n.length, 2], [0, 2], [0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]), n);
    partes.push(h, n, b); pos += h.length + n.length + b.length;
  }
  const tam = indice.reduce((s, x) => s + x.length, 0);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([...partes, ...indice, le([0x06054b50, 4], [0, 2], [0, 2], [unicos.size, 2], [unicos.size, 2], [tam, 4], [pos, 4], [0, 2])], { type: 'application/zip' }));
  a.download = 'site-publicado.zip'; document.body.append(a); a.click(); a.remove();
  console.log('Recolhidos ' + unicos.size + ' ficheiros.', 'Não encontrados:', faltaram);
})();
