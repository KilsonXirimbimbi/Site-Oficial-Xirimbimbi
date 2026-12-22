# Falar comigo, compra e admin sem permissões. Correr com o servidor local na porta 8765.
from playwright.sync_api import sync_playwright
U='http://localhost:8765'
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':800}); errs=[]; sent=[]; st=[200]
    g.on("pageerror",lambda e:errs.append(str(e))); g.on("console",lambda m:errs.append(m.text[:120])); g.on("request",lambda r: "/api/" in r.url and print("pedido",r.method,r.url))
    def api(r): sent.append(r.request.post_data); r.fulfill(status=st[0],content_type='application/json',body='{"ok":%s}'%('true' if st[0]==200 else 'false'))
    g.route('**/api/form*',api)
    g.goto(U+'/'); c=g.locator('[data-cookie-choice=essential]')
    if c.is_visible(): c.click()
    g.wait_for_timeout(500)
    print('whatsapp',g.get_attribute('.zap','href')[:40],g.locator('.zap').bounding_box())
    print('capa',g.locator('.proj-media.is-cover').bounding_box())
    print('slogan/logo',g.locator('.masthead-slogan').bounding_box()['width'],g.locator('.masthead-sign img').bounding_box()['width'])
    g.context.route('https://xirimbimbi.substack.com/**',lambda r:r.fulfill(body='ok'))
    g.fill('.assinar input','teste@exemplo.com')
    with g.expect_popup() as pop: g.click('.assinar button')
    g.wait_for_timeout(500); print('substack',[x.url for x in g.context.pages][1:])
    g.screenshot(path='/tmp/r.png')
    g.goto(U+'/jornada-do-criador/'); g.click('[data-modal-open=purchase-modal] >> nth=0')
    ids=['#journey-buy-angola','#journey-buy-hotmart']
    f=lambda:[(g.get_attribute(i,'aria-disabled'),(g.get_attribute(i,'href') or '')[:45]) for i in ids]
    print('antes dos termos',f()); g.check('#journey-terms-check'); print('depois',f())
    print('erros',errs); b.close()
