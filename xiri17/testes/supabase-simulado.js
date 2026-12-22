/* SIMULAÇÃO do cliente Supabase para testes locais (NÃO é o Supabase real).
   Guarda os dados em localStorage, partilhados entre /admin/ e /jornada/ no mesmo navegador.
   Não testa RLS, Storage real, e-mails nem a Hotmart. */
(function () {
  const KEY = 'xb-mock-db';
  const now = () => new Date().toISOString();
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
  function seed() {
    const db = { admins: [{ user_id: 'admin1' }], profiles: [{ id: 'member1', display_name: 'Maria', email: 'maria@exemplo.com' }, { id: 'admin1', display_name: 'Admin', email: 'admin@exemplo.com' }],
      products: [{ id: 'p-book', slug: 'judas', name: 'Judas Tem Depressão', kind: 'book', ref_prefix: 'JTD', price_kz: 8000, active: true }, { id: 'p-jor', slug: 'jornada', name: 'A Jornada do Criador', kind: 'journey', ref_prefix: 'JOR', price_kz: 25000, active: true }],
      contacts: [{ id: 'c1', name: 'Ana', phone: '+244900000001', status: 'pago', created_at: now() }, { id: 'c2', name: 'Bruno', phone: '+244900000002', status: 'novo_lead', created_at: now() }],
      orders: [{ id: 'o1', ref: 'JTD-0001', contact_id: 'c1', product_id: 'p-book', status: 'em_preparacao', payment_status: 'pago', amount_kz: 8000, created_at: now(), quantity: 1 }, { id: 'o2', ref: 'JOR-0001', contact_id: 'c2', product_id: 'p-jor', status: 'a_aguardar_pagamento', payment_status: 'referencia_enviada', amount_kz: 25000, created_at: now(), quantity: 1 }],
      journey_entitlements: [{ id: 'e1', user_id: 'member1', source: 'hotmart', external_reference: 'hotmart-1', status: 'active', created_at: now() }],
      journey_chapters: [], journey_modules: [], journey_map_elements: [], journey_map_relations: [], library_items: [], library_favorites: [], journey_settings: [],
      webhook_events: [{ id: 'w1', provider: 'hotmart', event_id: 'a', event_type: 'PURCHASE_APPROVED', status: 'processado', received_at: now() }, { id: 'w2', provider: 'hotmart', event_id: 'b', event_type: 'PURCHASE_APPROVED', status: 'produto_sem_ligacao', detail: '999', received_at: now() }],
      playbook: [], portfolio_items: [], journey_support_requests: [], interactions: [], dedications: [], audit_log: [] };
    localStorage.setItem(KEY, JSON.stringify(db)); return db;
  }
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { return seed(); } };
  const save = db => localStorage.setItem(KEY, JSON.stringify(db));
  const DEF = { published: false, sort: 0, active: true };
  class Q {
    constructor(t) { this.t = t; this.op = 'select'; this.f = []; this.ord = null; this.lim = null; this.one = null; this.ret = false; this.cols = ''; }
    select(c) { if (this.op !== 'select') this.ret = true; else this.cols = c || ''; return this; }
    insert(r) { this.op = 'insert'; this.pl = r; return this; }
    update(r) { this.op = 'update'; this.pl = r; return this; }
    upsert(r, o) { this.op = 'upsert'; this.pl = r; this.oc = (o && o.onConflict) || 'id'; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c, v) { this.f.push(r => r[c] === v); return this; }
    neq(c, v) { this.f.push(r => r[c] !== v); return this; }
    in(c, a) { this.f.push(r => a.includes(r[c])); return this; }
    order(c, o) { this.ord = [c, !(o && o.ascending === false)]; return this; }
    limit(n) { this.lim = n; return this; }
    single() { this.one = 'single'; return this; }
    maybeSingle() { this.one = 'maybe'; return this; }
    then(res, rej) { return Promise.resolve().then(() => this.run()).then(res, rej); }
    join(db, r) {
      const o = { ...r };
      if (/products\(/.test(this.cols) && r.product_id) o.products = db.products.find(p => p.id === r.product_id) || null;
      if (/contacts\(/.test(this.cols) && r.contact_id) o.contacts = db.contacts.find(c => c.id === r.contact_id) || null;
      return o;
    }
    run() {
      const db = load(); const tbl = db[this.t]; if (!tbl) return { data: null, error: { message: `relation "${this.t}" does not exist` } };
      const match = r => this.f.every(fn => fn(r));
      let out;
      if (this.op === 'select') {
        let rows = tbl.filter(match).map(r => this.join(db, r));
        if (this.ord) { const [c, asc] = this.ord; rows.sort((a, b) => (a[c] > b[c] ? 1 : a[c] < b[c] ? -1 : 0) * (asc ? 1 : -1)); }
        if (this.lim) rows = rows.slice(0, this.lim); out = rows;
      } else if (this.op === 'insert' || this.op === 'upsert') {
        const list = (Array.isArray(this.pl) ? this.pl : [this.pl]).map(r => ({ id: uid(), created_at: now(), ...(this.t.startsWith('journey_') || this.t === 'library_items' ? DEF : {}), ...r }));
        out = list.map(r => {
          if (this.op === 'upsert') { const i = tbl.findIndex(x => x[this.oc] === r[this.oc]); if (i >= 0) { tbl[i] = { ...tbl[i], ...r, id: tbl[i].id }; return tbl[i]; } }
          tbl.push(r); return r;
        });
      } else if (this.op === 'update') {
        out = tbl.filter(match).map(r => Object.assign(r, this.pl, { updated_at: now() }));
      } else if (this.op === 'delete') {
        const del = tbl.filter(match); db[this.t] = tbl.filter(r => !del.includes(r));
        if (this.t === 'journey_chapters') { const ids = del.map(d => d.id); ['journey_modules', 'journey_map_elements', 'journey_map_relations'].forEach(k => { db[k] = db[k].filter(r => !ids.includes(r.chapter_id)); }); }
        out = del;
      }
      save(db);
      if (this.op !== 'select' && !this.ret) return { data: null, error: null };
      if (this.one === 'single') return out.length ? { data: out[0], error: null } : { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned' } };
      if (this.one === 'maybe') return { data: out[0] || null, error: null };
      return { data: out, error: null };
    }
  }
  const user = () => { const id = window.__mockUser; if (!id) return null; const p = load().profiles.find(x => x.id === id); return { id, email: p ? p.email : id + '@exemplo.com' }; };
  const client = {
    from: t => new Q(t),
    auth: {
      getSession: async () => ({ data: { session: user() ? { user: user() } : null } }),
      getUser: async () => ({ data: { user: user() } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signInWithPassword: async () => ({ error: null }), signOut: async () => ({ error: null }), updateUser: async () => ({ error: null }),
      mfa: { getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: 'aal1', nextLevel: 'aal1' } }), listFactors: async () => ({ data: { totp: [] } }) }
    },
    storage: { from: bucket => ({
      upload: async (path, blob) => { const db = load(); (db.__uploads = db.__uploads || []).push({ bucket, path, type: blob.type, size: blob.size }); save(db); return { data: { path }, error: null }; },
      getPublicUrl: path => ({ data: { publicUrl: location.origin + '/assets/images/jornada-cartao.jpg?up=' + encodeURIComponent(path) } })
    }) }
  };
  window.supabase = { createClient: () => client };
})();
