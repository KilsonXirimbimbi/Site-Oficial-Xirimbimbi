"""Teste de ponta a ponta com Supabase SIMULADO: o que o administrador cria/publica no painel
aparece na área do participante? Uso: python3 testes/rodar-simulacao.py   (a partir da raiz do projecto)"""
import subprocess, time, os, sys, json
import json as _j2
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); OUT = os.environ.get('SHOTS', '/tmp/shots-sim'); os.makedirs(OUT, exist_ok=True)
MOCK = open(os.path.join(ROOT, 'testes/supabase-simulado.js')).read()
IMG = os.path.join(ROOT, 'assets/images/jornada-cartao.jpg')
srv = subprocess.Popen(['python3', os.path.join(ROOT, 'testes/servidor-local.py'), '8765'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
res = []
def check(name, ok, extra=''):
    res.append((name, bool(ok))); print(('PASSOU ' if ok else 'FALHOU ') + name + (' — ' + str(extra) if extra else ''))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1360, 'height': 900}, bypass_csp=True)  # o Playwright usa eval; a CSP é verificada à parte, no fim
        ctx.route('**/assets/vendor/supabase-*.js', lambda r: r.fulfill(content_type='application/javascript', body=MOCK))
        ctx.route('**/assets/js/config.js*', lambda r: r.fulfill(content_type='application/javascript', body="window.SITE_CONFIG={SUPABASE_URL:'https://mock.supabase.co',SUPABASE_ANON_KEY:'mock',HOTMART_URL:'https://pay.hotmart.com/C108396890E'};"))
        ctx.route('https://fonts.*/**', lambda r: r.fulfill(content_type='text/css', body=''))
        errs = []; mode = {'email': 'ok'}; calls = []
        def grant_route(r):
            import json as _j
            b = _j.loads(r.request.post_data or '{}'); calls.append(b)
            if b.get('send_email') is False: return r.fulfill(status=200, content_type='application/json', body=_j.dumps({'ok': True, 'invited': True, 'email_sent': False, 'action_link': 'https://proj.supabase.co/auth/v1/verify?token=T'}))
            if mode['email'] == 'falha': return r.fulfill(status=502, content_type='application/json', body=_j.dumps({'ok': False, 'error': 'email_envio', 'detail': 'resend_403: domain is not verified'}))
            if mode['email'] == '404': return r.fulfill(status=404, content_type='text/html', body='<html>Not found</html>')
            return r.fulfill(status=200, content_type='application/json', body=_j.dumps({'ok': True, 'invited': True, 'email_sent': True}))
        ctx.route('**/api/admin/grant-access', grant_route)
        ctx.route('**/api/admin/health', lambda r: r.fulfill(status=200, content_type='application/json', body=_j2.dumps({'ok': True, 'checks': [{'group': 'Cloudflare', 'label': 'RESEND_API_KEY', 'status': 'falta', 'help': 'Sem esta chave nenhum e-mail e enviado.'}, {'group': 'Base de dados', 'label': 'Contactos', 'status': 'ok', 'help': ''}]})))
        a = ctx.new_page(); a.add_init_script("window.__mockUser='admin1'"); a.on('pageerror', lambda e: errs.append('admin: ' + str(e)))
        a.goto('http://localhost:8765/admin/'); a.wait_for_selector('#side [data-tab]'); a.wait_for_timeout(500)
        a.screenshot(path=f'{OUT}/admin-1-visao-geral.png', full_page=True)
        heads = a.eval_on_selector_all('.side-h', 'els=>els.map(e=>e.textContent)')
        check('Menu lateral com grupos claros (livro e Jornada separados)', heads == ['Geral', 'Judas Tem Depressão', 'Site pessoal', 'A Jornada do Criador', 'Sistema'], heads)
        txt = a.inner_text('#view'); check('Resumo separa Livro e Jornada e aponta o Diagnóstico', 'Judas Tem Depressão' in txt and 'A Jornada do Criador' in txt and 'Diagnóstico' in txt)
        import re as _re
        page_txt = a.inner_text('body'); check('Painel sem emojis nem setas decorativas', not _re.search(r'[\u2190-\u21ff\u2600-\u27bf\U0001F300-\U0001FAFF]', page_txt))
        check('Cabeçalho do painel sem logótipo (só o nome)', a.locator('.top img').count() == 0)
        a.click('#side [data-tab=enc-livro]'); a.wait_for_timeout(400); t1 = a.inner_text('#view')
        check('Pedidos do livro só listam o livro', 'JTD-0001' in t1 and 'JOR-0001' not in t1)
        a.click('#side [data-tab=enc-jornada]'); a.wait_for_timeout(400); t2 = a.inner_text('#view')
        check('Compras em Angola só listam a Jornada', 'JOR-0001' in t2 and 'JTD-0001' not in t2)
        # Pessoas e acessos: adicionar, falhar o e-mail, plano B, 404
        a.click('#side [data-tab=acessos]'); a.wait_for_selector('#fg')
        a.fill('#fg [name=email]', 'colossaleditora@gmail.com'); a.fill('#fg [name=name]', 'Colossal editora'); a.click('#fg button[type=submit]'); a.wait_for_selector('#gres .panel')
        check('Adicionar pessoa: mensagem de sucesso clara', 'Conta criada e acesso concedido' in a.inner_text('#gres') and calls[-1]['send_email'] is True, a.inner_text('#gres'))
        mode['email'] = 'falha'; a.fill('#fg [name=email]', 'outra@exemplo.com'); a.click('#fg button[type=submit]'); a.wait_for_selector('#noemail')
        tx = a.inner_text('#gres'); check('Resend recusa: diz que nada foi activado e explica porquê', 'Nada foi activado' in tx and 'domínio do remetente' in tx and 'domain is not verified' in tx, tx)
        a.click('#noemail'); a.wait_for_selector('#lk'); check('Plano B: acesso concedido sem e-mail e link para copiar', a.input_value('#lk').startswith('https://') and calls[-1]['send_email'] is False)
        mode['email'] = '404'; a.fill('#fg [name=email]', 'terceira@exemplo.com'); a.click('#fg button[type=submit]'); a.wait_for_selector('#gres .warn')
        check('Funções não publicadas (404): mensagem aponta a pasta functions', 'functions' in a.inner_text('#gres') and '404' in a.inner_text('#gres'), a.inner_text('#gres'))
        mode['email'] = 'ok'
        a.click('#side [data-tab=diag]'); a.wait_for_selector('table'); td = a.inner_text('#view')
        check('Diagnóstico mostra o que falta e como corrigir no Supabase', 'RESEND_API_KEY' in td and 'SQL Editor' in td and 'ATUALIZAR-TUDO.sql' in td)
        a.screenshot(path=f'{OUT}/admin-0-diagnostico.png', full_page=True)
        # A Série: cartão + capítulo
        a.click('#side [data-tab=serie]'); a.wait_for_selector('#fs')
        a.fill('#fs [name=title]', 'A Série do Criador'); a.fill('#fs [name=text]', 'Cinco histórias para perceber como se cria.'); a.fill('#fs [name=link]', 'https://pay.hotmart.com/C108396890E')
        a.set_input_files('#fs .imgf-file', IMG); a.wait_for_function("document.querySelector('#fs .imgf-msg').textContent.includes('carregada')")
        a.click('#fs button[type=submit]'); a.wait_for_timeout(400)
        a.click('#nc'); a.fill('#f [name=title]', 'O Despertar do Criador'); a.fill('#f [name=summary]', 'Onde tudo começa.'); a.click('#f button[type=submit]'); a.wait_for_selector('#fc')
        a.fill('#fc [name=body]', 'Primeiro parágrafo do capítulo.\n\nSegundo parágrafo.'); a.set_input_files('#fc .imgf-file', IMG)
        a.wait_for_function("document.querySelector('#fc .imgf-msg').textContent.includes('carregada')"); a.fill('#fc [name=materials]', 'Guia | https://exemplo.com/guia'); a.check('#fc [name=published]')
        a.click('#fc button[type=submit]'); a.wait_for_selector('#nm')
        a.click('#nm'); a.fill('#f [name=title]', 'Módulo 1 — Observar'); a.fill('#f [name=body]', 'Texto do módulo.'); a.fill('#f [name=video_url]', 'https://exemplo.com/video'); a.set_input_files('#f .imgf-file', IMG)
        a.wait_for_function("document.querySelector('#f .imgf-msg').textContent.includes('carregada')"); a.check('#f [name=published]'); a.click('#f button[type=submit]'); a.wait_for_timeout(500)
        a.screenshot(path=f'{OUT}/admin-2-capitulo.png', full_page=True)
        # Biblioteca
        a.click('#side [data-tab=biblioteca]'); a.wait_for_selector('#new'); a.click('#new'); a.fill('#f [name=title]', 'Cidadão Kane'); a.select_option('#f [name=category]', 'filmes'); a.fill('#f [name=author]', 'Orson Welles')
        a.fill('#f [name=description]', 'Um clássico sobre memória.'); a.set_input_files('#f .imgf-file', IMG); a.wait_for_function("document.querySelector('#f .imgf-msg').textContent.includes('carregada')"); a.check('#f [name=published]'); a.click('#f button[type=submit]'); a.wait_for_timeout(400)
        a.click('#new'); a.fill('#f [name=title]', 'Rascunho secreto'); a.click('#f button[type=submit]'); a.wait_for_timeout(400)
        a.screenshot(path=f'{OUT}/admin-3-biblioteca.png', full_page=True)
        # Mapa
        a.click('#side [data-tab=mapa]'); a.wait_for_selector('#ne')
        for t in ('Curiosidade', 'Observação'):
            a.click('#ne'); a.fill('#f [name=title]', t); a.fill('#f [name=body]', 'Descrição de ' + t); a.check('#f [name=published]'); a.click('#f button[type=submit]'); a.wait_for_timeout(400)
        a.fill('#fr [name=label]', 'leva a'); a.click('#fr button[type=submit]'); a.wait_for_timeout(400)
        a.screenshot(path=f'{OUT}/admin-4-mapa.png', full_page=True)
        a.click('#side [data-tab=hotmart]'); a.wait_for_timeout(400); th = a.inner_text('#view'); check('Eventos Hotmart avisam sobre produto sem ligação', 'produto_sem_ligacao' in th and 'precisam de atenção' in th)
        a.screenshot(path=f'{OUT}/admin-5-hotmart.png', full_page=True)
        db = json.loads(a.evaluate("localStorage.getItem('xb-mock-db')")); ups = db.get('__uploads', [])
        check('Imagens carregadas e comprimidas para WebP/JPEG', len(ups) >= 4 and all(u['type'] in ('image/webp', 'image/jpeg') for u in ups), [u['type'] for u in ups])
        a.click('#side [data-tab=estrutura]'); a.wait_for_selector('.tree'); te = a.inner_text('#view')
        check('«Como está organizada» mostra série, capítulo, módulo, biblioteca e mapa', 'Capítulo 1: O Despertar do Criador' in te and 'Módulo 1' in te and 'Biblioteca Criativa' in te and 'Mapa do Criador' in te, te[:300])
        a.screenshot(path=f'{OUT}/admin-6-estrutura.png', full_page=True)
        pv = ctx.new_page(); pv.add_init_script("window.__mockUser='admin1'"); pv.goto('http://localhost:8765/jornada/?preview=1'); pv.wait_for_selector('.preview-bar'); pv.click('.season-head >> nth=0')
        check('Administrador pré-visualiza a área do participante (com aviso)', 'Pré-visualização do administrador' in pv.inner_text('.preview-bar') and 'A Série do Criador' in pv.inner_text('#content'))
        pv.screenshot(path=f'{OUT}/portal-0-preview-admin.png', full_page=True)
        # Portal do participante
        m = ctx.new_page(); m.add_init_script("window.__mockUser='member1'"); m.on('pageerror', lambda e: errs.append('portal: ' + str(e)))
        m.goto('http://localhost:8765/jornada/'); m.wait_for_selector('.season-head'); m.wait_for_timeout(600)
        m.screenshot(path=f'{OUT}/portal-1-inicio.png', full_page=True)
        m.click('.season-head >> nth=0'); m.wait_for_timeout(600); h = m.inner_text('#content')
        check('Portal mostra o cartão da série com título, texto e ligação', 'A Série do Criador' in h and 'Cinco histórias' in h and m.locator('.series-card a[href*=hotmart]').count() == 1)
        check('Imagem do cartão da série carrega', m.evaluate("(()=>{const i=document.querySelector('.series-img');return !!i&&i.complete&&i.naturalWidth>0})()"))
        check('Portal mostra o Capítulo 1 em destaque', 'O Despertar do Criador' in h and '01' in h)
        m.click('[data-action^="chapter:"]'); m.wait_for_timeout(400)
        m.screenshot(path=f'{OUT}/portal-2-capitulo.png', full_page=True); h = m.inner_text('#content')
        check('Capítulo mostra resumo, texto em parágrafos, módulo e material', 'Onde tudo começa' in h and 'Segundo parágrafo' in h and 'Módulo 1' in h and 'Guia' in h)
        check('Capa do capítulo e imagem do módulo carregam', m.evaluate("[...document.querySelectorAll('#content img')].every(i=>i.complete&&i.naturalWidth>0)") and m.locator('#content img').count() >= 2)
        m.click('[data-section=inicio] >> nth=0'); m.click('.home-library'); m.click('[data-action="cat:filmes"]'); m.wait_for_timeout(300); m.screenshot(path=f'{OUT}/portal-3-biblioteca.png', full_page=True); h = m.inner_text('#content')
        check('Biblioteca mostra o item publicado e esconde o rascunho', 'Cidadão Kane' in h and 'Filmes' in m.inner_text('.cat-bar') and 'Rascunho secreto' not in h)
        m.click('[data-section=inicio] >> nth=0'); m.click('.faixa-mapa >> nth=0'); m.wait_for_timeout(300); m.screenshot(path=f'{OUT}/portal-4-mapa.png', full_page=True); h = m.inner_text('#content')
        check('Mapa mostra elementos e a relação', 'Curiosidade' in h and 'Observação' in h and 'leva a' in h)
        # despublicar capítulo no admin => desaparece do portal
        a.click('#side [data-tab=serie]'); a.wait_for_selector('tr[data-ch]'); a.click('tr[data-ch]'); a.wait_for_selector('#fc'); a.uncheck('#fc [name=published]'); a.click('#fc button[type=submit]'); a.wait_for_timeout(500)
        m.reload(); m.wait_for_selector('.home-library'); m.wait_for_timeout(300); h = m.inner_text('#content')
        check('Capítulo despublicado deixa de aparecer ao participante', 'O Despertar do Criador' not in h and 'Ainda não há capítulos' in h)
        check('Sem erros de JavaScript nas duas áreas', not errs, errs[:3])
        # CSP a sério (sem bypass): painel e portal não podem violar a política de segurança
        c2 = b.new_context(viewport={'width': 1200, 'height': 800}); c2.route('**/assets/vendor/supabase-*.js', lambda r: r.fulfill(content_type='application/javascript', body=MOCK))
        c2.route('**/assets/js/config.js*', lambda r: r.fulfill(content_type='application/javascript', body="window.SITE_CONFIG={SUPABASE_URL:'https://zuqwdrhrloxzhqigdhnq.supabase.co',SUPABASE_ANON_KEY:'x'};")); c2.route('https://fonts.*/**', lambda r: r.fulfill(content_type='text/css', body=''))
        viol = []
        for who, path in (('admin1', '/admin/'), ('member1', '/jornada/'), ('member1', '/')):
            pg = c2.new_page(); pg.add_init_script(f"window.__mockUser='{who}'"); pg.on('console', lambda m: viol.append(m.text[:140]) if 'Content Security Policy' in m.text or 'Refused to' in m.text else None)
            pg.goto('http://localhost:8765' + path); pg.wait_for_timeout(1500); pg.close()
        check('CSP: painel, portal e página inicial carregam sem violações', not viol, viol[:3])
        b.close()
finally:
    srv.terminate()
n = sum(1 for _, ok in res if ok); print(f'\n{n}/{len(res)} verificações passaram.'); sys.exit(0 if n == len(res) else 1)
