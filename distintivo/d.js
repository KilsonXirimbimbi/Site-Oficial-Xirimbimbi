(async () => {
  const c = window.SITE_CONFIG, sb = window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await sb.rpc('distintivo', { p_codigo: new URLSearchParams(location.search).get('c') || '' });
  const t = document.getElementById('t'), p = document.getElementById('p');
  if (error || !data) { t.textContent = 'Não foi possível confirmar este distintivo'; return; }
  t.textContent = data.nome;
  p.textContent = 'Tem o distintivo «' + ['No ninho', 'A chocar', 'Pequeno', 'Médio', 'Grande', 'A voar'][data.fase] + '» na Jornada do Criador.';
})();
