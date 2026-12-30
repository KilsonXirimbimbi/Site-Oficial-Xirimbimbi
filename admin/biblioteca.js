/* Biblioteca Criativa: gestão de referências. Trabalha sobre a mesma tabela library_items que os membros lêem. */
window.BibliotecaAdmin = async function (A) {
  'use strict';
  const { sb, $, $$, esc, q, run, toast, openModal, closeModal, imgField, bindImgFields, cats, previewBar, thumb } = A;
  const rows = await q(sb.from('library_items').select('*').order('created_at', { ascending: false }));
  const nome = c => (cats.find(x => x[0] === c) || [c, c])[1];
  const hoje = new Date().toLocaleDateString('en-CA');
  const estado = r => r.archived ? 'arquivada' : r.published ? 'publicada' : 'rascunho';
  const META = [['reels', 'Reels', 10], ['filmes', 'Filme', 1], ['artes_plasticas', 'Artes plásticas', 1]];
  // Endereço sem os parâmetros de seguimento, para apanhar a mesma referência colada duas vezes.
  const chaveUrl = u => { try { const x = new URL(u); [...x.searchParams.keys()].filter(k => /^(utm_|igsh|si$|fbclid)/.test(k)).forEach(k => x.searchParams.delete(k)); return (x.host.replace(/^www\./, '') + x.pathname.replace(/\/+$/, '') + x.search).toLowerCase(); } catch { return ''; } };
  const simples = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const repetidas = (d, id) => rows.filter(r => r.id !== id && ((d.link_url && chaveUrl(r.link_url) === chaveUrl(d.link_url)) || (d.title && simples(r.title) === simples(d.title) && r.category === d.category)));

  $('#view').innerHTML = `<h2>Biblioteca Criativa: referências</h2>${previewBar()}
    <div class="cards">${META.map(([c, l, m]) => { const n = rows.filter(r => r.category === c && r.ref_date === hoje && !r.archived).length; return `<div class="card"><b>${n} / ${m}</b><span>${l} hoje</span></div>`; }).join('')}</div>
    <div class="bar"><input id="s" placeholder="Pesquisar" aria-label="Pesquisar"><select id="cat" aria-label="Categoria"><option value="">Todas as categorias</option>${cats.map(([c, l]) => `<option value="${c}">${esc(l)}</option>`).join('')}</select>
    <select id="est" aria-label="Estado"><option value="">Sem arquivadas</option><option value="rascunho">Rascunhos</option><option value="publicada">Publicadas</option><option value="arquivada">Arquivadas</option></select><button class="btn" id="new">Nova referência</button></div><div id="tbl"></div>`;

  const draw = () => {
    const s = simples($('#s').value), c = $('#cat').value, e = $('#est').value;
    const list = rows.filter(r => (!c || r.category === c) && (e ? estado(r) === e : !r.archived) && (!s || simples([r.title, r.author, r.subcategory, r.description, r.main_idea, (r.tags || []).join(' ')].join(' ')).includes(s)));
    $('#tbl').innerHTML = list.length ? `<div class="wrap-x"><table><thead><tr><th>Imagem</th><th>Título</th><th>Categoria</th><th>Data</th><th>Estado</th></tr></thead><tbody>${list.map(r => `<tr class="click" data-li="${r.id}"><td>${thumb(r.image_url)}</td><td><b>${esc(r.title)}</b><br><span class="muted small">${esc(r.author || '')}</span></td><td>${esc(nome(r.category))}${r.subcategory ? '<br><span class="muted small">' + esc(r.subcategory) + '</span>' : ''}</td><td>${esc(r.ref_date || '')}</td><td><span class="pill ${r.published ? 'active' : 'pendente'}">${estado(r)}</span></td></tr>`).join('')}</tbody></table></div>` : '<div class="panel"><p class="muted">Sem referências com estes filtros.</p></div>';
    $$('tr[data-li]').forEach(tr => { tr.onclick = () => editar(rows.find(x => x.id === tr.dataset.li)); });
  };
  ['s', 'cat', 'est'].forEach(i => $('#' + i).addEventListener('input', draw)); draw();
  $('#new').onclick = () => editar({ category: $('#cat').value || 'reels', ref_date: hoje });

  // Dados colados: JSON ou linhas "Campo: valor". É só lido como texto; nada é executado.
  const CAMPOS = { titulo: 'title', title: 'title', categoria: 'category', category: 'category', subcategoria: 'subcategory', autor: 'author', criador: 'author', author: 'author', 'link do autor': 'author_url', link: 'link_url', 'link original': 'link_url', url: 'link_url', imagem: 'image_url', 'texto da imagem': 'image_alt', descricao: 'description', contexto: 'context', 'ideia principal': 'main_idea', ideia: 'main_idea', 'analise pessoal': 'analysis', analise: 'analysis', 'aprendizagem criativa': 'learning', aprendizagem: 'learning', 'aplicacao pratica': 'application', aplicacao: 'application', data: 'ref_date', etiquetas: 'tags', tags: 'tags' };
  function ler(texto) {
    const t = texto.trim().replace(/^```(?:json)?\s*|\s*```$/g, ''), d = {};
    const por = (k, v) => { const c = CAMPOS[simples(k).replace(/_/g, ' ')] || (Object.values(CAMPOS).includes(k) ? k : null); if (c && v != null) d[c] = Array.isArray(v) ? v.join(', ') : String(v).trim(); };
    if (t.startsWith('{')) Object.entries(JSON.parse(t)).forEach(([k, v]) => por(k, v));
    else {
      let actual = null, valor = [];
      const fecha = () => { if (actual) por(actual, valor.join('\n').trim()); };
      for (const linha of t.split('\n')) {
        const m = linha.match(/^\s*([^:]{2,30}):\s*(.*)$/);
        if (m && CAMPOS[simples(m[1])]) { fecha(); actual = m[1]; valor = [m[2]]; } else valor.push(linha);
      }
      fecha();
    }
    if (d.category) d.category = (cats.find(([c, l]) => simples(c) === simples(d.category) || simples(l) === simples(d.category) || simples(l).startsWith(simples(d.category))) || [])[0];
    return d;
  }

  async function editar(r) {
    const i = (n, l, extra = '') => `<label>${l}<input name="${n}" value="${esc(r[n] ?? '')}" ${extra}></label>`;
    const a = (n, l, h = 3) => `<label>${l}<textarea name="${n}" rows="${h}">${esc(r[n] ?? '')}</textarea></label>`;
    const hist = r.id ? await sb.from('library_history').select('accao,criado').eq('item_id', r.id).order('criado', { ascending: false }).limit(20) : { data: [] };
    openModal(`<h2>${r.id ? 'Editar referência' : 'Nova referência'}</h2>
      <div class="panel"><label><b>JSON da referência</b><textarea id="colar" rows="7" spellcheck="false" placeholder='{"titulo": "", "categoria": "Reels", "autor": "", "link": "", "descricao": "", "contexto": "", "ideia principal": "", "analise pessoal": "", "aprendizagem criativa": "", "aplicacao pratica": ""}'></textarea></label><div class="row"><button type="button" class="btn" id="preencher">Preencher campos</button><button type="button" class="btn ghost" id="modelo">Copiar modelo</button></div></div>
      <form id="f"><div class="grid2">${i('title', 'Título', 'required')}<label>Categoria<select name="category">${cats.map(([c, l]) => `<option value="${c}"${c === r.category ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>${i('subcategory', 'Subcategoria')}${i('author', 'Autor ou criador')}${i('link_url', 'Link original', 'type="url"')}${i('author_url', 'Link do autor', 'type="url"')}${i('ref_date', 'Data', 'type="date"')}${i('temporada', 'Temporada', 'type="number" min="1"')}</div>
      <p class="hint danger" id="dup" hidden></p>${imgField('image_url', 'Imagem (carregar ou substituir)', r.image_url, 'biblioteca')}${i('image_alt', 'Texto alternativo da imagem')}
      ${a('description', 'Descrição')}${a('context', 'Contexto')}${a('main_idea', 'Ideia principal', 2)}<p class="muted small">Organizar o texto: selecciona uma linha e usa os botões. Linha em branco separa parágrafos.</p><div class="row" id="fmt"><button type="button" class="btn ghost" data-f="## ">Título</button><button type="button" class="btn ghost" data-f="### ">Subtítulo</button><button type="button" class="btn ghost" data-f="- ">Lista</button><button type="button" class="btn ghost" data-f="> ">Destaque</button></div>${a('analysis', 'Análise pessoal', 12)}${a('learning', 'Aprendizagem criativa')}${a('application', 'Aplicação prática')}
      <label>Etiquetas (separadas por vírgulas)<input name="tags" value="${esc((r.tags || []).join(', '))}"></label>
      <div class="row"><button class="btn" type="submit" value="publicar">Publicar</button><button class="btn ghost" type="submit" value="rascunho">Guardar rascunho</button>
      ${r.id ? `<button class="btn ghost" type="button" id="dupl">Duplicar</button><button class="btn ghost" type="submit" value="${r.archived ? 'recuperar' : 'arquivar'}">${r.archived ? 'Recuperar' : 'Arquivar'}</button>` : ''}</div></form>
      ${hist.data?.length ? `<details><summary>Histórico</summary><ul>${hist.data.map(h => `<li>${esc(h.accao)}, ${new Date(h.criado).toLocaleString('pt-PT')}</li>`).join('')}</ul></details>` : ''}`);
    const f = $('#f'); bindImgFields(f);
    if (!r.temporada) f.elements.temporada.value = 1;
    const dados = () => { const d = {}; ['title', 'category', 'subcategory', 'author', 'author_url', 'link_url', 'ref_date', 'image_url', 'image_alt', 'description', 'context', 'main_idea', 'analysis', 'learning', 'application'].forEach(k => { d[k] = f.elements[k].value.trim() || null; }); d.temporada = Number(f.elements.temporada.value) || 1; d.tags = f.elements.tags.value.split(',').map(x => x.trim()).filter(Boolean); return d; };
    const aviso = () => { const x = repetidas(dados(), r.id), p = $('#dup'); p.hidden = !x.length; p.textContent = x.length ? 'Atenção: parece repetida (' + x.map(y => y.title).slice(0, 3).join(', ') + ').' : ''; return x.length; };
    ['title', 'link_url', 'category'].forEach(k => f.elements[k].addEventListener('change', aviso));
    $('#preencher').onclick = () => {
      let d; try { d = ler($('#colar').value); } catch { return toast('O JSON tem um erro. Confirma as aspas e as vírgulas.', true); }
      const n = Object.entries(d).filter(([k, v]) => v && f.elements[k]).map(([k, v]) => { f.elements[k].value = v; if (k === 'image_url') f.elements[k].dispatchEvent(new Event('change')); return k; });
      if (!n.length) return toast('Não reconheci nenhum campo.', true);
      aviso(); toast(n.length + ' campos preenchidos. Confirma a imagem antes de publicar.');
    };
    $('#modelo').onclick = () => { const t = $('#colar').placeholder; navigator.clipboard.writeText(t).then(() => toast('Modelo copiado.'), () => { $('#colar').value = t; }); };
    // Ao colar um JSON completo, preenche logo.
    $('#colar').addEventListener('paste', () => setTimeout(() => { if ($('#colar').value.trim().startsWith('{')) $('#preencher').click(); }));
    let confirmado = false;
    f.onsubmit = e => { e.preventDefault(); const acao = e.submitter?.value || 'rascunho';
      if (!r.id && aviso() && !confirmado) { confirmado = true; return toast('Pode ser repetida. Carrega outra vez para guardar na mesma.', true); }
      run(async () => {
        const d = dados();
        d.published = acao === 'publicar'; d.archived = acao === 'arquivar';
        await q(r.id ? sb.from('library_items').update(d).eq('id', r.id) : sb.from('library_items').insert(d));
        closeModal(); toast({ publicar: 'Referência publicada.', rascunho: 'Rascunho guardado.', arquivar: 'Referência arquivada.', recuperar: 'Recuperada como rascunho.' }[acao]); await window.BibliotecaAdmin(A);
      }); };
    $('#fmt').onclick = e => { const m = e.target.dataset.f; if (!m) return; const t = f.elements.analysis, i = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, resto = t.value.slice(i).replace(/^(#{2,3}|-|>) /, ''); t.value = t.value.slice(0, i) + m + resto; t.focus(); t.selectionStart = t.selectionEnd = i + m.length; };
    const dup = $('#dupl'); if (dup) dup.onclick = () => { const c = { ...r, ...dados(), title: f.elements.title.value + ' (cópia)', link_url: null, published: false, archived: false, ref_date: hoje }; delete c.id; delete c.created_at; delete c.updated_at; editar(c); };
  }
};
